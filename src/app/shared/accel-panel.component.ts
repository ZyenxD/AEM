import { Component, inject, input, output, signal } from '@angular/core';

import { TranslatePipe, translateOr } from '../core/i18n/i18n';
import type { AccelReport, FixStep } from '../core/models';
import { TauriService } from '../core/tauri.service';

/** Explains why emulators would be slow and how to fix it. Never blocks: "Start anyway" exists. */
@Component({
  selector: 'app-accel-panel',
  imports: [TranslatePipe],
  template: `
    <section class="accel-panel">
      <h2>{{ summary() }}</h2>

      @if (openedFeatures() && report().status === 'hypervisorDisabled') {
        <p class="note">{{ 'accel.justEnabled' | t }}</p>
      }

      <ol class="steps">
        @for (step of report().fixSteps; track step.id) {
          <li>
            <strong>{{ stepText(step, 'title') }}</strong>
            @if (step.requiresAdmin) { <span class="badge">{{ 'accel.needsAdmin' | t }}</span> }
            <p>{{ stepText(step, 'detail') }}</p>
            @if (step.command; as command) {
              <div class="command">
                <code>{{ command }}</code>
                <button type="button" (click)="copy(command)">{{ (copied() === command ? 'common.copied' : 'common.copy') | t }}</button>
              </div>
            }
          </li>
        }
      </ol>

      @if (report().requiresReboot) {
        <p class="note">{{ 'accel.rebootNeeded' | t }}</p>
      }

      <div class="actions">
        @if (report().status === 'hypervisorDisabled') {
          <button type="button" (click)="openFeatures()">{{ 'accel.openFeatures' | t }}</button>
        }
        <button type="button" class="primary" (click)="recheck.emit()">{{ 'accel.checkAgain' | t }}</button>
        @if (allowStartAnyway()) {
          <button type="button" (click)="startAnyway.emit()">{{ 'accel.startAnyway' | t }}</button>
        } @else {
          <button type="button" (click)="dismiss.emit()">{{ 'common.dismiss' | t }}</button>
        }
      </div>

      @if (launchError(); as e) {
        <p class="error small">
          {{ 'accel.launchFailed' | t }}
          <span class="muted">({{ e }})</span>
        </p>
      }

      @if (report().rawMessage) {
        <details>
          <summary>{{ 'common.technicalDetails' | t }}</summary>
          <pre>{{ report().rawMessage }}</pre>
        </details>
      }
    </section>
  `,
})
export class AccelPanelComponent {
  private readonly tauri = inject(TauriService);

  readonly report = input.required<AccelReport>();
  readonly allowStartAnyway = input(true);
  readonly recheck = output<void>();
  readonly startAnyway = output<void>();
  readonly dismiss = output<void>();

  readonly copied = signal<string | null>(null);

  /** Translated from the engine's code; its English sentence if the code is new to us. */
  summary(): string {
    const r = this.report();
    return translateOr(`accel.summary.${r.key}`, r.summary);
  }

  stepText(step: FixStep, field: 'title' | 'detail'): string {
    return translateOr(`accel.steps.${step.id}.${field}`, step[field]);
  }

  async copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(text);
    } catch {
      /* clipboard blocked: the command is still visible to select by hand */
    }
  }

  readonly launchError = signal<string | null>(null);
  /** UI state, not system state: reading the real feature state needs elevation. */
  readonly openedFeatures = signal(false);

  async openFeatures(): Promise<void> {
    this.launchError.set(null);
    try {
      await this.tauri.openWindowsFeatures();
      this.openedFeatures.set(true);
    } catch (e) {
      this.launchError.set(String(e));
    }
  }
}
