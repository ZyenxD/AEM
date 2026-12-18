// Mirrors src-tauri/src/dto.rs. camelCase because of #[serde(rename_all = "camelCase")];
// `| null` because Rust's Option<T> serialises to null. Keep the two files in sync.

export interface Device {
  name: string;
  displayName: string;
  apiLevel: number | null;
  androidName: string | null;
  abi: string | null;
  tag: string | null;
  ramMb: number | null;
  heapMb: number | null;
  storageMb: number | null;
  cores: number | null;
  sdcardMb: number | null;
  gpuMode: string | null;
  networkSpeed: string | null;
  networkLatency: string | null;
  coldBoot: boolean;
  density: number | null;
  width: number | null;
  height: number | null;
  playStore: boolean;
  running: boolean;
  booted: boolean;
  serial: string | null;
}

export interface SystemImage {
  packagePath: string;
  apiLevel: number | null;
  androidName: string;
  tagId: string | null;
  tagLabel: string | null;
  sizeMb: number;
  installed: boolean;
  recommended: boolean;
}

export interface DeviceProfile {
  id: string;
  label: string;
  width: number;
  height: number;
  ramMb: number;
  heapMb: number;
  storageMb: number;
  cores: number;
}

export interface License {
  id: string;
  text: string;
}

export interface SetupStatus {
  sdkRoot: string;
  managedByUs: boolean;
  hasEmulator: boolean;
  hasAdb: boolean;
  installedImageCount: number;
  abiLabel: string;
  osLabel: string;
  freeDiskGb: number | null;
  ready: boolean;
  /** A code, e.g. 'windowsArm'; the UI holds the sentence. */
  platformWarning: string | null;
  totalRamMb: number;
  cpuCores: number;
}

export type GpuMode = 'auto' | 'host' | 'swiftshader_indirect' | 'off';
export type NetworkSpeed = 'full' | 'lte' | 'hsdpa' | 'umts' | 'edge' | 'gprs' | 'gsm';
export type NetworkLatency = 'none' | 'umts' | 'edge' | 'gprs';

/**
 * Mirrors engine::avd::AvdPatch. An omitted key arrives as None, which the
 * engine reads as "leave this alone" — so send only what changed.
 */
export interface DeviceSettings {
  displayName?: string;
  ramMb?: number;
  heapMb?: number;
  storageMb?: number;
  cores?: number;
  sdcardMb?: number;
  gpuMode?: GpuMode;
  networkSpeed?: NetworkSpeed;
  networkLatency?: NetworkLatency;
  coldBoot?: boolean;
}

export type InstallStage = 'downloading' | 'verifying' | 'unpacking' | 'finished';

export interface InstallProgress {
  packagePath: string;
  label: string;
  index: number;
  total: number;
  stage: InstallStage;
  doneBytes: number;
  totalBytes: number;
  percent: number;
}

export interface InstallFinished {
  ok: boolean;
  cancelled: boolean;
  error: string | null;
}

export interface SpaceCheck {
  neededMb: number;
  availableMb: number | null;
  enough: boolean;
}

// Mirrors engine/src/accel.rs (serialised as camelCase there).
export type AccelStatus =
  | 'ready' | 'hypervisorDisabled' | 'virtualizationDisabled'
  | 'emulatorMissing' | 'unknown';

export interface FixStep {
  /** Translation code; `title` and `detail` are the English fallback. */
  id: string;
  title: string;
  detail: string;
  command: string | null;
  requiresAdmin: boolean;
}

export interface AccelReport {
  status: AccelStatus;
  /** Translation code for `summary`. */
  key: string;
  summary: string;
  rawMessage: string;
  fixSteps: FixStep[];
  requiresReboot: boolean;
}
