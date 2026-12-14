# JOBI — Arquitectura y plan de evolución

## Estado de esta entrega
Esta es una copia de trabajo saneada del proyecto recibido. No se declara como versión final ni como 100 % probada: la compilación no pudo verificarse en este entorno por incompatibilidades de herramientas (backend requiere Java 25 y aquí hay Java 21; `node_modules` fue instalado para Windows y el entorno de revisión es Linux).

## Arquitectura objetivo del backend

- **Controller / Presentation:** endpoints REST, validación HTTP y códigos de respuesta.
- **Service:** coordinación de casos de uso y transacciones de aplicación.
- **Business:** reglas de negocio específicas, sin lógica HTTP.
- **Repository:** persistencia mediante Spring Data JPA.
- **Entity:** modelo persistente.
- **DTO Request/Response:** contratos de entrada y salida de la API.

La capa Service debe tener responsabilidad real y no ser una clase vacía que duplique métodos. Cada flujo debe tener una dirección clara: Controller → Service → Business → Repository.

## Reglas funcionales acordadas

1. Una cuenta puede tener los roles TRABAJADOR y EMPLEADOR simultáneamente.
2. JOBI contempla oportunidades formales, informales y ocasionales.
3. El CV se exige únicamente para postulaciones a ofertas formales. No se exige CV para oportunidades informales, trabajos ocasionales o servicios.
4. Los empleadores pueden ser: empresas constituidas, pequeños negocios/emprendedores y personas particulares.
5. Se requieren verificación de identidad/negocio, moderación de publicaciones y reportes de ofertas sospechosas.
6. La interfaz debe ser sobria, profesional y de nivel universitario, con textos visibles en español y código en inglés.
7. SIMU queda cancelado por decisión del usuario.
8. El módulo de compatibilidad automatizada JOBI MATCH queda retirado; se conservan búsquedas y filtros sobre ofertas y postulaciones disponibles.

## Convenciones

- Java: clases en PascalCase; métodos y atributos en camelCase.
- Angular: archivos en kebab-case; componentes, servicios y modelos con nombres en inglés.
- La interfaz visible para el usuario permanece en español.
- No renombrar entidades/tablas sin migraciones compatibles con la base de datos existente.

## Pendientes para completar antes de producción/entrega académica

- Migrar sistemáticamente clases, paquetes, métodos y endpoints al inglés, actualizando todas sus referencias.
- Incorporar la capa Service en todos los módulos con responsabilidades no duplicadas.
- Modelar tipo de oportunidad, modalidad laboral, tipo de empleador y estados de verificación.
- Implementar carga, almacenamiento privado, descarga autorizada y validación de CV solo para empleo formal.
- Implementar propuestas para trabajos informales/ocasionales sin requisito de CV.
- Implementar verificación y moderación de empleadores/publicaciones.
- Completar dashboard y módulos del empleador.
- Crear migraciones SQL revisadas contra la base de datos real.
- Ejecutar pruebas de backend, frontend, seguridad y flujos integrales en el entorno del usuario.

## Configuración local

Configurar `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION` y opcionalmente `SERVER_PORT`. No guardar secretos reales en el repositorio. El secreto JWT debe ser aleatorio y suficientemente largo.

## Avance aplicado en esta iteración

Se incorporó el paquete `com.jobi.service` con servicios para autenticación, usuarios, perfiles, ofertas, postulaciones y contratos. Los controladores dependen de los tipos `*Service` y las clases `Business*` dejan de registrarse como beans independientes.

**Nota de transición:** en esta primera migración, los servicios heredan temporalmente las operaciones de las clases Business existentes para introducir la capa sin reescribir de golpe los flujos ya desarrollados. La siguiente refactorización debe mover las operaciones públicas a servicios que deleguen explícitamente en componentes Business, o eliminar Business cuando el diagrama académico indique que Service concentra la lógica de aplicación. No se deben mantener dos capas con responsabilidades duplicadas.

## Funcionalidades pendientes de implementación

- Clasificación de oferta: formal, informal o trabajo ocasional.
- CV almacenado en el perfil y exigido por backend solo en postulaciones a ofertas formales.
- Propuestas sin CV para ofertas informales/ocasionales.
- Verificación de empresas, pequeños negocios/emprendedores y personas particulares.
- Moderación, reporte y suspensión de publicaciones.
- Migración integral de nombres Java/Angular/SQL al inglés, preservando contratos API o documentando versionado.
- Pruebas automatizadas de los flujos y compilación en el entorno del usuario con Java 25 y Node/npm compatibles.

## Configuración segura

La conexión MySQL y el secreto JWT se leen desde variables de entorno. Configurar `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` y `JWT_SECRET` antes de iniciar el backend. No incluir secretos reales en el repositorio ni en entregas ZIP.
