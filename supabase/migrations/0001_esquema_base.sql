-- =====================================================================
-- Banano IA (nombre provisional) - Migración 0001: esquema base
-- Módulo: Empacadora con IA
-- Base: Supabase (Postgres 15+). Multiempresa con RLS.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type rol_miembro as enum
  ('dueno', 'administrador', 'inspector', 'operador_balanza', 'exportadora_lectura');

create type tipo_dispositivo as enum
  ('balanza_racimos', 'balanza_cajas', 'camara', 'tablet');

create type estado_orden as enum ('borrador', 'aprobada', 'en_proceso', 'cerrada', 'anulada');
create type estado_jornada as enum ('abierta', 'cerrada');
create type estado_racimo as enum ('procesado', 'rechazado');
create type fuente_dato as enum ('balanza', 'manual', 'ia');
create type tipo_inspeccion as enum ('racimo', 'manos', 'cluster', 'caja');
create type estado_inspeccion as enum ('pendiente_ia', 'propuesta_ia', 'confirmada', 'corregida', 'manual');
create type categoria_defecto as enum ('campo', 'cosecha', 'empaque', 'manipulacion', 'fisiologico', 'plaga');
create type origen_defecto as enum ('ia', 'humano');

-- ---------------------------------------------------------------------
-- Empresas y miembros
-- ---------------------------------------------------------------------
create table empresas (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  ruc         text unique,
  plan        text not null default 'piloto',
  creado_en   timestamptz not null default now()
);

create table miembros (
  empresa_id  uuid not null references empresas(id) on delete cascade,
  usuario_id  uuid not null references auth.users(id) on delete cascade,
  rol         rol_miembro not null,
  creado_en   timestamptz not null default now(),
  primary key (empresa_id, usuario_id)
);

-- Funciones de apoyo para RLS (security definer: leen miembros sin recursión)
create or replace function es_miembro(p_empresa uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from miembros m
    where m.empresa_id = p_empresa and m.usuario_id = auth.uid()
  );
$$;

create or replace function puede_escribir(p_empresa uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from miembros m
    where m.empresa_id = p_empresa and m.usuario_id = auth.uid()
      and m.rol in ('dueno', 'administrador', 'inspector', 'operador_balanza')
  );
$$;

create or replace function es_admin(p_empresa uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from miembros m
    where m.empresa_id = p_empresa and m.usuario_id = auth.uid()
      and m.rol in ('dueno', 'administrador')
  );
$$;

-- ---------------------------------------------------------------------
-- Estructura de la finca
-- (unique (empresa_id, id) permite llaves compuestas: un hijo nunca
--  puede apuntar a un padre de otra empresa)
-- ---------------------------------------------------------------------
create table haciendas (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas(id) on delete cascade,
  nombre      text not null,
  provincia   text,
  canton      text,
  hectareas   numeric(10,2) check (hectareas > 0),
  geocerca    jsonb,                       -- GeoJSON del lindero
  unique (empresa_id, id)
);

create table lotes (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null,
  hacienda_id uuid not null,
  codigo      text not null,
  hectareas   numeric(10,2) check (hectareas > 0),
  variedad    text not null default 'Cavendish',
  unique (empresa_id, id),
  unique (hacienda_id, codigo),
  foreign key (empresa_id, hacienda_id) references haciendas(empresa_id, id) on delete cascade
);

create table empacadoras (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null,
  hacienda_id uuid not null,
  nombre      text not null,
  unique (empresa_id, id),
  foreign key (empresa_id, hacienda_id) references haciendas(empresa_id, id) on delete cascade
);

create table dispositivos (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null,
  empacadora_id uuid not null,
  tipo          tipo_dispositivo not null,
  nombre        text not null,
  token_hash    text,                      -- hash del token del equipo, nunca el token
  activo        boolean not null default true,
  ultimo_latido timestamptz,
  unique (empresa_id, id),
  foreign key (empresa_id, empacadora_id) references empacadoras(empresa_id, id) on delete cascade
);

-- Calendario de cintas: qué color se enfundó cada semana
create table calendario_cintas (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas(id) on delete cascade,
  anio        int  not null check (anio between 2020 and 2100),
  semana      int  not null check (semana between 1 and 53),
  color       text not null,
  unique (empresa_id, anio, semana)
);

