# Corrección de referencias en controladores — Modificación 2

Se corrigieron referencias que estaban escritas con nombres de clases Service en minúscula, lo que provocaba errores de compilación:
- `ApplicationController`: importa e inyecta `ApplicationService` (antes `postulacionService`).
- `AuthController`: importa e inyecta `AuthService` y `UserService`.
- `ContractController`: importa e inyecta `ContractService`.
- `UserController`: importa e inyecta `UserService`.

También se corrigieron nombres de variables de servicio a camelCase en inglés, el método `toResponse` en los controladores afectados y referencias locales como `applicationId`.

Se revisó estáticamente que los métodos invocados por los controladores existan en sus respectivos Services. Esta comprobación no sustituye una compilación Maven completa. Las propiedades de entidades/DTO siguen teniendo nombres españoles en varios lugares y deben migrarse coordinadamente en la continuación de la modificación 2.
