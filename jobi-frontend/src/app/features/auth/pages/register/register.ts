import { ActionConfirmation } from '../../../../shared/components/action-confirmation/action-confirmation';
import { ConfirmationAction } from '../../../../shared/components/action-confirmation/confirmation-action';
import { Component, inject, signal } from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Router, RouterLink } from '@angular/router';
import { getApiErrorMessage } from '../../../../core/utils/api-error';
import { AuthService } from '../../../../core/services/auth.service';
import { RegisterRequest } from '../../../../core/models/auth.model';
import {
  nonBlankPassword,
  passwordMaxBytes,
  passwordsMatch,
  personName,
  phoneNumber
} from '../../../../shared/utils/form-validators';

@Component({
  selector: 'app-register',
  imports: [
    ActionConfirmation,
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './register.html',
})
export class Register {
  readonly confirmation = new ConfirmationAction();


  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly success = signal(false);

  readonly showPassword = signal(false);
  readonly showConfirmation = signal(false);

  readonly form = this.fb.nonNullable.group({

    name: [
      '',
      [
        Validators.required,
        Validators.maxLength(100),
        personName
      ]
    ],

    lastName: [
      '',
      [
        Validators.required,
        Validators.maxLength(100),
        personName
      ]
    ],

    email: [
      '',
      [
        Validators.required,
        Validators.email,
        Validators.maxLength(150)
      ]
    ],

    phone: [
      '',
      [
        phoneNumber
      ]
    ],

    accountType: this.fb.nonNullable.control<RegisterRequest['accountType']>(
      'TRABAJADOR',
      Validators.required
    ),

    password: [
      '',
      [
        Validators.required,
        Validators.minLength(8),
        nonBlankPassword,
        passwordMaxBytes
      ]
    ],

    confirmPassword: [
      '',
      Validators.required
    ]

  }, {
    validators: passwordsMatch
  });

  // MOSTRAR U OCULTAR CONTRASEÑA
  togglePassword(): void {

    this.showPassword.update(value => !value);

  }

  // MOSTRAR U OCULTAR CONFIRMACIÓN
  toggleConfirmation(): void {

    this.showConfirmation.update(value => !value);

  }

  // REGISTRAR USUARIO
  registerUser(): void {

    if (this.loading() || this.success()) {
      return;
    }

    if (this.form.invalid) {

      this.form.markAllAsTouched();
      return;

    }

    const data = this.form.getRawValue();

    const request: RegisterRequest = {

      firstName: data.name.trim(),
      lastName: data.lastName.trim(),
      email: data.email.trim(),
      phone: data.phone.trim() || undefined,
      password: data.password,
      accountType: data.accountType

    };

    this.confirmation.request({
      title: '¿Crear tu cuenta?',
      message: 'Confirma tus datos para registrarte en JOBI.',
      detail: `${request.firstName} ${request.lastName}\n${request.email}`,
      confirmLabel: 'Crear cuenta'
    }, () => {
      if (this.loading() || this.success()) return;
      this.loading.set(true);
      this.error.set('');

      this.authService.register(request).subscribe({

        next: () => {

          this.loading.set(false);
          this.success.set(true);
          this.form.reset();

        },

        error: (err) => {

          this.loading.set(false);

          if (err.status === 409) {

            this.error.set(
              'El correo electrónico ya se encuentra registrado.'
            );

          } else if (err.status === 400) {

            this.error.set(
              getApiErrorMessage(err,'Verifica los datos ingresados.')
            );

          } else if (err.status === 0) {

            this.error.set(
              'No se pudo conectar con el servidor.'
            );

          } else {

            this.error.set(
              'No se pudo crear la cuenta. Inténtalo nuevamente.'
            );

          }

        }

      });
    });
  }

  goToLogin(): void {

    void this.router.navigate(['/login']);

  }

}