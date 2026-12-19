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

import { App, normalizePath } from 'obsidian';
import { getInternalPlugin } from './typeGuards';
import { isPlainObjectRecordValue, isStringRecordValue } from './recordUtils';
import type { MomentApi, MomentInstance } from './moment';

const DAILY_NOTES_PLUGIN_ID = 'daily-notes';
const DEFAULT_DAILY_NOTE_FORMAT = 'YYYY-MM-DD';

export interface DailyNoteSettings {
    folder: string;
    format: string;
    template: string;
}

interface DailyNotesInternalPlugin {
    enabled?: boolean;
    instance?: {
        options?: unknown;
    };
}

function sanitizeDailyNoteSettings(options: unknown): DailyNoteSettings {
    const record = isPlainObjectRecordValue(options) ? options : null;

    const folderRaw = record ? record['folder'] : undefined;
    const formatRaw = record ? record['format'] : undefined;
    const templateRaw = record ? record['template'] : undefined;

    const folder = isStringRecordValue(folderRaw) ? folderRaw.trim() : '';
    const template = isStringRecordValue(templateRaw) ? templateRaw.trim() : '';
    const format = isStringRecordValue(formatRaw) && formatRaw.trim() ? formatRaw.trim() : DEFAULT_DAILY_NOTE_FORMAT;

    return { folder, format, template };
}

export function getDailyNoteSettings(app: App): DailyNoteSettings | null {
    // The Daily Notes core plugin isn't part of the public plugin API; we read its internal options defensively.
    const plugin = getInternalPlugin<DailyNotesInternalPlugin>(app, DAILY_NOTES_PLUGIN_ID);
    if (!plugin || plugin.enabled !== true) {
        return null;
    }

    return sanitizeDailyNoteSettings(plugin.instance?.options);
}

export function getDailyNotePath(date: MomentInstance, settings: DailyNoteSettings): string {
    const formatted = date.format(settings.format);
    const combined = settings.folder ? `${settings.folder}/${formatted}` : formatted;
    const normalized = normalizePath(combined);
    return `${normalized.replace(/\.md$/i, '')}.md`;
}

export function getDailyNoteFilename(date: MomentInstance, settings: DailyNoteSettings): string {
    const path = getDailyNotePath(date, settings);
    return path.slice(path.lastIndexOf('/') + 1);
}

/** Escapes a normalized vault path so Moment treats every segment as a literal path segment, including square brackets. */
function escapeMomentLiteralPath(value: string): string {
    const normalized = normalizePath(value).replace(/^\/+/u, '').replace(/\/+$/u, '');
    if (!normalized) {
        return '';
    }

    return normalized
        .split('/')
        .filter(Boolean)
        .map(segment => {
            let escaped = '';
            let literalChunk = '';

            const flushLiteralChunk = () => {
                if (!literalChunk) {
                    return;
                }
                escaped += `[${literalChunk}]`;
                literalChunk = '';
            };

            for (const character of segment) {
                if (character === '[' || character === ']') {
                    flushLiteralChunk();
                    escaped += `\\${character}`;
                    continue;
                }
                literalChunk += character;
            }

            flushLiteralChunk();
            return escaped;
        })
        .join('/');
}

/** Returns the start of the day of the daily note at `filePath`, or null when the path is not a daily note. */
export type DailyNoteDatePathParser = (filePath: string) => MomentInstance | null;

/**
 * Builds the parser behind `parseDailyNoteDateFromPath`. The parse pattern is built once here, so a caller that parses
 * many paths, such as one per note in a list, keeps this parser instead of calling `parseDailyNoteDateFromPath` for each
 * path.
 */
export function createDailyNoteDatePathParser(settings: DailyNoteSettings, momentApi: MomentApi, locale: string): DailyNoteDatePathParser {
    const folder = normalizePath(settings.folder).replace(/^\/+/u, '').replace(/\/+$/u, '');
    const folderPattern = escapeMomentLiteralPath(settings.folder);
    const fullPattern = folderPattern ? `${folderPattern}/${settings.format}` : settings.format;
    const extensionSuffix = /\.md$/iu.exec(momentApi().locale(locale).format(settings.format))?.[0] ?? '';

    return filePath => {
        const normalizedFilePath = normalizePath(filePath);
        if (!normalizedFilePath.toLowerCase().endsWith('.md')) {
            return null;
        }

        if (folder && !normalizedFilePath.startsWith(`${folder}/`)) {
            return null;
        }

        const parsedDate = momentApi(`${normalizedFilePath.replace(/\.md$/iu, '')}${extensionSuffix}`, fullPattern, locale, true);
        if (!parsedDate.isValid() || getDailyNotePath(parsedDate, settings) !== normalizedFilePath) {
            return null;
        }

        return parsedDate.startOf('day');
    };
}

/**
 * Returns the start of the day of the daily note at `filePath`. A path counts only when `getDailyNotePath` builds the
 * same path from the parsed date, because a strict parse alone still accepts paths the settings never produce.
 */
export function parseDailyNoteDateFromPath(
    filePath: string,
    settings: DailyNoteSettings,
    momentApi: MomentApi,
    locale: string
): MomentInstance | null {
    return createDailyNoteDatePathParser(settings, momentApi, locale)(filePath);
}
