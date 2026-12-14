
import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth-guard';
import { roleGuard } from './core/guards/role-guard';

export const routes: Routes = [

  // =====================================
  // RUTAS PÚBLICAS
  // =====================================

  {
    path: '',
    loadComponent: () =>
      import('./features/home/pages/home/home')
        .then(m => m.HomePage),
    title: 'JOBI | Inicio'
  },

  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login/login')
        .then(m => m.Login),
    title: 'JOBI | Iniciar sesión'
  },

  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/pages/register/register')
        .then(m => m.Register),
    title: 'JOBI | Crear cuenta'
  },

  {
    path: 'job-offers/:id',
    loadComponent: () =>
      import('./features/job-offers/pages/job-offer-details/job-offer-details')
        .then(m => m.JobOfferDetails),
    title: 'JOBI | Detalle de oferta'
  },

  // =====================================
  // ÁREA PRIVADA DEL TRABAJADOR
  // =====================================

  {
    path: 'worker',

    loadComponent: () =>
      import('./layouts/worker-layout/worker-layout')
        .then(m => m.WorkerLayout),

    canActivate: [authGuard, roleGuard],
    canActivateChild: [authGuard, roleGuard],

    data: {
      roles: ['TRABAJADOR']
    },

    children: [

      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },

      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/worker/pages/dashboard/dashboard')
            .then(m => m.Dashboard),
        title: 'JOBI | Panel del trabajador'
      },

      {
        path: 'profile',
        loadComponent: () =>
          import('./features/worker/pages/profile/profile')
            .then(m => m.Profile),
        title: 'JOBI | Mi perfil profesional'
      },

      {
        path: 'job-search',
        loadComponent: () =>
          import('./features/worker/pages/job-search/job-search')
            .then(m => m.JobSearch),
        title: 'JOBI | Buscar empleo'
      },

      {
        path: 'applications',
        loadComponent: () =>
          import('./features/worker/pages/applications/applications')
            .then(m => m.Applications),
        title: 'JOBI | Mis postulaciones'
      },

      {
        path: 'contracts',
        loadComponent: () =>
          import('./features/worker/pages/contracts/contracts')
            .then(m => m.Contracts),
        title: 'JOBI | Mis contratos'
      },

    ]
  },

  // =====================================
  // ÁREA PRIVADA DEL EMPLEADOR
  // =====================================

  {
    path: 'employer',

    loadComponent: () =>
      import('./layouts/employer-layout/employer-layout')
        .then(m => m.EmployerLayout),

    canActivate: [authGuard, roleGuard],
    canActivateChild: [authGuard, roleGuard],

    data: {
      roles: ['EMPLEADOR']
    },

    children: [

      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },

      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/employer/pages/dashboard/dashboard')
            .then(m => m.EmployerDashboard),
        title: 'JOBI | Panel empresarial'
      },

      {
        path: 'profile',
        loadComponent: () =>
          import('./features/employer/pages/profile/profile')
            .then(m => m.EmployerProfilePage),
        title: 'JOBI | Perfil del empleador'
      },

      {
        path: 'job-offers',
        loadComponent: () =>
          import('./features/employer/pages/job-offers/job-offers')
            .then(m => m.EmployerJobOffers),
        title: 'JOBI | Mis ofertas laborales'
      },

      {
        path: 'job-offers/:id',
        loadComponent: () =>
          import('./features/employer/pages/job-offers/job-offers')
            .then(m => m.EmployerJobOffers),
        title: 'JOBI | Detalle de oferta'
      },

      {
        path: 'applications',
        loadComponent: () =>
          import('./features/employer/pages/applications/applications')
            .then(m => m.EmployerApplications),
        title: 'JOBI | Postulaciones recibidas'
      },

      {
        path: 'contracts',
        loadComponent: () =>
          import('./features/employer/pages/contracts/contracts')
            .then(m => m.EmployerContracts),
        title: 'JOBI | Mis contratos'
      }

    ]
  },

  // =====================================
  // ÁREA PRIVADA DEL ADMINISTRADOR
  // =====================================

  {
    path: 'admin',
    loadComponent: () =>
      import('./layouts/admin-layout/admin-layout')
        .then(m => m.AdminLayout),
    canActivate: [authGuard, roleGuard],
    canActivateChild: [authGuard, roleGuard],
    data: {
      roles: ['ADMIN']
    },
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/pages/dashboard/dashboard')
            .then(m => m.AdminDashboard),
        title: 'JOBI | Administración'
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/admin/pages/users/users')
            .then(m => m.AdminUsers),
        title: 'JOBI | Usuarios'
      },
      {
        path: 'employers',
        loadComponent: () =>
          import('./features/admin/pages/employers/employers')
            .then(m => m.AdminEmployers),
        title: 'JOBI | Empleadores'
      },
      {
        path: 'job-offers',
        loadComponent: () =>
          import('./features/admin/pages/job-offers/job-offers')
            .then(m => m.AdminJobOffers),
        title: 'JOBI | Ofertas laborales'
      },
      {
        path: 'applications',
        loadComponent: () =>
          import('./features/admin/pages/applications/applications')
            .then(m => m.AdminApplications),
        title: 'JOBI | Postulaciones'
      },
      {
        path: 'contracts',
        loadComponent: () =>
          import('./features/admin/pages/contracts/contracts')
            .then(m => m.AdminContracts),
        title: 'JOBI | Contratos'
      }
    ]
  },

  // =====================================
  // RUTA NO ENCONTRADA
  // =====================================

  {
    path: '**',
    redirectTo: ''
  }

];
