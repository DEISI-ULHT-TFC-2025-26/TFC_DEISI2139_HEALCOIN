import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface DonorProfileDto {
  userId: string;
  email: string;
  role: string;
  accountId: string;
  firstName: string;
  lastName: string;
  initials: string;
  fiscalId: string;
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
}

@Injectable({
  providedIn: 'root'
})
export class DonorService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/donors`;

  /**
   * Get authenticated donor's profile only (without wallet)
   */
  getProfile(): Observable<DonorProfileDto> {
    return this.http.get<DonorProfileDto>(`${this.apiUrl}/profile`);
  }

  /**
   * Update authenticated donor's profile (partial update)
   */
  updateProfile(update: Partial<DonorProfileDto>): Observable<any> {
    return this.http.patch(`${this.apiUrl}/me`, update);
  }

  /**
   * Deactivate authenticated donor account (soft-delete)
   */
  deactivate(): Observable<any> {
    return this.http.delete(`${this.apiUrl}/me`);
  }
}
