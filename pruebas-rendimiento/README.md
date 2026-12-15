# JOBI — Pruebas de rendimiento con Grafana K6

## 1. Objetivo
Evaluar la concurrencia de las consultas de la API REST de JOBI bajo un límite de 3000 ms por solicitud, sin errores HTTP y con todas las validaciones exitosas.

## 2. Entorno de evaluación
- Fecha: 15 de diciembre de 2026.
- Equipo: ASUS TUF Gaming F16 FX607VJ, Intel Core 5 210H (8 núcleos, 12 procesadores lógicos), 15.64 GiB de RAM reportada.
- Windows 11 Pro, versión 10.0.26300, 64 bits.
- K6 v2.4.0, commit dd9395906d, windows/amd64.
- Backend Spring Boot 4.2.0, MySQL 8.4.11, API local http://localhost:8080.
- Rama main, commit de referencia 2be9655.

## 3. Metodología
Se ejecutaron escenarios de carga constante, progresiva y estabilidad. Cada iteración incluye una pausa de un segundo. El flujo público consulta dos endpoints; el autenticado consulta cinco. Se comprueban estado HTTP, contenido y duración. Los usuarios virtuales no equivalen necesariamente a solicitudes simultáneas.

Umbrales: `http_req_duration: max<=3000, p(95)<=3000`; `http_req_failed: rate==0`; `checks: rate==1`.

### Endpoints públicos
- GET /api/job-offers/active
- GET /api/job-offers/1

### Flujo autenticado del trabajador
- GET /api/users/me
- GET /api/worker-profiles/me
- GET /api/applications/me
- GET /api/contratos/me/worker
- GET /api/job-offers/active

## 4. Resultados públicos
Tiempos en milisegundos; máximo y percentiles según precisión de la salida de K6. Los resultados progresivos incluyen todas las etapas.

| Escenario | VUs máximos | Duración programada | Promedio | P95 | Máximo | Solicitudes | Errores HTTP | Estado |
|---|---:|---|---:|---:|---:|---:|---:|---|
| Smoke | 1 | 30 s | 20.71 | 36.72 | 89.68 | 58 | 0 | Aprobado |
| Constante | 10 | 1 min | 10.4 | 30.28 | 178.54 | 1180 | 0 | Aprobado |
| Constante | 25 | 1 min | 7.85 | 16.95 | 127.74 | 2970 | 0 | Aprobado |
| Constante | 50 | 1 min | 7.39 | 15.89 | 114.75 | 5998 | 0 | Aprobado |
| Constante | 100 | 1 min | 10.73 | 32.73 | 224.85 | 11834 | 0 | Aprobado |
| Constante | 125 | 1 min | 15.48 | 63.39 | 263.15 | 14560 | 0 | Aprobado |
| Constante | 130 | 1 min | 10.34 | 28.71 | 298.02 | 15374 | 16 | No aprobado |
| Constante | 135 | 1 min | 12.41 | 42.7 | 278.62 | 15936 | 25 | No aprobado |
| Constante | 150 | 1 min | 15.64 | 60.11 | 604.63 | 17350 | 37 | No aprobado |
| Constante | 200 | 1 min | 17.57 | 68.95 | 546.25 | 23030 | 131 | No aprobado |
| Reintento | 200 | 1 min | 21.34 | 94.25 | 596.45 | 22944 | 82 | No aprobado |
| Estabilidad constante | 125 | 5 min | 9.76 | 25.71 | 337.73 | 73360 | 15 | No aprobado |
| Progresiva | 200 | 4 min | 8.51 | 20.44 | 298.63 | 64900 | 0 | Aprobado |
| Progresiva | 300 | 5 min | 11.37 | 40.13 | 424.2 | 114462 | 0 | Aprobado |
| Progresiva | 350 | 5 min 30 s | 286.07 | 912.55 | 3760 | 93280 | 0 | No aprobado |
| Progresiva | 400 | 6 min | 353.94 | 1260 | 5300 | 105230 | 0 | No aprobado |
| Progresiva | 500 | 7 min | 587.33 | 1870 | 10980 | 117108 | 0 | No aprobado |
| Estabilidad progresiva | 300 | 8 min 30 s | 263.5 | 750.84 | 3540 | 149958 | 0 | No aprobado |
| Estabilidad progresiva | 250 | 8 min | 172.24 | 490.36 | 2260 | 139562 | 0 | Aprobado |

