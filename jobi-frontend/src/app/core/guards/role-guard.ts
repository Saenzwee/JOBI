import { inject } from '@angular/core';

import {
  CanActivateFn,
  Router
} from '@angular/router';

import { AuthService } from '../services/auth.service';
import { Role } from '../models/auth.model';

export const roleGuard: CanActivateFn = (route, state) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  // VERIFICAR AUTENTICACIÓN

  if (!authService.isAuthenticated()) {

    return router.createUrlTree(['/login'], {
      queryParams: {
        returnUrl: state.url
      }
    });

  }

  // BUSCAR ROLES EN LA RUTA ACTUAL Y SUS PADRES

  let rolesPermitidos: Role[] | undefined;

  for (const routeNode of [...route.pathFromRoot].reverse()) {

    const roles = routeNode.data['roles'] as Role[] | undefined;

    if (roles && roles.length > 0) {

      rolesPermitidos = roles;
      break;

    }

  }

  // VERIFICAR CONFIGURACIÓN

  if (!rolesPermitidos || rolesPermitidos.length === 0) {

    return router.createUrlTree(['/']);

  }

  // VERIFICAR PERMISOS

  const tienePermiso = rolesPermitidos.some(
    rol => authService.hasRole(rol)
  );

  if (tienePermiso) {

    return true;

  }

  return router.createUrlTree(['/']);

};