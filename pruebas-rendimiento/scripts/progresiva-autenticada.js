
import flujoTrabajador, {
    options as opcionesBase
} from './flujo-autenticado.js';

export const options = {
    ...opcionesBase,

    scenarios: {
        carga_progresiva_autenticada: {
            executor: 'ramping-vus',
            startVUs: 0,

            stages: [
                { duration: '30s', target: 25 },
                { duration: '30s', target: 50 },
                { duration: '30s', target: 75 },
                { duration: '30s', target: 100 },
                { duration: '30s', target: 125 },
                { duration: '30s', target: 150 },
                { duration: '90s', target: 150 },
                { duration: '30s', target: 0 }
            ],

            gracefulRampDown: '30s',
            gracefulStop: '30s'
        }
    }
};

export default function () {
    flujoTrabajador();
}
