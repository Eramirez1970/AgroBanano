-- =====================================================================
-- Prueba local en Postgres puro (fuera de Supabase).
-- 1) Simula el esquema "auth" de Supabase.
-- 2) Carga migración + datos demo.
-- 3) Verifica indicadores y que una empresa no vea datos de otra.
-- Uso: psql -v ON_ERROR_STOP=1 -f pruebas/prueba_local.sql
-- =====================================================================

-- Simulación mínima de Supabase
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create role authenticated nologin;

\i supabase/migrations/0001_esquema_base.sql
\i supabase/seed/seed_demo.sql

grant usage on schema public, auth to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema auth, public to authenticated;

-- Dos usuarios: uno de la empresa demo, otro de una empresa ajena
insert into auth.users values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'dueno@demo.ec'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'otro@ajena.ec'),
  ('cccccccc-0000-0000-0000-000000000003', 'exportadora@demo.ec');
insert into empresas (id, nombre) values ('22222222-2222-2222-2222-222222222222', 'Empresa Ajena');
insert into miembros values
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', 'dueno'),
  ('22222222-2222-2222-2222-222222222222', 'bbbbbbbb-0000-0000-0000-000000000002', 'dueno'),
  ('11111111-1111-1111-1111-111111111111', 'cccccccc-0000-0000-0000-000000000003', 'exportadora_lectura');

\echo '=== KPI de la jornada (como dueño de la hacienda demo) ==='
set role authenticated;
set request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000001';
\x on
select racimos_procesados, racimos_rechazados, peso_promedio_lb, manos_promedio, calibre_promedio,
       cajas, cajas_solicitadas, cumplimiento_orden_pct, ratio, merma_total_lb, merma_pct,
       cajas_verde, cajas_rojo, fruta_regalada_lb, fruta_regalada_usd
from v_kpi_jornada;
\x off

\echo '=== Defectos confirmados ==='
select codigo, nombre, cantidad, propuestos_por_ia, agregados_a_mano from v_defectos_jornada order by cantidad desc;

\echo '=== Precisión de la IA frente al inspector ==='
select ia_modelo, ia_version, aciertos, falsos_positivos, omitidos_por_ia, precision_pct from v_precision_ia;

\echo '=== Semáforo de cajas ==='
select semaforo, count(*) from v_cajas_semaforo group by semaforo order by semaforo;

\echo '=== Rendimiento por lote y cinta ==='
select lote, cinta_color, racimos, peso_promedio_lb, manos_promedio, calibre_promedio, rechazados
from v_kpi_lote_cinta order by lote, cinta_color;

\echo '=== Aislamiento: usuario de otra empresa (debe ver 0 en todo) ==='
set request.jwt.claim.sub = 'bbbbbbbb-0000-0000-0000-000000000002';
select (select count(*) from racimos) as racimos, (select count(*) from pesajes_caja) as cajas,
       (select count(*) from v_kpi_jornada) as jornadas, (select count(*) from haciendas) as haciendas,
       (select count(*) from catalogo_defectos) as defectos_globales_visibles;

\echo '=== Aislamiento: intento de escribir en la empresa ajena (debe fallar) ==='
do $$
begin
  insert into mermas (empresa_id, jornada_id, peso_lb)
  select empresa_id, id, 10 from jornadas limit 1;   -- no ve jornadas: inserta 0 filas
  insert into haciendas (empresa_id, nombre) values ('11111111-1111-1111-1111-111111111111', 'Intrusa');
  raise exception 'FALLO: pudo escribir en otra empresa';
exception when insufficient_privilege then
  raise notice 'OK: RLS bloqueó la escritura en otra empresa';
end $$;

\echo '=== Rol exportadora: puede leer pero no registrar pesajes ==='
set request.jwt.claim.sub = 'cccccccc-0000-0000-0000-000000000003';
select count(*) as cajas_visibles_para_exportadora from pesajes_caja;
do $$
begin
  insert into pesajes_caja (empresa_id, jornada_id, tipo_caja_id, peso_lb)
  select j.empresa_id, j.id, t.id, 41.5 from jornadas j, tipos_caja t limit 1;
  raise exception 'FALLO: exportadora pudo registrar un pesaje';
exception when insufficient_privilege then
  raise notice 'OK: exportadora solo lectura';
end $$;

\echo '=== Integridad: un racimo no puede apuntar a un lote de otra empresa ==='
reset role;
do $$
begin
  insert into lotes (empresa_id, hacienda_id, codigo)
  values ('22222222-2222-2222-2222-222222222222',
          (select id from haciendas limit 1), 'X');
  raise exception 'FALLO: lote cruzado entre empresas';
exception when foreign_key_violation then
  raise notice 'OK: llave compuesta impide mezclar empresas';
end $$;

\echo '=== Sincronización sin duplicados (mismo local_id dos veces) ==='
do $$
declare v_local uuid := gen_random_uuid();
begin
  insert into mermas (empresa_id, jornada_id, peso_lb, local_id)
  select empresa_id, id, 5, v_local from jornadas limit 1;
  insert into mermas (empresa_id, jornada_id, peso_lb, local_id)
  select empresa_id, id, 5, v_local from jornadas limit 1
  on conflict (empresa_id, local_id) do nothing;
  raise notice 'OK: registros con mismo local_id = %', (select count(*) from mermas where local_id = v_local);
end $$;
