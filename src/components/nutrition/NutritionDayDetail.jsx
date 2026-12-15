import React from 'react';
import { nutrientGoal } from '../../utils/nutrition';
import { formatAmount } from '../../utils/format';
import { formatDayShort } from '../../utils/dates';
import { formatNutrientValue, nutrientColor, nutrientLabel, showsNoMacroInfo } from './nutrientDisplay';

// De cijfers van één aangetikte dag in Inzicht (#168).
export default function NutritionDayDetail({ mod, visible, day, theme, t }) {
  if (!day) return null;
  return (
    <div className={`${theme.cardSecondary} rounded-xl p-3`}>
      <b className={`block text-sm ${theme.textSecondary} mb-1`}>
        {formatDayShort(day.date)}
      </b>
      <ul className="space-y-1">
        {visible.map((key) => {
          const goal = nutrientGoal(mod, key);
          const value = goal > 0
            ? `${Math.round(day[key])} / ${formatNutrientValue(key, goal)}`
            : formatNutrientValue(key, day[key]);
          return (
            <li key={key} className={`flex items-center gap-2 text-sm ${theme.textMuted}`}>
              <span
                aria-hidden="true"
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: nutrientColor(mod, key) }}
              />
              {nutrientLabel(t, key)}
              <strong className={`ml-auto ${theme.textSecondary}`}>{value}</strong>
            </li>
          );
        })}
      </ul>
      {showsNoMacroInfo(visible, day.kcalWithoutMacros) && (
        <p className={`text-xs ${theme.textMuted} mt-2`}>
          {t('nutrition.overview.noMacroInfo', { kcal: formatAmount(day.kcalWithoutMacros, 'kcal') })}
        </p>
      )}
    </div>
  );
}
