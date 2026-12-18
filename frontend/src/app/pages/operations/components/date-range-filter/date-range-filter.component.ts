import {
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faCalendarDays,
  faChevronLeft,
  faChevronRight,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';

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

  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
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

interface CalendarDay {
  iso: string;
  day: number;
  inMonth: boolean;
}

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

@Component({
  selector: 'app-date-range-filter',
  standalone: true,
  imports: [FontAwesomeModule],
  template: `
    <div class="relative inline-block">
      <!-- Botão trigger -->
      <div
        class="inline-flex items-center gap-2 rounded-xl border bg-white px-3 py-1.5 text-sm shadow-sm transition"
        [class.border-primary-600]="isOpen() || !!dateFrom() || !!dateTo()"
        [class.ring-2]="isOpen()"
        [class.ring-primary-100]="isOpen()"
        [class.border-gray-200]="!isOpen() && !dateFrom() && !dateTo()"
      >
        <button
          type="button"
          (click)="toggleOpen()"
          class="inline-flex items-center gap-2 text-left font-medium text-gray-800 transition hover:text-primary-700 focus:outline-none"
        >
          <fa-icon
            [icon]="faCalendarDays"
            class="text-sm text-primary-600"
          ></fa-icon>
          @if (dateFrom() || dateTo()) {
            <span class="font-semibold text-primary-800">
              {{ formatPt(dateFrom()) || '...' }} → {{ formatPt(dateTo()) || '...' }}
            </span>
          } @else {
            <span class="text-gray-500">Filtrar por datas</span>
          }
        </button>

        @if (dateFrom() || dateTo()) {
          <button
            type="button"
            (click)="clear($event)"
            title="Limpar filtro de datas"
            class="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary-50 text-primary-700 transition hover:bg-primary-200 hover:text-primary-900"
          >
            <fa-icon [icon]="faXmark" class="text-[11px]"></fa-icon>
          </button>
        }
      </div>

      <!-- Popover do calendário customizado -->
      @if (isOpen()) {
        <div
          class="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-gray-200 bg-white p-4 shadow-xl"
        >
          <!-- Cabeçalho Mês / Ano -->
          <div class="mb-3 flex items-center justify-between">
            <button
              type="button"
              (click)="prevMonth()"
              class="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 transition hover:bg-primary-100 hover:text-primary-800"
            >
              <fa-icon [icon]="faChevronLeft" class="text-xs"></fa-icon>
            </button>
            <span class="text-sm font-bold text-gray-800">
              {{ monthLabel() }}
            </span>
            <button
              type="button"
              (click)="nextMonth()"
              class="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 transition hover:bg-primary-100 hover:text-primary-800"
            >
              <fa-icon [icon]="faChevronRight" class="text-xs"></fa-icon>
            </button>
          </div>

          <!-- Dias da semana -->
          <div class="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-gray-400">
            <span>Seg</span>
            <span>Ter</span>
            <span>Qua</span>
            <span>Qui</span>
            <span>Sex</span>
            <span>Sáb</span>
            <span>Dom</span>
          </div>

          <!-- Grelha de dias -->
          <div class="grid grid-cols-7 gap-y-1 text-center text-xs">
            @for (cell of calendarDays(); track cell.iso) {
              <button
                type="button"
                (click)="onDayClick(cell.iso)"
                (mouseenter)="hoveredDate.set(cell.iso)"
                (mouseleave)="hoveredDate.set('')"
                class="mx-auto flex h-8 w-8 items-center justify-center rounded-lg font-medium transition"
                [class]="dayClasses(cell)"
              >
                {{ cell.day }}
              </button>
            }
          </div>

          <!-- Rodapé -->
          <div class="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-xs">
            <button
              type="button"
              (click)="clear($event)"
              class="rounded-lg px-2.5 py-1 font-medium text-gray-500 transition hover:bg-primary-50 hover:text-primary-700"
            >
              Limpar
            </button>
            <button
              type="button"
              (click)="isOpen.set(false)"
              class="rounded-lg bg-primary-700 px-3 py-1 font-semibold text-white transition hover:bg-primary-800"
            >
              Fechar
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class DateRangeFilterComponent {
  private elRef = inject(ElementRef);

  dateFrom = input<string>('');
  dateTo = input<string>('');

  dateFromChange = output<string>();
  dateToChange = output<string>();

  protected faCalendarDays = faCalendarDays;
  protected faChevronLeft = faChevronLeft;
  protected faChevronRight = faChevronRight;
  protected faXmark = faXmark;

  protected isOpen = signal(false);
  protected hoveredDate = signal<string>('');

  private now = new Date();
  protected viewYear = signal(this.now.getFullYear());
  protected viewMonth = signal(this.now.getMonth()); // 0..11

  protected monthLabel = computed(
    () => `${MONTHS_PT[this.viewMonth()]} ${this.viewYear()}`,
  );

  protected calendarDays = computed<CalendarDay[]>(() => {
    const year = this.viewYear();
    const month = this.viewMonth();
    const first = new Date(Date.UTC(year, month, 1));
    const startWeekday = (first.getUTCDay() + 6) % 7; // 0 = Seg .. 6 = Dom
    const startDate = new Date(Date.UTC(year, month, 1 - startWeekday));

    const days: CalendarDay[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      days.push({
        iso: d.toISOString().slice(0, 10),
        day: d.getUTCDate(),
        inMonth: d.getUTCMonth() === month,
      });
    }
    return days;
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !this.elRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }

  protected toggleOpen(): void {
    const next = !this.isOpen();
    if (next) {
      const ref = this.dateFrom() || this.dateTo();
      if (ref && /^\d{4}-\d{2}-\d{2}$/.test(ref)) {
        this.viewYear.set(Number(ref.slice(0, 4)));
        this.viewMonth.set(Number(ref.slice(5, 7)) - 1);
      }
    }
    this.isOpen.set(next);
  }

  protected prevMonth(): void {
    if (this.viewMonth() === 0) {
      this.viewMonth.set(11);
      this.viewYear.update((y) => y - 1);
    } else {
      this.viewMonth.update((m) => m - 1);
    }
  }

  protected nextMonth(): void {
    if (this.viewMonth() === 11) {
      this.viewMonth.set(0);
      this.viewYear.update((y) => y + 1);
    } else {
      this.viewMonth.update((m) => m + 1);
    }
  }

  protected onDayClick(iso: string): void {
    const from = this.dateFrom();
    const to = this.dateTo();

    if (!from || (from && to)) {
      this.dateFromChange.emit(iso);
      this.dateToChange.emit('');
    } else if (iso < from) {
      this.dateFromChange.emit(iso);
      this.dateToChange.emit(from);
    } else {
      this.dateToChange.emit(iso);
    }
  }

  protected dayClasses(cell: CalendarDay): string {
    const from = this.dateFrom();
    const to = this.dateTo();
    const hover = this.hoveredDate();

    const isStart = !!from && cell.iso === from;
    const isEnd = !!to && cell.iso === to;

    if (isStart || isEnd) {
      return 'bg-primary-700 text-white font-bold shadow-sm hover:bg-primary-800';
    }

    // Intervalo confirmado
    if (from && to && cell.iso > from && cell.iso < to) {
      return 'bg-primary-100 text-primary-900 hover:bg-primary-200';
    }

    // Pré-visualização de intervalo ao passar o rato após escolher 1.ª data
    if (from && !to && hover) {
      const low = hover < from ? hover : from;
      const high = hover < from ? from : hover;
      if (cell.iso > low && cell.iso < high) {
        return 'bg-primary-100 text-primary-900 hover:bg-primary-200';
      }
      if (cell.iso === hover) {
        return 'bg-primary-600 text-white font-semibold';
      }
    }

    if (!cell.inMonth) {
      return 'text-gray-300 hover:bg-primary-50 hover:text-primary-700';
    }

    return 'text-gray-700 hover:bg-primary-100 hover:text-primary-900';
  }

  protected formatPt(iso: string): string {
    if (!iso || iso.length < 10) return '';
    return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
  }

  protected clear(event: Event): void {
    event.stopPropagation();
    this.dateFromChange.emit('');
    this.dateToChange.emit('');
  }
}
