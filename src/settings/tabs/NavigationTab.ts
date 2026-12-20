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

import { ButtonComponent, Platform, Setting, TFolder, setIcon } from 'obsidian';
import type { SettingDefinitionItem } from 'obsidian';
import { strings } from '../../i18n';
import { ColorPickerModal } from '../../modals/ColorPickerModal';
import { NavigationBannerModal } from '../../modals/NavigationBannerModal';
import { DEFAULT_SETTINGS } from '../defaultSettings';
import type { SettingsTabContext } from './SettingsTabContext';
import { runAsyncAction } from '../../utils/async';
import { supportsKeyboardInteractions } from '../../utils/paneLayout';
import { getActiveVaultProfile } from '../../utils/vaultProfiles';
import { normalizeTagPath } from '../../utils/tagUtils';
import { buildPropertyKeyNodeId, parsePropertyNodeId } from '../../utils/propertyTree';
import { isFolderShortcut, isNoteShortcut, isPropertyShortcut, isTagShortcut } from '../../types/shortcuts';
import { EntityPathInputSuggest, EntitySuggestModal, type EntitySuggestion } from '../../suggest/EntitySuggest';
import { addSettingSyncModeToggle } from '../syncModeToggle';
import { createDropdownDefinition, createGroupDefinition, createRenderDefinition, createToggleDefinition } from '../nativeSettingControls';
import { formatPixelSliderValue, formatSecondsSliderValue, renderSliderSetting } from './SliderSetting';
import { renderToolbarButtonsSetting } from './ToolbarButtonsSetting';

