import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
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
  private apiUrl = `${environment.apiUrl}/api/v1/admins`;

  getDonors(): Observable<AdminDonorDto[]> {
    return this.http.get<AdminDonorDto[]>(`${this.apiUrl}/donors`);
  }

  getInstitutions(): Observable<AdminInstitutionDto[]> {
    return this.http.get<AdminInstitutionDto[]>(`${this.apiUrl}/institutions`);
  }

  createInstitution(data: any): Observable<any> {
    // Endereço público /api/v1/institutions conforme o backend já fornece
    return this.http.post(`${environment.apiUrl}/api/v1/institutions`, data);
  }
}
