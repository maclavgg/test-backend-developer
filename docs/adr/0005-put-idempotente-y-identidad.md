# 0005 — PUT idempotente y modelo de identidad

## Estado

Aceptada.

## Contexto

El enunciado exige idempotencia y una forma de identificar al usuario que marca/cancela asistencia, sin pedir un sistema de autenticación. Hay que decidir el verbo HTTP para "marcar/cambiar asistencia", cómo garantizar que repetir la operación no duplica datos, y cómo resolver la identidad del usuario en cada request.

## Alternativas consideradas

- **POST para crear + PATCH para cambiar**: dos endpoints para una misma intención ("marcar mi estado de asistencia"), más superficie y más ambigüedad sobre qué pasa si se hace POST dos veces.
- **Autenticación JWT real**: descartada explícitamente. No hay historia de usuario que pida login/registro; añadirla arrastraría gestión de credenciales, expiración de tokens y fricción de setup, sin aportar valor frente a lo que pide el enunciado.
- **401 para usuario desconocido**: descartado por incoherencia semántica — 401 implica un desafío de autenticación (cabecera `WWW-Authenticate`) que aquí no existe.

## Decisión

**Verbo e idempotencia**: un único `PUT /events/:eventId/attendance` con body `{ status: 'confirmed' | 'declined' }`. `PRIMARY KEY(user_id, event_id)` en la tabla `attendances` + upsert transaccional (`SELECT` previo dentro de la misma transacción para distinguir `created`): la primera llamada responde `201`, las siguientes con el mismo par usuario/evento responden `200`, siempre con el mismo estado final. `DELETE /events/:eventId/attendance` es idempotente por contrato del puerto (`remove` nunca lanza si la fila no existe) → siempre `204`.

Esto cubre las dos lecturas de idempotencia del enunciado: la HTTP (repetir la petición no cambia el resultado) y la de determinismo cross-adapter (mismos datos, mismo resultado en sqlite y en memoria — ver ADR 0003).

**Identidad**: cabecera `X-User-Id`, como la inyectaría un API gateway o un proxy de autenticación en un sistema real. Validada en un pre-handler de Fastify:

| Situación | Status | Código de error |
|-----------|--------|------------------|
| Cabecera ausente | 400 | `MISSING_USER_IDENTITY` — petición malformada, falta un dato obligatorio |
| Usuario no sembrado | 403 | `UNKNOWN_USER` — identidad presente pero no reconocida; no hay esquema de auth que justifique un 401 |

**Formato de error**: todos los errores se emiten como `application/problem+json` según RFC 9457 (sucesor del RFC 7807, con el que el formato se conoce popularmente), mapeados por código de dominio en el error handler central.

**Camino de evolución a JWT**: sustituir el pre-handler actual por un hook `onRequest` que verifique el token y resuelva el mismo `req.userId`. El contrato hacia el resto del sistema (`request.userId: string`) no cambia, así que dominio y aplicación quedan intactos.

## Consecuencias

- El caso de uso (`SetAttendanceCommandHandler`) revalida la existencia del usuario de forma autónoma, sin depender de que la petición venga siempre de HTTP.
- Migrar a JWT es un cambio de infraestructura localizado (un pre-handler), no una reescritura.
- Nota de implementación: la ubicación de `UserId` vive en `src/shared/domain/identity/UserId.ts` (no dentro de `contexts/attendance`), porque tanto `attendance` como el pre-handler HTTP necesitan el mismo concepto de identidad — es un Value Object del dominio compartido, no propio de un único contexto.