/** Builds native 1.13 setting definitions for navigation pane settings. */
export function createNavigationPaneSettingDefinitions(context: SettingsTabContext): SettingDefinitionItem[] {
    const { plugin } = context;

    return [
        createGroupDefinition(undefined, [
            createRenderDefinition({
                name: strings.settings.items.toolbarButtons.name,
                desc: strings.settings.items.toolbarButtons.desc,
                aliases: [
                    strings.paneHeader.showDualPane,
                    strings.paneHeader.expandAllFolders,
                    strings.paneHeader.showExcludedItems,
                    strings.paneHeader.reorderRootFolders,
                    strings.paneHeader.enableFocusedFolderMode,
                    strings.paneHeader.newFolder
                ],
                render: setting => {
                    renderToolbarButtonsSetting(
                        createSetting => {
                            createSetting(setting);
                            return setting;
                        },
                        plugin,
                        'navigation'
                    );
                }
            }),
            // Auto-select follows keyboard navigation support (desktop and tablets); phones never auto-open
            ...(supportsKeyboardInteractions()
                ? [
                      createToggleDefinition('autoSelectFirstFileOnFocusChange', {
                          name: strings.settings.items.autoSelectFirstNote.name,
                          desc: strings.settings.items.autoSelectFirstNote.desc
                      })
                  ]
                : []),
            createToggleDefinition('autoExpandNavItems', {
                name: strings.settings.items.expandOnSelection.name,
                desc: strings.settings.items.expandOnSelection.desc
            }),
            createToggleDefinition('collapseOtherBranchesOnExpand', {
                name: strings.settings.items.collapseOtherBranchesOnExpand.name,
                desc: strings.settings.items.collapseOtherBranchesOnExpand.desc
            })
        ]),
        createGroupDefinition(strings.settings.items.focusedFolderModeSection.name, [
            createToggleDefinition('focusedModeShowTags', {
                name: strings.settings.items.focusedModeShowTags.name,
                desc: strings.settings.items.focusedModeShowTags.desc
            }),
            createToggleDefinition('focusedModeShowProperties', {
                name: strings.settings.items.focusedModeShowProperties.name,
                desc: strings.settings.items.focusedModeShowProperties.desc
            }),
            createToggleDefinition('focusedModeShowShortcuts', {
                name: strings.settings.items.focusedModeShowShortcuts.name,
                desc: strings.settings.items.focusedModeShowShortcuts.desc
            }),
            createToggleDefinition('focusedModeShowRecentNotes', {
                name: strings.settings.items.focusedModeShowRecentNotes.name,
                desc: strings.settings.items.focusedModeShowRecentNotes.desc
            })
        ]),
        createGroupDefinition(strings.settings.pages.navigationPane.groups.collapseItems, [
            createDropdownDefinition('collapseBehavior', {
                name: strings.settings.items.collapseItems.name,
                desc: strings.settings.items.collapseItems.desc,
                aliases: Object.values(strings.settings.items.collapseItems.options),
                options: {
                    all: strings.settings.items.collapseItems.options.all,
                    'folders-only': strings.settings.items.collapseItems.options.foldersOnly,
                    'tags-only': strings.settings.items.collapseItems.options.tagsOnly,
                    'properties-only': strings.settings.items.collapseItems.options.propertiesOnly
                }
            }),
            createToggleDefinition('smartCollapse', {
                name: strings.settings.items.keepSelectedItemExpanded.name,
                desc: strings.settings.items.keepSelectedItemExpanded.desc
            }),
            createToggleDefinition('excludeVaultRootFromCollapse', {
                name: strings.settings.items.excludeVaultRootFromCollapse.name,
                desc: strings.settings.items.excludeVaultRootFromCollapse.desc
            })
        ]),
        ...(Platform.isMobile
            ? []
            : [
                  createGroupDefinition(strings.settings.pages.navigationPane.groups.dragAndDrop, [
                      createToggleDefinition('springLoadedFolders', {
                          name: strings.settings.items.springLoadedFolders.name,
                          desc: strings.settings.items.springLoadedFolders.desc
                      }),
                      createRenderDefinition({
                          name: strings.settings.items.springLoadedFoldersInitialDelay.name,
                          desc: strings.settings.items.springLoadedFoldersInitialDelay.desc,
                          visible: () => plugin.settings.springLoadedFolders,
                          render: setting => renderSpringLoadedFoldersInitialDelaySetting(setting, context)
                      }),
                      createRenderDefinition({
                          name: strings.settings.items.springLoadedFoldersSubsequentDelay.name,
                          desc: strings.settings.items.springLoadedFoldersSubsequentDelay.desc,
                          visible: () => plugin.settings.springLoadedFolders,
                          render: setting => renderSpringLoadedFoldersSubsequentDelaySetting(setting, context)
                      })
                  ])
              ]),
        createGroupDefinition(
            strings.settings.pages.navigationPane.groups.folderColors,
            COLOR_SECTION_IDS.map(section =>
                createRenderDefinition({
                    name: strings.settings.items.folderColorSections[section].name,
                    desc: strings.settings.items.folderColorSections[section].desc,
                    aliases: [strings.settings.items.folderColors.name, strings.settings.items.folderColors.addButton],
                    render: setting => renderColorListSetting(setting, context, createColorListConfig(section, context))
                })
            )
        ),
        createGroupDefinition(strings.settings.pages.navigationPane.groups.fileCounts, [
            createToggleDefinition('showNoteCount', {
                name: strings.settings.items.showFileCount.name,
                desc: strings.settings.items.showFileCount.desc
            }),
            createToggleDefinition('separateNoteCounts', {
                name: strings.settings.items.separateFileCounts.name,
                desc: strings.settings.items.separateFileCounts.desc,
                visible: () => plugin.settings.showNoteCount
            })
        ]),
        createGroupDefinition(strings.settings.pages.navigationPane.groups.banner, [
            createRenderDefinition({
                name: strings.settings.items.navigationBanner.name,
                desc: strings.settings.items.navigationBanner.desc,
                aliases: [strings.settings.items.navigationBanner.chooseButton, strings.common.clear],
                render: setting => renderNavigationBannerSetting(setting, context)
            }),
            createRenderDefinition({
                name: strings.settings.items.pinNavigationBanner.name,
                desc: strings.settings.items.pinNavigationBanner.desc,
                render: setting => renderPinNavigationBannerSetting(setting, context)
            })
        ]),
        createGroupDefinition(strings.settings.pages.navigationPane.groups.appearance, [
            createToggleDefinition('showIndentGuides', {
                name: strings.settings.items.showIndentGuides.name,
                desc: strings.settings.items.showIndentGuides.desc
            }),
            createDropdownDefinition('navCountLeaderStyle', {
                name: strings.settings.items.navCountLeaderStyle.name,
                desc: strings.settings.items.navCountLeaderStyle.desc,
                aliases: Object.values(strings.settings.items.navCountLeaderStyle.options),
                options: {
                    none: strings.settings.items.navCountLeaderStyle.options.none,
                    dots: strings.settings.items.navCountLeaderStyle.options.dots,
                    dashes: strings.settings.items.navCountLeaderStyle.options.dashes,
                    line: strings.settings.items.navCountLeaderStyle.options.line
                }
            }),
            createRenderDefinition({
                name: strings.settings.items.rootItemSpacing.name,
                desc: strings.settings.items.rootItemSpacing.desc,
                render: setting => renderRootLevelSpacingSetting(setting, context)
            }),
            createRenderDefinition({
                name: strings.settings.items.treeIndentation.name,
                desc: strings.settings.items.treeIndentation.desc,
                render: setting => renderNavIndentSetting(setting, context)
            }),
            createRenderDefinition({
                name: strings.settings.items.navItemHeight.name,
                desc: strings.settings.items.navItemHeight.desc,
                render: setting => renderNavItemHeightSetting(setting, context)
            }),
            createRenderDefinition({
                name: strings.settings.items.navItemHeightScaleText.name,
                desc: strings.settings.items.navItemHeightScaleText.desc,
                render: setting => renderNavItemHeightScaleTextSetting(setting, context)
            })
        ])
    ];
}

