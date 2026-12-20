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

import { AbstractInputSuggest, App, FuzzySuggestModal } from 'obsidian';
import { buildPathSuggestionItems, renderPathSuggestion, type PathSuggestionItem } from './pathInputSuggestUtils';

/** A selectable color target: `key` is stored in settings, `label` is what the user sees. */
export interface EntitySuggestion {
    key: string;
    label: string;
}

type SuggestionItem = PathSuggestionItem<EntitySuggestion>;

/** Suggest popover for a settings text input. Supports scrolling, arrow keys and fuzzy search. */
export class EntityPathInputSuggest extends AbstractInputSuggest<SuggestionItem> {
    private readonly inputEl: HTMLInputElement;
    private readonly suggestions: readonly EntitySuggestion[];
    private readonly onPick?: (key: string) => void;

    constructor(app: App, inputEl: HTMLInputElement, suggestions: readonly EntitySuggestion[], onPick?: (key: string) => void) {
        super(app, inputEl);
        this.inputEl = inputEl;
        this.suggestions = suggestions;
        this.limit = Number.MAX_SAFE_INTEGER;
        this.onPick = onPick;
    }

    getSuggestions(query: string): SuggestionItem[] {
        return buildPathSuggestionItems({
            items: this.suggestions,
            query,
            limit: this.limit,
            getPath: item => item.label,
            getDisplayPath: item => item.label
        });
    }

    renderSuggestion(value: SuggestionItem, el: HTMLElement): void {
        renderPathSuggestion(value, el);
    }

    selectSuggestion(value: SuggestionItem): void {
        this.inputEl.value = value.item.label;
        this.inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        this.close();
        this.onPick?.(value.item.key);
    }
}

/** Modal used by the "add color" button. Also built on Obsidian's native suggest UI. */
export class EntitySuggestModal extends FuzzySuggestModal<EntitySuggestion> {
    constructor(
        app: App,
        private readonly suggestions: readonly EntitySuggestion[],
        private readonly onPick: (key: string) => void
    ) {
        super(app);
    }

    getItems(): EntitySuggestion[] {
        return [...this.suggestions];
    }

    getItemText(item: EntitySuggestion): string {
        return item.label;
    }

    onChooseItem(item: EntitySuggestion): void {
        this.onPick(item.key);
    }
}
