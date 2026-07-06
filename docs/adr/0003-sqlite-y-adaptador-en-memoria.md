# 0003 — SQLite y adaptador en memoria tras el mismo puerto

## Estado

Aceptada.

## Contexto

Necesitamos persistencia que se pueda ejecutar sin infraestructura adicional (sin Docker, sin servicio externo), y una forma de demostrar de manera ejecutable, no solo argumentada, que el dominio depende de abstracciones y no de un motor concreto (DIP).

## Alternativas consideradas

- **Postgres + Docker Compose**: más realista para producción, pero añade fricción de arranque (requiere Docker corriendo, esperar al healthcheck del contenedor, etc.).
- **Solo adapter en memoria**: cero fricción, pero es un adapter de juguete que no ejercita SQL real, constraints ni transacciones — no demuestra nada sobre el puerto en un motor de verdad.

## Decisión

Dos adapters implementan cada puerto (`EventRepository`, `AttendanceRepository`, `UserRepository`): `Sqlite*Repository` (better-sqlite3, motor real con DDL y constraints) e `InMemory*Repository` (Map en memoria). Un test de determinismo (`tests/integration/determinism.test.ts`) ejecuta los mismos escenarios contra ambos y compara resultados: si algo depende de un detalle del motor concreto, ese test lo revela. Es DIP verificado en CI, no solo en el diagrama.

Tradeoff aceptado: `better-sqlite3` es síncrono (bloquea el event loop mientras dura la consulta). En producción real, el mismo puerto se implementaría con Postgres y un pool de conexiones asíncrono — el cambio queda aislado al adapter (ver README, sección de rendimiento).

## Consecuencias

- Los tests de integración HTTP corren contra sqlite `:memory:`, sin fichero en disco ni Docker.
- Los tests unitarios de aplicación usan el adapter in-memory: rápidos, deterministas, sin I/O.
- Si el volumen de escritura concurrente creciera en producción, habría que migrar a Postgres; el puerto ya está preparado para ese cambio sin tocar dominio ni aplicación.
