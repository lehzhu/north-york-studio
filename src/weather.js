// What it's like in Toronto right now, from Environment Canada: https://api.weather.gc.ca. No key, free to use with credit.
// The city's forecast page says it in words ("Light Snow"), once an hour or when it changes. The station downtown measures what's
// on the ground, every minute. The homepage gets the two put together, as numbers it can draw: 0 is none of it, 1 is all of it.
const API = "https://api.weather.gc.ca/collections";
const CITY = `${API}/citypageweather-realtime/items/on-143?f=json`;
const STATION = `${API}/swob-realtime/items?f=json&bbox=-79.45,43.64,-79.36,43.70&limit=12&sortby=-date_tm-value`;

const HOW_HARD = (words) => (/heavy|very/.test(words) ? 1 : /light|slight|few|a little|drizzle|flurr/.test(words) ? 0.35 : 0.65);

export function read(words, { temp = 5, depth = 0, lately = 0 } = {}) {
  const w = words.toLowerCase(), falls = HOW_HARD(w), mixed = /rain|drizzle/.test(w) && /snow|flurr|pellet/.test(w);
  const snow = /snow|flurr|pellet|ice crystal|blizzard/.test(w) ? (mixed ? falls * 0.6 : falls) : 0;
  const rain = /rain|drizzle|hail|squall/.test(w) || (/shower|precipitation/.test(w) && !snow) || (/thunder/.test(w) && !snow) ? (mixed ? falls * 0.6 : Math.max(falls, /thunder/.test(w) ? 0.65 : 0)) : 0;
  const fog = /dense fog/.test(w) ? 1 : /fog/.test(w) ? 0.8 : /mist|smoke|haze/.test(w) ? 0.45 : 0;
  const cloud = /mostly cloudy|mainly cloudy/.test(w) ? 0.8 : /partly|mix of|sun and cloud|few cloud/.test(w) ? 0.5 : /mainly|mostly/.test(w) ? 0.18 : /sunny|clear/.test(w) ? 0.04 : /shower|flurr/.test(w) ? 0.82 : 1;
  return {
    cloud, rain, snow, fog, thunder: /thunder/.test(w),
    wet: rain ? 1 : lately > 0 && temp > 0 ? 0.5 : 0, // still drying, if there's been any in the last hour
    cover: Math.max(Math.min(1, depth / 5), snow * 0.3) // five centimetres hides the grass
  };
}

export async function toronto(get = fetch) {
  const json = async (url) => { const r = await get(url, { headers: { accept: "application/json" } }); if (!r.ok) throw new Error(`${r.status} from Environment Canada`); return r.json(); };
  const [city, station] = await Promise.all([json(CITY), json(STATION).catch(() => null)]); // it can do without the station
  const c = city.properties.currentConditions ?? {}, next = city.properties.hourlyForecastGroup?.hourlyForecasts?.[0] ?? {}, en = (q) => q?.value?.en ?? null;
  const ground = (station?.features ?? []).map((f) => f.properties), first = (k) => ground.map((p) => p[k]).find((v) => typeof v === "number") ?? null;
  const words = c.condition?.en || next.condition?.en, temp = en(c.temperature) ?? first("air_temp") ?? en(next.temperature); // some hours nobody writes down what it's like. Then: what they expected it to be
  if (!words || temp === null) throw new Error("Environment Canada has nothing to say");
  return { at: c.timestamp?.en ?? city.properties.lastUpdated, words, temp: Math.round(Number(temp)), wind: Number(en(c.wind?.speed)) || 0, ...read(words, { temp: Number(temp), depth: first("snw_dpth") ?? 0, lately: first("pcpn_amt_pst1hr") ?? 0 }) };
}
