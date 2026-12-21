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

import type { NoteCountInfo } from '../types/noteCounts';

export interface NoteCountDisplay {
    /** Whether the count should be rendered */
    shouldDisplay: boolean;
    /** Text representation for the count badge */
    label: string;
}

/**
 * Builds a formatted note-count label for folders, tags, and shortcuts.
 * Shows a single combined number and hides zero values.
 */
export function buildNoteCountDisplay(countInfo: NoteCountInfo | undefined, includeDescendants: boolean): NoteCountDisplay {
    // Ensure counts are non-negative with fallback to zero
    const current = Math.max(0, countInfo?.current ?? 0);
    const descendants = includeDescendants ? Math.max(0, countInfo?.descendants ?? 0) : 0;
    const combinedCount = current + descendants;
    const shouldDisplay = combinedCount > 0;

    return {
        shouldDisplay,
        label: shouldDisplay ? `${combinedCount}` : ''
    };
}

export function buildSortableNoteCountDisplay(
    noteCountDisplay: NoteCountDisplay,
    sortOrderIndicator: string | undefined
): NoteCountDisplay {
    if (!sortOrderIndicator) {
        return noteCountDisplay;
    }

    if (!noteCountDisplay.shouldDisplay) {
        return {
            shouldDisplay: true,
            label: sortOrderIndicator
        };
    }

    return {
        shouldDisplay: true,
        label: `${sortOrderIndicator} ${noteCountDisplay.label}`
    };
}
