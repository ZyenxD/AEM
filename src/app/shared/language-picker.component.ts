import { Component } from '@angular/core';

import {
  LANGUAGES, TranslatePipe, language, setLanguage, type Language,
} from '../core/i18n/i18n';

@Component({
  selector: 'app-language-picker',
  imports: [TranslatePipe],
  template: `
    <label class="language">
      <span class="muted small">{{ 'language.label' | t }}</span>
      <select (change)="choose($event)">
        @for (l of languages; track l.code) {
          <option [value]="l.code" [selected]="l.code === language()">{{ l.label }}</option>
        }
      </select>
    </label>
  `,
  styles: `
    .language { display: inline-flex; align-items: center; gap: 8px; }
    select { padding: 2px 6px; }
  `,
})
export class LanguagePickerComponent {
  readonly languages = LANGUAGES;
  readonly language = language;

  choose(event: Event): void {
    setLanguage((event.target as HTMLSelectElement).value as Language);
  }
}
