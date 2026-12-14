# Modificación 2 — Consistencia de contratos JSON Backend/Frontend

## Cambios realizados

### DTO de usuario y autenticación
Se alinearon los nombres JSON del backend con los modelos TypeScript:
- `UserRequest.name` → `firstName`
- `LoginResponse.name` → `firstName`
- `UserResponse.name` → `firstName`
- `UserBusiness` ahora consume `request.getFirstName()`.

Los campos `lastName`, `email`, `password` y `phone` se mantienen iguales en ambos lados.

### Ofertas laborales
- Modelo TypeScript `Oferta` → `JobOffer`.
- Clase de servicio `OfertaService` → `JobOfferService`.
- Se actualizaron las referencias en componentes Angular.
- Se mantuvo el archivo `job-offer.model.ts` y el endpoint `/api/job-offers`.

## Comprobaciones estáticas
- Coincidencia exacta de propiedades Java/TypeScript para `UserRequest` / `RegistroRequest`.
- Coincidencia exacta de propiedades para `LoginResponse`.
- Coincidencia exacta de propiedades para `UserResponse` / `User`.
- Coincidencia exacta de propiedades para `JobOfferResponse` / `JobOffer`.
- No quedaron referencias TypeScript a los identificadores `Oferta` u `OfertaService`.
- No se detectaron importaciones relativas TypeScript faltantes en la comprobación realizada.

## Alcance y pendientes
Estas comprobaciones no sustituyen una compilación real ni pruebas HTTP de integración. No se ejecutaron `mvnw clean test` ni `npm run build`.
La entidad JPA `User` conserva su propiedad interna `name`; los DTO exponen `firstName` mediante el mapeo explícito en los controladores/business, evitando cambiar innecesariamente el esquema de persistencia.