-- ---------------------------------------------------------------------
-- Comercial: tipos de caja, clientes y orden de corte
-- ---------------------------------------------------------------------
create table tipos_caja (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references empresas(id) on delete cascade,
  codigo              text not null,                -- ej. 22XU, 208
  descripcion         text,
  peso_neto_lb        numeric(6,2) not null check (peso_neto_lb > 0),
  tolerancia_menos_lb numeric(5,2) not null default 0.0 check (tolerancia_menos_lb >= 0),
  tolerancia_mas_lb   numeric(5,2) not null default 0.5 check (tolerancia_mas_lb >= 0),
  precio_caja_usd     numeric(8,2) check (precio_caja_usd >= 0),
  unique (empresa_id, id),
  unique (empresa_id, codigo)
);

create table clientes (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas(id) on delete cascade,
  nombre      text not null,
  ruc         text,
  unique (empresa_id, id)
);

create table ordenes_corte (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null,
  empacadora_id uuid not null,
  cliente_id    uuid,
  fecha_proceso date not null,
  estado        estado_orden not null default 'borrador',
  codigo_qr     text,
  notas         text,
  creado_en     timestamptz not null default now(),
  unique (empresa_id, id),
  foreign key (empresa_id, empacadora_id) references empacadoras(empresa_id, id),
  foreign key (empresa_id, cliente_id)    references clientes(empresa_id, id)
);

create table ordenes_corte_detalle (
  id                uuid primary key default gen_random_uuid(),
  empresa_id        uuid not null,
  orden_id          uuid not null,
  tipo_caja_id      uuid not null,
  marca             text,
  cajas_solicitadas int not null check (cajas_solicitadas > 0),
  foreign key (empresa_id, orden_id)     references ordenes_corte(empresa_id, id) on delete cascade,
  foreign key (empresa_id, tipo_caja_id) references tipos_caja(empresa_id, id)
);

-- ---------------------------------------------------------------------
-- Proceso en la empacadora
-- ---------------------------------------------------------------------
create table jornadas (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null,
  empacadora_id uuid not null,
  orden_id      uuid,
  fecha         date not null,
  inicio        timestamptz not null default now(),
  fin           timestamptz,
  estado        estado_jornada not null default 'abierta',
  unique (empresa_id, id),
  check (fin is null or fin >= inicio),
  foreign key (empresa_id, empacadora_id) references empacadoras(empresa_id, id),
  foreign key (empresa_id, orden_id)      references ordenes_corte(empresa_id, id)
);

-- Catálogo de defectos: filas con empresa_id nulo son el catálogo global
create table catalogo_defectos (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid references empresas(id) on delete cascade,
  codigo      text not null,
  nombre      text not null,
  categoria   categoria_defecto not null,
  activo      boolean not null default true
);
create unique index catalogo_defectos_codigo_uk
  on catalogo_defectos (coalesce(empresa_id, '00000000-0000-0000-0000-000000000000'::uuid), codigo);

create table racimos (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null,
  jornada_id      uuid not null,
  lote_id         uuid,
  cinta_anio      int,
  cinta_semana    int check (cinta_semana between 1 and 53),
  cinta_color     text,
  peso_lb         numeric(6,2) check (peso_lb > 0 and peso_lb < 250),
  numero_manos    int check (numero_manos between 1 and 15),
  calibre_grados  numeric(4,1) check (calibre_grados between 30 and 55),
  largo_dedo_pulg numeric(4,1),
  estado          estado_racimo not null default 'procesado',
  causa_rechazo_id uuid references catalogo_defectos(id),
  fuente_peso     fuente_dato not null default 'balanza',
  dispositivo_id  uuid,
  registrado_en   timestamptz not null default now(),
  local_id        uuid not null default gen_random_uuid(),   -- id creado en la tablet (sincronización sin duplicados)
  unique (empresa_id, id),
  unique (empresa_id, local_id),
  check (estado = 'procesado' or causa_rechazo_id is not null),
  foreign key (empresa_id, jornada_id)     references jornadas(empresa_id, id) on delete cascade,
  foreign key (empresa_id, lote_id)        references lotes(empresa_id, id),
  foreign key (empresa_id, dispositivo_id) references dispositivos(empresa_id, id)
);

