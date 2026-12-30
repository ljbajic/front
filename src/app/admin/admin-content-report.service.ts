import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../services/api';
import {
  AdminContentReportDetails,
  ContentReport,
  ContentReportPage,
  ReportDecisionRequest,
  ReportStatus,
} from '../services/content-report.service';

@Service()
export class AdminContentReportService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/admin/content-reports`;

  list(
    status: ReportStatus | null,
    page: number,
    size: number,
  ): Observable<ContentReportPage> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<ContentReportPage>(this.apiUrl, { params });
  }

  getDetails(reportId: number): Observable<AdminContentReportDetails> {
    return this.http.get<AdminContentReportDetails>(
      `${this.apiUrl}/${reportId}`,
    );
  }

  decide(
    reportId: number,
    request: ReportDecisionRequest,
  ): Observable<ContentReport> {
    return this.http.patch<ContentReport>(
      `${this.apiUrl}/${reportId}/decision`,
      request,
    );
  }
}