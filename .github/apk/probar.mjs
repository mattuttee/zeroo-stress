// Corre adentro de la app (WebView) con las herramientas de Chrome, y saca capturas en el medio
import fs from 'node:fs';
import { execSync } from 'node:child_process';
const espera = ms => new Promise(r => setTimeout(r, ms));
const foto = n => { try { execSync(`adb exec-out screencap -p > prueba/${n}.png`); } catch (e) { console.log('sin captura', n); } };
const res = {};
// La de prueba guarda con otro prefijo (zsp_) y tiene que mostrar el cartel PRUEBA
const PRUEBA = process.env.VARIANTE === 'prueba';
const PFX = PRUEBA ? 'zsp' : 'zs';
res.variante = PRUEBA ? 'prueba' : 'normal';
try {
  const paginas = await (await fetch('http://127.0.0.1:9222/json')).json();
  const pag = paginas.find(p => p.type === 'page') || paginas[0];
  res.pagina = pag && pag.url;
  const ws = new WebSocket(pag.webSocketDebuggerUrl);
  await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
  let n = 0;
  const esperan = new Map();
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && esperan.has(m.id)) { esperan.get(m.id)(m); esperan.delete(m.id); } };
  const js = expr => new Promise(ok => {
    const id = ++n;
    esperan.set(id, ok);
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } }));
  });
  const ver = async (nombre, expr) => {
    const r = await js(expr);
    const v = r.result || {};
    res[nombre] = v.exceptionDetails ? 'ERROR: ' + JSON.stringify(v.exceptionDetails).slice(0, 400) : (v.result ? v.result.value : r);
    console.log(nombre, '=>', JSON.stringify(res[nombre]));
  };
  await ver('url', 'location.href');
  await ver('version', "document.documentElement.innerHTML.match(/APP_V = '([^']+)'/)?.[1]");
  await ver('nativo', '!!(window.Capacitor && Capacitor.isNativePlatform())');
  await ver('canal', "document.documentElement.classList.contains('canal-prueba') ? 'prueba' : 'todos'");
  res.canalBien = res.canal === (PRUEBA ? 'prueba' : 'todos');
  await ver('plugin', '!!(window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications)');
  await ver('pantalla', "['boot','auth','app'].filter(k => !document.getElementById(k).classList.contains('hide'))");
  await ver('sinGoogle', "(() => { const g = document.getElementById('bGoogle'); return g ? g.classList.contains('hide') : 'sin botón'; })()");
  await ver('entrar', "(async () => { const b = document.getElementById('bLocal'); if (b) b.click(); await new Promise(r => setTimeout(r, 5000)); return ['boot','auth','app'].filter(k => !document.getElementById(k).classList.contains('hide')); })()");
  await espera(1500);
  foto('2-tablero');
  await ver('permiso', 'Capacitor.Plugins.LocalNotifications.checkPermissions()');
  await ver('exacto', 'Capacitor.Plugins.LocalNotifications.checkExactNotificationSetting ? Capacitor.Plugins.LocalNotifications.checkExactNotificationSetting() : "no existe"');
  await ver('local', `localStorage.getItem('${PFX}_v2_local')`);
  await ver('anotar', `(async () => { const d = new Date(Date.now() + 40 * 60000); const otroDia = d.getDate() !== new Date().getDate(); const txt = (otroDia ? 'mañana' : 'hoy') + ' a las ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') + ' llamar a Juan'; const i = document.getElementById('input'); i.value = txt; i.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('send').click(); await new Promise(r => setTimeout(r, 6000)); return { txt, tareas: JSON.parse(localStorage.getItem('${PFX}_v2_tareas') || '[]').map(t => [t.texto, t.fecha, t.hora_fija, t.franja]) }; })()`);
  foto('3-anotada');
  await ver('pendientes', 'Capacitor.Plugins.LocalNotifications.getPending().then(r => r.notifications.map(x => ({ id: x.id, body: x.body, at: x.schedule && x.schedule.at })))');
  await ver('prueba', "(async () => { document.getElementById('open-config').click(); await new Promise(r => setTimeout(r, 1200)); document.getElementById('local-box').scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 600)); document.getElementById('local-test').click(); await new Promise(r => setTimeout(r, 1500)); return { aviso: document.getElementById('toast').textContent, estado: document.getElementById('local-estado').textContent }; })()");
  foto('4-ajustes');
  await espera(9000);
  try { execSync('adb shell cmd statusbar expand-notifications'); } catch (e) { /* nada */ }
  await espera(2500);
  foto('5-aviso');
  try { execSync('adb shell cmd statusbar collapse'); } catch (e) { /* nada */ }
  await ver('errores', `JSON.parse(localStorage.getItem('${PFX}_v2_log') || '[]').filter(e => e.tipo === 'error')`);
  ws.close();
} catch (e) {
  res.fallo = String((e && e.stack) || e);
  console.log('FALLO', res.fallo);
}
fs.writeFileSync('prueba/resultado.json', JSON.stringify(res, null, 2));
