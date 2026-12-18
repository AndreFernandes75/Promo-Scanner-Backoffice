import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faDownload,
  faMagnifyingGlass,
  faPlus,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { DEFAULT_PAGE_SIZE, TableAction, TableColumn } from 'core';
import {
  ButtonComponent,
  LoadingIndicatorComponent,
  TextInputComponent,
  TruncateWordPipe,
} from 'shared';

@Component({
  selector: 'app-table',
  standalone: true,
  imports: [
    FormsModule,
    TranslateModule,
    FontAwesomeModule,
    ButtonComponent,
    LoadingIndicatorComponent,
    TextInputComponent,
    TruncateWordPipe,
  ],
  templateUrl: './table.component.html',
})
export class TableComponent {
  items = input.required<any[]>();
  columns = input.required<TableColumn[]>();
  actions = input<TableAction[]>([]);
  isLoading = input<boolean>(false);
  actionsLabelKey = input<string>('operations.table.columns.actions');
  noResultsKey = input<string>('operations.table.no-results');
  searchPlaceholderKey = input<string>('operations.table.search.placeholder');
  truncateLength = input<number>(36);
  createLabelKey = input<string | undefined>(undefined);
  exportFileName = input<string>('export.csv');
  pageSize = input<number>(50);
  /** false = mostra todos os registos filtrados, sem paginação. */
  paginated = input<boolean>(true);

  create = output<void>();

  protected faPlus = faPlus;
  protected faMagnifyingGlass = faMagnifyingGlass;
  protected faXmark = faXmark;
  protected faDownload = faDownload;

  protected globalSearch = signal<string>('');
  protected columnFilters = signal<Record<string, string>>({});
  protected activeSearchColumns = signal<Set<string>>(new Set());
  protected currentPage = signal<number>(1);
  protected visibleCount = signal<number>(100);

  protected hasActions = computed(() => this.actions().length > 0);

  protected filteredItems = computed(() => {
    const rawItems = this.items();
    const cols = this.columns();
    const global = this.globalSearch().trim().toLowerCase();
    const filters = this.columnFilters();

    return rawItems.filter((item) => {
      if (global) {
        const matchesGlobal = cols.some((c) =>
          (c.value(item) ?? '').toLowerCase().includes(global),
        );
        if (!matchesGlobal) {
          return false;
        }
      }

      for (const [colKey, term] of Object.entries(filters)) {
        const cleanTerm = term.trim().toLowerCase();
        if (!cleanTerm) {
          continue;
        }
        const col = cols.find((c) => c.key === colKey);
        if (col && !(col.value(item) ?? '').toLowerCase().includes(cleanTerm)) {
          return false;
        }
      }

      return true;
    });
  });

  protected totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredItems().length / this.pageSize())),
  );

  protected safePage = computed(() =>
    Math.min(this.currentPage(), this.totalPages()),
  );

  protected paginatedItems = computed(() => {
    if (!this.paginated()) {
      return this.filteredItems().slice(0, this.visibleCount());
    }
    const start = (this.safePage() - 1) * this.pageSize();
    return this.filteredItems().slice(start, start + this.pageSize());
  });

  protected onTableScroll(event: Event): void {
    if (this.paginated()) return;
    const el = event.target as HTMLElement | null;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 250) {
      const total = this.filteredItems().length;
      if (this.visibleCount() < total) {
        this.visibleCount.set(Math.min(total, this.visibleCount() + 100));
      }
    }
  }

  protected rangeFrom = computed(() =>
    this.filteredItems().length === 0
      ? 0
      : (this.safePage() - 1) * this.pageSize() + 1,
  );

  protected rangeTo = computed(() =>
    !this.paginated()
      ? Math.min(this.visibleCount(), this.filteredItems().length)
      : Math.min(this.safePage() * this.pageSize(), this.filteredItems().length),
  );

  protected activateSearch(columnKey: string): void {
    const next = new Set(this.activeSearchColumns());
    next.add(columnKey);
    this.activeSearchColumns.set(next);
  }

  protected clearSearch(columnKey: string): void {
    const next = new Set(this.activeSearchColumns());
    next.delete(columnKey);
    this.activeSearchColumns.set(next);

    const nextFilters = { ...this.columnFilters() };
    delete nextFilters[columnKey];
    this.columnFilters.set(nextFilters);
    this.currentPage.set(1);
    this.visibleCount.set(100);
  }

  protected setColumnFilter(columnKey: string, value: string): void {
    this.columnFilters.set({
      ...this.columnFilters(),
      [columnKey]: value,
    });
    this.currentPage.set(1);
    this.visibleCount.set(100);
  }

  protected setGlobalSearch(value: string): void {
    this.globalSearch.set(value);
    this.currentPage.set(1);
    this.visibleCount.set(100);
  }

  protected prevPage(): void {
    if (this.safePage() > 1) {
      this.currentPage.set(this.safePage() - 1);
    }
  }

  protected nextPage(): void {
    if (this.safePage() < this.totalPages()) {
      this.currentPage.set(this.safePage() + 1);
    }
  }

  protected exportCsv(): void {
    const cols = this.columns();
    const rows = this.filteredItems();
    const escapeCell = (val: string) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const header = cols.map((c) => escapeCell(c.key)).join(';');
    const body = rows.map((row) =>
      cols.map((c) => escapeCell(c.value(row))).join(';'),
    );
    const csv = '\uFEFF' + [header, ...body].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = this.exportFileName();
    a.click();
    URL.revokeObjectURL(url);
  }
}
