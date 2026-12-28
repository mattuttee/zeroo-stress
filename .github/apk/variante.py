"""Convierte el proyecto de la APK en la variante pedida (VARIANTE=prueba o normal).

La de prueba es otra app en el teléfono (se instala al lado de la normal, no la pisa):
otro paquete, se llama "Zeroo Prueba", tiene los ojos sobre Manteca y abre el
link de prueba (…/prueba/), donde van primero los cambios."""
import json, os, pathlib, shutil

LINK = 'https://mattuttee.github.io/zeroo-stress/'
variante = os.environ.get('VARIANTE', 'normal')
if variante not in ('normal', 'prueba'):
    raise SystemExit('VARIANTE tiene que ser normal o prueba, no ' + variante)

if variante == 'prueba':
    link = LINK + 'prueba/'
    cfg_p = pathlib.Path('capacitor.config.json')
    cfg = json.loads(cfg_p.read_text())
    cfg['appId'] = 'com.zeroostress.prueba'
    cfg['appName'] = 'Zeroo Prueba'
    cfg['server']['url'] = link
    cfg_p.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + '\n')
    for f in ('www/index.html', 'www/sin-conexion.html'):
        p = pathlib.Path(f)
        s = p.read_text()
        assert LINK in s, f'{f} no tiene el link'
        s = s.replace("'" + LINK + "'", "'" + link + "'").replace('"' + LINK + '"', '"' + link + '"')
        s = s.replace('<title>Zeroo Stress</title>', '<title>Zeroo Prueba</title>').replace('Abriendo Zeroo Stress', 'Abriendo Zeroo Prueba')
        assert link in s, f'{f}: no se cambió el link'
        p.write_text(s)
    for f in pathlib.Path('assets-prueba').iterdir():
        shutil.copyfile(f, pathlib.Path('assets') / f.name)

out = os.environ.get('GITHUB_OUTPUT')
datos = {
    'normal': dict(paquete='com.zeroostress.app', archivo='zeroo-stress.apk', fondo='#5E57C9'),
    'prueba': dict(paquete='com.zeroostress.prueba', archivo='zeroo-prueba.apk', fondo='#FFD884'),
}[variante]
if out:
    with open(out, 'a') as f:
        for k, v in datos.items():
            f.write(f'{k}={v}\n')
print('variante', variante, datos)
