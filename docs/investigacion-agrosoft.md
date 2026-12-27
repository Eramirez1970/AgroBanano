# Agrosoft: lo que muestran sus videos de YouTube

Fuente: canal oficial de Agrosoft Latam en YouTube (@agrosoftlatam, unos 65 videos), revisado el 20 de diciembre de 2026. Se leyeron las transcripciones de 14 videos y se tomaron capturas de los que muestran el sistema. Todo es material público. No se copió código ni diseño.

## Lo más importante

1. Su núcleo es el pesaje: balanza de racimos XR5000 y de cajas XR25. Todo lo demás vive de esos datos.
2. En 2026 sumaron una app de campo con 14 servicios (XASS GO), mapas satelitales con alertas, clima con grados día, un asistente de pesaje que guía la corrección de cada caja y una IA que responde preguntas sobre la finca.
3. No reconocen defectos con cámara. La inspección la marca una persona tocando un catálogo.
4. Su modelo supone que cada convoy viene de un solo lote: el inspector le asigna sector, lote y cuadrilla al convoy. Con convoys mezclados esa trazabilidad no se sostiene.
5. Cobran por hectárea y por equipos. Para el pequeño productor hay un plan de unos 30 dólares al mes, sin balanzas y con datos del día anterior.

## Pesaje

**Balanza de racimos XR5000.** Pesa cada racimo en el riel; guarda peso, manos y calibración por lote. El dato sube solo a la nube y no se puede editar. Sin internet o sin luz guarda localmente y sube al volver.

**Balanza de cajas XR25.** Sensores de movimiento contra manipulación. Si la caja está fuera de rango, el botón de grabar desaparece. Precio mencionado: unos 3.500 dólares. Un cliente con 32 empacadoras perdía 12.000 dólares por semana en sobrepeso de 0,2 a 0,5 lb por caja.

**Asistente de Pesaje (octubre 2026).** Carga el resumen del día, confirma la tara y reparte la orden de corte. Arma una reserva de 5 filas de clústeres ordenados por peso. Si la caja llega pesada, dice qué clúster quitar y de qué fila tomar uno más liviano; si llega liviana, al revés. Si está en rango, la registra sola.

**Pesadata.** App y nube para administrar balanzas de varios sectores.

**Soporte remoto.** La oficina de Guayaquil corrige descalibraciones a distancia.

## App de campo XASS GO (14 servicios)

Patrón común: elegir cultivo, confirmar ubicación, registrar con fotos y GPS, cerrar jornada con técnico, observaciones y firma, y "sellar y enviar". El acta ya no se modifica. Funciona sin señal.

| Módulo | Qué registra |
|---|---|
| Inspector de racimos | Recibe el convoy con sector, lote y cuadrilla. Por racimo: manos, mano afectada, defecto de un catálogo y cinta. Cierra convoy y jornada. |
| Merma de racimos | Por lote (muestra, peso bruto, pinzotes, defectos) y dedo a dedo con cronómetro de 5 minutos. Pide al menos dos registros de cada método. |
| Calidad de cajas | Despacho (marca, cliente, contenedor, destino). Por caja: peso, foto cerrada y abierta obligatorias, embalador, clústeres, largo y calibración. |
| Emisión foliar | Hojas por planta entre inspecciones. |
| BioAudit | Foto por planta; el técnico toca donde ve el problema. |
| Planificación de dron | Lote, hectáreas, mezcla e insumos; genera un QR con la receta. |

Cifra pública: más de 1.100 actas de 65 haciendas.

## Análisis e IA

- **XASS Intelligence:** preguntas en lenguaje normal, semáforo por hacienda y lote, mapas satelitales (NDVI, NDRE, radar) interpretados, y de la alerta a un acta georreferenciada.
- **XASS Climate:** pronóstico, estaciones propias y grados día para programar la cosecha.
- **BI semanal en Power BI:** el indicador principal es el dólar por caja por semana.
- Los clientes ven el peso promedio por lote de las últimas semanas y, desde el celular, cuántas cajas van y qué lote se corta.

## Exportación (webinar 2023)

Cotizador, producto de exportación, formas de embarque (caja, palet, contenedor con materiales), plan de embarque con órdenes de corte, entrega de materiales, recepción de cajas, precios, liquidación al productor (bonificaciones, descuentos, anticipos, retención, archivo SPI para el banco), roleo de contenedor y contabilidad.

## Trazabilidad

- **Agritrace:** código por unidad desde la orden de corte hasta el destino.
- **TraceLock:** para el importador; metadatos GS1, GPS, geocercas de fincas certificadas y edad real de la fruta.

