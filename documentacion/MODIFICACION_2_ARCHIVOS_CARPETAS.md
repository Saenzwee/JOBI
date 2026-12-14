# Modificación 2 — Nombres de archivos y carpetas Angular

> Documento histórico: la referencia a JOBI MATCH describe una versión anterior. El módulo fue retirado posteriormente y ya no forma parte del código actual.

## Cambios realizados
Se tradujeron los directorios de funcionalidades que todavía estaban en español:
- `features/trabajador` → `features/worker`
- `features/empleador` → `features/employer`
- `features/ofertas` → `features/job-offers`
- `pages/perfil` → `pages/profile`

Se renombraron los archivos del componente de perfil:
- `perfil.ts/html/css/spec.ts` → `profile.ts/html/css/spec.ts`

Se actualizaron las rutas lazy-loaded y referencias internas a las rutas privadas en inglés.

## Correcciones adicionales detectadas durante la auditoría
- Se corrigió el import del modelo de JOBI MATCH para apuntar a `jobi-match.model`.
- Se corrigió el import del spec de perfil tras renombrar el componente.
- La comprobación estática de imports relativos TypeScript terminó sin referencias faltantes.

## Validación
No se ejecutó `npm run build` porque no hay `node_modules` en el paquete y no se instaló dependencias en este entorno. No se ejecutó Maven; queda pendiente validar ambas compilaciones.
