import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { FiscalReportSummaryDto, GenerateFiscalReportDto } from './dtos/fiscal.dto';

@Injectable({
  providedIn: 'root'
})
export class FiscalService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/fiscal`;

  getMyReports(limit: number = 5): Observable<FiscalReportSummaryDto[]> {
    let params = new HttpParams();
    params = params.set('limit', limit.toString());
    
    return this.http.get<FiscalReportSummaryDto[]>(`${this.apiUrl}/my`, { params });
  }

  generateReport(year: number): Observable<FiscalReportSummaryDto> {
    const payload: GenerateFiscalReportDto = { year };
    return this.http.post<FiscalReportSummaryDto>(`${this.apiUrl}/generate`, payload);
  }
}

