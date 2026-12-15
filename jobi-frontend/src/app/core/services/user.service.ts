import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { UsersApiService } from '../api/generated/api/users.service';
import { RegisterRequest, User } from '../models/auth.model';
import { toUser } from '../utils/user-mapper';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private readonly api = inject(UsersApiService);

  getUsers(): Observable<User[]> {
    return this.api.listUsers().pipe(
      map(users => users.map(toUser))
    );
  }

  getUserById(id: number): Observable<User> {
    return this.api.findUserById({ id }).pipe(
      map(toUser)
    );
  }

  createUser(request: RegisterRequest): Observable<User> {
    return this.api.registerUser({ userRequest: request }).pipe(
      map(toUser)
    );
  }
}