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

import { describe, expect, it } from 'vitest';
import { applyFolderColor, buildFolderColorMapFromRecord, resolveFolderColor } from '../../src/utils/folderColors';

describe('manual folder colors', () => {
    it('resolves the nearest ancestor color', () => {
        const map = buildFolderColorMapFromRecord({ Projects: '#123456', '/': '#abcdef' });

        expect(resolveFolderColor(map, 'Projects')).toBe('#123456');
        expect(resolveFolderColor(map, 'Projects/Sub')).toBe('#123456');
        expect(resolveFolderColor(map, 'Other')).toBe('#abcdef');
    });

    it('ignores blank colors and blank paths', () => {
        const map = buildFolderColorMapFromRecord({ Projects: '', '': '#123456' });

        expect(resolveFolderColor(map, 'Projects')).toBeUndefined();
        expect(resolveFolderColor(map, '/')).toBeUndefined();
    });

    it('lets a manual color win over the inherited folder color', () => {
        expect(applyFolderColor({ folderColor: '#123456', color: '#ffffff' })).toBe('#ffffff');
        expect(applyFolderColor({ folderColor: '#123456', color: undefined })).toBe('#123456');
        expect(applyFolderColor({ folderColor: '#123456', color: '  ' })).toBe('#123456');
    });
});
