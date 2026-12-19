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

import { Modal } from 'obsidian';
import { strings } from '../i18n';
import { addAsyncEventListener } from '../utils/domEventListeners';

export class WelcomeModal extends Modal {
    private domDisposers: (() => void)[] = [];

    onOpen(): void {
        const pluginName = strings.plugin.viewName;

        this.modalEl.addClass('nn-welcome-modal');
        this.titleEl.setText(strings.modals.welcome.title.replace('{pluginName}', pluginName));
        this.contentEl.empty();

        this.attachCloseButtonHandler();

        const body = this.contentEl.createDiv({ cls: 'nn-welcome-body' });

        const paragraphs = [strings.modals.welcome.introText, strings.modals.welcome.thanksText];
        paragraphs.forEach(text => {
            body.createEl('p', {
                text,
                cls: 'nn-welcome-text'
            });
        });

        const buttonContainer = this.contentEl.createDiv({ cls: 'nn-welcome-buttons' });

        const closeButton = buttonContainer.createEl('button', {
            text: strings.modals.welcome.closeButton
        });
        closeButton.setAttr('type', 'button');
        this.domDisposers.push(
            addAsyncEventListener(closeButton, 'click', () => {
                this.close();
            })
        );
    }

    onClose(): void {
        this.contentEl.empty();
        this.modalEl.removeClass('nn-welcome-modal');

        if (this.domDisposers.length) {
            this.domDisposers.forEach(dispose => {
                try {
                    dispose();
                } catch (error: unknown) {
                    console.error('Error disposing welcome modal listener:', error);
                }
            });
            this.domDisposers = [];
        }
    }

    private attachCloseButtonHandler(): void {
        const closeButton = this.modalEl.querySelector<HTMLElement>('.modal-close-button');
        if (!closeButton) {
            return;
        }

        const handleClose = (event: Event) => {
            event.preventDefault();
            this.close();
        };

        this.domDisposers.push(addAsyncEventListener(closeButton, 'click', handleClose));
        this.domDisposers.push(addAsyncEventListener(closeButton, 'pointerdown', handleClose));
    }
}
