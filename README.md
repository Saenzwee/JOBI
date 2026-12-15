# JOBI — Plataforma de intermediación laboral

JOBI es una plataforma web orientada a conectar trabajadores y empleadores, tanto para oportunidades laborales formales como informales, con enfoque inicial en Abancay y Apurímac.

Proyecto académico individual de Ingeniería Informática y Sistemas — Universidad Nacional Micaela Bastidas de Apurímac (UNAMBA).

## Objetivos

- Facilitar la búsqueda y publicación de oportunidades laborales.
- Centralizar la gestión de perfiles, ofertas, postulaciones y contratos.
- Diferenciar los requisitos de contratación formal e informal.
- Aplicar buenas prácticas de arquitectura, pruebas y control de versiones.

## Funcionalidades

| Rol | Funcionalidades |
| --- | --- |
| Trabajador | Gestión de perfil, búsqueda de ofertas, postulaciones, consulta de contratos. |
| Empleador | Gestión de perfil, publicación de ofertas, revisión de postulaciones y gestión de contratos. |
| Administrador | Consulta y gestión administrativa de usuarios, empleadores, ofertas, postulaciones y contratos. |

Las postulaciones a empleos formales requieren CV; en las informales no se exige como requisito general. El sistema contempla empresas, pequeños negocios y personas particulares como empleadores.

## Tecnologías

| Componente | Tecnología |
| --- | --- |
| Frontend | Angular 21, TypeScript, HTML, CSS |
| Backend | Java 25, Spring Boot, Spring Security, Spring Data JPA, Lombok |
| Persistencia | MySQL |
| Autenticación | JWT |
| Documentación API | OpenAPI |
| Pruebas backend | JUnit, Maven, JaCoCo |
| Pruebas frontend | Vitest |
| Calidad | SonarQube |
| Rendimiento | Grafana k6 |
| Control de versiones | Git y GitHub |

## Arquitectura

El backend organiza las responsabilidades en capas de controladores, servicios, lógica de negocio, persistencia y objetos de transferencia de datos (DTO). El frontend separa funcionalidades, componentes compartidos, servicios y layouts por rol.

```mermaid
flowchart TD
    A[Usuario] --> B[Angular]
    B -->|HTTP / JSON / JWT| C[REST Controller]
    C --> D[Service]
    D --> E[Business]
    E --> F[Acceso a datos / Repository]
    F --> G[(MySQL)]
```

Diagrama conceptual de responsabilidades; no representa todas las dependencias entre clases.

## Estructura del repositorio

```text
JOBI/
├── documentacion/
├── jobi-backend/
├── jobi-frontend/
├── pruebas-rendimiento/
├── .gitignore
├── README_ENTREGA.md
└── README.md
```

## Instalación y ejecución local

### Requisitos

- Git, Java 25 y Node.js compatible con Angular 21.
- npm y MySQL en ejecución.
- Spring Tools o una terminal para ejecutar el backend.

### Clonar

```powershell
git clone https://github.com/Saenzwee/JOBI.git
cd JOBI
```

### Base de datos y backend

Crear una base de datos MySQL para JOBI (en el entorno evaluado se utilizó `jobi_db_v2`). Configurar la conexión y las credenciales de acuerdo con `jobi-backend/src/main/resources/application.properties` y la documentación del backend. No versionar archivos de configuración local ni credenciales.

Configurar `DB_PASSWORD` y `JWT_SECRET` según las propiedades de la aplicación. Para inicializar un administrador nuevo, configurar `JOBI_ADMIN_EMAIL` y `JOBI_ADMIN_PASSWORD` con credenciales propias y seguras. La inicialización no cambia las credenciales de un administrador existente.

```powershell
cd jobi-backend
.\mvnw.cmd spring-boot:run
```

Alternativamente, importar el proyecto Maven en Spring Tools y ejecutarlo como Spring Boot App, con el perfil y las variables de entorno correspondientes.

Backend: http://localhost:8080

### Frontend

Desde otra terminal, en la raíz del repositorio:

```powershell
cd jobi-frontend
npm ci
npm start
```

Frontend: http://localhost:4200

