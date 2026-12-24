"""Draws screens saved by run.sh. python draw.py sheet.png folder/Bank.txt folder/Lab.txt ..."""
import sys,os,subprocess
from PIL import Image,ImageDraw,ImageFont
D='/usr/share/fonts/truetype/liberation/LiberationSans-'; bg=Image.new('RGB',(1920,1080),(120,150,180))
g=lambda v:max(0,min(255,int(255*max(0,float(v))**(1/2.2)))); 
def draw(n):
    im=bg.copy().convert('RGBA'); ov=None
    for l in open(n):
        p=l.rstrip('\n').split(' ')
        ov=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(ov)
        if p[0]=='B': x,y,w,h=map(float,p[1:5]); d.rectangle([x,y,x+w-1,y+h-1],fill=(*map(g,p[5:8]),int(255*min(1,float(p[8])))))
        elif p[0]=='L': d.line([tuple(map(float,p[1:3])),tuple(map(float,p[3:5]))],fill=(*map(g,p[6:9]),255),width=max(1,round(float(p[5]))))
        elif p[0]=='V': q=list(map(float,p[1:])); d.polygon([tuple(q[0:2]),tuple(q[2:4]),tuple(q[4:6])],fill='white')
        else:
            F=ImageFont.truetype(D+('Bold' if p[4]=='1' else 'Regular')+'.ttf',int(p[3])/.75); d.text((float(p[1]),float(p[2])),' '.join(p[9:]),font=F,fill=(*map(g,p[5:8]),int(255*min(1,float(p[8])))))
        im.alpha_composite(ov)
    return im.convert('RGB').resize((960,540),Image.LANCZOS)
ns=sys.argv[2:]; W=2; S=Image.new('RGB',(960*W,540*((len(ns)+1)//W)))
for i,n in enumerate(ns): S.paste(draw(n),(960*(i%W),540*(i//W)))
S.save(sys.argv[1])
