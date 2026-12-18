import { Pipe, type PipeTransform, signal } from '@angular/core';

import { en } from './en';
import { es } from './es';

/** The shape every language must match: English's keys, any string values. */
type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };
export type Messages = Shape<typeof en>;

/** Every dotted path to a string, e.g. 'devices.title'. Checked in templates too. */
type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>;
}[keyof T & string];
export type MessageKey = Leaves<Messages>;

export type Params = Record<string, string | number | null | undefined>;

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
] as const;
export type Language = (typeof LANGUAGES)[number]['code'];

const DICTIONARIES: Record<Language, Messages> = { en, es };
const STORAGE_KEY = 'aem.language';

/** The saved choice, else the system language, else English. */
function initialLanguage(): Language {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'en' || saved === 'es') return saved;
  const system = navigator.languages?.length ? navigator.languages : [navigator.language];
  return system.some((l) => l?.toLowerCase().startsWith('es')) ? 'es' : 'en';
}

/**
 * The current language. A signal, so computed() values and templates that
 * translate re-run when it changes; module-level so plain functions such as
 * friendly() can translate without injection.
 */
export const language = signal<Language>(initialLanguage());
document.documentElement.lang = language();

export function setLanguage(lang: Language): void {
  language.set(lang);
  localStorage.setItem(STORAGE_KEY, lang);
  document.documentElement.lang = lang;
}

function lookup(dict: Messages, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

function fill(text: string, params?: Params): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    params[name] === undefined || params[name] === null ? match : String(params[name]),
  );
}

export function translate(key: MessageKey, params?: Params): string {
  return translateOr(key, key, params);
}

/**
 * For keys built at runtime (codes sent by the engine): the translation if one
 * exists, else `fallback`, so a new engine code still shows its English text.
 */
export function translateOr(key: string, fallback: string, params?: Params): string {
  const text = lookup(DICTIONARIES[language()], key) ?? lookup(en, key) ?? fallback;
  return fill(text, params);
}

/** `{{ 'devices.title' | t }}` or `{{ 'devices.confirmDelete' | t: { name } }}`. */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  transform(key: MessageKey, params?: Params): string {
    return translate(key, params);
  }
}
