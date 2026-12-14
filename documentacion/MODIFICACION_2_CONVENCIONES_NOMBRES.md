# Modificación 2 — Convenciones de nombres de Business y servicios Angular

> Documento histórico: las referencias a clases de JOBI MATCH describen una versión anterior. El módulo fue retirado posteriormente y ya no forma parte del código actual.

## Cambios realizados
- Se normalizó `BusinessAuth` a `AuthBusiness` y `BusinessJobiMatch` a `JobiMatchBusiness`, siguiendo la convención `<Domain>Business` usada por las demás clases.
- Se renombró el servicio Angular `auth.ts` a `auth.service.ts`.
- Se renombró su prueba `auth.spec.ts` a `auth.service.spec.ts`.
- Se actualizaron las importaciones desde interceptores, guards, páginas y demás archivos TypeScript.

## Revisión estática
- Se recorrieron las importaciones relativas TypeScript después del cambio; no quedaron referencias locales faltantes en esta revisión.
- Se mantuvieron los textos de interfaz en español.
- No se cambiaron los valores de roles/estados ni los nombres físicos de tablas y columnas de MySQL.

## Pendiente
No se ejecutaron `mvnw clean test` ni `npm run build`; esta entrega no está certificada por compilación. Aún hay nombres heredados de propiedades Java que generan getters Lombok en español (por ejemplo `getUsuario`, `getEstado`, `getOferta`). Deben revisarse coordinadamente con sus usos antes de dar por terminada la modificación 2.
