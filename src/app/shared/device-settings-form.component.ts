import { Component, computed, input, output } from '@angular/core';

import { type MessageKey, TranslatePipe, translate } from '../core/i18n/i18n';
import type { DeviceSettings, SetupStatus } from '../core/models';

interface Choice {
  value: string;
  label: MessageKey;
  /** Shown as-is, for a value we don't offer (a device made elsewhere). */
  raw?: string;
}

const GPU_MODES: Choice[] = [
  { value: 'auto', label: 'settings.gpuAuto' },
  { value: 'host', label: 'settings.gpuHost' },
  { value: 'swiftshader_indirect', label: 'settings.gpuSoftware' },
];

const NETWORK_SPEEDS: Choice[] = [
  { value: 'full', label: 'settings.speedFull' },
  { value: 'lte', label: 'settings.speedLte' },
  { value: 'hsdpa', label: 'settings.speedHsdpa' },
  { value: 'edge', label: 'settings.speedEdge' },
  { value: 'gprs', label: 'settings.speedGprs' },
];

const NETWORK_LATENCIES: Choice[] = [
  { value: 'none', label: 'settings.latencyNone' },
  { value: 'umts', label: 'settings.latencyUmts' },
  { value: 'edge', label: 'settings.latencyEdge' },
  { value: 'gprs', label: 'settings.latencyGprs' },
];

/**
 * The hardware fields shared by the create and edit screens.
 *
 * Plain property bindings rather than ngModel: this sits inside the parent's
 * <form>, and ngModel here would not register with it anyway.
 */
@Component({
  selector: 'app-device-settings-form',
  imports: [TranslatePipe],
  template: `
    <fieldset class="advanced">
      <label>
        {{ 'settings.memory' | t }}
        <input type="number" min="512" step="256" [value]="shown(value().ramMb)"
               (input)="setNumber('ramMb', $event)" />
        @if (ramWarning(); as w) { <span class="warn">{{ w }}</span> }
      </label>

      <label>
        {{ 'settings.cores' | t }}
        <input type="number" min="1" max="16" [value]="shown(value().cores)"
               (input)="setNumber('cores', $event)" />
        @if (coreWarning(); as w) { <span class="warn">{{ w }}</span> }
      </label>

      <label>
        {{ 'settings.storage' | t }}
        <input type="number" min="1024" step="1024" [value]="shown(value().storageMb)"
               (input)="setNumber('storageMb', $event)" />
      </label>

      <label>
        {{ 'settings.sdcard' | t }}
        <input type="number" min="128" step="256" [value]="shown(value().sdcardMb)"
               (input)="setNumber('sdcardMb', $event)" />
      </label>

      <label>
        {{ 'settings.graphics' | t }}
        <select (change)="setText('gpuMode', $event)">
          @for (c of gpuChoices(); track c.value) {
            <option [value]="c.value" [selected]="c.value === (value().gpuMode ?? 'auto')">{{ c.label | t: { value: c.raw } }}</option>
          }
        </select>
      </label>

      <label>
        {{ 'settings.networkSpeed' | t }}
        <select (change)="setText('networkSpeed', $event)">
          @for (c of speedChoices(); track c.value) {
            <option [value]="c.value" [selected]="c.value === (value().networkSpeed ?? 'full')">{{ c.label | t: { value: c.raw } }}</option>
          }
        </select>
      </label>

      <label>
        {{ 'settings.networkLatency' | t }}
        <select (change)="setText('networkLatency', $event)">
          @for (c of latencyChoices(); track c.value) {
            <option [value]="c.value" [selected]="c.value === (value().networkLatency ?? 'none')">{{ c.label | t: { value: c.raw } }}</option>
          }
        </select>
      </label>

      <label class="check">
        <input type="checkbox" [checked]="value().coldBoot ?? false"
               (change)="setCheck('coldBoot', $event)" />
        {{ 'settings.coldBoot' | t }}
      </label>
    </fieldset>
  `,
  styles: `
    .advanced { border: 1px solid var(--panel); border-radius: var(--radius); display: grid; gap: 12px; }
    label { display: grid; gap: 6px; }
    label.check { display: flex; align-items: center; gap: 8px; }
    .warn { color: var(--pending); font-size: 13px; }
  `,
})
export class DeviceSettingsFormComponent {
  readonly value = input.required<DeviceSettings>();
  /** Host limits for the over-allocation warnings; null hides them. */
  readonly host = input<SetupStatus | null>(null);
  readonly changed = output<Partial<DeviceSettings>>();

  readonly ramWarning = computed(() => {
    const ram = this.value().ramMb;
    const host = this.host()?.totalRamMb;
    if (!ram || !host) return null;
    if (ram > host / 2) return translate('settings.ramWarning', { total: host });
    return null;
  });

  readonly coreWarning = computed(() => {
    const cores = this.value().cores;
    const host = this.host()?.cpuCores;
    if (!cores || !host) return null;
    if (cores > host) return translate('settings.coreWarning', { total: host });
    return null;
  });

  // A device made elsewhere may hold a value we don't offer; show it rather than a blank select.
  readonly gpuChoices = computed(() => withCurrent(GPU_MODES, this.value().gpuMode));
  readonly speedChoices = computed(() => withCurrent(NETWORK_SPEEDS, this.value().networkSpeed));
  readonly latencyChoices = computed(() =>
    withCurrent(NETWORK_LATENCIES, this.value().networkLatency),
  );

  shown(n: number | undefined): number | string {
    return n === undefined || Number.isNaN(n) ? '' : n;
  }

  setNumber(key: 'ramMb' | 'cores' | 'storageMb' | 'sdcardMb', event: Event): void {
    // An emptied field stays NaN, which settingsValid() rejects, rather than
    // silently meaning "unchanged".
    this.changed.emit({ [key]: (event.target as HTMLInputElement).valueAsNumber });
  }

  setText(key: 'gpuMode' | 'networkSpeed' | 'networkLatency', event: Event): void {
    this.changed.emit({ [key]: (event.target as HTMLSelectElement).value } as Partial<DeviceSettings>);
  }

  setCheck(key: 'coldBoot', event: Event): void {
    this.changed.emit({ [key]: (event.target as HTMLInputElement).checked });
  }
}

function withCurrent(choices: Choice[], current: string | undefined): Choice[] {
  if (!current || choices.some((c) => c.value === current)) return choices;
  return [...choices, { value: current, label: 'settings.current', raw: current }];
}

/** True when every number the form holds is one the engine will accept. */
export function settingsValid(s: DeviceSettings): boolean {
  const ok = (v: number | undefined, min: number) => v === undefined || (Number.isInteger(v) && v >= min);
  return ok(s.ramMb, 512) && ok(s.cores, 1) && ok(s.storageMb, 1024) && ok(s.sdcardMb, 128);
}
