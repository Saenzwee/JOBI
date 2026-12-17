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
