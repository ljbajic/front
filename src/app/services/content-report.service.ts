import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './api';

export interface ContentReportRequest {
  targetType: 'PHOTO' | 'RECIPE';
  targetId: number;
  reason: string;
}

export interface ContentReportResponse {
  id: number;
  targetType: 'PHOTO' | 'RECIPE';
  targetId: number;
  reason: string;
  status: 'NEW' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';
}

@Service()
export class ContentReportService {
  private readonly http = inject(HttpClient);

  createReport(request: ContentReportRequest): Observable<ContentReportResponse> {
    return this.http.post<ContentReportResponse>(
      `${API_URL}/content-reports`,
      request,
    );
  }
}