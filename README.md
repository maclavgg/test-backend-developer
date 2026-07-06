# Event Attendance API

API REST para gestionar la asistencia a eventos: listar eventos, ver su detalle, confirmar/cancelar/cambiar la asistencia de un usuario y listar los asistentes confirmados de un evento.

Arquitectura hexagonal con Screaming Architecture por contexto (`events`, `attendance`) y CQRS. El enunciado original de la prueba técnica de Wuolah está en [`docs/enunciado.md`](docs/enunciado.md).

## Inicio rápido

```bash
nvm use          # Node 24 (ver .nvmrc)
npm install
npm test         # 147 tests (unit + integración)
npm run seed     # opcional: siembra db/app.db manualmente (también se siembra sola si está vacía)
npm run dev      # levanta el servidor en http://localhost:3000
```

Otros scripts: `npm run lint`, `npm run typecheck`, `npm run test:watch`.

## Datos sembrados

La base se siembra automáticamente si está vacía (`db/seed.ts`). Mismo dataset en sqlite y en el adapter in-memory de test.

| Evento | Título | Fecha | Ubicación |
|--------|--------|-------|-----------|
| `evt-1` | Tech Conference 2026 | 2026-09-15 | Convention Center, Hall A |
| `evt-2` | Summer Music Festival | 2026-07-20 | Riverside Park |
| `evt-3` | Local Artisans Fair | 2026-10-05 | Town Square |

| Usuario | Nombre |
|---------|--------|
| `u1` | Ada Lovelace |
| `u2` | Alan Turing |
| `u3` | Grace Hopper |

## Endpoints

Identidad simulada vía cabecera `X-User-Id` (ver [ADR 0005](docs/adr/0005-put-idempotente-y-identidad.md)). Requerida solo en `PUT`/`DELETE` de asistencia.

### 1. Listar eventos

Devuelve los eventos ordenados por fecha.

```bash
curl http://localhost:3000/events
```

```json
[
  { "id": "evt-2", "title": "Summer Music Festival", "date": "2026-07-20T18:00:00.000Z", "location": "Riverside Park" },
  { "id": "evt-1", "title": "Tech Conference 2026", "date": "2026-09-15T09:00:00.000Z", "location": "Convention Center, Hall A" },
  { "id": "evt-3", "title": "Local Artisans Fair", "date": "2026-10-05T10:00:00.000Z", "location": "Town Square" }
]
```

### 2. Detalle de un evento

```bash
curl http://localhost:3000/events/evt-1
```

```json
{
  "id": "evt-1",
  "title": "Tech Conference 2026",
  "description": "Annual conference about software architecture and testing.",
  "date": "2026-09-15T09:00:00.000Z",
  "location": "Convention Center, Hall A"
}
```

### 3. Confirmar/cambiar asistencia (idempotente)

`PUT` crea o reemplaza el estado de asistencia de un usuario para un evento. Primera llamada → `201 Created`; llamadas siguientes con el mismo par usuario/evento → `200 OK`, siempre el mismo estado final:

```bash
curl -i -X PUT http://localhost:3000/events/evt-1/attendance \
  -H "X-User-Id: u1" \
  -H "Content-Type: application/json" \
  -d '{"status":"confirmed"}'
```

```
HTTP/1.1 201 Created
{"status":"confirmed"}
```

Repetir la misma llamada:

```
HTTP/1.1 200 OK
{"status":"confirmed"}
```

### 4. Cancelar asistencia (idempotente)

```bash
curl -i -X DELETE http://localhost:3000/events/evt-1/attendance -H "X-User-Id: u1"
```

```
HTTP/1.1 204 No Content
```

Borrar una asistencia inexistente también devuelve `204` (idempotencia, ver [ADR 0005](docs/adr/0005-put-idempotente-y-identidad.md)).

### 5. Listar asistentes confirmados

```bash
curl http://localhost:3000/events/evt-1/attendees
```

```json
[
  { "userId": "u1", "name": "Ada Lovelace" }
]
```

### Ejemplo de error (RFC 9457)

```bash
curl -i -X PUT http://localhost:3000/events/evt-1/attendance \
  -H "X-User-Id: unknown-user" \
  -H "Content-Type: application/json" \
  -d '{"status":"confirmed"}'
```

```
HTTP/1.1 403 Forbidden
Content-Type: application/problem+json

{
  "type": "/problems/unknown-user",
  "title": "Unknown user",
  "status": 403,
  "detail": "User unknown-user is not a known user",
  "instance": "/events/evt-1/attendance"
}
```

Todos los errores siguen [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457). Mapeo completo en el [error handler central](src/shared/infrastructure/http/errorHandler.ts).

