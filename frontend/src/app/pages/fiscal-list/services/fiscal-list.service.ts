import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { FiscalListDto } from '../dto/fiscal-list.dto';
import { FiscalReportDetailDto } from '../dto/fiscal-detail.dto';

@Injectable({
  providedIn: 'root'
})
export class FiscalListService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/fiscal`;

  getAllReports(): Observable<FiscalListDto[]> {
    return this.http.get<FiscalListDto[]>(`${this.apiUrl}/my`);
  }

  generateReport(year: number): Observable<FiscalListDto> {
    return this.http.post<FiscalListDto>(`${this.apiUrl}/generate`, { year });
  }

  getReportById(id: string): Observable<FiscalReportDetailDto> {
    return this.http.get<FiscalReportDetailDto>(`${this.apiUrl}/${id}`);
  }
}
