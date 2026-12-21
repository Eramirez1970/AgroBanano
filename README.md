# AgroBanano (Banano IA)

Software web para fincas y empacadoras de banano en Ecuador, de agentIA RAMIREZ. Controla racimos, merma y peso por lote antes de la piscina, con IA en las fotos y balanzas conectadas. Todo funciona en el navegador; no hay que instalar nada en ninguna computadora.

## Abrir el prototipo

- Dentro de Claude, con IA: https://claude.ai/artifact/RkVmRXbX3eRLnifuC8BXJv
- En Chrome, sin instalar nada: descargar `prototipo/AgroBanano_prototipo.html` y abrirlo. En Configuración, "Cargar datos de ejemplo".

## Carpetas

- `app/`: app piloto web (`index.html`, `app.js`, `qr.js`). Hoy corre como artifact de Claude con su base de datos temporal.
- `supabase/migrations/`: esquema de la base de datos real (Postgres multiempresa con seguridad por fila).
- `supabase/seed/`: datos de ejemplo de una finca demo.
- `pruebas/`: prueba del esquema en Postgres y prueba de la app en un navegador simulado.
- `prototipo/`: la app en un solo archivo HTML.
- `index.html`, `manifest.json` e íconos en la raíz: lo que publica GitHub Pages en https://eramirez1970.github.io/AgroBanano/
- `docs/`: arquitectura, decisiones, investigación de Agrosoft, mapa de módulos y manual del prototipo.

## Módulos de la app piloto

- **Empacadora:** etiquetas QR por lote, patio con IA, merma (lote y dedo a dedo), pesaje de cajas con semáforo, calidad de cajas con fotos, orden de corte.
- **Campo:** enfunde y cintas, inventario y proyección, cosecha, racimos caídos, emisión foliar, auditoría con foto, sanidad y Sigatoka.
- **Personal:** labores y costos.
- **Productores:** liquidación.
- **Indicadores:** panel del día en vivo, turnos y ranking, semana y dólar por caja, pregunta a la IA.
- **Cierre:** acta sellada por jornada.

## Siguiente paso

Pasar la app de la base temporal a Supabase, con usuarios y roles (dueño, mayordomo, inspector, exportadora).

## Probar

```bash
# esquema en Postgres local
psql -f supabase/migrations/0001_esquema_base.sql -f supabase/seed/seed_demo.sql -f pruebas/prueba_local.sql

# app en navegador simulado (requiere jsdom)
node pruebas/prueba_app_jsdom.js
```

Los datos de ejemplo son inventados.
