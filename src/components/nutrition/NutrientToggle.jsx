import React from 'react';
import { NUTRIENT_KEYS, toggleVisibleNutrient } from '../../utils/nutrition';
import { nutrientLabel, nutrientColor } from './nutrientDisplay';

// Keuzeknoppen Kcal / Eiwit / Koolhydraten / Vet (#168), gedeeld door de
// Calorieën-kaart en Inzicht. Elke knop is een aan/uit-knop (aria-pressed); de
// laatst actieve kan niet uit. Zonder `onChange` zijn de knoppen uitgeschakeld.
export default function NutrientToggle({ mod, visible, onChange, theme, t }) {
  return (
    <div
      role="group"
      aria-label={t('nutrition.overview.toggleGroupAria')}
      className="flex flex-wrap gap-2 mb-3"
    >
      {NUTRIENT_KEYS.map((key) => {
        const active = visible.includes(key);
        const hex = nutrientColor(mod, key);
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            disabled={!onChange}
            onClick={() => onChange?.(toggleVisibleNutrient(visible, key))}
            className={`min-h-[44px] px-3 rounded-full text-sm font-medium border transition flex items-center gap-2 ${
              active ? theme.textSecondary : `${theme.cardSecondary} ${theme.textMuted}`
            }`}
            style={active
              ? { backgroundColor: `${hex}26`, borderColor: hex }
              : { borderColor: 'transparent' }}
          >
            <span
              aria-hidden="true"
              className="inline-block w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: hex, opacity: active ? 1 : 0.4 }}
            />
            {nutrientLabel(t, key)}
          </button>
        );
      })}
    </div>
  );
}
