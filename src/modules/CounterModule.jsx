import React, { useState, useMemo } from 'react';
import { Sparkles, AlertCircle, Settings } from 'lucide-react';
import { formatAmount } from '../utils/format';
import ReminderBanner from '../components/ReminderBanner';
import CounterDisplay from '../components/CounterDisplay';
import CounterEntryRow from './CounterEntryRow';
import CounterNutritionPanel from './CounterNutritionPanel';
import CounterDrinkSection from './CounterDrinkSection';
import { getColorClasses } from '../utils/colors';
import NutrientToggle from '../components/nutrition/NutrientToggle';
import NutritionDayOverview from '../components/nutrition/NutritionDayOverview';
import { nutritionByDay } from '../utils/insights';
import { nutritionEnabled, resolveNutritionView } from '../utils/nutrition';
import { useTranslation, resolveModuleName } from '../i18n/useTranslation';
import { useUndoToast } from '../hooks/useUndoToast';

export default function CounterModule({
  module: mod,
  Icon,
  data,
  weekDates,
  history,
  today,
  // Al opgeloste drinkteller ({ id, name }) of null als er geen koppeling is
  // (#143). Bewust géén modulelijst: het paneel hoeft alleen te weten of en
  // waarheen de ml gaan.
  drinkTarget = null,
  // Volledig bundel van de gekoppelde drinkteller (#151), of null zonder
  // koppeling: { module, name, data, onAddEntry, onRemoveEntry,
  // onSetEntryAmount }, al gebonden aan drinkModule.id door App.jsx. Anders
  // dan drinkTarget (alleen id/naam, voor het loggen vanuit de bibliotheek)
  // draagt dit bundel genoeg om de drinkteller ín deze kaart te renderen —
  // zonder deze prop rendert CounterModule exact zoals voorheen.
  drink = null,
  editable = true,
  onIncrementCounter,
  onResetCounter,
  onAddEntry,
  onRemoveEntry,
  onSetEntryAmount,
  onLogNutrition,
  onSetEntryQuantity,
  onDismissReminder,
  // Bewaarde keuze voor het voedingsoverzicht (#168); optioneel, zonder
  // handler zijn de keuzeknoppen uitgeschakeld.
  onSetNutritionPrefs,
  onEdit,
  theme,
  darkMode,
}) {
  const { t } = useTranslation();
  const showUndoToast = useUndoToast();
  const name = resolveModuleName(mod, t);
  const Glyph = Icon || Sparkles;
  const colorClass = `text-${mod.color}-500`;
  const unit = mod.unit || 'minutes';
  const dailyGoal = mod.dailyGoal ?? 0;
  const presets = mod.presets || [];
  const categoriesEnabled = !!mod.categoriesEnabled;
  const categories = mod.categories || [];
  const total = data?.total ?? data?.minutes ?? 0;
  const entries = data?.entries || [];
  const useEntries = categoriesEnabled || unit !== 'minutes';

  const isMinutesLegacyMode = unit === 'minutes' && !categoriesEnabled;

  // === Minutes-only path: behoudt de oude Timer-UX 1:1 ===
  if (isMinutesLegacyMode) {
    const goalMinutes = dailyGoal || 120;
    const weekMinutes = (weekDates || []).reduce((sum, date) => {
      return sum + (history?.[date]?.moduleData?.[mod.id]?.total || history?.[date]?.moduleData?.[mod.id]?.minutes || 0);
    }, 0);
    const weekMax = mod.weeklyMax ?? mod.weeklyMaxMinutes;
    const weekHours = (weekMinutes / 60).toFixed(1);
    const weekPct = weekMax ? Math.min((weekMinutes / weekMax) * 100, 100) : 0;
    const minutesPresets = presets.length > 0 ? presets : [15, 30, 45, 60];

    return (
      <div className={`${theme.card} rounded-2xl p-5 shadow-sm mb-4`}>
        <div className="flex items-center gap-2 mb-4">
          <Glyph className={`w-5 h-5 ${colorClass}`} />
          <h2 className={`font-semibold ${theme.textSecondary}`}>{name}</h2>
          {onEdit && (
            <button
              onClick={onEdit}
              className={`ml-auto p-1.5 ${theme.hover} rounded-lg ${theme.textMuted} transition`}
              title={t('modules.settingsTitle')}
              aria-label={t('modules.settingsAria', { name })}
            >
              <Settings className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className={`${darkMode ? `bg-${mod.color}-900/30` : `bg-${mod.color}-50`} rounded-xl p-4 mb-3`}>
          <div className={`text-3xl font-bold ${darkMode ? `text-${mod.color}-300` : `text-${mod.color}-600`} mb-1`}>
            {t('modules.counterMinutesValue', { value: (total / 60).toFixed(1) })}
          </div>
          <p className={`text-xs ${darkMode ? `text-${mod.color}-400` : `text-${mod.color}-500`}`}>
            {t('modules.counterMinutesGoal', { goal: (goalMinutes / 60).toFixed(1) })}
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-3">
          {minutesPresets.slice(0, 4).map(min => (
            <button
              key={min}
              onClick={() => onIncrementCounter(min)}
              disabled={!editable}
              className={`py-2 ${darkMode ? `bg-${mod.color}-900/30 hover:bg-${mod.color}-900/50 text-${mod.color}-300` : `bg-${mod.color}-50 hover:bg-${mod.color}-100 text-${mod.color}-700`} rounded-lg text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              +{min}m
            </button>
          ))}
        </div>
        {editable && (
          <button
            onClick={() => {
              const result = onResetCounter?.();
              showUndoToast(t('toast.counterReset'), () => result?.undo?.());
            }}
            className={`w-full py-2 ${theme.cardSecondary} ${theme.hover} ${theme.textMuted} rounded-lg text-sm transition`}
          >
            {t('modules.counterResetToday')}
          </button>
        )}

        {weekMax && (
          <div className={`mt-4 pt-4 border-t ${theme.border}`}>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-sm font-medium ${theme.textSecondary}`}>{t('modules.counterThisWeek')}</span>
              <span className={`text-sm font-bold ${weekMinutes >= weekMax ? 'text-red-500' : weekMinutes >= weekMax * 0.83 ? 'text-amber-500' : 'text-green-600'}`}>
                {t('modules.counterWeekTotal', { week: weekHours, max: (weekMax / 60).toFixed(0) })}
              </span>
            </div>
            <div className={`w-full ${theme.progressBg} rounded-full h-2`}>
              <div
                className={`h-2 rounded-full transition-all duration-700 ${
                  weekPct >= 100 ? 'bg-red-500' : weekPct >= 83 ? 'bg-amber-500' : 'bg-green-500'
                }`}
                style={{ width: `${weekPct}%` }}
              />
            </div>
            {weekMinutes >= weekMax && (
              <div className={`flex items-start gap-2 mt-3 p-2 ${darkMode ? 'bg-red-900/30' : 'bg-red-50'} rounded-lg`}>
                <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                <p className={`text-xs ${darkMode ? 'text-red-300' : 'text-red-700'}`}>{t('modules.counterWeekLimitReached')}</p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // === Counter-modus (drinken, lezen, etc.) ===
  return (
    <CounterUI
      mod={mod}
      Glyph={Glyph}
      colorClass={colorClass}
      unit={unit}
      dailyGoal={dailyGoal}
      presets={presets}
      categoriesEnabled={categoriesEnabled}
      categories={categories}
      total={total}
      entries={entries}
      useEntries={useEntries}
      data={data}
      today={today}
      drinkTarget={drinkTarget}
      drink={drink}
      editable={editable}
      onIncrementCounter={onIncrementCounter}
      onAddEntry={onAddEntry}
      onRemoveEntry={onRemoveEntry}
      onSetEntryAmount={onSetEntryAmount}
      onLogNutrition={onLogNutrition}
      onSetEntryQuantity={onSetEntryQuantity}
      onDismissReminder={onDismissReminder}
      onSetNutritionPrefs={onSetNutritionPrefs}
      onEdit={onEdit}
      theme={theme}
      darkMode={darkMode}
    />
  );
}

function CounterUI({
  mod,
  Glyph,
  colorClass,
  unit,
  dailyGoal,
  presets,
  categoriesEnabled,
  categories,
  total,
  entries,
  useEntries,
  data,
  today,
  drinkTarget = null,
  drink = null,
  editable = true,
  onIncrementCounter,
  onAddEntry,
  onRemoveEntry,
  onSetEntryAmount,
  onLogNutrition,
  onSetEntryQuantity,
  onDismissReminder,
  onSetNutritionPrefs,
  onEdit,
  theme,
  darkMode,
}) {
  const { t } = useTranslation();
  const name = resolveModuleName(mod, t);
  const initialCategory = categoriesEnabled && categories.length ? categories[0] : null;
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [manualAmount, setManualAmount] = useState('');
  const [manualCategory, setManualCategory] = useState(initialCategory);
  // #151: eenheid van het handmatige invoerveld op een samengevoegde kaart
  // (kcal/ml); standaard kcal, zoals de spec vraagt. Betekenisloos zonder
  // `drink` (dan bestaat de select niet en blijft dit ongebruikt).
  const [manualUnit, setManualUnit] = useState('kcal');
  // Categoriekeuze van de gekoppelde drinkteller, apart van de categorieën
  // van deze module zelf — stuurt zowel de presets in CounterDrinkSection als
  // een handmatige ml-invoer hieronder.
  const drinkCategories = drink?.module?.categoriesEnabled ? (drink.module.categories || []) : [];
  const [drinkCategory, setDrinkCategory] = useState(drinkCategories.length ? drinkCategories[0] : null);

  const pct = dailyGoal > 0 ? Math.min(100, (total / dailyGoal) * 100) : 0;
  const reachedGoal = dailyGoal > 0 && total >= dailyGoal;
  const display = mod.counterDisplay ?? 'bar';

  // #168: voedingsoverzicht. 'legacy' = de bestaande hero hieronder; anders
  // vervangt een stijl (meters/balken/daglijst) die hero. De cijfers van de
  // geopende dag komen uit dezelfde nutritionByDay als Inzicht.
  const nutritionView = resolveNutritionView(mod);
  const dayStats = useMemo(() => {
    if (nutritionView.mode === 'legacy') return null;
    return nutritionByDay(mod, [{ key: 'day', date: null, dayData: { moduleData: { [mod.id]: data } } }])[0];
  }, [nutritionView.mode, mod, data]);

  const showReminder = useMemo(() => {
    if (!categoriesEnabled || categories.length === 0) return false;
    const hasUncategorized = (entries || []).some(e => !e.category);
    return hasUncategorized && data?.reminderShownDate !== today;
  }, [categoriesEnabled, categories, entries, data, today]);

  const handleAdd = (amount, category) => {
    if (!amount || amount <= 0) return;
    if (useEntries) {
      onAddEntry(amount, category || null);
    } else {
      onIncrementCounter(amount);
    }
  };

  const submitManual = () => {
    const parsed = parseFloat(manualAmount);
    if (!parsed || parsed <= 0) return;
    // #151: op een samengevoegde kaart bepaalt de eenheid-select welke
    // teller de invoer ontvangt — ml gaat naar de drinkteller (dezelfde
    // onAddEntry als de presets in CounterDrinkSection), kcal blijft het
    // bestaande pad.
    if (drink && manualUnit === 'ml') {
      drink.onAddEntry(parsed, drinkCategory);
    } else {
      handleAdd(parsed, manualCategory);
    }
    setManualAmount('');
  };

  const goalLabel = dailyGoal > 0
    ? `${formatAmount(total, unit)} / ${formatAmount(dailyGoal, unit)}`
    : formatAmount(total, unit);

  const barColor = reachedGoal
    ? 'bg-green-500'
    : darkMode ? `bg-${mod.color}-400` : `bg-${mod.color}-500`;

  let goalTextClass;
  if (reachedGoal) {
    goalTextClass = darkMode ? 'text-green-300' : 'text-green-600';
  } else {
    goalTextClass = darkMode ? `text-${mod.color}-300` : `text-${mod.color}-600`;
  }

  // #151: zonder `drink` blijft dit exact de oude regel-lijst (entries van
  // deze module, elk met de eigen handlers) — de bron van de "geen
  // gedragswijziging zonder drink-prop"-garantie. Mét `drink` voegt een
  // gesorteerde samenvoeging de ml-regels van de gekoppelde drinkteller toe.
  // De ml-kant van een gekoppelde voedingsregel (`linkedTo.moduleId ===
  // mod.id`) blijft buiten de lijst: die is al zichtbaar als suffix op zijn
  // kcal-regel (CounterEntryRow, showDrinkSuffix) en zou anders dubbel tellen.
  const ownRows = entries.map(entry => ({
    entry, rowMod: mod, rowUnit: unit,
    onRemoveEntry, onSetAmount: onSetEntryAmount, onSetQuantity: onSetEntryQuantity,
    showDrinkSuffix: !!drink,
  }));
  const drinkRows = drink
    ? (drink.data?.entries || [])
      .filter(entry => entry.linkedTo?.moduleId !== mod.id)
      .map(entry => ({
        entry, rowMod: drink.module, rowUnit: drink.module.unit || 'ml',
        onRemoveEntry: drink.onRemoveEntry, onSetAmount: drink.onSetEntryAmount, onSetQuantity: undefined,
        showDrinkSuffix: false,
      }))
    : [];
  const rows = drink
    ? [...ownRows, ...drinkRows].sort((a, b) => (a.entry.time || '').localeCompare(b.entry.time || ''))
    : ownRows;

  return (
    <div className={`${theme.card} rounded-2xl p-5 shadow-sm mb-4`}>
      <div className="flex items-center gap-2 mb-4">
        <Glyph className={`w-5 h-5 ${colorClass}`} />
        <h2 className={`font-semibold ${theme.textSecondary}`}>{name}</h2>
        {onEdit && (
          <button
            onClick={onEdit}
            className={`ml-auto p-1.5 ${theme.hover} rounded-lg ${theme.textMuted} transition`}
            title={t('modules.settingsTitle')}
            aria-label={t('modules.settingsAria', { name })}
          >
            <Settings className="w-4 h-4" />
          </button>
        )}
      </div>

      {nutritionEnabled(mod) && (
        <NutrientToggle
          mod={mod}
          visible={nutritionView.visible}
          onChange={onSetNutritionPrefs
            ? (next) => onSetNutritionPrefs({ visibleNutrients: next })
            : undefined}
          theme={theme}
          t={t}
        />
      )}

      {dayStats && (
        <div className={`${darkMode ? `bg-${mod.color}-900/30` : `bg-${mod.color}-50`} rounded-xl p-4 mb-3`}>
          <NutritionDayOverview
            mod={mod}
            mode={nutritionView.mode}
            visible={nutritionView.visible}
            stats={dayStats}
            theme={theme}
            t={t}
          />
        </div>
      )}

      {!dayStats && (
      <div className={`${darkMode ? `bg-${mod.color}-900/30` : `bg-${mod.color}-50`} rounded-xl p-4 mb-3`}>
        <div className="flex items-center gap-2 mb-2">
          <div className={`text-2xl font-bold ${goalTextClass}`}>
            {goalLabel}
          </div>
          {display !== 'bar' && reachedGoal && (
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getColorClasses(mod.color).pillBg} ${getColorClasses(mod.color).pillText}`}>
              {t('modules.counterGoalReached')}
            </span>
          )}
        </div>
        {display === 'bar' ? (
          <div className={`w-full ${theme.progressBg} rounded-full h-2 overflow-hidden`}>
            <div
              className={`h-2 rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        ) : (
          <div className="flex justify-center">
            <CounterDisplay
              displayStyle={display}
              value={total}
              goal={dailyGoal}
              colorKey={mod.color}
            />
          </div>
        )}
      </div>
      )}

      {drink && (
        <CounterDrinkSection
          drink={drink}
          activeCategory={drinkCategory}
          onCategoryChange={setDrinkCategory}
          editable={editable}
          theme={theme}
          darkMode={darkMode}
        />
      )}

      {showReminder && (
        <ReminderBanner
          message={t('modules.counterCategoryHint')}
          onDismiss={onDismissReminder}
        />
      )}

      {categoriesEnabled && categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {categories.map(cat => {
            const active = cat === activeCategory;
            return (
              <button
                key={cat}
                onClick={() => {
                  setActiveCategory(cat);
                  setManualCategory(cat);
                }}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  active
                    ? `bg-${mod.color}-500 text-white`
                    : `${theme.cardSecondary} ${theme.textSecondary} ${theme.hover}`
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {nutritionEnabled(mod) && editable && useEntries && (
        <CounterNutritionPanel
          colorKey={mod.color}
          drinkTarget={drinkTarget}
          theme={theme}
          onLog={(log) => onLogNutrition?.(log, activeCategory)}
        />
      )}

      {presets.length > 0 && (
        <div className={`grid gap-2 mb-3 ${presets.length <= 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
          {presets.map((amount, i) => (
            <button
              key={`${amount}-${i}`}
              onClick={() => handleAdd(amount, activeCategory)}
              disabled={!editable}
              className={`py-2 ${darkMode ? `bg-${mod.color}-900/30 hover:bg-${mod.color}-900/50 text-${mod.color}-300` : `bg-${mod.color}-50 hover:bg-${mod.color}-100 text-${mod.color}-700`} rounded-lg text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              + {formatAmount(amount, unit)}
            </button>
          ))}
        </div>
      )}

      {editable && (
        <div className="flex gap-2 mb-3">
          <input
            type="number"
            inputMode="decimal"
            value={manualAmount}
            onChange={(e) => setManualAmount(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submitManual()}
            placeholder={t('modules.counterAmountPlaceholder', { unit })}
            className={`flex-1 min-w-0 px-3 py-2 ${theme.input} rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-${mod.color}-300`}
          />
          {drink && (
            <select
              value={manualUnit}
              onChange={(e) => setManualUnit(e.target.value)}
              aria-label={t('nutrition.drink.unitSelectAria')}
              className={`px-2 py-2 ${theme.input} rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-${mod.color}-300`}
            >
              <option value="kcal">{t('modules.units.kcal')}</option>
              <option value="ml">{t('modules.units.ml')}</option>
            </select>
          )}
          {categoriesEnabled && categories.length > 0 && (
            <select
              value={manualCategory ?? ''}
              onChange={(e) => setManualCategory(e.target.value || null)}
              className={`px-2 py-2 ${theme.input} rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-${mod.color}-300`}
            >
              <option value="">{t('modules.counterCategoryNone')}</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          )}
          <button
            onClick={submitManual}
            className={`px-3 py-2 bg-${mod.color}-500 hover:bg-${mod.color}-600 text-white rounded-lg text-sm font-medium transition`}
          >
            {t('common.add')}
          </button>
        </div>
      )}

      {useEntries && rows.length > 0 && (
        <div className={`pt-3 mt-2 border-t ${theme.border} space-y-1`}>
          {[...rows].reverse().map(row => (
            <CounterEntryRow
              key={row.entry.id}
              entry={row.entry}
              unit={row.rowUnit}
              mod={row.rowMod}
              editable={editable}
              onRemoveEntry={row.onRemoveEntry}
              onSetAmount={row.onSetAmount}
              onSetQuantity={row.onSetQuantity}
              showDrinkSuffix={row.showDrinkSuffix}
              theme={theme}
              darkMode={darkMode}
            />
          ))}
        </div>
      )}
    </div>
  );
}
