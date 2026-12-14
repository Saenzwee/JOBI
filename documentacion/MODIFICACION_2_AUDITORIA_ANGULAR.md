# Modificación 2 — Auditoría adicional de Angular

## Cambios de esta iteración
- Se normalizaron nombres de tipos del frontend: `RegistroRequest` → `RegisterRequest`, `EstadoPostulacion` → `ApplicationStatus`, `EstadoContrato` → `ContractStatus`, `EstadoContratoActualizable` → `UpdatableContractStatus` y `NivelCompatibilidad` → `CompatibilityLevel`.
- Se normalizaron varios identificadores internos de componentes relacionados con perfiles, contratos, búsqueda de empleo, filtros, ofertas y registro.
- Se actualizaron referencias en TypeScript y plantillas HTML.
- Se revisaron importaciones relativas: no se detectaron rutas locales faltantes en el análisis estático.

## Límite de esta revisión
La revisión no constituye una auditoría semántica completa de las plantillas ni una compilación. No se ejecutó `npm run build`; `node_modules` no está incluido en el ZIP.
Los valores de roles y estados persistidos (`TRABAJADOR`, `EMPLEADOR`, `PENDIENTE`, etc.) se conservaron intencionalmente. Los textos de interfaz deben permanecer en español; esta iteración se enfocó en identificadores internos, pero requiere una revisión visual posterior para detectar cualquier etiqueta visible que deba corregirse.
No se ejecutaron pruebas Maven ni pruebas HTTP de integración.