function renderNavigationBannerSetting(setting: Setting, context: SettingsTabContext): void {
    const { plugin } = context;
    const getActiveProfile = () => getActiveVaultProfile(plugin.settings);

    setting.setName(strings.settings.items.navigationBanner.name).setDesc('');

    const navigationBannerDescEl = setting.descEl;
    navigationBannerDescEl.empty();
    navigationBannerDescEl.createDiv({ text: strings.settings.items.navigationBanner.desc });

    const navigationBannerValueEl = navigationBannerDescEl.createDiv();
    let clearNavigationBannerButton: ButtonComponent | null = null;

    const renderNavigationBannerValue = () => {
        const navigationBanner = getActiveProfile().navigationBanner;
        navigationBannerValueEl.setText('');
        if (navigationBanner) {
            navigationBannerValueEl.setText(strings.settings.items.navigationBanner.current.replace('{path}', navigationBanner));
        }

        clearNavigationBannerButton?.setDisabled(!navigationBanner);
    };

    setting.addButton(button => {
        button.setButtonText(strings.settings.items.navigationBanner.chooseButton);
        button.onClick(() => {
            new NavigationBannerModal(context.app, file => {
                getActiveProfile().navigationBanner = file.path;
                renderNavigationBannerValue();
                runAsyncAction(() => plugin.saveSettingsAndUpdate());
            }).open();
        });
    });

    setting.addButton(button => {
        button.setButtonText(strings.common.clear);
        clearNavigationBannerButton = button;
        button.setDisabled(!getActiveProfile().navigationBanner);
        button.onClick(() => {
            runAsyncAction(async () => {
                const activeProfile = getActiveProfile();
                if (!activeProfile.navigationBanner) {
                    return;
                }
                activeProfile.navigationBanner = null;
                renderNavigationBannerValue();
                await plugin.saveSettingsAndUpdate();
            });
        });
    });

    renderNavigationBannerValue();
    context.registerSettingsUpdateListener('navigation-pane-navigation-banner', () => {
        renderNavigationBannerValue();
    });
}

function renderPinNavigationBannerSetting(setting: Setting, context: SettingsTabContext): void {
    const { plugin } = context;

    setting
        .setName(strings.settings.items.pinNavigationBanner.name)
        .setDesc(strings.settings.items.pinNavigationBanner.desc)
        .addToggle(toggle =>
            toggle.setValue(plugin.settings.pinNavigationBanner).onChange(value => {
                plugin.setPinNavigationBanner(value);
            })
        );
    addSettingSyncModeToggle({ setting, plugin, settingId: 'pinNavigationBanner' });
}

function renderRootLevelSpacingSetting(setting: Setting, context: SettingsTabContext): void {
    const { plugin } = context;

    renderSliderSetting(setting, {
        name: strings.settings.items.rootItemSpacing.name,
        desc: strings.settings.items.rootItemSpacing.desc,
        value: plugin.settings.rootLevelSpacing,
        defaultValue: DEFAULT_SETTINGS.rootLevelSpacing,
        min: 0,
        max: 12,
        step: 1,
        formatValue: formatPixelSliderValue,
        onChange: async value => {
            plugin.settings.rootLevelSpacing = value;
            await plugin.saveSettingsAndUpdate();
        }
    });
}

function renderNavIndentSetting(setting: Setting, context: SettingsTabContext): void {
    const { plugin } = context;

    renderSliderSetting(setting, {
        name: strings.settings.items.treeIndentation.name,
        desc: strings.settings.items.treeIndentation.desc,
        value: plugin.settings.navIndent,
        defaultValue: DEFAULT_SETTINGS.navIndent,
        min: 10,
        max: 24,
        step: 1,
        formatValue: formatPixelSliderValue,
        onChange: value => {
            plugin.setNavIndent(value);
        }
    });

    addSettingSyncModeToggle({ setting, plugin, settingId: 'navIndent' });
}

