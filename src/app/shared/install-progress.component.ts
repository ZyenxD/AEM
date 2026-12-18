import { DecimalPipe } from '@angular/common';
import { Component, input, output, signal } from '@angular/core';

import { TranslatePipe } from '../core/i18n/i18n';
import type { InstallProgress } from '../core/models';

@Component({
  selector: 'app-install-progress',
  imports: [DecimalPipe, TranslatePipe],
  template: `
    @if (progress(); as p) {
      <p>{{ p.label }} <span class="muted">{{ 'install.position' | t: { index: p.index, total: p.total } }}</span></p>
      <progress [value]="p.percent" max="100"></progress>
      <p class="muted">
        @switch (p.stage) {
          @case ('downloading') { {{ 'install.downloaded' | t: { percent: p.percent, mb: (p.doneBytes / 1048576 | number: '1.0-0') } }} }
          @case ('verifying') { {{ 'install.verifying' | t }} }
          @case ('unpacking') { {{ 'install.unpacking' | t }} }
          @case ('finished') { {{ 'install.done' | t }} }
        }
      </p>
    } @else {
      <p class="muted">{{ 'install.starting' | t }}</p>
    }
    <div class="actions">
      <button type="button" (click)="onCancel()" [disabled]="cancelling()">
        {{ (cancelling() ? 'install.stopping' : 'common.cancel') | t }}
      </button>
    </div>
  `,
})
export class InstallProgressComponent {
  readonly progress = input<InstallProgress | null>(null);
  readonly cancel = output<void>();

  /** Set on click so the button cannot be pressed twice while the stage finishes. */
  readonly cancelling = signal(false);

  onCancel(): void {
    this.cancelling.set(true);
    this.cancel.emit();
  }
}
