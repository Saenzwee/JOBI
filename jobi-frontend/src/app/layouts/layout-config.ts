
export type LayoutRole = 'admin' | 'employer' | 'worker';

export interface LayoutConfig {
  role: LayoutRole;
  workspaceTitle: string;
  roleName: string;
  navigationLabel: string;
  breadcrumbTitle: string;
  accountTitle: string;
  showNotifications: boolean;
  profileRoute?: string;
  profileLabel?: string;
}

export interface LayoutMenuItem {
  name: string;
  icon: string;
  route: string;
}

type MenuEntry = [
  name: string,
  icon: string,
  path: string
];

export const ADMIN_LAYOUT_CONFIG: LayoutConfig = {
  role: 'admin',
  workspaceTitle: 'Administración',
  roleName: 'Administrador',
  navigationLabel: 'Menú administrativo',
  breadcrumbTitle: 'Administración',
  accountTitle: 'Cuenta administrativa',
  showNotifications: false
};

function createWorkspaceConfig(
  role: 'employer' | 'worker',
  workspaceTitle: string,
  roleName: string,
  navigationLabel: string,
  breadcrumbTitle: string,
  accountTitle: string,
  profileLabel: string
): LayoutConfig {
  return {
    role,
    workspaceTitle,
    roleName,
    navigationLabel,
    breadcrumbTitle,
    accountTitle,
    showNotifications: true,
    profileRoute: `/${role}/profile`,
    profileLabel
  };
}

export const EMPLOYER_LAYOUT_CONFIG = createWorkspaceConfig(
  'employer',
  'Espacio empresarial',
  'Empleador',
  'Menú del empleador',
  'Mi espacio empresarial',
  'Mi cuenta empresarial',
  'Perfil empresarial'
);

export const WORKER_LAYOUT_CONFIG = createWorkspaceConfig(
  'worker',
  'Espacio de trabajo',
  'Trabajador',
  'Menú del trabajador',
  'Mi espacio de trabajo',
  'Mi cuenta',
  'Mi perfil profesional'
);

function createMenuItems(
  role: LayoutRole,
  entries: MenuEntry[]
): LayoutMenuItem[] {
  return entries.map(([name, icon, path]) => ({
    name,
    icon,
    route: `/${role}/${path}`
  }));
}

export const ADMIN_MENU_ITEMS = createMenuItems('admin', [
  ['Inicio administrativo', 'dashboard', 'dashboard'],
  ['Usuarios', 'users', 'users'],
  ['Empleadores', 'employers', 'employers'],
  ['Ofertas laborales', 'jobOffers', 'job-offers'],
  ['Postulaciones', 'applications', 'applications'],
  ['Contratos', 'contracts', 'contracts']
]);

function createWorkspaceMenu(
  config: LayoutConfig,
  profileIcon: string,
  entries: MenuEntry[]
): LayoutMenuItem[] {
  return createMenuItems(config.role, [
    ['Panel principal', 'dashboard', 'dashboard'],
    [config.profileLabel ?? 'Mi perfil', profileIcon, 'profile'],
    ...entries,
    ['Mis contratos', 'contracts', 'contracts']
  ]);
}

export const EMPLOYER_MENU_ITEMS = createWorkspaceMenu(
  EMPLOYER_LAYOUT_CONFIG,
  'company',
  [
    ['Mis ofertas laborales', 'jobOffers', 'job-offers'],
    ['Postulantes recibidos', 'applications', 'applications']
  ]
);

export const WORKER_MENU_ITEMS = createWorkspaceMenu(
  WORKER_LAYOUT_CONFIG,
  'profile',
  [
    ['Buscar empleo', 'search', 'job-search'],
    ['Mis postulaciones', 'applications', 'applications']
  ]
);