function renderNavItemHeightSetting(setting: Setting, context: SettingsTabContext): void {
    const { plugin } = context;

    renderSliderSetting(setting, {
        name: strings.settings.items.navItemHeight.name,
        desc: strings.settings.items.navItemHeight.desc,
        value: plugin.settings.navItemHeight,
        defaultValue: DEFAULT_SETTINGS.navItemHeight,
        min: 20,
        max: 40,
        step: 1,
        formatValue: formatPixelSliderValue,
        onChange: value => {
            plugin.setNavItemHeight(value);
        }
    });

    addSettingSyncModeToggle({ setting, plugin, settingId: 'navItemHeight' });
}

function renderSpringLoadedFoldersInitialDelaySetting(setting: Setting, context: SettingsTabContext): void {
    const { plugin } = context;

    renderSliderSetting(setting, {
        name: strings.settings.items.springLoadedFoldersInitialDelay.name,
        desc: strings.settings.items.springLoadedFoldersInitialDelay.desc,
        value: plugin.settings.springLoadedFoldersInitialDelay,
        defaultValue: DEFAULT_SETTINGS.springLoadedFoldersInitialDelay,
        min: 0.1,
        max: 2,
        step: 0.1,
        formatValue: formatSecondsSliderValue,
        normalizeValue: value => Math.round(value * 10) / 10,
        onChange: async value => {
            plugin.settings.springLoadedFoldersInitialDelay = value;
            await plugin.saveSettingsAndUpdate();
        }
    });
}

function renderSpringLoadedFoldersSubsequentDelaySetting(setting: Setting, context: SettingsTabContext): void {
    const { plugin } = context;

    renderSliderSetting(setting, {
        name: strings.settings.items.springLoadedFoldersSubsequentDelay.name,
        desc: strings.settings.items.springLoadedFoldersSubsequentDelay.desc,
        value: plugin.settings.springLoadedFoldersSubsequentDelay,
        defaultValue: DEFAULT_SETTINGS.springLoadedFoldersSubsequentDelay,
        min: 0.1,
        max: 2,
        step: 0.1,
        formatValue: formatSecondsSliderValue,
        normalizeValue: value => Math.round(value * 10) / 10,
        onChange: async value => {
            plugin.settings.springLoadedFoldersSubsequentDelay = value;
            await plugin.saveSettingsAndUpdate();
        }
    });
}

function renderNavItemHeightScaleTextSetting(setting: Setting, context: SettingsTabContext): void {
    const { plugin } = context;

    setting
        .setName(strings.settings.items.navItemHeightScaleText.name)
        .setDesc(strings.settings.items.navItemHeightScaleText.desc)
        .addToggle(toggle =>
            toggle.setValue(plugin.settings.navItemHeightScaleText).onChange(value => {
                plugin.setNavItemHeightScaleText(value);
            })
        );

    addSettingSyncModeToggle({ setting, plugin, settingId: 'navItemHeightScaleText' });
}

const DEFAULT_COLOR = '#7c6cf0';

type ColorSectionId = 'folders' | 'shortcuts' | 'recent' | 'tags' | 'properties';
const COLOR_SECTION_IDS: readonly ColorSectionId[] = ['folders', 'shortcuts', 'recent', 'tags', 'properties'];

function parsePropertyKeyLabel(nodeId: string): string {
    return parsePropertyNodeId(nodeId)?.key ?? nodeId;
}

interface ColorEntry {
    key: string;
    color: string;
    label: string;
}

interface ColorListConfig {
    section: ColorSectionId;
    getSuggestions: () => EntitySuggestion[];
    getEntries: () => ColorEntry[];
    setColor: (key: string, color: string) => Promise<void>;
    removeColor: (key: string) => Promise<void>;
}

function coloredEntries(record: Record<string, string> | undefined, label: (key: string) => string): ColorEntry[] {
    return Object.entries(record ?? {})
        .filter(([, color]) => typeof color === 'string' && color.trim().length > 0)
        .map(([key, color]) => ({ key, color, label: label(key) }));
}

type ShortcutColorRecord = 'folderColors' | 'fileColors' | 'tagColors' | 'propertyColors';

