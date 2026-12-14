import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: '../../admin-pages.css'
})
export class AdminDashboard {
  readonly shortcuts = [
    {
      title: 'Usuarios',
      description: 'Consulta cuentas, roles y estado de acceso.',
      route: '/admin/users',
      icon: 'users'
    },
    {
      title: 'Empleadores',
      description: 'Revisa perfiles y datos de identificación registrados.',
      route: '/admin/employers',
      icon: 'employers'
    },
    {
      title: 'Ofertas laborales',
      description: 'Busca ofertas y consulta sus datos de publicación.',
      route: '/admin/job-offers',
      icon: 'offers'
    },
    {
      title: 'Postulaciones',
      description: 'Supervisa trabajadores, ofertas y estados.',
      route: '/admin/applications',
      icon: 'applications'
    },
    {
      title: 'Contratos',
      description: 'Consulta condiciones y gestiona transiciones permitidas.',
      route: '/admin/contracts',
      icon: 'contracts'
    }
  ];
}
