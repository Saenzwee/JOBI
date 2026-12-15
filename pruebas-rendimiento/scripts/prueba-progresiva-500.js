
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export const options = {
    scenarios: {
        carga_progresiva: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '30s', target: 50 },
                { duration: '30s', target: 100 },
                { duration: '30s', target: 150 },
                { duration: '30s', target: 200 },
                { duration: '30s', target: 250 },
                { duration: '30s', target: 300 },
                { duration: '30s', target: 350 },
                { duration: '30s', target: 400 },
                { duration: '30s', target: 450 },
                { duration: '30s', target: 500 },
                { duration: '90s', target: 500 },
                { duration: '30s', target: 0 }
            ],
            gracefulRampDown: '30s',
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
        'avg', 'min', 'med', 'max',
        'p(90)', 'p(95)', 'p(99)'
    ]
};

export default function () {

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
            r => r.status === 200,

        'Ofertas: tiempo menor o igual a 3 segundos':
            r => r.status === 200 &&
                 r.timings.duration <= 3000,

        'Ofertas: listado valido': r => {
            try {
                const datos = r.json();

                return Array.isArray(datos) &&
                    datos.length > 0 &&
                    datos.every(
                        oferta => oferta.status === 'ACTIVA'
                    );
            } catch {
                return false;
            }
        }
    });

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
            r => r.status === 200,

        'Detalle: tiempo menor o igual a 3 segundos':
            r => r.status === 200 &&
                 r.timings.duration <= 3000,

        'Detalle: oferta correcta': r => {
            try {
                return r.json().id === 1;
            } catch {
                return false;
            }
        }
    });

    sleep(1);
}
