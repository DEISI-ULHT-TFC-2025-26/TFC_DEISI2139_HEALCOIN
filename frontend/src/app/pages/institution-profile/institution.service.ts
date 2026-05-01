import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface InstitutionProfileDto {
  id: string;
  email: string;
  role: string;
  accountId: string;
  name: string;
  description?: string;
  fiscalId: string;
  walletAddress?: string;
  country: string;
  address: string;
  district?: string;
  county?: string;
  zipCode?: string;
  phone?: string;
  mobile?: string;
  createdAt: Date;
  deactivationDate?: Date;
  version: number;
  initials: string;
}

@Injectable({
  providedIn: 'root'
})
export class InstitutionService {
  private http = inject(HttpClient);
  private apiUrl = '/api/v1/institutions';

  /**
   * Get the authenticated institution's own profile.
   * Calls GET /institutions/me
   */
  getMyProfile(): Observable<InstitutionProfileDto> {
    return this.http.get<InstitutionProfileDto>(`${this.apiUrl}/me`);
  }
}
