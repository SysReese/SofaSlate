"""Prepare the Norwegian originals in ignored staging without replacing app assets."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / '.local/materials/norway-wallpapers'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Folder with <wallpaper-id>-original.jpg files')
    args = parser.parse_args()
    sources = json.loads((ROOT / 'app/assets/wallpapers/SOURCES.json').read_text(encoding='utf-8'))
    inputs = [(photo, args.source / (photo['id'] + '-original.jpg')) for photo in sources]
    for photo, path in inputs:
        if not path.is_file() or sha256(path.read_bytes()).hexdigest() != photo['originalSha256']:
            parser.error('Missing or unexpected original: ' + str(path))
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for photo, path in inputs:
        with Image.open(path) as original:
            image = ImageOps.exif_transpose(original).convert('RGB')
            crop = ImageOps.fit(image, (1920, 1080), Image.Resampling.LANCZOS,
                                centering=(.5, .35 if photo['id'] == 'segla' else .5))
        crop.save(OUTPUT / (photo['id'] + '.jpg'), quality=92, subsampling=0,
                  optimize=True, progressive=False)
        crop.resize((512, 288), Image.Resampling.LANCZOS).save(
            OUTPUT / (photo['id'] + '-thumb.jpg'), quality=87, optimize=True)
    print('Prepared', len(inputs), 'backgrounds and thumbnails in', OUTPUT)
    print('Review before copying. App assets and original photographs are unchanged.')


if __name__ == '__main__':
    main()
