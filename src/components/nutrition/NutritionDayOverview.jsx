import React from 'react';
import CounterDisplay from '../CounterDisplay';
import { nutrientGoal, nutrientColorKey } from '../../utils/nutrition';
import { formatNutrientValue, nutrientColor, nutrientLabel, showsNoMacroInfo } from './nutrientDisplay';
import { formatAmount } from '../../utils/format';

// Hoogte/breedte-verhouding per vorm (CounterDisplay): glas/fles/druppel zijn
// 1.25x zo hoog, de plant 1.2x. Alle meters op de kaart delen één vorm, dus
// de vakken krijgen samen dezelfde hoogte en de labels staan netjes op één lijn.
const SHAPE_RATIO = { glass: 1.25, bottle: 1.25, drop: 1.25, plant: 1.2, segments: 0.97 };

// Afmetingen per aantal meters, gemeten op een telefoon van 360px breed
// (~288px binnen de kaart): 1 alleen, 2 naast elkaar, 3 in een rij, 4 als 2x2.
const METER_SIZE = { 1: 120, 2: 104, 3: 84, 4: 104 };
const METER_GRID = {
  1: 'flex justify-center',
  2: 'grid grid-cols-2 gap-2',
  3: 'grid grid-cols-3 gap-1',
  4: 'grid grid-cols-2 gap-x-2 gap-y-4',
};

// Stijl A gebruikt de eigen vorm van de gebruiker; de balk (of niets gekozen)
// wordt een meter, want "balk" is stijl B.
function meterShape(counterDisplay) {
  return !counterDisplay || counterDisplay === 'bar' ? 'gauge' : counterDisplay;
}

function MetersOverview({ mod, visible, stats, theme, t }) {
  const count = visible.length;
  const size = METER_SIZE[count] || METER_SIZE[4];
  const shape = meterShape(mod.counterDisplay);
  const areaHeight = Math.round(size * (SHAPE_RATIO[shape] || 1));
  return (
    <div className={METER_GRID[count] || METER_GRID[4]}>
      {visible.map((key) => {
        const goal = nutrientGoal(mod, key);
        return (
          <div key={key} className="flex flex-col items-center text-center min-w-0">
            <div className="flex items-center justify-center" style={{ height: areaHeight }}>
              <CounterDisplay
                displayStyle={shape}
                value={stats[key]}
                goal={goal}
                colorKey={nutrientColorKey(mod, key)}
                size={size}
              />
            </div>
            <b className={`text-lg leading-tight ${theme.textSecondary}`}>
              {formatNutrientValue(key, stats[key])}
            </b>
            <span className={`text-xs font-medium ${theme.textSecondary}`}>
              {nutrientLabel(t, key, count >= 3)}
            </span>
            <small className={`text-xs ${theme.textMuted}`}>
              {goal > 0
                ? t('nutrition.overview.ofGoal', { goal: formatNutrientValue(key, goal) })
                : t('nutrition.overview.noGoal')}
            </small>
          </div>
        );
      })}
    </div>
  );
}

function BarsOverview({ mod, visible, stats, theme, t }) {
  return (
    <div className="space-y-3">
      {visible.map((key) => {
        const goal = nutrientGoal(mod, key);
        const pct = goal > 0 ? Math.min(100, (stats[key] / goal) * 100) : 0;
        const value = goal > 0
          ? `${Math.round(stats[key])} / ${formatNutrientValue(key, goal)}`
          : formatNutrientValue(key, stats[key]);
        return (
          <div key={key}>
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className={`text-sm ${theme.textMuted}`}>{nutrientLabel(t, key)}</span>
              <b className={`${key === 'kcal' ? 'text-2xl' : 'text-base'} ${theme.textSecondary}`}>{value}</b>
            </div>
            {goal > 0 && (
              <div className={`w-full ${theme.progressBg} rounded-full h-2 overflow-hidden`}>
                <div
                  className="h-2 rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: nutrientColor(mod, key) }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function listRemainder(key, value, goal, t) {
  if (goal <= 0) return null;
  if (value >= goal) return t('nutrition.overview.goalReached');
  return t('nutrition.overview.remaining', { value: formatNutrientValue(key, goal - value) });
}

function ListOverview({ mod, visible, stats, theme, t }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {visible.map((key, i) => {
        const goal = nutrientGoal(mod, key);
        const spansTwo = visible.length % 2 === 1 && i === 0;
        return (
          <div
            key={key}
            className={`rounded-lg p-3 ${theme.card} ${spansTwo ? 'col-span-2' : ''}`}
          >
            <span className={`flex items-center gap-1.5 text-sm ${theme.textMuted}`}>
              <span
                aria-hidden="true"
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: nutrientColor(mod, key) }}
              />
              {nutrientLabel(t, key)}
            </span>
            <b className={`block text-xl ${theme.textSecondary}`}>{formatNutrientValue(key, stats[key])}</b>
            <span className={`text-xs ${theme.textMuted}`}>{listRemainder(key, stats[key], goal, t)}</span>
          </div>
        );
      })}
    </div>
  );
}

const OVERVIEWS = { meters: MetersOverview, bars: BarsOverview, list: ListOverview };

// Hoofdblok van de Calorieën-kaart in een gekozen stijl (#168). `stats` komt
// uit nutritionByDay voor de geopende dag, dezelfde berekening als Inzicht.
export default function NutritionDayOverview({ mod, mode, visible, stats, theme, t }) {
  const Overview = OVERVIEWS[mode] || MetersOverview;
  return (
    <div>
      <Overview mod={mod} visible={visible} stats={stats} theme={theme} t={t} />
      {showsNoMacroInfo(visible, stats.kcalWithoutMacros) && (
        <p className={`text-xs ${theme.textMuted} mt-3`}>
          {t('nutrition.overview.noMacroInfo', { kcal: formatAmount(stats.kcalWithoutMacros, 'kcal') })}
        </p>
      )}
    </div>
  );
}
