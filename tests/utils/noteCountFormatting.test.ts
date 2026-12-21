import { describe, expect, it } from 'vitest';
import { buildNoteCountDisplay } from '../../src/utils/noteCountFormatting';

describe('buildNoteCountDisplay', () => {
    it('formats counts including descendants as a single number', () => {
        expect(buildNoteCountDisplay({ current: 2, descendants: 5, total: 7 }, true)).toEqual({
            shouldDisplay: true,
            label: '7'
        });
    });

    it('formats counts without descendants as a single number', () => {
        expect(buildNoteCountDisplay({ current: 2, descendants: 5, total: 7 }, false)).toEqual({
            shouldDisplay: true,
            label: '2'
        });
    });

    it('hides zero counts', () => {
        expect(buildNoteCountDisplay({ current: 0, descendants: 0, total: 0 }, true)).toEqual({
            shouldDisplay: false,
            label: ''
        });
    });
});
