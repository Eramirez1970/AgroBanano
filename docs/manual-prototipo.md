# Manual del prototipo AgroBanano

Versión de prueba, diciembre de 2026. Los datos de ejemplo son inventados.

## Cómo abrirlo

Abre este enlace en el celular, la tablet o la computadora:

**https://eramirez1970.github.io/AgroBanano/**

No hay que instalar nada. Lo que registres se guarda solo en ese equipo.

La app abre en **Así va el día**, el resumen de la jornada.

Para verlo con datos, entra a **Configuración** y toca **Cargar datos de ejemplo**. Se cargan dos fincas demo (Hacienda La Demo con tres lotes y Finca El Porvenir con dos) con una semana de trabajo.

## Instalarlo como app en el celular

- **iPhone:** ábrelo en Safari, toca el botón Compartir (el cuadrado con la flecha hacia arriba), elige **Agregar a pantalla de inicio** y toca **Agregar**.
- **Android:** ábrelo en Chrome, toca los tres puntos y elige **Agregar a pantalla principal** o **Instalar app**.

Queda el ícono de AgroBanano en la pantalla y se abre como cualquier app.

## Moverse por la app

- **En la computadora:** las seis áreas (Indicadores, Empacadora, Campo, Personal, Productores y Configuración) están en el menú lateral izquierdo, con su ícono. Las secciones del área elegida aparecen arriba, como botones.
- **En el celular:** las áreas están en la barra de abajo: Resumen (Indicadores), Empaque (Empacadora), Campo, Personal y **Más**, que abre Productores y Ajustes (Configuración). Arriba aparecen las secciones del área; se deslizan de lado con el dedo.

## Elegir la finca

Arriba, junto al botón **Apariencia**, está la lista **Finca** con las fincas del productor. Para crear una, elige **＋ Agregar finca** en esa lista (o entra a Configuración, que en el celular está en Más → Ajustes): escribe el nombre de la finca y sus lotes separados por coma, y toca **Guardar fincas**. Si no escribes lotes, se crea con L01. Al elegir una, todas las pantallas muestran solo sus lotes y sus datos. **Todas las fincas** junta la información para comparar, pero para registrar hay que elegir una finca.

En esta versión de prueba el análisis de fotos con IA todavía no está activo: los defectos, las manos y el calibre se registran a mano. Todo lo demás funciona.

## Cambiar la apariencia

Toca **Apariencia**, arriba. Se abre una ventana y el cambio se ve al instante; queda guardado en ese equipo.

- **Tema:** agentIA (el que viene de inicio), Banca, Esmeralda, Vino, Ultramar, AgroBanano o **Color propio** (eliges el color de la empresa). Cada tema combina dos colores en degradado.
- **Modo:** automático (sigue al celular), claro, oscuro o alto contraste para trabajar al sol.
- **Títulos:** moderna, clásica o sobria.
- **Tamaño de letra:** normal, grande o muy grande.
- **Relleno:** degradado o liso, si prefieres colores planos.
- **Modo de ver:** normal; compacta, para ver más datos en el celular; o campo, con botones grandes para usar con guantes.

## Qué hace cada rol

### Inspector de patio

1. Entra a **Empacadora → Patio con IA**.
2. Toma la foto del racimo con la etiqueta QR a la vista. En Chrome de Android el lote y la cinta se llenan solos con la etiqueta.
3. Escribe el peso que marca la balanza.
4. Registra manos, calibre y defectos, y decide si el racimo pasa, pasa separando manos o se rechaza. En la versión completa la IA lo propone a partir de la foto y tú solo confirmas o corriges.
5. Toca **Guardar racimo**.

### Encargado de merma

1. **Empacadora → Merma**.
2. Por lote: muestra de racimos, peso bruto, peso de pinzotes y peso dañado. La app calcula el porcentaje.
3. Dedo a dedo: toca **Iniciar 5 minutos**, junta los dedos rechazados y al terminar registra cantidad, peso y defecto.

### Pesador de cajas

1. **Empacadora → Cajas**.
2. Elige el empacador y la línea. Escribe el peso.
3. El semáforo dice si la caja está en rango, baja de peso o con sobrepeso.
4. Toca **Registrar caja**. El turno se guarda solo.

