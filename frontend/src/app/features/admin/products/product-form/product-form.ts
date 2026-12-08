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
import { forkJoin, of } from 'rxjs';

import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';
import { CategoryAdminService } from '../../../../core/services/admin/category-admin.service';
import {
  ProductAdmin,
  ProductImageAdmin,
  ProductUpsertPayload,
} from '../../../../core/models/admin/product-admin.model';
import { ProductAdminService } from '../../../../core/services/admin/product-admin.service';
import { ApiError } from '../../../../core/models/api-error.model';
import { LoadingIndicator } from '../../../../shared/ui/loading-indicator/loading-indicator';
import { ProductImageManager } from '../product-image-manager/product-image-manager';

type ProductFormStatus = 'loading' | 'ready' | 'notFound';

type ProductFormGroup = FormGroup<{
  categoryId: FormControl<string>;
  nameAr: FormControl<string>;
  nameEn: FormControl<string>;
  descriptionAr: FormControl<string>;
  descriptionEn: FormControl<string>;
}>;

@Component({
  selector: 'app-product-form',
  imports: [RouterLink, ReactiveFormsModule, TranslatePipe, LoadingIndicator, ProductImageManager],
  templateUrl: './product-form.html',
  styleUrl: './product-form.scss',
})
export class ProductForm {
  // Built in the constructor body (not as a field initializer): with `target: ES2022`,
  // field initializers run under `useDefineForClassFields` semantics, which execute in
  // declaration order *before* the constructor body assigns parameter properties. A
  // field initializer referencing `this.formBuilder` here would read it before it's set,
  // triggering TS2729 ("used before its initialization") — the same issue Task 6 hit.
  readonly form: ProductFormGroup;

  readonly productId = signal<string | null>(null);
  readonly status = signal<ProductFormStatus>('loading');
  readonly product = signal<ProductAdmin | null>(null);
  readonly categories = signal<CategoryAdmin[]>([]);
  readonly saving = signal(false);
  readonly saveSuccess = signal(false);
  readonly errorKey = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string>>({});

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly productService: ProductAdminService,
    private readonly categoryService: CategoryAdminService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    destroyRef: DestroyRef,
  ) {
    this.form = this.formBuilder.nonNullable.group({
      categoryId: ['', Validators.required],
      nameAr: ['', Validators.required],
      nameEn: ['', Validators.required],
      descriptionAr: [''],
      descriptionEn: [''],
    });

    const id = this.route.snapshot.paramMap.get('productId');
    this.productId.set(id);

    forkJoin({
      categories: this.categoryService.listAdmin(),
      product: id ? this.productService.getAdmin(id) : of(null),
    })
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: ({ categories, product }) => {
          this.categories.set(categories);
          if (product) {
            this.product.set(product);
            this.form.setValue({
              categoryId: product.categoryId,
              nameAr: product.nameAr,
              nameEn: product.nameEn,
              descriptionAr: product.descriptionAr ?? '',
              descriptionEn: product.descriptionEn ?? '',
            });
          }
          this.status.set('ready');
        },
        error: (err) => this.status.set(err?.status === 404 ? 'notFound' : 'ready'),
      });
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
    const payload: ProductUpsertPayload = {
      categoryId: raw.categoryId,
      nameAr: raw.nameAr,
      nameEn: raw.nameEn,
      descriptionAr: raw.descriptionAr || null,
      descriptionEn: raw.descriptionEn || null,
    };

    const id = this.productId();
    const request = id ? this.productService.update(id, payload) : this.productService.create(payload);

    request.subscribe({
      next: (product) => {
        this.saving.set(false);
        this.saveSuccess.set(true);
        if (!id) {
          this.router.navigate(['/admin/products', product.id, 'edit']);
        } else {
          this.product.set(product);
        }
      },
      error: (err) => this.handleSaveError(err),
    });
  }

  onImagesChanged(images: ProductImageAdmin[]): void {
    this.product.update((p) => (p ? { ...p, images } : p));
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
