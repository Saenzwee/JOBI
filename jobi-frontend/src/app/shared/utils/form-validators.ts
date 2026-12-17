import type { AbstractControl, ValidationErrors } from '@angular/forms';

const namePattern = /^\p{L}[\p{L}\p{M}]*(?:[ '’\-]\p{L}[\p{L}\p{M}]*)*$/u;
const phonePattern = /^\+?(?:[0-9]+|\([0-9]+\))(?:[ -](?:[0-9]+|\([0-9]+\)))*$/;

/** Admite campos opcionales vacíos, pero no espacios en sus extremos. */
export function noEdgeWhitespace(control: AbstractControl): ValidationErrors | null {
  const value = control.value;

  return typeof value === 'string' && value !== value.trim()
    ? { edgeWhitespace: true }
    : null;
}

/** Admite nombres compuestos, tildes, apóstrofos y guiones. */
export function personName(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (value === null || value === undefined || value === '') return null;

  return typeof value === 'string'
    && value === value.trim()
    && namePattern.test(value)
    ? null
    : { pattern: true };
}

/** Teléfono opcional: 7 a 15 dígitos, máximo 20 caracteres con formato. */
export function phoneNumber(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (value === null || value === undefined || value === '') return null;

  if (typeof value !== 'string' || value.length > 20
      || value !== value.trim() || !phonePattern.test(value)) {
    return { pattern: true };
  }

  const digits = value.replace(/[^0-9]/g, '').length;
  return digits >= 7 && digits <= 15 ? null : { pattern: true };
}

/** Rechaza contraseñas compuestas solo por espacios; conserva su valor literal. */
export function nonBlankPassword(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  return typeof value === 'string' && value.length > 0 && value.trim() === ''
    ? { blankPassword: true }
    : null;
}

/** BCrypt admite como máximo 72 bytes, no necesariamente 72 caracteres. */
export function passwordMaxBytes(control: AbstractControl): ValidationErrors | null {
  const bytes = new TextEncoder().encode(control.value ?? '').length;
  return bytes > 72 ? { passwordTooLong: true } : null;
}

export function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  return control.get('password')?.value === control.get('confirmPassword')?.value
    ? null
    : { passwordsDoNotMatch: true };
}

/** Un importe monetario admite hasta 8 enteros y 2 decimales. */
function isMoneyValue(value: unknown, allowZero: boolean): boolean {
  if (value === null || value === undefined || value === '') return true;
  if (typeof value !== 'string' && typeof value !== 'number') return false;

  const text = String(value);
  return text === text.trim()
    && /^[0-9]{1,8}(\.[0-9]{1,2})?$/.test(text)
    && Number(text) >= (allowZero ? 0 : 0.01)
    && Number(text) <= 99999999.99;
}

/** Valida un importe opcional estrictamente positivo. */
export function moneyAmount(control: AbstractControl): ValidationErrors | null {
  return isMoneyValue(control.value, false) ? null : { moneyAmount: true };
}

/** En filtros salariales, cero es un límite válido. */
export function isSalaryBound(value: unknown): boolean {
  return isMoneyValue(value, true);
}

/** Comprueba los metadatos del CV. El servidor verifica su contenido PDF. */
export function cvFileError(file: File): string {
  if (file.size > 5 * 1024 * 1024) return 'El CV no puede superar los 5 MiB.';
  if (file.size === 0) return 'El CV no puede estar vacío.';
  if (!file.name.toLowerCase().endsWith('.pdf')
      || (file.type && file.type !== 'application/pdf')) {
    return 'Adjunta un archivo PDF válido.';
  }
  return '';
}

/** Fecha local en formato YYYY-MM-DD, sin convertir el día a UTC. */
export function localDate(date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Valida fechas reales del calendario, o un valor opcional vacío. */
export function isoDate(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (value === null || value === undefined || value === '') return null;

  if (typeof value !== 'string' || value !== value.trim()
      || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)
      || value.startsWith('0000-')) {
    return { invalidDate: true };
  }

  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
    ? null
    : { invalidDate: true };
}

/** Al editar, permite mantener la fecha existente aunque ya haya pasado. */
export function deadlineDate(
  control: AbstractControl,
  existingDate: string | null = null,
  today = localDate()
): ValidationErrors | null {
  const invalid = isoDate(control);
  if (invalid) return invalid;

  const value = control.value;
  return value && value !== existingDate && value < today
    ? { pastDate: true }
    : null;
}
