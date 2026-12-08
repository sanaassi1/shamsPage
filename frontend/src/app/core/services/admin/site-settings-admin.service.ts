import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { SiteSettingsAdmin, SiteSettingsUpdatePayload } from '../../models/admin/site-settings-admin.model';

@Injectable({ providedIn: 'root' })
export class SiteSettingsAdminService {
  constructor(private readonly http: HttpClient) {}

  getAdmin(): Observable<SiteSettingsAdmin> {
    return this.http.get<SiteSettingsAdmin>(`${environment.apiBaseUrl}/admin/site-settings`);
  }

  update(payload: SiteSettingsUpdatePayload): Observable<SiteSettingsAdmin> {
    return this.http.put<SiteSettingsAdmin>(`${environment.apiBaseUrl}/admin/site-settings`, payload);
  }

  uploadHeroImage(file: File): Observable<SiteSettingsAdmin> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<SiteSettingsAdmin>(
      `${environment.apiBaseUrl}/admin/site-settings/hero-image`,
      formData,
    );
  }

  uploadAboutImage(file: File): Observable<SiteSettingsAdmin> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<SiteSettingsAdmin>(
      `${environment.apiBaseUrl}/admin/site-settings/about-image`,
      formData,
    );
  }
}
