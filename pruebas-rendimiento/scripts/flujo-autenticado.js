
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const TOKEN = __ENV.JOBI_TOKEN;
const USER_ID = Number(__ENV.JOBI_USER_ID);
const USUARIOS = Number(__ENV.USUARIOS || 1);
const DURACION = __ENV.DURACION || '30s';

if (!TOKEN || !Number.isInteger(USER_ID) || USER_ID <= 0) {
    throw new Error('Falta configurar la sesion de JOBI');
}

export const options = {
    scenarios: {
        flujo_trabajador: {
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
        'avg', 'min', 'med', 'max',
        'p(90)', 'p(95)', 'p(99)'
    ]
};

const HEADERS = {
    Authorization: `Bearer ${TOKEN}`,
    Accept: 'application/json'
};

function consultar(ruta, nombre, validarDatos) {

    const respuesta = http.get(
        `${BASE_URL}${ruta}`,
        {
            headers: HEADERS,
            tags: {
                name: nombre
            }
        }
    );

    check(respuesta, {
        [`${nombre}: HTTP 200`]:
            r => r.status === 200,

        [`${nombre}: tiempo menor o igual a 3 segundos`]:
            r => r.status === 200 &&
                 r.timings.duration <= 3000,

        [`${nombre}: datos validos`]: r => {
            try {
                return r.status === 200 &&
                    validarDatos(r.json());
            } catch {
                return false;
            }
        }
    });
}

export default function () {

    consultar(
        '/api/users/me',
        'Usuario autenticado',
        datos =>
            datos.id === USER_ID &&
            datos.active === true &&
            Array.isArray(datos.roles) &&
            datos.roles.includes('TRABAJADOR')
    );

    consultar(
        '/api/worker-profiles/me',
        'Perfil profesional',
        datos => datos.userId === USER_ID
    );

    consultar(
        '/api/applications/me',
        'Mis postulaciones',
        datos =>
            Array.isArray(datos) &&
            datos.every(
                postulacion => postulacion.workerId === USER_ID
            )
    );

    consultar(
        '/api/contratos/me/worker',
        'Mis contratos',
        datos =>
            Array.isArray(datos) &&
            datos.every(
                contrato => contrato.workerId === USER_ID
            )
    );

    consultar(
        '/api/job-offers/active',
        'Ofertas activas',
        datos =>
            Array.isArray(datos) &&
            datos.length > 0 &&
            datos.every(
                oferta => oferta.status === 'ACTIVA'
            )
    );

    sleep(1);
}
