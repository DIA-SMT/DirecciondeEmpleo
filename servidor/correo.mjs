// Avisos por correo: a las personas cuando cambia algo de su recorrido, y el enlace para crear una contraseña nueva.
// Se configura en el .env (ver README). Sin configurar, no se manda nada y la página no ofrece recuperar la contraseña por correo.
// En el registro queda solo el tipo de aviso y si salió: nunca el correo ni el nombre de la persona.
import nodemailer from 'nodemailer';

export const SITIO = (process.env.SITIO || 'https://empleo.195-35-42-168.sslip.io').replace(/\/$/, '');
const OFICINA = 'direccionempleo3@gmail.com';

// Se lee la configuración la primera vez que hace falta. CORREO_SMTP=prueba guarda los correos en memoria (para los tests
// y para probar en la compu); si no, es una dirección smtp(s)://usuario:clave@servidor:puerto
let conf = null;
const config = () => {
  if (conf) return conf;
  const smtp = process.env.CORREO_SMTP || '', prueba = smtp === 'prueba';
  return (conf = { prueba, de: process.env.CORREO_DE || 'Dirección de Empleo <no-responder@localhost>',
    transporte: !smtp ? null : prueba ? nodemailer.createTransport({ jsonTransport: true }) : nodemailer.createTransport(smtp) });
};
export const hayCorreo = () => Boolean(config().transporte);
export const enviados = []; // solo con CORREO_SMTP=prueba

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const primerNombre = n => String(n || '').trim().split(/\s+/)[0] || '';

