// Reglas de la oficina: cupos, espera, derivaciones, contrataciones y qué datos ve cada uno. Es el único lugar donde cambian.
import { OFICIOS } from './oficios.mjs';
import { Aviso, azar, codigo, texto, parrafo, entero, dniDe, cuitDe, telefono, nombre, correo } from './util.mjs';

export const RUBROS = ['Comercio minorista', 'Construcción', 'Energía solar', 'Gastronomía', 'Gráfica', 'Industria', 'Seguridad', 'Servicios', 'Servicios digitales', 'Textil', 'Otro'];
export const CATEGORIAS = ['Oficios', 'Emprender', 'Tecnología (COPIT)', 'Orientación laboral'];
const MINIMO_PUBLICO = 10; // con menos personas no se publican resultados: no dicen nada y podrían señalar a alguien

// "electricistas" y "Electricista" son lo mismo
const llave = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\/(a|o|as|os)(?![a-z])/g, '').replace(/[^a-z0-9ñ ]/g, '').split(/\s+/).filter(Boolean).map(w => (w.length > 3 ? w.replace(/s$/, '').replace(/[aeo]$/, '') : w)).join(' ');
const llaveE = s => llave(s).split(' ').filter(w => !['srl', 'sa', 'sas', 'sr'].includes(w)).join(' ');
const edadDe = iso => { const [a, m, d] = iso.split('-').map(Number), h = new Date(); return h.getFullYear() - a - (h.getMonth() + 1 < m || (h.getMonth() + 1 === m && h.getDate() < d) ? 1 : 0); };
const fechaValida = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s + 'T12:00Z').toISOString().slice(0, 10) === s;
const pasaron = k => (k === 1 ? '1 persona pasó' : k + ' personas pasaron');

