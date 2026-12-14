# Modificación 2 — Propiedades de entidades, DTO y modelos TypeScript

## Cambios realizados
- Se tradujeron a inglés los nombres de propiedades de las entidades principales: User, Role, WorkerProfile, EmployerProfile, JobOffer, Application y Contract.
- Se tradujeron los campos de DTO request/response y los modelos TypeScript correspondientes.
- Se actualizaron referencias de acceso a propiedades, getters/setters generados por Lombok y builders en el código Java y Angular.
- Se añadieron/ajustaron mapeos `@Column(name = ...)` para conservar los nombres físicos de columnas existentes en MySQL donde se renombró la propiedad Java.
- Se mantuvieron los nombres físicos de tablas y relaciones para evitar una migración destructiva en esta etapa.
- Los valores de negocio (roles y estados como TRABAJADOR, EMPLEADOR, PENDIENTE, ACTIVO) permanecen en español intencionalmente porque son datos persistidos y parte de las reglas actuales.

## Precaución
Esta modificación cambia nombres de propiedades expuestas por JSON a inglés. El frontend y backend incluidos se actualizaron juntos, pero cualquier cliente externo que consuma la API anterior necesitará adaptarse.

## Verificación
No fue posible ejecutar Maven en este entorno porque el comando `mvn` no está instalado. Tampoco se certificó un build Angular. Antes de continuar, ejecutar:
- Backend: `mvn clean test`
- Frontend: `npm install` y `npm run build`

Si aparecen errores, corregirlos antes de avanzar a otra modificación.