function createColorListConfig(section: ColorSectionId, context: SettingsTabContext): ColorListConfig {
    const { app, plugin } = context;
    const settings = plugin.settings;
    const requireMetadata = () => {
        const service = plugin.metadataService;
        if (!service) {
            throw new Error('Metadata service is not available');
        }
        return service;
    };

    if (section === 'folders') {
        return {
            section,
            getSuggestions: () =>
                app.vault
                    .getAllLoadedFiles()
                    .filter((file): file is TFolder => file instanceof TFolder)
                    .map(folder => {
                        const key = folder.path || '/';
                        return { key, label: key };
                    }),
            getEntries: () => coloredEntries(settings.folderColors, key => key),
            setColor: async (key, color) => requireMetadata().setFolderColor(key, color),
            removeColor: async key => requireMetadata().removeFolderColor(key)
        };
    }

    if (section === 'recent') {
        return {
            section,
            getSuggestions: () => app.vault.getFiles().map(file => ({ key: file.path, label: file.path })),
            getEntries: () => coloredEntries(settings.fileColors, key => key),
            setColor: async (key, color) => requireMetadata().setFileColor(key, color),
            removeColor: async key => requireMetadata().removeFileColor(key)
        };
    }

    if (section === 'tags') {
        const cacheWithTags = app.metadataCache as typeof app.metadataCache & { getTags?: () => Record<string, number> };
        const tagKeys = Object.keys(cacheWithTags.getTags?.() ?? {});
        return {
            section,
            getSuggestions: () => tagKeys.flatMap(tag => {
                const key = normalizeTagPath(tag);
                return key ? [{ key, label: tag }] : [];
            }),
            getEntries: () => coloredEntries(settings.tagColors, key => `#${key}`),
            setColor: async (key, color) => requireMetadata().setTagColor(key, color),
            removeColor: async key => requireMetadata().removeTagColor(key)
        };
    }

    if (section === 'properties') {
        const propertyKeys = getActiveVaultProfile(settings).propertyKeys;
        return {
            section,
            getSuggestions: () =>
                propertyKeys.map(entry => {
                    const key = buildPropertyKeyNodeId(entry.key);
                    return { key, label: entry.key };
                }),
            getEntries: () => coloredEntries(settings.propertyColors, key => parsePropertyKeyLabel(key)),
            setColor: async (key, color) => requireMetadata().setPropertyColor(key, color),
            removeColor: async key => requireMetadata().removePropertyColor(key)
        };
    }

    // Shortcuts: the editable target is the item a shortcut points to. Search shortcuts have no color field.
    const targets = new Map<string, { key: string; label: string; record: ShortcutColorRecord }>();
    for (const shortcut of getActiveVaultProfile(settings).shortcuts) {
        if (isFolderShortcut(shortcut)) {
            const key = shortcut.path || '/';
            targets.set(key, { key, label: shortcut.alias || key, record: 'folderColors' });
        } else if (isNoteShortcut(shortcut)) {
            targets.set(shortcut.path, {
                key: shortcut.path,
                label: shortcut.alias || shortcut.path.split('/').pop() || shortcut.path,
                record: 'fileColors'
            });
        } else if (isTagShortcut(shortcut)) {
            const key = normalizeTagPath(shortcut.tagPath);
            if (key) {
                targets.set(key, { key, label: shortcut.alias || `#${key}`, record: 'tagColors' });
            }
        } else if (isPropertyShortcut(shortcut)) {
            targets.set(shortcut.nodeId, {
                key: shortcut.nodeId,
                label: shortcut.alias || parsePropertyKeyLabel(shortcut.nodeId),
                record: 'propertyColors'
            });
        }
    }
    const recordFor = (key: string): Record<string, string> | undefined => {
        const recordKey = targets.get(key)?.record;
        return recordKey ? settings[recordKey] : undefined;
    };
    const applyShortcutColor = async (key: string, color: string | null): Promise<void> => {
        const target = targets.get(key);
        if (!target) {
            return;
        }
        switch (target.record) {
            case 'folderColors':
                return color === null ? requireMetadata().removeFolderColor(key) : requireMetadata().setFolderColor(key, color);
            case 'fileColors':
                return color === null ? requireMetadata().removeFileColor(key) : requireMetadata().setFileColor(key, color);
            case 'tagColors':
                return color === null ? requireMetadata().removeTagColor(key) : requireMetadata().setTagColor(key, color);
            case 'propertyColors':
                return color === null ? requireMetadata().removePropertyColor(key) : requireMetadata().setPropertyColor(key, color);
        }
    };

    return {
        section,
        getSuggestions: () => [...targets.values()].map(target => ({ key: target.key, label: target.label })),
        getEntries: () =>
            [...targets.values()]
                .map(target => ({ key: target.key, color: recordFor(target.key)?.[target.key] ?? '', label: target.label }))
                .filter(entry => entry.color.trim().length > 0),
        setColor: async (key, color) => applyShortcutColor(key, color),
        removeColor: async key => applyShortcutColor(key, null)
    };
}

