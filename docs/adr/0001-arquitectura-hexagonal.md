# 0001 — Arquitectura hexagonal por contexto

## Estado

Aceptada.

## Contexto

El enunciado pide explícitamente arquitectura hexagonal: aislar la lógica de negocio (gestión de eventos y asistencia) de aspectos de infraestructura como el acceso a datos. Necesitamos una estructura que permita cambiar de motor de persistencia o de framework HTTP sin tocar las reglas de negocio, y que haga visible el cumplimiento de DIP.

## Alternativas consideradas

- **Arquitectura en capas clásica (MVC/controller-service-repository)**: más simple de entender, pero el dominio termina dependiendo de detalles de infraestructura (tipos de un ORM, request/response de un framework) y DIP se cumple solo de palabra.
- **Screaming Architecture sin hexagonal**: organizar por contexto (`events`, `attendance`) sin puertos explícitos. Resuelve la navegabilidad pero no aísla el dominio de la infraestructura.

## Decisión

Hexagonal por contexto: el dominio (`domain/`) define los puertos (`EventRepository`, `AttendanceRepository`, `UserRepository`) y no importa nada de `infrastructure` ni de Fastify o better-sqlite3. La infraestructura (`infrastructure/`) implementa esos puertos con adapters concretos (sqlite, in-memory, HTTP). La composition root (`src/composition-root.ts`) es la única frontera del sistema donde se conocen las concreciones y se cablea todo a mano.

Los contextos `contexts/events` y `contexts/attendance` son fronteras **modulares** dentro de un único bounded context, no bounded contexts independientes: comparten un mismo lenguaje ubicuo y `attendance` usa `EventId` directamente, sin capa de traducción ni anticorruption layer. La separación por carpetas hace barata una futura extracción como contexto propio si el dominio crece, pero hoy es solo organización, no una frontera de consistencia distinta.

## Consecuencias

- Los tests unitarios de dominio y aplicación corren sin Fastify ni sqlite (solo adapters in-memory).
- Añadir un nuevo motor de persistencia implica un adapter nuevo, cero cambios en dominio/aplicación (OCP).
- Coste: más ficheros e indirección que una estructura en capas plana; asumido porque el enunciado premia explícitamente este aislamiento.
- La composition root se dividió en `buildRepositories(config)` (elige adapters por entorno) y `buildAppFromRepositories(repositories)` (cablea la app Fastify alrededor de repositorios ya construidos). El split existe para que los tests de integración puedan levantar la aplicación completa alrededor de adapters pre-sembrados a mano (por ejemplo, in-memory con datos fijos para el test de determinismo cross-adapter), sin duplicar el cableado de rutas y handlers. Es la propia composition root demostrando que es testeable, no solo ejecutable.
