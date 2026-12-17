"""Prepare Styler widget images (run locally; inputs/outputs are private, never committed).

usage: python3 prep_styler_images.py <src_dir> <out_dir>
  src_dir/layers/*  try-on layers from the Life Dashboard (896x1189, same canvas)
  src_dir/thumbs/*  product photos, named by item id (T04.webp ...)
Crops every layer to the widget figure window (same crop for all, so they stay aligned)
and shrinks product photos to small tiles.
"""
import os, sys
from PIL import Image

CROP = (208, 32, 687, 1189)   # figure window: head to shoes, widget figure aspect (~140x338pt)
FIG_W = 360                   # px; widget figure is ~140pt wide
THUMB = 150                   # px, longest side

def main(src, out):
    os.makedirs(out, exist_ok=True)
    for f in sorted(os.listdir(os.path.join(src, 'layers'))):
        im = Image.open(os.path.join(src, 'layers', f)).crop(CROP)
        h = round(im.height * FIG_W / im.width)
        im = im.resize((FIG_W, h), Image.LANCZOS)
        name = os.path.splitext(f)[0]
        if im.mode in ('RGBA', 'LA', 'P') and im.convert('RGBA').getextrema()[3][0] < 255:
            im.convert('RGBA').save(os.path.join(out, name + '.webp'), 'WEBP', quality=78, method=6)
        else:
            im.convert('RGB').save(os.path.join(out, name + '.jpg'), 'JPEG', quality=80, optimize=True)
    for f in sorted(os.listdir(os.path.join(src, 'thumbs'))):
        im = Image.open(os.path.join(src, 'thumbs', f)).convert('RGBA')
        im.thumbnail((THUMB, THUMB), Image.LANCZOS)
        im.save(os.path.join(out, 'w_' + os.path.splitext(f)[0] + '.webp'), 'WEBP', quality=80, method=6)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
