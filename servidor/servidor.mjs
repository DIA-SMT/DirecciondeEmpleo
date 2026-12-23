// Servidor de Empleo: la página, las cuentas, los datos y Migue.
// En el registro quedan hora, pedido y estado: nunca datos de las personas, audios ni respuestas.
import { createServer } from 'node:http';
import { OFICIOS } from './oficios.mjs';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { hayClave, escuchar, preguntar, cerrar, hablar, mejorarCv, ayudar, APARTES } from './ia.mjs';
import { INFO, listaCursos } from './ayuda.mjs';
import { abrirBase } from './base.mjs';
import { reglas } from './reglas.mjs';
import { Aviso, texto, correo, clave, cifrar, coincide, huella, codigo } from './util.mjs';
import { hayCorreo, mandar, foto, avisosDe, correoClave, SITIO } from './correo.mjs';

export const TOTAL = 4; // preguntas por práctica de entrevista
const MAX_AUDIO = 5_000_000; // 90 segundos en WAV de 16 kHz, en base64, son unos 3,9 MB
const MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA;
const PROD = process.env.NODE_ENV === 'production', GALLETA = PROD ? '__Host-empleo' : 'empleo';

export const base = await abrirBase();
// Avisos por correo: cada cambio se compara con cómo estaba cada persona antes; los correos salen recién cuando el cambio quedó guardado
{
  const cambiar = base.cambiar;
  base.cambiar = fn => {
    if (!hayCorreo()) return cambiar(fn);
    let L = [];
    const r = cambiar(S => { const antes = foto(S), s = fn(S); L = avisosDe(antes, S); return s; });
    r.then(() => { for (const [para, tipo, d] of L) mandar(para, tipo, d); }, () => {});
    return r;
  };
}

// ---------- límites, en memoria
const intentos = new Map();
function limite(que, quien, max, ventana, aviso = 'Demasiados intentos. Probá de nuevo en unos minutos.') {
  const k = que + '|' + quien, t = Date.now(), v = intentos.get(k);
  if (!v || t > v.hasta) intentos.set(k, { n: 1, hasta: t + ventana }); else if (++v.n > max) throw new Aviso(429, aviso);
  if (intentos.size > 5000) for (const [c, x] of intentos) if (t > x.hasta) intentos.delete(c);
}
let dia = '', gastado = 0;
function cuidarGasto(id) {
  limite('migue', id, Number(process.env.MAX_PEDIDOS) || 60, 10 * MIN, 'Hiciste muchos pedidos seguidos. Probá de nuevo en unos minutos.');
  const h = new Date().toISOString().slice(0, 10); if (dia !== h) { dia = h; gastado = 0; }
  if (gastado >= (Number(process.env.TOPE_USD_DIA) || 1)) throw new Aviso(503, 'Por hoy Migue llegó a su límite. Volvé mañana.');
}
// X-Real-IP solo vale si la pone nuestro nginx; si no, cualquiera podría inventarla
const ipDe = q => (process.env.DETRAS_DE_NGINX === '1' && q.headers['x-real-ip']) || q.socket.remoteAddress || '?';