function renderColorListSetting(setting: Setting, context: SettingsTabContext, config: ColorListConfig): void {
    const { app, plugin } = context;
    const common = strings.settings.items.folderColors;
    const labels = strings.settings.items.folderColorSections[config.section];
    setting.setName(labels.name).setDesc(labels.desc);
    setting.settingEl.addClass('nn-folder-color-setting');

    // Full-width child of the setting row: rows reach the right edge and the add button stays in the control column,
    // aligned with the description on the first line.
    const listEl = setting.settingEl.createDiv({ cls: 'nn-folder-color-list' });
    const rowsEl = listEl.createDiv({ cls: 'nn-folder-color-rows' });

    const renderRows = (): void => {
        rowsEl.empty();
        const suggestions = config.getSuggestions();
        const labelByKey = new Map(suggestions.map(suggestion => [suggestion.key, suggestion.label]));
        const entries = config.getEntries();

        if (entries.length === 0) {
            rowsEl.createDiv({ cls: 'nn-folder-color-empty', text: common.empty });
            return;
        }

        for (const entry of entries) {
            const rowEl = rowsEl.createDiv({ cls: 'nn-folder-color-row' });

            const targetInput = rowEl.createEl('input', {
                cls: 'nn-folder-color-folder-input',
                attr: {
                    type: 'text',
                    placeholder: labels.placeholder,
                    'aria-label': labels.inputLabel
                }
            });
            targetInput.value = labelByKey.get(entry.key) ?? entry.key;
            targetInput.addEventListener('change', () => renderRows());
            const suggest = new EntityPathInputSuggest(app, targetInput, suggestions, newKey => {
                runAsyncAction(async () => {
                    if (newKey !== entry.key) {
                        await config.removeColor(entry.key);
                        await config.setColor(newKey, entry.color);
                    }
                    renderRows();
                });
            });
            targetInput.addEventListener('click', () => suggest.open());

            const colorButton = rowEl.createEl('button', {
                cls: 'nn-setting-color-swatch-button nn-folder-color-button',
                attr: { type: 'button', 'aria-label': common.colorTooltip, title: common.colorTooltip }
            });
            const swatchEl = colorButton.createDiv({ cls: 'nn-setting-color-swatch' });
            swatchEl.style.backgroundColor = entry.color;
            colorButton.addEventListener('click', () => {
                const metadataService = plugin.metadataService;
                if (!metadataService) {
                    return;
                }

                new ColorPickerModal(app, {
                    title: `${common.colorTooltip}: ${labelByKey.get(entry.key) ?? entry.key}`,
                    initialColor: entry.color || null,
                    settingsProvider: metadataService.getSettingsProvider(),
                    onChooseColor: async color => {
                        if (typeof color === 'string' && color.trim()) {
                            await config.setColor(entry.key, color.trim());
                        } else {
                            await config.removeColor(entry.key);
                        }
                        renderRows();
                    }
                }).open();
            });

            const removeButton = rowEl.createEl('button', {
                cls: 'clickable-icon nn-folder-color-remove',
                attr: { type: 'button', 'aria-label': common.removeTooltip, title: common.removeTooltip }
            });
            setIcon(removeButton, 'trash-2');
            removeButton.addEventListener('click', () => {
                runAsyncAction(async () => {
                    await config.removeColor(entry.key);
                    renderRows();
                });
            });
        }
    };

    setting.addButton(button => {
        button.setButtonText(common.addButton);
        button.onClick(() => {
            const suggestions = config.getSuggestions();
            if (suggestions.length === 0) {
                return;
            }
            new EntitySuggestModal(app, suggestions, key => {
                runAsyncAction(async () => {
                    await config.setColor(key, DEFAULT_COLOR);
                    renderRows();
                });
            }).open();
        });
    });

    const listenerId = `color-list-${config.section}`;
    context.registerSettingsUpdateListener(listenerId, renderRows);
    context.registerSettingsRenderCleanup(() => context.unregisterSettingsUpdateListener(listenerId));
    renderRows();
}

