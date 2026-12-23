// Conexión con PostgreSQL y guardado de los datos.
// En el servidor usa la base "empleo" (variable BASE_PG=1, entra por el usuario del sistema, sin contraseña).
// En una computadora de desarrollo usa PGlite: el mismo PostgreSQL, guardado en una carpeta.
import { readFile } from 'node:fs/promises';
import { CURSOS } from './cursos.mjs';

async function conectar() {
  if (process.env.BASE_PG === '1') {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ host: '/var/run/postgresql', database: 'empleo', user: 'empleo', max: 3 });
    pool.on('error', e => console.error('base', e.message));
    return {
      q: async (t, p) => (await pool.query(t, p)).rows,
      script: t => pool.query(t),
      async tx(fn) {
        const c = await pool.connect();
        try { await c.query('begin'); const r = await fn(async (t, p) => (await c.query(t, p)).rows); await c.query('commit'); return r; }
        catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
      },
      cerrar: () => pool.end(),
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const db = await PGlite.create(process.env.BASE_LOCAL || undefined); // sin carpeta: en memoria, para las pruebas
  return {
    q: async (t, p) => (await db.query(t, p)).rows, script: t => db.exec(t),
    tx: fn => db.transaction(x => fn(async (t, p) => (await x.query(t, p)).rows)), cerrar: () => db.close(),
  };
}

// nombre en el programa → columna y tipo
const T = {
  cursos: { id: ['id'], n: ['nombre'], of: ['oficio'], cat: ['categoria'], lin: ['linea'], cupo: ['cupo'], dias: ['dias'], inicio: ['inicio'], ed: ['ultima_edicion'], sede: ['sede'], elim: ['eliminado'], orden: ['orden'] },
  empresas: { id: ['id'], n: ['nombre'], r: ['rubro'], desde: ['desde'], cuit: ['cuit'], rs: ['razon_social'], ver: ['verificada', 'json'] },
  vacantes: { id: ['id'], e: ['empresa_id'], p: ['puesto'], o: ['oficio'], c: ['cantidad'], cub: ['cubiertos'] },
  pedidos: { id: ['id'], st: ['estado'], n: ['empresa'], r: ['rubro'], ct: ['contacto'], tel: ['telefono'], p: ['puesto'], o: ['oficio'], c: ['cantidad'], f: ['fecha', 'fecha'], v: ['vacante_id'], cuit: ['cuit'], rs: ['razon_social'], cargo: ['cargo'], chk: ['controles', 'json'] },
  personas: {
    id: ['id'], n: ['nombre'], dni: ['dni'], tel: ['telefono'], mail: ['correo'], nac: ['nacimiento'], bar: ['barrio'], acepto: ['acepto_datos', 'fecha'],
    cv: ['cv', 'json'], cvOk: ['cv_listo'], int: ['postulaciones', 'json'], rech: ['rechazos', 'json'], et: ['etapa'], emp: ['empresa_id'], vac: ['vacante_id'],
    cubre: ['cubre_vacante_id'], otra: ['otra_empresa', 'json'], ctrl: ['control'], fd: ['derivada', 'fecha'], fh: ['ingreso', 'fecha'], baja: ['dejo_trabajo'], resp: ['respuesta_empresa'],
  },
};
const alPg = (v, tipo) => (v == null ? null : tipo === 'fecha' ? new Date(v).toISOString() : tipo === 'json' ? JSON.stringify(v) : v);
const delPg = (v, tipo) => (v != null && tipo === 'fecha' ? new Date(v).getTime() : v);
const SUBIR = Object.fromEntries(Object.entries(T).map(([t, C]) => {
  const c = Object.values(C).map(x => x[0]);
  return [t, `insert into ${t} (${c}) values (${c.map((_, i) => '$' + (i + 1))}) on conflict (id) do update set ${c.slice(1).map(x => `${x}=excluded.${x}`)}`];
}));
const fila = (t, o) => Object.entries(T[t]).map(([k, [, tipo]]) => alPg(o[k], tipo));

export async function abrirBase() {
  const db = await conectar();
  await db.script(await readFile(new URL('esquema.sql', import.meta.url), 'utf8'));
  await db.tx(async q => { // los cursos reales se cargan una sola vez
    if ((await q("select 1 from meta where clave='cursos_cargados'")).length) return;
    for (const [i, c] of CURSOS.entries()) await q(SUBIR.cursos, fila('cursos', { ...c, elim: false, orden: i }));
    await q("insert into meta values ('cursos_cargados', 1)");
  });

  // Los datos se tienen en memoria y cada cambio se escribe en la base antes de contestar. Un solo proceso los modifica.
  let S, fotos;
  const foto = o => JSON.stringify(o);
  async function leer() {
    const N = {}, F = {};
    for (const t of Object.keys(T)) {
      N[t] = (await db.q(`select * from ${t}`)).map(r => Object.fromEntries(Object.entries(T[t]).map(([k, [c, tipo]]) => [k, delPg(r[c], tipo)])));
    }
    N.cursos.sort((a, b) => a.orden - b.orden);
    const P = new Map(N.personas.map(p => [p.id, Object.assign(p, { cs: [], hist: [] })]));
    for (const r of await db.q('select * from inscripciones order by fecha')) P.get(r.persona_id).cs.push({ id: r.curso_id, st: r.estado, t: new Date(r.fecha).getTime() });
    for (const r of await db.q('select * from historial order by id desc')) P.get(r.persona_id).hist.push({ f: new Date(r.fecha).getTime(), t: r.texto, por: r.por });
    for (const t of Object.keys(T)) F[t] = new Map(N[t].map(o => [o.id, foto(o)]));
    N.v = Number((await db.q("select valor from meta where clave='version'"))[0].valor);
    S = N; fotos = F;
  }
  await leer();

  async function guardar(extra) {
    await db.tx(async q => {
      for (const t of Object.keys(T)) for (const o of S[t]) {
        const antes = fotos[t].get(o.id);
        if (antes === foto(o)) continue;
        await q(SUBIR[t], fila(t, o));
        if (t !== 'personas') continue;
        await q('delete from inscripciones where persona_id=$1', [o.id]);
        for (const x of o.cs) await q('insert into inscripciones values ($1,$2,$3,$4)', [o.id, x.id, x.st, new Date(x.t).toISOString()]);
        const nuevos = o.hist.length - (antes ? JSON.parse(antes).hist.length : 0); // el historial solo crece, lo nuevo va adelante
        for (const h of o.hist.slice(0, nuevos).reverse()) await q('insert into historial (persona_id,fecha,texto,por) values ($1,$2,$3,$4)', [o.id, new Date(h.f).toISOString(), h.t, h.por || '']);
      }
      const hay = new Set(S.personas.map(p => p.id));
      for (const id of fotos.personas.keys()) if (!hay.has(id)) await q('delete from personas where id=$1', [id]);
      if (extra) await extra(q);
      await q("update meta set valor=valor+1 where clave='version'");
    });
    for (const t of Object.keys(T)) fotos[t] = new Map(S[t].map(o => [o.id, foto(o)]));
    S.v++;
  }

  let cola = Promise.resolve();
  return {
    q: db.q, cerrar: db.cerrar,
    get S() { return S; },
    // de a un cambio por vez; si algo falla, se vuelve a lo que dice la base
    cambiar(fn) {
      const r = cola.then(async () => {
        try { const s = fn(S); await guardar(s?.sql); return s; } catch (e) { await leer(); throw e; }
      });
      cola = r.catch(() => {});
      return r;
    },
  };
}
