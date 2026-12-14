# Modificación 2 — Nomenclatura en inglés (avance)

## Cambios realizados en esta iteración
- Se renombraron las principales clases Java de entidades, DTO, repositorios, controladores y lógica de negocio a nombres ingleses.
- Se actualizaron referencias de tipos en el código Java y Angular.
- Se renombraron métodos principales de los servicios y operaciones de negocio.
- Se renombraron componentes, modelos y archivos Angular principales, junto con sus referencias de importación dinámica.
- Se conservaron los textos visibles de la interfaz en español.

## Elementos que se mantienen temporalmente
- Algunos nombres de variables locales, parámetros y propiedades de entidades/DTO todavía están en español.
- Varias rutas HTTP y rutas de navegación siguen en español para no romper integraciones durante esta fase.
- Los nombres físicos de tablas y columnas MySQL se mantienen compatibles con la base de datos existente. Su traducción requerirá una migración SQL versionada y coordinada.
- Los nombres de algunos métodos de conversión y utilidades todavía requieren una pasada adicional.

## Importante
Esta es una migración incremental de nomenclatura, no una traducción certificada al 100 %. Se debe ejecutar compilación Maven y build Angular para detectar referencias faltantes antes de continuar. No se ha certificado compilación en esta sesión.

## Próxima tarea
Completar los identificadores restantes, alinear las rutas API y navegación al inglés y preparar migraciones de esquema sin pérdida de datos.
