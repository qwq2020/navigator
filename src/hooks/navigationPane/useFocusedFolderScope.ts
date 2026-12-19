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

import { useEffect, useState } from 'react';
import { TFile, TFolder, type App } from 'obsidian';
import { registerActiveFileWorkspaceListeners } from '../../utils/workspaceActiveFileEvents';

/**
 * Resolves the top-level folder (direct child of the vault root) that contains `file`.
 * Files directly in the vault root resolve to the vault root itself.
 */
export function resolveTopLevelFolder(app: App, file: TFile | null): TFolder | null {
    if (!file) {
        return null;
    }

    const root = app.vault.getRoot();
    let folder: TFolder | null = file.parent;
    if (!folder) {
        return null;
    }
    if (folder.path === '/' || folder === root) {
        return root;
    }

    while (folder.parent && folder.parent !== root && folder.parent.path !== '/') {
        folder = folder.parent;
    }
    return folder;
}

/**
 * Tracks the active file and returns its top-level folder while focused-folder mode is enabled.
 * Returns null when the mode is disabled or no file is active.
 */
export function useFocusedFolderScope(app: App, enabled: boolean): TFolder | null {
    const [scope, setScope] = useState<TFolder | null>(() =>
        enabled ? resolveTopLevelFolder(app, app.workspace.getActiveFile()) : null
    );

    useEffect(() => {
        if (!enabled) {
            setScope(null);
            return;
        }

        const update = (candidate?: TFile | null) => {
            const file = candidate === undefined ? app.workspace.getActiveFile() : candidate;
            setScope(resolveTopLevelFolder(app, file ?? app.workspace.getActiveFile()));
        };

        update();
        return registerActiveFileWorkspaceListeners({
            workspace: app.workspace,
            onChange: event => update(event.candidateFile)
        });
    }, [app, enabled]);

    return scope;
}
