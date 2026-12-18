// Crea un usuario de la oficina, o le pone una contraseña nueva si ya existe: node usuario.mjs correo "Nombre"
import { abrirBase } from './base.mjs';
import { correo, texto, cifrar, codigo } from './util.mjs';

const b = await abrirBase();
try {
  const m = correo(process.argv[2]), n = texto(process.argv[3], 80, 'Falta el nombre.'), c = codigo(12);
  await b.q('insert into equipo values ($1,$2,$3) on conflict (correo) do update set nombre=excluded.nombre, clave=excluded.clave', [m, n, await cifrar(c)]);
  await b.q('delete from sesiones where equipo_correo=$1', [m]);
  console.log(`Listo. ${m} ya puede entrar por "Acceso institucional".\nContraseña provisoria, cambiala al entrar: ${c}`);
} catch (e) { console.error(e.message); process.exitCode = 1; }
await b.cerrar();
