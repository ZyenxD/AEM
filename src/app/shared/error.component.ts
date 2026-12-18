import { Component, input } from '@angular/core';

import type { FriendlyError } from '../core/errors';
import { TranslatePipe } from '../core/i18n/i18n';

@Component({
  selector: 'app-error',
  imports: [TranslatePipe],
  template: `
    @if (error(); as e) {
      <div class="error-box">
        <strong>{{ e.message | t }}</strong>
        @if (e.suggestion; as hint) { <p>{{ hint | t }}</p> }
        <details>
          <summary>{{ 'common.technicalDetails' | t }}</summary>
          <pre>{{ e.technical }}</pre>
        </details>
      </div>
    }
  `,
})
export class ErrorComponent {
  readonly error = input<FriendlyError | null>(null);
}
