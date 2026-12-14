import { Injectable, inject, signal, computed } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

import { AuthenticationApiService } from '../api/generated/api/authentication.service';
import { UsersApiService } from '../api/generated/api/users.service';

import {
  LoginResponse as ApiLoginResponse
} from '../api/generated/model/loginResponse';

import {
  UserResponse
} from '../api/generated/model/userResponse';

import {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  User,
  Role
} from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly authApi = inject(AuthenticationApiService);

  private readonly usersApi = inject(UsersApiService);

  private readonly sessionKey = 'jobi_session';

  private readonly session = signal<LoginResponse | null>(
    this.restoreSession()
  );

  readonly currentUser = this.session.asReadonly();

  readonly isAuthenticated = computed(
    () => this.session() !== null
  );

  readonly roles = computed(
    () => this.session()?.roles ?? []
  );

  login(request: LoginRequest): Observable<LoginResponse> {

    return this.authApi.login({
      loginRequest: request
    }).pipe(
      map(response => this.toLoginResponse(response)),
      tap(response => this.saveSession(response))
    );
  }

  register(request: RegisterRequest): Observable<User> {

    return this.authApi.register({
      userRequest: request
    }).pipe(
      map(response => this.toUser(response))
    );
  }

  getCurrentUser(): Observable<User> {

    return this.usersApi.getCurrentUser().pipe(
      map(response => this.toUser(response))
    );
  }

  getToken(): string | null {

    return this.session()?.token ?? null;
  }

  hasRole(role: Role): boolean {

    return this.roles().includes(role);
  }

  private toLoginResponse(response: ApiLoginResponse): LoginResponse {

    if (
      !response.token ||
      !response.tokenType ||
      response.userId == null ||
      response.firstName == null ||
      response.lastName == null ||
      !response.email ||
      response.roles == null
    ) {
      throw new Error('La respuesta de autenticación está incompleta.');
    }

    return {
      token: response.token,
      tokenType: response.tokenType,
      userId: response.userId,
      firstName: response.firstName,
      lastName: response.lastName,
      email: response.email,
      roles: this.toRoles(response.roles)
    };
  }

  private toUser(response: UserResponse): User {

    if (
      response.id == null ||
      response.firstName == null ||
      response.lastName == null ||
      response.email == null ||
      response.active == null ||
      response.registeredAt == null ||
      response.roles == null
    ) {
      throw new Error('La información del usuario está incompleta.');
    }

    return {
      id: response.id,
      firstName: response.firstName,
      lastName: response.lastName,
      email: response.email,
      phone: response.phone ?? null,
      active: response.active,
      registeredAt: response.registeredAt,
      roles: this.toRoles(response.roles)
    };
  }

  private toRoles(roles: Iterable<string>): Role[] {

    return Array.from(roles).filter(
      (role): role is Role =>
        role === 'TRABAJADOR' ||
        role === 'EMPLEADOR' ||
        role === 'ADMIN'
    );
  }

  private saveSession(response: LoginResponse): void {

    sessionStorage.setItem(
      this.sessionKey,
      JSON.stringify(response)
    );

    this.session.set(response);
  }

  private restoreSession(): LoginResponse | null {

    const data = sessionStorage.getItem(this.sessionKey);

    if (!data) {
      return null;
    }

    try {
      return JSON.parse(data) as LoginResponse;
    } catch {
      sessionStorage.removeItem(this.sessionKey);
      return null;
    }
  }

  logout(): void {

    sessionStorage.removeItem(this.sessionKey);

    this.session.set(null);
  }

}