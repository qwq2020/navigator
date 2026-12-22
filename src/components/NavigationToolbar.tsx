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

import { useSelectionState } from '../context/SelectionContext';
import { useSettingsState, useSettingsUpdate } from '../context/SettingsContext';
import { useUXPreferenceActions, useUXPreferences } from '../context/UXPreferencesContext';
import { strings } from '../i18n';
import { ServiceIcon } from './ServiceIcon';
import { useNavigationActions } from '../hooks/useNavigationActions';
import { runAsyncAction } from '../utils/async';
import { resolveUXIcon } from '../utils/uxIcons';

interface NavigationToolbarProps {
    onTreeUpdateComplete?: () => void;
    onToggleRootFolderReorder?: () => void;
    rootReorderActive?: boolean;
    rootReorderDisabled?: boolean;
    useFloatingLayout?: boolean;
}

export function NavigationToolbar({
    onTreeUpdateComplete,
    onToggleRootFolderReorder,
    rootReorderActive,
    rootReorderDisabled,
    useFloatingLayout = false
}: NavigationToolbarProps) {
    const settings = useSettingsState();
    const updateSettings = useSettingsUpdate();
    const uxPreferences = useUXPreferences();
    const { toggleFocusedFolderMode } = useUXPreferenceActions();
    const showHiddenItems = uxPreferences.showHiddenItems;
    const selectionState = useSelectionState();
    const navigationVisibility = settings.toolbarVisibility.navigation;

    // Hook providing shared navigation actions (expand/collapse, folder creation, toggle visibility)
    const { shouldCollapseItems, handleExpandCollapseAll, handleNewFolder, handleToggleShowExcludedFolders } = useNavigationActions();
    const showExpandCollapseButton = navigationVisibility.expandCollapse;
    const showHiddenItemsButton = navigationVisibility.hiddenItems;
    const showRootFolderButton = navigationVisibility.showRootFolder;
    const showRootReorderButton = navigationVisibility.rootReorder;
    const showFocusedFolderButton = navigationVisibility.focusedFolder;
    const showNewFolderButton = navigationVisibility.newFolder;
    const focusedFolderMode = uxPreferences.focusedFolderMode;

    const leftButtonCount = [
        showExpandCollapseButton,
        showHiddenItemsButton,
        showRootFolderButton,
        showRootReorderButton,
        showFocusedFolderButton
    ].filter(Boolean).length;
    const totalButtonCount = leftButtonCount + (showNewFolderButton ? 1 : 0);
    const leftGroupClassName = leftButtonCount === 1 ? 'nn-mobile-toolbar-circle' : 'nn-mobile-toolbar-pill';
    const leftButtonBaseClassName =
        leftButtonCount === 1 ? 'nn-mobile-toolbar-button nn-mobile-toolbar-button-circle' : 'nn-mobile-toolbar-button';

    if (totalButtonCount === 0) {
        return null;
    }

    const leftButtons = [
        showExpandCollapseButton ? (
            <button
                key="expand-collapse"
                className={leftButtonBaseClassName}
                aria-label={shouldCollapseItems() ? strings.paneHeader.collapseAllFolders : strings.paneHeader.expandAllFolders}
                onClick={() => {
                    handleExpandCollapseAll();
                    if (onTreeUpdateComplete) {
                        window.requestAnimationFrame(() => {
                            onTreeUpdateComplete();
                        });
                    }
                }}
                tabIndex={-1}
            >
                <ServiceIcon
                    iconId={resolveUXIcon(settings.interfaceIcons, shouldCollapseItems() ? 'nav-collapse-all' : 'nav-expand-all')}
                />
            </button>
        ) : null,
        showHiddenItemsButton ? (
            <button
                key="hidden-items"
                className={`${leftButtonBaseClassName}${showHiddenItems ? ' nn-mobile-toolbar-button-active' : ''}`}
                aria-label={showHiddenItems ? strings.paneHeader.hideExcludedItems : strings.paneHeader.showExcludedItems}
                onClick={() => {
                    handleToggleShowExcludedFolders();
                    if (onTreeUpdateComplete) {
                        window.requestAnimationFrame(() => {
                            onTreeUpdateComplete();
                        });
                    }
                }}
                tabIndex={-1}
            >
                <ServiceIcon iconId={resolveUXIcon(settings.interfaceIcons, 'nav-hidden-items')} />
            </button>
        ) : null,
        showRootFolderButton ? (
            <button
                key="show-root-folder"
                className={`${leftButtonBaseClassName}${settings.showRootFolder ? ' nn-mobile-toolbar-button-active' : ''}`}
                aria-label={
                    settings.showRootFolder ? strings.paneHeader.hideRootFolder : strings.paneHeader.showRootFolder
                }
                onClick={() => {
                    runAsyncAction(async () => {
                        await updateSettings(current => {
                            current.showRootFolder = !current.showRootFolder;
                        });
                        if (onTreeUpdateComplete) {
                            window.requestAnimationFrame(() => {
                                onTreeUpdateComplete();
                            });
                        }
                    });
                }}
                tabIndex={-1}
            >
                <ServiceIcon iconId={resolveUXIcon(settings.interfaceIcons, 'nav-folder-root')} />
            </button>
        ) : null,
        showRootReorderButton ? (
            <button
                key="root-reorder"
                className={`${leftButtonBaseClassName}${rootReorderActive ? ' nn-mobile-toolbar-button-active' : ''}`}
                aria-label={rootReorderActive ? strings.paneHeader.finishRootFolderReorder : strings.paneHeader.reorderRootFolders}
                onClick={onToggleRootFolderReorder}
                disabled={rootReorderDisabled}
                tabIndex={-1}
            >
                <ServiceIcon iconId={resolveUXIcon(settings.interfaceIcons, 'nav-root-reorder')} />
            </button>
        ) : null,
        showFocusedFolderButton ? (
            <button
                key="focused-folder"
                className={`${leftButtonBaseClassName}${focusedFolderMode ? ' nn-mobile-toolbar-button-active' : ''}`}
                aria-label={
                    focusedFolderMode ? strings.paneHeader.disableFocusedFolderMode : strings.paneHeader.enableFocusedFolderMode
                }
                onClick={() => {
                    toggleFocusedFolderMode();
                    if (onTreeUpdateComplete) {
                        window.requestAnimationFrame(() => {
                            onTreeUpdateComplete();
                        });
                    }
                }}
                tabIndex={-1}
            >
                <ServiceIcon iconId={resolveUXIcon(settings.interfaceIcons, 'nav-focused-folder')} />
            </button>
        ) : null
    ].filter(Boolean);
    const newFolderButton = showNewFolderButton ? (
        <button
            key="new-folder"
            className="nn-mobile-toolbar-button nn-mobile-toolbar-button-circle"
            aria-label={strings.paneHeader.newFolder}
            onClick={() => {
                runAsyncAction(() => handleNewFolder());
            }}
            disabled={!selectionState.selectedFolder}
            tabIndex={-1}
        >
            <ServiceIcon iconId={resolveUXIcon(settings.interfaceIcons, 'nav-new-folder')} />
        </button>
    ) : null;

    if (!useFloatingLayout) {
        return (
            <div className="nn-mobile-toolbar">
                {leftButtons}
                {newFolderButton}
            </div>
        );
    }

    return (
        <div className="nn-mobile-toolbar">
            <div className="nn-mobile-toolbar-left">
                {leftButtonCount > 0 ? <div className={leftGroupClassName}>{leftButtons}</div> : null}
            </div>

            {showNewFolderButton ? (
                <div className="nn-mobile-toolbar-right">
                    <div className="nn-mobile-toolbar-circle">{newFolderButton}</div>
                </div>
            ) : null}
        </div>
    );
}
