"""Build transparent, legible small icons from the original generated mark (Pillow)."""
from PIL import Image, ImageOps, ImageDraw
from pathlib import Path
source=Image.open('public/brand/hush-mark-source.png').convert('L')
mask=ImageOps.invert(source).point(lambda p: 0 if p<40 else min(255,int((p-40)*255/180)))
mask=mask.crop(mask.getbbox())
for size in [16,32,48,128,256]:
 canvas=Image.new('RGBA',(size,size),(0,0,0,0))
 ImageDraw.Draw(canvas).rounded_rectangle((0,0,size-1,size-1),radius=size*.24,fill='#c7ecd8')
 scaled=ImageOps.contain(mask,(int(size*.56),int(size*.68)),Image.Resampling.LANCZOS)
 ink=Image.new('RGBA',scaled.size,'#101413');ink.putalpha(scaled)
 canvas.alpha_composite(ink,((size-scaled.width)//2,(size-scaled.height)//2))
 canvas.save(f'extension/icons/{size}.png' if size!=256 else 'public/brand/hush-mark.png',optimize=True)
