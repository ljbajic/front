import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ContentReportRequest, ContentReportService } from '../../services/content-report.service';

@Component({
  imports: [FormsModule],
  selector: 'app-content-report-modal',
  templateUrl: './content-report-modal.html',
  styleUrl: './content-report-modal.scss',
})
export class ContentReportModal {
  private readonly contentReportService = inject(ContentReportService);

  readonly targetType = input.required<ContentReportRequest['targetType']>();
  readonly targetId = input.required<number>();
  readonly closed = output<void>();
  readonly submitted = output<void>();

  protected readonly title = computed(() =>
    this.targetType() === 'PHOTO' ? 'Report profile photo' : 'Report recipe',
  );
  protected reason = '';
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');

  protected close(): void {
    if (!this.submitting()) {
      this.closed.emit();
    }
  }

  protected submit(): void {
    const reason = this.reason.trim();
    const targetId = this.targetId();

    if (!Number.isInteger(targetId) || targetId <= 0 || !reason) {
      this.errorMessage.set('Please enter a reason for the report.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    this.contentReportService.createReport({
      targetType: this.targetType(),
      targetId,
      reason,
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.submitted.emit();
      },
      error: () => {
        this.submitting.set(false);
        this.errorMessage.set('Could not submit the report. Please try again.');
      },
    });
  }
}
