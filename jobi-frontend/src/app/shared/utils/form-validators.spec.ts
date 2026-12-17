import { FormControl, FormGroup, Validators } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import {
  cvFileError,
  deadlineDate,
  isoDate,
  isSalaryBound,
  localDate,
  moneyAmount,
  noEdgeWhitespace,
  nonBlankPassword,
  passwordMaxBytes,
  passwordsMatch,
  personName,
  phoneNumber
} from './form-validators';

describe('Form validators', () => {
  it.each(['', 'Abancay', 'Juan Carlos', 'Java y Angular'])(
    'allows text without edge whitespace: %s',
    value => expect(noEdgeWhitespace(new FormControl(value))).toBeNull()
  );

  it.each([' Abancay', 'Abancay ', '   ', '\tAbancay', 'texto\n'])(
    'rejects edge whitespace: %s',
    value => expect(noEdgeWhitespace(new FormControl(value))).toEqual({ edgeWhitespace: true })
  );

  it.each(['José', 'María Elena', 'Ñahui', 'Ana-María', "O'Connor", 'D’Angelo', 'Jose\u0301'])(
    'allows a valid name: %s',
    value => expect(personName(new FormControl(value))).toBeNull()
  );

  it.each([' Carlos', 'Carlos ', 'Carlos1', 'J@ne', '   ', 'Ana\tMaría', '-Ana', 'Ana-'])(
    'rejects an invalid name: %s',
    value => expect(personName(new FormControl(value))).toEqual({ pattern: true })
  );

  it('leaves the required check to Validators.required', () => {
    const control = new FormControl('', [Validators.required, personName]);
    expect(control.hasError('required')).toBe(true);
    expect(personName(new FormControl(''))).toBeNull();
  });

  it.each(['', '1234567', '987654321', '+51 987654321', '(083) 123456', '987-654-321', '1'.repeat(15)])(
    'allows an optional or valid phone: %s',
    value => expect(phoneNumber(new FormControl(value))).toBeNull()
  );

  it.each(['123456', '1'.repeat(16), 'ABC1234', '+++++++', '       ', '987654321 ', ' 987654321', '987--654-321', '(083 123456', '1'.repeat(21)])(
    'rejects an invalid phone: %s',
    value => expect(phoneNumber(new FormControl(value))).toEqual({ pattern: true })
  );

  it.each(['', 'Password123', ' Password123 '])(
    'allows a nonblank password or defers the required check: %s',
    value => expect(nonBlankPassword(new FormControl(value))).toBeNull()
  );

  it('rejects a password containing only whitespace', () => {
    expect(nonBlankPassword(new FormControl('        '))).toEqual({ blankPassword: true });
  });

  it.each(['A'.repeat(72), 'á'.repeat(36)])(
    'allows exactly 72 bytes',
    value => expect(passwordMaxBytes(new FormControl(value))).toBeNull()
  );

  it.each(['A'.repeat(73), 'á'.repeat(37)])(
    'rejects more than 72 bytes',
    value => expect(passwordMaxBytes(new FormControl(value))).toEqual({ passwordTooLong: true })
  );

  it('validates matching passwords without trimming them', () => {
    const form = new FormGroup({
      password: new FormControl(' Password123 '),
      confirmPassword: new FormControl(' Password123 ')
    }, { validators: passwordsMatch });
    expect(form.valid).toBe(true);
    form.controls.confirmPassword.setValue('Password123');
    expect(form.hasError('passwordsDoNotMatch')).toBe(true);
  });

  it.each(['', null, '0.01', '1500.50', '99999999.99', 1250.5])(
    'allows a valid or optional monetary amount %s',
    value => expect(moneyAmount(new FormControl(value))).toBeNull()
  );

  it.each(['0', '-1', '0.001', '100000000', '1e3', 'ABC', ' 1500', '1500 ',
    '1500\n', '1,50', '1500.999', NaN, Infinity, {}])(
    'rejects an invalid monetary amount %s',
    value => expect(moneyAmount(new FormControl(value))).toEqual({ moneyAmount: true })
  );

  it('formats a date using its local calendar fields', () => {
    expect(localDate(new Date(2026, 11, 17, 23, 59))).toBe('2026-12-17');
    expect(localDate(new Date(2027, 0, 2))).toBe('2027-01-02');
  });

  it.each(['', null, '2024-02-29', '2027-01-15', '2026-12-31'])(
    'allows a valid or optional ISO date %s',
    value => expect(isoDate(new FormControl(value))).toBeNull()
  );

  it.each(['2023-02-29', '2026-02-30', '2026-13-01', '2026-01-00',
    '17/12/2026', ' 2026-12-17', '2026-12-17\n', '0000-01-01', 20261217])(
    'rejects an invalid ISO date %s',
    value => expect(isoDate(new FormControl(value))).toEqual({ invalidDate: true })
  );

  it('accepts today, the future and an empty optional date', () => {
    for (const value of ['', '2026-12-17', '2026-12-18']) {
      expect(deadlineDate(new FormControl(value), null, '2026-12-17')).toBeNull();
    }
  });

  it('rejects a new deadline in the past', () => {
    expect(deadlineDate(new FormControl('2026-12-16'), null, '2026-12-17')).toEqual({ pastDate: true });
  });

  it('preserves an unchanged prior deadline, but rejects a different past date', () => {
    expect(deadlineDate(new FormControl('2026-12-01'), '2026-12-01', '2026-12-17')).toBeNull();
    expect(deadlineDate(new FormControl('2026-12-02'), '2026-12-01', '2026-12-17')).toEqual({ pastDate: true });
  });

  it('rejects an invalid date even if it matches the existing value', () => {
    expect(deadlineDate(new FormControl('2026-02-30'), '2026-02-30', '2026-12-17')).toEqual({ invalidDate: true });
  });

  it.each(['', null, 0, '0.00', 1500.5, '99999999.99'])(
    'allows optional, zero or valid salary bounds %s',
    value => expect(isSalaryBound(value)).toBe(true)
  );

  it.each([-1, Infinity, NaN, '1e3', '123.456', '100000000', ' 1500', '1500 ', '1500,50', 'abc'])(
    'rejects an invalid salary bound %s',
    value => expect(isSalaryBound(value)).toBe(false)
  );

  it('rejects empty, oversized and incompatible CV files', () => {
    expect(cvFileError(new File([], 'cv.pdf', { type: 'application/pdf' }))).toBe('El CV no puede estar vacío.');
    expect(cvFileError(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'cv.pdf', { type: 'application/pdf' }))).toBe('El CV no puede superar los 5 MiB.');
    expect(cvFileError(new File(['document'], 'cv.exe', { type: 'application/pdf' }))).toBe('Adjunta un archivo PDF válido.');
    expect(cvFileError(new File(['document'], 'cv.pdf', { type: 'image/png' }))).toBe('Adjunta un archivo PDF válido.');
  });

  it('allows a PDF filename with uppercase extension, optional MIME and the size limit', () => {
    expect(cvFileError(new File(['%PDF-1.7'], 'CV.PDF', { type: 'application/pdf' }))).toBe('');
    expect(cvFileError(new File(['%PDF-1.7'], 'cv.pdf'))).toBe('');
    expect(cvFileError(new File([new Uint8Array(5 * 1024 * 1024)], 'cv.pdf', { type: 'application/pdf' }))).toBe('');
  });
});
