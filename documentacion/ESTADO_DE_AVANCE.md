# JOBI — Contexto de alcance y pendientes posteriores

## Alcance de este paquete
Este ZIP contiene la copia de trabajo más avanzada disponible en esta sesión. Incluye el backend y frontend originales y las clases Service añadidas a los módulos principales. Es una entrega parcial de desarrollo, no una versión certificada ni terminada al 100 %.

## Implementado o presente en el código
- Backend Spring Boot con autenticación JWT y autorización por roles.
- Entidades y repositorios para usuarios, perfiles de trabajador y empleador, ofertas, postulaciones y contratos.
- Controladores REST para los módulos anteriores.
- Clases `*Service` para autenticación, usuarios, perfiles, ofertas, postulaciones y contratos.
- Frontend Angular con módulos públicos, trabajador y una estructura inicial del empleador.
- Cuenta con soporte de múltiples roles en el modelo de usuario existente.

## Limitación arquitectónica importante
Las clases `*Service` incorporadas actualmente extienden sus clases `Business*`. Esto permite introducir el paquete y punto de entrada Service, pero **no representa todavía una separación arquitectónica limpia**. La refactorización pendiente consiste en que Controller dependa de Service, Service coordine casos de uso y Business encapsule reglas de negocio sin herencia artificial ni duplicación.

## Requisitos acordados que siguen pendientes de implementación/verificación
1. Renombrar integralmente clases, archivos, métodos, variables, rutas y contratos API a inglés. La migración debe actualizar imports, referencias, serialización, JPA y Angular coordinadamente.
2. Diseñar e implementar tipos de publicación: formal, informal y ocasional/por servicio.
3. Implementar CV con almacenamiento seguro, metadatos, descarga autorizada y asociación a postulaciones. Exigirlo exclusivamente en postulaciones a ofertas formales.
4. Para trabajos informales/ocasionales, no exigir CV; usar habilidades, experiencia práctica, disponibilidad y detalles del servicio.
5. Completar flujos de empleador: crear, editar, pausar/cerrar y administrar ofertas; revisar postulantes; gestionar acuerdos/contratos según modalidad.
6. Implementar verificación de empresas, pequeños negocios/emprendedores y personas particulares, con estados de revisión, protección de documentos y controles de publicación.
7. Incorporar moderación, reportes de ofertas, prevención de fraude y trazabilidad de acciones administrativas.
8. Preparar migraciones SQL versionadas compatibles con los datos ya existentes.
9. Completar el diseño visual sobrio y universitario en todas las pantallas.
10. Añadir pruebas unitarias, integración y E2E.
11. Ejecutar compilación y pruebas con versiones compatibles de Java, Maven, Node, Angular y MySQL.

## Decisión funcional
El módulo de compatibilidad automatizada JOBI MATCH fue retirado del código. La plataforma conserva la búsqueda y filtrado de ofertas, y la revisión filtrada de postulaciones recibidas por empleadores; los perfiles y datos de ofertas/postulaciones permanecen.

## Reglas funcionales confirmadas
- Una cuenta puede tener simultáneamente los roles `TRABAJADOR` y `EMPLEADOR`.
- Pueden publicar empresas constituidas, pequeños negocios/emprendedores y personas particulares, con verificación y controles.
- Empleo formal: CV obligatorio al postularse.
- Empleo informal, ocasional o por servicio: no exigir CV.
- Los empleos ocasionales deben admitir descripción, ubicación, duración, remuneración, habilidades y fecha de inicio.

## Entorno y ejecución
- Revisar el `pom.xml` y `package.json` incluidos para conocer las versiones exactas requeridas.
- Configurar MySQL y las variables de entorno localmente.
- No usar credenciales reales dentro del repositorio.
- La compilación no se ha certificado en este entorno; ejecutar build y pruebas antes de presentar o desplegar.

