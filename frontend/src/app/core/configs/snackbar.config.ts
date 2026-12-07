import {
  faCircleCheck,
  faCircleInfo,
  faTriangleExclamation,
  faCircleXmark,
} from '@fortawesome/free-solid-svg-icons';
import { Snackbars } from 'core/models';

export const snackbarTypes: Snackbars = {
  success: {
    bgColor: 'bg-green-600',
    icon: faCircleCheck,
    textColor: 'text-white',
  },
  info: {
    bgColor: 'bg-blue-600',
    icon: faCircleInfo,
    textColor: 'text-white',
  },
  warning: {
    bgColor: 'bg-amber-500',
    icon: faTriangleExclamation,
    textColor: 'text-white',
  },
  danger: {
    bgColor: 'bg-red-600',
    icon: faCircleXmark,
    textColor: 'text-white',
  },
};
