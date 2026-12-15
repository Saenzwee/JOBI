import { HttpErrorResponse } from '@angular/common/http';

const MENSAJE_GENERICO =
  'Ocurrió un error inesperado. Inténtalo nuevamente.';

const MENSAJES_POR_ESTADO: Record<number, string> = {
  0: 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo nuevamente.',
  400: 'Revisa los datos ingresados.',
  401: 'Tu sesión expiró. Inicia sesión nuevamente.',
  403: 'No tienes permiso para realizar esta acción.',
  404: 'No se encontró el recurso solicitado.',
  409: 'La operación no se pudo completar porque entra en conflicto con el estado actual.',
  413: 'El archivo supera el tamaño permitido (5 MB).'
};

export function getApiErrorMessage(
  error: unknown,
  fallback: string = MENSAJE_GENERICO
): string {
  if (!(error instanceof HttpErrorResponse)) {
    return fallback;
  }

  if (error.status >= 500) {
    return fallback;
  }

  const serverMessage = readServerMessage(error);

  if (serverMessage) {
    return error.status === 400
      ? cleanValidationMessage(serverMessage)
      : serverMessage;
  }

  return MENSAJES_POR_ESTADO[error.status] ?? fallback;
}

function readServerMessage(error: HttpErrorResponse): string | null {
  const body: unknown = error.error;

  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const message = (body as { message?: unknown }).message;

  if (typeof message !== 'string') {
    return null;
  }

  const trimmed = message.trim();

  return trimmed.length > 0 ? trimmed : null;
}

function cleanValidationMessage(message: string): string {
  return message
    .split(';')
    .map(part => part.trim().replace(/^[A-Za-z][\w.\[\]]*:\s+/, ''))
    .filter(part => part.length > 0)
    .join('. ')
    .replace(/(?<!\.)\.+$/, '') + '.';
}