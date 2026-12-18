import type { MessageKey } from './i18n/i18n';

/**
 * A human sentence for a raw engine error. The original is kept for "Technical details".
 *
 * `message` and `suggestion` are translation keys, turned into text where they are
 * shown, so an error on screen follows a language change. Rules match the engine's
 * English text, which never changes with the UI language.
 */
export interface FriendlyError {
  message: MessageKey;
  suggestion: MessageKey | null;
  technical: string;
}

// Add rules only for failures actually seen; a hypothetical rule tends to match the wrong thing.
const RULES: Array<{ match: RegExp; message: MessageKey; suggestion: MessageKey | null }> = [
  {
    match: /no space left|not enough space|os error 28|os error 112/i,
    message: 'errors.diskFull',
    suggestion: 'errors.diskFullHint',
  },
  {
    match: /permission denied|access is denied|os error 13|os error 5\b/i,
    message: 'errors.permission',
    suggestion: 'errors.permissionHint',
  },
  {
    match: /network problem|dns|timed out|connection refused/i,
    message: 'errors.network',
    suggestion: 'errors.networkHint',
  },
  {
    match: /corrupted|checksum/i,
    message: 'errors.corrupted',
    suggestion: 'errors.corruptedHint',
  },
  {
    match: /licence must be accepted|license must be accepted/i,
    message: 'errors.licence',
    suggestion: null,
  },
  {
    match: /already exists/i,
    message: 'errors.exists',
    suggestion: 'errors.existsHint',
  },
  {
    match: /android version .* is not installed yet/i,
    message: 'errors.imageMissing',
    suggestion: 'errors.imageMissingHint',
  },
  {
    match: /closed right after starting/i,
    message: 'errors.closedAtStart',
    suggestion: 'errors.closedAtStartHint',
  },
  {
    match: /not installed yet|emulator package/i,
    message: 'errors.emulatorMissing',
    suggestion: 'errors.emulatorMissingHint',
  },
  {
    match: /stop the device before changing/i,
    message: 'errors.stopFirst',
    suggestion: 'errors.stopFirstHint',
  },
  {
    match: /storage can only be increased/i,
    message: 'errors.storageShrink',
    suggestion: 'errors.storageShrinkHint',
  },
  {
    match: /must be at least|needs at least one|unknown (graphics mode|network)/i,
    message: 'errors.badSetting',
    suggestion: 'errors.badSettingHint',
  },
  {
    match: /is not running/i,
    message: 'errors.notRunning',
    suggestion: null,
  },
  {
    match: /you need about .* mb free/i,
    message: 'errors.noSpace',
    suggestion: 'errors.noSpaceHint',
  },
];

export function friendly(error: unknown): FriendlyError {
  const technical = String(error);
  const rule = RULES.find((r) => r.match.test(technical));
  return {
    message: rule?.message ?? 'errors.generic',
    suggestion: rule?.suggestion ?? null,
    technical,
  };
}