La configuración de una base nueva y sus datos iniciales debe verificarse según el esquema y los requisitos del backend; no se incluye una copia de la base local de evaluación.

## API REST

La especificación OpenAPI está disponible con el backend en ejecución en http://localhost:8080/v3/api-docs.

| Recurso | Ruta base |
| --- | --- |
| Autenticación | `/api/auth` |
| Usuarios | `/api/users` |
| Perfiles de trabajadores | `/api/worker-profiles` |
| Perfiles de empleadores | `/api/employer-profiles` |
| Ofertas | `/api/job-offers` |
| Postulaciones | `/api/applications` |
| Contratos | `/api/contratos` |

## Pruebas y calidad de software

### Backend

```powershell
cd jobi-backend
.\mvnw.cmd clean verify
```

Reporte JaCoCo: `target/site/jacoco/index.html`.

### Frontend

```powershell
cd jobi-frontend
npm run test -- --watch=false --coverage --coverage-include="src/**/*.ts" --coverage-exclude="**/*.spec.ts" --coverage-reporters=html --coverage-reporters=text --coverage-reporters=lcov --coverage-reporters=json-summary
```

Reporte: `coverage/jobi-frontend/index.html`.

En las ejecuciones previas registradas se aprobaron 347 pruebas del backend y 3590 del frontend. Estos conteos corresponden a ejecuciones separadas; no sustituyen una nueva ejecución sobre el código actual.

### SonarQube

Resultados observados el 15 de diciembre de 2026:

| Indicador | Backend | Frontend |
| --- | ---: | ---: |
| Cobertura | 87.7 % | 81.6 % |
| Seguridad | A (0 incidencias reportadas) | A (0 incidencias reportadas) |
| Fiabilidad | A | A |
| Mantenibilidad | A | A |
| Duplicación | 0.0 % | 0.0 % |
| Quality Gate | Passed | Passed |

Ambos componentes superan el requisito académico de cobertura del 80 %. El análisis estático no constituye una auditoría integral de seguridad.

## Pruebas de rendimiento con k6

Se evaluaron consultas públicas y consultas autenticadas con usuarios virtuales concurrentes. El criterio incluyó duración máxima de cada solicitud de 3000 ms, ausencia de errores HTTP y aprobación de las verificaciones del escenario.

| Escenario sostenido | Usuarios virtuales | Carga estable | Promedio | p95 | Máximo | Resultado |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Consultas públicas | 250 | 5 min | 172.24 ms | 490.36 ms | 2.26 s | Aprobado |
| Consultas autenticadas | 75 | 5 min | 29.90 ms | 106.22 ms | 1.15 s | Aprobado |

Las pruebas se realizaron en un entorno local Windows con Intel Core 5 210H y aproximadamente 16 GB de RAM. Los escenarios autenticados utilizaron una cuenta compartida y consultas GET; no midieron el inicio de sesión ni operaciones de escritura concurrentes. Los resultados representan los escenarios evaluados, no la capacidad máxima garantizada del sistema.

Consultar [documentación y resultados de rendimiento](pruebas-rendimiento/README.md) para reproducir las pruebas y conocer los escenarios que no superaron los umbrales.

## Control de versiones

El desarrollo y las mejoras se registran mediante commits en español, utilizando prefijos como `feat`, `fix`, `test`, `refactor`, `build` y `docs`.

[Consultar historial de commits](https://github.com/Saenzwee/JOBI/commits/main/).

## Estado de evaluación

- Backend y frontend con cobertura superior al 80 % en SonarQube.
- Pruebas de carga documentadas con resultados exportados.
- Historial de desarrollo publicado en GitHub.
- Demostración funcional y validación integral de los flujos del sistema pendientes de sustentación.

## Documentación adicional

- [Arquitectura y plan](documentacion/ARQUITECTURA_Y_PLAN.md).
- [Documentación técnica del backend](jobi-backend/README.md).
- [Pruebas de rendimiento](pruebas-rendimiento/README.md).
- [Registro histórico de entrega](README_ENTREGA.md).

## Autor

Royer Zamora Sarayse — Ingeniería Informática y Sistemas, UNAMBA.

[GitHub: Saenzwee](https://github.com/Saenzwee)
