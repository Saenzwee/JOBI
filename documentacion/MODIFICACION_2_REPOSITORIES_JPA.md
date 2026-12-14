# Modificación 2 — Revisión de relaciones JPA y repositorios

## Cambios realizados
Se actualizaron las consultas derivadas de Spring Data JPA para que utilicen los nombres actuales de propiedades Java en inglés.

Ejemplos:
- `findByUsuarioId` → `findByUserId`
- `existsByTrabajadorIdAndOfertaId` → `existsByWorkerIdAndJobOfferId`
- `findByCorreo` → `findByEmail`
- `findByCategoriaIgnoreCase` → `findByCategoryIgnoreCase`
- `findByEmpleadorId` → `findByEmployerId`
- `findByPostulacionId` → `findByApplicationId`
- `findByPostulacionTrabajadorUsuarioIdOrderByFechaCreacionDesc` → `findByApplicationWorkerUserIdOrderByCreatedAtDesc`

Se actualizaron también las llamadas a estos métodos en las clases Java que los consumen.

## Resultado de revisión estática
- No se encontraron llamadas a métodos de repositorio inexistentes al compararlas con las declaraciones actuales.
- Las rutas de `@EntityGraph` se mantienen en inglés y corresponden a las asociaciones actuales (`user`, `worker`, `jobOffer`, `employer`, `application`).
- Las relaciones `@JoinColumn` conservan los nombres de columnas existentes para no romper el esquema actual de MySQL.

## Validación pendiente
Esta revisión estática no sustituye a Hibernate/Spring Data en tiempo de arranque. Ejecutar `mvn clean test` y verificar que Spring Data pueda crear todas las consultas derivadas. No se certificó compilación Maven ni pruebas de integración en esta sesión.
