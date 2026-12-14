# Modificación 2 — Normalización de getters y setters generados por Lombok

## Cambios de esta iteración
Se actualizaron las llamadas a getters/setters que seguían usando nombres en español, alineándolas con las propiedades actuales en inglés de las entidades y DTO.

Ejemplos: `getTrabajador()` → `getWorker()`, `getOferta()` → `getJobOffer()`, `getUsuario()` → `getUser()`, `getEmpleador()` → `getEmployer()`, `getFechaRegistro()` → `getRegisteredAt()`, `getFechaInicio()` → `getStartDate()`, `getNombreEmpresa()` → `getCompanyName()`, `getEstado()` → `getStatus()`.

También se corrigieron accesores de dirección, categoría y aplicación (`getAddress`, `getCategory`, `getApplication`).

## Revisión estática
Una búsqueda posterior en el código Java no encontró llamadas `get...`/`set...` con los prefijos españoles auditados.

## Precauciones y pendientes
- No se modificaron los nombres físicos de columnas/tablas ni los valores persistidos de roles y estados.
- Esta revisión estática no reemplaza la compilación Java ni la inicialización de Spring Data/Hibernate.
- No se ejecutó Maven en este entorno.
- Angular tampoco se compiló en esta iteración.
- Antes de continuar, ejecutar las pruebas y corregir cualquier incompatibilidad que revele el compilador.
