import { inject } from '@angular/core';
import {
  HttpInterceptorFn,
  HttpErrorResponse
} from '@angular/common/http';

import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { API_CONFIG } from '../config/api.config';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.getToken();

  const esApiJobi = req.url.startsWith(
    `${API_CONFIG.baseUrl}/`
  );

  const esAutenticacion =
    req.url === `${API_CONFIG.baseUrl}/auth/login` ||
    req.url === `${API_CONFIG.baseUrl}/auth/register`;

  if (!esApiJobi || esAutenticacion || !token) {
    return next(req);
  }

  const peticionAutenticada = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(peticionAutenticada).pipe(
    catchError((error: HttpErrorResponse) => {

      if (
        error.status === 401 &&
        authService.getToken() === token
      ) {
        authService.logout();
        void router.navigate(['/login']);
      }

      return throwError(() => error);
    })
  );
};