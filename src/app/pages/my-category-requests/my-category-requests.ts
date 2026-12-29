import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { CategoryRequestModal } from '../../shared/category-request-modal/category-request-modal';

@Component({
  imports: [CategoryRequestModal],
  selector: 'app-my-category-requests',
  template: `
    <app-category-request-modal
      [initialView]="'mine'"
      [focusRequestId]="focusRequestId()"
      (closed)="close()"
    />
  `,
})
export class MyCategoryRequests {
  private readonly router = inject(Router);

  readonly requestId = input<string | undefined>(undefined);

  protected readonly focusRequestId = computed(() => {
    const value = Number(this.requestId());
    return Number.isInteger(value) && value > 0 ? value : null;
  });

  protected close(): void {
    void this.router.navigate(['/notifications']);
  }
}
