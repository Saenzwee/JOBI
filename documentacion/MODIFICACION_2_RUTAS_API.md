# Modificación 2 — Normalización de rutas REST en inglés

Se normalizaron las rutas HTTP del backend y las URL utilizadas por los servicios Angular.

## Rutas principales

| Recurso | Endpoint base |
|---|---|
| Authentication | `/api/auth` |
| Users | `/api/users` |
| Worker profiles | `/api/worker-profiles` |
| Employer profiles | `/api/employer-profiles` |
| Job offers | `/api/job-offers` |
| Applications | `/api/applications` |
| Contracts | `/api/contracts` |

## Rutas secundarias destacadas
- `GET /api/users/me`
- `GET /api/worker-profiles/me`
- `POST /api/worker-profiles/me`
- `GET /api/employer-profiles/user/{userId}`
- `GET /api/job-offers/active`
- `GET /api/job-offers/category/{category}`
- `GET /api/job-offers/location/{location}`
- `GET /api/job-offers/employer/{employerId}`
- `GET /api/applications/me`
- `PATCH /api/applications/me/{id}/cancel`
- `GET /api/applications/job-offer/{jobOfferId}`
- `GET /api/contracts/me/worker`
- `GET /api/contracts/me/employer`
- `GET /api/contracts/application/{applicationId}`
- `PUT /api/contracts/{id}/status`

## Alcance y pendientes
- Los servicios Angular principales se actualizaron para utilizar estas rutas.
- Se mantienen algunos nombres de propiedades JSON en español; su migración se realizará coordinando DTO, entidades y frontend.
- Los valores de roles y estados permanecen en español para no alterar los datos existentes.
- La migración de tablas/columnas SQL no forma parte de esta iteración.
- No se certificó compilación Maven ni build Angular en esta sesión.
