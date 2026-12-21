# Arquitectura del MVP: empacadora con IA

Nombre del producto: provisional, por definir.
Primer cliente: productor pequeño y mediano de banano (20 a 300 ha) en Ecuador.
Primer módulo: la empacadora, desde que llega el racimo hasta que sale la caja.

## 1. Qué problema resolvemos primero

En una empacadora típica se pierde plata en tres sitios que casi nadie mide bien:

1. Merma: fruta que llega y no termina en caja (daños de cosecha, cicatrices, látex, dedos cortos).
2. Sobrepeso: cada caja que sale con media libra de más es fruta regalada. En 1.000 cajas diarias eso suma.
3. Calidad tarde: el rechazo se descubre en el puerto, cuando ya no se puede corregir en finca.

Agrosoft ya pesa racimos y cajas. Lo que no tiene es visión artificial: el muestreo de calidad sigue siendo manual. Ahí entramos.

## 2. Cómo funciona un día en la empacadora

```
 Orden de corte ──> Racimo llega por cable vía ──> Balanza de riel (peso del racimo)
                                                        │
                                                        ▼
                                   Estación de muestreo (tablet + cámara)
                                   - foto del racimo y de las manos
                                   - la IA propone: número de manos, cinta, defectos
                                   - el inspector confirma o corrige con un toque
                                                        │
                                                        ▼
                     Desmane, lavado, selección ──> Rechazo pesado (merma)
                                                        │
                                                        ▼
                         Balanza de cajas: semáforo verde / amarillo / rojo
                         y libras regaladas convertidas a dólares
                                                        │
                                                        ▼
                  Panel en vivo + resumen por WhatsApp al dueño de la finca
```

## 3. Piezas técnicas

| Pieza | Qué hace | Tecnología |
|---|---|---|
| Base de datos y login | Guarda todo, separa los datos de cada empresa | Supabase (Postgres, Auth, RLS) |
| Fotos | Guarda las fotos de cada muestreo | Supabase Storage |
| Panel en vivo | Ratio, merma, sobrepeso y defectos al minuto | Supabase Realtime + panel web (Next.js) |
| App de empacadora | Muestreo, pesaje, merma. Funciona sin señal | App Android (Expo/React Native) con base local SQLite |
| Puente de balanzas | Lee la balanza por cable serial o USB y envía cada peso | Programa pequeño en mini PC o Raspberry Pi, con cola sin internet |
| Visión artificial | Cuenta manos, reconoce la cinta, marca defectos | Fase 1: modelo multimodal en la nube. Fase 2: modelo propio en la tablet |
| Asistente | Responde "¿cómo vamos hoy?" y manda el cierre del día | WhatsApp + consultas de solo lectura a la base |

## 4. La IA, con los pies en la tierra

No existe hoy un modelo listo que reconozca defectos de banano ecuatoriano con precisión de empacadora. Lo vamos a construir así:

- Fase 1 (piloto): la foto se manda a un modelo multimodal general. Este propone defectos y número de manos. El inspector confirma o corrige. Cada corrección queda guardada como dato etiquetado.
- Fase 2: con unas 3.000 a 5.000 fotos confirmadas del piloto entrenamos un modelo propio, liviano, que corre en la tablet sin internet y responde en menos de un segundo.
- Fase 3: cámara fija sobre la banda, sin que nadie tome la foto.

Por eso la base de datos guarda, en cada inspección, lo que dijo la IA, lo que confirmó la persona, la versión del modelo y la confianza. Esa tabla es el activo más valioso del producto.

## 5. Seguridad y multiempresa

- Cada tabla lleva `empresa_id`.
- Las políticas RLS de Supabase solo dejan ver filas de las empresas donde el usuario es miembro.
- Roles: `dueno`, `administrador`, `inspector`, `operador_balanza`, `exportadora_lectura`.
- Las balanzas y cámaras se registran como dispositivos con su propio token, no con la clave de una persona.

## 6. Frente a Agrosoft (versión actual, XASS ERP Cloud)

| Tema | Agrosoft | Nosotros |
|---|---|---|
| Pesaje de racimos y cajas | Sí, con hardware propio | Sí, leyendo balanzas que la finca ya tiene |
| Muestreo de calidad | Manual en XassGo | Foto + IA, confirmado por el inspector |
| Sobrepeso | Semáforo por caja | Semáforo + dólares regalados por día y por empacador |
| Proyección de cosecha | Histórico del lote | Más adelante: modelo con clima, cintas y Sigatoka |
| Asistente IA | Finanzas, compras, bodega | Producción y calidad, por WhatsApp |
| Precio | Orientado a medianas y grandes | Suscripción mensual al alcance del productor pequeño |
