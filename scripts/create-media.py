"""Rebuild launch media with Pillow, ReportLab, PyMuPDF (optional local authoring dependencies)."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import fitz
ROOT=Path(__file__).resolve().parent.parent
media=ROOT/'assets/media'
photo=Image.open(media/'bradley-instagram-portrait.jpg').convert('RGB')
for width in (320,640,960):
    resized=photo.copy();resized.thumbnail((width,2000));resized.save(media/('bradley-portrait-%s.webp'%width),'WEBP',quality=84)
photo.save(media/'bradley-portrait.webp','WEBP',quality=86)
serif='/System/Library/Fonts/Supplemental/Georgia Bold.ttf'
sans='/System/Library/Fonts/Supplemental/Arial.ttf'
card=Image.new('RGB',(1200,630),'#f8f5f0');draw=ImageDraw.Draw(card)
thumb=ImageOps.fit(photo,(395,500),centering=(.5,.35));card.paste(thumb,(55,65))
draw.text((495,100),'THE OFFICIAL HOME OF',font=ImageFont.truetype(sans,18),fill='#65615d')
for i,line in enumerate(['Bradley','Minnich.']):draw.text((490,155+i*91),line,font=ImageFont.truetype(serif,80),fill='#171717')
draw.text((495,378),'Brad the Fun Man',font=ImageFont.truetype(sans,28),fill='#65615d')
draw.line((495,457,1135,457),fill='#e4ded6',width=2)
draw.text((495,490),'WATCH  /  LINKS  /  MERCH  /  PARTNERSHIPS',font=ImageFont.truetype(sans,17),fill='#171717')
draw.text((495,532),'bradleyminnich.com',font=ImageFont.truetype(sans,20),fill='#65615d')
card.save(media/'social-card.jpg',quality=90,optimize=True)
# PDF media kit
pdfmetrics.registerFont(TTFont('Georgia', '/System/Library/Fonts/Supplemental/Georgia.ttf'))
pdfmetrics.registerFont(TTFont('Georgia-Bold',serif))
pdfmetrics.registerFont(TTFont('Arial',sans))
pdfmetrics.registerFont(TTFont('Arial-Bold','/System/Library/Fonts/Supplemental/Arial Bold.ttf'))
target=ROOT/'assets/bradley-minnich-media-kit.pdf';c=canvas.Canvas(str(target),pagesize=(612,792));c.setTitle('Bradley Minnich | Official Media Kit');c.setAuthor('Bradley Minnich')
bg='#f8f5f0';ink='#171717';muted='#65615d';line='#e4ded6'
c.setFillColor(HexColor(bg));c.rect(0,0,612,792,fill=1,stroke=0)
def text(x,y,t,font='Arial',size=10,color=ink):c.setFillColor(HexColor(color));c.setFont(font,size);c.drawString(x,y,t)
def para(t,x,y,w=510,size=10,color=muted,font='Arial',leading=15):
    style=ParagraphStyle('body',fontName=font,fontSize=size,leading=leading,textColor=HexColor(color))
    p=Paragraph(t,style);_,h=p.wrap(w,500);p.drawOn(c,x,y-h);return y-h
text(40,752,'OFFICIAL MEDIA KIT / DECEMBER 2026',size=8,color=muted)
text(38,698,'Bradley',font='Georgia-Bold',size=43)
text(38,650,'Minnich.',font='Georgia-Bold',size=43)
text(40,618,'BRAD THE FUN MAN',font='Arial-Bold',size=11)
para('New Hampshire creator. Short-form entertainment, trick shots, challenges, and a sense of humor.',40,593,w=320,size=11,leading=17)
c.drawImage(str(media/'bradley-instagram-portrait.jpg'),405,550,width=166,height=208,mask='auto',preserveAspectRatio=True,anchor='c')
c.setStrokeColor(HexColor(line));c.line(40,526,572,526)
text(40,497,'164K',font='Georgia-Bold',size=31)
text(154,507,'Instagram followers',font='Arial-Bold',size=11)
text(154,490,'Verified on official profile - December 14, 2026',size=8,color=muted)
c.linkURL('https://www.instagram.com/bradleyminnich/',(40,480,570,520),relative=0)
text(40,450,'Let’s create something people actually watch.',font='Georgia-Bold',size=21)
para('I bring a lighthearted approach to sports, challenges, funny fails, and everyday moments. I’m interested in brand collaborations that fit naturally into the content.',40,428,w=525,size=10.5,leading=16)
text(40,365,'WAYS TO WORK TOGETHER',font='Arial-Bold',size=8,color=muted)
items=['Instagram Reels & TikTok campaigns','YouTube Shorts integrations','Product demos & unboxings','Affiliate campaigns & ambassadorships','Long-term partnerships','Custom creative campaigns']
for i,item in enumerate(items):text(40+(i%2)*270,339-(i//2)*24,item,size=10)
c.line(40,265,572,265)
text(40,239,'See the content.',font='Georgia-Bold',size=22)
links=[('YouTube / @bradthefunman','https://www.youtube.com/@bradthefunman'),('TikTok / @bradthefunman','https://www.tiktok.com/@bradthefunman'),('Instagram / @bradleyminnich','https://www.instagram.com/bradleyminnich/')]
for i,(label,url) in enumerate(links):
    y=213-i*21;text(40,y,label,size=10);c.linkURL(url,(40,y-3,340,y+12),relative=0)
text(40,121,'Have a good idea?',font='Georgia-Bold',size=22)
text(40,96,'collabwithbradley@gmail.com',font='Arial-Bold',size=12)
c.linkURL('mailto:collabwithbradley@gmail.com',(40,91,350,111),relative=0)
text(40,72,'Audience details, campaign examples, and tailored proposals available on request.',size=9,color=muted)
c.line(40,52,572,52)
text(40,32,'bradleyminnich.com',size=9,color=muted)
c.linkURL('https://bradleyminnich.com/media-kit/',(40,27,200,44),relative=0)
text(490,32,'MEDIA KIT / 01',size=8,color=muted)
c.showPage();c.save()
render=ROOT.parent/'media-kit-review.png';doc=fitz.open(target);doc[0].get_pixmap(matrix=fitz.Matrix(1.7,1.7)).save(str(render));print('Created optimized photos, social card, and one-page media kit.')
