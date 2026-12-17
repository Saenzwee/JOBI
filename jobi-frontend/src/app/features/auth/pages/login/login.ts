import { Component, inject, signal } from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  Router,
  RouterLink,
  ActivatedRoute
} from '@angular/router';

import { AuthService } from '../../../../core/services/auth.service';
import { noEdgeWhitespace, nonBlankPassword, passwordMaxBytes } from '../../../../shared/utils/form-validators';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink
  ],
  templateUrl: './login.html',
})
export class Login {

  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly showPassword = signal(false);

  readonly form = this.fb.nonNullable.group({

    email: [
      '',
      [
        Validators.required,
        Validators.email,
        Validators.maxLength(150),
        noEdgeWhitespace
      ]
    ],

    password: [
      '',
      [
        Validators.required,
        nonBlankPassword,
        passwordMaxBytes
      ]
    ]

  });

  // MOSTRAR U OCULTAR CONTRASEÑA
  togglePassword(): void {

    this.showPassword.update(value => !value);

  }

  // INICIAR SESIÓN
  signIn(): void {

    if (this.loading()) {
      return;
    }

    if (this.form.invalid) {

      this.form.markAllAsTouched();
      return;

    }

    this.loading.set(true);
    this.error.set('');

    const credentials = this.form.getRawValue();

    this.authService.login(credentials).subscribe({

      next: () => {

        this.loading.set(false);

        const returnUrl =
          this.route.snapshot.queryParamMap.get('returnUrl');

        if (
          returnUrl &&
          returnUrl.startsWith('/') &&
          !returnUrl.startsWith('//') &&
          !returnUrl.includes('\\')
        ) {

          void this.router.navigateByUrl(returnUrl);

        } else {

          void this.router.navigate(
            this.authService.hasRole('ADMIN')
              ? ['/admin/dashboard']
              : ['/']
          );

        }

      },

      error: (err) => {

        this.loading.set(false);

        if (err.status === 401) {

          this.error.set(
            'El correo o la contraseña son incorrectos.'
          );

        } else if (err.status === 0) {

          this.error.set(
            'No se pudo conectar con el servidor.'
          );

        } else if (err.status === 403) {

          this.error.set(
            'No tienes permiso para acceder.'
          );

        } else {

          this.error.set(
            'Ocurrió un error. Inténtalo nuevamente.'
          );

        }

      }

    });

  }

}