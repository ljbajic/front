import { Component, ElementRef, HostListener, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { RecipeTypeOption } from '../../../services/recipe-editor.api';

@Component({
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => RecipeTypePicker),
    multi: true,
  }],
  selector: 'app-recipe-type-picker',
  templateUrl: './recipe-type-picker.html',
  styleUrl: './recipe-type-picker.scss',
})
export class RecipeTypePicker implements ControlValueAccessor {
  private readonly element: ElementRef<HTMLElement>;
  private onChange: (value: number[]) => void = () => {};
  private onTouched: () => void = () => {};

  readonly label = input.required<string>();
  readonly options = input.required<RecipeTypeOption[]>();
  readonly placeholder = input('Search and add types');

  protected readonly query = signal('');
  protected readonly dropdownOpen = signal(false);
  protected readonly disabled = signal(false);
  protected readonly selectedIds = signal<number[]>([]);

  protected readonly filteredOptions = computed(() => {
    const normalizedQuery = this.query().trim().toLocaleLowerCase();
    const selected = new Set(this.selectedIds());
    return this.options().filter(option =>
      !selected.has(option.id) && option.name.toLocaleLowerCase().includes(normalizedQuery),
    );
  });

  protected readonly selectedOptions = computed(() => {
    const selected = new Set(this.selectedIds());
    return this.options().filter(option => selected.has(option.id));
  });

  constructor(element: ElementRef<HTMLElement>) {
    this.element = element;
  }

  writeValue(value: number[] | null): void {
    this.selectedIds.set(Array.isArray(value) ? [...value] : []);
  }

  registerOnChange(fn: (value: number[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  @HostListener('document:click', ['$event'])
  protected closeOnOutsideClick(event: MouseEvent): void {
    if (!this.element.nativeElement.contains(event.target as Node)) {
      this.closeDropdown();
    }
  }

  protected addType(option: RecipeTypeOption): void {
    this.updateSelected([...this.selectedIds(), option.id]);
    this.query.set('');
    this.dropdownOpen.set(false);
  }

  protected removeType(id: number): void {
    this.updateSelected(this.selectedIds().filter(selectedId => selectedId !== id));
  }

  protected markTouched(): void {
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

  private updateSelected(value: number[]): void {
    this.selectedIds.set(value);
    this.onChange(value);
  }
}
