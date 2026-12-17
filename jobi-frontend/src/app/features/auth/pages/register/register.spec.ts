import { of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Register } from './register';

describe('Registro', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it.each([' Carlos', 'Carlos ', 'Carlos1', 'Ana@', '   '])(
    'should reject invalid name %s',
    name => {
      component.form.controls.name.setValue(name);
      expect(component.form.controls.name.invalid).toBe(true);
    }
  );

  it.each(['María José', 'Ana-María', 'Ñahui', 'D’Angelo'])(
    'should accept valid name %s',
    name => {
      component.form.controls.name.setValue(name);
      expect(component.form.controls.name.valid).toBe(true);
    }
  );

  it.each(['123456', '987ABC321', ' 987654321', '-------', '1'.repeat(16)])(
    'should reject invalid phone %s',
    phone => {
      component.form.controls.phone.setValue(phone);
      expect(component.form.controls.phone.invalid).toBe(true);
    }
  );

  it.each(['', '987654321', '+51 987654321', '(083) 123456'])(
    'should accept optional or correctly formatted phone %s',
    phone => {
      component.form.controls.phone.setValue(phone);
      expect(component.form.controls.phone.valid).toBe(true);
    }
  );

  it('should reject a whitespace-only password', () => {
    component.form.controls.password.setValue('        ');
    expect(component.form.controls.password.hasError('blankPassword')).toBe(true);
  });

  it('should reject a password exceeding 72 UTF-8 bytes', () => {
    component.form.controls.password.setValue('á'.repeat(37));
    expect(component.form.controls.password.hasError('passwordTooLong')).toBe(true);
  });

  it('should wait for confirmation before registration and preserve inputs on cancellation', () => {
    const register = vi.spyOn(TestBed.inject(AuthService), 'register').mockReturnValue(of({
      id: 1, firstName: 'Rosa', lastName: 'Quispe', email: 'rosa@example.com',
      phone: null, active: true, registeredAt: '2026-12-17', roles: ['TRABAJADOR' as const]
    }));
    component.form.patchValue({
      name: 'Rosa', lastName: 'Quispe', email: 'rosa@example.com',
      password: 'Password123', confirmPassword: 'Password123'
    });
    component.registerUser();
    expect(register).not.toHaveBeenCalled();
    expect(component.confirmation.prompt()?.title).toBe('¿Crear tu cuenta?');
    expect(component.confirmation.prompt()?.detail).not.toContain('Password123');
    component.confirmation.cancel();
    expect(component.form.controls.email.value).toBe('rosa@example.com');
    expect(register).not.toHaveBeenCalled();
    component.registerUser();
    component.confirmation.confirm();
    component.confirmation.confirm();
    expect(register).toHaveBeenCalledTimes(1);
    expect(component.success()).toBe(true);
  });

});

