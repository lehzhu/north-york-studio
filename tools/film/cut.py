# python3 tools/film/cut.py path/to/video1.mp4
# Cuts the towers, the lights along the horizon and the skies out of the drone film, into public/skate/night and public/skate/plaza.
# Needs ffmpeg and Pillow. The film is in R2: https://northyorkstudio.com/media/video1.mp4
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter
FILM=sys.argv[1]; ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/skate/'); OUT=ROOT+'night/'; os.makedirs(OUT,exist_ok=True); os.makedirs(ROOT+'plaza',exist_ok=True)
def still(at,clean): # one frame, cleaned of night noise
    f=tempfile.mktemp('.png'); subprocess.run(['ffmpeg','-v','error','-y','-ss',str(at),'-i',FILM,'-frames:v','1','-vf',f'nlmeans=s={clean}:p=5:r=9',f],check=True); return Image.open(f).convert('RGB')
F={33:still(33,2.2),3:still(3,2.2)}
# name: frame, outline, storeys
P={
 'major':(33,[(1238,795),(1237,474),(1230,472),(1230,461),(1264,456),(1264,453),(1270,452),(1270,441),(1277,438),(1292,437),(1303,437),(1304,451),(1317,451),(1318,435),(1360,435),(1361,451),(1400,451),(1404,453),(1412,455),(1462,459),(1462,470),(1456,473),(1453,481),(1453,795)],32),
 'slab':(33,[(1467,990),(1465,582),(1480,581),(1612,578),(1612,554),(1757,554),(1757,583),(1862,584),(1862,990)],20),
 'point':(33,[(946,742),(945,526),(942,524),(942,514),(980,511),(981,499),(1042,499),(1043,513),(1077,516),(1077,526),(1073,528),(1072,742)],24),
 'ridge':(33,[(126,742),(125,541),(115,540),(115,529),(150,528),(151,523),(172,523),(202,528),(202,515),(272,515),(272,529),(325,529),(325,541),(320,543),(318,742)],22),
 'blank':(33,[(554,735),(554,600),(560,594),(602,590),(603,600),(625,603),(625,735)],16),
 'pair':(3,[(170,556),(169,349),(212,346),(213,334),(240,333),(290,340),(303,344),(303,354),(327,358),(327,400),(344,398),(350,401),(350,395),(394,397),(396,403),(410,408),(420,410),(420,416),(416,420),(416,548),(330,556)],28),
 'crown':(3,[(494,558),(492,425),(488,424),(488,416),(542,414),(542,408),(582,408),(582,416),(617,419),(617,428),(614,430),(613,558)],20),
 'long':(3,[(1054,742),(1055,557),(1240,556),(1240,524),(1336,526),(1338,556),(1432,558),(1432,742)],13),
}
K=2; cut={}
for n,(f,poly,floors) in P.items():
    xs=[p[0] for p in poly]; ys=[p[1] for p in poly]; x0,y0,x1,y1=min(xs)-2,min(ys)-2,max(xs)+2,max(ys)
    im=F[f].crop((x0,y0,x1,y1)); w,h=im.size
    im=im.resize((w*K,h*K),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2,70,2))
    m=Image.new('L',(w*8,h*8),0); ImageDraw.Draw(m).polygon([((x-x0)*8,(y-y0)*8) for x,y in poly],fill=255)
    m=m.filter(ImageFilter.GaussianBlur(5)).resize((w*K,h*K),Image.LANCZOS); im.putalpha(m); cut[n]=(im,floors)
# shelf-pack
W=1664; x=y=shelf=0; place={}; order=sorted(cut,key=lambda n:-cut[n][0].height)
for n in order:
    w,h=cut[n][0].size
    if x+w>W: x=0; y+=shelf+6; shelf=0
    place[n]=(x,y); x+=w+6; shelf=max(shelf,h)
H=y+shelf; atlas=Image.new('RGBA',(W,H),(38,44,66,0)); meta={}
for n in order:
    im,fl=cut[n]; atlas.paste(im,place[n]); meta[n]={'at':[place[n][0]/W,place[n][1]/H,im.width/W,im.height/H],'aspect':round(im.width/im.height,3),'floors':fl}
atlas.save(OUT+'towers.webp',quality=80,method=6,alpha_quality=80); json.dump({'size':[W,H],'towers':meta},open(OUT+'towers.json','w'))
# the lights along the horizon, mirrored so they join up
s=F[33].crop((330,524,938,604)); s=s.resize((s.width*2,s.height*2),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,60,2)); s.save(OUT+'horizon.webp',quality=78,method=6)
# the sky itself: very soft, so it can be small
k=F[33].crop((0,0,1920,480)).filter(ImageFilter.GaussianBlur(11)).resize((640,160),Image.LANCZOS); k.save(OUT+'sky.png')
# and the winter sunset, for the plaza
still(101.6,2.4).crop((0,0,1920,606)).resize((1600,505),Image.LANCZOS).save(ROOT+'plaza/sky.webp',quality=78,method=6)
print('done:',{f:f'{os.path.getsize(OUT+f)//1024} KB' for f in sorted(os.listdir(OUT))})
