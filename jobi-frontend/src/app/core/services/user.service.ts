import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { UsersApiService } from '../api/generated/api/users.service';
import { UserResponse } from '../api/generated/model/userResponse';
import { RegisterRequest, User, Role } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private readonly api = inject(UsersApiService);

  getUsers(): Observable<User[]> {
    return this.api.listUsers().pipe(
      map(users => users.map(user => this.toUser(user)))
    );
  }

  getUserById(id: number): Observable<User> {
    return this.api.findUserById({ id }).pipe(
      map(user => this.toUser(user))
    );
  }
    createUser(request: RegisterRequest): Observable<User> {
    return this.api.registerUser({ userRequest: request }).pipe(
      map(user => this.toUser(user))
    );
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
      roles: Array.from(response.roles).filter(
        (role): role is Role =>
          role === 'TRABAJADOR' ||
          role === 'EMPLEADOR' ||
          role === 'ADMIN'
      )
    };
  }

}