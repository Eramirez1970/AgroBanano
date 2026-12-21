# Decisiones del producto Banano IA

Registro corto de lo ya decidido.

## Cliente y alcance
- Primer cliente: productor pequeño y mediano de banano en Ecuador (20 a 300 ha).
- Primer módulo: la empacadora, de la mata a la caja. Después: campo, nómina, exportación.
- Tecnología: Supabase (base de datos y login) y una sola aplicación web para panel y tablet.

## La fortaleza central (diciembre 2026)
Medir y decidir con cámaras, balanzas e IA antes de que la fruta llegue a la piscina. En la piscina se mezclan los lotes y se pierde el rastro, así que todo lo que define merma y calidad por lote se mide antes.

1. Cada racimo sale de la mata con una etiqueta QR de su lote. Los convoys llegan mezclados, así que la identidad va en el racimo y no en el convoy.
2. En el patio: balanza de riel y cámara. La IA cuenta las manos, estima el calibre y propone los defectos; el inspector confirma o corrige con un toque.
3. Decisión antes de la piscina: pasa, pasa separando manos, o se rechaza completo. La merma prevista queda cargada al lote.
4. Balanza de raquis a la salida: fruta neta exacta por lote.
5. Estación de cajas con balanza y cámara: el asistente le dice al empacador qué clúster quitar o agregar.
6. La jornada se cierra con un acta sellada que ya no se puede editar.

Diferencia frente a Agrosoft: ellos inspeccionan a mano (catálogo en la app) y asignan el lote al convoy entero.

## Regla de plataforma: todo web
Todo funciona en el navegador, con un enlace. Nada se instala en ninguna computadora, tablet ni celular.
- Balanzas: con Wi-Fi o red que envíen el peso a la nube, o con Bluetooth leído por Chrome.
- Cámaras: la del celular o tablet desde el navegador, o cámaras IP que suben la imagen a la nube.
- Se descartan: app Android nativa, programa puente en mini PC y servidor local.

## Regla de fuentes
Todo parte de la investigación de YouTube de Agrosoft y de la información que entregue el usuario. Si algo no está cubierto, se pregunta.

## Prototipo primero
No se toca Supabase hasta aprobar el prototipo.

## Regla de alcance
Primero igualar todo lo que hace Agrosoft, módulo por módulo, y mejorar cada módulo con IA. Se copian funciones, no código, pantallas, textos ni nombres.

## Repositorios (20 de diciembre de 2026)
- Código: GitHub privado Eramirez1970/AgroBanano, con respaldo en Drive, carpeta AgroBanano / 01 Codigo.
- Documentos, manuales, videos y propuestas: Drive, carpeta AgroBanano / 02 Documentos.
- Base de datos: Supabase, después de aprobar el prototipo.

## Prototipos
- App piloto funcional: https://claude.ai/artifact/RkVmRXbX3eRLnifuC8BXJv
- Archivo único para Chrome: `prototipo/AgroBanano_prototipo.html`.
- Diseño de 9 pantallas: https://claude.ai/artifact/PRuLRvPRL5HbjfoWjbqHLe
