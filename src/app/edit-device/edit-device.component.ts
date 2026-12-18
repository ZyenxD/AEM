import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { DevicesStore } from '../core/devices.store';
import { friendly, type FriendlyError } from '../core/errors';
import { TranslatePipe } from '../core/i18n/i18n';
import type { Device, DeviceSettings, SetupStatus } from '../core/models';
import { TauriService } from '../core/tauri.service';
import {
  DeviceSettingsFormComponent, settingsValid,
} from '../shared/device-settings-form.component';
import { ErrorComponent } from '../shared/error.component';

/** The form's starting values, read from what is on disk. */
function settingsOf(d: Device): DeviceSettings {
  return {
    displayName: d.displayName,
    ramMb: d.ramMb ?? undefined,
    cores: d.cores ?? undefined,
    storageMb: d.storageMb ?? undefined,
    sdcardMb: d.sdcardMb ?? undefined,
    gpuMode: (d.gpuMode ?? 'auto') as DeviceSettings['gpuMode'],
    networkSpeed: (d.networkSpeed ?? 'full') as DeviceSettings['networkSpeed'],
    networkLatency: (d.networkLatency ?? 'none') as DeviceSettings['networkLatency'],
    coldBoot: d.coldBoot,
  };
}

@Component({
  selector: 'app-edit-device',
  imports: [DeviceSettingsFormComponent, ErrorComponent, TranslatePipe],
  templateUrl: './edit-device.component.html',
  styleUrl: './edit-device.component.css',
})
export class EditDeviceComponent implements OnInit {
  private readonly tauri = inject(TauriService);
  private readonly store = inject(DevicesStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly device = signal<Device | null>(null);
  private readonly initial = signal<DeviceSettings>({});
  readonly draft = signal<DeviceSettings>({});
  readonly host = signal<SetupStatus | null>(null);
  readonly saving = signal(false);
  readonly error = signal<FriendlyError | null>(null);

  /**
   * Only the fields the user actually changed. Sending everything would rewrite
   * keys a device made elsewhere never had, and re-sending RAM would cost a cold boot.
   */
  readonly changes = computed<DeviceSettings>(() => {
    const before = this.initial() as Record<string, unknown>;
    const after = this.draft() as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(after)) {
      if (after[key] !== before[key]) out[key] = after[key];
    }
    if (typeof out['displayName'] === 'string') out['displayName'] = out['displayName'].trim();
    return out as DeviceSettings;
  });

  readonly dirty = computed(() => Object.keys(this.changes()).length > 0);

  /** True when RAM, cores or storage changed: the saved snapshot will be dropped. */
  readonly willColdBoot = computed(() => {
    const c = this.changes();
    return c.ramMb !== undefined || c.cores !== undefined || c.storageMb !== undefined;
  });

  readonly canSave = computed(() => {
    const d = this.device();
    return (
      !!d &&
      !d.running &&
      !this.saving() &&
      this.dirty() &&
      (this.draft().displayName ?? '').trim().length > 0 &&
      settingsValid(this.draft())
    );
  });

  async ngOnInit(): Promise<void> {
    const name = this.route.snapshot.paramMap.get('name');
    this.tauri.getSetupStatus().then((s) => this.host.set(s), () => {});

    let found: Device | undefined;
    try {
      // Always re-read from disk: the store's copy may predate the last edit.
      found = (await this.tauri.listDevices()).find((d) => d.name === name);
    } catch {
      found = this.store.devices().find((d) => d.name === name);
    }
    if (!found) {
      void this.router.navigate(['/devices']);
      return;
    }

    this.device.set(found);
    this.initial.set(settingsOf(found));
    this.draft.set(settingsOf(found));
  }

  setName(value: string): void {
    this.draft.update((d) => ({ ...d, displayName: value }));
  }

  patch(change: Partial<DeviceSettings>): void {
    this.draft.update((d) => ({ ...d, ...change }));
  }

  async save(): Promise<void> {
    const d = this.device();
    if (!d || !this.canSave()) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.tauri.updateDevice(d.name, this.changes());
      await this.store.refresh();
      void this.router.navigate(['/devices']);
    } catch (e) {
      this.error.set(friendly(e));
    } finally {
      this.saving.set(false);
    }
  }

  cancel(): void {
    void this.router.navigate(['/devices']);
  }
}