## Modelo comercial

Suscripción en la nube o licencia. Mencionan 1,50 dólares por hectárea. Pequeño productor: unos 30 dólares al mes, sin balanzas. Presencia en 7 países y más de 35.000 hectáreas, según sus videos.

## Lo que cuentan sus clientes

- El primer día con balanza de cajas una empacadora bajó de 3.300 a 1.800 cajas; se recupera con la costumbre.
- Hay administradores que rechazan el sistema porque ya no pueden maquillar la merma.
- La implementación completa en un grupo grande tomó unos 3 años.
- Lo que más valoran: el dato que no se puede cambiar y decidir en el día.

## Qué significa para AgroBanano

**Ya no es diferencia:** semáforo y bloqueo de sobrepeso, asistente de corrección, satélite, IA conversacional, grados día, actas con foto y GPS, merma dedo a dedo, calidad con foto.

**Sigue siendo diferencia:**
1. Visión artificial real: la IA propone el defecto y el inspector confirma.
2. Trazabilidad con convoy mezclado: QR por racimo, balanza de raquis y reparto estimado de cajas por lote.
3. Precio y entrada para el pequeño y mediano productor, con balanza desde el inicio.
4. WhatsApp como canal principal.
5. Balanzas de cualquier marca.

**Riesgos a prever:** caída de productividad los primeros días (modo de aprendizaje), resistencia del administrador (vender al dueño) y fallas de internet y luz (funcionar sin conexión).

## Videos revisados

Asistente de Pesaje; Conoce XASS GO; Xass Intelligence 2026; Inspector de Racimos X-Ray; Merma de Racimos; Calidad de Cajas; Monitor de Emisión Foliar; BioAudit; Planificación Dron; Producción y Pesaje Inteligente; AGRIXASS 360; TraceLock; AGRITRACE 2026; ¿Cómo funciona Pesadata?; Webinar de exportación en nube; entrevista Mi Rancho.

## Otros insumos del usuario

- Contactos bananeros: piden control de racimos por finca, lote y hectárea (rechazo, pérdida y producción real); el convoy llega mezclado y en la piscina se pierde el lote; idea de desviar cajas de rechazo a otro riel.
- Competidores revisados: controlbananero.com y una publicación de Facebook.
- Reel de NPC Scales and Systems (@balanzasnpc, Ecuador): balanzas, tablet de lotes, impresora de etiquetas y panel en vivo con turno 1 frente a turno 2, ranking y máquina más rápida. Posible proveedor de hardware.
- Socio del proyecto, con experiencia en producción bananera (audio del 20 de diciembre de 2026): la pantalla "Así va el día" debe ir primero; muchos productores tienen varias fincas y hay que elegir finca y ver cómo va cada lote; el ciclo del banano es de unos 9 meses (unas 40 semanas) desde la siembra, con labores de abono y fumigación; luego nacen hijos, se eliminan los menos productivos y el mejor da la siguiente cosecha a unos 4 o 4,5 meses.
- AGRI de TCIT AI Solutions (Chile, agri.cl), visto en un anuncio de Instagram (27 de diciembre de 2026): suite de siete productos. AGRI (costos, faenas, cosechas, riego, bodega, maquinarias, tesorería, remuneraciones, cuaderno de campo), PAKIT (packing de la recepción al despacho con trazabilidad QR y costeo), FREIT (exportación con aprobación por pasos), GRABIT (formularios en terreno sin internet), LIKIT (sueldos), FACTIT (facturación electrónica) y PULZ (sensores, riego, GPS y cadena de frío). Mensaje: campo, planta y puerto en un solo flujo. Dicen tener más de 170 campos, sobre todo fruta en Chile; no publican precios. Ya permiten consultar sus datos con IA en lenguaje normal y tienen un asistente por WhatsApp en desarrollo. El video usa ilustración 3D isométrica.
- Control Bananero de FreshGaleon (controlbananero.com), visto en Instagram: app web gratuita para banano. Racimos por caja, enfundes por semana, precio spot y agroquímicos (fertilizaciones y fumigaciones). Panel con selector de semana, cifras de cosechados, enfundados y cajas, gráfico de enfundados y precio spot con variación semanal.
- Allweights (Ecuador): dispositivo que envía por Bluetooth el peso de racimos, bandejas y cajas al teléfono o tableta y lo guarda en la nube. Confirma que la lectura de balanzas por Bluetooth desde la web es viable; posible aliado de hardware.
