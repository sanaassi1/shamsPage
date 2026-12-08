import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { DashboardService } from './dashboard.service';
import { DashboardSummary } from '../../models/admin/dashboard-summary.model';

describe('DashboardService', () => {
  let service: DashboardService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), DashboardService],
    });
    service = TestBed.inject(DashboardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('fetches the dashboard summary', () => {
    const payload: DashboardSummary = {
      totalCategories: 3,
      totalProducts: 10,
      recentProducts: [],
      featuredProducts: [],
    };
    let result: DashboardSummary | undefined;
    service.getSummary().subscribe((r) => (result = r));
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/admin/dashboard/summary`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);
    expect(result).toEqual(payload);
  });
});
