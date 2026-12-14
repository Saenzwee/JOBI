# Modificación 2 — Parámetros, variables locales y auditoría JPQL/JPA

## Cambios realizados
- Se renombró `perfil` a `profile` en `WorkerProfileController` y `EmployerProfileController`.
- Se renombró `contrato` a `contract` en `ContractBusiness`.
- Se actualizaron todas las referencias locales de esos identificadores en sus métodos.

## Auditoría estática
- No se encontraron parámetros de métodos Java con los patrones españoles revisados.
- No se encontraron declaraciones de `enum` Java en el paquete `com.jobi`.
- No se encontraron constantes Java `static final` con nombres en español.
- Las consultas `@Query` inspeccionadas utilizan entidades y atributos en inglés (`Application`, `Contract`, `id`).
- Las rutas `@EntityGraph` inspeccionadas utilizan asociaciones en inglés (`user`, `worker`, `jobOffer`, `employer`, `application`, `roles`).
- No se modificó el contenido de las consultas porque las referencias encontradas ya estaban alineadas con las propiedades actuales.

## Alcance y pendientes
Esta auditoría es estática y acotada al código fuente inspeccionado. No certifica la creación de consultas derivadas por Spring Data, el mapeo completo de Hibernate ni la compilación.
No se ejecutaron Maven ni Angular build. Los roles y estados almacenados (`TRABAJADOR`, `EMPLEADOR`, `PENDIENTE`, etc.) se conservan deliberadamente para no cambiar los valores persistidos ni las reglas de negocio.
