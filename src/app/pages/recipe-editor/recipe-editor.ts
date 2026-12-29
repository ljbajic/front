import { TitleCasePipe } from '@angular/common';
import {
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  FormArray,
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  RECIPE_STEP_TYPES,
  RecipeEditorApi,
  RecipeEditorData,
  RecipeEditorIngredient,
  RecipeEditorIngredientValue,
  RecipeEditorPayload,
  RecipeAmountUnit,
  RecipeStepType,
  RecipeIngredientOption,
  RecipeTypeOption,
} from '../../services/recipe-editor.api';
import { RecipeIngredientPicker } from './recipe-ingredient-picker/recipe-ingredient-picker';
import { ImagePicker, ImagePickerValue } from '../../shared/image-picker/image-picker';
import { forkJoin } from 'rxjs';
import { RecipeTypePicker } from './recipe-type-picker/recipe-type-picker';

interface RecipeStepControls {
  title: FormControl<string>;
  content: FormControl<string>;
  durationMinutes: FormControl<number | null>;
  type: FormControl<RecipeStepType>;
  image: FormControl<ImagePickerValue>;
}

function createStep(): FormGroup<RecipeStepControls> {
  const step = new FormGroup<RecipeStepControls>({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    content: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    durationMinutes: new FormControl<number | null>(null),
    type: new FormControl<RecipeStepType>('COOKING', { nonNullable: true }),
    image: new FormControl<ImagePickerValue>({ file: null, url: null }, { nonNullable: true }),
  });

  step.controls.durationMinutes.setValidators(durationValidators(step.controls.type.value));
  return step;
}

function durationValidators(type: RecipeStepType): ValidatorFn[] {
  return type === 'RAW' || type === 'OTHER'
    ? [Validators.min(1)]
    : [Validators.required, Validators.min(1)];
}

function optionalDecimalValidator(control: AbstractControl): ReturnType<ValidatorFn> {
  const value: unknown = control.value;
  if (value === '') {
    return null;
  }

  return typeof value === 'string' && /^-?(?:\d+\.?\d*|\.\d+)$/.test(value)
    ? null
    : { numeric: true };
}

function coordinateValue(value: string): number | null {
  return value === '' ? null : Number(value);
}

