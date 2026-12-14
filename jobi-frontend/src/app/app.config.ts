import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners
} from '@angular/core';

import { provideRouter } from '@angular/router';

import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';

import { routes } from './app.routes';

import {
  authInterceptor
} from './core/interceptors/auth-interceptor';

import { provideApi } from './core/api/generated/provide-api';

import { API_CONFIG } from './core/config/api.config';

export const appConfig: ApplicationConfig = {
  providers: [

    provideBrowserGlobalErrorListeners(),

    provideRouter(routes),

    provideHttpClient(
      withInterceptors([authInterceptor])
    ),

    provideApi(API_CONFIG.baseUrl.replace(/\/api$/, ''))

  ]
};