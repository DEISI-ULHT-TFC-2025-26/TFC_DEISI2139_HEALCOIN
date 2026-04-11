import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface AdminCampaignDto {
  id: string;
  institutionId: string;
  title: string;
  status: 'PENDING_VALIDATION' | 'ACTIVE' | 'FUNDED' | 'PROCESSING_RELEASE' | 'COMPLETED' | 'CANCELLED';
  targetAmount: number | null;
  raisedAmount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReviewCampaignDto {
  decision: 'APPROVED' | 'REJECTED';
  reason?: string;
  decisionHash?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdminCampaignsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/v1/campaigns`;

  /**
   * Obtém a lista de campanhas para revisão (paginada).
   * Nós reutilizamos o endpoint normal mas filtramos / ordenamos.
   */
  getCampaignsForReview(page = 1, limit = 5): Observable<{ data: AdminCampaignDto[], meta: any }> {
    // Usar o endpoint público paginado pois ele suporta filtros e sorts default,
    // embora para backoffice o ideal será no futuro ter um /paginated focado no admin.
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('sort', 'desc');

    return this.http.get<{ data: AdminCampaignDto[], meta: any }>(`${this.apiUrl}/paginated`, { params });
  }

  /**
   * O Admin aprova ou rejeita (validando documentos de AML/KYC off-chain) uma campanha.
   */
  reviewCampaign(id: string, reviewDto: ReviewCampaignDto): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/review`, reviewDto);
  }

  /**
   * O Admin envia o dinheiro para o smart contract destino apos campanha findada com sucesso e verificacao concluida.
   */
  releaseCampaign(id: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/release`, {});
  }
}
