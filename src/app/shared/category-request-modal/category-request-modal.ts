import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, DestroyRef, EventEmitter, OnInit, Output, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, debounceTime, distinctUntilChanged, finalize, of, startWith, switchMap, tap } from 'rxjs';

import {
  CategoryRequestFormError,
  CategoryRequestResult,
  CategoryRequestService,
  CategoryRequestStatus,
  IngredientOption,
} from '../../services/category-request.service';

type ModalView = 'form' | 'mine';

@Component({
  imports: [FormsModule],
  selector: 'app-category-request-modal',
  templateUrl: './category-request-modal.html',
  styleUrl: './category-request-modal.scss',
})
export class CategoryRequestModal implements OnInit {
  readonly initialView = input<'form' | 'mine'>('form');
  readonly focusRequestId = input<number | null>(null);
  @Output() closed = new EventEmitter<void>();

  private readonly service = inject(CategoryRequestService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly searchTerms = new Subject<string>();
  private readonly errorMessages: Record<string, string> = {
    required: 'This field is required.',
    maxlength: 'This value is too long.',
    inUse: 'A category with this name already exists.',
  };

  protected view: ModalView = 'form';
  protected name = '';
  protected description = '';
  protected ingredientSearch = '';
  protected selectedIngredientId: number | null = null;
  protected ingredients: IngredientOption[] = [];
  protected loadingIngredients = false;
  protected ingredientError = '';
  protected submitting = false;
  protected submitted = false;
  protected errorMessage = '';
  protected fieldErrors: Record<string, string> = {};

  protected readonly mineRequests = signal<CategoryRequestResult[]>([]);
  protected readonly mineLoading = signal(false);
  protected readonly mineError = signal('');
  protected readonly minePage = signal(0);
  protected readonly mineTotalPages = signal(0);
  protected readonly mineTotalElements = signal(0);

  ngOnInit(): void {
    this.view = this.initialView();
    if (this.view === 'mine') {
      this.loadMine(0);
    }

    this.searchTerms.pipe(
      startWith(''),
      debounceTime(200),
      distinctUntilChanged(),
      tap(() => {
        this.loadingIngredients = true;
        this.ingredientError = '';
        this.changeDetector.markForCheck();
      }),
      switchMap(term => this.service.searchIngredients(term).pipe(
        catchError(() => {
          this.ingredientError = 'Could not load ingredients.';
          return of([]);
        }),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(ingredients => {
      this.ingredients = ingredients;
      this.loadingIngredients = false;
      this.changeDetector.markForCheck();
    });
  }

  protected showView(view: ModalView): void {
    if (this.view === view) {
      return;
    }
    this.view = view;
    if (view === 'mine') {
      this.loadMine(0);
    }
  }

  protected onIngredientSearchChange(value: string): void {
    this.searchTerms.next(value.trim());
  }

  protected selectIngredient(id: number): void {
    this.selectedIngredientId = id;
    delete this.fieldErrors['ingredientId'];
  }

  protected errorText(field: string): string {
    const code = this.fieldErrors[field];
    return code ? this.errorMessages[code] ?? 'Invalid value.' : '';
  }

  protected get canSubmit(): boolean {
    return !this.submitting
      && this.name.trim().length > 0
      && this.selectedIngredientId !== null;
  }

  protected submit(): void {
    if (!this.canSubmit) {
      return;
    }

    this.errorMessage = '';
    this.fieldErrors = {};
    this.submitting = true;

    this.service.create({
      name: this.name.trim(),
      description: this.description.trim() || null,
      ingredientId: this.selectedIngredientId!,
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.submitting = false;
          this.changeDetector.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.submitted = true;
        },
        error: (response: HttpErrorResponse) => {
          const body = response.error as CategoryRequestFormError | null;
          this.fieldErrors = body?.errors ?? {};
          if (Object.keys(this.fieldErrors).length === 0) {
            this.errorMessage = 'The request could not be sent. Please try again.';
          }
        },
      });
  }

  protected loadMine(page: number): void {
    this.mineLoading.set(true);
    this.mineError.set('');

    const size = this.focusRequestId() !== null ? 100 : 10;
    this.service.listMine(page, size)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.mineRequests.set(response.content);
          this.minePage.set(response.page);
          this.mineTotalPages.set(response.totalPages);
          this.mineTotalElements.set(response.totalElements);
          this.mineLoading.set(false);
        },
        error: () => {
          this.mineError.set('Could not load your requests. Please try again.');
          this.mineLoading.set(false);
        },
      });
  }

  protected previousMinePage(): void {
    if (this.minePage() > 0) {
      this.loadMine(this.minePage() - 1);
    }
  }

  protected nextMinePage(): void {
    if (this.minePage() + 1 < this.mineTotalPages()) {
      this.loadMine(this.minePage() + 1);
    }
  }

  protected statusLabel(status: CategoryRequestStatus): string {
    return status
      .toLowerCase()
      .split('_')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  protected formatDate(value: string): string {
    return new Date(value).toLocaleString();
  }

  protected close(): void {
    this.closed.emit();
  }
}
