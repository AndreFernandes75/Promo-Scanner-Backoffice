import { IconDefinition } from '@fortawesome/angular-fontawesome';

export interface SidebarButton {
  icon: IconDefinition;
  label: string;
  disabled: boolean;
  route: string;
  role: string;
  exactRouteMatch: boolean;
  description: string;
}
