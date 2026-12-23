// sirve la escena y guarda el video que manda el navegador
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const AQUI = new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const VID = 'C:/Users/maria/Downloads/DirecciondeEmpleo/servidor/videos/';
const T = { html: 'text/html; charset=utf-8', png: 'image/png', webp: 'image/webp', wav: 'audio/wav', mp4: 'video/mp4', json: 'application/json' };
createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]).slice(1);
  if (q.method === 'POST') { const b = []; q.on('data', d => b.push(d)); q.on('end', () => { const f = AQUI + 'salida.' + (new URL(q.url, 'http://x').searchParams.get('ext') || 'mp4'); writeFileSync(f, Buffer.concat(b)); console.log('guardado', f, Buffer.concat(b).length); r.end('ok') }); return }
  const f = p.startsWith('migue-') ? VID + p.slice(6) : AQUI + p;
  if (!/^[\w.-]+$/.test(p) || !existsSync(f)) { r.statusCode = 404; return r.end() }
  r.setHeader('content-type', T[p.split('.').pop()] || 'application/octet-stream'); r.setHeader('accept-ranges', 'bytes');
  const d = readFileSync(f), m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
  if (m) { const i = m[1] ? +m[1] : d.length - +m[2], j = m[1] && m[2] ? +m[2] : d.length - 1; r.statusCode = 206; r.setHeader('content-range', `bytes ${i}-${j}/${d.length}`); return r.end(d.subarray(i, j + 1)) }
  r.end(d);
}).listen(8140, '127.0.0.1', () => console.log('escena en 8140'));
