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

import { applyBundledLanguage, applyEnglish, getLanguageCode } from './index';
import { BUNDLED_LOCALES } from './bundledLocales';
import type { LanguageCode } from './localeMetadata';

export interface LanguageSnapshot {
    ready: boolean;
}

/**
 * Applies the bundled translation at construction time. This fork ships only English and Simplified Chinese,
 * so there is no release asset, cache, network request or download-failure state.
 */
export class LanguageService {
    readonly locale: LanguageCode = getLanguageCode();
    readonly ready: Promise<void> = Promise.resolve();
    private readonly listeners = new Set<() => void>();

    constructor() {
        const bundled = BUNDLED_LOCALES[this.locale];
        if (bundled) applyBundledLanguage(bundled);
        else applyEnglish();
    }

    getSnapshot = (): LanguageSnapshot => ({ ready: true });

    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    initialize = async (): Promise<void> => {};

    dispose(): void {
        this.listeners.clear();
    }
}
