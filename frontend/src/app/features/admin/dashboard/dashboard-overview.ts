import { Component, DestroyRef, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { DashboardSummary } from '../../../core/models/admin/dashboard-summary.model';
import { DashboardService } from '../../../core/services/admin/dashboard.service';
import { LanguageService } from '../../../core/services/language.service';
import { LoadingIndicator } from '../../../shared/ui/loading-indicator/loading-indicator';
import { ErrorState } from '../../../shared/ui/error-state/error-state';
import { LocalizedTextPipe } from '../../../shared/pipes/localized-text.pipe';

type DashboardStatus = 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-dashboard-overview',
  imports: [RouterLink, TranslatePipe, LoadingIndicator, ErrorState, LocalizedTextPipe],
  templateUrl: './dashboard-overview.html',
  styleUrl: './dashboard-overview.scss',
})
export class DashboardOverview {
  readonly status = signal<DashboardStatus>('loading');
  readonly summary = signal<DashboardSummary | null>(null);

  constructor(
    private readonly dashboardService: DashboardService,
    destroyRef: DestroyRef,
    readonly languageService: LanguageService,
  ) {
    this.dashboardService
      .getSummary()
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe({
        next: (summary) => {
          this.summary.set(summary);
          this.status.set('ready');
        },
        error: () => this.status.set('error'),
      });
  }
}
