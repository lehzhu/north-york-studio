// Which projects can open inside the homepage? Each one's own site has to allow it. Browsers go by frame-ancestors in its
// Content-Security-Policy if there is one, and by X-Frame-Options if there isn't, so that's what is looked at here. A project that
// says no, or doesn't answer, still opens: in a tab of its own, as links do.
import { ITEMS } from "../site/content.js";

const US = "https://northyorkstudio.com";

export function allows(headers) {
  const policies = (headers.get("content-security-policy") ?? "").toLowerCase().split(",");
  const rules = policies.map((p) => p.split(";").map((rule) => rule.trim().split(/\s+/)).find(([name]) => name === "frame-ancestors")).filter(Boolean);
  if (!rules.length) return !headers.has("x-frame-options");
  return rules.every(([, ...who]) => who.some((w) => w === US || w === "*" || w === "https:"));
}

export async function opens(item, get = fetch) {
  if (item.apart) return false;
  if (new URL(item.href).hostname.endsWith(".northyorkstudio.com")) return true; // ours, and a Worker can't always call on a neighbour
  try {
    const response = await get(item.href, { signal: AbortSignal.timeout(4000) });
    await response.body?.cancel();
    return response.ok && allows(response.headers);
  } catch {
    return false;
  }
}

// Their ids
export async function frames(get) {
  const yes = await Promise.all(ITEMS.map((item) => opens(item, get)));
  return ITEMS.filter((_, i) => yes[i]).map((item) => item.id);
}
