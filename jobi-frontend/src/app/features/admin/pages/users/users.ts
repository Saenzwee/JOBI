import { ActionConfirmation } from '../../../../shared/components/action-confirmation/action-confirmation';
import { ConfirmationAction } from '../../../../shared/components/action-confirmation/confirmation-action';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  RegisterRequest,
  Role,
  User
} from '../../../../core/models/auth.model';

import { UserService } from '../../../../core/services/user.service';
import { getApiErrorMessage } from '../../../../core/utils/api-error';

import { normalizeText } from '../../../../shared/utils/text-utils';
import { formatPeruvianDate } from '../../../../shared/utils/date-utils';

import {
  nonBlankPassword,
  passwordMaxBytes,
  passwordsMatch,
  personName,
  phoneNumber
} from '../../../../shared/utils/form-validators';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [ActionConfirmation, ReactiveFormsModule],
  templateUrl: './users.html',
  styleUrl: '../../admin-pages.css'
})
export class AdminUsers implements OnInit {
  readonly confirmation = new ConfirmationAction();

  private readonly formBuilder = inject(FormBuilder);
  private readonly userService = inject(UserService);

  readonly users = signal<User[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly success = signal('');
  readonly searchText = signal('');
  readonly roleFilter = signal<Role | 'TODOS'>('TODOS');
  readonly selectedUser = signal<User | null>(null);
  readonly loadingUserDetail = signal(false);
  readonly detailError = signal('');
  readonly showCreate = signal(false);
  readonly creating = signal(false);
  readonly createError = signal('');
  readonly showPassword = signal(false);

  readonly createForm = this.formBuilder.nonNullable.group({
    firstName: ['', [
      Validators.required,
      Validators.maxLength(100),
      personName
    ]],
    lastName: ['', [
      Validators.required,
      Validators.maxLength(100),
      personName
    ]],
    email: ['', [
      Validators.required,
      Validators.email,
      Validators.maxLength(150)
    ]],
    phone: ['', [
      phoneNumber
    ]],
    accountType: this.formBuilder.nonNullable.control<
      RegisterRequest['accountType']
    >(
      'TRABAJADOR',
      Validators.required
    ),
    password: ['', [
      Validators.required,
      Validators.minLength(8),
      nonBlankPassword,
      passwordMaxBytes
    ]],
    confirmPassword: ['', Validators.required]
  }, {
    validators: passwordsMatch
  });

  readonly filteredUsers = computed(() => {
    const search = this.normalize(this.searchText());
    const role = this.roleFilter();

    return this.users().filter(user => {
      const matchesSearch = !search
        || this.normalize(
          `${user.firstName} ${user.lastName} ${user.email}`
        ).includes(search);

      const matchesRole =
        role === 'TODOS' || user.roles.includes(role);

      return matchesSearch && matchesRole;
    });
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');

    this.userService.getUsers().subscribe({
      next: users => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: error => {
        this.loading.set(false);

        this.error.set(
          error instanceof HttpErrorResponse && error.status === 403
            ? 'No tienes permiso para consultar los usuarios.'
            : 'No se pudieron cargar los usuarios. Inténtalo nuevamente.'
        );
      }
    });
  }

  openCreate(): void {
    this.createForm.reset();
    this.createError.set('');
    this.success.set('');
    this.showPassword.set(false);
    this.showCreate.set(true);
  }

  closeCreate(): void {
    if (this.creating()) {
      return;
    }

    this.confirmation.cancel();
    this.showCreate.set(false);
    this.createForm.reset();
    this.createError.set('');
  }

  togglePassword(): void {
    this.showPassword.update(value => !value);
  }

  generatePassword(): void {
    const chars =
      'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

    const values = crypto.getRandomValues(new Uint32Array(12));

    const password = Array.from(
      values,
      value => chars[value % chars.length]
    ).join('');

    this.createForm.patchValue({
      password,
      confirmPassword: password
    });

    this.showPassword.set(true);
  }

  createUser(): void {
    if (this.creating()) {
      return;
    }

    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    const values = this.createForm.getRawValue();

    const request: RegisterRequest = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      password: values.password,
      accountType: values.accountType,
      ...(values.phone.trim()
        ? { phone: values.phone.trim() }
        : {})
    };

    this.confirmation.request({
      title: '¿Crear usuario?',
      message: 'Se registrará una nueva cuenta con los datos ingresados.',
      detail: `${request.firstName} ${request.lastName}\n${request.email}`,
      confirmLabel: 'Crear usuario'
    }, () => {
      if (this.creating()) return;
      this.createError.set('');
      this.creating.set(true);

      this.userService.createUser(request).subscribe({
        next: user => {
          this.users.update(items => [user, ...items]);
          this.creating.set(false);
          this.closeCreate();

          this.success.set(
            `Se creó la cuenta de ${user.firstName} ${user.lastName}.`
          );
        },
        error: error => {
          this.createError.set(
            getApiErrorMessage(
              error,
              'No se pudo crear el usuario. Inténtalo nuevamente.'
            )
          );

          this.creating.set(false);
        }
      });
    });
  }

  setSearchText(value: string): void {
    this.searchText.set(value);
  }

  setRoleFilter(value: string): void {
    if (value === 'TODOS'
        || value === 'TRABAJADOR'
        || value === 'EMPLEADOR'
        || value === 'ADMIN') {
      this.roleFilter.set(value);
    }
  }

  viewUser(user: User): void {
    this.selectedUser.set(user);
    this.loadingUserDetail.set(true);
    this.detailError.set('');

    this.userService.getUserById(user.id).subscribe({
      next: details => {
        if (this.selectedUser()?.id === user.id) {
          this.selectedUser.set(details);
        }

        this.loadingUserDetail.set(false);
      },
      error: error => {
        this.loadingUserDetail.set(false);

        if (this.selectedUser()?.id === user.id) {
          this.detailError.set(
            error instanceof HttpErrorResponse && error.status === 403
              ? 'No tienes permiso para consultar este usuario.'
              : 'No se pudo cargar el detalle del usuario.'
          );
        }
      }
    });
  }

  formatRole(role: Role): string {
    switch (role) {
      case 'TRABAJADOR': return 'Trabajador';
      case 'EMPLEADOR': return 'Empleador';
      case 'ADMIN': return 'Administrador';
    }
  }

  formatRoles(roles: Role[]): string {
    return roles.map(role => this.formatRole(role)).join(', ');
  }

  formatDate(date: string): string {
    return formatPeruvianDate(new Date(date), 'No disponible');
  }

  private normalize(value: string): string {
    return normalizeText(value);
  }
}