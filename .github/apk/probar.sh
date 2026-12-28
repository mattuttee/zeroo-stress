#!/bin/bash
# Prueba la APK en un Android (emulador): instalar, abrir, entrar sin cuenta,
# anotar algo con hora, ver que quedó programado en el teléfono y que el aviso
# de prueba llega. Deja capturas y registros en prueba/.
set -x
mkdir -p prueba
# VARIANTE=prueba prueba "Zeroo Prueba" (otro paquete, abre el link de prueba)
if [ "$VARIANTE" = "prueba" ]; then PAQ=com.zeroostress.prueba; APK=salida/zeroo-prueba.apk; else PAQ=com.zeroostress.app; APK=salida/zeroo-stress.apk; fi
export VARIANTE
adb wait-for-device
adb install -r -g "$APK"
adb shell am start -W -n $PAQ/.MainActivity
# Esperar a que la app esté andando (si el emulador la cierra mientras termina de arrancar, se abre de nuevo)
PID=""
for i in $(seq 1 12); do
  sleep 5
  PID=$(adb shell pidof $PAQ | tr -d '\r')
  if [ -z "$PID" ]; then echo "la app no está andando ($i): se abre de nuevo"; adb shell am start -W -n $PAQ/.MainActivity; fi
done
sleep 10
PID=$(adb shell pidof $PAQ | tr -d '\r')
adb exec-out screencap -p > prueba/1-al-abrir.png
echo "proceso: $PID"
adb forward tcp:9222 localabstract:webview_devtools_remote_$PID
curl -s http://127.0.0.1:9222/json > prueba/paginas.json
cat prueba/paginas.json
node .github/apk/probar.mjs
adb exec-out screencap -p > prueba/6-final.png
adb shell dumpsys notification --noredact > prueba/notificaciones-todo.txt
grep -i -A14 "pkg=$PAQ" prueba/notificaciones-todo.txt > prueba/notificaciones.txt || true
adb shell dumpsys alarm > prueba/alarmas-todo.txt
grep -i -B2 -A8 "$PAQ" prueba/alarmas-todo.txt > prueba/alarmas.txt || true
adb logcat -d > prueba/logcat-todo.txt
grep -iE "Capacitor|chromium|Console|LocalNotification|AndroidRuntime" prueba/logcat-todo.txt | tail -400 > prueba/logcat.txt || true
# Lo importante también en el registro del trabajo (los adjuntos no siempre se pueden bajar)
echo "===== NOTIFICACIONES ====="; head -80 prueba/notificaciones.txt
echo "===== ALARMAS ====="; head -50 prueba/alarmas.txt
echo "===== ERRORES DE ANDROID ====="; grep -E "AndroidRuntime|FATAL" prueba/logcat-todo.txt | head -40 || true
echo "===== LA APP EN EL REGISTRO DE ANDROID ====="; grep -iE "zeroostress|Render process|renderer process|lowmemorykiller|has died|ANR in|Capacitor" prueba/logcat-todo.txt | tail -120 || true
python3 .github/apk/fotos.py
echo listo
