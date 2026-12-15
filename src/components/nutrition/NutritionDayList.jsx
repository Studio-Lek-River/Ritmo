import React, { useState } from 'react';
import CounterEntryRow from '../../modules/CounterEntryRow';
import { MACRO_KEYS, nutrientGoal } from '../../utils/nutrition';
import { formatAmount } from '../../utils/format';
import { formatDayShort } from '../../utils/dates';
import { formatNutrientValue, nutrientColor, nutrientLabel, showsNoMacroInfo } from './nutrientDisplay';

// Bij 90 dagen geen eindeloze pagina: eerst een redelijk aantal rijen, de rest
// achter "toon meer".
const FIRST_PAGE = 14;
const NEXT_PAGE = 30;

// Macro's van één gelogde regel, bevroren uit `source.perUnit` (nooit uit de
// bibliotheek). null als de regel geen macro-info heeft.
function entryMacros(entry, visibleMacros) {
  const quantity = Number(entry.source?.quantity);
  const grams = {};
  let any = false;
  for (const key of MACRO_KEYS) {
    const v = quantity * Number(entry.source?.perUnit?.[key]);
    grams[key] = Number.isFinite(v) ? v : 0;
    if (grams[key] > 0) any = true;
  }
  return any ? visibleMacros.map((key) => ({ key, value: grams[key] })) : null;
}

function DayFoods({ mod, visible, day, theme, darkMode, t }) {
  const visibleMacros = visible.filter((k) => k !== 'kcal');
  if (day.entries.length === 0 && day.kcal <= 0) {
    return <p className={`text-xs ${theme.textMuted}`}>{t('nutrition.overview.nothingLogged')}</p>;
  }
  return (
    <div className="space-y-1">
      {day.entries.map((entry, i) => {
        const macros = visibleMacros.length > 0 ? entryMacros(entry, visibleMacros) : undefined;
        return (
          <div key={entry.id || i}>
            <CounterEntryRow
              entry={entry}
              unit={mod.unit || 'kcal'}
              mod={mod}
              editable={false}
              theme={theme}
              darkMode={darkMode}
            />
            {visibleMacros.length > 0 && (
              <small className={`block px-2 pt-0.5 text-xs ${theme.textMuted}`}>
                {macros
                  ? macros.map((m) => `${nutrientLabel(t, m.key)} ${formatNutrientValue(m.key, m.value)}`).join(' · ')
                  : t('nutrition.overview.noMacroEntry')}
              </small>
            )}
          </div>
        );
      })}
      {showsNoMacroInfo(visible, day.kcalWithoutMacros) && (
        <p className={`text-xs ${theme.textMuted} pt-1`}>
          {t('nutrition.overview.noMacroInfo', { kcal: formatAmount(day.kcalWithoutMacros, 'kcal') })}
        </p>
      )}
    </div>
  );
}

// Stijl C in Inzicht: een rij per dag (nieuwste bovenaan); tikken klapt uit en
// toont wat er gegeten is.
export default function NutritionDayList({ mod, visible, stats, averages, theme, darkMode, t }) {
  const [shown, setShown] = useState(FIRST_PAGE);
  const [openKey, setOpenKey] = useState(null);
  const rows = [...stats].reverse();
  const columns = { gridTemplateColumns: `minmax(0, 1.3fr) ${visible.map(() => 'minmax(0, 1fr)').join(' ')}` };
  const averageValues = visible
    .map((key) => `${nutrientLabel(t, key, true)} ${formatNutrientValue(key, averages[key])}`)
    .join(' · ');

  return (
    <div>
      <div className={`grid gap-1 px-2 pb-1 text-xs ${theme.textMuted}`} style={columns}>
        <span>{t('insight.nutrition.dayHeader')}</span>
        {visible.map((key) => (
          <span key={key} className="flex items-center gap-1 min-w-0">
            <span
              aria-hidden="true"
              className="inline-block w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: nutrientColor(mod, key) }}
            />
            <span className="truncate">{nutrientLabel(t, key, true)}</span>
          </span>
        ))}
      </div>
      <div>
        {rows.slice(0, shown).map((day) => {
          const open = openKey === day.key;
          const hasData = day.entries.length > 0 || day.kcal > 0;
          return (
            <div key={day.key}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenKey(open ? null : day.key)}
                className={`w-full min-h-[44px] grid gap-1 items-center px-2 text-left text-sm rounded-lg ${theme.hover}`}
                style={columns}
              >
                <span className={`${theme.textSecondary} truncate`}>{formatDayShort(day.date)}</span>
                {visible.map((key) => {
                  const goal = nutrientGoal(mod, key);
                  return (
                    <span key={key} className={theme.textSecondary}>
                      {hasData ? Math.round(day[key]) : t('insight.nutrition.noData')}
                      {goal > 0 && hasData && (
                        <span
                          aria-hidden="true"
                          className="block h-[3px] rounded-full mt-0.5"
                          style={{
                            width: `${Math.min(100, (day[key] / goal) * 100)}%`,
                            backgroundColor: nutrientColor(mod, key),
                          }}
                        />
                      )}
                    </span>
                  );
                })}
              </button>
              {open && (
                <div className="px-2 pb-3 pt-1">
                  <DayFoods mod={mod} visible={visible} day={day} theme={theme} darkMode={darkMode} t={t} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {shown < rows.length && (
        <button
          type="button"
          onClick={() => setShown((n) => n + NEXT_PAGE)}
          className={`w-full min-h-[44px] mt-2 rounded-lg text-sm ${theme.cardSecondary} ${theme.textSecondary} ${theme.hover}`}
        >
          {t('insight.nutrition.showMore')}
        </button>
      )}
      <p className={`text-xs ${theme.textMuted} mt-3`}>
        {t('insight.nutrition.averageLine', { values: averageValues })}
      </p>
    </div>
  );
}
