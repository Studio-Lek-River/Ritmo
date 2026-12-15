import React, { useState } from 'react';
import { OVERVIEW_STYLES, MACRO_KEYS, readOverviewStyle, readMacroGoals, applyNutritionPrefs } from '../../utils/nutrition';
import { parseDecimalInput, formatDecimalInput } from '../../utils/numberInput';
import { nutrientLabel } from './nutrientDisplay';

// Module-instellingen voor het voedingsoverzicht (#168): stijl-keuze en
// optionele dagdoelen voor eiwit, koolhydraten en vet. Alleen zichtbaar met
// voedingsbibliotheek aan. `nutrition` is het bestaande veld van de module;
// elke wijziging geeft het hele veld terug met behoud van de andere
// sleutels (enabled, drinkModuleId, onbekende velden).
//
// De doelvelden houden een eigen tekstconcept bij, zodat typen met een komma
// ("1,") niet wordt teruggezet; elke wijziging wordt direct geparsed, dus een
// Opslaan-klik leest nooit een verouderde waarde. Leeg of ongeldig = doel weg.
export default function NutritionStyleSettings({ nutrition, onChange, theme, t }) {
  const mod = { nutrition };
  const style = readOverviewStyle(mod);
  const [drafts, setDrafts] = useState(() => {
    const goals = readMacroGoals(mod) || {};
    const initial = {};
    for (const key of MACRO_KEYS) initial[key] = goals[key] != null ? formatDecimalInput(goals[key]) : '';
    return initial;
  });

  const setGoalDraft = (key, text) => {
    const nextDrafts = { ...drafts, [key]: text };
    setDrafts(nextDrafts);
    const goals = {};
    for (const k of MACRO_KEYS) {
      const parsed = parseDecimalInput(nextDrafts[k]);
      if (parsed !== null && parsed > 0) goals[k] = parsed;
    }
    onChange(applyNutritionPrefs(nutrition, {
      macroGoals: Object.keys(goals).length > 0 ? goals : undefined,
    }));
  };

  return (
    <div className="space-y-3">
      <div>
        <span className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
          {t('nutrition.overview.settings.styleLabel')}
        </span>
        <div role="group" aria-label={t('nutrition.overview.settings.styleLabel')} className="flex gap-2">
          {OVERVIEW_STYLES.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={style === key}
              onClick={() => onChange(applyNutritionPrefs(nutrition, { overviewStyle: key }))}
              className={`flex-1 min-h-[44px] px-2 rounded-lg text-sm font-medium transition ${
                style === key ? 'bg-blue-500 text-white' : `${theme.card} ${theme.textSecondary} ${theme.hover}`
              }`}
            >
              {t(`nutrition.overview.settings.${key}`)}
            </button>
          ))}
        </div>
        {style === null && (
          <p className={`text-xs ${theme.textSecondary} opacity-70 mt-2`}>
            {t('nutrition.overview.settings.styleNone')}
          </p>
        )}
      </div>
      <div>
        <span className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
          {t('nutrition.overview.settings.goalsLabel')}
        </span>
        <div className="grid grid-cols-3 gap-2">
          {MACRO_KEYS.map((key) => (
            <label key={key} className={`text-xs ${theme.textSecondary} flex flex-col gap-1`}>
              {nutrientLabel(t, key, true)}
              <input
                type="text"
                inputMode="decimal"
                value={drafts[key]}
                onChange={(e) => setGoalDraft(key, e.target.value)}
                placeholder={t('nutrition.overview.settings.goalPlaceholder')}
                aria-label={t('nutrition.overview.settings.goalAria', { name: nutrientLabel(t, key) })}
                className={`w-full min-w-0 px-2 py-2 ${theme.input} border ${theme.border} rounded-lg text-sm`}
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
