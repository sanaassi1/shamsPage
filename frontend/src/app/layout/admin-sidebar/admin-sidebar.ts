import { Component, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { AuthService } from '../../core/services/auth.service';
import { Logo } from '../../shared/logo/logo';

@Component({
  selector: 'app-admin-sidebar',
  imports: [RouterLink, RouterLinkActive, TranslatePipe, Logo],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.scss',
})
export class AdminSidebar {
  readonly isMobileMenuOpen = signal(false);

  constructor(
    readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/admin/login']);
  }
}
