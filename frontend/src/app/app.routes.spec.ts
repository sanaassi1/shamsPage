import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { AdminLogin } from './features/admin/login/admin-login';
import { AdminLayout } from './layout/admin-layout/admin-layout';
import { DashboardOverview } from './features/admin/dashboard/dashboard-overview';
import { SiteSettingsForm } from './features/admin/settings/site-settings-form';
import { ChangePasswordForm } from './features/admin/account/change-password-form';
import { Home } from './features/home/home';

describe('app.routes', () => {
  async function navigate(url: string, isAuthenticated: boolean): Promise<Router> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        provideTranslateService({
          loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }),
          fallbackLang: 'en',
          lang: 'en',
        }),
        { provide: AuthService, useValue: { isAuthenticated: () => isAuthenticated } },
      ],
    });

    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    return router;
  }

  it('resolves the public home route', async () => {
    const router = await navigate('/', true);
    expect(router.url).toBe('/');
    expect(router.routerState.root.firstChild?.firstChild?.component).toBe(Home);
  });

  it('redirects an unauthenticated visitor away from the guarded admin area', async () => {
    const router = await navigate('/admin', false);
    expect(router.url).toBe('/admin/login');
  });

  it('allows an authenticated admin into the dashboard without a redirect', async () => {
    const router = await navigate('/admin', true);
    expect(router.url).toBe('/admin');
    expect(router.routerState.root.firstChild?.firstChild?.component).toBe(DashboardOverview);
  });

  it('serves the login page without requiring authentication', async () => {
    const router = await navigate('/admin/login', false);
    expect(router.url).toBe('/admin/login');
    expect(router.routerState.root.firstChild?.component).toBe(AdminLogin);
  });

  it('resolves the last admin child route (settings) once authenticated', async () => {
    const router = await navigate('/admin/settings', true);
    expect(router.url).toBe('/admin/settings');
    expect(router.routerState.root.firstChild?.firstChild?.component).toBe(SiteSettingsForm);
  });

  it('wires AdminLayout as the parent component for every guarded admin route', async () => {
    const router = await navigate('/admin/categories', true);
    expect(router.routerState.root.firstChild?.component).toBe(AdminLayout);
  });

  it('redirects an unknown path to the public home route', async () => {
    const router = await navigate('/this-route-does-not-exist', true);
    expect(router.url).toBe('/');
  });

  it('resolves the change-password admin route once authenticated', async () => {
    const router = await navigate('/admin/change-password', true);
    expect(router.url).toBe('/admin/change-password');
    expect(router.routerState.root.firstChild?.firstChild?.component).toBe(ChangePasswordForm);
  });
});
