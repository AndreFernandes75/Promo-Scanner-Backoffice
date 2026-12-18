import { NavbarButton } from 'core/models';

export const NavbarButtonsList: NavbarButton[] = [
  {
    label: 'navbar.buttons.dashboard',
    route: 'dashboard',
    exactRouteMatch: true,
    role: ['dashboard'],
  },
  {
    label: 'navbar.buttons.operations',
    route: 'operations',
    exactRouteMatch: false,
    role: ['operations'],
  },
  {
    label: 'navbar.buttons.drive',
    route: 'drive',
    exactRouteMatch: false,
    role: ['drive'],
  },
  {
    label: 'Relatório Web',
    route: 'relatorio',
    exactRouteMatch: false,
    role: ['dashboard'],
  },
];