-- Inspección: guarda lo que propuso la IA y lo que confirmó la persona.
-- Esta tabla es el futuro set de entrenamiento del modelo propio.
create table inspecciones (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null,
  jornada_id      uuid not null,
  racimo_id       uuid,
  tipo            tipo_inspeccion not null,
  foto_path       text,                        -- ruta en Supabase Storage
  ia_modelo       text,
  ia_version      text,
  ia_confianza    numeric(4,3) check (ia_confianza between 0 and 1),
  ia_respuesta    jsonb,                       -- respuesta cruda del modelo
  ia_manos        int,
  manos_confirmadas int,
  estado          estado_inspeccion not null default 'pendiente_ia',
  confirmado_por  uuid references auth.users(id),
  confirmado_en   timestamptz,
  registrado_en   timestamptz not null default now(),
  local_id        uuid not null default gen_random_uuid(),
  unique (empresa_id, id),
  unique (empresa_id, local_id),
  check (estado not in ('confirmada', 'corregida') or confirmado_en is not null),
  foreign key (empresa_id, jornada_id) references jornadas(empresa_id, id) on delete cascade,
  foreign key (empresa_id, racimo_id)  references racimos(empresa_id, id) on delete cascade
);

create table inspeccion_defectos (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null,
  inspeccion_id  uuid not null,
  defecto_id     uuid not null references catalogo_defectos(id),
  origen         origen_defecto not null,
  cantidad       int not null default 1 check (cantidad > 0),
  confianza      numeric(4,3) check (confianza between 0 and 1),
  aceptado       boolean,                      -- null = sin revisar, true/false = decisión del inspector
  caja_xywh      jsonb,                        -- recuadro del defecto en la foto
  foreign key (empresa_id, inspeccion_id) references inspecciones(empresa_id, id) on delete cascade
);

create table pesajes_caja (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null,
  jornada_id     uuid not null,
  tipo_caja_id   uuid not null,
  peso_lb        numeric(6,2) not null check (peso_lb > 0 and peso_lb < 100),
  empacador      text,                         -- código o nombre de quien empacó
  dispositivo_id uuid,
  fuente_peso    fuente_dato not null default 'balanza',
  registrado_en  timestamptz not null default now(),
  local_id       uuid not null default gen_random_uuid(),
  unique (empresa_id, local_id),
  foreign key (empresa_id, jornada_id)     references jornadas(empresa_id, id) on delete cascade,
  foreign key (empresa_id, tipo_caja_id)   references tipos_caja(empresa_id, id),
  foreign key (empresa_id, dispositivo_id) references dispositivos(empresa_id, id)
);

-- Merma de proceso: fruta descartada en selección y pesada aparte
create table mermas (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null,
  jornada_id     uuid not null,
  lote_id        uuid,
  peso_lb        numeric(7,2) not null check (peso_lb > 0),
  defecto_id     uuid references catalogo_defectos(id),
  registrado_en  timestamptz not null default now(),
  local_id       uuid not null default gen_random_uuid(),
  unique (empresa_id, local_id),
  foreign key (empresa_id, jornada_id) references jornadas(empresa_id, id) on delete cascade,
  foreign key (empresa_id, lote_id)    references lotes(empresa_id, id)
);

-- Índices de consulta frecuente
create index on racimos (jornada_id);
create index on racimos (lote_id, cinta_anio, cinta_semana);
create index on inspecciones (jornada_id);
create index on inspecciones (estado) where estado in ('pendiente_ia', 'propuesta_ia');
create index on inspeccion_defectos (inspeccion_id);
create index on pesajes_caja (jornada_id);
create index on mermas (jornada_id);
create index on jornadas (empacadora_id, fecha);

-- ---------------------------------------------------------------------
-- Vistas de indicadores (security_invoker: respetan RLS del usuario)
-- ---------------------------------------------------------------------
create view v_cajas_semaforo with (security_invoker = true) as
select
  p.*,
  t.codigo                                         as tipo_caja,
  t.peso_neto_lb,
  round(p.peso_lb - t.peso_neto_lb, 2)              as desvio_lb,
  case
    when p.peso_lb <  t.peso_neto_lb - t.tolerancia_menos_lb then 'rojo_bajo'
    when p.peso_lb >  t.peso_neto_lb + t.tolerancia_mas_lb   then 'rojo_alto'
    when p.peso_lb >  t.peso_neto_lb + t.tolerancia_mas_lb / 2 then 'amarillo'
    else 'verde'
  end                                              as semaforo,
  greatest(p.peso_lb - t.peso_neto_lb, 0)           as fruta_regalada_lb,
  round(greatest(p.peso_lb - t.peso_neto_lb, 0) / t.peso_neto_lb
        * coalesce(t.precio_caja_usd, 0), 4)        as fruta_regalada_usd
