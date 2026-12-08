import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { CategoryAdmin, CategoryUpsertPayload } from '../../../../core/models/admin/category-admin.model';
import { CategoryAdminService } from '../../../../core/services/admin/category-admin.service';
import { ApiError } from '../../../../core/models/api-error.model';
import { LoadingIndicator } from '../../../../shared/ui/loading-indicator/loading-indicator';
import { ImageUploadField } from '../../../../shared/admin/image-upload-field/image-upload-field';
import { ConfirmDialog } from '../../../../shared/admin/confirm-dialog/confirm-dialog';

type CategoryFormStatus = 'loading' | 'ready' | 'notFound';

type CategoryFormGroup = FormGroup<{
  nameAr: FormControl<string>;
  nameEn: FormControl<string>;
  descriptionAr: FormControl<string>;
  descriptionEn: FormControl<string>;
}>;

@Component({
  selector: 'app-category-form',
  imports: [RouterLink, ReactiveFormsModule, TranslatePipe, LoadingIndicator, ImageUploadField, ConfirmDialog],
  templateUrl: './category-form.html',
  styleUrl: './category-form.scss',
})
export class CategoryForm {
  // Built in the constructor body (not as a field initializer): with `target: ES2022`,
  // field initializers run under `useDefineForClassFields` semantics, which execute in
  // declaration order *before* the constructor body assigns parameter properties. A
  // field initializer referencing `this.formBuilder` here would read it before it's set,
  // triggering TS2729 ("used before its initialization") — the same issue Task 6 hit.
  readonly form: CategoryFormGroup;

  readonly categoryId = signal<string | null>(null);
  readonly status = signal<CategoryFormStatus>('ready');
  readonly category = signal<CategoryAdmin | null>(null);
  readonly saving = signal(false);
  readonly saveSuccess = signal(false);
  readonly errorKey = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string>>({});
  readonly imageUploading = signal(false);
  readonly imageErrorKey = signal<string | null>(null);

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly categoryService: CategoryAdminService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    destroyRef: DestroyRef,
  ) {
    this.form = this.formBuilder.nonNullable.group({
      nameAr: ['', Validators.required],
      nameEn: ['', Validators.required],
      descriptionAr: [''],
      descriptionEn: [''],
    });

    const id = this.route.snapshot.paramMap.get('categoryId');
    if (id) {
      this.categoryId.set(id);
      this.status.set('loading');
      this.categoryService
        .getAdmin(id)
        .pipe(takeUntilDestroyed(destroyRef))
        .subscribe({
          next: (category) => {
            this.category.set(category);
            this.form.setValue({
              nameAr: category.nameAr,
              nameEn: category.nameEn,
              descriptionAr: category.descriptionAr ?? '',
              descriptionEn: category.descriptionEn ?? '',
            });
            this.status.set('ready');
          },
          error: (err) => this.status.set(err?.status === 404 ? 'notFound' : 'ready'),
        });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.saveSuccess.set(false);
    this.errorKey.set(null);
    this.fieldErrors.set({});

    const raw = this.form.getRawValue();
    const payload: CategoryUpsertPayload = {
      nameAr: raw.nameAr,
      nameEn: raw.nameEn,
      descriptionAr: raw.descriptionAr || null,
      descriptionEn: raw.descriptionEn || null,
    };

    const id = this.categoryId();
    const request = id ? this.categoryService.update(id, payload) : this.categoryService.create(payload);

    request.subscribe({
      next: (category) => {
        this.saving.set(false);
        this.saveSuccess.set(true);
        if (!id) {
          this.router.navigate(['/admin/categories', category.id, 'edit']);
        } else {
          this.category.set(category);
        }
      },
      error: (err) => this.handleSaveError(err),
    });
  }

  onImageSelected(file: File): void {
    const id = this.categoryId();
    if (!id) {
      return;
    }
    this.imageUploading.set(true);
    this.imageErrorKey.set(null);
    this.categoryService.uploadImage(id, file).subscribe({
      next: (category) => {
        this.category.set(category);
        this.imageUploading.set(false);
      },
      error: () => {
        this.imageUploading.set(false);
        this.imageErrorKey.set('admin.common.unexpectedError');
      },
    });
  }

  removeImage(): void {
    const id = this.categoryId();
    if (!id) {
      return;
    }
    this.imageUploading.set(true);
    this.imageErrorKey.set(null);
    this.categoryService.deleteImage(id).subscribe({
      next: (category) => {
        this.category.set(category);
        this.imageUploading.set(false);
      },
      error: () => {
        this.imageUploading.set(false);
        this.imageErrorKey.set('admin.common.unexpectedError');
      },
    });
  }

  private handleSaveError(err: unknown): void {
    this.saving.set(false);
    const apiError = (err as { error?: ApiError })?.error;
    if (apiError?.code === 'VALIDATION_FAILED') {
      const map: Record<string, string> = {};
      for (const fieldError of apiError.fieldErrors) {
        map[fieldError.field] = fieldError.message;
      }
      this.fieldErrors.set(map);
      return;
    }
    this.errorKey.set('admin.common.unexpectedError');
  }
}
