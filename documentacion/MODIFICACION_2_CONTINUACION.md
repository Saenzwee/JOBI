# Modificación 2 — Continuación de nomenclatura

Esta iteración continúa sobre `JOBI_MODIFICACION_2_CONTROLADORES_CORREGIDOS.zip`.

## Cambios de esta continuación
- Se tradujeron a inglés métodos auxiliares de las clases Business y de seguridad JWT.
- Se alinearon nombres de operaciones entre Business y Service.
- Se tradujeron más métodos de componentes Angular (layouts, búsqueda, postulaciones, contratos, recomendaciones, perfil, autenticación y dashboard).
- Se actualizaron los nombres de los métodos invocados desde plantillas Angular cuando correspondía.
- Se conservaron deliberadamente las propiedades de entidades/DTO y el esquema físico de MySQL en esta pasada para no romper el contrato JSON ni la persistencia sin una migración coordinada.

## Pendientes de la modificación 2
- Migrar propiedades de Entity y DTO a inglés con `@Column`, `@JoinColumn`, consultas derivadas y mapeos JSON coordinados.
- Traducir completamente nombres de parámetros y variables restantes.
- Alinear rutas REST y navegación Angular al inglés.
- Revisar modelos TypeScript y plantillas.
- Ejecutar Maven y Angular build para verificar referencias.

No se certificó compilación en esta sesión.
