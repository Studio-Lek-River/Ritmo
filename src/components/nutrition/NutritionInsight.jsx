import React, { useMemo, useState } from 'react';
import CounterDisplay from '../CounterDisplay';
import NutritionDayDetail from './NutritionDayDetail';
import NutritionDayList from './NutritionDayList';
import { NutrientChart, DayAxis } from './NutrientChart';
import { nutritionByDay } from '../../utils/insights';
import { MACRO_KEYS, nutrientGoal, nutrientColorKey } from '../../utils/nutrition';
import { formatNutrientValue, nutrientLabel } from './nutrientDisplay';

// Gemiddelde per dag over álle dagen van de periode: dezelfde noemer als
// aggregateCounter, zodat kcal in de samenvatting en in de grafiek gelijk is.
// kcal komt rechtstreeks uit die aggregator (`kcalAverage`).
function averagesFor(stats, kcalAverage) {
  const averages = { kcal: kcalAverage };
  for (const key of MACRO_KEYS) {
    averages[key] = stats.length > 0 ? stats.reduce((s, d) => s + d[key], 0) / stats.length : 0;
  }
  return averages;
}

function MeterSwitcher({ mod, visible, focus, onFocus, averages, theme, t }) {
  return (
    <div className="grid gap-1 mb-2" style={{ gridTemplateColumns: `repeat(${visible.length}, minmax(0, 1fr))` }}>
      {visible.map((key) => {
        const goal = nutrientGoal(mod, key);
        return (
          <button
            key={key}
            type="button"
            aria-pressed={key === focus}
            aria-label={t('insight.nutrition.switchChartAria', { name: nutrientLabel(t, key) })}
            onClick={() => onFocus(key)}
            className={`min-w-0 min-h-[44px] flex flex-col items-center rounded-lg p-1 ${
              key === focus ? theme.cardSecondary : theme.hover
            }`}
          >
            <CounterDisplay
              displayStyle="gauge"
              value={averages[key]}
              goal={goal}
              colorKey={nutrientColorKey(mod, key)}
              size={44}
            />
            <b className={`text-sm ${theme.textSecondary}`}>{formatNutrientValue(key, averages[key])}</b>
            <span className={`text-xs ${theme.textMuted}`}>{nutrientLabel(t, key, true)}</span>
          </button>
        );
      })}
    </div>
  );
}

// Inzicht-deel van de Calorieën-kaart in een gekozen stijl (#168):
// meters = één grafiek met wisselen via kleine meters, bars = een grafiek per
// waarde, list = een rij per dag.
export default function NutritionInsight({ mod, days, mode, visible, kcalAverage, theme, darkMode, t }) {
  const stats = useMemo(() => nutritionByDay(mod, days), [mod, days]);
  const averages = useMemo(() => averagesFor(stats, kcalAverage), [stats, kcalAverage]);
  const [selected, setSelected] = useState(null);
  const [focusKey, setFocusKey] = useState(null);

  if (mode === 'list') {
    return (
      <NutritionDayList
        mod={mod}
        visible={visible}
        stats={stats}
        averages={averages}
        theme={theme}
        darkMode={darkMode}
        t={t}
      />
    );
  }

  // Zonder aangetikte dag (of na een periodewissel) is de laatste dag geselecteerd.
  const day = stats.find((s) => s.key === selected) || stats[stats.length - 1];
  const chartKeys = mode === 'bars' ? visible : [visible.includes(focusKey) ? focusKey : visible[0]];
  const chartHeight = mode === 'bars' ? (visible.length > 2 ? 58 : 90) : 150;

  return (
    <div>
      {chartKeys.map((key) => (
        <NutrientChart
          key={key}
          mod={mod}
          nutrient={key}
          stats={stats}
          average={averages[key]}
          height={chartHeight}
          selectedKey={day?.key}
          onSelect={setSelected}
          theme={theme}
          t={t}
        />
      ))}
      <DayAxis stats={stats} theme={theme} />
      {mode === 'meters' && visible.length > 1 && (
        <>
          <MeterSwitcher
            mod={mod}
            visible={visible}
            focus={chartKeys[0]}
            onFocus={setFocusKey}
            averages={averages}
            theme={theme}
            t={t}
          />
          <p className={`text-xs ${theme.textMuted} mb-3`}>{t('insight.nutrition.averageHint')}</p>
        </>
      )}
      <NutritionDayDetail mod={mod} visible={visible} day={day} theme={theme} t={t} />
    </div>
  );
}
