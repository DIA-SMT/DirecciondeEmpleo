import { abrir, dormir } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const B = 'http://localhost:8130/';
const { c, ev, cerrar } = await abrir();
await c('Page.enable'); await c('Runtime.enable'); await c('Emulation.setScrollbarsHidden', { hidden: true });
await c('Emulation.setDeviceMetricsOverride', { width: 1440, height: 810, deviceScaleFactor: 4 / 3, mobile: false });
const foto = async (nombre) => { await dormir(1800); const r = await c('Page.captureScreenshot', { format: 'png' }); writeFileSync(nombre + '.png', Buffer.from(r.data, 'base64')); console.log('foto', nombre) };
let k = 0; const ir = async (url) => { const [a, h = ''] = url.split('#'); await c('Page.navigate', { url: a + '?f=' + (++k) + (h ? '#' + h : '') }); await dormir(2800) };
const post = (r, o) => ev(`fetch('/api/${r}',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(${JSON.stringify(o)})}).then(x=>x.json()).then(j=>j.error||'ok')`);
const bajar = sel => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});const y=e.getBoundingClientRect().top+scrollY-90;scrollTo({top:y,behavior:'instant'});return Math.round(y)})()`);
// portada
await ir(B); await foto('a-portada');
console.log(await bajar('#cursos-pub, section:has(h2)'));
await ev(`[...document.querySelectorAll('h2')].map(h=>h.innerText).join(' | ')`).then(console.log);
// oficina: quién tiene CV
console.log(await post('equipo/entrar', { mail: 'equipo@example.com', clave: 'prueba-123' }));
await ir(B + '#panel'); await foto('f-panel');
console.log(await ev(`fetch('/api/datos').then(x=>x.json()).then(d=>JSON.stringify(d.pers.map(p=>[p.n,p.mail,p.cvOk,p.et,p.cs.length])))`));
await ir(B + '#empresas'); await foto('e-empresas');
await ev(`[...document.querySelectorAll('button')].find(b=>/^Salir$/.test(b.innerText.trim()))?.click()`); await dormir(1500);
cerrar();
