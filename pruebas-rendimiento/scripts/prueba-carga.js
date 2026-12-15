
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const USUARIOS = Number(__ENV.USUARIOS || 10);
const DURACION = __ENV.DURACION || '1m';

export const options = {
    scenarios: {
        carga_concurrente: {
            executor: 'constant-vus',
            vus: USUARIOS,
            duration: DURACION,
            gracefulStop: '30s'
        }
    },

    thresholds: {
        http_req_duration: [
            'max<=3000',
            'p(95)<=3000'
        ],
        http_req_failed: ['rate==0'],
        checks: ['rate==1']
    },

    summaryTrendStats: [
        'avg',
        'min',
        'med',
        'max',
        'p(90)',
        'p(95)',
        'p(99)'
    ]
};

export default function () {

    // 1. Consultar las ofertas laborales activas
    const ofertas = http.get(
        `${BASE_URL}/api/job-offers/active`,
        {
            tags: {
                name: 'Consultar ofertas activas'
            }
        }
    );

    check(ofertas, {
        'Ofertas: respuesta HTTP 200':
            (r) => r.status === 200,

        'Ofertas: tiempo menor o igual a 3 segundos':
            (r) => r.timings.duration <= 3000,

        'Ofertas: listado valido':
            (r) => {
                try {
                    const datos = r.json();

                    return Array.isArray(datos)
                        && datos.length > 0
                        && datos.every(
                            oferta => oferta.status === 'ACTIVA'
                        );
                } catch {
                    return false;
                }
            }
    });

    // 2. Consultar el detalle de una oferta laboral
    const detalle = http.get(
        `${BASE_URL}/api/job-offers/1`,
        {
            tags: {
                name: 'Consultar detalle de oferta'
            }
        }
    );

    check(detalle, {
        'Detalle: respuesta HTTP 200':
            (r) => r.status === 200,

        'Detalle: tiempo menor o igual a 3 segundos':
            (r) => r.timings.duration <= 3000,

        'Detalle: oferta correcta':
            (r) => {
                try {
                    return r.json().id === 1;
                } catch {
                    return false;
                }
            }
    });

    // Simular la espera entre consultas del usuario
    sleep(1);
}
