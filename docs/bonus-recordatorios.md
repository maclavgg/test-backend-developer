# Bonus: recordatorios de asistencia (diseño teórico)

No implementado, según el enunciado ("please provide your theoretical approach... implementation is not required"). Este documento describe cómo lo integraría sin tocar el código existente.

## Requisito

Enviar una notificación a los usuarios con asistencia `confirmed` una semana antes de la fecha del evento.

## Diseño propuesto

```
[Scheduler/cron]  →  encola jobs en [cola con reintentos]  →  [worker]  →  puerto NotificationSender
   (cada hora)          (BullMQ/Redis o SQS)                              (adapters: email, push)
```

1. **Scheduler**: un job periódico (cada hora es suficiente margen) consulta eventos con `event_date` = hoy + 7 días y, para cada uno, las asistencias `confirmed` (reutiliza `AttendanceRepository.findConfirmedByEvent`, puerto ya existente).
2. **Encolado**: por cada `(evento, usuario)` a notificar, se encola un job en una cola con reintentos y backoff exponencial (BullMQ/Redis si el resto del stack usa Redis, o SQS si se despliega en AWS). La cola desacopla "detectar quién debe ser notificado" de "enviar la notificación": un fallo de envío no bloquea al scheduler ni repite el trabajo de consulta.
3. **Worker**: consume la cola y envía a través de un puerto nuevo `NotificationSender`, con adapters concretos (`EmailNotificationSender`, `PushNotificationSender`). Mismo patrón que `EventRepository`/`AttendanceRepository`: el dominio no conoce el proveedor de envío.

## Nuevo caso de uso, cero cambios en lo existente (OCP, principio Open/Closed)

`SendAttendanceReminderCommand` + su handler, registrado en el dispatcher junto a los 5 actuales. Depende de `AttendanceRepository`, `EventRepository` y del nuevo puerto `NotificationSender`. No requiere modificar ningún caso de uso, entidad ni adapter existente — es la extensión que OCP promete, aplicada de verdad.

## Transaccionalidad: outbox pattern

Si el envío debe ser consistente con un cambio de estado (por ejemplo, marcar "recordatorio enviado" en la misma transacción que se decide a quién notificar), la escritura en base de datos y el encolado del mensaje no pueden ser dos operaciones separadas sin riesgo de inconsistencia (se escribe pero no se encola, o viceversa). Solución: **outbox pattern** — dentro de la misma transacción que registra la decisión de enviar, se inserta una fila en una tabla `reminders_outbox`; un proceso aparte lee esa tabla y publica a la cola — bien consultándola periódicamente (polling), bien suscribiéndose al log de transacciones de la base (CDC, Change Data Capture, p. ej. con Debezium). Garantiza at-least-once sin acoplar la escritura de dominio a la disponibilidad de la cola.

## Idempotencia del envío

Los reintentos de la cola no deben duplicar notificaciones. Clave única `(userId, eventId, tipoRecordatorio)` en una tabla `reminders_sent` (o la deduplicación integrada que ofrecen algunos brokers, como las colas FIFO de SQS): antes de enviar, el worker comprueba si ya existe esa clave; si existe, descarta el job sin reenviar. Esto convierte un envío potencialmente repetido (reintento tras timeout, redelivery de la cola) en una operación idempotente end-to-end, coherente con el resto de la API.

## Zona horaria y ventana de envío

`event_date` se guarda en UTC (ver ADR 0003). El cálculo de "una semana antes" debe hacerse en UTC para evitar que un evento cambie de día por la zona horaria del servidor. Si en el futuro se quisiera enviar el recordatorio "a las 9:00 hora local del usuario", haría falta guardar la zona horaria preferida del usuario — fuera de alcance aquí, se documenta como extensión futura.

## Observabilidad

| Métrica | Qué mide |
|---------|----------|
| Jobs encolados por hora | Volumen de recordatorios generados |
| Jobs entregados vs fallidos | Salud del proveedor de envío (email/push) |
| Profundidad de la Dead Letter Queue (DLQ) | Jobs que agotaron reintentos — requieren intervención manual |
| Latencia encolado → entrega | Detecta cuellos de botella en el worker o el proveedor |

Jobs que agotan reintentos van a una DLQ para inspección manual, en vez de perderse silenciosamente.

## Escala

- **Particionar por evento**: si un evento tiene decenas de miles de confirmados, el job de ese evento se puede fragmentar en sub-lotes encolados independientemente, paralelizables entre varios workers.
- **Rate limiting del proveedor**: los proveedores de email/push (Amazon SES, Firebase Cloud Messaging, etc.) imponen límites de tasa; la cola debe respetar ese límite (rate limiting en el worker o en la configuración de la cola), no reintentar agresivamente contra un 429.

## Alternativas consideradas

| Alternativa | Por qué se descarta |
|-------------|----------------------|
| Cron simple en el mismo proceso, sin cola | Sin reintentos ni backoff: un fallo de red pierde la notificación; no escala a varios workers. |
| Triggers de base de datos que disparan el envío | Acopla la base de datos a un efecto externo (llamada de red); dificulta testear y versionar la lógica de negocio fuera del motor de datos. |
| Servicio externo de scheduling (ej. un SaaS de cron) | Añade una dependencia operativa externa para un requisito que se resuelve con las piezas ya presentes en el stack (cola + worker). |
