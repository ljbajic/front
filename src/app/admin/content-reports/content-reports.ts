import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  AdminContentReportDetails,
  ContentReport,
  ReportStatus,
} from '../../services/content-report.service';
import { API_URL } from '../../services/api';
import { AdminContentReportService } from '../admin-content-report.service';
import { ActivatedRoute } from '@angular/router';

interface StatusTab {
  value: ReportStatus | null;
  label: string;
}

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-admin-content-reports',
  templateUrl: './content-reports.html',
  styleUrl: './content-reports.scss',
})
export class ContentReports {
  private readonly reportService = inject(AdminContentReportService);
  private readonly route = inject(ActivatedRoute);

  protected readonly tabs: StatusTab[] = [
    { value: 'NEW', label: 'New' },
    { value: 'ACCEPTED', label: 'Accepted' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'WITHDRAWN', label: 'Withdrawn' },
    { value: null, label: 'All' },
  ];

  protected readonly reports = signal<ContentReport[]>([]);
  protected readonly filter = signal<ReportStatus | null>('NEW');
  protected readonly page = signal(0);
  protected readonly pageSize = signal(10);
  protected readonly totalPages = signal(0);
  protected readonly totalElements = signal(0);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  protected readonly actionError = signal('');
  protected readonly notice = signal('');

  protected readonly selectedReport = signal<AdminContentReportDetails | null>(null);
  protected readonly detailLoading = signal(false);
  protected readonly decisionReason = signal('');
  protected readonly saving = signal(false);

  protected readonly min = Math.min;

  constructor() {
    this.load();
    const reportId = Number(this.route.snapshot.queryParamMap.get('reportId'));
    if (Number.isSafeInteger(reportId) && reportId > 0) {
      this.openReportById(reportId);
    }
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set('');

    this.reportService.list(this.filter(), this.page(), this.pageSize()).subscribe({
      next: response => {
        this.reports.set(response.content);
        this.page.set(response.page);
        this.totalPages.set(response.totalPages);
        this.totalElements.set(response.totalElements);
        this.loading.set(false);
      },
      error: error => {
        this.loadError.set(
          error?.status === 403
            ? 'You do not have permission to manage reports.'
            : 'Could not load reports. Please try again.',
        );
        this.loading.set(false);
      },
    });
  }

  protected setFilter(status: ReportStatus | null): void {
    if (this.filter() === status) {
      return;
    }
    this.filter.set(status);
    this.page.set(0);
    this.load();
  }

  protected openReport(report: ContentReport): void {
    this.openReportById(report.id);
  }

  private openReportById(reportId: number): void {
    this.selectedReport.set(null);
    this.decisionReason.set('');
    this.actionError.set('');
    this.detailLoading.set(true);

    this.reportService.getDetails(reportId).subscribe({
      next: details => {
        this.selectedReport.set(details);
        this.detailLoading.set(false);
      },
      error: () => {
        this.detailLoading.set(false);
        this.notice.set(`Could not open report #${reportId}. Please refresh and try again.`);
      },
    });
  }

  protected closeReport(): void {
    if (!this.saving()) {
      this.selectedReport.set(null);
      this.actionError.set('');
    }
  }

  protected onReasonInput(event: Event): void {
    this.decisionReason.set((event.target as HTMLTextAreaElement).value);
    this.actionError.set('');
  }

  protected decide(status: 'ACCEPTED' | 'REJECTED'): void {
    const report = this.selectedReport();
    if (!report || report.status !== 'NEW' || this.saving()) {
      return;
    }

    const reason = this.decisionReason().trim();
    if (status === 'REJECTED' && !reason) {
      this.actionError.set('Enter a reason before rejecting the report.');
      return;
    }

    this.actionError.set('');
    this.saving.set(true);

    this.reportService.decide(report.id, {
      status,
      decisionReason: status === 'REJECTED' ? reason : null,
    }).subscribe({
      next: updated => {
        this.saving.set(false);
        this.selectedReport.set(null);
        this.notice.set(
          status === 'ACCEPTED'
            ? `Report #${updated.id} was accepted and the content was removed.`
            : `Report #${updated.id} was rejected.`,
        );
        this.load();
      },
      error: error => {
        this.saving.set(false);
        this.actionError.set(
          error?.error?.message
            ?? 'Could not apply this decision. Refresh the report and try again.',
        );
      },
    });
  }

  protected statusLabel(status: ReportStatus): string {
    return status.charAt(0) + status.slice(1).toLowerCase();
  }

  protected photoUrl(username: string): string {
    return `${API_URL}/users/${encodeURIComponent(username)}/profilePicture`;
  }

  protected totalPageCount(): number {
    return Math.max(1, this.totalPages());
  }

  protected previousPage(): void {
    if (this.page() > 0) {
      this.page.set(this.page() - 1);
      this.load();
    }
  }

  protected nextPage(): void {
    if (this.page() + 1 < this.totalPages()) {
      this.page.set(this.page() + 1);
      this.load();
    }
  }

  protected targetLabel(report: ContentReport): string {
    return `${report.targetType} #${report.targetId}`;
  }
}