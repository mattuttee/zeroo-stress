"""Achica las capturas del emulador y las escribe en el registro (en base64, en partes)."""
import base64, io, pathlib
from PIL import Image
for f in sorted(pathlib.Path('prueba').glob('*.png')):
    try:
        im = Image.open(f).convert('RGB')
        im.thumbnail((432, 960))
        b = io.BytesIO()
        im.save(b, 'JPEG', quality=72)
        d = base64.b64encode(b.getvalue()).decode()
        print(f'===== FOTO {f.stem} {len(d)} =====')
        for i in range(0, len(d), 4000):
            print('FOTO|' + f.stem + '|' + d[i:i + 4000])
    except Exception as e:
        print('sin foto', f, e)