from pesajes_caja p
join tipos_caja t on t.id = p.tipo_caja_id;

create view v_kpi_jornada with (security_invoker = true) as
with r as (
  select jornada_id,
         count(*) filter (where estado = 'procesado')                as racimos_procesados,
         count(*) filter (where estado = 'rechazado')                as racimos_rechazados,
         coalesce(sum(peso_lb), 0)                                    as peso_racimos_lb,
         coalesce(sum(peso_lb) filter (where estado = 'rechazado'), 0) as peso_rechazado_lb,
         round(avg(peso_lb), 2)                                       as peso_promedio_lb,
         round(avg(numero_manos), 2)                                  as manos_promedio,
         round(avg(calibre_grados), 1)                                as calibre_promedio
  from racimos group by jornada_id
),
c as (
  select jornada_id,
         count(*)                                         as cajas,
         sum(peso_neto_lb)                                as libras_netas_empacadas,
         sum(fruta_regalada_lb)                           as fruta_regalada_lb,
         sum(fruta_regalada_usd)                          as fruta_regalada_usd,
         count(*) filter (where semaforo = 'verde')       as cajas_verde,
         count(*) filter (where semaforo like 'rojo%')    as cajas_rojo
  from v_cajas_semaforo group by jornada_id
),
m as (
  select jornada_id, sum(peso_lb) as merma_proceso_lb from mermas group by jornada_id
),
o as (
  select j.id as jornada_id, sum(d.cajas_solicitadas) as cajas_solicitadas
  from jornadas j join ordenes_corte_detalle d on d.orden_id = j.orden_id
  group by j.id
)
select
  j.id as jornada_id, j.empresa_id, j.empacadora_id, j.fecha, j.estado,
  coalesce(r.racimos_procesados, 0)  as racimos_procesados,
  coalesce(r.racimos_rechazados, 0)  as racimos_rechazados,
  r.peso_promedio_lb, r.manos_promedio, r.calibre_promedio,
  coalesce(c.cajas, 0)               as cajas,
  o.cajas_solicitadas,
  round(c.cajas::numeric / nullif(o.cajas_solicitadas, 0) * 100, 1)        as cumplimiento_orden_pct,
  round(c.cajas::numeric / nullif(r.racimos_procesados, 0), 2)              as ratio,
  coalesce(r.peso_rechazado_lb, 0) + coalesce(m.merma_proceso_lb, 0)        as merma_total_lb,
  round((coalesce(r.peso_rechazado_lb, 0) + coalesce(m.merma_proceso_lb, 0))
        / nullif(r.peso_racimos_lb, 0) * 100, 2)                            as merma_pct,
  c.cajas_verde, c.cajas_rojo,
  round(c.fruta_regalada_lb, 2)      as fruta_regalada_lb,
  round(c.fruta_regalada_usd, 2)     as fruta_regalada_usd
from jornadas j
left join r on r.jornada_id = j.id
left join c on c.jornada_id = j.id
left join m on m.jornada_id = j.id
left join o on o.jornada_id = j.id;

-- Defectos confirmados por jornada (los que la IA propuso y el inspector aceptó, más los agregados a mano)
create view v_defectos_jornada with (security_invoker = true) as
select i.jornada_id, i.empresa_id, d.codigo, d.nombre, d.categoria,
       sum(x.cantidad) as cantidad,
       count(*) filter (where x.origen = 'ia')     as propuestos_por_ia,
       count(*) filter (where x.origen = 'humano') as agregados_a_mano
from inspeccion_defectos x
join inspecciones i      on i.id = x.inspeccion_id
join catalogo_defectos d on d.id = x.defecto_id
where x.aceptado is true or x.origen = 'humano'
group by i.jornada_id, i.empresa_id, d.codigo, d.nombre, d.categoria;

-- Precisión de la IA: qué tanto acierta frente al inspector (para medir el modelo)
create view v_precision_ia with (security_invoker = true) as
select i.empresa_id, i.ia_modelo, i.ia_version,
       count(*) filter (where x.origen = 'ia' and x.aceptado is true)  as aciertos,
       count(*) filter (where x.origen = 'ia' and x.aceptado is false) as falsos_positivos,
       count(*) filter (where x.origen = 'humano')                     as omitidos_por_ia,
       round(count(*) filter (where x.origen = 'ia' and x.aceptado is true)::numeric
             / nullif(count(*) filter (where x.origen = 'ia' and x.aceptado is not null), 0) * 100, 1)
                                                                       as precision_pct
