import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';

import {
  ContentReport,
  ContentReportService,
  ReportStatus,
} from '../../services/content-report.service';

@Component({
  imports: [DatePipe],
  selector: 'app-my-reports',
  templateUrl: './my-reports.html',
  styleUrl: './my-reports.scss',
})
export class MyReports implements OnInit {
  private readonly reportService = inject(ContentReportService);

  protected readonly reports = signal<ContentReport[]>([]);
  protected readonly page = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly totalElements = signal(0);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  protected readonly actionError = signal('');
  protected readonly notice = signal('');
  protected readonly busyIds = signal<ReadonlySet<number>>(new Set());

  ngOnInit(): void {
    this.loadPage(0);
  }

  protected loadPage(page: number): void {
    this.loading.set(true);
    this.loadError.set('');
    this.actionError.set('');

    this.reportService.listMine(page).subscribe({
      next: response => {
        this.reports.set(response.content);
        this.page.set(response.page);
        this.totalPages.set(response.totalPages);
        this.totalElements.set(response.totalElements);
        this.loading.set(false);
      },
      error: error => {
        this.loadError.set(
          error?.status === 401
            ? 'Please log in to view your reports.'
            : 'Could not load your reports. Please try again.',
        );
        this.loading.set(false);
      },
    });
  }

  protected withdraw(report: ContentReport): void {
    if (report.status !== 'NEW' || this.busyIds().has(report.id)) {
      return;
    }

    this.actionError.set('');
    this.notice.set('');
    this.setBusy(report.id, true);

    this.reportService.withdraw(report.id).subscribe({
      next: updated => {
        this.reports.update(items =>
          items.map(item => item.id === updated.id ? updated : item),
        );
        this.notice.set(`Report #${report.id} was withdrawn.`);
        this.setBusy(report.id, false);
      },
      error: error => {
        this.actionError.set(
          error?.error?.message
            ?? 'Could not withdraw this report. Please refresh and try again.',
        );
        this.setBusy(report.id, false);
      },
    });
  }

  protected statusLabel(status: ReportStatus): string {
    return status.charAt(0) + status.slice(1).toLowerCase();
  }

  protected canWithdraw(status: ReportStatus): boolean {
    return status === 'NEW';
  }

  protected previousPage(): void {
    if (this.page() > 0) {
      this.loadPage(this.page() - 1);
    }
  }

  protected nextPage(): void {
    if (this.page() + 1 < this.totalPages()) {
      this.loadPage(this.page() + 1);
    }
  }

  protected rangeStart(): number {
    return this.totalElements() === 0 ? 0 : this.page() * 10 + 1;
  }

  protected rangeEnd(): number {
    return Math.min((this.page() + 1) * 10, this.totalElements());
  }

  protected isBusy(reportId: number): boolean {
    return this.busyIds().has(reportId);
  }

  private setBusy(reportId: number, busy: boolean): void {
    this.busyIds.update(current => {
      const next = new Set(current);
      if (busy) {
        next.add(reportId);
      } else {
        next.delete(reportId);
      }
      return next;
    });
  }
}