La mayor carga progresiva corta aprobada fue 300 VUs (90 s de meseta). La mayor carga sostenida aprobada fue 250 VUs (5 min de meseta). Los escenarios de arranque abrupto no fueron consistentemente exitosos: se observaron conexiones rechazadas. No se confirmó su causa.

## 5. Resultados autenticados

| Escenario | VUs máximos | Duración programada | Promedio | P95 | Máximo | Solicitudes | Errores HTTP | Estado |
|---|---:|---|---:|---:|---:|---:|---:|---|
| Smoke | 1 | 30 s | 52.56 | 154.4 | 457.56 | 120 | 0 | Aprobado |
| Constante | 10 | 1 min | 30.03 | 125.26 | 724.11 | 2610 | 0 | Aprobado |
| Constante | 25 | 1 min | 50.36 | 179.04 | 613.92 | 5980 | 0 | Aprobado |
| Constante | 50 | 1 min | 162.71 | 473.57 | 1650 | 7710 | 0 | Aprobado |
| Constante | 100 | 1 min | 418.61 | 862.96 | 2170 | 9895 | 0 | Aprobado |
| Progresiva | 150 | 5 min | 485.68 | 1370 | 5390 | 42665 | 0 | No aprobado |
| Progresiva | 125 | 4 min 30 s | 428.22 | 1200 | 3320 | 35855 | 0 | No aprobado |
| Estabilidad | 100 | 7 min 30 s | 348.8 | 913.31 | 4100 | 64605 | 0 | No aprobado |
| Estabilidad | 75 | 7 min | 29.9 | 106.22 | 1150 | 114805 | 0 | Aprobado |

Total autenticado: 284245 solicitudes, 852735 validaciones, 852547 exitosas, 188 incumplimientos de tiempo y cero errores HTTP.
La mayor carga constante corta aprobada fue 100 VUs durante un minuto. La mayor carga sostenida aprobada fue 75 VUs durante cinco minutos.

## 6. Reproducción
Desde la raíz del repositorio, con backend y MySQL activos y K6 instalado:

```powershell
k6 run --summary-export=".\pruebas-rendimiento\resultados\reproduccion-publica-250.json" .\pruebas-rendimiento\scripts\prueba-estabilidad-250.js
```

Para el escenario autenticado, obtener una sesión válida sin escribir credenciales en el repositorio:

```powershell
$correo = Read-Host "Correo del trabajador"
$clave = Read-Host "Contraseña" -AsSecureString
$body = @{email=$correo; password=[System.Net.NetworkCredential]::new('', $clave).Password} | ConvertTo-Json
try {
    $sesion = Invoke-RestMethod -Uri 'http://localhost:8080/api/auth/login' -Method Post -ContentType 'application/json' -Body $body -ErrorAction Stop
    $env:JOBI_TOKEN = $sesion.token
    $env:JOBI_USER_ID = [string]$sesion.userId
    k6 run --summary-export=".\pruebas-rendimiento\resultados\reproduccion-autenticada-75.json" .\pruebas-rendimiento\scripts\estabilidad-autenticada-75.js
} finally {
    Remove-Item Env:JOBI_TOKEN, Env:JOBI_USER_ID -ErrorAction SilentlyContinue
    Remove-Variable body, clave, sesion -ErrorAction SilentlyContinue
}
```

## 7. Evidencias
La carpeta `scripts/` contiene 14 scripts y `resultados/` contiene 28 exportaciones JSON originales. Conservar también los resultados no aprobados. Las tablas se elaboraron a partir de las salidas de consola comunicadas durante la evaluación; los JSON deben contrastarse antes de la entrega definitiva.

## 8. Conclusiones y limitaciones
En el entorno evaluado, JOBI aprobó escenarios de consultas públicas con 250 VUs y autenticadas con 75 VUs, ambos con cinco minutos de carga máxima sostenida. Los máximos de duración HTTP de las ejecuciones completas fueron 2.26 s y 1.15 s, respectivamente, con cero errores HTTP y 100 % de validaciones exitosas. No se ha determinado el límite exacto del sistema. Las métricas agregan incremento, meseta y descenso; no identifican la etapa de cada retraso. El flujo autenticado reutiliza una sola cuenta y no mide login concurrente ni escrituras. El tiempo HTTP no equivale al tiempo completo de navegación. No se dispone de mediciones verificadas de CPU/RAM durante los picos ni de diagnóstico causal de las variaciones entre ejecuciones. Los resultados locales no garantizan la capacidad en producción.