### Calidad de despacho

1. **Empacadora → Calidad de cajas**.
2. Llena marca, cliente, contenedor, destino y medidas.
3. Las dos fotos (caja cerrada y abierta) son obligatorias.

### Mayordomo o jefe de campo

- **Ciclo del lote:** registra la fecha de siembra o renovación de cada lote. La ficha muestra en qué etapa está (crecimiento o en producción), cuándo viene la próxima cosecha, las últimas labores de abono, fumigación y deshije, y avisa qué lotes entran a cosecha en las próximas cuatro semanas. La primera cosecha se calcula a unas 40 semanas de la siembra y las de los hijos cada unas 19 semanas; los dos tiempos se cambian en Configuración.
- **Etiquetas QR:** elige lote, fecha de corte, cinta y cantidad. La app numera las etiquetas y abre la impresión. Se pegan en cada racimo antes de que salga del lote.
- **Enfunde y cintas:** racimos enfundados por lote y semana. El color de cinta sale solo.
- **Inventario y proyección:** racimos en pie por cinta, cuáles están listos para corte y cuántas cajas se esperan en las próximas tres semanas.
- **Cosecha, Racimos caídos, Emisión foliar:** registros por lote.
- **Auditoría con foto:** toma la foto de la planta, elige el tipo de hallazgo y toca donde lo ves.
- **Sanidad y Sigatoka:** foto de la hoja y grado de Sigatoka por planta. En la versión completa la IA estima el grado.
- **Aplicaciones (agroquímicos):** registra cada fumigación, fertilización o herbicida por lote, con producto, dosis, hectáreas, responsable y **días sin cosechar ni entrar**. Arriba aparecen los lotes en carencia, y en Cosecha la app avisa si eliges un lote que todavía no se puede cosechar.
- **Labores y costos:** qué hizo cada trabajador, en qué lote y cuánto cuesta.

### Dueño

- **Hoy, en un solo flujo** (en Así va el día): tres recuadros con lo que pasó hoy en campo (enfundados, cosechados, caídos, lotes en carencia), en la empacadora (racimos en patio, merma prevista, cajas, en rango) y en el despacho (cajas pedidas, avance, revisiones de calidad, fruta regalada).
- **La semana** (más abajo en Así va el día): elige la semana y ve racimos cosechados, racimos enfundados, cajas producidas y el precio de la caja, con un gráfico de enfundados de las últimas 8 semanas.
- **Precio de la caja:** escríbelo cada semana en ese mismo recuadro y toca **Guardar precio**. La app muestra cuánto subió o bajó frente a la semana anterior.
- **Indicadores → Panel del día:** racimos, cajas, ratio, merma prevista en dólares, fruta regalada y acierto de la IA (en la versión completa), por lote. Se actualiza solo.
- **Turnos y ranking:** cómo rinde cada turno, qué embalador tiene más cajas en rango y qué línea es más rápida.
- **Semana y dólar por caja:** el costo de cada caja semana a semana (labores, merma y fruta regalada).
- **Pregúntale a tu finca:** en la versión completa, escribes una pregunta normal y la IA responde con los datos registrados.

### Exportadora

- **Orden de corte:** cajas pedidas por día; el avance se mide con las cajas registradas.
- **Productores → Liquidación:** cajas recibidas, precio, descuentos, retención y total a pagar. **Copiar resumen** deja el texto listo para WhatsApp o correo.

## Cerrar el día

En **Panel del día**, al final, escribe el responsable y toca **Sellar jornada**. Desde ese momento nadie puede cambiar los registros de hoy.

## Configuración

Productor, fincas con sus lotes (cada finca en su propio recuadro, con **+ Agregar finca** y **Quitar**), empacadora, empacadores, semanas del ciclo del lote, peso neto de caja, tolerancia, precio, porcentaje de raquis, turnos y líneas de empaque. Todo se puede cambiar.

## Lo que todavía no tiene

Usuarios y roles con clave, conexión directa con balanzas, asistente de cajas con cámara, clima, mapas satelitales, nómina, plan de embarque y WhatsApp. Están en el mapa de módulos.
