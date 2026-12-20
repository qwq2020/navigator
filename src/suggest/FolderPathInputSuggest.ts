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

import { AbstractInputSuggest, App, TFolder } from 'obsidian';
import { buildPathSuggestionItems, renderPathSuggestion, type PathSuggestionItem } from './pathInputSuggestUtils';

type FolderSuggestionItem = PathSuggestionItem<TFolder>;

const DEFAULT_FOLDER_SUGGEST_LIMIT = 200;

export interface FolderPathInputSuggestOptions {
    /** Maximum number of folders shown. Defaults to 200. */
    limit?: number;
    /** Show the vault root as "/" instead of an empty string. Defaults to false. */
    showRootAsSlash?: boolean;
    /** Called with the selected folder path after a suggestion is chosen. */
    onChoose?: (path: string) => void;
}

/**
 * Folder path suggestion popover for settings text inputs.
 * Uses Obsidian's built-in suggest popover so the UI matches the rest of the app.
 */
export class FolderPathInputSuggest extends AbstractInputSuggest<FolderSuggestionItem> {
    private readonly inputEl: HTMLInputElement;
    private readonly showRootAsSlash: boolean;
    private readonly onChoose?: (path: string) => void;

    constructor(app: App, inputEl: HTMLInputElement, options?: FolderPathInputSuggestOptions) {
        super(app, inputEl);
        this.inputEl = inputEl;
        this.limit = options?.limit ?? DEFAULT_FOLDER_SUGGEST_LIMIT;
        this.showRootAsSlash = options?.showRootAsSlash ?? false;
        this.onChoose = options?.onChoose;
    }

    getSuggestions(query: string): FolderSuggestionItem[] {
        const folders = this.app.vault.getAllLoadedFiles().filter((file): file is TFolder => file instanceof TFolder);
        return buildPathSuggestionItems({
            items: folders,
            query,
            limit: this.limit,
            getPath: folder => folder.path,
            getDisplayPath: (_folder, path) => {
                if (path === '/') {
                    return this.showRootAsSlash ? '/' : '';
                }
                return path;
            }
        });
    }

    renderSuggestion(value: FolderSuggestionItem, el: HTMLElement): void {
        renderPathSuggestion(value, el);
    }

    selectSuggestion(value: FolderSuggestionItem): void {
        this.inputEl.value = value.displayPath;
        this.inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        this.close();
        this.onChoose?.(value.path);
    }
}
