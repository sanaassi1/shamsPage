import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { CategoryAdmin } from '../../../../core/models/admin/category-admin.model';
import { CategoryAdminService } from '../../../../core/services/admin/category-admin.service';
import { LanguageService } from '../../../../core/services/language.service';
import { LoadingIndicator } from '../../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../../shared/ui/error-state/error-state';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { LocalizedTextPipe } from '../../../../shared/pipes/localized-text.pipe';
import { ConfirmDialog } from '../../../../shared/admin/confirm-dialog/confirm-dialog';

type CategoryListStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-category-list',
  imports: [
    RouterLink,
    TranslatePipe,
    LoadingIndicator,
    ErrorState,
    EmptyState,
    LocalizedTextPipe,
    ConfirmDialog,
  ],
  templateUrl: './category-list.html',
  styleUrl: './category-list.scss',
})
export class CategoryList {
  readonly status = signal<CategoryListStatus>('loading');
  readonly categories = signal<CategoryAdmin[]>([]);
  readonly actionErrorKey = signal<string | null>(null);

  private pendingDeleteId: string | null = null;

  constructor(
    private readonly categoryService: CategoryAdminService,
    destroyRef: DestroyRef,
    readonly languageService: LanguageService,
  ) {
    this.categoryService
      .listAdmin()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (categories) => {
          this.categories.set(categories);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }

  toggleStatus(category: CategoryAdmin): void {
    this.actionErrorKey.set(null);
    this.categoryService.setStatus(category.id, !category.isActive).subscribe({
      next: (updated) => this.replaceCategory(updated),
      error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
    });
  }

  moveUp(index: number): void {
    this.swap(index, index - 1);
  }

  moveDown(index: number): void {
    this.swap(index, index + 1);
  }

  confirmDelete(id: string): void {
    this.pendingDeleteId = id;
  }

  deleteConfirmed(): void {
    const id = this.pendingDeleteId;
    if (!id) {
      return;
    }
    this.actionErrorKey.set(null);
    this.categoryService.delete(id).subscribe({
      next: () => this.categories.update((list) => list.filter((c) => c.id !== id)),
      error: (err) =>
        this.actionErrorKey.set(
          err?.status === 409 ? 'admin.categories.deleteConflict' : 'admin.common.unexpectedError',
        ),
    });
  }

  private swap(indexA: number, indexB: number): void {
    const list = this.categories();
    if (indexB < 0 || indexB >= list.length) {
      return;
    }
    const a = list[indexA];
    const b = list[indexB];
    this.actionErrorKey.set(null);
    this.categoryService
      .reorder([
        { id: a.id, displayOrder: b.displayOrder },
        { id: b.id, displayOrder: a.displayOrder },
      ])
      .subscribe({
        next: () => {
          const next = [...list];
          next[indexA] = { ...b, displayOrder: a.displayOrder };
          next[indexB] = { ...a, displayOrder: b.displayOrder };
          next.sort((x, y) => x.displayOrder - y.displayOrder);
          this.categories.set(next);
        },
        error: () => this.actionErrorKey.set('admin.common.unexpectedError'),
      });
  }

  private replaceCategory(updated: CategoryAdmin): void {
    this.categories.update((list) => list.map((c) => (c.id === updated.id ? updated : c)));
  }
}
