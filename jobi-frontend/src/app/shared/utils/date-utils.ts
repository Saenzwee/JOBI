export function formatPeruvianDate(
  value: Date,
  invalidMessage = 'Fecha no disponible',
  month: 'short' | 'long' = 'short'
): string {
  if (Number.isNaN(value.getTime())) {
    return invalidMessage;
  }

  return new Intl.DateTimeFormat('es-PE', {
    day: 'numeric',
    month,
    year: 'numeric'
  }).format(value);
}