import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Login } from './login';
import { AuthService } from '../../../../core/services/auth.service';
import { NEVER } from 'rxjs';
import { vi } from 'vitest';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
  it.each(['', ' usuario@example.com', 'usuario@example.com ', 'usuario', 'a'.repeat(64) + '@' + 'b'.repeat(50) + '.' + 'c'.repeat(40)])(
    'should reject an invalid email without sending credentials %s', email => {
      const login = vi.spyOn(TestBed.inject(AuthService), 'login').mockReturnValue(NEVER);
      component.form.setValue({ email, password: 'Clave123' });
      component.signIn();
      expect(component.form.controls.email.invalid).toBe(true);
      expect(component.form.controls.email.touched).toBe(true);
      expect(login).not.toHaveBeenCalled();
    }
  );

  it.each(['', '   ', 'a'.repeat(73), 'á'.repeat(37)])(
    'should reject empty, blank or oversized passwords %s', password => {
      const login = vi.spyOn(TestBed.inject(AuthService), 'login').mockReturnValue(NEVER);
      component.form.setValue({ email: 'usuario@example.com', password });
      component.signIn();
      expect(component.form.controls.password.invalid).toBe(true);
      expect(login).not.toHaveBeenCalled();
    }
  );

  it.each(['Clave123', ' Clave123 ', 'a'.repeat(72), 'legado'])(
    'should preserve a valid literal password %s', password => {
      const login = vi.spyOn(TestBed.inject(AuthService), 'login').mockReturnValue(NEVER);
      const credentials = { email: 'usuario@example.com', password };
      component.form.setValue(credentials);
      component.signIn();
      expect(login).toHaveBeenCalledWith(credentials);
    }
  );

  it('should display validation feedback for a blank password', () => {
    component.form.setValue({ email: 'usuario@example.com', password: '   ' });
    component.signIn();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#password-error')?.textContent).toContain('solo espacios');
    expect(fixture.nativeElement.querySelector('#password')?.getAttribute('aria-invalid')).toBe('true');
  });
});

