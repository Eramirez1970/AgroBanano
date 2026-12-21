-- =====================================================================
-- Datos de ejemplo: una hacienda demo con una jornada de empaque.
-- Sirve para ver el panel funcionando antes del piloto real.
-- Ejecutar después de 0001_esquema_base.sql
-- =====================================================================
do $$
declare
  v_emp   uuid := '11111111-1111-1111-1111-111111111111';
  v_hac   uuid;
  v_epk   uuid;
  v_bal_r uuid;
  v_bal_c uuid;
  v_cli   uuid;
  v_caja  uuid;
  v_ord   uuid;
  v_jor   uuid;
  v_lotes uuid[];
  v_rac   uuid;
  v_ins   uuid;
  i       int;
  v_def_cic uuid := (select id from catalogo_defectos where empresa_id is null and codigo = 'CIC_EMP');
  v_def_lat uuid := (select id from catalogo_defectos where empresa_id is null and codigo = 'LATEX');
  v_def_tri uuid := (select id from catalogo_defectos where empresa_id is null and codigo = 'TRIPS');
  v_def_cos uuid := (select id from catalogo_defectos where empresa_id is null and codigo = 'DANO_COS');
begin
  insert into empresas (id, nombre, ruc) values (v_emp, 'Hacienda Demo S.A.', '0990000000001');

  insert into haciendas (empresa_id, nombre, provincia, canton, hectareas)
  values (v_emp, 'Hacienda La Demo', 'Los Ríos', 'Babahoyo', 85) returning id into v_hac;

  with ins as (
    insert into lotes (empresa_id, hacienda_id, codigo, hectareas)
    values (v_emp, v_hac, 'L01', 28), (v_emp, v_hac, 'L02', 30), (v_emp, v_hac, 'L03', 27)
    returning id
  ) select array_agg(id) into v_lotes from ins;

  insert into empacadoras (empresa_id, hacienda_id, nombre)
  values (v_emp, v_hac, 'Empacadora 1') returning id into v_epk;

  insert into dispositivos (empresa_id, empacadora_id, tipo, nombre)
  values (v_emp, v_epk, 'balanza_racimos', 'Balanza riel') returning id into v_bal_r;
  insert into dispositivos (empresa_id, empacadora_id, tipo, nombre)
  values (v_emp, v_epk, 'balanza_cajas', 'Balanza cajas') returning id into v_bal_c;

  -- Ciclo de 12 cintas (ejemplo; cada finca usa su propio orden de colores)
  insert into calendario_cintas (empresa_id, anio, semana, color)
  select v_emp, 2026, s,
         (array['amarilla','verde','azul','blanca','negra','morada','café','roja',
                'naranja','gris','celeste','rosada'])[((s - 1) % 12) + 1]
  from generate_series(1, 52) s;

  insert into tipos_caja (empresa_id, codigo, descripcion, peso_neto_lb, tolerancia_menos_lb, tolerancia_mas_lb, precio_caja_usd)
  values (v_emp, '22XU', 'Caja 22XU estándar', 41.5, 0.0, 0.5, 7.25) returning id into v_caja;

  insert into clientes (empresa_id, nombre) values (v_emp, 'Exportadora Ejemplo') returning id into v_cli;

  insert into ordenes_corte (empresa_id, empacadora_id, cliente_id, fecha_proceso, estado)
  values (v_emp, v_epk, v_cli, date '2026-12-14', 'aprobada') returning id into v_ord;
  insert into ordenes_corte_detalle (empresa_id, orden_id, tipo_caja_id, marca, cajas_solicitadas)
  values (v_emp, v_ord, v_caja, 'Marca A', 400);

  insert into jornadas (empresa_id, empacadora_id, orden_id, fecha, inicio)
  values (v_emp, v_epk, v_ord, date '2026-12-14', timestamptz '2026-12-14 06:30-05')
  returning id into v_jor;

  -- 300 racimos: 6 rechazados por daño de cosecha
  for i in 1..300 loop
    insert into racimos (empresa_id, jornada_id, lote_id, cinta_anio, cinta_semana, cinta_color,
                         peso_lb, numero_manos, calibre_grados, estado, causa_rechazo_id,
                         dispositivo_id, registrado_en)
    values (v_emp, v_jor, v_lotes[(i % 3) + 1], 2026, case when i % 4 = 0 then 38 else 39 end,
            case when i % 4 = 0 then 'roja' else 'naranja' end,
            58 + (i * 37 % 23),                       -- entre 58 y 80 lb
            7 + (i % 3),                              -- 7 a 9 manos
            40 + (i % 6),                             -- calibre 40 a 45
            case when i % 50 = 0 then 'rechazado' else 'procesado' end::estado_racimo,
            case when i % 50 = 0 then v_def_cos end,
            v_bal_r,
            timestamptz '2026-12-14 06:30-05' + (i * interval '90 seconds'))
    returning id into v_rac;

    -- Muestreo: 1 de cada 10 racimos pasa por la cámara
    if i % 10 = 0 then
      insert into inspecciones (empresa_id, jornada_id, racimo_id, tipo, foto_path, ia_modelo, ia_version,
                                ia_confianza, ia_manos, manos_confirmadas, estado, confirmado_en)
      values (v_emp, v_jor, v_rac, 'racimo', 'demo/racimo_' || i || '.jpg', 'vision-general', 'piloto-0.1',
              0.82, 7 + (i % 3), 7 + (i % 3),
              case when i % 30 = 0 then 'corregida' else 'confirmada' end::estado_inspeccion,
              now())
      returning id into v_ins;

      insert into inspeccion_defectos (empresa_id, inspeccion_id, defecto_id, origen, cantidad, confianza, aceptado)
      values (v_emp, v_ins, v_def_cic, 'ia', 1 + (i % 2), 0.88, true);
      if i % 20 = 0 then
        insert into inspeccion_defectos (empresa_id, inspeccion_id, defecto_id, origen, cantidad, confianza, aceptado)
        values (v_emp, v_ins, v_def_lat, 'ia', 1, 0.61, false);   -- la IA se equivocó
      end if;
      if i % 30 = 0 then
        insert into inspeccion_defectos (empresa_id, inspeccion_id, defecto_id, origen, cantidad)
        values (v_emp, v_ins, v_def_tri, 'humano', 2);           -- la IA no lo vio
      end if;
    end if;
  end loop;

  -- 370 cajas: la mayoría en rango, algunas con sobrepeso, pocas bajo peso
  for i in 1..370 loop
    insert into pesajes_caja (empresa_id, jornada_id, tipo_caja_id, peso_lb, empacador, dispositivo_id, registrado_en)
    values (v_emp, v_jor, v_caja,
            case
              when i % 9 = 0  then 42.4      -- sobrepeso fuerte
              when i % 4 = 0  then 41.8      -- amarillo
              when i % 37 = 0 then 41.2      -- bajo peso
              else 41.6
            end,
            'EMP-' || ((i % 4) + 1),
            v_bal_c,
            timestamptz '2026-12-14 06:45-05' + (i * interval '75 seconds'));
  end loop;

  insert into mermas (empresa_id, jornada_id, lote_id, peso_lb, defecto_id) values
    (v_emp, v_jor, v_lotes[1], 310, v_def_cic),
    (v_emp, v_jor, v_lotes[2], 180, v_def_tri),
    (v_emp, v_jor, null,       240, v_def_lat);
end $$;