## Arquitectura

Hexagonal por contexto: el dominio define puertos, la infraestructura los implementa, y la composition root (`src/composition-root.ts`) es la única frontera donde se conocen las concreciones. Detalle completo en los [ADRs](docs/adr/).

```
┌─────────────────────────────────────────────┐
│  HTTP (Fastify): routes, schemas, error      │
│  handler, pre-handler de identidad            │
├─────────────────────────────────────────────┤
│  Aplicación: 5 casos de uso (CQRS),           │
│  despachados por un Dispatcher artesanal      │
├─────────────────────────────────────────────┤
│  Dominio: Event, Attendance, Value Objects,   │
│  puertos (EventRepository, AttendanceRepo,    │
│  UserRepository) — sin dependencias externas  │
├─────────────────────────────────────────────┤
│  Infraestructura: SqliteXRepository /         │
│  InMemoryXRepository (mismo puerto)           │
└─────────────────────────────────────────────┘
         ▲ cableado manual en composition-root.ts
```

Contextos (`src/contexts/events`, `src/contexts/attendance`): son fronteras **modulares**, no bounded contexts distintos — comparten un único lenguaje ubicuo (`attendance` usa `EventId` sin traducción). La separación es barata hoy y deja preparada una futura extracción como contexto propio si el dominio crece (ver [ADR 0001](docs/adr/0001-arquitectura-hexagonal.md)).

### Mapeo SOLID

| Principio | Cómo se aplica |
|-----------|-----------------|
| **SRP** | Un caso de uso por acción (`SetAttendanceCommandHandler`, `ListAttendeesQueryHandler`, etc.), cada uno con una única razón de cambio. |
| **OCP** | Nuevos adapters (otro motor de persistencia) o nuevos casos de uso se añaden sin modificar el dominio ni los existentes — el puerto es el punto de extensión. |
| **DIP** | El dominio define los puertos (`EventRepository`, `AttendanceRepository`, `UserRepository`); la composition root inyecta las concreciones (sqlite o in-memory) por constructor. |

## Idempotencia

El enunciado pide idempotencia con dos lecturas, ambas cubiertas:

1. **Idempotencia HTTP**: `PUT` repetido sobre el mismo `(userId, eventId)` no crea duplicados — `PRIMARY KEY(user_id, event_id)` + upsert transaccional. `DELETE` repetido siempre responde `204`, exista o no la fila.
2. **Determinismo cross-adapter**: los mismos datos de entrada producen el mismo resultado en sqlite y en el adapter in-memory (`tests/integration/determinism.test.ts`), demostrando que ambos cumplen el mismo puerto.

## Rendimiento y escalabilidad

Cuellos de botella identificados y su tratamiento, sin maquillar limitaciones reales:

| Punto | Estado actual | Camino de escalado |
|-------|---------------|---------------------|
| `better-sqlite3` es síncrono | Bloquea el event loop bajo alta concurrencia | En producción, Postgres con pool de conexiones tras el mismo puerto (`AttendanceRepository`, `EventRepository`) — cero cambios en dominio/aplicación |
| Consulta de asistentes por evento | Índice `idx_attendances_event` sobre `attendances(event_id)` | Ya cubierto para el volumen esperado |
| Sin paginación en `GET /events` ni en `GET /events/:id/attendees` | Fuera de alcance del enunciado | Punto de extensión OCP: se añade sin tocar el dominio |
| Estado de la aplicación | Sin estado en memoria compartido entre requests | Escala horizontalmente detrás de un balanceador sin cambios |
| Lecturas repetidas (`GET /events`) | Sin caché | Cache-aside (Redis) delante del puerto de lectura si el tráfico lo justifica |

## Testing

147 tests (`npm test`), sin mocks de infraestructura fuera de los adapters in-memory:

- **Unit** (dominio + aplicación): invariantes de Value Objects y casos de uso contra adapters **in-memory**.
- **Integración** (`tests/integration/*.http.test.ts`): las 4 historias de usuario end-to-end vía `app.inject()` contra **sqlite real**, más errores uniformes y determinismo cross-adapter.

Convención de nombres: `describe`/`it` en inglés, describiendo cada escenario en estilo Given-When-Then. Cuerpo de cada test en AAA (Arrange-Act-Assert, sin comentarios que lo marquen — se distingue por bloques separados con línea en blanco).

## Documentación adicional

- [ADRs (docs/adr/)](docs/adr/) — 5 decisiones de arquitectura, formato Nygard.
- [Diseño teórico del bonus: recordatorios](docs/bonus-recordatorios.md).
- [Enunciado original de la prueba](docs/enunciado.md).
