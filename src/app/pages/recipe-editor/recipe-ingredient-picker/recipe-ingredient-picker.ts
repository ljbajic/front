import { Component, ElementRef, HostListener, computed, forwardRef, input, signal } from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
} from '@angular/forms';

import {
  RECIPE_AMOUNT_UNITS,
  RecipeAmountUnit,
  RecipeEditorIngredientValue,
  RecipeIngredientOption,
} from '../../../services/recipe-editor.api';

@Component({
  imports: [ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => RecipeIngredientPicker),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => RecipeIngredientPicker),
      multi: true,
    },
  ],
  selector: 'app-recipe-ingredient-picker',
  templateUrl: './recipe-ingredient-picker.html',
  styleUrl: './recipe-ingredient-picker.scss',
})
export class RecipeIngredientPicker implements ControlValueAccessor, Validator {
  private readonly element: ElementRef<HTMLElement>;
  private onChange: (value: RecipeEditorIngredientValue[]) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  readonly ingredients = input.required<RecipeIngredientOption[]>();
  protected readonly amountUnits = RECIPE_AMOUNT_UNITS;
  protected readonly ingredientQuery = signal('');
  protected readonly dropdownOpen = signal(false);
  protected readonly touched = signal(false);
  protected readonly disabled = signal(false);
  protected readonly selected = signal<RecipeEditorIngredientValue[]>([]);
  protected readonly filteredIngredients = computed(() => {
    const query = this.ingredientQuery().trim().toLocaleLowerCase();
    const selectedIds = new Set(this.selected().map(item => item.ingredientId));

    return this.ingredients().filter(ingredient =>
      !selectedIds.has(ingredient.id) &&
      ingredient.name.toLocaleLowerCase().includes(query),
    );
  });

  constructor(element: ElementRef<HTMLElement>) {
    this.element = element;
  }

  writeValue(value: RecipeEditorIngredientValue[] | null): void {
    this.selected.set(Array.isArray(value) ? value.map(item => ({ ...item })) : []);
  }

  registerOnChange(fn: (value: RecipeEditorIngredientValue[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const entries = control.value as RecipeEditorIngredientValue[] | null;
    if (!Array.isArray(entries) || entries.length === 0) {
      return { required: true };
    }

    return entries.every(entry =>
      typeof entry.amount === 'number' && Number.isFinite(entry.amount) && entry.amount > 0 && !!entry.unit,
    ) ? null : { invalidIngredientAmounts: true };
  }

  @HostListener('document:click', ['$event'])
  protected closeOnOutsideClick(event: MouseEvent): void {
    if (!this.element.nativeElement.contains(event.target as Node)) {
      this.closeDropdown();
    }
  }

  protected addIngredient(ingredient: RecipeIngredientOption): void {
    this.updateSelected([
      ...this.selected(),
      { ingredientId: ingredient.id, amount: null, unit: '' },
    ]);
    this.ingredientQuery.set('');
    this.dropdownOpen.set(false);
  }

  protected updateAmount(ingredientId: number, event: Event): void {
    const rawValue = (event.target as HTMLInputElement).value;
    const amount = rawValue === '' ? null : Number(rawValue);
    this.updateSelected(this.selected().map(item =>
      item.ingredientId === ingredientId
        ? { ...item, amount: Number.isFinite(amount) ? amount : null }
        : item,
    ));
  }

  protected updateUnit(ingredientId: number, event: Event): void {
    const unit = (event.target as HTMLSelectElement).value as RecipeAmountUnit | '';
    this.updateSelected(this.selected().map(item =>
      item.ingredientId === ingredientId ? { ...item, unit } : item,
    ));
  }

  protected removeIngredient(ingredientId: number): void {
    this.updateSelected(this.selected().filter(item => item.ingredientId !== ingredientId));
  }

  protected amountInvalid(item: RecipeEditorIngredientValue): boolean {
    return this.touched() && (item.amount === null || !Number.isFinite(item.amount) || item.amount <= 0);
  }

  protected unitInvalid(item: RecipeEditorIngredientValue): boolean {
    return this.touched() && !item.unit;
  }

  protected markTouched(): void {
    this.touched.set(true);
    this.onTouched();
  }

  protected closeDropdown(): void {
    this.dropdownOpen.set(false);
    this.markTouched();
  }

  protected handleFocusOut(event: FocusEvent): void {
    const nextTarget = event.relatedTarget;
    if (!(nextTarget instanceof Node) || !this.element.nativeElement.contains(nextTarget)) {
      this.closeDropdown();
    }
  }

  private updateSelected(value: RecipeEditorIngredientValue[]): void {
    this.selected.set(value);
    this.onChange(value);
    this.onValidatorChange();
  }
}