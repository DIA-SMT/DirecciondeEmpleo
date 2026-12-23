// Chrome sin ventana, manejado por el protocolo de depuración (sin instalar nada)
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export async function abrir({ puerto = 9333, args = [] } = {}) {
  const perfil = mkdtempSync(join(tmpdir(), 'chv-'));
  const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, '--no-first-run', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', ...args, 'about:blank'], { stdio: 'ignore' });
  let lista; for (let i = 0; i < 50; i++) { try { lista = await (await fetch(`http://127.0.0.1:${puerto}/json`)).json(); break } catch { await new Promise(r => setTimeout(r, 200)) } }
  const ws = new WebSocket(lista.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let n = 0; const esp = new Map(), oyentes = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && esp.has(m.id)) { const [ok, no] = esp.get(m.id); esp.delete(m.id); m.error ? no(new Error(JSON.stringify(m.error))) : ok(m.result) } else oyentes.forEach(f => f(m)) };
  const c = (method, params = {}) => new Promise((ok, no) => { const id = ++n; esp.set(id, [ok, no]); ws.send(JSON.stringify({ id, method, params })) });
  const ev = async (expr) => { const r = await c('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value };
  return { c, ev, oyentes, cerrar: () => { ws.close(); ch.kill() } };
}
export const dormir = ms => new Promise(r => setTimeout(r, ms));