// arma el correo con los colores de la página: título, texto, un botón y el pie
function armar({ nombre, titulo, parrafos, boton, enlace }) {
  const hola = primerNombre(nombre) ? `Hola, ${primerNombre(nombre)}:` : 'Hola:';
  const pie = `Este correo lo envía la plataforma de la Dirección de Empleo y Emprendimientos de la Municipalidad de San Miguel de Tucumán (versión de prueba). No respondas a este mensaje: si tenés dudas, escribí a ${OFICINA} o acercate a Av. Juan B. Justo 951, de lunes a viernes de 8 a 13 h.`;
  const text = [hola, '', titulo, '', ...parrafos.flatMap(p => [p, '']), ...(enlace ? [`${boton}: ${enlace}`, ''] : []), '—', pie].join('\n');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title></head><body style="margin:0;background:#f3f6fb;font-family:Poppins,Arial,sans-serif;color:#333333">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f6fb;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:#0b1a2e;padding:20px 28px;color:#ffffff;font-weight:700;font-size:16px">Dirección de Empleo y Emprendimientos<div style="font-weight:400;font-size:13px;color:#a8b6ca">Municipalidad de San Miguel de Tucumán</div></td></tr>
<tr><td style="height:4px;background:#f4dc00;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 14px;font-size:15px">${esc(hola)}</p>
<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;color:#0f1e34">${esc(titulo)}</h1>
${parrafos.map(p => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55">${esc(p)}</p>`).join('')}
${enlace ? `<p style="margin:22px 0 8px"><a href="${esc(enlace)}" style="display:inline-block;background:#0066ff;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 24px;border-radius:999px">${esc(boton)}</a></p>
<p style="margin:0;font-size:12.5px;color:#566479;word-break:break-all">Si el botón no funciona, copiá este enlace: ${esc(enlace)}</p>` : ''}
</td></tr>
<tr><td style="padding:18px 28px;background:#f3f6fb;font-size:12px;line-height:1.5;color:#566479">${esc(pie)}</td></tr>
</table></td></tr></table></body></html>`;
  return { subject: titulo, text, html };
}

// Mandar no frena la respuesta a la persona: si falla, queda en el registro y listo.
export async function mandar(para, tipo, datos) {
  const { transporte, de, prueba } = config();
  if (!transporte || !para) return false;
  try {
    const m = datos.subject ? datos : armar(datos);
    const info = await transporte.sendMail({ from: de, to: para, ...m });
    if (prueba) enviados.push({ para, tipo, ...m, crudo: info.message });
    if (prueba && !process.env.NODE_TEST_CONTEXT) console.log('[correo de prueba]', tipo, '·', m.subject, '·', (m.text.match(/https?:\/\/\S+/) || [''])[0]); // sin el destinatario
    return true;
  } catch (e) {
    console.error(new Date().toISOString(), 'correo', tipo, 'no salió', e.code || e.message);
    return false;
  }
}

// ---------- qué cambió en el recorrido de cada persona, y qué avisar
// La foto guarda, de cada persona, sus cursos (por el momento en que se anotó, que no cambia aunque se reabra el curso) y su etapa.
export const foto = S => new Map(S.personas.map(p => [p.id, {
  cs: new Map(p.cs.map(x => [x.t, { id: x.id, st: x.st }])), et: p.et, emp: p.emp, vac: p.vac,
}]));

export function avisosDe(antes, S) {
  const L = [], curso = id => S.cursos.find(c => c.id === id), emp = p => (p.emp === 'otra' ? p.otra : S.empresas.find(e => e.id === p.emp)) || {};
  const vac = id => S.vacantes.find(v => v.id === id);
  for (const p of S.personas) {
    const a = antes.get(p.id); if (!a || !p.mail) continue;
    const base = { nombre: p.n };
    for (const x of p.cs) {
      const v = a.cs.get(x.t), c = curso(x.id); if (!v || !c || v.st === x.st) continue;
      if (v.st === 'esp' && x.st === 'insc') L.push([p.mail, 'curso', { ...base, titulo: `Se confirmó tu lugar en ${c.n}`, parrafos: [`Ya tenés tu inscripción confirmada en ${c.n}.`, c.inicio ? `Empieza el ${fechaLarga(c.inicio)}.` : 'La fecha de inicio todavía está a confirmar: la vas a ver en la página.'], boton: 'Ver mis cursos', enlace: SITIO + '/#cursos' }]);
      if (x.st === 'fin') L.push([p.mail, 'termino', { ...base, titulo: `Terminaste ${c.n}`, parrafos: ['La oficina registró que terminaste el curso. ¡Felicitaciones!', p.cvOk ? 'Tu CV ya está listo: mirá las ofertas de empresas con convenio y marcá las que te interesen.' : 'El próximo paso es armar tu CV con Migue: lo necesitás para que la oficina te derive a empresas con convenio.'], boton: p.cvOk ? 'Ver ofertas' : 'Armar mi CV', enlace: SITIO + (p.cvOk ? '/#ofertas' : '/#cv') }]);
    }
    for (const [t, v] of a.cs) {
      if (p.cs.some(x => x.t === t) || !['insc', 'esp'].includes(v.st)) continue;
      const c = curso(v.id); if (c && c.elim) L.push([p.mail, 'cancelado', { ...base, titulo: `Se canceló ${c.n}`, parrafos: [`La Dirección canceló el curso ${c.n} y tu inscripción quedó sin efecto.`, 'Podés anotarte en otro curso desde la página.'], boton: 'Ver cursos', enlace: SITIO + '/#cursos' }]);
    }
    const e = emp(p), puesto = vac(p.vac)?.p;
    if (a.et !== 3 && p.et === 3) L.push([p.mail, 'derivacion', { ...base, titulo: `Te derivamos a ${e.n || 'una empresa'}`, parrafos: [`La Dirección de Empleo le presentó tu CV a ${e.n || 'una empresa con convenio'}${puesto ? ` para el puesto de ${puesto}` : ''}.`, 'Si la empresa quiere avanzar, se va a comunicar con vos. Mientras tanto, podés practicar la entrevista con Migue.'], boton: 'Practicar la entrevista', enlace: SITIO + '/#entrevista' }]);
    if (a.et === 3 && p.et === 4) L.push([p.mail, 'trabajo', { ...base, titulo: `¡Empezaste a trabajar en ${e.n || 'una empresa'}!`, parrafos: ['La oficina registró tu ingreso. ¡Felicitaciones!', 'Te vamos a llamar a los 3, 6 y 12 meses para saber cómo te va.'], boton: 'Ver mi recorrido', enlace: SITIO + '/#recorrido' }]);
    if (a.et === 3 && p.et === 0) { // la empresa no avanzó (noQuedo)
      const antes_e = a.emp === 'otra' ? null : S.empresas.find(x => x.id === a.emp);
      L.push([p.mail, 'noquedo', { ...base, titulo: 'La empresa no avanzó esta vez', parrafos: [`${antes_e?.n || 'La empresa'} decidió no avanzar con tu postulación.`, 'Seguís en la bolsa de candidatos de la Dirección. Mirá las otras ofertas y marcá las que te interesen.'], boton: 'Ver ofertas', enlace: SITIO + '/#ofertas' }]);
    }
  }
  return L;
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fechaLarga = f => { const [y, m, d] = String(f).split('-').map(Number); return d && m ? `${d} de ${MESES[m - 1]}${y ? ' de ' + y : ''}` : f; };

export const correoClave = (nombre, enlace) => armar({
  nombre, titulo: 'Creá una contraseña nueva', boton: 'Crear contraseña nueva', enlace,
  parrafos: ['Pediste crear una contraseña nueva para tu cuenta de la Dirección de Empleo.', 'El enlace sirve una sola vez y vence en 1 hora.', 'Si no lo pediste, ignorá este correo: tu contraseña sigue igual.'],
});
