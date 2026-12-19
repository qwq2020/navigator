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

import type { TranslationStrings } from './index';
import { STRINGS_EN } from './locales/en';
import { STRINGS_ZH_CN } from './locales/zh_cn';
import type { LanguageCode } from './localeMetadata';

/** The only languages this fork ships: English and Simplified Chinese. */
export const BUNDLED_LOCALES: Partial<Record<LanguageCode, TranslationStrings>> = {
    en: STRINGS_EN,
    zh_cn: STRINGS_ZH_CN
};
