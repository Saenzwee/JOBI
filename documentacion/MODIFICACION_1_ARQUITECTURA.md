# Modificación 1 — Arquitectura por capas

## Flujo establecido
`Controller → Service → Business → Repository → Entity / MySQL`

- **Controller:** recibe solicitudes HTTP, valida la entrada con DTO y construye respuestas.
- **Service:** punto de coordinación de casos de uso. No contiene reglas duplicadas; delega en Business.
- **Business:** mantiene las reglas de negocio y coordina repositorios.
- **Repository:** interfaces Spring Data JPA para persistencia.
- **Entity:** modelo persistente.
- **DTO:** contratos de entrada y salida de la API.

## Cambios realizados en esta iteración
- Se incorporó `@Component` a las clases `Business*` para que Spring las gestione como beans.
- Se sustituyeron las clases `*Service` que heredaban de `Business*` por fachadas que usan composición (`private final Business* business`).
- Cada Service expone métodos delegados a Business.
- Los controladores conservan la inyección de Service y sus campos ahora usan nombres de variable terminados en `Service`.
- Se mantienen los repositorios, entidades, DTO, endpoints y reglas existentes.

## Alcance y limitaciones
Esta modificación corrige la herencia artificial y establece la cadena de dependencias solicitada. Las reglas existentes permanecen en Business; el Service es una capa de coordinación. La arquitectura todavía puede evolucionar para mover orquestaciones de varios procesos a Service cuando se implementen nuevas funcionalidades.

## Verificación
Se realizó una revisión estática de los archivos Java y de las referencias Controller → Service → Business. No se certificó compilación Maven ni pruebas de integración en esta sesión. Antes de continuar con la modificación 2, ejecutar `mvn test` con la versión de Java requerida por `pom.xml` y resolver cualquier error que aparezca.
