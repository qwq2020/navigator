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

import { getParentFolderPath } from './pathUtils';

/** Normalizes a stored folder path. `/` means the vault root; other paths have no leading or trailing slash. */
function normalizeColorFolderPath(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
        return '';
    }
    if (trimmed === '/') {
        return '/';
    }
    return trimmed.replace(/^\/+/u, '').replace(/\/+$/u, '');
}

export interface FolderColorMap {
    byPath: Map<string, string>;
}

/** Builds a lookup from the manual folder colors stored in metadata settings. */
export function buildFolderColorMapFromRecord(record: Record<string, string> | undefined): FolderColorMap {
    const byPath = new Map<string, string>();
    if (record) {
        for (const [rawPath, rawColor] of Object.entries(record)) {
            const color = typeof rawColor === 'string' ? rawColor.trim() : '';
            const path = normalizeColorFolderPath(rawPath);
            if (color && path) {
                byPath.set(path, color);
            }
        }
    }
    return { byPath };
}

/**
 * Resolves the color of a folder: its own mapping first, then the nearest ancestor, including the vault root.
 * Returns undefined when no ancestor has a mapping.
 */
export function resolveFolderColor(map: FolderColorMap, folderPath: string): string | undefined {
    if (map.byPath.size === 0) {
        return undefined;
    }

    let path = normalizeColorFolderPath(folderPath);
    while (true) {
        const color = map.byPath.get(path);
        if (color) {
            return color;
        }

        if (path === '/' || path === '') {
            return undefined;
        }

        path = getParentFolderPath(path);
    }
}

/** Custom colors set by the user take precedence over folder colors. */
export function applyFolderColor(params: {
    folderColor: string | undefined;
    color: string | null | undefined;
}): string | undefined {
    const custom = typeof params.color === 'string' && params.color.trim().length > 0 ? params.color : undefined;
    return custom ?? params.folderColor;
}
