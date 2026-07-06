# 0002 — Fastify como adapter HTTP

## Estado

Aceptada.

## Contexto

Necesitamos un framework HTTP para exponer los 5 endpoints. El framework es, por diseño (ADR 0001), un detalle de infraestructura reemplazable: no debe filtrar decisiones al dominio ni a la aplicación.

## Alternativas consideradas

- **Express**: el más conocido, pero no aporta nada moderno frente a las necesidades de este proyecto (validación declarativa, serialización rápida); habría que añadir librerías externas para igualar lo que Fastify trae de fábrica.
- **NestJS**: impone su propia arquitectura (módulos, decoradores, DI container integrado). Usarlo aquí ocultaría el criterio arquitectónico propio detrás del de Nest, justo lo contrario de lo que se quiere mostrar.
- **`node:http` sin framework**: viable y coherente con la filosofía del bus artesanal (ADR 0004), pero la necesidad aquí es un iceberg de commodity: router con parámetros, parseo de body con límites, validación, y toda la semántica de errores HTTP (JSON malformado, body sobredimensionado, content-type ausente, rutas no registradas) que Fastify ya detecta con errores tipados y solo hay que mapear. Reimplementar eso a mano multiplica la superficie de bugs sin aportar señal nueva. El criterio es el mismo que en el ADR 0004 con la conclusión opuesta: construir cuando la necesidad es pequeña y central; usar cuando es ancha, resuelta y llena de casos borde.

## Decisión

Fastify como adapter HTTP. Se apoya en tres capacidades nativas:

- **Validación por JSON Schema**: rechaza payloads inválidos (status fuera de enum, campos requeridos ausentes) antes de llegar al dominio, sin código de validación manual. La identidad (`X-User-Id`) se valida aparte, en un pre-handler, para que su semántica de error sea la del dominio y no la del validador.
- **`fast-json-stringify`**: serialización de respuesta declarada por schema, más rápida que `JSON.stringify` genérico y sin fuga de campos no declarados.
- **`app.inject()`**: permite tests de integración HTTP reales (contra sqlite) sin levantar un socket ni hacer peticiones de red.

Fastify vive solo en `infrastructure/http/*` y en la composition root; el dominio y la aplicación no lo conocen.

## Consecuencias

- Los schemas cubren validación de forma; la validación de existencia y reglas de negocio permanece en dominio/aplicación.
- Cambiar de framework HTTP implicaría reescribir `infrastructure/http/*` y la composition root, sin tocar dominio ni aplicación.
