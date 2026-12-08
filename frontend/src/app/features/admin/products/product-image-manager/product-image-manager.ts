import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { ProductImageAdmin } from '../../../../core/models/admin/product-admin.model';
import { ProductAdminService } from '../../../../core/services/admin/product-admin.service';
import { ConfirmDialog } from '../../../../shared/admin/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-product-image-manager',
  imports: [TranslatePipe, ConfirmDialog],
  templateUrl: './product-image-manager.html',
  styleUrl: './product-image-manager.scss',
})
export class ProductImageManager {
  readonly productId = input.required<string>();
  readonly images = input.required<ProductImageAdmin[]>();

  readonly imagesChanged = output<ProductImageAdmin[]>();

  readonly uploading = signal(false);
  readonly errorKey = signal<string | null>(null);

  private pendingDeleteId: string | null = null;

  constructor(private readonly productService: ProductAdminService) {}

  onFilesSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    const files = target.files ? Array.from(target.files) : [];
    target.value = '';
    if (files.length === 0) {
      return;
    }
    this.uploading.set(true);
    this.errorKey.set(null);
    this.productService.uploadImages(this.productId(), files).subscribe({
      next: (images) => {
        this.uploading.set(false);
        this.imagesChanged.emit(images);
      },
      error: () => {
        this.uploading.set(false);
        this.errorKey.set('admin.common.unexpectedError');
      },
    });
  }

  setMain(imageId: string): void {
    this.errorKey.set(null);
    this.productService.setMainImage(this.productId(), imageId).subscribe({
      next: (images) => this.imagesChanged.emit(images),
      error: () => this.errorKey.set('admin.common.unexpectedError'),
    });
  }

  moveUp(index: number): void {
    this.swap(index, index - 1);
  }

  moveDown(index: number): void {
    this.swap(index, index + 1);
  }

  confirmDelete(imageId: string): void {
    this.pendingDeleteId = imageId;
  }

  deleteConfirmed(): void {
    const imageId = this.pendingDeleteId;
    if (!imageId) {
      return;
    }
    this.errorKey.set(null);
    this.productService.deleteImage(this.productId(), imageId).subscribe({
      next: (images) => this.imagesChanged.emit(images),
      error: () => this.errorKey.set('admin.common.unexpectedError'),
    });
  }

  private swap(indexA: number, indexB: number): void {
    const list = this.images();
    if (indexB < 0 || indexB >= list.length) {
      return;
    }
    const a = list[indexA];
    const b = list[indexB];
    this.errorKey.set(null);
    this.productService
      .reorderImages(this.productId(), [
        { id: a.id, displayOrder: b.displayOrder },
        { id: b.id, displayOrder: a.displayOrder },
      ])
      .subscribe({
        next: (images) => this.imagesChanged.emit(images),
        error: () => this.errorKey.set('admin.common.unexpectedError'),
      });
  }
}
