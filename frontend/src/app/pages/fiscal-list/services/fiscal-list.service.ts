import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FiscalListDto } from '../dto/fiscal-list.dto';
import { FiscalReportDetailDto } from '../dto/fiscal-detail.dto';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FiscalListService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiBase}/fiscal`;

  getAllReports(): Observable<FiscalListDto[]> {
    return this.http.get<FiscalListDto[]>(`${this.apiUrl}/my`);
  }

  generateReport(year: number): Observable<FiscalListDto> {
    return this.http.post<FiscalListDto>(`${this.apiUrl}/generate`, { year });
  }

  getReportById(id: string): Observable<FiscalReportDetailDto> {
    return this.http.get<FiscalReportDetailDto>(`${this.apiUrl}/${id}`);
  }

  downloadReportPdf(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, { responseType: 'blob' });
  }
}
