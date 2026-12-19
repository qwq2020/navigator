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

import { describe, expect, it, vi } from 'vitest';
import {
    createDailyNoteDatePathParser,
    parseDailyNoteDateFromPath,
    type DailyNoteSettings
} from '../../src/utils/dailyNotes';
import type { MomentApi, MomentInstance } from '../../src/utils/moment';

const moment = (await vi.importActual<{ default: unknown }>('moment')).default as (input: string) => MomentInstance;

describe('parseDailyNoteDateFromPath', () => {
    const momentApi = moment as unknown as MomentApi;
    const settings: DailyNoteSettings = { folder: 'Journal', format: 'YYYY/MM/YYYY-MM-DD', template: '' };

    it('returns the date of a daily note in a nested format', () => {
        const date = parseDailyNoteDateFromPath('Journal/2026/10/2026-10-05.md', settings, momentApi, 'en');
        expect(date?.format('YYYY-MM-DD')).toBe('2026-10-05');
    });

    it('returns null for paths outside the daily notes folder or with another extension', () => {
        expect(parseDailyNoteDateFromPath('Archive/2026/10/2026-10-05.md', settings, momentApi, 'en')).toBeNull();
        expect(parseDailyNoteDateFromPath('Journal/2026/10/2026-10-05.canvas', settings, momentApi, 'en')).toBeNull();
    });

    it('parses only paths inside the daily notes folder with a prepared parser', () => {
        const countingMomentApi = vi.fn(momentApi);
        const parseDate = createDailyNoteDatePathParser(settings, countingMomentApi as unknown as MomentApi, 'en');
        countingMomentApi.mockClear();

        expect(parseDate('Archive/2026/10/2026-10-05.md')).toBeNull();
        expect(countingMomentApi).not.toHaveBeenCalled();
        expect(parseDate('Journal/2026/10/2026-10-05.md')?.format('YYYY-MM-DD')).toBe('2026-10-05');
    });

    it('returns null when the path does not match the configured format', () => {
        const paddedSettings: DailyNoteSettings = { folder: 'Journal', format: 'YYYY-MM-DD', template: '' };
        expect(parseDailyNoteDateFromPath('Journal/2026/1-5.md', paddedSettings, momentApi, 'en')).toBeNull();
        expect(parseDailyNoteDateFromPath('Journal/2026-01-05.md', paddedSettings, momentApi, 'en')?.format('YYYY-MM-DD')).toBe(
            '2026-01-05'
        );
    });

    it.each(['YYYY/MM/YYYY-MM-DD[.md]', 'YYYY/MM/YYYY-MM-DD.[md]', 'YYYY/MM/YYYY-MM-DD[.MD]'])(
        'returns the date of a daily note whose format %s ends in a literal extension',
        format => {
            const extensionSettings: DailyNoteSettings = { folder: 'Journal', format, template: '' };
            const date = parseDailyNoteDateFromPath('Journal/2026/10/2026-10-05.md', extensionSettings, momentApi, 'en');
            expect(date?.format('YYYY-MM-DD')).toBe('2026-10-05');
        }
    );

    it('returns the date of a daily note whose format renders slashes inside a token', () => {
        const localizedSettings: DailyNoteSettings = { folder: 'Journal', format: 'L', template: '' };
        const date = parseDailyNoteDateFromPath('Journal/10/05/2026.md', localizedSettings, momentApi, 'en');
        expect(date?.format('YYYY-MM-DD')).toBe('2026-10-05');
    });
});