async function cuerpo(q, max) {
  if (!String(q.headers['content-type']).startsWith('application/json')) throw new Aviso(415, 'Pedido inválido.');
  // los demás proyectos del servidor comparten dominio raíz: solo se aceptan pedidos hechos desde nuestra página
  const o = q.headers.origin;
  if (o && o.replace(/^https?:\/\//, '') !== q.headers.host) throw new Aviso(403, 'Pedido inválido.');
  let n = 0; const partes = [];
  for await (const p of q) { n += p.length; if (n > max) throw new Aviso(413, 'Es demasiado largo.'); partes.push(p); }
  try { const j = JSON.parse(Buffer.concat(partes).toString('utf8')); if (j && typeof j === 'object' && !Array.isArray(j)) return j; } catch { /* sigue */ }
  throw new Aviso(400, 'Pedido inválido.');
}

// ---------- sesiones
const tokenDe = q => { const m = String(q.headers.cookie || '').match(new RegExp('(?:^|; )' + GALLETA + '=([\\w-]+)')); return m && m[1]; };
async function quienEs(q) {
  const t = tokenDe(q); if (!t) return null;
  const [s] = await base.q('select s.persona_id, e.correo, e.nombre from sesiones s left join equipo e on e.correo=s.equipo_correo where s.huella=$1 and s.vence>now()', [huella(t)]);
  if (!s) return null;
  if (s.correo) return { equipo: { correo: s.correo, nombre: s.nombre } };
  const p = base.S.personas.find(x => x.id === s.persona_id);
  return p ? { persona: p } : null;
}
const exigir = async q => { const yo = await quienEs(q); if (!yo) throw new Aviso(401, 'Tu sesión venció. Ingresá de nuevo.'); return yo; };
const galleta = (r, t, seg) => r.setHeader('Set-Cookie', `${GALLETA}=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seg}${PROD ? '; Secure' : ''}`);
async function iniciar(r, { persona, equipo }) {
  const t = randomBytes(32).toString('base64url'), dura = equipo ? 12 * HORA : 30 * DIA;
  await base.q('delete from sesiones where vence<now()');
  await base.q('insert into sesiones values ($1,$2,$3,$4)', [huella(t), persona || null, equipo || null, new Date(Date.now() + dura).toISOString()]);
  galleta(r, t, dura / 1000);
}
const ver = quien => reglas(base.S).vista(quien);
const verPersona = id => ver({ persona: base.S.personas.find(p => p.id === id) });
const pedido = cod => ({ pedido: reglas(base.S).EMPRESA.ver(cod) });

// ---------- práctica de entrevista
const corto = (x, n) => (typeof x === 'string' ? x.trim().slice(0, n) : '');
const textos = (x, cant, n) => (Array.isArray(x) ? x : []).slice(0, cant).map(t => corto(t, n)).filter(Boolean);
function practica(b) {
  const puesto = corto(b.puesto, 80); if (!puesto) throw new Aviso(400, 'Falta elegir el puesto.');
  const charla = (Array.isArray(b.charla) ? b.charla : []).slice(0, TOTAL + APARTES).map(x => ({ pregunta: corto(x?.p, 500), respuesta: corto(x?.r, 2500), aparte: x?.x === true })).filter(x => x.pregunta && x.respuesta);
  if (!charla.length) throw new Aviso(400, 'Todavía no hay respuestas.');
  // del CV se toma solo esto: nunca nombre, DNI, celular ni barrio
  const cv = {
    perfil: corto(b.cv?.perfil, 800), cursos: textos(b.cv?.cursos, 10, 120), habilidades: textos(b.cv?.habilidades, 15, 60),
    experiencia: (Array.isArray(b.cv?.experiencia) ? b.cv.experiencia : []).slice(0, 8).map(x => ({ puesto: corto(x?.puesto, 100), tareas: corto(x?.tareas, 400) })),
  };
  return { puesto, cv, charla, total: TOTAL };
}
const MIGUE = {
  '/api/entrevista/escuchar': b => {
    const a = typeof b.audio === 'string' ? b.audio : '';
    if (!a.startsWith('UklGR') || !/^[A-Za-z0-9+/]+=*$/.test(a)) throw new Aviso(400, 'No pude leer el audio.'); // "RIFF" en base64
    return escuchar(a);
  },
  '/api/entrevista/pregunta': b => { const p = practica(b); if (p.charla.filter(x => !x.aparte).length > TOTAL) throw new Aviso(400, 'La práctica ya terminó.'); return preguntar(p); },
  '/api/entrevista/cierre': b => cerrar(practica(b)),
  '/api/entrevista/voz': b => { const t = corto(b.texto, 700); if (!t) throw new Aviso(400, 'Falta el texto.'); return hablar(t); },
  '/api/cv/mejorar': b => {
    const experiencias = (Array.isArray(b.experiencias) ? b.experiencias : []).slice(0, 15).map(x => ({ puesto: corto(x?.puesto, 150), tareas: corto(x?.tareas, 1000) }));
    const o = {
      puesto: corto(b.puesto, 120), perfil: corto(b.perfil, 2000), cuenta: corto(b.cuenta, 1000), primerTrabajo: b.primerTrabajo === true, experiencias,
      estudios: (Array.isArray(b.estudios) ? b.estudios : []).slice(0, 10).map(x => ({ nivel: corto(x?.nivel, 40), estado: corto(x?.estado, 40), titulo: corto(x?.titulo, 150) })),
      cursos: textos(b.cursos, 10, 120), habilidades: textos(b.habilidades, 30, 80), disponibilidad: textos(b.disponibilidad, 8, 40),
    };
    if (!o.puesto && !o.perfil && !o.cuenta && !o.estudios.length && !o.habilidades.length && !experiencias.some(x => x.puesto || x.tareas)) throw new Aviso(400, 'Contestá alguna pregunta primero.');
    return mejorarCv(o);
  },
};

// ---------- uso de Migue, para el tablero de la oficina: cuántas veces por día y cuántas personas distintas.
// No se guarda nada de lo que se dijo ni se muestra quién lo usó.
const MODOS = ['escrito', 'oral', 'camara'];
const hoyAR = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10); // día en Tucumán
function contar(tipo, persona) {
  base.q('insert into uso values ($1, $2, 1) on conflict (dia, tipo) do update set n = uso.n + 1', [hoyAR(), tipo]).catch(e => console.error('uso', e.message));
  if (persona) base.q('insert into uso_personas values ($1, $2) on conflict do nothing', [tipo, persona]).catch(() => {});
}
function contarMigue(ruta, b, persona) {
  if (ruta === '/api/entrevista/pregunta' && Array.isArray(b.charla) && b.charla.filter(x => x?.x !== true).length === 1) {
    contar('entrevista', persona); if (MODOS.includes(b.modo)) contar('entrevista-' + b.modo);
  }
  if (ruta === '/api/entrevista/cierre') contar('entrevista-fin', persona);
  if (ruta === '/api/cv/mejorar') contar('cv', persona);
}
// la oficina recibe además el uso de Migue
const verTodo = async yo => { const d = ver(yo); if (d.rol === 'oficina') d.uso = await usoDe(); return d; };
async function usoDe() {
  const dias = await base.q("select to_char(dia, 'YYYY-MM-DD') as d, tipo, n from uso where dia > current_date - 400 order by dia");
  const per = await base.q('select tipo, count(*)::int as n from uso_personas group by tipo');
  return { dias: dias.map(r => [r.d, r.tipo, Number(r.n)]), personas: Object.fromEntries(per.map(r => [r.tipo, Number(r.n)])) };
}

// ---------- chat de ayuda: abierto a cualquiera, con límite por conexión y el mismo tope diario
async function ayuda(q) {
  const b = await cuerpo(q, 30_000), yo = await quienEs(q), ip = ipDe(q);
  limite('ayuda', ip, Number(process.env.MAX_AYUDA) || 30, 10 * MIN, 'Hiciste muchas preguntas seguidas. Probá de nuevo en unos minutos.');
  if (!hayClave()) throw new Aviso(503, 'Migue no está disponible ahora.');
  cuidarGasto(yo?.persona?.id || 'ip:' + ip);
  const charla = (Array.isArray(b.charla) ? b.charla : []).slice(-12).map(x => ({ de: x?.de === 'm' ? 'm' : 'p', t: corto(x?.t, 600) })).filter(x => x.t);
  if (charla.at(-1)?.de !== 'p') throw new Aviso(400, 'Escribí tu pregunta.');
  const { usd, ...salida } = await ayudar({ charla, info: INFO, cursos: listaCursos(ver(null).cursos), conCuenta: Boolean(yo?.persona) });
  gastado += usd; console.log(new Date().toISOString(), '/api/ayuda', 200, 'usd', usd.toFixed(5), 'hoy', gastado.toFixed(4));
  contar('ayuda', yo?.persona?.id);
  return salida;
}

// ---------- pedidos
const LEER = {
  '/api/oficios': () => OFICIOS.map(([n, s]) => [n, s]),
  '/api/version': () => ({ v: base.S.v }),
  '/api/datos': async q => ({ ...await verTodo(await quienEs(q)), correo: hayCorreo() }),
  '/api/entrevista/estado': async q => ({ ia: hayClave() && Boolean((await quienEs(q))?.persona), total: TOTAL }),
};
const MAL = 'El correo o la contraseña no coinciden.';
const ENVIAR = {
  async '/api/cuenta/crear'(b, q, r) {
    limite('crear', ipDe(q), 40, HORA); // en la oficina varias personas pueden compartir la misma conexión
    const mail = correo(b.mail), guardada = await cifrar(clave(b.clave));
    if ((await base.q('select 1 from cuentas where correo=$1', [mail])).length) throw new Aviso(409, 'Ya hay una cuenta con ese correo. Ingresá.');
    let p, msg = '¡Cuenta creada! Te damos la bienvenida.';
    try {
      await base.cambiar(S => {
        const R = reglas(S); p = R.altaPersona({ ...b, mail });
        if (b.curso) msg = R.anotarSiHay(p, b.curso);
        return { sql: s => s('insert into cuentas values ($1,$2,$3)', [mail, p.id, guardada]) };
      });
    } catch (e) { if (e.code === '23505') throw new Aviso(409, 'Ya hay una cuenta con ese correo o ese DNI.'); throw e; }
    await iniciar(r, { persona: p.id });
    return { datos: verPersona(p.id), msg };
  },
  async '/api/cuenta/entrar'(b, q, r) {
    const mail = texto(b.mail, 200).toLowerCase(); limite('entrar', ipDe(q), 60, 10 * MIN); limite('entrar', mail, 10, 10 * MIN);
    const [c] = await base.q('select persona_id, clave from cuentas where correo=$1', [mail]);
    if (!(await coincide(String(b.clave ?? '').slice(0, 200), c?.clave))) throw new Aviso(401, MAL);
    let msg = '';
    if (b.curso) await base.cambiar(S => { const R = reglas(S); msg = R.anotarSiHay(R.persona(c.persona_id), b.curso); });
    await iniciar(r, { persona: c.persona_id });
    return { datos: verPersona(c.persona_id), msg };
  },
  // contraseña olvidada: se manda un enlace al correo de la cuenta. La respuesta es la misma haya o no cuenta, para no revelar quién tiene una.
  async '/api/cuenta/olvide'(b, q) {
    if (!hayCorreo()) throw new Aviso(503, 'Por ahora la contraseña nueva la da la oficina: acercate con tu DNI.');
    limite('olvide', ipDe(q), 10, HORA); const mail = correo(b.mail); limite('olvide', mail, 3, HORA, 'Ya te mandamos varios enlaces. Revisá tu correo, también el no deseado, o probá de nuevo en una hora.');
    const [c] = await base.q('select persona_id from cuentas where correo=$1', [mail]);
    if (c) {
      const t = randomBytes(32).toString('base64url');
      await base.q('delete from recuperos where persona_id=$1 or vence<now()', [c.persona_id]);
      await base.q('insert into recuperos values ($1,$2,$3)', [huella(t), c.persona_id, new Date(Date.now() + HORA).toISOString()]);
      mandar(mail, 'clave', correoClave(base.S.personas.find(p => p.id === c.persona_id)?.n, SITIO + '/#clave-nueva=' + t));
    }
    return { msg: 'Si hay una cuenta con ese correo, te mandamos un enlace para crear una contraseña nueva. Revisá también el correo no deseado.' };
  },
  async '/api/cuenta/clave-nueva'(b, q, r) {
    limite('nueva', ipDe(q), 20, HORA);
    const t = texto(b.token, 100), nueva = clave(b.clave);
    const [x] = t ? await base.q('delete from recuperos where huella=$1 returning persona_id, vence', [huella(t)]) : []; // el enlace se usa una sola vez
    if (!x || new Date(x.vence) < new Date()) throw new Aviso(400, 'El enlace venció o ya se usó. Pedí otro con tu correo.');
    const h = await cifrar(nueva);
    await base.cambiar(S => {
      const R = reglas(S), p = R.persona(x.persona_id); R.log(p, 'Creó una contraseña nueva con el enlace del correo');
      return { sql: async s => { await s('update cuentas set clave=$1 where persona_id=$2', [h, p.id]); await s('delete from sesiones where persona_id=$1', [p.id]); } };
    });
    await iniciar(r, { persona: x.persona_id });
    return { datos: verPersona(x.persona_id), msg: 'Listo, ya tenés tu contraseña nueva.' };
  },
  async '/api/equipo/entrar'(b, q, r) {
    const mail = texto(b.mail, 200).toLowerCase(); limite('equipo', ipDe(q), 30, 10 * MIN); limite('equipo', mail, 10, 10 * MIN);
    const [e] = await base.q('select * from equipo where correo=$1', [mail]);
    if (!(await coincide(String(b.clave ?? '').slice(0, 200), e?.clave))) throw new Aviso(401, MAL);
    await iniciar(r, { equipo: mail });
    return { datos: await verTodo({ equipo: e }), msg: '' };
  },
  async '/api/salir'(b, q, r) {
    const t = tokenDe(q); if (t) await base.q('delete from sesiones where huella=$1', [huella(t)]);
    galleta(r, '', 0); return { datos: ver(null) };
  },
  async '/api/clave'(b, q) {
    const yo = await exigir(q), [tabla, col, id] = yo.equipo ? ['equipo', 'correo', yo.equipo.correo] : ['cuentas', 'persona_id', yo.persona.id];
    limite('clave', id, 10, 10 * MIN);
    const [c] = await base.q(`select clave from ${tabla} where ${col}=$1`, [id]);
    if (!(await coincide(String(b.actual ?? '').slice(0, 200), c?.clave))) throw new Aviso(400, 'La contraseña actual no coincide.');
    if (String(b.nueva ?? '') === String(b.actual ?? '')) throw new Aviso(400, 'La contraseña nueva tiene que ser distinta de la que usás ahora.');
    await base.q(`update ${tabla} set clave=$1 where ${col}=$2`, [await cifrar(clave(b.nueva)), id]);
    await base.q(`delete from sesiones where ${yo.equipo ? 'equipo_correo' : 'persona_id'}=$1 and huella<>$2`, [id, huella(tokenDe(q))]); // cierra las otras sesiones
    return { msg: 'Contraseña cambiada' };
  },
  async '/api/accion'(b, q) {
    const yo = await exigir(q);
    if (yo.equipo && b.a === 'claveNueva') { // la oficina restablece la contraseña de quien la olvidó
      const nueva = codigo(10), h = await cifrar(nueva);
      await base.cambiar(S => {
        const R = reglas(S, yo.equipo.correo), p = R.persona(b.p); R.log(p, 'La oficina restableció su contraseña');
        return { sql: async s => { await s('update cuentas set clave=$1 where persona_id=$2', [h, p.id]); await s('delete from sesiones where persona_id=$1', [p.id]); } };
      });
      return { datos: await verTodo(yo), msg: 'Contraseña restablecida', nueva };
    }
    let msg;
    await base.cambiar(S => {
      const R = reglas(S, yo.equipo?.correo || ''), L = yo.equipo ? R.OFICINA : R.PERSONA;
      if (!Object.hasOwn(L, b.a)) throw new Aviso(400, 'Pedido inválido.');
      msg = yo.equipo ? L[b.a](b) : L[b.a](b, R.persona(yo.persona.id));
    });
    return { datos: yo.equipo ? await verTodo(yo) : verPersona(yo.persona.id), msg };
  },
  async '/api/empresa/pedir'(b, q) { limite('pedir', ipDe(q), 10, HORA); let id; await base.cambiar(S => { id = reglas(S).EMPRESA.pedir(b); }); return pedido(id); },
  async '/api/empresa/ver'(b, q) { limite('ver', ipDe(q), 30, 10 * MIN); return pedido(b.cod); },
  async '/api/empresa/avisar'(b, q) { limite('ver', ipDe(q), 30, 10 * MIN); await base.cambiar(S => { reglas(S).EMPRESA.avisar(b); }); return pedido(b.cod); },
};

const PAGINAS = { '/': '../index.html', '/index.html': '../index.html', '/demo/': '../demo/index.html' };
// Reconocimiento de la cara para la entrevista con cámara (MediaPipe): corre en el navegador; acá solo se sirven sus archivos.
// Pesan unos 15 MB comprimidos (cara y manos) y se bajan solo si la persona prende la cámara.
const MP_DIR = './node_modules/@mediapipe/tasks-vision/';
const MP = {
  '/mp/vision_bundle.mjs': [MP_DIR + 'vision_bundle.mjs', 'text/javascript; charset=utf-8'],
  '/mp/vision_wasm_internal.js': [MP_DIR + 'wasm/vision_wasm_internal.js', 'text/javascript; charset=utf-8'],
  '/mp/vision_wasm_internal.wasm': [MP_DIR + 'wasm/vision_wasm_internal.wasm', 'application/wasm'],
  '/mp/face_landmarker.task': ['./modelos/face_landmarker.task', 'application/octet-stream'],
  '/mp/hand_landmarker.task': ['./modelos/hand_landmarker.task', 'application/octet-stream'],
  // escuelas, institutos y facultades de Tucumán para el CV (padrón oficial de Nación); se arma una vez, ver README
  '/datos/escuelas.json': ['./escuelas.json', 'application/json; charset=utf-8'],
  // imágenes de Migue y jsPDF: van aparte de la página para que la portada cargue rápido; se bajan cuando hacen falta
  '/migue/hola.webp': ['./migue/hola.webp', 'image/webp'],
  '/migue/normal.webp': ['./migue/normal.webp', 'image/webp'],
  '/migue/entrevista.webp': ['./migue/entrevista.webp', 'image/webp'],
  '/migue/entrevistaC.webp': ['./migue/entrevistaC.webp', 'image/webp'],
  '/migue/piensa.webp': ['./migue/piensa.webp', 'image/webp'],
  '/migue/feliz.webp': ['./migue/feliz.webp', 'image/webp'],
  '/js/jspdf.min.js': ['./jspdf.min.js', 'text/javascript; charset=utf-8'],
};
// Clips de Migue para la entrevista (generados una sola vez; reproducirlos no tiene costo). Se sirven por partes, como pide Safari.
const VIDEOS = { '/videos/migue-escucha.mp4': './videos/escucha.mp4', '/videos/migue-habla.mp4': './videos/habla.mp4' };
const videosListos = new Map();
async function video(q, r, ruta) {
  if (!videosListos.has(ruta)) videosListos.set(ruta, readFile(new URL(VIDEOS[ruta], import.meta.url)));
  const b = await videosListos.get(ruta), m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
  const base = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=2592000' };
  if (!m) { r.writeHead(200, { ...base, 'Content-Length': b.length }); return r.end(q.method === 'HEAD' ? undefined : b); }
  let ini = m[1] ? +m[1] : b.length - +m[2], fin = m[1] && m[2] ? +m[2] : b.length - 1;
  if (!m[1] && !m[2] || ini < 0 || ini >= b.length || fin < ini) { r.writeHead(416, { 'Content-Range': `bytes */${b.length}` }); return r.end(); }
  fin = Math.min(fin, b.length - 1);
  r.writeHead(206, { ...base, 'Content-Range': `bytes ${ini}-${fin}/${b.length}`, 'Content-Length': fin - ini + 1 });
  return r.end(q.method === 'HEAD' ? undefined : b.subarray(ini, fin + 1));
}
const mpListos = new Map();
async function mpArchivo(ruta) {
  if (!mpListos.has(ruta)) mpListos.set(ruta, readFile(new URL(MP[ruta][0], import.meta.url)).then(b => ({ b, gz: gzipSync(b, { level: 9 }) })));
  return mpListos.get(ruta);
}

export const servidor = createServer(async (q, r) => {
  const ruta = q.url.split('?')[0], leer = q.method === 'GET' || q.method === 'HEAD', enviar = q.method === 'POST';
  const json = (estado, o) => { r.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(o)); };
  try {
    if (leer && Object.hasOwn(LEER, ruta)) return json(200, await LEER[ruta](q));
    if (leer && Object.hasOwn(PAGINAS, ruta)) {
      const html = await readFile(new URL(PAGINAS[ruta], import.meta.url));
      r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Robots-Tag': 'noindex' });
      return r.end(html);
    }
    if (leer && Object.hasOwn(VIDEOS, ruta)) return video(q, r, ruta);
    if (leer && Object.hasOwn(MP, ruta)) {
      const { b, gz } = await mpArchivo(ruta), comprimir = /\bgzip\b/.test(q.headers['accept-encoding'] || '');
      r.writeHead(200, { 'Content-Type': MP[ruta][1], 'Cache-Control': 'public, max-age=2592000', 'Vary': 'Accept-Encoding', ...(comprimir && { 'Content-Encoding': 'gzip' }) });
      return r.end(q.method === 'HEAD' ? undefined : comprimir ? gz : b);
    }
    if (leer && ruta === '/demo') { r.writeHead(301, { Location: '/demo/' }); return r.end(); }
    if (enviar && Object.hasOwn(ENVIAR, ruta)) return json(200, await ENVIAR[ruta](await cuerpo(q, 200_000), q, r));
    if (enviar && ruta === '/api/ayuda') return json(200, await ayuda(q));
    if (enviar && Object.hasOwn(MIGUE, ruta)) {
      const yo = await exigir(q); if (!yo.persona) throw new Aviso(403, 'Esto es para quienes buscan trabajo.');
      if (!hayClave()) throw new Aviso(503, 'Migue todavía no está conectado.');
      cuidarGasto(yo.persona.id);
      const b = await cuerpo(q, MAX_AUDIO), { usd, ...salida } = await MIGUE[ruta](b); gastado += usd; contarMigue(ruta, b, yo.persona.id);
      console.log(new Date().toISOString(), ruta, 200, 'usd', usd.toFixed(5), 'hoy', gastado.toFixed(4));
      return json(200, salida);
    }
    json(404, { error: 'No encontrado' });
  } catch (e) {
    const ia = Object.hasOwn(MIGUE, ruta) || ruta === '/api/ayuda', estado = e instanceof Aviso ? e.estado : ia ? 502 : 500;
    console.error(new Date().toISOString(), ruta, estado, e instanceof Aviso ? '' : e.code || e.message);
    if (!r.headersSent) json(estado, { error: e instanceof Aviso ? e.message : ia ? 'Migue no pudo contestar. Probá de nuevo.' : 'No se pudo guardar. Probá de nuevo.' });
    if (estado === 413) q.destroy();
  }
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const puerto = Number(process.env.PUERTO) || 8130;
  servidor.listen(puerto, '127.0.0.1', () => console.log(`Empleo en http://localhost:${puerto} · Migue ${hayClave() ? 'conectado a la IA' : 'sin clave: usa preguntas fijas'} · correos ${hayCorreo() ? 'activados' : 'sin configurar'}`));
}
