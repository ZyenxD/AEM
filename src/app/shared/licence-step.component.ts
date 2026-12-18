import { Component, input, output } from '@angular/core';

import { TranslatePipe } from '../core/i18n/i18n';
import type { License } from '../core/models';

/**
 * Shows the full licence text with Accept / Back buttons. Pressing Accept is
 * the only path to `acceptLicense`, which is the rule the engine documents.
 */
@Component({
  selector: 'app-licence-step',
  imports: [TranslatePipe],
  template: `
    <section class="licence">
      <h2>{{ 'licence.title' | t }}</h2>
      <p class="muted">{{ 'licence.intro' | t }}</p>
      @for (licence of licences(); track licence.id) {
        <article>
          <h3>{{ licence.id }}</h3>
          <pre class="licence-text">{{ licence.text }}</pre>
        </article>
      }
      <div class="actions">
        <button type="button" (click)="back.emit()">{{ 'common.back' | t }}</button>
        <button type="button" class="primary" (click)="accept.emit()">{{ 'licence.accept' | t }}</button>
      </div>
    </section>
  `,
})
export class LicenceStepComponent {
  readonly licences = input.required<License[]>();
  readonly accept = output<void>();
  readonly back = output<void>();
}
