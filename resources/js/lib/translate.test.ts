import { describe, expect, it } from 'vite-plus/test';
import { translators } from '@/lib/translate';
import { en, type TranslationKey } from '@/lib/translations/en';
import { es } from '@/lib/translations/es';

const placeholders = (text: string) => [...text.matchAll(/:[a-z]+/g)].map(([name]) => name).sort();

describe('translations', () => {
    it('reads each language and fills in the values', () => {
        expect(translators.es('common.deleteQuestion', { name: 'Menu' })).toBe('¿Eliminar Menu?');
        expect(translators.en('common.deleteQuestion', { name: 'Menu' })).toBe('Delete Menu?');
    });

    it('keeps a value that looks like a placeholder', () => {
        expect(translators.en('categories.subcategory.deleteWarning', { name: ':category', category: 'Food' })).toBe('This removes :category from Food. You cannot undo this.');
    });

    it('uses the same values in both languages', () => {
        for (const key of Object.keys(en) as TranslationKey[]) {
            expect(placeholders(es[key]), key).toEqual(placeholders(en[key]));
        }
    });
});
