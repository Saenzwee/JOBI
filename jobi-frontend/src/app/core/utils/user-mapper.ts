import { UserResponse } from '../api/generated/model/userResponse';
import { User, Role } from '../models/auth.model';

export function toRoles(roles: Iterable<string>): Role[] {
  return Array.from(roles).filter(
    (role): role is Role =>
      role === 'TRABAJADOR' ||
      role === 'EMPLEADOR' ||
      role === 'ADMIN'
  );
}

export function toUser(response: UserResponse): User {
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
    roles: toRoles(response.roles)
  };
}