@Component({
  imports: [ReactiveFormsModule, RouterLink, TitleCasePipe, RecipeIngredientPicker, RecipeTypePicker, ImagePicker],
  selector: 'app-recipe-editor',
  templateUrl: './recipe-editor.html',
  styleUrl: './recipe-editor.scss',
})
export class RecipeEditor implements OnInit {
  private readonly api = inject(RecipeEditorApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly stepTypes = RECIPE_STEP_TYPES;
  protected readonly ingredients = signal<RecipeIngredientOption[]>([]);
  protected readonly loading = signal(true);
  protected readonly ingredientError = signal('');
  protected readonly recipeLoadError = signal('');
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly recipeId = signal<number | null>(null);
  protected readonly isEditing = computed(() => this.recipeId() !== null);

  protected readonly steps = new FormArray<FormGroup<RecipeStepControls>>([], {
    validators: [Validators.minLength(1)],
  });

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)],
    }),
    dinerCount: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(1)],
    }),
    description: new FormControl('', { nonNullable: true }),
    coverImage: new FormControl<ImagePickerValue>({ file: null, url: null }, { nonNullable: true }),
    country: new FormControl('', { nonNullable: true }),
    region: new FormControl('', { nonNullable: true }),
    city: new FormControl('', { nonNullable: true }),
    latitude: new FormControl('', {
      nonNullable: true,
      validators: [optionalDecimalValidator, Validators.min(-90), Validators.max(90)],
    }),
    longitude: new FormControl('', {
      nonNullable: true,
      validators: [optionalDecimalValidator, Validators.min(-180), Validators.max(180)],
    }),
    ingredients: new FormControl<RecipeEditorIngredientValue[]>([], {
      nonNullable: true,
      validators: [Validators.required],
    }),
    steps: this.steps,
    dishTypeIds: new FormControl<number[]>([], { nonNullable: true }),
    dietTypeIds: new FormControl<number[]>([], { nonNullable: true }),
    mealTypeIds: new FormControl<number[]>([], { nonNullable: true }),
  });

  protected readonly dishTypes = signal<RecipeTypeOption[]>([]);
  protected readonly dietTypes = signal<RecipeTypeOption[]>([]);
  protected readonly mealTypes = signal<RecipeTypeOption[]>([]);
  protected readonly recipeTypeError = signal('');

  private pendingTypes: number[] | null = null;

  ngOnInit(): void {
    const routeId = this.route.snapshot.paramMap.get('id');
    const id = routeId ? Number(routeId) : null;

    if (id !== null && (!Number.isInteger(id) || id < 1)) {
      this.recipeLoadError.set('This recipe ID is invalid. The editor is open as a blank draft.');
      this.loading.set(false);
      this.addStep();
      return;
    }

    this.recipeId.set(id);
    this.addStep();
    this.loadEditor(id);
  }

  protected addStep(): void {
    this.steps.push(createStep());
  }

  protected durationIsOptional(step: FormGroup<RecipeStepControls>): boolean {
    return step.controls.type.value === 'RAW' || step.controls.type.value === 'OTHER';
  }

  protected updateStepDuration(index: number): void {
    const duration = this.steps.at(index).controls.durationMinutes;
    duration.setValidators(durationValidators(this.steps.at(index).controls.type.value));
    duration.updateValueAndValidity();
  }

  protected removeStep(index: number): void {
    this.steps.removeAt(index);
  }

  protected submit(): void {
    this.error.set('');
    this.success.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: RecipeEditorPayload = {
      title: this.form.controls.name.value.trim(),
      image: this.form.controls.coverImage.value.url,
      description: this.form.controls.description.value.trim() || null,
      dinerCount: this.form.controls.dinerCount.value,
      country: this.form.controls.country.value.trim() || null,
      region: this.form.controls.region.value.trim() || null,
      city: this.form.controls.city.value.trim() || null,
      latitude: coordinateValue(this.form.controls.latitude.value),
      longitude: coordinateValue(this.form.controls.longitude.value),
      ingredients: this.form.controls.ingredients.value.map(ingredient => ({
        ingredientId: ingredient.ingredientId,
        amount: ingredient.amount!,
        unit: ingredient.unit as RecipeAmountUnit,
      })),
      steps: this.steps.controls.map(step => ({
        title: step.controls.title.value.trim(),
        content: step.controls.content.value.trim(),
        image: step.controls.image.value.url,
        duration: step.controls.durationMinutes.value,
        type: step.controls.type.value,
      })),
      stepImageIndexes: this.steps.controls.flatMap((step, index) =>
        step.controls.image.value.file ? [index] : [],
      ),
      types: [...new Set([
        ...this.form.controls.dishTypeIds.value,
        ...this.form.controls.dietTypeIds.value,
        ...this.form.controls.mealTypeIds.value,
      ])],
    };

    this.saving.set(true);
    this.api.save(
      payload,
      this.form.controls.coverImage.value.file,
      this.steps.controls.map(step => step.controls.image.value.file),
      this.recipeId(),
    ).subscribe({
      next: response => {
        this.saving.set(false);
        if (this.recipeId() === null && typeof response === 'number') {
          void this.router.navigate(['/recipes', response], { replaceUrl: true });
          return;
        }

        this.success.set('Recipe saved.');
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Could not save this recipe. Please try again.');
      },
    });
  }

  private loadEditor(id: number | null): void {
    this.api.getAllIngredients().subscribe({
      next: ingredients => {
        this.ingredients.set(ingredients);
        this.loading.set(false);
      },
      error: () => {
        this.ingredientError.set('Ingredients are unavailable right now. You can still fill in the rest of the recipe.');
        this.loading.set(false);
      },
    });

    forkJoin({
      dishes: this.api.getAllRecipeTypes('DISH'),
      diets: this.api.getAllRecipeTypes('DIET'),
      meals: this.api.getAllRecipeTypes('MEAL'),
    }).subscribe({
      next: ({ dishes, diets, meals }) => {
        this.dishTypes.set(dishes);
        this.dietTypes.set(diets);
        this.mealTypes.set(meals);
        this.applyPendingRecipeTypes(dishes, diets, meals);
      },
      error: () => {
        this.recipeTypeError.set('Recipe types are unavailable right now.');
      },
    });

    if (id === null) {
      return;
    }

    this.api.getRecipe(id).subscribe({
      next: recipe => {
        this.steps.clear();
        this.populateForm(recipe);
      },
      error: () => {
        this.recipeLoadError.set('Recipe details could not be loaded. You can still use the form as a draft.');
      },
    });
  }

  private populateForm(recipe: RecipeEditorData): void {
    this.form.controls.name.setValue(recipe.title);
    this.form.patchValue({
      dinerCount: recipe.dinerCount ?? null,
      description: recipe.description ?? '',
      country: recipe.country ?? '',
      region: recipe.region ?? '',
      city: recipe.city ?? '',
      latitude: recipe.latitude?.toString() ?? '',
      longitude: recipe.longitude?.toString() ?? '',
    });
    const recipeIngredients: RecipeEditorIngredientValue[] = recipe.ingredients ??
      (recipe.ingredientIds ?? []).map(ingredientId => ({
        ingredientId,
        amount: null,
        unit: '',
      }));
    this.form.controls.ingredients.setValue(recipeIngredients);
    this.form.controls.coverImage.setValue({ file: null, url: recipe.image });
    this.pendingTypes = recipe.types ?? [];

    for (const step of recipe.steps ?? []) {
      const stepForm = createStep();
      stepForm.patchValue({
        title: step.title,
        content: step.content,
        durationMinutes: step.duration,
        type: step.type,
        image: { file: null, url: step.image },
      });
      this.updateDurationValidators(stepForm);
      this.steps.push(stepForm);
    }

    if (this.steps.length === 0) {
      this.addStep();
    }
  }

  private updateDurationValidators(step: FormGroup<RecipeStepControls>): void {
    step.controls.durationMinutes.setValidators(durationValidators(step.controls.type.value));
    step.controls.durationMinutes.updateValueAndValidity({ emitEvent: false });
  }

  private applyPendingRecipeTypes(
    dishes: RecipeTypeOption[],
    diets: RecipeTypeOption[],
    meals: RecipeTypeOption[],
  ): void {
    if (!this.pendingTypes) {
      return;
    }

    const ids = new Set(this.pendingTypes);
    this.form.controls.dishTypeIds.setValue(dishes.filter(type => ids.has(type.id)).map(type => type.id));
    this.form.controls.dietTypeIds.setValue(diets.filter(type => ids.has(type.id)).map(type => type.id));
    this.form.controls.mealTypeIds.setValue(meals.filter(type => ids.has(type.id)).map(type => type.id));
    this.pendingTypes = null;
  }
}