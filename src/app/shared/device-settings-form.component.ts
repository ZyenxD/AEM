import { Component, computed, input, output } from '@angular/core';

import type { DeviceSettings, SetupStatus } from '../core/models';

interface Choice {
  value: string;
  label: string;
}

const GPU_MODES: Choice[] = [
  { value: 'auto', label: 'Automatic' },
  { value: 'host', label: 'Hardware — your graphics card' },
  { value: 'swiftshader_indirect', label: 'Software — slower, more compatible' },
];

const NETWORK_SPEEDS: Choice[] = [
  { value: 'full', label: 'Full' },
  { value: 'lte', label: 'LTE' },
  { value: 'hsdpa', label: '3G (HSDPA)' },
  { value: 'edge', label: 'EDGE' },
  { value: 'gprs', label: 'GPRS' },
];

const NETWORK_LATENCIES: Choice[] = [
  { value: 'none', label: 'None' },
  { value: 'umts', label: '3G (UMTS)' },
  { value: 'edge', label: 'EDGE' },
  { value: 'gprs', label: 'GPRS' },
];

/**
 * The hardware fields shared by the create and edit screens.
 *
 * Plain property bindings rather than ngModel: this sits inside the parent's
 * <form>, and ngModel here would not register with it anyway.
 */
@Component({
  selector: 'app-device-settings-form',
  template: `
    <fieldset class="advanced">
      <label>
        Memory (MB)
        <input type="number" min="512" step="256" [value]="shown(value().ramMb)"
               (input)="setNumber('ramMb', $event)" />
        @if (ramWarning(); as w) { <span class="warn">{{ w }}</span> }
      </label>

      <label>
        Processor cores
        <input type="number" min="1" max="16" [value]="shown(value().cores)"
               (input)="setNumber('cores', $event)" />
        @if (coreWarning(); as w) { <span class="warn">{{ w }}</span> }
      </label>

      <label>
        Storage (MB)
        <input type="number" min="1024" step="1024" [value]="shown(value().storageMb)"
               (input)="setNumber('storageMb', $event)" />
      </label>

      <label>
        SD card (MB)
        <input type="number" min="128" step="256" [value]="shown(value().sdcardMb)"
               (input)="setNumber('sdcardMb', $event)" />
      </label>

      <label>
        Graphics
        <select (change)="setText('gpuMode', $event)">
          @for (c of gpuChoices(); track c.value) {
            <option [value]="c.value" [selected]="c.value === (value().gpuMode ?? 'auto')">{{ c.label }}</option>
          }
        </select>
      </label>

      <label>
        Network speed
        <select (change)="setText('networkSpeed', $event)">
          @for (c of speedChoices(); track c.value) {
            <option [value]="c.value" [selected]="c.value === (value().networkSpeed ?? 'full')">{{ c.label }}</option>
          }
        </select>
      </label>

      <label>
        Network delay
        <select (change)="setText('networkLatency', $event)">
          @for (c of latencyChoices(); track c.value) {
            <option [value]="c.value" [selected]="c.value === (value().networkLatency ?? 'none')">{{ c.label }}</option>
          }
        </select>
      </label>

      <label class="check">
        <input type="checkbox" [checked]="value().coldBoot ?? false"
               (change)="setCheck('coldBoot', $event)" />
        Always start from cold (slower, but never restores a saved state)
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
    if (ram > host / 2) return `Your computer has ${host} MB. Over half may make both slow.`;
    return null;
  });

  readonly coreWarning = computed(() => {
    const cores = this.value().cores;
    const host = this.host()?.cpuCores;
    if (!cores || !host) return null;
    if (cores > host) return `Your computer has ${host} cores. More will not run faster.`;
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
  return [...choices, { value: current, label: `${current} (current)` }];
}

/** True when every number the form holds is one the engine will accept. */
export function settingsValid(s: DeviceSettings): boolean {
  const ok = (v: number | undefined, min: number) => v === undefined || (Number.isInteger(v) && v >= min);
  return ok(s.ramMb, 512) && ok(s.cores, 1) && ok(s.storageMb, 1024) && ok(s.sdcardMb, 128);
}
