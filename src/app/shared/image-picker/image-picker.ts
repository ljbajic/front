import { Component, OnDestroy, forwardRef, input, signal } from '@angular/core';
import {
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
} from '@angular/forms';

export interface ImagePickerValue {
  file: File | null;
  url: string | null;
}

@Component({
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => ImagePicker),
    multi: true,
  }],
  selector: 'app-image-picker',
  templateUrl: './image-picker.html',
  styleUrl: './image-picker.scss',
})
export class ImagePicker implements ControlValueAccessor, OnDestroy {
  private static nextInputId = 0;
  private onChange: (value: ImagePickerValue) => void = () => {};
  private onTouched: () => void = () => {};
  private previewObjectUrl: string | null = null;

  protected readonly inputId = `image-picker-${ImagePicker.nextInputId++}`;
  protected readonly previewUrl = signal<string | null>(null);
  protected readonly disabled = signal(false);
  protected readonly hasImage = signal(false);
  readonly variant = input<'cover' | 'step'>('step');
  readonly label = input('Image');

  private value: ImagePickerValue = { file: null, url: null };

  writeValue(value: ImagePickerValue | null): void {
    this.revokePreview();
    this.value = value ? { ...value } : { file: null, url: null };
    this.previewUrl.set(this.value.url);
    this.hasImage.set(Boolean(this.value.file || this.value.url));
  }

  registerOnChange(fn: (value: ImagePickerValue) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  ngOnDestroy(): void {
    this.revokePreview();
  }

  protected selectImage(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    if (!file) {
      return;
    }

    this.revokePreview();
    this.previewObjectUrl = URL.createObjectURL(file);
    this.previewUrl.set(this.previewObjectUrl);
    this.hasImage.set(true);
    this.value = { ...this.value, file };
    this.onChange(this.value);
    this.onTouched();
  }

  protected removeImage(input: HTMLInputElement): void {
    this.revokePreview();
    input.value = '';
    this.previewUrl.set(null);
    this.hasImage.set(false);
    this.value = { file: null, url: null };
    this.onChange(this.value);
    this.onTouched();
  }

  protected markTouched(): void {
    this.onTouched();
  }

  private revokePreview(): void {
    if (this.previewObjectUrl) {
      URL.revokeObjectURL(this.previewObjectUrl);
      this.previewObjectUrl = null;
    }
  }
}