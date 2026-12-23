import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

// Error que se le puede mostrar a la persona tal cual
export class Aviso extends Error { constructor(estado, texto) { super(texto); this.estado = estado; } }

export const azar = (n = 9) => randomBytes(n).toString('base64url');
export const huella = t => createHash('sha256').update(t).digest('hex');
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin las que se confunden
export const codigo = n => Array.from(randomBytes(n * 2)).filter(b => b < 248).slice(0, n).map(b => LETRAS[b % 31]).join('').padEnd(n, 'X');

const derivarClave = promisify(scrypt);
export async function cifrar(clave) { const sal = randomBytes(16); return sal.toString('hex') + ':' + (await derivarClave(clave, sal, 32)).toString('hex'); }
const FALSA = '00'.repeat(16) + ':' + '00'.repeat(32);
// si la cuenta no existe igual se calcula, para que no se note por el tiempo de respuesta
export async function coincide(clave, guardada) {
  const [sal, h] = (guardada || FALSA).split(':');
  return timingSafeEqual(await derivarClave(clave, Buffer.from(sal, 'hex'), 32), Buffer.from(h, 'hex')) && Boolean(guardada);
}

export const texto = (x, max, falta) => { const t = typeof x === 'string' ? x.trim().replace(/\s+/g, ' ').slice(0, max) : ''; if (!t && falta) throw new Aviso(400, falta); return t; };
export const parrafo = (x, max) => (typeof x === 'string' ? x.slice(0, max) : '');
export const entero = (x, min, max, falta) => { const n = Number(x); if (!Number.isInteger(n) || n < min || n > max) throw new Aviso(400, falta); return n; };
export const clave = x => { if (typeof x !== 'string' || x.length < 6 || x.length > 200) throw new Aviso(400, 'La contraseña tiene que tener 6 caracteres o más.'); return x; };
export const correo = x => { const m = texto(x, 200).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(m)) throw new Aviso(400, 'Revisá el correo.'); return m; };

// los mismos controles que hace la página, por si alguien la saltea
export const dniDe = x => { const d = String(x ?? '').replace(/[.\s]/g, ''); if (!/^[1-9]\d{6,7}$/.test(d)) throw new Aviso(400, 'Revisá el DNI: tiene que tener 7 u 8 números.'); return d; };
// CUIT: 11 números y el último se calcula con los otros. Dice si está bien escrito, no de quién es.
export const cuitDe = x => {
  const d = String(x ?? '').replace(/[\s.-]/g, '');
  const dv = /^(20|23|24|25|26|27|30|33|34)\d{9}$/.test(d) ? (11 - [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((s, k, i) => s + k * d[i], 0) % 11) % 11 : -1;
  if (dv !== Number(d[10])) throw new Aviso(400, 'Revisá el CUIT: hay algún número mal.');
  return `${d.slice(0, 2)}-${d.slice(2, 10)}-${d[10]}`;
};
export const telefono = x => {
  const d = String(x ?? '').replace(/[\s()+-]/g, '').replace(/^54(?=\d{10})/, '').replace(/^9(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  if (!/^(11|[23]\d)\d{8}$/.test(d)) throw new Aviso(400, 'Revisá el teléfono: son 10 números, con la característica.');
  return d.startsWith('11') ? `11 ${d.slice(2, 6)} ${d.slice(6)}` : `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
};
export const nombre = (x, completo = true) => {
  const n = texto(x, 80, completo ? 'Falta tu nombre.' : 'Falta la persona de contacto.');
  if (!/^[\p{L}'’.\- ]*\p{L}[\p{L}'’.\- ]*$/u.test(n) || (completo && !n.includes(' '))) throw new Aviso(400, completo ? 'Escribí nombre y apellido, sin números.' : 'El nombre de contacto no puede tener números.');
  return n;
};
