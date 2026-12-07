import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'truncateWord',
  standalone: true,
})
export class TruncateWordPipe implements PipeTransform {
  transform(value: string | null | undefined, maxLength = 28): string {
    if (!value) {
      return '';
    }
    return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value;
  }
}
