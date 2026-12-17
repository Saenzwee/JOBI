import { FormControl, FormGroup, Validators } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import {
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
});
