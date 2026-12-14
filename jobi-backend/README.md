# JOBI Backend

Backend de la plataforma JOBI desarrollado con Spring Boot, Spring Security, JWT, Spring Data JPA y MySQL.

## Convención del proyecto

- Los nombres técnicos de paquetes, clases, atributos, métodos, tablas y columnas están en inglés.
- Los mensajes para usuarios, validaciones, roles, estados y datos funcionales permanecen en español.
- Los estados funcionales actuales incluyen valores como `ACTIVA`, `PENDIENTE`, `ACEPTADA`, `RECHAZADA`, `CANCELADA`, `ACTIVO`, `FINALIZADO` y `CANCELADO`.
- Los roles funcionales son `TRABAJADOR`, `EMPLEADOR` y `ADMIN`.

## Requisitos

- JDK 25 (según `pom.xml`).
- MySQL.
- Maven Wrapper incluido (`mvnw` / `mvnw.cmd`).

## Configuración

Configura estas variables de entorno antes de iniciar la aplicación:

```text
DB_URL=jdbc:mysql://localhost:3306/jobi_db
DB_USERNAME=root
DB_PASSWORD=tu_clave_mysql
JWT_SECRET=una_clave_aleatoria_de_al_menos_32_bytes
JWT_EXPIRATION=86400000
SERVER_PORT=8080
JPA_SHOW_SQL=false
SECURITY_LOG_LEVEL=INFO
```

También se incluye `src/main/resources/application-local.properties.example` como referencia de configuración local. No guardes credenciales reales en el repositorio.

## Base de datos

Las entidades JPA esperan nombres físicos en inglés, por ejemplo:

- `users`, `roles`, `user_roles`
- `worker_profiles`, `employer_profiles`
- `job_offers`, `applications`, `contracts`

Las columnas y claves foráneas también están definidas en inglés. La aplicación usa `spring.jpa.hibernate.ddl-auto=validate`: Hibernate valida el esquema, pero no lo modifica. Antes de iniciar, la base de datos debe haber sido migrada para coincidir con las entidades. Conserva una copia de seguridad y verifica las claves foráneas y los datos antes de eliminar columnas o tablas antiguas.

### Empleo formal e informal y CV

El cambio de esquema está preparado en `db/manual/2026_12_02_employment_type_and_cvs.sql`. Es una migración aditiva para revisión manual; **no la ejecutes sin aprobación del responsable de la base de datos**. No asigna un tipo a las ofertas existentes: `employment_type` queda `NULL` hasta clasificarlas explícitamente, y esas ofertas no aceptan nuevas postulaciones mientras sigan sin clasificar.

La migración añade `employment_type`, `practical_experience`, datos de contexto guardados con las postulaciones y los metadatos de CV. Estas columnas y la tabla de documentos no son exclusivas de matching y deben conservarse. Antes de iniciar una versión que contenga estos cambios, el esquema debe incluir esas columnas y tabla, o el arranque fallará durante la validación de Hibernate.

El endpoint de clasificación impide cambiar el tipo cuando ya existen postulaciones. Las ofertas históricas que ya tienen postulaciones requieren una clasificación manual revisada y autorizada en la base de datos; no se clasifican automáticamente.

Los CV se guardan fuera de recursos públicos. Configura `JOBI_CV_STORAGE_PATH` a una carpeta privada con permisos restringidos para la cuenta del backend. El límite del servidor es 5 MiB; Apache PDFBox valida el PDF y la descarga comprueba su integridad y la propiedad de la postulación o de la oferta asociada.

## Ejecución

Windows:

```powershell
.\mvnw.cmd spring-boot:run
```

Linux/macOS:

```bash
chmod +x mvnw
./mvnw spring-boot:run
```

La API utiliza el puerto `8080` por defecto.

## Rutas principales

- `POST /api/auth/register`
- `POST /api/auth/login`
- `/api/users`
- `/api/worker-profiles`
- `/api/employer-profiles`
- `/api/job-offers`
- `GET /api/job-offers/search` (búsqueda pública de ofertas activas)
- `/api/applications`
- `/api/contracts`

Las rutas protegidas requieren el token JWT, salvo las rutas públicas de autenticación y consulta pública de ofertas laborales.
