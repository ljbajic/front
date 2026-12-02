import { Component, computed, DestroyRef, ElementRef, inject, input, OnInit, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  of,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { AdminCatalogService } from '../admin-catalog.service';
import type {
  ApiError,
  CatalogConfig,
  CatalogItem,
  CatalogQuery,
  SortDirection,
  SortField,
} from '../catalog.models';

interface CatalogNotice {
  kind: 'success' | 'error';
  text: string;
}

@Component({
  imports: [ReactiveFormsModule, ConfirmDialog],
  selector: 'app-catalog-table',
  templateUrl: './catalog-table.html',
  styleUrl: './catalog-table.scss',
})
export class CatalogTable implements OnInit {
  private readonly catalogService = inject(AdminCatalogService);
  private readonly destroyRef = inject(DestroyRef);

  readonly config = input.required<CatalogConfig>();

  protected readonly items = signal<CatalogItem[]>([]);
  protected readonly totalElements = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly page = signal(0);
  protected readonly pageSize = signal(10);
  protected readonly sort = signal<SortField>('name');
  protected readonly direction = signal<SortDirection>('asc');
  protected readonly search = signal('');
  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  protected readonly notice = signal<CatalogNotice | null>(null);

  protected readonly editorOpen = signal(false);
  protected readonly editing = signal<CatalogItem | null>(null);
  protected readonly saving = signal(false);

  protected readonly itemToDelete = signal<CatalogItem | null>(null);
  protected readonly deleting = signal(false);

  protected readonly pageSizes = [5, 10, 20, 50];
  protected readonly nameControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(80)],
  });

  protected readonly displayTotalPages = computed(() => Math.max(this.totalPages(), 1));
  protected readonly rangeStart = computed(() =>
    this.totalElements() === 0 ? 0 : this.page() * this.pageSize() + 1,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min((this.page() + 1) * this.pageSize(), this.totalElements()),
  );
  protected readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  private readonly loadTrigger = new Subject<void>();
  private readonly searchInput = new Subject<string>();
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.searchInput
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(() => {
        this.page.set(0);
        this.load();
      });

    this.loadTrigger
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.loadError.set('');
        }),
        switchMap(() =>
          this.catalogService.list(this.config(), this.query()).pipe(
            catchError(error => {
              this.loadError.set(this.describeError(error));
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(result => {
        this.loading.set(false);
        if (result) {
          this.items.set(result.content);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
        }
      });

    this.destroyRef.onDestroy(() => {
      if (this.noticeTimer) {
        clearTimeout(this.noticeTimer);
      }
    });
  }

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loadTrigger.next();
  }

  protected onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.search.set(value);
    this.searchInput.next(value.trim());
  }

  protected clearSearch(): void {
    this.search.set('');
    this.searchInput.next('');
  }

  protected toggleSort(field: SortField): void {
    if (this.sort() === field) {
      this.direction.set(this.direction() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sort.set(field);
      this.direction.set('asc');
    }
    this.page.set(0);
    this.load();
  }

  protected sortIndicator(field: SortField): string {
    if (this.sort() !== field) {
      return '↕';
    }
    return this.direction() === 'asc' ? '↑' : '↓';
  }

  protected ariaSort(field: SortField): 'ascending' | 'descending' | 'none' {
    if (this.sort() !== field) {
      return 'none';
    }
    return this.direction() === 'asc' ? 'ascending' : 'descending';
  }

  protected goToPage(page: number): void {
    const target = Math.min(Math.max(page, 0), this.displayTotalPages() - 1);
    if (target === this.page()) {
      return;
    }
    this.page.set(target);
    this.load();
  }

  protected onPageSizeChange(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);
    this.pageSize.set(size);
    this.page.set(0);
    this.load();
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.nameControl.reset('');
    this.editorOpen.set(true);
    this.focusNameInput();
  }

  protected openEdit(item: CatalogItem): void {
    this.editing.set(item);
    this.nameControl.reset(item.name);
    this.editorOpen.set(true);
    this.focusNameInput();
  }

  protected closeEditor(): void {
    if (this.saving()) {
      return;
    }
    this.editorOpen.set(false);
    this.editing.set(null);
    this.nameControl.reset('');
  }

  protected save(): void {
    if (this.saving()) {
      return;
    }

    this.nameControl.markAsTouched();
    const name = this.nameControl.value.trim();
    if (!name) {
      this.nameControl.setErrors({ required: true });
      return;
    }
    if (this.nameControl.invalid) {
      return;
    }

    const editing = this.editing();
    this.saving.set(true);
    const request = editing
      ? this.catalogService.update(this.config(), editing.id, name)
      : this.catalogService.create(this.config(), name);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.editorOpen.set(false);
        this.editing.set(null);
        this.nameControl.reset('');
        this.showNotice(
          'success',
          `${this.capitalize(this.config().singular)} ${editing ? 'updated' : 'added'}.`,
        );
        this.page.set(0);
        this.load();
      },
      error: error => {
        this.saving.set(false);
        const body = this.apiError(error);
        const nameError = body?.errors?.['name'];
        if (nameError) {
          this.nameControl.setErrors({ [nameError]: true });
          this.nameControl.markAsTouched();
          return;
        }
        this.showNotice(
          'error',
          body?.message ?? 'Could not save the item. Please try again.',
        );
      },
    });
  }

  protected askDelete(item: CatalogItem): void {
    this.itemToDelete.set(item);
  }

  protected cancelDelete(): void {
    if (!this.deleting()) {
      this.itemToDelete.set(null);
    }
  }

  protected confirmDelete(): void {
    const item = this.itemToDelete();
    if (!item || this.deleting()) {
      return;
    }

    this.deleting.set(true);
    this.catalogService.delete(this.config(), item.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.itemToDelete.set(null);
        this.showNotice('success', `${this.capitalize(this.config().singular)} deleted.`);
        if (this.items().length === 1 && this.page() > 0) {
          this.page.update(current => current - 1);
        }
        this.load();
      },
      error: error => {
        this.deleting.set(false);
        this.itemToDelete.set(null);
        this.showNotice('error', this.describeError(error));
      },
    });
  }

  private query(): CatalogQuery {
    return {
      search: this.search().trim(),
      page: this.page(),
      size: this.pageSize(),
      sort: this.sort(),
      direction: this.direction(),
    };
  }

  private focusNameInput(): void {
    setTimeout(() => this.nameInput()?.nativeElement.focus(), 0);
  }

  private showNotice(kind: CatalogNotice['kind'], text: string): void {
    this.notice.set({ kind, text });
    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
    }
    this.noticeTimer = setTimeout(() => this.notice.set(null), 4500);
  }

  private apiError(error: unknown): ApiError | null {
    const body = (error as { error?: unknown }).error;
    if (body && typeof body === 'object') {
      return body as ApiError;
    }
    return null;
  }

  private describeError(error: unknown): string {
    const body = this.apiError(error);
    if (body?.message) {
      return body.message;
    }
    if ((error as { status?: number }).status === 403) {
      return 'You do not have permission to manage this catalog.';
    }
    return 'Could not load the catalog. Please try again.';
  }

  private capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }
}
