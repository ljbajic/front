import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';

import type {
  CategoryRequestResult,
  CategoryRequestStatus,
} from '../../services/category-request.service';
import {
  AdminCategoryRequestService,
  type CategoryDecision,
} from '../admin-category-request.service';
import type { ApiError, CatalogItem, SortDirection } from '../catalog.models';

interface StatusTab {
  value: CategoryRequestStatus | null;
  label: string;
}

interface DecisionDialog {
  mode: CategoryDecision;
  request: CategoryRequestResult;
}

interface RequestNotice {
  kind: 'success' | 'error';
  text: string;
}

@Component({
  selector: 'app-category-requests',
  templateUrl: './category-requests.html',
  styleUrl: './category-requests.scss',
})
export class CategoryRequests {
  private readonly requestService = inject(AdminCategoryRequestService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  protected readonly statusTabs: StatusTab[] = [
    { value: 'PENDING', label: 'Pending' },
    { value: 'ACCEPTED', label: 'Accepted' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'ALTERNATIVE', label: 'Alternative' },
    { value: null, label: 'All' },
  ];

  protected readonly requests = signal<CategoryRequestResult[]>([]);
  protected readonly totalElements = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly page = signal(0);
  protected readonly pageSize = signal(10);
  protected readonly sort = signal<'createdAt' | 'proposedName'>('createdAt');
  protected readonly direction = signal<SortDirection>('desc');
  protected readonly search = signal('');
  protected readonly statusFilter = signal<CategoryRequestStatus | null>('PENDING');
  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  protected readonly notice = signal<RequestNotice | null>(null);

  protected readonly decisionDialog = signal<DecisionDialog | null>(null);
  protected readonly note = signal('');
  protected readonly alternativeId = signal<number | null>(null);
  protected readonly categories = signal<CatalogItem[]>([]);
  protected readonly categoriesLoading = signal(false);
  protected readonly saving = signal(false);
  protected readonly dialogError = signal('');
  protected readonly alternativeError = signal('');

  protected readonly pageSizes = [5, 10, 20, 50, 100];
  protected readonly focusRequestId = signal<number | null>(
    this.parseFocusRequestId(),
  );

  private readonly loadTrigger = new Subject<void>();
  private readonly searchInput = new Subject<string>();
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (this.focusRequestId() !== null) {
      this.statusFilter.set(null);
      this.pageSize.set(100);
    }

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
          this.requestService.list({
            status: this.statusFilter(),
            search: this.search().trim(),
            page: this.page(),
            size: this.pageSize(),
            sort: this.sort(),
            direction: this.direction(),
          }).pipe(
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
          this.requests.set(result.content);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
        }
      });

    this.destroyRef.onDestroy(() => {
      if (this.noticeTimer) {
        clearTimeout(this.noticeTimer);
      }
    });

    this.load();
  }

  protected load(): void {
    this.loadTrigger.next();
  }

  protected setStatus(status: CategoryRequestStatus | null): void {
    if (this.statusFilter() === status) {
      return;
    }
    this.statusFilter.set(status);
    this.page.set(0);
    this.load();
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

  protected toggleSort(field: 'createdAt' | 'proposedName'): void {
    if (this.sort() === field) {
      this.direction.set(this.direction() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sort.set(field);
      this.direction.set(field === 'createdAt' ? 'desc' : 'asc');
    }
    this.page.set(0);
    this.load();
  }

  protected sortIndicator(field: 'createdAt' | 'proposedName'): string {
    if (this.sort() !== field) {
      return '↕';
    }
    return this.direction() === 'asc' ? '↑' : '↓';
  }

  protected ariaSort(field: 'createdAt' | 'proposedName'): 'ascending' | 'descending' | 'none' {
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
    this.pageSize.set(Number((event.target as HTMLSelectElement).value));
    this.page.set(0);
    this.load();
  }

  protected displayTotalPages(): number {
    return Math.max(this.totalPages(), 1);
  }

  protected rangeStart(): number {
    return this.totalElements() === 0 ? 0 : this.page() * this.pageSize() + 1;
  }

  protected rangeEnd(): number {
    return Math.min((this.page() + 1) * this.pageSize(), this.totalElements());
  }

  protected openDecision(mode: CategoryDecision, request: CategoryRequestResult): void {
    this.note.set('');
    this.alternativeId.set(null);
    this.dialogError.set('');
    this.alternativeError.set('');
    this.categoriesLoading.set(false);
    this.decisionDialog.set({ mode, request });

    if (mode === 'ALTERNATIVE') {
      this.categoriesLoading.set(true);
      this.requestService.listCategories()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: categories => {
            this.categories.set(categories);
            this.categoriesLoading.set(false);
          },
          error: () => {
            this.categoriesLoading.set(false);
            this.dialogError.set('Could not load ingredient categories. Please try again.');
          },
        });
    }
  }

  protected closeDecision(): void {
    if (this.saving()) {
      return;
    }
    this.decisionDialog.set(null);
  }

  protected onNoteInput(event: Event): void {
    this.note.set((event.target as HTMLTextAreaElement).value);
  }

  protected onAlternativeChange(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.alternativeId.set(Number.isFinite(value) && value > 0 ? value : null);
    this.alternativeError.set('');
  }

  protected submitDecision(): void {
    const dialog = this.decisionDialog();
    if (!dialog || this.saving()) {
      return;
    }

    this.dialogError.set('');
    this.alternativeError.set('');

    if (dialog.mode === 'ALTERNATIVE' && this.alternativeId() === null) {
      this.alternativeError.set('Select a category to suggest.');
      return;
    }

    this.saving.set(true);
    this.requestService.decide(dialog.request.id, {
      decision: dialog.mode,
      note: this.note().trim() || null,
      alternativeCategoryId: dialog.mode === 'ALTERNATIVE' ? this.alternativeId() : undefined,
    }).subscribe({
      next: result => {
        this.saving.set(false);
        this.decisionDialog.set(null);
        this.showNotice('success', this.successMessage(dialog.mode, result));
        this.load();
      },
      error: error => {
        this.saving.set(false);
        const body = this.apiError(error);
        const alternativeCode = body?.errors?.['alternativeCategoryId'];
        if (alternativeCode) {
          this.alternativeError.set(
            alternativeCode === 'notFound'
              ? 'The selected category no longer exists. Choose another one.'
              : 'Select a category to suggest.',
          );
          return;
        }
        this.dialogError.set(
          body?.message ?? 'Could not apply the decision. Please try again.',
        );
        if (body?.errors?.['name'] === 'inUse') {
          this.load();
        }
      },
    });
  }

  protected statusLabel(status: CategoryRequestStatus): string {
    return status.charAt(0) + status.slice(1).toLowerCase();
  }

  protected formatDate(value: string): string {
    return new Date(value).toLocaleString();
  }

  protected dialogTitle(mode: CategoryDecision): string {
    switch (mode) {
      case 'ACCEPTED':
        return 'Accept category request';
      case 'REJECTED':
        return 'Reject category request';
      case 'ALTERNATIVE':
        return 'Suggest another category';
    }
  }

  protected confirmLabel(mode: CategoryDecision): string {
    switch (mode) {
      case 'ACCEPTED':
        return 'Accept request';
      case 'REJECTED':
        return 'Reject request';
      case 'ALTERNATIVE':
        return 'Send suggestion';
    }
  }

  private successMessage(mode: CategoryDecision, result: CategoryRequestResult): string {
    switch (mode) {
      case 'ACCEPTED':
        return `Category “${result.resolvedCategoryName ?? result.name}” was created and assigned to “${result.ingredientName}”.`;
      case 'REJECTED':
        return `Request for “${result.name}” was rejected.`;
      case 'ALTERNATIVE':
        return `Alternative category “${result.resolvedCategoryName}” was suggested to ${result.requestedBy}.`;
    }
  }

  private showNotice(kind: RequestNotice['kind'], text: string): void {
    this.notice.set({ kind, text });
    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
    }
    this.noticeTimer = setTimeout(() => this.notice.set(null), 5000);
  }

  private apiError(error: unknown): ApiError | null {
    const body = (error as { error?: unknown }).error;
    if (body && typeof body === 'object') {
      return body as ApiError;
    }
    return null;
  }

  private parseFocusRequestId(): number | null {
    const value = Number(this.route.snapshot.queryParamMap.get('requestId'));
    return Number.isInteger(value) && value > 0 ? value : null;
  }

  private describeError(error: unknown): string {
    const body = this.apiError(error);
    if (body?.message) {
      return body.message;
    }
    if ((error as { status?: number }).status === 403) {
      return 'You do not have permission to manage category requests.';
    }
    return 'Could not load category requests. Please try again.';
  }
}
