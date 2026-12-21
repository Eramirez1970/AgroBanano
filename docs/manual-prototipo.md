# Manual del prototipo AgroBanano

Versión de prueba, diciembre de 2026. Los datos de ejemplo son inventados.

## Cómo abrirlo

Hay dos formas, y ninguna necesita instalar nada.

1. **Dentro de Claude** (la versión completa, con IA en las fotos):
   https://claude.ai/artifact/RkVmRXbX3eRLnifuC8BXJv
2. **En Chrome, sin Claude:** descarga `AgroBanano_prototipo.html` (está en Drive, carpeta AgroBanano / 01 Codigo, y en GitHub, carpeta `prototipo`) y ábrelo con doble clic. Funciona todo menos el análisis de fotos con IA. Los datos se quedan guardados solo en ese navegador.

Para verlo lleno, entra a **Configuración** y toca **Cargar datos de ejemplo**. Se carga una semana de una finca demo con tres lotes.

## Cambiar la apariencia

Toca el botón del sol, arriba a la derecha (en computadora dice **Apariencia**). Cada celular o tablet guarda su propia forma de ver.

- **Tema:** automático (sigue al celular), claro, oscuro o alto contraste para trabajar al sol.
- **Tamaño de letra:** normal, grande o muy grande.
- **Modo de ver:** normal; compacta, para ver más datos en la pantalla del celular; o campo, con botones y casillas grandes para usar con guantes o manos mojadas.

En el celular, los menús de arriba se deslizan de lado con el dedo.

## Qué hace cada rol

### Inspector de patio

1. Entra a **Empacadora → Patio con IA**.
2. Toma la foto del racimo con la etiqueta QR a la vista. En Chrome de Android el lote y la cinta se llenan solos con la etiqueta.
3. Escribe el peso que marca la balanza.
4. Toca **Analizar con IA**. La IA propone manos, calibre, defectos y si el racimo pasa, pasa separando manos o se rechaza.
5. Revisa. Si algo está mal, corrígelo. Cada corrección queda anotada.
6. Toca **Guardar racimo**.

### Encargado de merma

1. **Empacadora → Merma**.
2. Por lote: muestra de racimos, peso bruto, peso de pinzotes y peso dañado. La app calcula el porcentaje.
3. Dedo a dedo: toca **Iniciar 5 minutos**, junta los dedos rechazados y al terminar registra cantidad, peso y defecto.

### Pesador de cajas

1. **Empacadora → Cajas**.
2. Elige el empacador y la línea. Escribe el peso.
3. El semáforo dice si la caja está en rango, baja de peso o con sobrepeso.
4. Si quieres, toma la foto de la caja abierta y la IA revisa el acomodo.
5. Toca **Registrar caja**. El turno se guarda solo.

### Calidad de despacho

1. **Empacadora → Calidad de cajas**.
2. Llena marca, cliente, contenedor, destino y medidas.
3. Las dos fotos (caja cerrada y abierta) son obligatorias.

### Mayordomo o jefe de campo

- **Etiquetas QR:** elige lote, fecha de corte, cinta y cantidad. La app numera las etiquetas y abre la impresión. Se pegan en cada racimo antes de que salga del lote.
- **Enfunde y cintas:** racimos enfundados por lote y semana. El color de cinta sale solo.
- **Inventario y proyección:** racimos en pie por cinta, cuáles están listos para corte y cuántas cajas se esperan en las próximas tres semanas.
- **Cosecha, Racimos caídos, Emisión foliar:** registros por lote.
- **Auditoría con foto:** toma la foto de la planta, elige el tipo de hallazgo y toca donde lo ves. La IA también sugiere.
- **Sanidad y Sigatoka:** foto de la hoja; la IA estima el grado.
- **Labores y costos:** qué hizo cada trabajador, en qué lote y cuánto cuesta.

### Dueño

- **Indicadores → Panel del día:** racimos, cajas, ratio, merma prevista en dólares, fruta regalada y acierto de la IA, por lote. Se actualiza solo.
- **Turnos y ranking:** cómo rinde cada turno, qué embalador tiene más cajas en rango y qué línea es más rápida.
- **Semana y dólar por caja:** el costo de cada caja semana a semana (labores, merma y fruta regalada).
- **Pregúntale a tu finca:** escribe una pregunta normal y la IA responde con los datos registrados.

### Exportadora

- **Orden de corte:** cajas pedidas por día; el avance se mide con las cajas registradas.
- **Productores → Liquidación:** cajas recibidas, precio, descuentos, retención y total a pagar. **Copiar resumen** deja el texto listo para WhatsApp o correo.

## Cerrar el día

En **Panel del día**, al final, escribe el responsable y toca **Sellar jornada**. Desde ese momento nadie puede cambiar los registros de hoy.

## Configuración

Finca, empacadora, lotes, empacadores, peso neto de caja, tolerancia, precio, porcentaje de raquis, turnos y líneas de empaque. Todo se puede cambiar.

## Lo que todavía no tiene

Usuarios y roles con clave, conexión directa con balanzas, asistente de cajas con cámara, clima, mapas satelitales, nómina, plan de embarque y WhatsApp. Están en el mapa de módulos.
