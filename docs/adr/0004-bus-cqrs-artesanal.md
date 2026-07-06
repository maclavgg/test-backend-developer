# 0004 — Bus CQRS artesanal sin librería

## Estado

Aceptada.

## Contexto

Los 5 casos de uso (2 queries, 3 commands) se organizan como CQRS: cada uno con su propia clase de intención (`ListEventsQuery`, `SetAttendanceCommand`...) y su propio handler (SRP). Hace falta un mecanismo que despache cada mensaje a su handler.

## Alternativas consideradas

- **Librería de bus con middlewares** (tipo mediator con pipeline de behaviors): aporta transaccionalidad declarativa, logging transversal o soporte para comandos asíncronos. Aquí sería complejidad especulativa: no hay cross-cutting real que lo justifique con 5 casos de uso y una sola frontera HTTP.
- **Sin bus, invocación directa del handler desde el controller**: funciona, pero deja el patrón CQRS implícito — no queda visible en el código que existe una separación command/query ni un punto único de despacho.

## Decisión

Un `Dispatcher` artesanal de ~30 líneas (`src/shared/infrastructure/bus/InMemoryDispatcher.ts`), con un único `Map` interno keyed por la **clase** (constructor) del command/query, no por string. Un solo dispatcher sirve tanto para commands como para queries: la separación semántica CQRS vive en los tipos de handler (`CommandHandler`/`QueryHandler`), no en dos buses distintos.

Elegir la clase como clave (no un string) es refactor-safe (renombrar la clase lo propaga el compilador; un string mágico no) y da identidad libre de colisiones más un contrato de handler tipado en cada `register`. Esto no es type-safety completo: internamente el `Map` sigue erasado (`as any` en `dispatch`), así que el compilador no garantiza de punta a punta el emparejamiento mensaje↔handler una vez que el dato pasa por el storage.

El bus es en sí mismo un puerto hexagonal (`shared/domain/bus`, interfaz `Dispatcher`) con un adaptador síncrono en memoria (`shared/infrastructure/bus/InMemoryDispatcher`); sustituirlo por una implementación asíncrona respaldada por cola no tocaría dominio ni aplicación.

**Frontera de validez de esta decisión**: con decenas de casos de uso y cross-cutting real (transacciones declarativas, logging uniforme, comandos asíncronos), un bus completo con middlewares —o incluso un container de DI— pasaría a ser la evolución correcta. La misma lógica que descarta un DI container en ADR 0001: a esta escala, el despacho manual y visible ES la demostración de DIP/SRP; en un monolito de cientos de servicios, la librería completa gana por lazy loading, ciclos de vida y cross-cutting real.

## Consecuencias

- Añadir un caso de uso nuevo es: crear su clase, su handler, y una línea de `register` en la composition root (OCP).
- No hay pipeline de logging/transacciones transversal; si hiciera falta, se añadiría explícitamente en el dispatcher o se migraría a una librería, con ese cambio documentado en un ADR nuevo.