export function reglas(S, por = '') {
  const de = (L, id, falta) => { const x = L.find(o => o.id === id); if (!x) throw new Aviso(404, falta); return x; };
  const curso = id => de(S.cursos, id, 'Ese curso ya no está.');
  const persona = id => de(S.personas, id, 'Esa persona ya no está en el registro.');
  const abierto = id => { const c = curso(id); if (c.elim) throw new Aviso(409, 'Ese curso ya no está disponible.'); return c; };
  const vacante = id => S.vacantes.find(v => v.id === id), empresa = id => S.empresas.find(e => e.id === id);
  const nomEmp = p => (p.emp === 'otra' ? p.otra?.n : empresa(p.emp)?.n) || '';
  const log = (p, t) => p.hist.unshift({ f: Date.now(), t, por });

  // cupos: se cuentan desde las personas
  const mio = (p, c) => p.cs.find(x => x.id === c.id);
  const enCurso = c => S.personas.filter(p => { const x = mio(p, c); return x && x.st !== 'esp'; });
  const enEspera = c => S.personas.filter(p => mio(p, c)?.st === 'esp').sort((a, b) => mio(a, c).t - mio(b, c).t);
  const lib = c => (c.cupo == null ? 0 : Math.max(0, c.cupo - enCurso(c).length)); // sin cupo cargado, todos quedan en la lista
  const subirEspera = c => { const L = enEspera(c).slice(0, lib(c)); for (const q of L) { mio(q, c).st = 'insc'; log(q, 'Pasó de la lista de espera a ' + c.n); } return L.length; };
  const fin = p => p.cs.some(x => x.st === 'fin');

  const anotar = (p, c) => {
    const ya = mio(p, c);
    if (ya) return (ya.st === 'no' || ya.st === 'fin' ? 'Ya hiciste ' : 'Ya estabas en ') + c.n + '.';
    const st = lib(c) > 0 ? 'insc' : 'esp';
    p.cs.push({ id: c.id, st, t: Date.now() });
    log(p, (st === 'insc' ? 'Se inscribió a ' : 'Se anotó en la lista de ') + c.n);
    return st === 'insc' ? `Listo, te inscribiste a ${c.n}.` : c.cupo == null ? `Te anotamos en ${c.n}. Se confirma cuando la oficina defina el cupo.` : `Quedaste en lista de espera de ${c.n}. Si se libera un lugar, entrás automáticamente.`;
  };

  // derivar, contratar y corregir: único lugar donde cambian la empresa de la persona y los puestos cubiertos
  const descubrir = p => { const v = vacante(p.cubre); if (v) v.cub = Math.max(0, v.cub - 1); p.cubre = null; };
  const derivar = (p, e, v) => {
    if (p.baja) p.cubre = null; else descubrir(p);
    Object.assign(p, { et: 3, emp: e, vac: v || null, otra: null, fd: Date.now(), fh: null, ctrl: null, baja: false, resp: null });
    log(p, 'Derivación a ' + nomEmp(p) + (v ? ' para ' + vacante(v).p : ''));
  };
  const contratar = (p, e, v, otra) => {
    const sigue = p.et >= 4 && !p.baja;
    if (p.baja) p.cubre = null; else if (p.cubre !== (v || null)) descubrir(p);
    Object.assign(p, { emp: e, vac: v || null, otra: otra || null, resp: null, baja: false });
    if (!sigue) Object.assign(p, { et: 4, fh: Date.now(), ctrl: '3 meses' });
    const x = vacante(v);
    if (x && p.cubre !== x.id) { x.cub++; x.c = Math.max(x.c, x.cub); p.cubre = x.id; }
    log(p, (sigue ? 'Se corrigió la empresa: ' : 'Consiguió trabajo en ') + nomEmp(p) + (x ? ', ' + x.p : ''));
  };
  const enDerivacion = id => { const p = persona(id); if (p.et !== 3) throw new Aviso(409, 'Esa derivación ya se resolvió.'); return p; };

  // Verificar que una empresa sea real: el CUIT dice cuál es (el nombre lo puede escribir cualquiera) y la oficina confirma el resto.
  // Empresa nueva: ARCA, llamado y convenio. Si el CUIT ya tiene convenio alcanza con llamar al teléfono registrado.
  const CONTROLES = ['arca', 'tel', 'conv'];
  const caso = x => {
    const y = x.cuit && S.empresas.find(e => e.cuit === x.cuit), z = y ? null : empIgual(x.n);
    const traba = !x.cuit ? 'Este pedido no tiene CUIT. Descartalo y pedile a la empresa que lo mande de nuevo.'
      : z ? (z.cuit ? `${z.n} ya tiene convenio con otro CUIT (${z.cuit}). Puede ser alguien que usa su nombre: no se puede aprobar.` : `${z.n} ya tiene convenio, pero falta verificarla. Verificala primero en el padrón, con su CUIT.`) : '';
    const pide = traba ? [] : y ? ['tel'] : CONTROLES;
    return { e: y?.id || null, tel: y?.ver?.tel || '', traba, pide, falta: pide.filter(k => !x.chk?.[k]).length };
  };
  const verificacion = b => {
    if (!CONTROLES.every(k => b.chk?.[k] === true)) throw new Aviso(400, 'Completá los tres controles antes de guardar.');
    const cuit = cuitDe(b.cuit), y = S.empresas.find(e => e.cuit === cuit); if (y) throw new Aviso(409, `Ese CUIT ya es de ${y.n}.`);
    return { cuit, rs: texto(b.rs, 120, 'Falta la razón social.'), ver: { f: Date.now(), por, tel: telefono(b.tel) } };
  };

  const canonO = t => [...S.cursos.map(c => c.of), ...S.vacantes.map(v => v.o), ...OFICIOS.map(o => o[0])].find(o => llave(o) === llave(t)) || t[0].toUpperCase() + t.slice(1);
  const empIgual = n => S.empresas.find(e => llaveE(e.n) === llaveE(n));
  const rubro = x => { if (!RUBROS.includes(x)) throw new Aviso(400, 'Elegí el rubro.'); return x; };
  const marcar = (p, c, st) => {
    const x = mio(p, c); if (!x || x.st === 'esp') throw new Aviso(409, 'Esa persona no está inscripta en el curso.');
    if (x.st === st) return;
    x.st = st; log(p, (st === 'fin' ? 'Terminó ' : st === 'no' ? 'No terminó ' : 'Se corrigió el estado de ') + c.n);
  };

  // ---------- lo que puede hacer cada persona, siempre sobre su propia ficha
  const PERSONA = {
    inscribir: (b, p) => anotar(p, abierto(b.c)),
    baja(b, p) {
      const c = curso(b.c), x = mio(p, c);
      if (!x || x.st === 'fin' || x.st === 'no') throw new Aviso(409, 'No estás en la lista de ese curso.');
      p.cs = p.cs.filter(y => y !== x); log(p, 'Se dio de baja de ' + c.n); subirEspera(c);
      return 'Te diste de baja. El lugar queda para otra persona.';
    },
    cv(b, p) {
      const c = b.cv || {}, L = x => (Array.isArray(x) ? x : []);
      p.cv = {
        pu: texto(c.pu, 120), perfil: parrafo(c.perfil, 2000), dice: parrafo(c.dice, 1000), disp: L(c.disp).slice(0, 8).map(x => texto(x, 40)).filter(Boolean), car: texto(c.car, 40), tr: ['si', 'no'].includes(c.tr) ? c.tr : '',
        est: L(c.est).slice(0, 10).map(x => ({ n: texto(x?.n, 40), s: texto(x?.s, 40), t: parrafo(x?.t, 150), l: parrafo(x?.l, 150), f: parrafo(x?.f, 40) })),
        hab: L(c.hab).slice(0, 30).map(h => texto(h, 80)).filter(Boolean),
        exp: L(c.exp).slice(0, 15).map(x => ({ p: parrafo(x?.p, 150), l: parrafo(x?.l, 150), f: parrafo(x?.f, 80), t: parrafo(x?.t, 1000) })),
      };
      // el borrador se guarda solo mientras se escribe: un nombre o celular a medias no reemplaza al bueno
      const bien = (f, x, antes) => { try { return f(x); } catch (e) { if (b.listo === true) throw e; return antes; } };
      p.n = bien(nombre, b.n, p.n); p.tel = bien(telefono, b.tel, p.tel); p.bar = texto(b.bar, 80) || p.bar;
      if (b.listo !== true) return '';
      if (!p.cvOk) log(p, 'Guardó su CV');
      p.cvOk = true; return 'CV guardado. La oficina ya lo puede usar para derivarte.';
    },
    borrarCv(b, p) {
      if (!p.cv) throw new Aviso(409, 'No tenés un CV para eliminar.');
      if (p.cvOk) log(p, 'Eliminó su CV');
      p.cv = null; p.cvOk = false; return 'CV eliminado';
    },
    postular(b, p) {
      const v = vacante(b.v); if (!v || v.cub >= v.c) throw new Aviso(409, 'Esa oferta ya se cubrió.');
      if (!p.cvOk) throw new Aviso(409, 'Primero guardá tu CV.');
      if (!p.int.includes(v.id)) { p.int.push(v.id); log(p, 'Se postuló a ' + v.p + ' en ' + empresa(v.e).n); }
      return 'Anotado. La oficina va a revisar tu perfil.';
    },
  };

  // ---------- lo que puede hacer el equipo de la oficina
  const OFICINA = {
    marcar(b) {
      if (!['fin', 'no', 'insc'].includes(b.st)) throw new Aviso(400, 'Pedido inválido.');
      const p = persona(b.p); marcar(p, curso(b.c), b.st);
      return p.n + ': ' + { fin: 'terminó', no: 'no terminó', insc: 'inscripción confirmada' }[b.st];
    },
    terminaronTodos(b) { const c = curso(b.c), L = enCurso(c).filter(p => mio(p, c).st === 'insc'); L.forEach(p => marcar(p, c, 'fin')); return `Listo, ${L.length === 1 ? "1 persona terminó" : L.length + " personas terminaron"} el curso`; },
    situacion(b) {
      const p = persona(b.p), cur = p.baja || p.et < 3 ? 'b' : p.et === 3 ? '3' : '4';
      if (b.sit === 'b') {
        if (cur !== 'b') { log(p, 'Se corrigió: sin derivar'); descubrir(p); Object.assign(p, { et: 0, emp: null, vac: null, otra: null, ctrl: null, fh: null, fd: null, resp: null }); }
        return 'Cambios guardados';
      }
      if (b.sit !== '3' && b.sit !== '4') throw new Aviso(400, 'Pedido inválido.');
      const otra = b.sit === '4' && b.emp === 'otra' ? { n: texto(b.otra?.n, 120, 'Escribí el nombre de la empresa.'), r: rubro(b.otra?.r) } : null;
      if (!otra && !empresa(b.emp)) throw new Aviso(400, 'Elegí la empresa.');
      const v = otra ? null : vacante(b.vac);
      if (v && v.e !== b.emp) throw new Aviso(400, 'Ese puesto es de otra empresa.');
      if (b.sit === cur && b.emp === p.emp && (v?.id || null) === p.vac && otra?.n === p.otra?.n && otra?.r === p.otra?.r) return 'No había cambios';
      if (b.sit === '3') derivar(p, b.emp, v?.id); else contratar(p, b.emp, v?.id, otra);
      return 'Cambios guardados';
    },
    derivar(b) {
      const p = persona(b.p), v = vacante(b.v);
      if (!v || v.cub >= v.c) throw new Aviso(409, 'Esa vacante ya se cubrió.');
      if (p.et >= 3 && !p.baja) throw new Aviso(409, 'Esa persona ya tiene una derivación o un trabajo.');
      derivar(p, v.e, v.id); return p.n + ': derivación registrada en ' + nomEmp(p);
    },
    consiguio(b) { const p = enDerivacion(b.p); contratar(p, p.emp, p.vac); return p.n + ': trabajo registrado en ' + nomEmp(p); },
    noQuedo(b) {
      const p = enDerivacion(b.p); log(p, 'No quedó en ' + nomEmp(p)); if (p.vac) p.rech.push(p.vac);
      Object.assign(p, { et: 0, emp: null, vac: null, fd: null, resp: null }); return p.n + ' vuelve a la bolsa de candidatos';
    },
    control(b) {
      const p = persona(b.p); if (!p.ctrl || p.baja) throw new Aviso(409, 'Ese control ya se registró.');
      if (b.sigue === true) {
        log(p, 'Control de ' + p.ctrl + ': sigue trabajando');
        if (p.ctrl === '3 meses') p.ctrl = '6 meses'; else { p.et = 5; p.ctrl = p.ctrl === '6 meses' ? '12 meses' : null; }
        return 'Control registrado';
      }
      log(p, 'Dejó ' + nomEmp(p)); p.baja = true; p.ctrl = null; return 'Registrado. La persona vuelve a la bolsa de candidatos.';
    },
    eliminarPersona(b) {
      const p = persona(b.p); if (!p.baja) descubrir(p);
      S.personas.splice(S.personas.indexOf(p), 1);
      p.cs.forEach(x => { const c = curso(x.id); if (!c.elim) subirEspera(c); });
      return 'Ficha y cuenta eliminadas';
    },

    // curso nuevo, edición (id) o reapertura para la gente en espera (reabre)
    curso(b) {
      const inicio = texto(b.inicio, 10);
      if (inicio && !fechaValida(inicio)) throw new Aviso(400, 'Revisá la fecha de inicio.');
      if (inicio && [0, 6].includes(new Date(inicio + 'T12:00Z').getUTCDay())) throw new Aviso(400, 'La Dirección está cerrada los fines de semana. Elegí un día de lunes a viernes.');
      if (!CATEGORIAS.includes(b.cat)) throw new Aviso(400, 'Elegí el tipo de curso.');
      const of = texto(b.of, 80, 'Falta el oficio.');
      const d = {
        n: texto(b.n, 120, 'Falta el nombre.'), cat: b.cat, lin: b.cat === 'Tecnología (COPIT)' ? 'COPIT' : 'Municipal', inicio,
        cupo: b.cupo === '' || b.cupo == null ? null : entero(b.cupo, 1, 500, 'Revisá el cupo.'),
        dias: texto(b.dias, 120) || 'Horario a confirmar', sede: texto(b.sede, 120, 'Falta la sede.'),
      };
      if (b.id) {
        const c = abierto(b.id), n = enCurso(c).length;
        if (d.cupo != null && d.cupo < n) throw new Aviso(409, `Ya hay ${n} ${n === 1 ? "inscripción" : "inscripciones"}: el cupo no puede ser menor.`);
        Object.assign(c, d, { of: llave(of) === llave(c.of) ? c.of : canonO(of) });
        const k = subirEspera(c); return 'Curso actualizado.' + (k ? ` ${pasaron(k)} de la lista a inscriptas.` : '');
      }
      const re = b.reabre ? abierto(b.reabre) : null, i = re ? S.cursos.indexOf(re) + 1 : S.cursos.length;
      const antes = S.cursos[i - 1]?.orden ?? 0, despues = S.cursos[i]?.orden ?? antes + 2;
      const c = { ...d, of: canonO(of), ed: '', elim: false, orden: (antes + despues) / 2, id: (re ? re.id.split('-')[0] : 'c') + '-' + azar(6).replace(/-/g, '_') };
      const E = re ? enEspera(re) : [];
      S.cursos.splice(i, 0, c);
      if (!re) return 'Curso publicado. Ya aparece en la página.';
      E.forEach(p => { mio(p, re).id = c.id; });
      return `Curso reabierto. ${pasaron(subirEspera(c))} de la lista de espera a inscriptas.`;
    },
    eliminarCurso(b) {
      const c = abierto(b.c);
      S.personas.forEach(p => { const x = mio(p, c); if (x && (x.st === 'insc' || x.st === 'esp')) { p.cs = p.cs.filter(y => y !== x); log(p, 'Se canceló el curso ' + c.n); } });
      c.elim = true; return 'Curso eliminado';
    },

    empresa(b) {
      const n = texto(b.n, 120, 'Falta el nombre de la empresa.'); if (empIgual(n)) throw new Aviso(409, 'Esa empresa ya tiene convenio.');
      S.empresas.push({ id: 'e' + azar(), n, r: rubro(b.r), desde: entero(b.desde, 1990, new Date().getFullYear(), 'Revisá el año del convenio.'), ...verificacion(b) });
      return n + ' se sumó al convenio';
    },
    verificarEmpresa(b) {
      const e = de(S.empresas, b.e, 'Esa empresa ya no está.'); if (e.ver) throw new Aviso(409, 'Esa empresa ya está verificada.');
      Object.assign(e, verificacion(b)); return e.n + ' quedó verificada';
    },
    revisarPedido(b) {
      const x = de(S.pedidos, b.id, 'Ese pedido ya no está.'); if (x.st !== 'rec') throw new Aviso(409, 'Ese pedido ya se resolvió.');
      const k = caso(x); if (!k.pide.includes(b.k)) throw new Aviso(400, k.traba || 'Ese control no corresponde.');
      const c = { ...x.chk, [b.k]: b.v === true };
      if (b.k === 'tel') { if (c.tel) c.telv = k.e ? k.tel : telefono(b.tel); else delete c.telv; }
      x.chk = c;
    },
    vacante(b) {
      if (!empresa(b.e)) throw new Aviso(400, 'Elegí la empresa.');
      S.vacantes.push({ id: 'v' + azar(), e: b.e, p: texto(b.puesto, 120, 'Falta el puesto.'), o: canonO(texto(b.o, 80, 'Falta el oficio.')), c: entero(b.cant, 1, 500, 'Revisá la cantidad.'), cub: 0 });
      return 'Vacante cargada';
    },
    aprobarPedido(b) {
      const x = de(S.pedidos, b.id, 'Ese pedido ya no está.'); if (x.st !== 'rec') throw new Aviso(409, 'Ese pedido ya se resolvió.');
      const k = caso(x); if (k.traba) throw new Aviso(409, k.traba);
      if (k.falta) throw new Aviso(409, 'Falta completar la verificación de la empresa.');
      const y = empresa(k.e), e = y || { id: 'e' + azar(), n: x.n, r: x.r, desde: new Date().getFullYear(), cuit: x.cuit, rs: x.rs, ver: { f: Date.now(), por, tel: x.chk.telv } };
      if (!y) S.empresas.push(e);
      const v = { id: 'v' + azar(), e: e.id, p: x.p, o: canonO(x.o), c: x.c, cub: 0 };
      S.vacantes.push(v); x.v = v.id; x.st = 'pub';
      return y ? 'Búsqueda publicada para ' + y.n : x.n + ' se sumó al convenio y su búsqueda ya está publicada';
    },
    descartarPedido(b) { const x = de(S.pedidos, b.id, 'Ese pedido ya no está.'); if (x.st !== 'rec') throw new Aviso(409, 'Ese pedido ya se resolvió.'); x.st = 'no'; return 'Pedido descartado'; },
  };

  // ---------- empresas, sin cuenta: piden desde la web y siguen el pedido con su código
  const verPedido = cod => {
    const s = S.pedidos.find(x => x.id === String(cod).trim().toUpperCase());
    if (!s) throw new Aviso(404, 'No encontramos ese código. Revisalo o escribinos a direccionempleo3@gmail.com.');
    const v = vacante(s.v), L = v ? S.personas.filter(p => p.et === 3 && p.vac === v.id) : [];
    return {
      id: s.id, st: s.st, n: s.n, p: s.p, c: v?.c, cub: v?.cub,
      cand: L.map(p => ({ id: p.id, n: p.n.split(' ')[0], cursos: p.cs.filter(x => x.st === 'fin').map(x => curso(x.id).n).join(', ') || 'Sin curso terminado', resp: p.resp })),
    };
  };
  const EMPRESA = {
    pedir(b) {
      const x = {
        st: 'rec', n: texto(b.n, 120, 'Falta el nombre de la empresa.'), r: rubro(b.r), ct: nombre(b.ct, false), tel: String(b.tel).includes('@') ? correo(b.tel) : telefono(b.tel),
        p: texto(b.p, 120, 'Falta el puesto.'), o: canonO(texto(b.o, 80, 'Falta el oficio.')), c: entero(b.c, 1, 200, 'Revisá la cantidad.'), f: Date.now(), v: null,
        cuit: cuitDe(b.cuit), rs: texto(b.rs, 120, 'Falta la razón social.'), cargo: texto(b.cargo, 80, 'Falta tu cargo en la empresa.'), chk: {},
      };
      do x.id = 'EMP-' + codigo(4) + '-' + codigo(4); while (S.pedidos.some(y => y.id === x.id));
      S.pedidos.push(x); return x.id;
    },
    ver: verPedido,
    avisar(b) {
      const s = verPedido(b.cod);
      if (!s.cand.some(p => p.id === b.p) || !['si', 'no'].includes(b.r)) throw new Aviso(400, 'Pedido inválido.');
      const p = persona(b.p); p.resp = b.r; log(p, 'La empresa avisó: ' + (b.r === 'si' ? 'hubo contratación' : 'no quedó'));
    },
  };

  // ---------- qué ve cada uno
  const contar = L => Object.entries(L.reduce((o, k) => { o[k] = (o[k] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]);
  const conCupo = c => ({ ...c, ocup: enCurso(c).length, esp: enEspera(c).length });
  const publico = () => {
    const P = S.personas.filter(p => p.cs.some(x => x.st === 'fin' || x.st === 'no')), F = P.filter(fin), tr = F.filter(p => p.et >= 4 && !p.baja), ped = {};
    S.vacantes.forEach(v => { if (v.c > v.cub) ped[v.o] = (ped[v.o] || 0) + v.c - v.cub; });
    return {
      cursos: S.cursos.filter(c => !c.elim).map(conCupo), rubros: RUBROS, pedidos: Object.entries(ped).sort((a, b) => b[1] - a[1]).slice(0, 5),
      res: F.length < MINIMO_PUBLICO ? null : { insc: P.length, fin: F.length, tr: tr.length, seis: tr.filter(p => p.et >= 5).length, emp: S.empresas.length, rubros: contar(tr.map(p => (p.emp === 'otra' ? p.otra.r : empresa(p.emp).r))).slice(0, 5) },
    };
  };
  const vista = quien => {
    const d = { v: S.v, rol: null, ...publico(), elim: [], pers: [], vac: [], emp: [], sol: [] };
    if (quien?.persona) {
      const { resp, cubre, hist, ...p } = quien.persona, vac = S.vacantes.filter(v => v.cub < v.c || v.id === p.vac);
      Object.assign(d, {
        rol: 'vecino', id: p.id, elim: S.cursos.filter(c => c.elim && mio(p, c)).map(conCupo), pers: [{ ...p, hist: [], edad: edadDe(p.nac) }], vac,
        emp: S.empresas.filter(e => e.id === p.emp || vac.some(v => v.e === e.id)).map(({ id, n, r }) => ({ id, n, r })),
      });
    } else if (quien?.equipo) {
      Object.assign(d, { rol: 'oficina', nombre: quien.equipo.nombre, mail: quien.equipo.correo, elim: S.cursos.filter(c => c.elim).map(conCupo), pers: S.personas.map(p => ({ ...p, edad: edadDe(p.nac) })), vac: S.vacantes, emp: S.empresas, sol: S.pedidos.map(x => (x.st === 'rec' ? { ...x, caso: caso(x) } : x)) });
    }
    return d;
  };

  const altaPersona = b => {
    const n = nombre(b.n), dni = dniDe(b.dni), tel = telefono(b.tel), nac = texto(b.nac, 10);
    if (!fechaValida(nac) || edadDe(nac) > 110) throw new Aviso(400, 'Revisá la fecha de nacimiento.');
    if (edadDe(nac) < 18) throw new Aviso(400, 'Para inscribirse hay que tener 18 años o más.');
    if (b.vive !== true || b.acepto !== true) throw new Aviso(400, 'Para crear la cuenta tenés que marcar las dos casillas.');
    if (S.personas.some(p => p.dni === dni)) throw new Aviso(409, 'Ya hay una cuenta con ese DNI. Si no la creaste vos, acercate a la oficina.');
    const p = {
      id: 'p' + azar(), n, dni, tel, mail: b.mail, nac, bar: texto(b.bar, 80, 'Elegí tu barrio.'), acepto: Date.now(), cv: null, cvOk: false, int: [], rech: [],
      et: 0, emp: null, vac: null, cubre: null, otra: null, ctrl: null, fd: null, fh: null, baja: false, resp: null, cs: [], hist: [],
    };
    log(p, 'Creó su cuenta web'); S.personas.push(p); return p;
  };
  const anotarSiHay = (p, id) => { const c = S.cursos.find(x => x.id === id && !x.elim); return c ? anotar(p, c) : 'Ese curso ya no está disponible.'; };
  return { PERSONA, OFICINA, EMPRESA, vista, altaPersona, anotarSiHay, persona, log };
}
