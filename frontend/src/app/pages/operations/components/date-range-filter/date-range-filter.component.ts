import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faCalendarDays, faXmark } from '@fortawesome/free-solid-svg-icons';

/**
 * Converte uma semana no formato YYYYWW (ex.: "202651") para o intervalo
 * [segunda-feira, domingo] em formato ISO "YYYY-MM-DD".
 */
export function isoWeekToDateRange(
  semana: string,
): { start: string; end: string } | null {
  const clean = (semana ?? '').trim();
  const match = /^(\d{4})(\d{2})$/.exec(clean);
  if (!match) return null;

  const year = Number(match[1]);
  const week = Number(match[2]);
  if (week < 1 || week > 53) return null;

  // 4 de janeiro está sempre na semana ISO 1
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7; // 1 (Seg) .. 7 (Dom)
  const mondayWeek1 = new Date(jan4);
  mondayWeek1.setUTCDate(jan4.getUTCDate() - (jan4Day - 1));

  const monday = new Date(mondayWeek1);
  monday.setUTCDate(mondayWeek1.getUTCDate() + (week - 1) * 7);

  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);

  return {
    start: monday.toISOString().slice(0, 10),
    end: sunday.toISOString().slice(0, 10),
  };
}

/**
 * Verifica se uma semana YYYYWW interseta o intervalo [from, to].
 */
export function weekOverlapsDateRange(
  semana: string,
  from: string,
  to: string,
): boolean {
  if (!from && !to) return true;
  const range = isoWeekToDateRange(semana);
  if (!range) return false;
  if (from && range.end < from) return false;
  if (to && range.start > to) return false;
  return true;
}

@Component({
  selector: 'app-date-range-filter',
  standalone: true,
  imports: [FormsModule, FontAwesomeModule],
  template: `
    <div
      class="inline-flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-1.5 shadow-sm transition focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-100"
    >
      <fa-icon
        [icon]="faCalendarDays"
        class="text-sm text-primary-600"
      ></fa-icon>

      <label class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
        <span>De</span>
        <input
          type="date"
          [ngModel]="dateFrom()"
          (ngModelChange)="dateFromChange.emit($event || '')"
          class="cursor-pointer rounded-md border border-transparent bg-gray-50 px-2 py-1 text-sm font-medium text-gray-800 transition hover:bg-gray-100 focus:border-primary-400 focus:bg-white focus:outline-none"
        />
      </label>

      <span class="text-xs font-semibold text-gray-400">→</span>

      <label class="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
        <span>Até</span>
        <input
          type="date"
          [ngModel]="dateTo()"
          (ngModelChange)="dateToChange.emit($event || '')"
          class="cursor-pointer rounded-md border border-transparent bg-gray-50 px-2 py-1 text-sm font-medium text-gray-800 transition hover:bg-gray-100 focus:border-primary-400 focus:bg-white focus:outline-none"
        />
      </label>

      @if (dateFrom() || dateTo()) {
        <button
          type="button"
          (click)="clear()"
          title="Limpar filtro de datas"
          class="ml-1 inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600 transition hover:bg-red-50 hover:text-red-600"
        >
          <fa-icon [icon]="faXmark" class="text-xs"></fa-icon>
          <span>Limpar</span>
        </button>
      }
    </div>
  `,
})
export class DateRangeFilterComponent {
  dateFrom = input<string>('');
  dateTo = input<string>('');

  dateFromChange = output<string>();
  dateToChange = output<string>();

  protected faCalendarDays = faCalendarDays;
  protected faXmark = faXmark;

  protected clear(): void {
    this.dateFromChange.emit('');
    this.dateToChange.emit('');
  }
}
