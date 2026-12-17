import { describe, expect, it } from 'vitest';
import en from '../static/_locales/en/messages.json';
import { documentLanguage, supportedLanguages, t } from '../src/shared/i18n';

type Catalog = Record<string, { message: string; placeholders?: Record<string, { content: string }> }>;

declare const process: {
  getBuiltinModule(id: 'node:fs'): {
    readFileSync(path: URL, encoding: 'utf8'): string;
    readdirSync(path: URL): string[];
  };
};

const fs = process.getBuiltinModule('node:fs');
const catalogDir = new URL('../static/_locales/', import.meta.url);
const languages = fs.readdirSync(catalogDir).sort();
const catalog = (language: string): Catalog => JSON.parse(fs.readFileSync(new URL(`${language}/messages.json`, catalogDir), 'utf8'));

const placeholders = (message: string) => [...message.matchAll(/\$(\w+)\$/g)].map((m) => m[1]).sort();

describe('extension translations', () => {
  it('ships a catalog for every language in supportedLanguages', () => {
    expect(languages).toEqual([...supportedLanguages].sort());
  });

  it.each(languages.filter((language) => language !== 'en'))('keeps every key and placeholder in the %s catalog', (language) => {
    const translated = catalog(language);
    expect(Object.keys(translated).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(translated[key]!.message.trim(), `${language}/${key}`).not.toBe('');
      expect(placeholders(translated[key]!.message), `${language}/${key}`).toEqual(placeholders(en[key].message));
    }
  });

  it('marks a page with the language the catalog was written for', () => {
    expect(documentLanguage('ru-RU')).toBe('ru');
    expect(documentLanguage('ru')).toBe('ru');
    expect(documentLanguage('ja')).toBe('ja');
    expect(documentLanguage('ja-JP')).toBe('ja');
    expect(documentLanguage('en-GB')).toBe('en');
    expect(documentLanguage('de-DE')).toBe('en');
    expect(documentLanguage('')).toBe('en');
  });

  it('substitutes values in the English fallback', () => {
    expect(t('sentMany', '3')).toBe('Sent 3 items to Crazy Diamond');
    expect(t('captureMimeTypesHint', ['/', '-', '*'])).toBe('One per line. Entries ending in /, - or * are prefixes.');
  });

  it('knows every key the options page names', () => {
    const html = fs.readFileSync(new URL('../src/options/options.html', import.meta.url), 'utf8');
    const keys = [...html.matchAll(/data-i18n="([^"]*)"/g)].map((m) => m[1]!);
    expect(keys.length).toBeGreaterThan(10);
    expect(keys.filter((k) => !(k in en))).toEqual([]);
  });
});
