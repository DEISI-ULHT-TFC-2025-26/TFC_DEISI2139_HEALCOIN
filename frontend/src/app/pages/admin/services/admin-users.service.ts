import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface AdminDonorDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fiscalId: string;
  phone: string;
  country: string;
  createdAt: Date;
  deactivationDate: Date | null;
}

export interface AdminInstitutionDto {
  id: string;
  email: string;
  name: string;
  legalEntityName: string;
  nif: string;
  phone: string;
  website: string;
  createdAt: Date;
  deactivationDate: Date | null;
}

@Injectable({
  providedIn: 'root'
})
export class AdminUsersService {
  private http = inject(HttpClient);
  private apiUrl = '/api/v1/admins';

  getDonors(): Observable<AdminDonorDto[]> {
    return this.http.get<AdminDonorDto[]>(`${this.apiUrl}/donors`);
  }

  getInstitutions(): Observable<AdminInstitutionDto[]> {
    return this.http.get<AdminInstitutionDto[]>(`${this.apiUrl}/institutions`);
  }

  createInstitution(data: any): Observable<any> {
    // Relative path — apiPrefixInterceptor will prepend environment.apiUrl
    return this.http.post('/api/v1/institutions', data);
  }
}
