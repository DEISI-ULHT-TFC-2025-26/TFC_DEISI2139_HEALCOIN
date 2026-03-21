import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { FiscalReportDto, GetFiscalSummaryDto } from './dtos/fiscal.dto';

@Injectable({
  providedIn: 'root'
})
export class FiscalService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/fiscal`;

  getCurrentReport(nif: string, year: number): Observable<FiscalReportDto> {
    const params = new HttpParams()
      .set('nif', nif)
      .set('year', year.toString());
    return this.http.get<FiscalReportDto>(`${this.apiUrl}/current`, { params });
  }

  generateReport(payload: GetFiscalSummaryDto): Observable<FiscalReportDto> {
    return this.http.post<FiscalReportDto>(`${this.apiUrl}/generate`, payload);
  }
  
  // Custom method to fetch a general list if the API supports it
  getAllReports(): Observable<FiscalReportDto[]> {
    return this.http.get<FiscalReportDto[]>(this.apiUrl);
  }
}
