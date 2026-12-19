/*
 * Notebook Navigator - Plugin for Obsidian
 * Copyright (c) 2025-2026 Johan Sanneblad
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { transformSync } from 'esbuild';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { extractLanguage } from '../../scripts/build-languages.mjs';
import {
    applyBundledLanguage,
    applyEnglish,
    getDefaultDateFormat,
    getDefaultTimeFormat,
    getLanguageCode,
    isLanguageData,
    strings
} from '../../src/i18n';
import { BUNDLED_LOCALES } from '../../src/i18n/bundledLocales';
import { LANGUAGE_DATA_ID, LANGUAGE_METADATA } from '../../src/i18n/localeMetadata';
import { LanguageService } from '../../src/i18n/LanguageService';
import { DEFAULT_SETTINGS } from '../../src/settings/defaultSettings';
import { ensureVaultProfiles, getLocalizedDefaultVaultProfileName } from '../../src/utils/vaultProfiles';

const mocks = vi.hoisted(() => ({ locale: 'en', request: vi.fn() }));
vi.mock('obsidian', async importOriginal => ({
    ...(await importOriginal<Record<string, unknown>>()),
    getLanguage: () => mocks.locale,
    requestUrl: mocks.request
}));

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const sourceLocales = Object.fromEntries(
    Object.keys(LANGUAGE_METADATA).map(locale => {
        const source = readFileSync(new URL(`../../src/i18n/locales/${locale}.ts`, import.meta.url), 'utf8');
        const module = { exports: undefined as unknown };
        runInNewContext(transformSync(source, { loader: 'ts', format: 'cjs' }).code, { module });
        if (!isRecord(module.exports)) throw new Error('Invalid locale module');
        return [locale, { original: Object.values(module.exports)[0], data: extractLanguage(source, locale).data }];
    })
);
const localeData = Object.fromEntries(Object.entries(sourceLocales).map(([locale, value]) => [locale, value.data]));

function compareLocale(actual: unknown, expected: unknown): void {
    expect(typeof actual).toBe(typeof expected);
    if (typeof expected === 'function') {
        if (typeof actual !== 'function') throw new Error('Missing formatter');
        for (const args of [
            [0, 0],
            [1, 1],
            [2, 1],
            [5, 3],
            [11, 2],
            [21, 5],
            [22, 1],
            [101, 0],
            ['目录 {name} <test>', 3]
        ]) {
            expect(Reflect.apply(actual, undefined, args)).toBe(Reflect.apply(expected, undefined, args));
        }
    } else if (Array.isArray(expected)) {
        expect(Array.isArray(actual)).toBe(true);
        if (!Array.isArray(actual)) throw new Error('Missing array');
        expect(actual).toHaveLength(expected.length);
        expected.forEach((value, index) => compareLocale(actual[index], value));
    } else if (isRecord(expected)) {
        if (!isRecord(actual)) throw new Error('Missing object');
        expect(Object.keys(actual).sort()).toEqual(Object.keys(expected).sort());
        Object.entries(expected).forEach(([key, value]) => compareLocale(actual[key], value));
    } else {
        expect(actual).toBe(expected);
    }
}

const services: LanguageService[] = [];
function createService(): LanguageService {
    const service = new LanguageService();
    services.push(service);
    return service;
}

beforeEach(() => {
    mocks.locale = 'en';
    mocks.request.mockReset();
    applyEnglish();
});
afterEach(() => {
    services.splice(0).forEach(service => service.dispose());
    applyEnglish();
});

describe('bundled languages', () => {
    it('ships exactly English and Simplified Chinese', () => {
        expect(Object.keys(LANGUAGE_METADATA)).toEqual(['en', 'zh_cn']);
        expect(Object.keys(BUNDLED_LOCALES).sort()).toEqual(['en', 'zh_cn']);
    });

    it('keeps the generated data ID synchronized with source locales', () => {
        expect(createHash('sha256').update(JSON.stringify(localeData)).digest('hex')).toBe(LANGUAGE_DATA_ID);
    });

    it.each(['en', 'zh_cn'])('preserves every string, array and formatter in %s', locale => {
        mocks.locale = locale;
        applyBundledLanguage(BUNDLED_LOCALES[locale]!);
        compareLocale(strings, sourceLocales[locale].original);
        expect(getDefaultDateFormat()).toBe(strings.settings.items.dateFormat.placeholder);
        expect(getDefaultTimeFormat()).toBe(strings.settings.items.timeFormat.placeholder);
        expect(getLocalizedDefaultVaultProfileName()).toBe(strings.settings.items.vaultProfiles.defaultName);
    });

    it.each([
        ['zh', 'zh_cn'],
        ['zh-CN', 'zh_cn'],
        ['zh_cn', 'zh_cn'],
        ['zh-TW', 'en'],
        ['de', 'en'],
        ['unknown', 'en']
    ])('resolves %s as %s', (input, expected) => {
        mocks.locale = input;
        expect(getLanguageCode()).toBe(expected);
    });

    it('rejects malformed translation data', () => {
        const broken = { ...(isRecord(localeData.en) ? localeData.en : {}), language: {} };
        expect(isLanguageData(broken)).toBe(false);
        expect(isLanguageData(['one'], ['one', 'two'])).toBe(false);
        expect(isLanguageData('() => "remote"', () => 'local')).toBe(false);
    });

    it('uses the bundled Chinese locale without any network request', async () => {
        mocks.locale = 'zh-CN';
        const service = createService();
        await service.initialize();
        await service.ready;
        expect(mocks.request).not.toHaveBeenCalled();
        expect(service.getSnapshot()).toEqual({ ready: true });
        expect(strings.common.cancel).toBe('取消');

        const settings = structuredClone(DEFAULT_SETTINGS);
        ensureVaultProfiles(settings);
        expect(settings.vaultProfiles[0].name).toBe('默认');

        const stored = structuredClone(settings);
        stored.vaultProfiles[0].name = 'Default';
        stored.vaultProfiles.push({ ...structuredClone(stored.vaultProfiles[0]), id: 'work', name: 'Work' });
        ensureVaultProfiles(stored);
        expect(stored.vaultProfiles.map(profile => profile.name)).toEqual(['Default', 'Work']);
    });

    it('falls back to bundled English for unsupported UI languages', () => {
        mocks.locale = 'de';
        const service = createService();
        expect(service.locale).toBe('en');
        expect(mocks.request).not.toHaveBeenCalled();
        expect(strings.common.cancel).toBe('Cancel');
    });
});
