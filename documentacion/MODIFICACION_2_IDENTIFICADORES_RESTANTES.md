# Modificación 2 — Identificadores internos restantes

## Cambios de esta iteración
- Se tradujeron nombres de métodos auxiliares que quedaban en español en las clases Business.
- Se tradujeron nombres de variables de repositorios y servicios en backend.
- Se tradujeron variables de estado de componentes Angular, por ejemplo carga/errores de postulaciones y contratos, filtros y datos de ofertas/perfiles.
- Se actualizaron de forma coordinada las referencias a esos identificadores en Java, TypeScript y plantillas HTML.

## Revisión estática
- No se detectaron declaraciones de métodos Java/TypeScript con los patrones españoles auditados.
- No se detectaron declaraciones de variables comunes con esos patrones en los archivos Java/TypeScript auditados.

## Pendiente
Esta auditoría no garantiza que cada identificador del proyecto esté en inglés: pueden quedar nombres de clases auxiliares, literales, comentarios, etiquetas visibles, valores de enum o nombres de archivos. Los textos visibles al usuario deben seguir en español; los valores de negocio existentes (por ejemplo roles y estados) se conservan para no alterar la lógica ni los datos. No se ejecutó compilación Maven ni Angular en esta sesión.
