-- Base de datos de Empleo. Se aplica sola al arrancar; todo es "si no existe", así que se puede correr siempre.
create table if not exists meta (clave text primary key, valor bigint not null);
insert into meta values ('version', 1) on conflict do nothing;

create table if not exists cursos (
  id text primary key, nombre text not null, oficio text not null, categoria text not null, linea text not null,
  cupo int check (cupo > 0),              -- vacío = a confirmar
  dias text not null default '',
  inicio text not null default '',        -- AAAA-MM-DD; vacío = a confirmar
  ultima_edicion text not null default '', sede text not null default '',
  eliminado boolean not null default false, orden double precision not null default 0
);
create table if not exists empresas (id text primary key, nombre text not null, rubro text not null, desde int not null);
create table if not exists vacantes (
  id text primary key, empresa_id text not null references empresas, puesto text not null, oficio text not null,
  cantidad int not null check (cantidad > 0), cubiertos int not null default 0 check (cubiertos >= 0)
);
create table if not exists pedidos (        -- lo que mandan las empresas desde la web; el id es el código de seguimiento
  id text primary key, estado text not null check (estado in ('rec','pub','no')), empresa text not null, rubro text not null,
  contacto text not null, telefono text not null, puesto text not null, oficio text not null, cantidad int not null,
  fecha timestamptz not null, vacante_id text references vacantes
);
create table if not exists personas (
  id text primary key, nombre text not null, dni text not null unique, telefono text not null, correo text not null,
  nacimiento text not null, barrio text not null, acepto_datos timestamptz not null,
  cv jsonb, cv_listo boolean not null default false,
  postulaciones jsonb not null default '[]', rechazos jsonb not null default '[]',
  etapa int not null default 0,           -- 0 sin empresa, 3 derivada, 4 consiguió trabajo, 5 sigue a los 6 meses
  empresa_id text, vacante_id text, cubre_vacante_id text, otra_empresa jsonb,
  control text, derivada timestamptz, ingreso timestamptz, dejo_trabajo boolean not null default false, respuesta_empresa text
);
create table if not exists inscripciones (
  persona_id text not null references personas on delete cascade, curso_id text not null references cursos,
  estado text not null check (estado in ('insc','esp','fin','no')), fecha timestamptz not null,
  primary key (persona_id, curso_id)
);
create table if not exists historial (
  id bigserial primary key, persona_id text not null references personas on delete cascade,
  fecha timestamptz not null, texto text not null, por text not null default ''
);
create index if not exists historial_persona on historial (persona_id);

-- contraseñas: solo el resultado de scrypt, nunca el texto
create table if not exists cuentas (correo text primary key, persona_id text not null unique references personas on delete cascade, clave text not null);
create table if not exists equipo (correo text primary key, nombre text not null, clave text not null);
create table if not exists sesiones (
  huella text primary key, persona_id text references personas on delete cascade,
  equipo_correo text references equipo on delete cascade, vence timestamptz not null,
  check ((persona_id is null) <> (equipo_correo is null))
);
