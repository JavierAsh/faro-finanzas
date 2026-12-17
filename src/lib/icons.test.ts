import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES } from './constants';
import { ICON_CATEGORIES, ICON_ENTRIES, PICKABLE_ICONS, resolveIconName } from './icons';

describe('iconos y compatibilidad con emojis', () => {
  it('cubre todas las categorías por defecto con iconos registrados', () => {
    const known = new Set(ICON_ENTRIES.map((e) => e.id));
    for (const cat of DEFAULT_CATEGORIES) {
      expect(known.has(cat.emoji)).toBe(true);
    }
  });

  it('mapea emojis Unicode heredados al icono vectorial equivalente', () => {
    expect(resolveIconName('🛒')).toBe('shopping-cart');
    expect(resolveIconName('🚗')).toBe('car');
    expect(resolveIconName('🎯')).toBe('target');
    expect(resolveIconName('🏖️')).toBe('umbrella');
    expect(resolveIconName('🛡️')).toBe('shield');
    expect(resolveIconName('🔁')).toBe('repeat');
    expect(resolveIconName('desconocido', 'target')).toBe('target');
  });

  it('organiza suficientes iconos en todas las categorías del selector', () => {
    expect(PICKABLE_ICONS.length).toBeGreaterThanOrEqual(120);
    expect(ICON_CATEGORIES.length).toBe(9);
    for (const group of ICON_CATEGORIES) {
      expect(PICKABLE_ICONS.some((e) => e.category === group.id)).toBe(true);
    }
  });
});
