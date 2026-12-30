import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from './api';

export type ReportTargetType = 'PHOTO' | 'RECIPE';
export type ReportStatus = 'NEW' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';

export interface ContentReportRequest {
  targetType: ReportTargetType;
  targetId: number;
  reason: string;
}

export interface ContentReport {
  id: number;
  targetType: ReportTargetType;
  targetId: number;
  reason: string;
  reporterUsername: string;
  createdAt: string;
  status: ReportStatus;
  decisionReason: string | null;
  resolvedAt: string | null;
  resolvedByUsername: string | null;
}

export interface AdminContentReportDetails extends ContentReport {
  targetUsername: string | null;
  targetTitle: string | null;
}

export interface ContentReportPage {
  content: ContentReport[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ReportDecisionRequest {
  status: 'ACCEPTED' | 'REJECTED';
  decisionReason?: string | null;
}

@Service()
export class ContentReportService {
  private readonly http = inject(HttpClient);
  private readonly reportsUrl = `${API_URL}/content-reports`;
  private readonly adminReportsUrl = `${API_URL}/admin/content-reports`;

  createReport(request: ContentReportRequest): Observable<ContentReport> {
    return this.http.post<ContentReport>(this.reportsUrl, request);
  }

  listMine(page = 0, size = 10): Observable<ContentReportPage> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<ContentReportPage>(this.reportsUrl, { params });
  }

  withdraw(reportId: number): Observable<ContentReport> {
    return this.http.post<ContentReport>(
      `${this.reportsUrl}/${reportId}/withdraw`,
      {},
    );
  }

  listAdmin(
    status: ReportStatus | null,
    page = 0,
    size = 10,
  ): Observable<ContentReportPage> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<ContentReportPage>(this.adminReportsUrl, { params });
  }

  getAdminDetails(reportId: number): Observable<AdminContentReportDetails> {
    return this.http.get<AdminContentReportDetails>(
      `${this.adminReportsUrl}/${reportId}`,
    );
  }

  decide(
    reportId: number,
    request: ReportDecisionRequest,
  ): Observable<ContentReport> {
    return this.http.patch<ContentReport>(
      `${this.adminReportsUrl}/${reportId}/decision`,
      request,
    );
  }
}