from inspeccion_defectos x
join inspecciones i on i.id = x.inspeccion_id
group by i.empresa_id, i.ia_modelo, i.ia_version;

-- Rendimiento por lote y cinta
create view v_kpi_lote_cinta with (security_invoker = true) as
select r.empresa_id, l.codigo as lote, r.lote_id, r.cinta_anio, r.cinta_semana, r.cinta_color,
       count(*)                                    as racimos,
       round(avg(r.peso_lb), 2)                    as peso_promedio_lb,
       round(avg(r.numero_manos), 2)               as manos_promedio,
       round(avg(r.calibre_grados), 1)             as calibre_promedio,
       count(*) filter (where r.estado = 'rechazado') as rechazados
from racimos r
left join lotes l on l.id = r.lote_id
group by r.empresa_id, l.codigo, r.lote_id, r.cinta_anio, r.cinta_semana, r.cinta_color;

-- ---------------------------------------------------------------------
-- RLS: cada usuario ve y escribe solo en sus empresas
-- ---------------------------------------------------------------------
alter table empresas enable row level security;
create policy empresas_ver on empresas for select using (es_miembro(id));
create policy empresas_editar on empresas for update using (es_admin(id)) with check (es_admin(id));

alter table miembros enable row level security;
create policy miembros_ver on miembros for select using (es_miembro(empresa_id));
create policy miembros_admin on miembros for all using (es_admin(empresa_id)) with check (es_admin(empresa_id));

alter table catalogo_defectos enable row level security;
create policy defectos_ver on catalogo_defectos for select
  using (empresa_id is null or es_miembro(empresa_id));
create policy defectos_admin on catalogo_defectos for all
  using (empresa_id is not null and es_admin(empresa_id))
  with check (empresa_id is not null and es_admin(empresa_id));

-- Configuración: solo administradores escriben
do $$
declare t text;
begin
  foreach t in array array['haciendas','lotes','empacadoras','dispositivos',
                           'calendario_cintas','tipos_caja','clientes'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select using (es_miembro(empresa_id))', t||'_ver', t);
    execute format('create policy %I on %I for all using (es_admin(empresa_id)) with check (es_admin(empresa_id))', t||'_admin', t);
  end loop;
end $$;

-- Operación diaria: escriben inspectores y operadores; exportadora solo lee
do $$
declare t text;
begin
  foreach t in array array['ordenes_corte','ordenes_corte_detalle','jornadas','racimos',
                           'inspecciones','inspeccion_defectos','pesajes_caja','mermas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select using (es_miembro(empresa_id))', t||'_ver', t);
    execute format('create policy %I on %I for insert with check (puede_escribir(empresa_id))', t||'_insertar', t);
    execute format('create policy %I on %I for update using (puede_escribir(empresa_id)) with check (puede_escribir(empresa_id))', t||'_editar', t);
    execute format('create policy %I on %I for delete using (es_admin(empresa_id))', t||'_borrar', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Catálogo global de defectos (base para el modelo de visión)
-- ---------------------------------------------------------------------
insert into catalogo_defectos (empresa_id, codigo, nombre, categoria) values
  (null, 'CIC_EMP',  'Cicatriz de empaque',             'empaque'),
  (null, 'CIC_FRI',  'Cicatriz por fricción (roce)',    'campo'),
  (null, 'LATEX',    'Mancha de látex',                 'manipulacion'),
  (null, 'ESTROPEO', 'Estropeo / golpe',                'manipulacion'),
  (null, 'CUELLO',   'Cuello roto',                     'manipulacion'),
  (null, 'DEDO_COR', 'Dedo corto (bajo calibre)',       'fisiologico'),
  (null, 'DEDO_DEF', 'Dedo deforme o mellizo',          'fisiologico'),
  (null, 'SOBREGR',  'Sobregrado (fruta pasada)',       'cosecha'),
  (null, 'MAD_PREM', 'Madurez prematura',               'fisiologico'),
  (null, 'TRIPS',    'Daño de trips (mancha roja)',     'plaga'),
  (null, 'COCHINI',  'Cochinilla / escama',             'plaga'),
  (null, 'PUNTA_Q',  'Punta quemada / pudrición corona','fisiologico'),
  (null, 'DANO_COS', 'Daño de cosecha (caída, corte)',  'cosecha'),
  (null, 'RAC_CAI',  'Racimo caído en campo',           'campo');
