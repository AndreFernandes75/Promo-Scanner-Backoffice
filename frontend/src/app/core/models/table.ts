import { IconDefinition } from '@fortawesome/angular-fontawesome';

export interface TableColumn {
  key: string;
  labelKey: string;
  value(item: any): string;
  searchable?: boolean;
  searchTooltipKey?: string;
}

export interface TableAction {
  id: string;
  icon: IconDefinition;
  tooltipKey: string;
  iconClass?: string;
  handler(item: any): void;
}

export interface FormFieldConfig {
  key: string;
  labelKey: string;
  type: 'text' | 'number' | 'select' | 'checkbox' | 'textarea';
  required?: boolean;
  step?: string;
  options?: string[];
  placeholder?: string;
  readonlyOnEdit?: boolean;
}
