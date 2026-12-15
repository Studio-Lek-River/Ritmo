import React from 'react';
import { nutrientGoal } from '../../utils/nutrition';
import { formatDayShort, formatDayAxis } from '../../utils/dates';
import { formatNutrientValue, nutrientColor, nutrientLabel } from './nutrientDisplay';

// Staafgrafiek per dag voor één waarde (#168). Elke dag is een knop over de
// volle hoogte (aria-label met dag en waarde), ook bij 90 dagen: de balken zijn
// dan dun, maar de aanraakstrook is zo breed als de ruimte toelaat.
export function NutrientChart({ mod, nutrient, stats, average, height, selectedKey, onSelect, theme, t }) {
  const goal = nutrientGoal(mod, nutrient);
  const hex = nutrientColor(mod, nutrient);
  const max = Math.max(goal * 1.1, ...stats.map((s) => s[nutrient]), 1);
  return (
    <div className="mb-3">
      <h4 className={`flex items-baseline gap-2 text-sm font-medium ${theme.textSecondary} mb-1`}>
        <span aria-hidden="true" className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: hex }} />
        {nutrientLabel(t, nutrient)}
        <span className={`text-xs font-normal ${theme.textMuted} ml-auto`}>
          {t('insight.nutrition.chartAverage', { value: formatNutrientValue(nutrient, average) })}
          {goal > 0 && ` · ${t('insight.nutrition.chartGoal', { value: formatNutrientValue(nutrient, goal) })}`}
        </span>
      </h4>
      <div className="relative flex items-end gap-px" style={{ height }}>
        {stats.map((s) => {
          const value = s[nutrient];
          const selected = s.key === selectedKey;
          const pct = value > 0 ? Math.max(2, (value / max) * 100) : 0;
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={selected}
              aria-label={t('insight.nutrition.dayBarAria', {
                day: formatDayShort(s.date),
                value: formatNutrientValue(nutrient, value),
              })}
              onClick={() => onSelect(s.key)}
              className="flex-1 min-w-0 h-full flex items-end justify-center"
            >
              <span
                className="block w-full max-w-[22px] rounded-sm"
                style={{
                  height: value > 0 ? `${pct}%` : '2px',
                  backgroundColor: hex,
                  opacity: selected ? 1 : (value > 0 ? 0.6 : 0.2),
                }}
              />
            </button>
          );
        })}
        {goal > 0 && (
          <div
            aria-hidden="true"
            className={`absolute left-0 right-0 border-t border-dashed ${theme.border} pointer-events-none`}
            style={{ bottom: `${(goal / max) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

// As met spaarzame datumlabels onder de grafieken: elke dag bij 7 dagen,
// anders ongeveer vijf labels, vanaf vandaag teruggerekend.
export function DayAxis({ stats, theme }) {
  const n = stats.length;
  const step = n <= 7 ? 1 : Math.ceil(n / 5);
  return (
    <div className={`relative h-4 mb-3 text-[10px] ${theme.textMuted}`} aria-hidden="true">
      {stats.map((s, i) => {
        if ((n - 1 - i) % step !== 0) return null;
        const pct = ((i + 0.5) / n) * 100;
        let shift = '-50%';
        if (n > 7 && pct < 8) shift = '0';
        else if (n > 7 && pct > 92) shift = '-100%';
        return (
          <span
            key={s.key}
            className="absolute whitespace-nowrap"
            style={{ left: `${pct}%`, transform: `translateX(${shift})` }}
          >
            {formatDayAxis(s.date, n <= 7)}
          </span>
        );
      })}
    </div>
  );
}
