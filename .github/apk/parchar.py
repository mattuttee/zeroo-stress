"""Ajustes al proyecto Android que arma Capacitor: permisos de alarma exacta
(para que los avisos lleguen a la hora) y número de versión."""
import os, re, pathlib

man = pathlib.Path('android/app/src/main/AndroidManifest.xml')
s = man.read_text()
permisos = (
    '    <!-- Avisos a la hora exacta: Android 13 o más (agenda y recordatorios) y Android 12 -->\n'
    '    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />\n'
    '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32" />\n'
)
if 'USE_EXACT_ALARM' not in s:
    s = s.replace('</manifest>', permisos + '</manifest>')
man.write_text(s)

gradle = pathlib.Path('android/app/build.gradle')
g = gradle.read_text()
n = os.environ.get('GITHUB_RUN_NUMBER', '1')
g = re.sub(r'versionCode \d+', f'versionCode {n}', g)
g = re.sub(r'versionName "[^"]*"', f'versionName "1.0.{n}"', g)
gradle.write_text(g)
print('permisos y versión listos: 1.0.' + n)
