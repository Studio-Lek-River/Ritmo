import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Sun, Moon, Plus, Trash2, Sparkles, Settings, BookOpen, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, X, Repeat, GripVertical, Eye, EyeOff, GraduationCap, HelpCircle, ArrowUpDown, SlidersHorizontal, BedDouble, Check, BarChart3,
} from 'lucide-react';
import './storage';
import { isSyncEnabled } from './sync/supabase';
import { onAuthChange, getCurrentUser } from './sync/auth';
import { pullUserData } from './sync/userDataStorage';
import { useSyncReady } from './hooks/useSyncReady';
import SyncConflictDialog from './components/SyncConflictDialog';
import ProjectsModule from './modules/ProjectsModule';
import CounterModule from './modules/CounterModule';
import SleepModule from './modules/SleepModule';
import ProjectsView from './views/ProjectsView';
import CollectionsView from './views/CollectionsView';
import HealthView from './views/HealthView';
import { MedFormModal } from './views/MedicationView';
import HouseholdView from './views/HouseholdView';
import TodayView from './views/TodayView';
import InsightView from './views/InsightView';
import ProductivitySuiteView from './views/ProductivitySuiteView';
import OnboardingView from './views/OnboardingView';
import SplashScreen from './components/SplashScreen';
import RitmoLogo from './components/RitmoLogo';
import TabBar from './components/TabBar';
import DesktopShell from './components/DesktopShell';
import IsDesktopContext from './context/IsDesktopContext';
import useIsDesktop from './hooks/useIsDesktop';
import ErrorBoundary from './components/ErrorBoundary';
import HelpOverlay from './components/help/HelpOverlay';
import InstallGuide from './components/help/InstallGuide';
import NutritionGuide from './components/help/NutritionGuide';
import BackupSection from './components/BackupSection';
import CalendarCleanupSection from './components/CalendarCleanupSection';
import AuthSection from './components/auth/AuthSection';
import SyncStatusRow from './components/SyncStatusRow';
import ConnectionsSection, { ERROR_KEYS } from './components/ConnectionsSection';
import OAuthReturn from './components/OAuthReturn';
import useConnections from './hooks/useConnections';
import useOutlookEvents from './hooks/useOutlookEvents';
import useTrelloCards from './hooks/useTrelloCards';
import useGithubIssues from './hooks/useGithubIssues';
import { externalBlocksForDay } from './utils/outlookEvents';
import { clearAgendaCache } from './utils/agendaCache';
import { buildCalendarBlocks, buildWritePayload } from './utils/calendarWrite';
import { DEFAULT_CALENDAR_WRITE_PREFS, activeCalendarDestinations, getCalendarWritePrefs } from './utils/calendarWritePrefs';
import { readCalendarWriteLog, recordCalendarWrite, recordCalendarWrites, clearCalendarWriteLog } from './utils/calendarWriteLog';
import { writeOutlookDay, startOutlookConnect, CONNECTIONS_ENABLED } from './sync/connections';
import { buildPlannerReturnTo, parseReturnTo } from './utils/oauthReturn';
import { readAgendaSelection, writeAgendaSelection, clearAgendaSelection, pruneSelection } from './utils/agendaSelection';
import { readTrelloBoardPrefs, writeTrelloBoardPrefs, clearTrelloBoardPrefs, includedBoardPairs } from './utils/trelloBoardPrefs';
import { clearTrelloCache } from './utils/trelloCache';
import { buildTrelloModules, TRELLO_CARD_ID_PREFIX } from './utils/trelloModules';
import { readGithubRepoPrefs, writeGithubRepoPrefs, clearGithubRepoPrefs, includedRepoIds } from './utils/githubRepoPrefs';
import { clearGithubCache } from './utils/githubCache';
import { updateCheckDone, subscribeUpdateStatus, markStartupDone } from './utils/swUpdate';
import { buildGithubModules, GITHUB_ISSUE_ID_PREFIX } from './utils/githubModules';
import { DEFAULT_SOURCE_PREFS, getSourcePref } from './utils/sourcePrefs';
import { applyItemOverrides, clearOverridesWithPrefix, collectHiddenItems, getSourceItemPref, isSourceItemId, withItemOverride } from './utils/sourceItemPrefs';
import { DEFAULT_PRIORITY } from './utils/dayTimeline';
import { isStandalone, isIOS, onPromptAvailableChange, triggerInstallPrompt } from './utils/install';
import FeedbackForm from './components/help/FeedbackForm';
import TimeInput from './components/TimeInput';
import DurationInput from './components/DurationInput';
import DagdeelSelect from './components/DagdeelSelect';
import ChecklistModule from './modules/ChecklistModule';
import CelebrationOverlay from './components/CelebrationOverlay';
import ConfirmDialog from './components/ConfirmDialog';
import HealthTour from './components/tour/HealthTour';
import { buildTourSteps, buildFilledMap } from './utils/tourSteps';
import { CELEBRATION_ANIMATIONS, CONFETTI_CONFIG, buildConfetti } from './utils/celebrations';
import { migrateModuleConfig, migrateDayModuleData, migrateSettings } from './utils/migrate';
import { useTranslation, resolveModuleName } from './i18n/useTranslation';
import { logEvent, removeEvent, generateTagId, generateTagGroupId } from './utils/collections';
import {
  logInjection,
  removeInjectionById,
  updateInjectionPosition,
  normalizeInjectionEvent,
  makeInjectionId,
  zoneFor,
  injectableMeds,
  INJECTION_ZONES,
} from './utils/bodymap';
import { FREQUENCY_LABEL_KEYS } from './utils/medication';
import { scheduleEntryMed } from './utils/injectionSchedule';
import { ScheduleEntryFormModal } from './views/InjectionScheduleView';
import { BodymapModuleCard } from './views/BodymapView';
import { ToastProvider } from './hooks/useToast';
import { useUndoToast } from './hooks/useUndoToast';
import Toast from './components/Toast';
import { formatAmount, formatDuration } from './utils/format';
import { MODULE_PRESETS } from './utils/presets';
import { getTypeOptions, COUNTER_UNITS } from './utils/moduleSchema';
import { genId } from './utils/genId';
import { moveById, reorderById } from './utils/reorder';
import { applyModulePreset } from './utils/applyModulePreset';
import { MEASUREMENT_UNITS, unitSymbol, createMetric } from './utils/measurements';
import { ICON_OPTIONS } from './utils/icons';
import { isHealthModule } from './utils/healthModules';
import { instantiateMetric } from './utils/metricLibrary';
import MetricLibraryModal from './components/MetricLibraryModal';
import { NutritionLibraryProvider } from './context/NutritionLibraryContext';
import NutritionLibraryPanel from './components/nutrition/NutritionLibraryPanel';
import { nutritionEnabled, defaultModuleNutrition, drinkModuleCandidates, resolveDrinkModule, mergedDrinkModuleIds, applyNutritionPrefs } from './utils/nutrition';
import NutritionStyleSettings from './components/nutrition/NutritionStyleSettings';
import { createEntry, addEntry, setEntryAmount, applyEntryWrites, applyEntryRemovals, applyEntryRestores, applyEntryUpdates } from './utils/counterEntries';
import {
  fmtDateKey, parseDateKey, addDays, sameDay, startOfWeek,
  isEditable, isFuture, isToday as isTodayDate,
  WEEKDAY_KEYS, shortWeekdayLabelsMondayFirst, weekdayLabelLong,
} from './utils/dates';
import { goalsForNight, isOnTarget } from './utils/sleep';
import { DEFAULT_BLOCK_MINUTES, buildDayTimeline } from './utils/dayTimeline';
import { planWithProvider, PLANNER_PROVIDERS } from './utils/planProviders';
import { readPlannerProvider, writePlannerProvider, DEFAULT_PLANNER_PROVIDER } from './utils/plannerProvider';
import { isDesktopPlatform } from './utils/platform';
import { subgoalKey, taskKey, virtualTaskId, parseVirtualTaskId, parseItemKey, moduleItemKey, moduleBlockKey } from './utils/itemKeys';
import {
  buildDayCellBackground, moduleStatusForDay, isDayFullyComplete,
  normalizeChecklistItemData, isChecklistItemComplete,
  canCountInStreak,
} from './utils/dayProgress';
import { getColorHex, COLOR_OPTIONS } from './utils/colors';
import ChecklistInsightCard from './components/insight/ChecklistInsightCard';
import { buildDaysWithActive } from './utils/insights';
import CounterDisplay, { DISPLAY_STYLE_KEYS } from './components/CounterDisplay';
import { DEFAULT_MODULES, instantiateDefaults, ensureStandardModules } from './utils/defaultModules';
import { playSound } from './utils/sound';

// De drie standen voor "Deel mijn dag in" (S05). Instelling, geen vaste
// keuze (principe 2): `propose` is de minst ingrijpende default. Volgt het
// `.map()`-patroon voor de segmented control in SettingsModal.
const PLAN_MODE_OPTIONS = [
  { id: 'propose', labelKey: 'settings.planModePropose' },
  { id: 'concept', labelKey: 'settings.planModeConcept' },
  { id: 'direct', labelKey: 'settings.planModeDirect' },
];

// Vertaalsleutel per provider-id, gekoppeld aan de bron van waarheid
// PLANNER_PROVIDERS (planProviders/index.js) zodat `desktopOnly` maar op één
// plek staat: 'local' (Ollama) is alleen zichtbaar en kiesbaar op desktop
// (AC3), SettingsModal filtert daar zelf op.
const PLANNER_PROVIDER_LABEL_KEYS = {
  heuristic: 'settings.planProviderHeuristic',
  local: 'settings.planProviderLocal',
  server: 'settings.planProviderServer',
};
const PLANNER_PROVIDER_OPTIONS = PLANNER_PROVIDERS.map((p) => ({
  id: p.id,
  labelKey: PLANNER_PROVIDER_LABEL_KEYS[p.id] || p.id,
  desktopOnly: !!p.desktopOnly,
}));

// Neutrale S06-default voor de dag-indeler-voorkeuren: energie per dagdeel
// 'neutral', geen diepwerk-vensters, geen rustbuffer — identiek aan S05-
// gedrag (principe 2: geen opgelegde verandering zonder actie van de
// gebruiker in het Voorkeuren-paneel).
const DEFAULT_PLAN_PREFS = {
  energy: { ochtend: 'neutral', middag: 'neutral', avond: 'neutral' },
  deepWorkWindows: [],
  rest: 'none',
};

// Dag-einde voor de indeler; spiegelt WeekView's HOUR_END (die module
// exporteert 'm niet). Dag-start komt per aanroep uit de slaap-wake of deze
// fallback (zie handleShareDay).
const PLAN_DAY_END = '22:00';
const PLAN_DAY_START_FALLBACK = '08:00';

// Minimale tijd tussen twee ophalingen bij terugkeer naar het tabblad
// (issue #145). Kort genoeg om na het wisselen van apparaat actueel te zijn,
// lang genoeg om heen-en-weer klikken niet in verzoeken om te zetten.
const PULL_THROTTLE_MS = 60_000;

// Fouten die bij "Zet hele week in agenda" (S12a, deel B) de hele week
// raken (Ontwerpbeslissing 5): zeven keer dezelfde fout produceren is
// zinloos, en bij een scope-upgrade wil je meteen de reconnect-toast zien.
// `ms_rate_limit` hoort hier expliciet bij: Graph rate-limit per mailbox, niet
// per dag, dus doorgaan met de resterende dagen verergert alleen de backoff.
// `unauthenticated` en `server_config` zijn om dezelfde reden weekbreed: die
// hangen niet van de dag af en falen bij elke volgende poging opnieuw.
// Alle andere codes (partial, tag_unsupported, ms_error, ...) zijn
// dag-specifiek en stoppen de week niet — die worden aan het eind
// geaggregeerd gemeld.
const WEEK_WRITE_STOP_CODES = [
  'scope_upgrade_required',
  'not_connected',
  'token_refresh_failed',
  'ms_auth',
  'ms_rate_limit',
  'unauthenticated',
  'server_config',
];

// Canonieke serialisatie van een dag-blob, gebruikt als basislijn om te
// bepalen of de dag-opslag écht iets te schrijven heeft (issue #145). Dezelfde
// vorm als wat naar `day:<datum>` gaat, dus een ongewijzigde dag serialiseert
// exact gelijk aan wat net is geladen — inclusief de lege dag (geen record).
function serializeDayBaseline(data) {
  return JSON.stringify({
    moduleData: data?.moduleData || {},
    customTasks: data?.customTasks || [],
    skippedRecurring: data?.skippedRecurring || [],
  });
}

// Leest en parseert de `returnTo`-parameter van een Outlook-OAuth-terugkeer
// (S12a, deel A) vóór de eerste render. Puur behalve de `window.location`-
// lezing zelf; de parsing (`parseReturnTo`, utils/oauthReturn.js) is puur en
// levert `null` op bij een ontbrekende of niet-passende waarde, waarna de
// aanroeper terugvalt op de default-view (AC5). Wordt alleen aangeroepen
// binnen lazy `useState`-initializers, nooit via een effect — anders flitst
// eerst de Vandaag-view voorbij.
function readOAuthReturn() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return parseReturnTo(params.get('returnTo'));
}

export default function Ritmo() {
  const { t, language, languageSetting, setLanguage } = useTranslation();
  const [view, setView] = useState(() => readOAuthReturn()?.view || 'today');
  const [initialPlannerDateKey] = useState(() => readOAuthReturn()?.dateKey || null);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [selectedCollectionId, setSelectedCollectionId] = useState(null);
  const [activeDate, setActiveDate] = useState(new Date());
  const todayKey = fmtDateKey(new Date());
  const activeDateKey = fmtDateKey(activeDate);
  const today = todayKey;
  const editable = isEditable(activeDate);
  const skipNextSaveRef = useRef(false);
  // Laatst opgeslagen (of geladen) serialisatie van de dagblob. Het
  // save-effect vergelijkt hiermee vóórdat het schrijft, zodat een ongewijzigd
  // geladen dag — inclusief een dag zonder record — geen schrijfactie
  // veroorzaakt (issue #145, AC3).
  const dayBaselineRef = useRef(null);
  // Zelfde patroon als skipNextSaveRef, maar voor de instellingen-opslag:
  // voorkomt dat het inladen van settings ze meteen weer met een verse
  // sync-stempel terugschrijft (zie issue #145).
  const skipNextSettingsSaveRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [splashDone, setSplashDone] = useState(false);
  // De splash blijft staan tot de versiecheck klaar is, zodat een nieuwe versie
  // nog binnen de openingsanimatie geïnstalleerd kan worden (zie utils/swUpdate).
  const [updateChecked, setUpdateChecked] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [uiStyle, setUiStyle] = useState('strak');
  const [showSettings, setShowSettings] = useState(false);
  const [openSettingsToHelp, setOpenSettingsToHelp] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState(null);
  const [editingModule, setEditingModule] = useState(null);
  const [hasOnboarded, setHasOnboarded] = useState(true);
  const [modules, setModules] = useState(() => instantiateDefaults(DEFAULT_MODULES));
  const [moduleData, setModuleData] = useState({}); // per-module daily state
  const [history, setHistory] = useState({});
  const [customTasks, setCustomTasks] = useState([]);
  // Terugkerende taken die de gebruiker op de actieve dag heeft weggeklikt
  // (V03). Per dag bijgehouden in de dag-blob (skippedRecurring, naast
  // moduleData/customTasks), zodat een skip van vandaag morgen niet
  // doorwerkt. Ontbrekende key = lege lijst, geen migratie nodig.
  const [skippedRecurring, setSkippedRecurring] = useState([]);
  const [recurringTasks, setRecurringTasks] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [newTaskTime, setNewTaskTime] = useState('');
  const [streakSettings, setStreakSettings] = useState({});
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolume] = useState(80);
  const [goldenBorderEnabled, setGoldenBorderEnabled] = useState(true);
  const [appMode, setAppMode] = useState('standard');
  const [planMode, setPlanMode] = useState('propose');
  const [planPrefs, setPlanPrefs] = useState(DEFAULT_PLAN_PREFS);
  const [sourcePrefs, setSourcePrefs] = useState(DEFAULT_SOURCE_PREFS);
  // Bestemming voor "Zet in agenda" (S12): welke Outlook-agenda('s) de write
  // vult. Gesynct via settings, zelfde plek/patroon als sourcePrefs
  // hierboven — zie utils/calendarWritePrefs.js voor de default en de
  // read-time-merge.
  const [calendarWritePrefs, setCalendarWritePrefs] = useState(DEFAULT_CALENDAR_WRITE_PREFS);
  // Prioriteit-chipkleuren (S03b): eigen settings-key naast `sourcePrefs`,
  // zelfde read-time-merge-patroon (zie utils/priorityPrefs.js) — een lege
  // `{}` is een geldige startwaarde, `getPriorityColor` vult ontbrekende
  // niveaus zelf aan met de default, dus geen migratie nodig.
  const [priorityPrefs, setPriorityPrefs] = useState({});
  // Duur en tijd die de gebruiker zet op een item van een gekoppelde bron
  // (Trello-kaart, GitHub-issue). Die items zijn afgeleid en dragen zelf geen
  // gebruikerswaarden, dus dit is hun enige opslag — zie utils/sourceItemPrefs.js
  // (inclusief waarom deze map wél in settings mag terwijl de bron-cache dat
  // niet doet). Lege `{}` is een geldige startwaarde, geen migratie nodig.
  const [sourceItemPrefs, setSourceItemPrefs] = useState({});
  // Heeft de gebruiker de Outlook-agenda al eens laten zien? Sinds S07d een
  // gepersisteerde setting (zie de Outlook-agenda-sectie verderop voor het
  // gedrag). Staat hier bij de andere settings-state omdat de save-effect
  // hieronder hem in zijn dependency-array leest: die array wordt tijdens de
  // render geëvalueerd, dus de declaratie moet eraan voorafgaan.
  const [agendaShown, setAgendaShown] = useState(false);
  // Ephemere uitkomst van "Deel mijn dag in" (propose/concept-standen). Nooit
  // gepersisteerd — alleen bij expliciete acceptatie schrijft een handler via
  // de bestaande moveItemToDay/setTaskTime. Shape: { dateKey, mode, items }.
  const [pendingPlan, setPendingPlan] = useState(null);
  const isDesktop = useIsDesktop();
  const [onboardingProfile, setOnboardingProfile] = useState('full');
  const [hasUsedSwipe, setHasUsedSwipe] = useState(false);
  const [hasDismissedInstallBanner, setHasDismissedInstallBanner] = useState(false);
  const [hasSeenHealthTour, setHasSeenHealthTour] = useState(false);
  const [tourActive, setTourActive] = useState(false);
  const [tourCollapsed, setTourCollapsed] = useState(false);
  const [tourWelcome, setTourWelcome] = useState(false);
  const [tourFocusId, setTourFocusId] = useState(null);
  const [confetti, setConfetti] = useState([]);
  const [celebrationMsg, setCelebrationMsg] = useState(null);
  const [celebrationOverlay, setCelebrationOverlay] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [pendingConflicts, setPendingConflicts] = useState(null);
  // Ophaal-poort (issue #145): true totdat de eerste cloud-ophaal is geweest
  // (of de timeout viel), zodat de dag- en instellingen-opslag niet vóór die
  // tijd een verse lokale stempel zetten die de cloudrij zou overschrijven.
  const { ready: syncReady } = useSyncReady();
  const conflictResolverRef = useRef(null);

  const previousCompletionRef = useRef(null);
  const prevModuleStatusRef = useRef({});

  useEffect(() => {
    const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    setDarkMode(isDark);
  }, []);

  // Zet het thema op <html>, zodat de CSS-variabele token-laag (index.css)
  // de juiste oppervlakte-kleuren kiest. De look is altijd Monday
  // (data-style is niet meer instelbaar); alleen dark/light varieert nog.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    root.setAttribute('data-style', 'monday');
  }, [darkMode]);

  // Stabiele referentie: het openingsscherm gebruikt onDone als dependency van
  // zijn timer, dus een nieuwe functie per render zou die telkens herstarten.
  const handleSplashDone = useCallback(() => {
    markStartupDone();
    setSplashDone(true);
  }, []);

  // Versiecheck tijdens de openingsanimatie
  useEffect(() => {
    updateCheckDone.then(() => setUpdateChecked(true));
    return subscribeUpdateStatus(() => setUpdating(true));
  }, []);

  // Auth state
  useEffect(() => {
    if (!isSyncEnabled()) return;

    getCurrentUser().then(user => setCurrentUser(user));
    const unsub = onAuthChange(user => setCurrentUser(user));
    return unsub;
  }, []);

  const loadFromStorage = useCallback(async () => {
    let loadedModules = null;
    const todayKeyForLoad = fmtDateKey(new Date());

    try {
      const settingsResult = await window.storage.get('settings');
      if (settingsResult?.value) {
        const settings = migrateSettings(JSON.parse(settingsResult.value));
        if (settings.modules) {
          loadedModules = settings.modules.map(migrateModuleConfig);
        }
        if (settings.darkMode !== undefined) setDarkMode(settings.darkMode);
        if (settings.uiStyle !== undefined) setUiStyle(settings.uiStyle);
        if (settings.recurringTasks) setRecurringTasks(settings.recurringTasks);
        if (settings.streakSettings) setStreakSettings(settings.streakSettings);
        if (settings.soundEnabled !== undefined) setSoundEnabled(settings.soundEnabled);
        if (settings.soundVolume !== undefined) setSoundVolume(settings.soundVolume);
        if (settings.goldenBorderEnabled !== undefined) setGoldenBorderEnabled(settings.goldenBorderEnabled);
        if (settings.appMode !== undefined) setAppMode(settings.appMode);
        if (settings.planMode !== undefined) setPlanMode(settings.planMode);
        if (settings.planPrefs !== undefined) setPlanPrefs(settings.planPrefs);
        if (settings.sourcePrefs !== undefined) setSourcePrefs(settings.sourcePrefs);
        if (settings.calendarWritePrefs !== undefined) setCalendarWritePrefs(settings.calendarWritePrefs);
        if (settings.priorityPrefs !== undefined) setPriorityPrefs(settings.priorityPrefs);
        if (settings.sourceItemPrefs !== undefined) setSourceItemPrefs(settings.sourceItemPrefs);
        if (settings.agendaShown !== undefined) setAgendaShown(settings.agendaShown);
        if (settings.onboardingProfile !== undefined) setOnboardingProfile(settings.onboardingProfile);
        if (settings.hasUsedSwipe !== undefined) setHasUsedSwipe(settings.hasUsedSwipe);
        if (settings.hasDismissedInstallBanner !== undefined) setHasDismissedInstallBanner(settings.hasDismissedInstallBanner);
        if (settings.hasSeenHealthTour !== undefined) setHasSeenHealthTour(settings.hasSeenHealthTour);
        if (loadedModules) setModules(loadedModules);
        if (settings.hasOnboarded !== undefined) setHasOnboarded(settings.hasOnboarded);
        // Er is echt een settings-record geladen: de eerstvolgende
        // save-effect-run is een echo van dit laden, geen gebruikerswijziging.
        skipNextSettingsSaveRef.current = true;
      } else {
        setHasOnboarded(false);
      }
    } catch {
      setHasOnboarded(false);
    }

    const migrateDayData = (raw) => {
      if (!raw?.moduleData || !loadedModules) return raw;
      const migrated = {};
      for (const [id, md] of Object.entries(raw.moduleData)) {
        const cfg = loadedModules.find(m => m.id === id);
        migrated[id] = migrateDayModuleData(md, cfg);
      }
      return { ...raw, moduleData: migrated };
    };

    try {
      const result = await window.storage.get(`day:${todayKeyForLoad}`);
      if (result?.value) {
        const data = migrateDayData(JSON.parse(result.value));
        setModuleData(data.moduleData || {});
        setCustomTasks(data.customTasks || []);
        setSkippedRecurring(data.skippedRecurring || []);
        skipNextSaveRef.current = true;
        dayBaselineRef.current = serializeDayBaseline(data);
      } else {
        // Geen record voor vandaag (bv. vers apparaat): de basislijn is de
        // lege dag, zodat er pas geschreven wordt zodra de gebruiker echt
        // iets toevoegt — niet doordat de ophaal nog moet komen (AC3).
        dayBaselineRef.current = serializeDayBaseline({});
      }
    } catch (e) {}

    try {
      const keys = await window.storage.list('day:');
      if (keys?.keys) {
        const allHistory = {};
        for (const key of keys.keys) {
          try {
            const r = await window.storage.get(key);
            if (r?.value) {
              const date = key.replace('day:', '');
              allHistory[date] = migrateDayData(JSON.parse(r.value));
            }
          } catch {}
        }
        setHistory(allHistory);
      }
    } catch {}

    setLoading(false);
  }, []);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  const userId = currentUser?.id;
  const pullingRef = useRef(false);
  const lastPullAtRef = useRef(0);

  // Haalt de cloudgegevens op en laadt de app opnieuw als er daadwerkelijk iets
  // is binnengekomen. Draait bij het openen én bij terugkeer naar het tabblad
  // (zie het effect hieronder), vandaar de eigen callback in plaats van code in
  // het effect zelf.
  const runPull = useCallback(async () => {
    if (!isSyncEnabled() || !userId) return;
    if (pullingRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    pullingRef.current = true;
    try {
      const result = await pullUserData(userId, (conflicts) =>
        new Promise((resolve) => {
          conflictResolverRef.current = resolve;
          setPendingConflicts(conflicts);
        }),
      );
      lastPullAtRef.current = Date.now();
      if (result.pulled > 0 || result.conflicts > 0) {
        skipNextSaveRef.current = true;
        await loadFromStorage();
      }
    } finally {
      pullingRef.current = false;
    }
  }, [userId, loadFromStorage]);

  useEffect(() => {
    runPull();
  }, [runPull]);

  // Een tabblad dat de hele dag openstaat haalde nooit meer op, dus wat je
  // intussen op je telefoon logde bleef onzichtbaar (issue #145). Terugkeren
  // naar het tabblad haalt opnieuw op, hooguit eens per minuut zodat wisselen
  // tussen tabbladen geen stroom aan verzoeken wordt.
  useEffect(() => {
    if (!isSyncEnabled() || !userId) return;
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastPullAtRef.current < PULL_THROTTLE_MS) return;
      runPull();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [userId, runPull]);

  const handleResolveConflict = useCallback((choice) => {
    const resolver = conflictResolverRef.current;
    conflictResolverRef.current = null;
    setPendingConflicts(null);
    resolver?.(choice);
  }, []);

  // When the active date changes, swap in that day's data from history.
  // Suppresses the immediately-following save effect to avoid writing the
  // previous day's state to the new day's storage key.
  useEffect(() => {
    if (loading) return;
    const data = history[activeDateKey] || {};
    skipNextSaveRef.current = true;
    setModuleData(data.moduleData || {});
    setCustomTasks(data.customTasks || []);
    setSkippedRecurring(data.skippedRecurring || []);
    dayBaselineRef.current = serializeDayBaseline(data);
    prevModuleStatusRef.current = {};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDateKey, loading]);

  // Save day data
  useEffect(() => {
    if (loading) return;
    if (!editable) return;
    // Wacht op de eerste cloud-ophaal (issue #145) vóórdat skipNextSaveRef
    // wordt geconsumeerd — anders is de skip hieronder al "opgesoupeerd"
    // terwijl de poort nog dicht zit, en schrijft de volgende render alsnog.
    if (!syncReady) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    const dayData = { moduleData, customTasks, skippedRecurring };
    const serialized = serializeDayBaseline(dayData);
    // Geen wijziging t.o.v. de basislijn: niets te schrijven. Voorkomt dat het
    // openen van de app op een apparaat zonder lokale data van vandaag een
    // léég dag-record naar de cloud stuurt en zo gelogde taken van een ander
    // apparaat overschrijft (issue #145, AC3).
    if (serialized === dayBaselineRef.current) return;
    const saveData = async () => {
      try {
        await window.storage.set(`day:${activeDateKey}`, serialized);
        dayBaselineRef.current = serialized;
        setHistory(prev => ({ ...prev, [activeDateKey]: dayData }));
      } catch (e) {
        console.error('Save failed', e);
      }
    };
    saveData();
  }, [moduleData, customTasks, skippedRecurring, loading, activeDateKey, editable, syncReady]);

  // Save settings
  useEffect(() => {
    if (loading) return;
    // Zelfde poort als de dag-opslag hierboven.
    if (!syncReady) return;
    if (skipNextSettingsSaveRef.current) {
      skipNextSettingsSaveRef.current = false;
      return;
    }
    const saveSettings = async () => {
      try {
        await window.storage.set('settings', JSON.stringify({
          darkMode,
          uiStyle,
          recurringTasks,
          streakSettings,
          soundEnabled,
          soundVolume,
          goldenBorderEnabled,
          appMode,
          planMode,
          planPrefs,
          sourcePrefs,
          calendarWritePrefs,
          priorityPrefs,
          sourceItemPrefs,
          agendaShown,
          onboardingProfile,
          hasUsedSwipe,
          hasDismissedInstallBanner,
          hasSeenHealthTour,
          modules,
          hasOnboarded,
          language: languageSetting,
        }));
      } catch {}
    };
    saveSettings();
  }, [darkMode, uiStyle, recurringTasks, streakSettings, soundEnabled, soundVolume, goldenBorderEnabled, appMode, planMode, planPrefs, sourcePrefs, calendarWritePrefs, priorityPrefs, sourceItemPrefs, agendaShown, onboardingProfile, hasUsedSwipe, hasDismissedInstallBanner, hasSeenHealthTour, modules, hasOnboarded, languageSetting, loading, syncReady]);

  // Health-modus toont alleen een deel van de tabs; als de gebruiker naar
  // Health wisselt terwijl een verborgen tab actief is, val terug op Vandaag.
  useEffect(() => {
    const allowed = ['today', 'insight', 'household'];
    if (appMode === 'health' && !allowed.includes(view)) setView('today');
  }, [appMode, view]);

  // De Productivity Suite Dag-view toont/schrijft altijd de échte vandaag,
  // nooit de dag die de gebruiker via DayNavigator op Vandaag aan het bekijken
  // was (activeDate is globale state en reset niet vanzelf bij view-wissel).
  // Guard voorkomt een render-loop: alleen setten als het nog niet vandaag is.
  useEffect(() => {
    if (view === 'productivity' && activeDateKey !== todayKey) setActiveDate(new Date());
  }, [view, activeDateKey, todayKey]);

  // De rondleiding hoort alleen in gezondheidsmodus met minstens één
  // gezondheidsmodule. Zet hij aan buiten die context (mode gewisseld, laatste
  // module verwijderd, of gestart zonder modules), sluit dan stil af zodat er
  // nooit later een ongevraagd paneel opduikt.
  useEffect(() => {
    if (!tourActive) return;
    if (appMode !== 'health' || buildTourSteps(modules).length === 0) {
      setTourActive(false);
    }
  }, [tourActive, appMode, modules]);

  const consumeTourFocus = useCallback(() => setTourFocusId(null), []);

  // Recurring tasks. Only inject into today's task list, never into a
  // historical day the user is just viewing.
  useEffect(() => {
    if (loading) return;
    if (activeDateKey !== todayKey) return;
    const dayOfWeek = new Date().getDay();
    const todayDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

    recurringTasks.forEach(rt => {
      if (rt.days.includes(todayDay)) {
        // "Bestaat al" of "vandaag weggeklikt" (V03): skippedRecurring wordt
        // net als customTasks bewust buiten de deps gehouden, zie de
        // eslint-disable hieronder.
        const existsToday = customTasks.some(t => t.recurringId === rt.id)
          || skippedRecurring.includes(rt.id);
        if (!existsToday) {
          setCustomTasks(prev => [...prev, {
            id: genId('task'),
            recurringId: rt.id,
            text: rt.text,
            done: false,
            ...(rt.time ? { time: rt.time } : {}),
            ...(rt.duration ? { duration: rt.duration } : {}),
            ...(rt.window ? { window: rt.window } : {}),
            ...(rt.autoPlan ? { autoPlan: rt.autoPlan } : {}),
            ...(rt.deepWork ? { deepWork: rt.deepWork } : {}),
          }]);
        }
      }
    });
    // customTasks en skippedRecurring blijven bewust buiten deze deps, om
    // dezelfde reden als de bestaande customTasks-uitzondering: dit effect
    // hoeft niet opnieuw te draaien bij elke toggle/afvink/wegklik-actie op
    // zichzelf, alleen wanneer er een nieuwe dag is of de terugkerende taken
    // zelf wijzigen. Draait het effect om zo'n reden, dan leest de closure
    // gewoon de actuele customTasks/skippedRecurring van dat moment, dus een
    // skip blijft correct staan (V03-acceptatiecriterium 3).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, recurringTasks, activeDateKey, todayKey]);

  const sfx = useCallback((name) => {
    playSound(name, { enabled: soundEnabled, volume: soundVolume });
  }, [soundEnabled, soundVolume]);

  const triggerCelebration = (message) => {
    setConfetti(buildConfetti());
    setCelebrationMsg(message);
    setTimeout(() => setConfetti([]), CONFETTI_CONFIG.fadeOutMs);
    setTimeout(() => setCelebrationMsg(null), CONFETTI_CONFIG.messageFadeMs);
  };

  // Counter-modules met celebration aan tonen een Lottie-overlay i.p.v. de
  // confetti-toast — eenmalig per dag, gemarkeerd via celebrationShown in
  // dayData. Andere counters en de "alles voltooid"-celebratie houden de toast.
  const tryCounterCelebration = (mod, message) => {
    const cel = mod?.celebration;
    const alreadyShown = moduleData[mod.id]?.celebrationShown === true;
    if (cel?.enabled && cel.mode === 'overlay' && !alreadyShown) {
      setCelebrationOverlay({ moduleId: mod.id, animationId: cel.animation });
      updateModuleData(mod.id, prev => ({ ...prev, celebrationShown: true }));
    } else {
      triggerCelebration(message);
    }
  };

  // Check overall completion
  useEffect(() => {
    if (loading) return;
    const enabledModules = modules.filter(m => m.enabled && canCountInStreak(m.type));
    const totalItems = enabledModules.reduce((sum, m) => {
      if (m.type === 'checklist') return sum + m.items.length;
      if (m.type === 'choice') return sum + 1;
      if (m.type === 'counter') return sum + 1;
      return sum;
    }, 0);
    
    const completed = enabledModules.reduce((sum, m) => {
      const data = moduleData[m.id] || {};
      if (m.type === 'checklist') {
        return sum + m.items.filter(i => isChecklistItemComplete(i, data[i.id])).length;
      }
      if (m.type === 'choice') {
        return sum + (data.completed ? 1 : 0);
      }
      if (m.type === 'counter') {
        const goal = m.dailyGoal ?? m.dailyGoalMinutes ?? 0;
        const tot = data.total ?? data.minutes ?? 0;
        return sum + (goal > 0 && tot >= goal ? 1 : 0);
      }
      return sum;
    }, 0);

    if (previousCompletionRef.current !== null && totalItems > 0) {
      if (completed === totalItems && previousCompletionRef.current < totalItems) {
        triggerCelebration(t('today.allModulesCompleted'));
      }
    }
    previousCompletionRef.current = completed;
  }, [moduleData, modules, loading]);

  useEffect(() => {
    if (loading) return;
    const dayData = { moduleData };
    modules.forEach(mod => {
      if (!mod.enabled) return;
      if (mod.type === 'tasks' || mod.type === 'projects') return;
      const newStatus = moduleStatusForDay(mod, dayData, activeDate);
      const prevStatus = prevModuleStatusRef.current[mod.id];
      if (prevStatus !== undefined && prevStatus !== 'full' && newStatus === 'full') {
        setTimeout(() => sfx('chime'), 80);
      }
      prevModuleStatusRef.current[mod.id] = newStatus;
    });
  }, [moduleData, modules, loading, sfx, activeDate]);

  // Module helpers
  const updateModuleData = (moduleId, updater) => {
    setModuleData(prev => ({
      ...prev,
      [moduleId]: typeof updater === 'function' 
        ? updater(prev[moduleId] || {})
        : updater
    }));
  };

  const toggleChecklistItem = (moduleId, itemId) => {
    const mod = modules.find(m => m.id === moduleId);
    const item = mod?.items?.find(i => i.id === itemId);
    const wasComplete = isChecklistItemComplete(item || { id: itemId }, moduleData[moduleId]?.[itemId]);
    updateModuleData(moduleId, prev => {
      const data = normalizeChecklistItemData(prev[itemId]);
      return { ...prev, [itemId]: { ...data, checked: !data.checked } };
    });
    if (!wasComplete) sfx('tick');
  };

  const incrementChecklistProgress = (moduleId, itemId, delta) => {
    const mod = modules.find(m => m.id === moduleId);
    const item = mod?.items?.find(i => i.id === itemId);
    const wasComplete = isChecklistItemComplete(item || { id: itemId }, moduleData[moduleId]?.[itemId]);
    let nowComplete = wasComplete;
    updateModuleData(moduleId, prev => {
      const data = normalizeChecklistItemData(prev[itemId]);
      const next = Math.max(0, (data.progress || 0) + delta);
      const merged = { ...data, progress: next };
      nowComplete = item?.target ? next >= item.target : !!data.checked;
      return { ...prev, [itemId]: merged };
    });
    if (!wasComplete && nowComplete) sfx('tick');
  };

  const setChecklistItemNote = (moduleId, itemId, note) => {
    updateModuleData(moduleId, prev => {
      const data = normalizeChecklistItemData(prev[itemId]);
      return { ...prev, [itemId]: { ...data, note } };
    });
  };

  const toggleChoice = (moduleId) => {
    const willBeCompleted = !moduleData[moduleId]?.completed;
    updateModuleData(moduleId, prev => ({
      ...prev,
      completed: !prev.completed
    }));
    if (willBeCompleted) sfx('pop');
  };

  const setChoiceOption = (moduleId, optionId) => {
    const prev = moduleData[moduleId] || {};
    const willDeselect = prev.selectedOption === optionId && prev.completed;
    updateModuleData(moduleId, p => {
      if (p.selectedOption === optionId && p.completed) {
        return { ...p, completed: false, selectedOption: null };
      }
      return { ...p, selectedOption: optionId, completed: true };
    });
    if (!willDeselect) sfx('pop');
  };

  // Voedingsoverzicht (#168): zichtbare waarden, stijl en macrodoelen zijn één
  // bewaarde voorkeur op de module, gedeeld door de Calorieën-kaart en Inzicht.
  // Bewust een instelling en geen dagdata: dit gaat via setModules en nooit
  // via updateModuleData, dus ook op een eerdere of read-only dag veilig en
  // zonder day:*-write. Alleen met voedingsbibliotheek aan.
  const setNutritionPrefs = (moduleId, patch) => {
    setModules(prev => prev.map(m => (
      m.id === moduleId && nutritionEnabled(m)
        ? { ...m, nutrition: applyNutritionPrefs(m.nutrition, patch) }
        : m
    )));
  };

  // Bron-handler voor het afvinken van een project-subgoal ("projecttaak") vanuit
  // de Productivity Suite Dag-view. Zelfde mutatie-patroon als ProjectsView's
  // lokale toggleSubgoal, hier op App-niveau zodat de Dag-view (die meerdere
  // projectmodules tegelijk toont) er ook bij kan.
  const toggleProjectSubgoal = (projectId, subjectId, goalId) => {
    setModules(prev => prev.map(m => {
      if (m.id !== projectId) return m;
      return {
        ...m,
        subjects: (m.subjects || []).map(s => s.id !== subjectId ? s : {
          ...s,
          subgoals: (s.subgoals || []).map(g => g.id !== goalId ? g : { ...g, completed: !g.completed }),
        }),
      };
    }));
    updateModuleData(projectId, prev => ({ ...prev, touchedToday: true }));
  };

  // Zet de Kanban-status van een project-subgoal ("projecttaak"). Houdt
  // `completed` consistent met de bestaande toggle (Today/Dag-view): `klaar`
  // zet `completed = true`, elke andere kolom zet het weer op false.
  const setSubgoalStatus = (projectId, subjectId, goalId, status) => {
    setModules(prev => prev.map(m => {
      if (m.id !== projectId) return m;
      return {
        ...m,
        subjects: (m.subjects || []).map(s => s.id !== subjectId ? s : {
          ...s,
          subgoals: (s.subgoals || []).map(g => g.id !== goalId ? g : {
            ...g,
            status,
            completed: status === 'klaar',
          }),
        }),
      };
    }));
    updateModuleData(projectId, prev => ({ ...prev, touchedToday: true }));
  };

  // Verwijdert een project-subgoal ("projecttaak"), gebruikt door de Kanban-
  // verwijderknop (V11, #134). Analoog aan deleteTask/restoreTask (V04)
  // hierboven, maar op subgoal-niveau: deleteSubgoal wist alleen, de
  // aanroeper (KanbanView, via buildTaskBoard) snapshot het goal-object
  // eerst en geeft het bij undo terug aan restoreSubgoal.
  const deleteSubgoal = (projectId, subjectId, goalId) => {
    setModules(prev => prev.map(m => {
      if (m.id !== projectId) return m;
      return {
        ...m,
        subjects: (m.subjects || []).map(s => s.id !== subjectId ? s : {
          ...s,
          subgoals: (s.subgoals || []).filter(g => g.id !== goalId),
        }),
      };
    }));
  };

  // Herstel-logica voor deleteSubgoal hierboven. Idempotent: als het subgoal
  // er (bijvoorbeeld door een dubbele undo-klik) al weer staat, gebeurt er
  // niets.
  const restoreSubgoal = (projectId, subjectId, goal) => {
    if (!goal) return;
    setModules(prev => prev.map(m => {
      if (m.id !== projectId) return m;
      return {
        ...m,
        subjects: (m.subjects || []).map(s => s.id !== subjectId ? s : {
          ...s,
          subgoals: (s.subgoals || []).some(g => g.id === goal.id)
            ? s.subgoals
            : [...(s.subgoals || []), goal],
        }),
      };
    }));
  };

  // Tekst/label wijzigen van een project-subgoal ("projecttaak") vanuit
  // Kanban (V11, #134). Zelfde patroon als ProjectsView's lokale
  // renameSubgoal (V06), hier op App-niveau zodat Kanban (dat meerdere
  // projectmodules tegelijk toont) er ook bij kan. Lege tekst genegeerd.
  const renameSubgoal = (projectId, subjectId, goalId, label) => {
    const trimmed = (label || '').trim();
    if (!trimmed) return;
    setModules(prev => prev.map(m => {
      if (m.id !== projectId) return m;
      return {
        ...m,
        subjects: (m.subjects || []).map(s => s.id !== subjectId ? s : {
          ...s,
          subgoals: (s.subgoals || []).map(g => g.id !== goalId ? g : { ...g, label: trimmed }),
        }),
      };
    }));
  };

  // Zet de duur van een project-subgoal ("projecttaak") vanuit de takenpool.
  // Zelfde mutatie-patroon als ProjectsView's lokale setSubgoalDuration, hier
  // op App-niveau zodat de Planner (die meerdere projectmodules tegelijk toont)
  // er ook bij kan — zie toggleProjectSubgoal hierboven. Geen `touchedToday`:
  // een duur bijstellen is geen voortgang op het project (zelfde keuze als
  // ProjectsView's setSubgoalTime). `String(g.id)` omdat de aanroeper zijn
  // goalId uit een item-key haalt (altijd een string), terwijl een opgeslagen
  // id een getal kan zijn — zie moveItemToDay.
  const setSubgoalDuration = (projectId, subjectId, goalId, duration) => {
    setModules(prev => prev.map(m => {
      if (m.id !== projectId) return m;
      return {
        ...m,
        subjects: (m.subjects || []).map(s => s.id !== subjectId ? s : {
          ...s,
          subgoals: (s.subgoals || []).map(g => String(g.id) !== String(goalId) ? g : {
            ...g,
            duration: duration || undefined,
          }),
        }),
      };
    }));
  };

  // Voegt een nieuw project-subgoal ("projecttaak") toe aan een bestaand project,
  // gebruikt door het kaart-toevoegveld in de Planner (Kanban). Nieuwe subgoals
  // hebben geen status/completed en belanden zo via deriveTaskStatus in Te doen.
  // `extra` (duration/window/autoPlan) is optioneel en wordt weggelaten als
  // leeg; de Kanban-kaartvorm zelf blijft ongewijzigd (geen UI voor deze
  // velden daar), maar de creator kan ze al dragen zoals de andere bronnen.
  const addProjectSubgoal = (projectId, subjectId, label, extra = {}) => {
    const trimmed = (label || '').trim();
    if (!trimmed) return;
    const { duration, window, autoPlan, deepWork } = extra;
    setModules(prev => prev.map(m => {
      if (m.id !== projectId) return m;
      return {
        ...m,
        subjects: (m.subjects || []).map(s => s.id !== subjectId ? s : {
          ...s,
          subgoals: [...(s.subgoals || []), {
            id: Date.now(),
            label: trimmed,
            completed: false,
            ...(duration ? { duration } : {}),
            ...(window ? { window } : {}),
            ...(autoPlan ? { autoPlan } : {}),
            ...(deepWork ? { deepWork } : {}),
          }],
        }),
      };
    }));
  };

  // Terug naar de Standaard-app: vul eerst de ontbrekende standaard-modules aan
  // (een health-geonboarde gebruiker heeft er nog geen), daarna de modus. Niet-
  // destructief: health-modules en -data blijven staan. Voor een gebruiker die de
  // defaults al heeft is de aanvulling een no-op.
  const switchToStandard = () => {
    setModules(prev => ensureStandardModules(prev));
    setAppMode('standard');
  };

  const incrementCounter = (moduleId, amount) => {
    const mod = modules.find(m => m.id === moduleId);
    const currentTotal = moduleData[moduleId]?.total ?? moduleData[moduleId]?.minutes ?? 0;
    const newTotal = currentTotal + amount;
    const goal = mod?.dailyGoal ?? mod?.dailyGoalMinutes ?? 0;

    updateModuleData(moduleId, prev => ({
      ...prev,
      total: newTotal,
      minutes: newTotal,
    }));

    sfx('tick');

    if (mod && goal > 0 && currentTotal < goal && newTotal >= goal) {
      tryCounterCelebration(mod, t('today.goalReached', { name: resolveModuleName(mod, t) }));
    }
  };

  // V10 (#133): snapshot moduleData van vóór de reset en retourneer een
  // { undo } paar zodat CounterModule na "Reset vandaag" een undo-toast kan
  // tonen die total/minutes/entries van vandaag exact herstelt.
  const resetCounter = (moduleId) => {
    const snapshot = moduleData[moduleId];
    updateModuleData(moduleId, prev => ({
      ...prev,
      total: 0,
      minutes: 0,
      entries: [],
    }));
    const undo = () => {
      updateModuleData(moduleId, () => ({ ...snapshot }));
    };
    return { undo };
  };

  const addCounterEntry = (moduleId, amount, category) => {
    if (!amount || amount <= 0) return;
    const mod = modules.find(m => m.id === moduleId);
    const goal = mod?.dailyGoal ?? 0;
    const entry = createEntry({ amount, category: category ?? null });

    let crossedGoal = false;
    updateModuleData(moduleId, prev => {
      const { next, crossed } = addEntry(prev, entry, goal);
      crossedGoal = crossed;
      return next;
    });

    sfx('tick');

    if (crossedGoal && mod) {
      tryCounterCelebration(mod, t('today.goalReached', { name: resolveModuleName(mod, t) }));
    }
  };

  // V10 (#133): retourneert een { entry, undo } paar zodat CounterModule een
  // undo-toast kan tonen. undo zet de invoer terug (analoog aan
  // removeMedIntake hierboven) en telt het bedrag weer bij total/minutes op.
  //
  // #143: symmetrisch voor een gekoppelde voedingsregel. Verwijderen aan de
  // calorieënkant (`source.drinkEntry`) haalt ook de ml weg, en verwijderen
  // aan de drinkkant (`linkedTo`) haalt ook de kcal weg — beide in één
  // setModuleData-call, en één undo herstelt beide totalen. Bestaat de
  // tegenhanger niet meer, dan verdwijnt gewoon de gevonden kant (`pair`
  // blijft null en de rij toont de gewone toast).
  const removeCounterEntry = (moduleId, entryId) => {
    // De rij die de gebruiker aantikte is per definitie de rij die net
    // gerenderd is, dus `moduleData` uit de render-closure is hier de juiste
    // bron — en anders dan de state-updater is hij synchroon beschikbaar,
    // wat nodig is omdat de toast van `pair` afhangt.
    const removedEntry = (moduleData[moduleId]?.entries || []).find(e => e.id === entryId) ?? null;
    const counterpart = removedEntry?.source?.drinkEntry || removedEntry?.linkedTo || null;
    const partnerEntry = counterpart?.moduleId && counterpart?.entryId
      ? (moduleData[counterpart.moduleId]?.entries || []).find(e => e.id === counterpart.entryId) ?? null
      : null;

    const targets = [{ moduleId, entryId }];
    if (counterpart?.moduleId && counterpart?.entryId) {
      targets.push({ moduleId: counterpart.moduleId, entryId: counterpart.entryId });
    }

    let removedRows = [];
    setModuleData(prev => {
      const { next, removed } = applyEntryRemovals(prev, targets);
      removedRows = removed;
      return next;
    });
    const undo = () => {
      if (!removedRows.length) return;
      setModuleData(prev => applyEntryRestores(prev, removedRows));
    };

    // De toast noemt beide bedragen alleen als er ook echt twee regels weg
    // zijn; welke kant de kcal draagt en welke de ml volgt uit het veld op de
    // entry, niet uit de kant waar de gebruiker klikte.
    let pair = null;
    if (removedEntry && partnerEntry) {
      const kcalEntry = removedEntry.source ? removedEntry : partnerEntry;
      const mlEntry = removedEntry.linkedTo ? removedEntry : partnerEntry;
      pair = {
        name: kcalEntry.source?.name || mlEntry.linkedTo?.name || '',
        kcal: kcalEntry.amount,
        ml: mlEntry.amount,
      };
    }
    return { entry: removedEntry, undo, pair };
  };

  // V10 (#133): wijzigt het bedrag van een bestaande teller-invoer en stelt
  // total/minutes bij met het verschil (nieuw - oud), niet door opnieuw op
  // te tellen. Lege/0/negatieve waarde wordt genegeerd.
  const setCounterEntryAmount = (moduleId, entryId, amount) => {
    const parsed = Number(amount);
    if (!parsed || parsed <= 0) return;
    updateModuleData(moduleId, prev => {
      const { next } = setEntryAmount(prev, entryId, parsed);
      return next;
    });
  };

  // Schrijft entries over (mogelijk) meerdere modules in één setModuleData-
  // call — nodig omdat het save-effect (r. 369-391) anders twee keer vuurt
  // voor wat conceptueel één actie is. `writes` is [{ moduleId, entry }].
  // Na de write viert elke module in `crossed` zijn dagdoel-viering, net als
  // addCounterEntry doet. Dit is de consument die applyEntryWrites (#141)
  // een echte aanroeper geeft.
  const applyCounterEntryWrites = (writes) => {
    const goals = {};
    writes.forEach(({ moduleId }) => {
      const mod = modules.find(m => m.id === moduleId);
      goals[moduleId] = mod?.dailyGoal ?? 0;
    });
    let crossedModuleIds = [];
    setModuleData(prev => {
      const { next, crossed } = applyEntryWrites(prev, writes, goals);
      crossedModuleIds = crossed;
      return next;
    });
    crossedModuleIds.forEach(moduleId => {
      const mod = modules.find(m => m.id === moduleId);
      if (mod) tryCounterCelebration(mod, t('today.goalReached', { name: resolveModuleName(mod, t) }));
    });
  };

  // Logt één voedingsregel (product, portie of maaltijd — #141/#142/#147):
  // de kcal (log.amount) en de bevroren source-snapshot komen kant-en-klaar
  // uit buildNutritionLog/buildPortionLog/buildMealLog. Krijgt de actieve
  // categorie mee, net als de presetknoppen.
  //
  // #143: is er een gekoppelde drinkteller én bevat de regel drinkbare ml,
  // dan gaat er in dezelfde handeling een tweede entry naar die teller. De
  // twee entries wijzen kruislings naar elkaar zodat verwijderen en bewerken
  // het paar terugvinden. De ml-entry krijgt bewust géén categorie: de
  // categorie van de calorieënteller hoort niet in de drink-categorieën te
  // lekken. Zonder koppeling of zonder ml is dit exact het oude pad.
  const addNutritionEntry = (moduleId, log, category) => {
    const mod = modules.find(m => m.id === moduleId);
    const drinkModule = resolveDrinkModule(modules, mod);
    const ml = Math.round((log.source?.quantity ?? 0) * (log.source?.perUnit?.ml ?? 0));
    // Eén tijdstempel voor het hele paar: twee losse new Date()-aanroepen
    // kunnen precies op een minuutgrens uiteenlopen, en dan tonen de twee
    // kaarten een verschillende tijd voor wat één handeling was.
    const at = new Date();
    const entry = createEntry({ amount: log.amount, category: category ?? null, source: log.source, at });

    if (drinkModule && ml > 0) {
      const drinkEntry = createEntry({
        amount: ml,
        linkedTo: { moduleId, entryId: entry.id, name: log.source?.name || '' },
        at,
      });
      const linkedEntry = {
        ...entry,
        source: { ...log.source, drinkEntry: { moduleId: drinkModule.id, entryId: drinkEntry.id } },
      };
      applyCounterEntryWrites([
        { moduleId, entry: linkedEntry },
        { moduleId: drinkModule.id, entry: drinkEntry },
      ]);
    } else {
      applyCounterEntryWrites([{ moduleId, entry }]);
    }
    sfx('tick');
  };

  // Herrekent amount uit de bevroren perUnit-rate (nooit uit de oude amount,
  // anders driftt het dagtotaal) en stelt total bij met precies het verschil.
  // perUnit blijft onafgerond zodat opeenvolgende wijzigingen niet cumulatief
  // afronden.
  //
  // #143: bij een gekoppelde regel schuift de ml-entry in dezelfde call mee,
  // uit dezelfde bevroren perUnit.ml. Geen dagdoel-viering hier — dat is het
  // bestaande gedrag van dit pad en blijft zo; alleen loggen viert.
  const setNutritionEntryQuantity = (moduleId, entryId, quantity) => {
    setModuleData(prev => {
      const entry = (prev[moduleId]?.entries || []).find(e => e.id === entryId);
      const updates = [{
        moduleId,
        entryId,
        patchFn: (e) => ({
          amount: Math.round(quantity * (e.source?.perUnit?.kcal ?? 0)),
          source: { ...e.source, quantity },
        }),
      }];
      const link = entry?.source?.drinkEntry;
      if (link?.moduleId && link?.entryId) {
        const perUnitMl = entry.source?.perUnit?.ml ?? 0;
        updates.push({
          moduleId: link.moduleId,
          entryId: link.entryId,
          patchFn: () => ({ amount: Math.round(quantity * perUnitMl) }),
        });
      }
      const { next } = applyEntryUpdates(prev, updates);
      return next;
    });
  };

  const dismissCounterReminder = (moduleId) => {
    updateModuleData(moduleId, prev => ({
      ...prev,
      reminderShownDate: todayKey,
    }));
  };

  // ---- collection handlers ----------------------------------------------

  const updateCollectionModule = (moduleId, mutator) => {
    setModules(prev => prev.map(m => {
      if (m.id !== moduleId || m.type !== 'collection') return m;
      return mutator(m);
    }));
  };

  const addCollectionItem = (moduleId, item) => {
    if (!item || !item.name || !item.name.trim()) return null;
    updateCollectionModule(moduleId, (m) => ({
      ...m,
      items: [...(m.items || []), item],
    }));
    return item;
  };

  const updateCollectionItem = (moduleId, item) => {
    updateCollectionModule(moduleId, (m) => ({
      ...m,
      items: (m.items || []).map((it) => (it.id === item.id ? item : it)),
    }));
  };

  const deleteCollectionItem = (moduleId, itemId) => {
    updateCollectionModule(moduleId, (m) => ({
      ...m,
      items: (m.items || []).filter((it) => it.id !== itemId),
    }));
  };

  const logCollectionEvent = (moduleId, itemId, eventData) => {
    updateCollectionModule(moduleId, (m) => ({
      ...m,
      items: (m.items || []).map((it) =>
        it.id === itemId ? logEvent(it, eventData || {}) : it
      ),
    }));
  };

  // V10 (#133): retourneert een { event, undo } paar. undo zet de gebeurtenis
  // terug op de oorspronkelijke index in item.events (niet vooraan, zoals
  // logEvent zou doen), zodat de volgorde na undo weer klopt.
  const removeCollectionEvent = (moduleId, itemId, eventIndex) => {
    let removedEvent = null;
    updateCollectionModule(moduleId, (m) => ({
      ...m,
      items: (m.items || []).map((it) => {
        if (it.id !== itemId) return it;
        removedEvent = (it.events || [])[eventIndex] ?? null;
        return removeEvent(it, eventIndex);
      }),
    }));
    const undo = () => {
      if (!removedEvent) return;
      updateCollectionModule(moduleId, (m) => ({
        ...m,
        items: (m.items || []).map((it) => {
          if (it.id !== itemId) return it;
          const events = it.events || [];
          if (events.includes(removedEvent)) return it;
          const idx = Math.min(eventIndex, events.length);
          return { ...it, events: [...events.slice(0, idx), removedEvent, ...events.slice(idx)] };
        }),
      }));
    };
    return { event: removedEvent, undo };
  };

  // ---- medication handlers -----------------------------------------------

  const updateMedicationModule = (moduleId, mutator) => {
    setModules(prev => prev.map(m => {
      if (m.id !== moduleId || m.type !== 'medication') return m;
      return mutator(m);
    }));
  };

  const addMed = (moduleId, med) => {
    if (!med || !med.name || !med.name.trim()) return null;
    updateMedicationModule(moduleId, (m) => ({
      ...m,
      meds: [...(m.meds || []), med],
    }));
    return med;
  };

  const updateMed = (moduleId, medId, patch) => {
    updateMedicationModule(moduleId, (m) => ({
      ...m,
      meds: (m.meds || []).map((med) => (med.id === medId ? { ...med, ...patch } : med)),
    }));
  };

  const deleteMed = (moduleId, medId) => {
    updateMedicationModule(moduleId, (m) => ({
      ...m,
      meds: (m.meds || []).filter((med) => med.id !== medId),
    }));
  };

  // "besteld": verhoogt de voorraad van dat medicijn. V09: retourneert een
  // { delta, undo } paar zodat de aanroeper een undo-toast kan tonen die de
  // voorraad weer met exact dit bedrag verlaagt.
  const orderMed = (moduleId, medId, amount) => {
    const delta = Number(amount) || 0;
    updateMedicationModule(moduleId, (m) => ({
      ...m,
      meds: (m.meds || []).map((med) =>
        med.id === medId ? { ...med, supply: (med.supply || 0) + delta } : med
      ),
    }));
    const undo = () => {
      updateMedicationModule(moduleId, (m) => ({
        ...m,
        meds: (m.meds || []).map((med) =>
          med.id === medId ? { ...med, supply: (med.supply || 0) - delta } : med
        ),
      }));
    };
    return { delta, undo };
  };

  // H10: logt een inname op het dagrooster van dit medicijn (géén
  // voorraad-mutatie — dat blijft de "besteld"-flow). Retourneert een
  // { entry, undo } paar zodat de aanroeper (de dagrooster-kaart) meteen een
  // undo-toast kan tonen die exact deze logregel weer verwijdert.
  const logMedIntake = (moduleId, medId, time) => {
    const entry = { date: todayKey, time };
    updateMedicationModule(moduleId, (m) => ({
      ...m,
      meds: (m.meds || []).map((med) =>
        med.id === medId ? { ...med, intakeLog: [...(med.intakeLog || []), entry] } : med
      ),
    }));
    const undo = () => {
      updateMedicationModule(moduleId, (m) => ({
        ...m,
        meds: (m.meds || []).map((med) => {
          if (med.id !== medId) return med;
          const log = med.intakeLog || [];
          const idx = log.lastIndexOf(entry);
          if (idx === -1) return med;
          return { ...med, intakeLog: [...log.slice(0, idx), ...log.slice(idx + 1)] };
        }),
      }));
    };
    return { entry, undo };
  };

  // V09: draait een inname terug via de "taken"-dosischip in het dagrooster.
  // Verwijdert de eerste matchende { date: dateKey, time } uit intakeLog en
  // retourneert een { removed, undo } paar; undo zet exact die entry terug,
  // analoog aan logMedIntake hierboven.
  const removeMedIntake = (moduleId, medId, dateKey, time) => {
    let removed = null;
    updateMedicationModule(moduleId, (m) => ({
      ...m,
      meds: (m.meds || []).map((med) => {
        if (med.id !== medId) return med;
        const log = med.intakeLog || [];
        const idx = log.findIndex((e) => e && e.date === dateKey && e.time === time);
        if (idx === -1) return med;
        removed = log[idx];
        return { ...med, intakeLog: [...log.slice(0, idx), ...log.slice(idx + 1)] };
      }),
    }));
    const undo = () => {
      if (!removed) return;
      updateMedicationModule(moduleId, (m) => ({
        ...m,
        meds: (m.meds || []).map((med) =>
          med.id === medId ? { ...med, intakeLog: [...(med.intakeLog || []), removed] } : med
        ),
      }));
    };
    return { removed, undo };
  };

  // ---- bodymap handlers ---------------------------------------------------

  const updateBodymapModule = (moduleId, mutator) => {
    setModules(prev => prev.map(m => {
      if (m.id !== moduleId || m.type !== 'bodymap') return m;
      return mutator(m);
    }));
  };

  // Bewaart het gekozen dot-venster (week/all) op de bodymap-module: welke
  // prikken als klikbare stip op de figuur verschijnen.
  const setBodymapDotWindow = (moduleId, windowId) => {
    updateBodymapModule(moduleId, m => ({ ...m, dotWindow: windowId }));
  };

  // Eén pass die atomair de prik logt én de voorraad van het bronmedicijn
  // verlaagt (geklemd op 0), zodat log en voorraad nooit uit de pas lopen.
  // `date` mag worden meegegeven (undo van een verwijdering herstelt zo de
  // oorspronkelijke datum); zonder `date` wordt vandaag gebruikt. H12: `id`/
  // `x`/`y`/`view` zijn de precieze plaatsing; `id` mag worden meegegeven
  // (undo re-logt zo exact hetzelfde event) anders wordt er een nieuwe gemaakt.
  const logInjectionEvent = (bodymapModuleId, { id, zoneId, x, y, view, medId, medModuleId, medName, date } = {}) => {
    const event = {
      id: id || makeInjectionId(),
      date: date || todayKey,
      zoneId,
      x,
      y,
      view: view || 'front',
      medId,
      medModuleId,
      medName,
    };
    setModules(prev => prev.map(m => {
      if (m.id === bodymapModuleId && m.type === 'bodymap') {
        return logInjection(m, event);
      }
      if (m.id === medModuleId && m.type === 'medication') {
        return {
          ...m,
          meds: (m.meds || []).map((med) =>
            med.id === medId ? { ...med, supply: Math.max(0, (med.supply || 0) - 1) } : med
          ),
        };
      }
      return m;
    }));
    return event;
  };

  // H12: verplaatst een bestaande prik (verslepen). De zone wordt opnieuw
  // afgeleid uit het nieuwe punt; voorraad blijft ongemoeid.
  const moveInjectionEvent = (bodymapModuleId, id, { x, y, view } = {}) => {
    const zoneId = zoneFor(x, y, view || 'front');
    setModules(prev => prev.map(m => {
      if (m.id === bodymapModuleId && m.type === 'bodymap') {
        return updateInjectionPosition(m, id, { x, y, zoneId });
      }
      return m;
    }));
  };

  // Verwijdert de logregel (op id, H12) én herstelt de voorraad van het
  // bronmedicijn met 1. Als het event of het bronmedicijn niet meer bestaat:
  // alleen de logregel verwijderen, voorraad met rust laten (defensief). De
  // log wordt eerst genormaliseerd zodat ook pre-H12 events (zonder eigen id)
  // op dezelfde gesynthetiseerde id matchen als de view gebruikte.
  const removeInjectionEvent = (bodymapModuleId, id) => {
    const bodymapModule = modules.find(m => m.id === bodymapModuleId && m.type === 'bodymap');
    const normalizedLog = (bodymapModule?.log || []).map((event, index) => normalizeInjectionEvent(event, index));
    const removedEvent = normalizedLog.find((event) => event.id === id) || null;
    setModules(prev => prev.map(m => {
      if (m.id === bodymapModuleId && m.type === 'bodymap') {
        return removeInjectionById(m, id);
      }
      if (removedEvent && m.id === removedEvent.medModuleId && m.type === 'medication') {
        return {
          ...m,
          meds: (m.meds || []).map((med) =>
            med.id === removedEvent.medId ? { ...med, supply: (med.supply || 0) + 1 } : med
          ),
        };
      }
      return m;
    }));
    return removedEvent;
  };

  // ---- injection schedule handlers ---------------------------------------

  const updateInjectionScheduleModule = (moduleId, mutator) => {
    setModules(prev => prev.map(m => {
      if (m.id !== moduleId || m.type !== 'injectionSchedule') return m;
      return mutator(m);
    }));
  };

  const addScheduleEntry = (moduleId, entry) => {
    if (!entry) return null;
    updateInjectionScheduleModule(moduleId, (m) => ({
      ...m,
      entries: [...(m.entries || []), entry],
    }));
    return entry;
  };

  const updateScheduleEntry = (moduleId, entryId, patch) => {
    updateInjectionScheduleModule(moduleId, (m) => ({
      ...m,
      entries: (m.entries || []).map((e) => (e.id === entryId ? { ...e, ...patch } : e)),
    }));
  };

  const deleteScheduleEntry = (moduleId, entryId) => {
    updateInjectionScheduleModule(moduleId, (m) => ({
      ...m,
      entries: (m.entries || []).filter((e) => e.id !== entryId),
    }));
  };

  // Herstel-logica voor de undo-toast op prikschema-entry-verwijderen (V13, #137).
  // Idempotent: als de entry er (bv. door een dubbele undo-klik) al weer staat,
  // gebeurt er niets.
  const restoreInjectionEntry = (moduleId, entry) => {
    if (!entry) return;
    updateInjectionScheduleModule(moduleId, (m) => ({
      ...m,
      entries: (m.entries || []).some((e) => e.id === entry.id)
        ? (m.entries || [])
        : [...(m.entries || []), entry],
    }));
  };

  // ---- measurements handlers --------------------------------------------

  const updateMeasurementsModule = (updatedModule) => {
    setModules(prev => prev.map(m =>
      m.id === updatedModule.id && m.type === 'measurements' ? updatedModule : m
    ));
  };

  // Eén-klik bundel: measurements (Health metrics preset) + medication + bijwerkingen
  // (checklist-preset, health) + beweging (counter-preset, health). Bestaande
  // modules van hetzelfde type/preset blijven ongemoeid, geen duplicaten.
  const setupWeightLossBundle = useCallback(() => {
    setModules(prev => {
      const next = [...prev];
      const hasPresetModule = (type, nameKey) => next.some(m => m.type === type && m.nameKey === nameKey);

      const healthPreset = (MODULE_PRESETS.measurements || []).find(p => p.nameKey === 'presets.health.name');
      if (healthPreset && !hasPresetModule('measurements', healthPreset.nameKey)) {
        next.push(applyModulePreset(
          { type: 'measurements', id: genId('measurements'), enabled: true, countInStreak: false },
          healthPreset
        ));
      }

      if (!next.some(m => m.type === 'medication')) {
        next.push({
          id: genId('medication'),
          nameKey: 'modules.types.medication',
          icon: 'Cross',
          color: 'blue',
          enabled: true,
          countInStreak: false,
          type: 'medication',
          meds: [],
        });
      }

      if (!next.some(m => m.type === 'bodymap')) {
        next.push({
          id: genId('bodymap'),
          nameKey: 'modules.types.bodymap',
          icon: 'Target',
          color: 'purple',
          enabled: true,
          countInStreak: false,
          type: 'bodymap',
          log: [],
          heatWindow: '30d',
          dotWindow: 'week',
        });
      }

      if (!next.some(m => m.type === 'injectionSchedule')) {
        next.push({
          id: genId('injectionSchedule'),
          nameKey: 'modules.types.injectionSchedule',
          icon: 'CalendarClock',
          color: 'indigo',
          enabled: true,
          countInStreak: false,
          type: 'injectionSchedule',
          entries: [],
        });
      }

      const bijwerkingenPreset = (MODULE_PRESETS.checklist || []).find(p => p.nameKey === 'presets.bijwerkingen.name');
      if (bijwerkingenPreset && !hasPresetModule('checklist', bijwerkingenPreset.nameKey)) {
        next.push(applyModulePreset(
          { type: 'checklist', id: genId('checklist'), enabled: true, countInStreak: false },
          bijwerkingenPreset
        ));
      }

      const bewegingPreset = (MODULE_PRESETS.counter || []).find(p => p.nameKey === 'presets.beweging.name');
      if (bewegingPreset && !hasPresetModule('counter', bewegingPreset.nameKey)) {
        next.push(applyModulePreset(
          { type: 'counter', id: genId('counter'), enabled: true, countInStreak: false },
          bewegingPreset
        ));
      }

      return next;
    });
  }, [setModules]);

  const openModuleEditor = (type) => {
    const defaultIcon = type === 'projects'
      ? 'GraduationCap'
      : type === 'measurements'
        ? 'Heart'
        : type === 'medication'
          ? 'Cross'
          : type === 'bodymap'
            ? 'Target'
            : type === 'injectionSchedule'
              ? 'CalendarClock'
              : 'Star';
    setEditingModule({
      id: `mod_${Date.now()}`,
      name: '',
      icon: defaultIcon,
      color: 'blue',
      enabled: true,
      countInStreak: false,
      type,
      ...(type === 'projects' ? { subjects: [] } : {}),
      ...(type === 'collection' ? {
        trackingMode: 'completion',
        itemFields: { rating: true, notes: true, tags: true },
        tags: [],
        items: [],
      } : {}),
      ...(type === 'measurements' ? {
        metrics: [],
      } : {}),
      ...(type === 'medication' ? {
        meds: [],
      } : {}),
      ...(type === 'bodymap' ? {
        log: [],
        heatWindow: '30d',
        dotWindow: 'week',
      } : {}),
      ...(type === 'injectionSchedule' ? {
        entries: [],
      } : {}),
    });
  };

  const openBlankModuleEditor = () => {
    setEditingModule({
      id: `mod_${Date.now()}`,
      name: '',
      icon: 'Star',
      color: 'blue',
      enabled: true,
      countInStreak: false,
    });
  };

  const openCollectionCreator = () => {
    setEditingModule({
      id: `mod_${Date.now()}`,
      name: '',
      icon: 'Star',
      color: 'blue',
      enabled: false,
      countInStreak: false,
      type: 'collection',
      trackingMode: 'completion',
      itemFields: { rating: true, notes: true, tags: true },
      tagGroups: [],
      items: [],
    });
  };

  // Herstel-logica voor de undo-toast op module-verwijderen (V12, #136).
  // ModuleEditor snapshot het volledige module-object (zijn `module`-prop,
  // dus inclusief alle medicijnen/metingen/log/items) vóór het de raw
  // onDelete hieronder aanroept, en geeft dat snapshot bij undo hier terug.
  // Idempotent: als de module er (bv. door een dubbele undo-klik) al weer
  // staat, gebeurt er niets.
  const restoreModule = (module) => {
    if (!module) return;
    setModules(prev => prev.some(m => m.id === module.id) ? prev : [...prev, module]);
  };

  // Kern-functie: voegt een losse taak toe. Hergebruikt door zowel het
  // Tasks-module-invoerveld (addTask) als het toevoeg-veld in de Planner
  // (TaskListPanel / Kanban Te doen-kolom).
  // `dateKey` staat standaard op de actieve dag, zodat elke bestaande aanroeper
  // ongewijzigd op vandaag blijft schrijven. De Planner geeft de geselecteerde
  // dag mee: die kan sinds de weeknavigatie in een andere week liggen dan
  // vandaag. Schrijven gaat via `writeTasksForDay` en niet meer rechtstreeks via
  // `setCustomTasks`, want dat laatste raakt per definitie alleen de actieve dag.
  const addCustomTask = (text, time, extra = {}, dateKey = activeDateKey) => {
    const trimmed = (text || '').trim();
    if (!trimmed) return;
    const { duration, window, autoPlan, deepWork, priority } = extra;
    const task = {
      id: Date.now(),
      text: trimmed,
      done: false,
      ...(time ? { time } : {}),
      ...(duration ? { duration } : {}),
      ...(window ? { window } : {}),
      ...(autoPlan ? { autoPlan } : {}),
      ...(deepWork ? { deepWork } : {}),
      ...(priority && priority !== DEFAULT_PRIORITY ? { priority } : {}),
    };
    writeTasksForDay(dateKey, prev => [...prev, task]);
  };

  const addTask = () => {
    if (newTask.trim()) {
      addCustomTask(newTask, newTaskTime || undefined);
      setNewTask('');
      setNewTaskTime('');
    }
  };

  const toggleTask = (id) => {
    const task = customTasks.find(t => t.id === id);
    const willBeDone = task && !task.done;
    setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
    if (willBeDone) sfx('tick');
  };

  // Een taak met een recurringId komt via het injectie-effect hierboven
  // terug zolang de terugkerende taak in Instellingen bestaat en vandaag aan
  // de beurt is — puur uit customTasks filteren is dus niet genoeg (V03). De
  // dag zelf onthoudt de skip via addSkippedRecurring; een losse taak (geen
  // recurringId) gedraagt zich ongewijzigd.
  const deleteTask = (id) => {
    const task = customTasks.find(t => t.id === id);
    if (task?.recurringId) addSkippedRecurring(activeDateKey, task.recurringId);
    setCustomTasks(prev => prev.filter(t => t.id !== id));
  };

  // Herstel-logica voor de undo-toast van V04 (#127). App zit zelf boven
  // ToastProvider en toont dus geen toast (zie comment bij handleShareDay
  // hierboven); de twee consumers die de taak al in handen hebben
  // (TaskListPanel, het tasks-blok in ModuleRenderer) snapshotten hem, roepen
  // deleteTask aan en geven bij undo dat snapshot hier terug. Een recurringId
  // moet weer van skippedRecurring af, anders blijft de dag hem als
  // weggeklikt behandelen en injecteert het effect in App.jsx hem niet
  // opnieuw (V03/#126) — dit spiegelt exact wat addSkippedRecurring in
  // deleteTask hierboven deed.
  const restoreTask = (task) => {
    if (!task) return;
    if (task.recurringId) {
      setSkippedRecurring(prev => prev.filter(id => id !== task.recurringId));
    }
    setCustomTasks(prev => prev.some(t => t.id === task.id) ? prev : [...prev, task]);
  };

  const setTaskTime = (id, time) => {
    setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, time: time || undefined } : t));
  };

  // Tekst wijzigen van een losse taak (V04, #127). Lege tekst wordt genegeerd
  // zodat de oude tekst blijft staan in plaats van leeg te worden opgeslagen.
  const setTaskText = (id, text) => {
    const trimmed = (text || '').trim();
    if (!trimmed) return;
    setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, text: trimmed } : t));
  };

  const setTaskDuration = (id, duration) => {
    setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, duration: duration || undefined } : t));
  };

  const setTaskWindow = (id, windowValue) => {
    setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, window: windowValue || undefined } : t));
  };

  const setTaskAutoPlan = (id, autoPlan) => {
    setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, autoPlan: autoPlan || undefined } : t));
  };

  const setTaskDeepWork = (id, deepWork) => {
    setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, deepWork: deepWork || undefined } : t));
  };

  // `normaal` wordt niet opgeslagen (zelfde '' = geen-waarde-conventie als
  // `window`/`duration`, zie utils/dayTimeline.js): schrijven laat de default
  // weg, lezen valt terug op `DEFAULT_PRIORITY`. Geen migratie nodig.
  const setTaskPriority = (id, priority) => {
    setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, priority: priority === DEFAULT_PRIORITY ? undefined : priority } : t));
  };

  // Zet de Kanban-status van een losse taak. Houdt `done` consistent met de
  // bestaande toggle (Today/Dag-view): `klaar` zet `done = true`, elke andere
  // kolom zet het weer op false.
  const setTaskStatus = (id, status) => {
    setCustomTasks(prev => prev.map(t => t.id === id ? { ...t, status, done: status === 'klaar' } : t));
  };

  // ---- WeekView (Planner) handlers ---------------------------------------
  // De WeekView toont alle dagen van de huidige week, niet alleen de actieve
  // dag. Deze twee helpers lezen/schrijven de customTasks van een willekeurige
  // dag: de actieve dag via de live state (customTasks/setCustomTasks, zoals
  // de rest van de app), elke andere dag rechtstreeks via history + storage.
  // Hierop bouwen zowel het afvinken op een niet-actieve dag als de
  // cross-day-drag (verplaatsen + tijd zetten) voort.
  const readTasksForDay = useCallback((dateKey) => {
    if (dateKey === activeDateKey) return customTasks;
    return history[dateKey]?.customTasks || [];
  }, [activeDateKey, customTasks, history]);

  const writeTasksForDay = useCallback((dateKey, updater) => {
    if (dateKey === activeDateKey) {
      setCustomTasks(prev => updater(prev));
      return;
    }
    setHistory(prev => {
      const day = prev[dateKey] || { moduleData: {}, customTasks: [] };
      const nextCustomTasks = updater(day.customTasks || []);
      const nextDay = { ...day, customTasks: nextCustomTasks };
      window.storage.set(`day:${dateKey}`, JSON.stringify(nextDay)).catch(() => {});
      return { ...prev, [dateKey]: nextDay };
    });
  }, [activeDateKey]);

  // Analoog aan writeTasksForDay hierboven, maar voor moduleData van een
  // willekeurige dag (S10c): actieve dag via de bestaande setModuleData-state
  // (het save-effect schrijft die al weg), elke andere dag rechtstreeks naar
  // dat day:<date>-record. Dit is de enige nieuwe schrijfweg voor een module-
  // item/-blok op een niet-actieve dag: zowel afvinken op een andere dag als
  // "deel mijn dag in" en het slepen naar een andere dag bouwen hierop voort.
  const writeModuleDataForDay = useCallback((dateKey, moduleId, updater) => {
    if (dateKey === activeDateKey) {
      setModuleData(prev => ({
        ...prev,
        [moduleId]: updater(prev[moduleId] || {}),
      }));
      return;
    }
    setHistory(prev => {
      const day = prev[dateKey] || { moduleData: {}, customTasks: [] };
      const nextModuleData = {
        ...(day.moduleData || {}),
        [moduleId]: updater(day.moduleData?.[moduleId] || {}),
      };
      const nextDay = { ...day, moduleData: nextModuleData };
      window.storage.set(`day:${dateKey}`, JSON.stringify(nextDay)).catch(() => {});
      return { ...prev, [dateKey]: nextDay };
    });
  }, [activeDateKey]);

  // Leest de moduleData van één module op een willekeurige dag — het
  // leesspiegelbeeld van writeModuleDataForDay, gebruikt om een snapshot te
  // nemen vóór het indelen (snapshotItem hieronder).
  const readModuleDataForDay = useCallback((dateKey, moduleId) => {
    if (dateKey === activeDateKey) return moduleData[moduleId] || {};
    return history[dateKey]?.moduleData?.[moduleId] || {};
  }, [activeDateKey, moduleData, history]);

  // Afvinken van een checklist-item op een willekeurige dag van de zichtbare
  // week (S10c). Op de actieve dag hergebruikt dit de bestaande
  // toggleChecklistItem (incl. geluid); op elke andere dag schrijft het
  // rechtstreeks naar dat day:<date>-record. Zelfde patroon als
  // toggleTaskInDay hierboven.
  const toggleModuleItemForDay = useCallback((dateKey, moduleId, itemId) => {
    if (dateKey === activeDateKey) { toggleChecklistItem(moduleId, itemId); return; }
    writeModuleDataForDay(dateKey, moduleId, prev => {
      const data = normalizeChecklistItemData(prev[itemId]);
      return { ...prev, [itemId]: { ...data, checked: !data.checked } };
    });
  }, [activeDateKey, writeModuleDataForDay]);

  // Afvinken van een choice-blok op een willekeurige dag (S10c) — de
  // afvinkbare vorm van een module-blok (checklist-blok en counter zijn
  // read-only, zie dayTimeline.js). Zelfde patroon als toggleModuleItemForDay
  // hierboven.
  const toggleChoiceForDay = useCallback((dateKey, moduleId) => {
    if (dateKey === activeDateKey) { toggleChoice(moduleId); return; }
    writeModuleDataForDay(dateKey, moduleId, prev => ({ ...prev, completed: !prev.completed }));
  }, [activeDateKey, writeModuleDataForDay]);

  // Analoog aan writeTasksForDay hierboven, maar voor de skippedRecurring-
  // lijst van een willekeurige dag (V03). Nu alleen aangeroepen voor de
  // actieve dag (deleteTask hierboven); V04 hangt er de verwijderknop op
  // toekomstige dagen aan, vandaar dat dit al voor elke dateKey werkt.
  const addSkippedRecurring = useCallback((dateKey, recurringId) => {
    if (dateKey === activeDateKey) {
      setSkippedRecurring(prev => prev.includes(recurringId) ? prev : [...prev, recurringId]);
      return;
    }
    setHistory(prev => {
      const day = prev[dateKey] || { moduleData: {}, customTasks: [] };
      const current = day.skippedRecurring || [];
      if (current.includes(recurringId)) return prev;
      const nextDay = { ...day, skippedRecurring: [...current, recurringId] };
      window.storage.set(`day:${dateKey}`, JSON.stringify(nextDay)).catch(() => {});
      return { ...prev, [dateKey]: nextDay };
    });
  }, [activeDateKey]);

  // Afvinken van een losse taak op een willekeurige dag van de zichtbare week.
  // Op de actieve dag hergebruikt dit de bestaande toggleTask (incl. geluid);
  // op elke andere dag schrijft het rechtstreeks naar dat day:<date>-record.
  const toggleTaskInDay = useCallback((dateKey, taskId) => {
    if (dateKey === activeDateKey) { toggleTask(taskId); return; }
    writeTasksForDay(dateKey, tasks => tasks.map(t =>
      String(t.id) === String(taskId) ? { ...t, done: !t.done } : t
    ));
  }, [activeDateKey, writeTasksForDay]);

  // De ene nieuwe cross-day-handler uit de S03-spec: verplaatst een pool-item
  // (losse taak of projecttaak) naar een dag + tijd. Losse taken verhuizen
  // tussen day:<date>-records; project-subgoals leven niet per dag maar op de
  // module zelf, dus daar past deze handler `deadline` + `time` aan. Een nog
  // niet gematerialiseerde recurring-instantie (virtual, zie weekDays) wordt
  // pas nu voor het eerst als echte taak opgeslagen — nooit eager (principe 2).
  //
  // Geeft de id terug van een taak die hier voor het eerst gematerialiseerd is,
  // anders `null`. Alleen "deel mijn dag in" gebruikt dat (om precies díé taak
  // te kunnen terugdraaien in plaats van elke instantie van dezelfde
  // recurring); sleep-aanroepers negeren de returnwaarde.
  const moveItemToDay = useCallback((itemKey, sourceDateKey, targetDateKey, time) => {
    const parsed = parseItemKey(itemKey);

    if (parsed.kind === 'subgoal') {
      const { moduleId: projectId, subjectId, goalId: goalIdRaw } = parsed;

      // Een item van een gekoppelde bron zit niet in `modules` (het is
      // afgeleid), dus dag en tijd landen in de override-map. De dag gaat mee:
      // zonder binding zou een vrij blok in élke dagkolom van het rooster
      // verschijnen (zie sourceItemPrefs.js).
      if (isSourceItemId(goalIdRaw)) {
        setSourceItemPrefs(prev => withItemOverride(prev, goalIdRaw, {
          dateKey: targetDateKey,
          time: time || undefined,
        }));
        return null;
      }

      setModules(prev => prev.map(m => {
        if (m.id !== projectId) return m;
        return {
          ...m,
          subjects: (m.subjects || []).map(s => s.id !== subjectId ? s : {
            ...s,
            subgoals: (s.subgoals || []).map(g => String(g.id) !== goalIdRaw ? g : {
              ...g,
              deadline: targetDateKey,
              time: time || undefined,
            }),
          }),
        };
      }));
      return null;
    }

    // Een module-item/-blok (S10c) is een dagelijks terugkerende routine, geen
    // taak die van dag verhuist: alleen de doeldag krijgt een `plannedTime`.
    // De brondag blijft ongemoeid — morgen valt het item vanzelf terug op zijn
    // standaardtijd uit de moduleconfig (of ongepland), zie dayTimeline.js.
    if (parsed.kind === 'moduleItem') {
      writeModuleDataForDay(targetDateKey, parsed.moduleId, prev => {
        const data = normalizeChecklistItemData(prev[parsed.itemId]);
        return { ...prev, [parsed.itemId]: { ...data, plannedTime: time || undefined } };
      });
      return null;
    }

    if (parsed.kind === 'moduleBlock') {
      writeModuleDataForDay(targetDateKey, parsed.moduleId, prev => ({
        ...prev,
        plannedTime: time || undefined,
      }));
      return null;
    }

    if (parsed.kind !== 'task') return null;
    const taskId = parsed.taskId;

    let moved = null;
    let isVirtual = false;
    const virtual = parseVirtualTaskId(taskId);
    if (virtual) {
      if (virtual.dateKey === sourceDateKey) {
        const rt = recurringTasks.find(r => String(r.id) === virtual.recurringId);
        if (rt) {
          moved = {
            recurringId: rt.id,
            text: rt.text,
            done: false,
            ...(rt.time ? { time: rt.time } : {}),
            ...(rt.duration ? { duration: rt.duration } : {}),
            ...(rt.window ? { window: rt.window } : {}),
            ...(rt.autoPlan ? { autoPlan: rt.autoPlan } : {}),
            ...(rt.deepWork ? { deepWork: rt.deepWork } : {}),
          };
          isVirtual = true;
        }
      }
    } else {
      moved = readTasksForDay(sourceDateKey).find(t => String(t.id) === taskId) || null;
    }
    if (!moved) return null;

    const nextTask = { ...moved, time: time || undefined, ...(isVirtual ? { id: genId('task') } : {}) };
    const createdTaskId = isVirtual ? String(nextTask.id) : null;

    if (sourceDateKey === targetDateKey) {
      writeTasksForDay(targetDateKey, tasks => tasks.some(t => String(t.id) === taskId)
        ? tasks.map(t => String(t.id) === taskId ? nextTask : t)
        : [...tasks, nextTask]);
      return createdTaskId;
    }

    writeTasksForDay(targetDateKey, tasks => [...tasks, nextTask]);
    if (!isVirtual) {
      writeTasksForDay(sourceDateKey, tasks => tasks.filter(t => String(t.id) !== taskId));
    }
    return createdTaskId;
  }, [readTasksForDay, writeTasksForDay, recurringTasks, writeModuleDataForDay]);

  // Zet de duur van één pool-item, ongeacht soort. Zusje van moveItemToDay:
  // dezelfde item-key -> kind-dispatch, en dezelfde dag-bewuste schrijfweg.
  // Bewust NIET via setTaskDuration: die schrijft alleen de actieve dag, en de
  // takenpool toont een willekeurige dag van de zichtbare week — een duur op
  // een kaart van morgen zou dan stil op vandaag landen. `duration ||
  // undefined` houdt de "leeg = geen waarde"-conventie aan (zie dayTimeline).
  const setItemDuration = useCallback((itemKey, dateKey, duration) => {
    const parsed = parseItemKey(itemKey);

    if (parsed.kind === 'subgoal') {
      // Bronitem: zie moveItemToDay — afgeleid, dus de duur gaat naar de
      // override-map in plaats van naar `modules`.
      if (isSourceItemId(parsed.goalId)) {
        setSourceItemPrefs(prev => withItemOverride(prev, parsed.goalId, { duration: duration || undefined }));
        return;
      }
      setSubgoalDuration(parsed.moduleId, parsed.subjectId, parsed.goalId, duration);
      return;
    }

    if (parsed.kind !== 'task') return;
    // Een nog niet gematerialiseerde recurring-instantie heeft geen record om
    // op te schrijven; materialiseren om enkel een duur te zetten zou een
    // eager write zijn. De kaart toont daar een statisch label (TaskPoolPanel).
    if (parseVirtualTaskId(parsed.taskId)) return;

    writeTasksForDay(dateKey, tasks => tasks.map(t =>
      String(t.id) === parsed.taskId ? { ...t, duration: duration || undefined } : t
    ));
  }, [writeTasksForDay]);

  // Haalt alle eigen aanpassingen van een bronitem weg, zodat het weer volledig
  // door Trello/GitHub wordt bepaald (de due-datum, en een vrij blok dat op elke
  // dag mag staan). De enige weg terug: dag en tijd komen uit een override die
  // de bron overstemt, en zonder deze actie zou een eenmaal gezette dag blijven
  // staan ook als de kaart in Trello verschuift.
  const resetSourceItem = useCallback((itemKey) => {
    const parsed = parseItemKey(itemKey);
    if (parsed.kind !== 'subgoal' || !isSourceItemId(parsed.goalId)) return;
    setSourceItemPrefs(prev => withItemOverride(prev, parsed.goalId, {
      duration: undefined,
      dateKey: undefined,
      time: undefined,
      // "Terug naar de bron" heft ook een verberg-status op (V07, AC4): een
      // item dat je verborg en waarvan je vervolgens alle eigen aanpassingen
      // weggooit hoort niet stil verborgen te blijven.
      hidden: undefined,
    }));
  }, []);

  // Verbergt een bronitem lokaal (V07): de kaart zelf blijft in Trello/GitHub
  // bestaan, `applyItemOverrides` filtert hem voortaan overal weg. Alleen
  // bronitems -- lokale modules/taken hebben hun eigen bewerk-UI en horen hier
  // niet.
  const hideSourceItem = useCallback((subgoalId) => {
    if (!isSourceItemId(subgoalId)) return;
    setSourceItemPrefs(prev => withItemOverride(prev, subgoalId, { hidden: true }));
  }, []);

  // Haalt een verborgen bronitem terug: de "Terughalen"-knop in
  // Instellingen -> Koppelingen, en de undo op de verberg-toast.
  const unhideSourceItem = useCallback((subgoalId) => {
    if (!isSourceItemId(subgoalId)) return;
    setSourceItemPrefs(prev => withItemOverride(prev, subgoalId, { hidden: false }));
  }, []);

  // Welke week het rooster toont, in hele weken t.o.v. deze week (0 = deze
  // week, 1 = volgende, -1 = vorige). Bewust alleen hier: `activeDate` blijft
  // binnen de Planner op vandaag staan (zie de guard hierboven), want de
  // opslag-effect schrijft alleen weg voor vandaag/gisteren (`isEditable`). Een
  // andere week bekijken mag dus nooit de actieve dag verzetten — alle
  // schrijfacties op zo'n dag lopen via `writeTasksForDay`, die het dagrecord
  // rechtstreeks wegschrijft zonder datumgrens.
  // S12a (deel A): als de app opstart via een returnTo naar een dag in een
  // andere week, staat `weekOffset` meteen op die week — anders zou de knop
  // in de Planner terugkomen op de juiste dag maar in de verkeerde week
  // (AC2). `startOfWeek`/`addDays`/`parseDateKey` zijn de bestaande helpers
  // uit utils/dates.js, geen nieuwe datum-rekenkunde.
  const [weekOffset, setWeekOffset] = useState(() => {
    if (!initialPlannerDateKey) return 0;
    const targetWeekStart = startOfWeek(parseDateKey(initialPlannerDateKey));
    const currentWeekStart = startOfWeek(new Date());
    const diffDays = Math.round((targetWeekStart.getTime() - currentWeekStart.getTime()) / 86400000);
    return Math.round(diffDays / 7);
  });

  // Zichtbare week voor de WeekView: de 7 dagen (ma-zo) van de week die
  // `weekOffset` aanwijst. De actieve dag (altijd "vandaag" binnen de Planner,
  // zie de view==='productivity'-guard hierboven) leest de live customTasks-state;
  // elke andere dag leest de al-in-geheugen history-map. Voor dagen ná vandaag
  // worden terugkerende taken die daar nog niet gematerialiseerd zijn er
  // alleen virtueel (in-memory, `virtual: true`) bijgevoegd zodat de week zich
  // als agenda gedraagt — pas een gebruikersactie (slepen/tijd zetten, via
  // moveItemToDay) schrijft zo'n instantie echt naar het dagrecord. Zo blijft
  // het tonen van een toekomstige dag veilig voor bestaande opslag (principe 2).
  const weekDays = useMemo(() => {
    const monday = addDays(startOfWeek(new Date()), weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      const dateKey = fmtDateKey(date);
      const stored = dateKey === activeDateKey ? customTasks : (history[dateKey]?.customTasks || []);

      let dayTasks = stored;
      if (dateKey > todayKey) {
        // Skip-lijst van díe dag (V03): een virtuele instantie mag alleen
        // verschijnen als de gebruiker hem daar niet al heeft weggeklikt.
        const skippedIds = dateKey === activeDateKey ? skippedRecurring : (history[dateKey]?.skippedRecurring || []);
        const missing = recurringTasks
          .filter(rt => rt.days.includes(i))
          .filter(rt => !stored.some(t => t.recurringId === rt.id))
          .filter(rt => !skippedIds.includes(rt.id))
          .map(rt => ({
            id: virtualTaskId(rt.id, dateKey),
            recurringId: rt.id,
            text: rt.text,
            done: false,
            virtual: true,
            ...(rt.time ? { time: rt.time } : {}),
            ...(rt.duration ? { duration: rt.duration } : {}),
            ...(rt.window ? { window: rt.window } : {}),
            ...(rt.autoPlan ? { autoPlan: rt.autoPlan } : {}),
            ...(rt.deepWork ? { deepWork: rt.deepWork } : {}),
          }));
        dayTasks = [...stored, ...missing];
      }

      // moduleData (S10c): dezelfde actieve-dag-vs-history-keuze als
      // customTasks hierboven, zodat een module-item/-blok op elke dag van de
      // zichtbare week zijn eigen afvink- en plan-status heeft.
      const dayModuleData = dateKey === activeDateKey ? moduleData : (history[dateKey]?.moduleData || {});

      return { date, dateKey, customTasks: dayTasks, moduleData: dayModuleData };
    });
  }, [activeDateKey, customTasks, skippedRecurring, history, recurringTasks, todayKey, weekOffset, moduleData]);

  // ---- Outlook-agenda (S07 / S07a, persistent sinds S07d) ------------------
  // Eigen useConnections-instantie (naast die van ConnectionsSection) puur om
  // hier te kunnen afleiden of Outlook verbonden is; App.jsx zelf schrijft er
  // niets mee weg. Agenda-ophalen is een no-op zonder verbonden Outlook,
  // buiten de Planner-view, of zolang de gebruiker de agenda niet eerder
  // heeft laten zien (principe 2, S07a: geen fetch bij Planner-open zonder
  // klik). `agendaShown` leeft sinds S07d in `settings` (zelfde patroon als
  // `planPrefs`/`sourcePrefs`, en gedeclareerd naast die twee), zodat een
  // eenmaal geïmporteerde agenda niet elke sessie opnieuw een klik vraagt; een
  // ontbrekende key valt terug op `false`, dus geen migratie nodig.
  const connectionState = useConnections(currentUser?.id);
  const outlookConnection = connectionState.connections.find(
    c => c.provider === 'outlook' && c.status === 'connected'
  ) || null;
  // Mag de agenda meedoen? Een nog-ladende koppelingsstatus telt als "ja", zodat
  // de cache-seed bij een herlaad niet op het netwerk hoeft te wachten; een
  // uitsluitsel "niet verbonden" zet hem uit en maakt daarmee `eventsByDate`
  // leeg — de enige plek waar dat geregeld hoeft te worden.
  const agendaActive = CONNECTIONS_ENABLED && agendaShown && (connectionState.loading || !!outlookConnection);
  const {
    eventsByDate: outlookEventsByDate,
    loading: outlookAgendaLoading,
    error: outlookAgendaError,
    lastSyncedAt: outlookLastSyncedAt,
    refetch: refetchOutlookAgenda,
  } = useOutlookEvents({
    active: agendaActive,
    enabled: agendaActive && !!outlookConnection && view === 'productivity',
    weekDays,
    connectionId: outlookConnection?.id,
    todayKey,
  });

  // Geen wees-afspraken van een verbroken koppeling (S07d): zodra deze
  // instantie leert dat Outlook niet meer verbonden is terwijl dat eerder wel
  // zo was, wist dit zowel de device-local cache als de "getoond"-vlag. Een
  // nog-onbekende status (netwerk nog bezig, offline) telt bewust niet als
  // "verbroken" — anders zou een tijdelijke laad-hik al de cache wissen.
  const wasOutlookConnectedRef = useRef(false);

  // Device-local "laatst weggeschreven om"-log voor "Zet in agenda" (S12,
  // src/utils/calendarWriteLog.js) — per dateKey de ISO-tijd van de laatste
  // geslaagde write. Geladen bij mount zodat de regel een herlaad overleeft
  // (AC11); leeft verder alleen in state (geen sync, zie de module zelf).
  const [calendarWriteLog, setCalendarWriteLog] = useState({});
  useEffect(() => {
    let cancelled = false;
    readCalendarWriteLog().then((log) => {
      if (!cancelled) setCalendarWriteLog(log);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (connectionState.loading) return;
    if (wasOutlookConnectedRef.current && !outlookConnection) {
      clearAgendaCache();
      // De meenemen-selectie hoort bij de agendadata en gaat dus mee weg: geen
      // wees-ids van afspraken die niemand meer kan zien.
      clearAgendaSelection();
      setAgendaSelection([]);
      setAgendaShown(false);
      // Idem voor het write-log (S12): een verbroken koppeling laat geen
      // "bijgewerkt om"-regel achter voor een agenda die niemand meer kan
      // bijwerken.
      clearCalendarWriteLog();
      setCalendarWriteLog({});
    }
    wasOutlookConnectedRef.current = !!outlookConnection;
  }, [outlookConnection, connectionState.loading]);

  const handleImportOrRefreshAgenda = useCallback(() => {
    if (!agendaShown) {
      setAgendaShown(true);
    } else {
      refetchOutlookAgenda();
    }
  }, [agendaShown, refetchOutlookAgenda]);

  // Na de opruimknop in Instellingen (S12/#155, CalendarCleanupSection): het
  // device-local "Agenda bijgewerkt om …"-log wist mee (zelfde reden als bij
  // het verbreken van de koppeling hierboven — het gaat over blokken die er
  // niet meer zijn) en de agendaweergave in de Planner ververst zich meteen,
  // zodat verwijderde blokken niet nog even "extern" blijven staan (AC8).
  const handleCalendarBlocksCleaned = useCallback(() => {
    clearCalendarWriteLog();
    setCalendarWriteLog({});
    refetchOutlookAgenda();
  }, [refetchOutlookAgenda]);

  // ---- Trello-borden (S08, meerdere accounts sinds #120) --------------------
  // Hergebruikt de bestaande useConnections-instantie hierboven (geen tweede,
  // zie de slice-spec) om alle verbonden Trello-rijen af te leiden — niet
  // langer de ene rij van vóór #120 (de S08-Poort-0-aanname "één
  // Trello-account per gebruiker" is vervallen).
  const trelloConnections = useMemo(
    () => connectionState.connections.filter(c => c.provider === 'trello' && c.status === 'connected'),
    [connectionState.connections]
  );
  const trelloConnectionIds = useMemo(
    () => trelloConnections.map(c => c.id),
    [trelloConnections]
  );
  const trelloConnectionIdsKey = trelloConnectionIds.slice().sort().join(',');
  // Voor ConnectionsSection/TrelloBoardPicker: naam + id per verbonden
  // account, al bekend zonder op de lazy bord-fetch te wachten.
  const trelloAccounts = useMemo(
    () => trelloConnections.map(c => ({ connectionId: c.id, label: c.label || '' })),
    [trelloConnections]
  );
  const trelloVisible = CONNECTIONS_ENABLED && getSourcePref(sourcePrefs, 'trello').visible;

  // Bordkeuze (welk bord telt mee, en welke lijst daarbinnen "altijd" is) is
  // device-local (zie utils/trelloBoardPrefs.js) en overleeft dus geen sync,
  // net als agendaSelection hierboven. Geseed uit opslag bij mount en telkens
  // wanneer de verbonden accounts veranderen. `connectionState.loading` telt
  // als "nog onbekend" (readTrelloBoardPrefs slaat het prunen dan over) zodat
  // de bordselectie niet even verdwijnt vóórdat de koppelingsstatus bekend is;
  // ná het laden prunet elke wijziging in de accountlijst borden van een
  // inmiddels verbroken account (AC4), zonder de héle selectie te wissen.
  const [trelloBoardPrefs, setTrelloBoardPrefsState] = useState({ boards: {} });
  useEffect(() => {
    let cancelled = false;
    readTrelloBoardPrefs(connectionState.loading ? null : trelloConnectionIds).then(prefs => {
      if (!cancelled) setTrelloBoardPrefsState(prefs);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trelloConnectionIdsKey, connectionState.loading]);

  // Setter die zowel de state als de opslag bijwerkt (zelfde vorm als
  // `setSourcePrefs`: accepteert een updater-functie of een waarde).
  const setTrelloBoardPrefs = useCallback((updater) => {
    setTrelloBoardPrefsState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      writeTrelloBoardPrefs({ boards: next.boards });
      return next;
    });
  }, []);

  const trelloIncludedBoardPairs = useMemo(
    () => includedBoardPairs(trelloBoardPrefs),
    [trelloBoardPrefs]
  );

  // Mag Trello meedoen? Een nog-ladende koppelingsstatus telt als "ja"
  // (zelfde reden als agendaActive hierboven: de cache-seed hoeft niet op het
  // netwerk te wachten). De oog-toggle op de Trello-rij is de aan/uit-
  // schakelaar voor heel Trello (zie de kernbeslissing in de slice-spec).
  const trelloActive = trelloVisible && (connectionState.loading || trelloConnections.length > 0);
  const {
    boards: trelloCacheBoards,
    loading: trelloCardsLoading,
    error: trelloCardsError,
    lastSyncedAt: trelloLastSyncedAt,
    refetch: refetchTrelloCards,
  } = useTrelloCards({
    active: trelloActive,
    enabled: trelloActive && trelloConnections.length > 0 && trelloIncludedBoardPairs.length > 0,
    boardPairs: trelloIncludedBoardPairs,
    connectionIds: connectionState.loading ? null : trelloConnectionIds,
  });

  // Geen wees-projecten wanneer het láátste Trello-account wordt verbroken
  // (AC5): zelfde gedrag als vandaag — cache, bordselectie en de eigen
  // dag/tijd/duur per kaart (`sourceItemPrefs`) worden gewist zodra deze
  // instantie leert dat er geen enkele Trello-connectie meer over is terwijl
  // dat eerder wel zo was. Eén van meerdere accounts verbreken (AC4) hoeft
  // hier geen actie: de effecten hierboven prunen de borden van dat account
  // al uit prefs/cache zodra `trelloConnectionIds` krimpt, en de
  // kaart-overrides van dat account blijven bewust staan (per-kaart-id,
  // onschadelijk zolang de kaart niet meer bestaat, en her-koppelen van
  // hetzelfde account zou anders onnodig duur worden).
  const wasAnyTrelloConnectedRef = useRef(false);
  useEffect(() => {
    if (connectionState.loading) return;
    if (wasAnyTrelloConnectedRef.current && trelloConnections.length === 0) {
      clearTrelloCache();
      clearTrelloBoardPrefs();
      setTrelloBoardPrefsState({ boards: {} });
      setSourceItemPrefs(prev => clearOverridesWithPrefix(prev, TRELLO_CARD_ID_PREFIX));
    }
    wasAnyTrelloConnectedRef.current = trelloConnections.length > 0;
  }, [trelloConnections.length, connectionState.loading]);

  // Afgeleide Trello-projects-modules (de kernbeslissing in de slice-spec):
  // leven alleen in het geheugen, nooit in `modules`/settings, dus
  // `setModules` raakt ze nooit (read-only is daarmee afdwingbaar). Gated op
  // de oog-toggle: uit betekent geen Trello-projecten, nergens. `allModules`
  // is de lijst die de Vandaag-feed, de auto-planner, ProjectsView en de
  // Planner gebruiken; `modules` (settings-only) blijft voor SettingsModal,
  // ModuleEditor, CollectionsView en InsightView (zie de prop-routing-tabel
  // in de slice-spec).
  // De mapper blijft puur "cache + prefs -> modules"; de duur/tijd die de
  // gebruiker zelf op een kaart zette wordt er hier read-time overheen
  // gemerged (sourceItemPrefs.js). Zo hoeft geen enkele consumer
  // (dayTimeline, TaskPoolPanel, de indeler) van het bestaan te weten.
  // `buildTrelloModules` blijft ongewijzigd (#120): elk bord draagt zijn
  // eigen `connectionId` al in de cache, dus de losse `connectionId`-optie
  // hier is voor meerdere accounts niet meer eenduidig en wordt weggelaten.
  const trelloModules = useMemo(() => {
    if (!trelloVisible) return [];
    return applyItemOverrides(buildTrelloModules(
      { boards: trelloCacheBoards },
      trelloBoardPrefs,
      { color: getSourcePref(sourcePrefs, 'trello').color },
    ), sourceItemPrefs);
  }, [trelloVisible, trelloCacheBoards, trelloBoardPrefs, sourcePrefs, sourceItemPrefs]);

  // ---- GitHub-repo's (S09) --------------------------------------------------
  // Hergebruikt dezelfde useConnections-instantie (connectionState) om ook de
  // GitHub-connectie af te leiden — spiegelt de Trello-blok hierboven.
  const githubConnection = connectionState.connections.find(
    c => c.provider === 'github' && c.status === 'connected'
  ) || null;
  const githubVisible = CONNECTIONS_ENABLED && getSourcePref(sourcePrefs, 'github').visible;

  // Repo-keuze (welke repo telt mee) is device-local (zie
  // utils/githubRepoPrefs.js) en overleeft dus geen sync, net als
  // trelloBoardPrefs hierboven. Geseed uit opslag bij mount en telkens
  // wanneer de connectie verandert (na opnieuw koppelen nooit andermans
  // repo-selectie hergebruiken, zie readGithubRepoPrefs).
  const [githubRepoPrefs, setGithubRepoPrefsState] = useState({ repos: {} });
  useEffect(() => {
    let cancelled = false;
    readGithubRepoPrefs(githubConnection?.id).then(prefs => {
      if (!cancelled) setGithubRepoPrefsState(prefs);
    });
    return () => { cancelled = true; };
  }, [githubConnection?.id]);

  const setGithubRepoPrefs = useCallback((updater) => {
    setGithubRepoPrefsState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      writeGithubRepoPrefs({ connectionId: githubConnection?.id, repos: next.repos });
      return next;
    });
  }, [githubConnection?.id]);

  const githubIncludedRepoIds = useMemo(
    () => includedRepoIds(githubRepoPrefs),
    [githubRepoPrefs]
  );

  // Mag GitHub meedoen? Een nog-ladende koppelingsstatus telt als "ja"
  // (zelfde reden als trelloActive hierboven). De oog-toggle op de
  // GitHub-rij is de aan/uit-schakelaar voor heel GitHub (AC8).
  const githubActive = githubVisible && (connectionState.loading || !!githubConnection);
  const {
    repos: githubCacheRepos,
    loading: githubIssuesLoading,
    error: githubIssuesError,
    lastSyncedAt: githubLastSyncedAt,
    refetch: refetchGithubIssues,
  } = useGithubIssues({
    active: githubActive,
    enabled: githubActive && !!githubConnection && githubIncludedRepoIds.length > 0,
    repoIds: githubIncludedRepoIds,
    connectionId: githubConnection?.id,
  });

  // Geen wees-projecten van een verbroken koppeling (AC11): zowel de
  // issues-cache als de repo-keuze gaan mee weg zodra deze instantie leert
  // dat GitHub niet meer verbonden is terwijl dat eerder wel zo was.
  const wasGithubConnectedRef = useRef(false);
  useEffect(() => {
    if (connectionState.loading) return;
    if (wasGithubConnectedRef.current && !githubConnection) {
      clearGithubCache();
      clearGithubRepoPrefs();
      setGithubRepoPrefsState({ repos: {} });
      // Zie de Trello-tak hierboven.
      setSourceItemPrefs(prev => clearOverridesWithPrefix(prev, GITHUB_ISSUE_ID_PREFIX));
    }
    wasGithubConnectedRef.current = !!githubConnection;
  }, [githubConnection, connectionState.loading]);

  // Afgeleide GitHub-projects-modules (zelfde kernbeslissing als Trello):
  // leven alleen in het geheugen, nooit in `modules`/settings, dus
  // `setModules` raakt ze nooit (AC12, read-only is daarmee afdwingbaar).
  const githubModules = useMemo(() => {
    if (!githubVisible) return [];
    return applyItemOverrides(buildGithubModules(
      { repos: githubCacheRepos },
      githubRepoPrefs,
      { connectionId: githubConnection?.id, color: getSourcePref(sourcePrefs, 'github').color },
    ), sourceItemPrefs);
  }, [githubVisible, githubCacheRepos, githubRepoPrefs, githubConnection, sourcePrefs, sourceItemPrefs]);

  // Terughaal-lijst voor Instellingen -> Koppelingen (V07). Lazy: zolang niets
  // verborgen is kost dit niets extra (AC7) -- de vroege return hieronder
  // slaat het opnieuw opbouwen van de modules over. Zodra er wél iets
  // verborgen is bouwt hij de ONGEFILTERDE afgeleide modules (dus zonder
  // `applyItemOverrides`, en zonder de `trelloVisible`/`githubVisible`-gate
  // van de memo's hierboven): een verborgen kaart moet hier immers wél
  // meekomen, terwijl `trelloModules`/`githubModules` hem juist wegfilteren.
  // Titels komen zo uit de device-local cache (trelloCacheBoards/
  // githubCacheRepos), nooit uit de gesyncte `sourceItemPrefs` zelf (zie de
  // privacy-kop in sourceItemPrefs.js).
  const hiddenSourceItems = useMemo(() => {
    // Met de koppelingen uit (#169) is er niets om terug te halen: de kaarten
    // zijn niet zichtbaar en de lijst blijft leeg.
    if (!CONNECTIONS_ENABLED) return [];
    const hasHidden = Object.keys(sourceItemPrefs).some(k => sourceItemPrefs[k]?.hidden);
    if (!hasHidden) return [];
    const rawTrelloModules = buildTrelloModules(
      { boards: trelloCacheBoards },
      trelloBoardPrefs,
      { color: getSourcePref(sourcePrefs, 'trello').color },
    );
    const rawGithubModules = buildGithubModules(
      { repos: githubCacheRepos },
      githubRepoPrefs,
      { connectionId: githubConnection?.id, color: getSourcePref(sourcePrefs, 'github').color },
    );
    return collectHiddenItems([...rawTrelloModules, ...rawGithubModules], sourceItemPrefs);
  }, [sourceItemPrefs, trelloCacheBoards, trelloBoardPrefs, githubCacheRepos, githubRepoPrefs, githubConnection, sourcePrefs]);

  const allModules = useMemo(
    () => [...modules, ...trelloModules, ...githubModules],
    [modules, trelloModules, githubModules]
  );

  // Welke agendapunten als bezette tijd meetellen bij "deel mijn dag in".
  // Opt-in (leeg = niets telt mee) en device-local, zie utils/agendaSelection.js
  // — daarom eigen state en niet in `settings` zoals `agendaShown`/`sourcePrefs`.
  const [agendaSelection, setAgendaSelection] = useState([]);
  useEffect(() => {
    let cancelled = false;
    readAgendaSelection().then(ids => {
      if (!cancelled) setAgendaSelection(ids);
    });
    return () => { cancelled = true; };
  }, []);

  // Welke planner-provider "deel mijn dag in" gebruikt (S11). Device-lokaal
  // (zie utils/plannerProvider.js) om dezelfde reden als agendaSelection
  // hierboven: eigen state, niet in `settings`.
  const [plannerProvider, setPlannerProviderState] = useState(DEFAULT_PLANNER_PROVIDER);
  useEffect(() => {
    let cancelled = false;
    readPlannerProvider().then(value => {
      if (!cancelled) setPlannerProviderState(value);
    });
    return () => { cancelled = true; };
  }, []);

  const updatePlannerProvider = useCallback((partial) => {
    setPlannerProviderState(prev => {
      const next = { ...prev, ...partial };
      writePlannerProvider(next);
      return next;
    });
  }, []);

  const handleToggleAgendaBlock = useCallback((blockId) => {
    const next = agendaSelection.includes(blockId)
      ? agendaSelection.filter(id => id !== blockId)
      : [...agendaSelection, blockId];
    // Snoeien tegen de nu bekende agenda, zodat ids van verlopen of
    // geannuleerde afspraken bij elke klik vanzelf wegvallen.
    const knownIds = new Set(
      Object.values(outlookEventsByDate || {}).flat().map(b => b.id)
    );
    const pruned = pruneSelection(next, knownIds);
    setAgendaSelection(pruned);
    writeAgendaSelection(pruned);
  }, [agendaSelection, outlookEventsByDate]);

  const handleOpenConnections = useCallback(() => {
    setSettingsInitialTab('account');
    setShowSettings(true);
  }, []);

  // ---- "Deel mijn dag in" (S05) -------------------------------------------
  // Bouwt de input voor de pure planDay-motor voor één dag: candidates zijn
  // pool-items zonder tijd, fixed zijn items die al een tijd hebben.
  // Spiegelt dayTimeline.js' bronnen (project-subgoals + customTasks, incl.
  // gematerialiseerde recurring via weekDays, plus de module-items) maar leest
  // daar bovenop `autoPlan` — dat veld heeft de Dag-tijdlijn zelf niet nodig.
  // `meta` onthoudt per key de weergave-info (label/kleur/soort) voor de
  // pending-blokken; planDay zelf blijft puur en krijgt alleen platte data.
  const buildPlanInputs = useCallback((dateKey) => {
    const day = weekDays.find(d => d.dateKey === dateKey);
    const dayTasks = day?.customTasks || [];
    const dayModuleData = day?.moduleData || {};
    const candidates = [];
    const fixed = [];
    const meta = {};
    let order = 0;

    // allModules (niet modules): een Trello-subgoal met een due-datum vandaag
    // of uit de altijd-lijst heeft `autoPlan: true` (trelloModules.js), en een
    // open GitHub-issue heeft dat sowieso (githubModules.js, S09 AC5) — beide
    // mogen dus meedoen aan "deel mijn dag in", ook al is de module zelf niet
    // in settings te vinden. Toepassen werkt daar ook echt: de tijd landt in
    // sourceItemPrefs in plaats van op de module (zie moveItemToDay).
    allModules.forEach(mod => {
      if (!mod.enabled || mod.type !== 'projects') return;
      (mod.subjects || []).forEach(subject => {
        (subject.subgoals || []).forEach(goal => {
          const isFreeBlock = !!goal.freeBlock;
          const isDueToday = goal.deadline === dateKey;
          if (!isFreeBlock && !isDueToday) return;
          const key = subgoalKey(mod.id, subject.id, goal.id);
          meta[key] = { label: goal.label, color: mod.color, kind: 'projecttaak' };
          if (goal.time) {
            fixed.push({ time: goal.time, duration: goal.duration });
          } else if (goal.autoPlan) {
            candidates.push({ key, duration: goal.duration, window: goal.window || '', deepWork: !!goal.deepWork, order: order++ });
          }
        });
      });
    });

    const tasksModuleColor = modules.find(m => m.enabled && m.type === 'tasks')?.color;
    dayTasks.forEach(task => {
      const key = taskKey(task.id);
      meta[key] = { label: task.text, color: tasksModuleColor, kind: 'losseTaak' };
      if (task.time) {
        fixed.push({ time: task.time, duration: task.duration });
      } else if (task.autoPlan) {
        candidates.push({ key, duration: task.duration, window: task.window || '', deepWork: !!task.deepWork, order: order++ });
      }
    });

    // Module-items/-blokken (S10c): effectieve tijd (dagafwijking uit
    // dayModuleData, anders de standaardtijd uit de moduleconfig) gezet
    // betekent `fixed`, anders `candidates`. Routines kennen bewust één
    // opt-in — `planInDay`, dezelfde poort die `buildDayTimeline` gebruikt om
    // ze in de takenpool te zetten — zodat wat in de pool staat ook echt
    // meedoet met "deel mijn dag in". Losse taken en projecttaken hierboven
    // houden hun eigen `autoPlan`-vinkje; die staan altijd in de pool en
    // hebben dus wél een tweede keuze nodig.
    modules.forEach(mod => {
      if (!mod.enabled || !mod.planInDay) return;
      if (!['checklist', 'choice', 'counter'].includes(mod.type)) return;

      if (mod.type === 'checklist' && mod.planGranularity !== 'block') {
        (mod.items || []).forEach(item => {
          if (item.planInDay === false) return;
          const key = moduleItemKey(mod.id, item.id);
          meta[key] = { label: item.label, color: mod.color, kind: 'routine' };
          const effectiveTime = dayModuleData[mod.id]?.[item.id]?.plannedTime ?? item.time;
          if (effectiveTime) {
            fixed.push({ time: effectiveTime, duration: item.duration });
          } else {
            candidates.push({ key, duration: item.duration, window: item.window || '', deepWork: false, order: order++ });
          }
        });
        return;
      }

      const key = moduleBlockKey(mod.id);
      meta[key] = { label: resolveModuleName(mod, t), color: mod.color, kind: 'routine' };
      const effectiveTime = dayModuleData[mod.id]?.plannedTime ?? mod.time;
      if (effectiveTime) {
        fixed.push({ time: effectiveTime, duration: mod.duration });
      } else {
        candidates.push({ key, duration: mod.duration, window: mod.window || '', deepWork: false, order: order++ });
      }
    });

    // S11: elke candidate draagt zijn eigen label (uit `meta`) mee, zodat een
    // AI-provider (local.js/server.js) een leesbare prompt kan bouwen zonder
    // dat `meta` zelf de grens van deze functie hoeft over te steken. `planDay`
    // negeert het onbekende veld gewoon.
    candidates.forEach(c => { c.label = meta[c.key]?.label || ''; });

    return { candidates, fixed, meta };
  }, [weekDays, allModules, modules, t]);

  // Past één plan-toewijzing toe via de bestaande cross-day-handler
  // (moveItemToDay dekt zowel losse taken, gematerialiseerde recurring als
  // project-subgoals) — dezelfde dag als bron en doel, want de indeler werkt
  // op de geselecteerde dag zelf (geen dag-wissel). Reikt de id door van een
  // taak die hierbij voor het eerst gematerialiseerd is (zie moveItemToDay).
  const applyPendingAssignment = useCallback((dateKey, key, time) => (
    moveItemToDay(key, dateKey, dateKey, time)
  ), [moveItemToDay]);

  // Legt de HUIDIGE staat van één item vast, vóór het indelen erover heen
  // schrijft. Bewust een echte snapshot en geen reconstructie: moveItemToDay
  // zet naast `time` ook `deadline`, dus "de tijd weer wissen" laat een
  // deadline achter die een vrij-blok-taak nooit had. Nooit uit pendingPlan
  // lezen — die is bij het indeel-moment gevuld en kan in de propose-stand
  // verouderd zijn.
  const snapshotItem = useCallback((dateKey, itemKey) => {
    const parsed = parseItemKey(itemKey);

    if (parsed.kind === 'subgoal') {
      // Bronitem: de override-map is hier de bron van waarheid, want de bron
      // zelf (Trello/GitHub) kent geen dag-binding en geen tijd. `duration`
      // blijft buiten de snapshot: de indeler raakt die niet aan.
      if (isSourceItemId(parsed.goalId)) {
        const pref = getSourceItemPref(sourceItemPrefs, parsed.goalId);
        return { kind: 'sourceItem', goalId: parsed.goalId, dateKey: pref.dateKey, time: pref.time };
      }

      // Lokale subgoals staan in `modules`, niet in `allModules`.
      const mod = modules.find(m => m.id === parsed.moduleId);
      const subject = (mod?.subjects || []).find(s => s.id === parsed.subjectId);
      const goal = (subject?.subgoals || []).find(g => String(g.id) === parsed.goalId);
      if (!goal) return null;
      return {
        kind: 'subgoal',
        moduleId: parsed.moduleId,
        subjectId: parsed.subjectId,
        goalId: parsed.goalId,
        deadline: goal.deadline,
        time: goal.time,
      };
    }

    // Een module-item/-blok (S10c) heeft zijn dagafwijking in `moduleData` van
    // díé dag, niet in `modules` zelf — de snapshot legt dus alleen
    // `plannedTime` vast (undo zet die terug, nooit de configstandaard aan).
    if (parsed.kind === 'moduleItem') {
      const data = readModuleDataForDay(dateKey, parsed.moduleId);
      return { kind: 'moduleItem', moduleId: parsed.moduleId, itemId: parsed.itemId, plannedTime: data[parsed.itemId]?.plannedTime };
    }

    if (parsed.kind === 'moduleBlock') {
      const data = readModuleDataForDay(dateKey, parsed.moduleId);
      return { kind: 'moduleBlock', moduleId: parsed.moduleId, plannedTime: data.plannedTime };
    }

    if (parsed.kind !== 'task') return null;
    // Een virtuele instantie bestaat nog niet; die levert bij het toepassen een
    // 'createdTask'-entry op (zie applyAssignments), niet een 'task'-entry.
    if (parseVirtualTaskId(parsed.taskId)) return null;
    const task = readTasksForDay(dateKey).find(t => String(t.id) === parsed.taskId);
    if (!task) return null;
    return { kind: 'task', taskId: parsed.taskId, time: task.time };
  }, [modules, sourceItemPrefs, readTasksForDay, readModuleDataForDay]);

  // Past een reeks toewijzingen toe en levert de undo-entries. Eén weg voor
  // zowel de direct-stand als "alles overnemen". De snapshots worden binnen
  // dezelfde render-closure gelezen, dus elke entry ziet de staat van vóór de
  // hele indeling — React verwerkt de setStates pas na afloop.
  const applyAssignments = useCallback((dateKey, assignments) => {
    const entries = [];
    assignments.forEach(a => {
      const before = snapshotItem(dateKey, a.key);
      const createdTaskId = applyPendingAssignment(dateKey, a.key, a.time);
      if (createdTaskId) entries.push({ kind: 'createdTask', taskId: createdTaskId });
      else if (before) entries.push(before);
    });
    return entries;
  }, [snapshotItem, applyPendingAssignment]);

  // Zet een snapshot terug: per bron één schrijfactie, niet één per item. Een
  // item dat er inmiddels niet meer is matcht simpelweg niet en wordt stil
  // overgeslagen — nooit opnieuw aanmaken.
  const restorePlanSnapshot = useCallback(({ dateKey, entries }) => {
    const subgoalEntries = entries.filter(e => e.kind === 'subgoal');
    const sourceEntries = entries.filter(e => e.kind === 'sourceItem');
    const taskEntries = entries.filter(e => e.kind === 'task');
    const createdIds = entries.filter(e => e.kind === 'createdTask').map(e => e.taskId);
    const moduleItemEntries = entries.filter(e => e.kind === 'moduleItem');
    const moduleBlockEntries = entries.filter(e => e.kind === 'moduleBlock');

    // `withItemOverride` normaliseert mee, dus het terugdraaien van een
    // eerste-keer-tijd laat geen lege entry achter in de map.
    if (sourceEntries.length) {
      setSourceItemPrefs(prev => sourceEntries.reduce(
        (acc, e) => withItemOverride(acc, e.goalId, { dateKey: e.dateKey, time: e.time }),
        prev,
      ));
    }

    if (subgoalEntries.length) {
      setModules(prev => prev.map(m => {
        const forModule = subgoalEntries.filter(e => e.moduleId === m.id);
        if (!forModule.length) return m;
        return {
          ...m,
          subjects: (m.subjects || []).map(s => {
            const forSubject = forModule.filter(e => e.subjectId === s.id);
            if (!forSubject.length) return s;
            return {
              ...s,
              subgoals: (s.subgoals || []).map(g => {
                const entry = forSubject.find(e => e.goalId === String(g.id));
                return entry ? { ...g, deadline: entry.deadline, time: entry.time } : g;
              }),
            };
          }),
        };
      }));
    }

    if (taskEntries.length || createdIds.length) {
      writeTasksForDay(dateKey, tasks => tasks
        .filter(t => !createdIds.includes(String(t.id)))
        .map(t => {
          const entry = taskEntries.find(e => e.taskId === String(t.id));
          return entry ? { ...t, time: entry.time } : t;
        }));
    }

    // Module-items (S10c): per module één schrijfactie, ook als er meerdere
    // items van dezelfde module zijn teruggedraaid — zelfde "één schrijfactie
    // per bron"-principe als de subgoal-tak hierboven.
    if (moduleItemEntries.length) {
      const moduleIds = [...new Set(moduleItemEntries.map(e => e.moduleId))];
      moduleIds.forEach(moduleId => {
        const forModule = moduleItemEntries.filter(e => e.moduleId === moduleId);
        writeModuleDataForDay(dateKey, moduleId, prev => forModule.reduce((acc, e) => {
          const data = normalizeChecklistItemData(acc[e.itemId]);
          return { ...acc, [e.itemId]: { ...data, plannedTime: e.plannedTime } };
        }, prev));
      });
    }

    if (moduleBlockEntries.length) {
      moduleBlockEntries.forEach(e => {
        writeModuleDataForDay(dateKey, e.moduleId, prev => ({ ...prev, plannedTime: e.plannedTime }));
      });
    }
  }, [writeTasksForDay, writeModuleDataForDay]);

  // Snapshot van de laatste indeling. Ephemeer, net als pendingPlan: na een
  // herlaadbeurt is er niets meer terug te draaien. Eén tegelijk — een nieuwe
  // indeling vervangt de vorige.
  const [planUndo, setPlanUndo] = useState(null);
  // Ref-spiegel omdat de toast zijn onAction in state bewaart: undoLastPlan
  // moet daarom een stabiele identiteit hebben én zelf idempotent zijn. Zonder
  // deze guard zou "toast-undo" gevolgd door "knop-undo" de snapshot twee keer
  // toepassen.
  const planUndoRef = useRef(null);

  const rememberPlanUndo = useCallback((snapshot) => {
    planUndoRef.current = snapshot;
    setPlanUndo(snapshot);
  }, []);

  const undoLastPlan = useCallback(() => {
    const snapshot = planUndoRef.current;
    if (!snapshot) return;
    planUndoRef.current = null;
    setPlanUndo(null);
    restorePlanSnapshot(snapshot);
  }, [restorePlanSnapshot]);

  // Bouwt de gebruiksvriendelijke melding over welke provider de indeling
  // maakte (S11): niets bij de stille default (`heuristic`, geen fallback —
  // AC2 wil hier expliciet geen extra ruis), anders óf "ingedeeld met <ai>"
  // óf de fallback-uitleg. Gebruikt door zowel de direct-stand-toast
  // hieronder als `pendingPlan` (gerenderd door WeekView's PendingPlanBar).
  const describePlanProvider = useCallback(({ providerUsed, fallbackFrom, fallbackReason }) => {
    if (fallbackFrom) {
      return t('planner.provider.fallbackNotice', {
        provider: t(`planner.provider.names.${fallbackFrom}`),
        reason: t(`planner.provider.reasons.${fallbackReason}`),
      });
    }
    if (providerUsed && providerUsed !== 'heuristic') {
      return t('planner.provider.usedNotice', { provider: t(`planner.provider.names.${providerUsed}`) });
    }
    return null;
  }, [t]);

  // Hoofd-handler: verzamelt candidates/fixed voor `dateKey`, leidt dayStart
  // af uit een actieve slaap-module (of de nette fallback) en vertakt op
  // planMode. `notify` is optioneel en alleen nodig voor de ongedaan-maken-
  // toast van de direct-stand; App.jsx zelf zit niet onder ToastProvider, dus
  // de aanroeper (ProductivitySuiteView, wél een ToastProvider-kind) geeft
  // zijn eigen `showToast` mee. Async sinds S11: `planWithProvider` kan een
  // netwerkcall zijn (local/server-provider), met altijd een fallback naar de
  // synchrone heuristiek als die faalt (AC4).
  const handleShareDay = useCallback(async (dateKey, notify) => {
    const { candidates, fixed, meta } = buildPlanInputs(dateKey);
    // Twee lege uitkomsten die er van buitenaf identiek uitzien maar een
    // andere oorzaak hebben: hier stond er niets zonder tijd klaar, verderop
    // vond de indeler geen vrije ruimte. Zonder melding lijkt de knop stuk.
    if (candidates.length === 0) {
      if (typeof notify === 'function') notify({ message: t('planner.toast.nothingToPlan') });
      return;
    }

    const sleepModule = modules.find(m => m.enabled && m.type === 'sleep');
    const wake = sleepModule ? goalsForNight(sleepModule.goals, parseDateKey(dateKey)).wake : null;
    const dayStart = wake || PLAN_DAY_START_FALLBACK;

    // Twee onafhankelijke filters bepalen wat bezette tijd is. Het oog per bron
    // (SourcesPanel) zegt of de bron überhaupt meedoet — dat filter houdt "deel
    // mijn dag in" gelijk aan wat er in het rooster staat (WeekView filtert
    // dezelfde blokken op dezelfde manier). Het vinkje per agendapunt zegt
    // daarbinnen of díé afspraak de dag dichtzet; niet aangevinkt betekent dat
    // de planner er gewoon overheen mag plannen.
    const visibleAgendaBlocks = (outlookEventsByDate[dateKey] || []).filter(
      (b) => getSourcePref(sourcePrefs, b.source?.provider).visible
        && agendaSelection.includes(b.id)
    );

    const { assignments, explanation, providerUsed, fallbackFrom, fallbackReason } = await planWithProvider({
      providerId: plannerProvider.providerId,
      candidates,
      fixed,
      external: externalBlocksForDay(visibleAgendaBlocks, dateKey),
      dayStart,
      dayEnd: PLAN_DAY_END,
      slotStep: DEFAULT_BLOCK_MINUTES,
      prefs: planPrefs,
      // Alleen de 'local'-provider heeft dit nodig (baseUrl/model voor
      // Ollama); 'server' leest niets uit `config` (die praat via de
      // JWT-fetch-laag, geen device-lokale settings).
      config: plannerProvider.local,
    });
    if (assignments.length === 0) {
      if (typeof notify === 'function') notify({ message: t('planner.toast.noRoom') });
      return;
    }

    const providerNotice = describePlanProvider({ providerUsed, fallbackFrom, fallbackReason });

    if (planMode === 'direct') {
      const entries = applyAssignments(dateKey, assignments);
      if (entries.length) rememberPlanUndo({ dateKey, entries });
      if (typeof notify === 'function') {
        notify({
          message: providerNotice ? `${t('planner.toast.planned')} ${providerNotice}` : t('planner.toast.planned'),
          actionLabel: t('common.undo'),
          onAction: undoLastPlan,
        });
      }
      return;
    }

    setPendingPlan({
      dateKey,
      mode: planMode,
      explanation: explanation || null,
      providerUsed,
      fallbackFrom,
      fallbackReason,
      items: assignments.map(a => ({
        ...a,
        label: meta[a.key]?.label || '',
        color: meta[a.key]?.color,
        kind: meta[a.key]?.kind,
      })),
    });
  }, [buildPlanInputs, modules, planMode, planPrefs, sourcePrefs, agendaSelection, applyAssignments, rememberPlanUndo, undoLastPlan, t, outlookEventsByDate, plannerProvider, describePlanProvider]);

  // ---- "Zet in agenda" (S12) ----------------------------------------------
  // Bouwt de dag-tijdlijn voor `dateKey` zonder `handlers` — puur lezen, geen
  // toggle-functies nodig (dit voedt alleen de write, geen interactieve
  // weergave). Zelfde bron (`allModules`) en dezelfde tijdlijn als WeekView/de
  // takenpool: wat er in het rooster staat is wat er wordt weggeschreven
  // (AC5/AC10). `buildPlanInputs` hierboven is hiervoor bewust niet
  // hergebruikt: die levert alleen `{time, duration}` zonder key of label en
  // beantwoordt "wat mag de indeler plaatsen", niet "wat staat er gepland".
  const buildDayBlocks = useCallback((dateKey) => {
    const day = weekDays.find(d => d.dateKey === dateKey);
    if (!day) return [];
    return buildDayTimeline({
      modules: allModules,
      customTasks: day.customTasks,
      moduleData: day.moduleData,
      resolveName: mod => resolveModuleName(mod, t),
      referenceDate: day.date,
    });
  }, [weekDays, allModules, t]);

  // Bestemmingen die op dit moment aanstaan; leeg = geen knop en geen write
  // (AC12/AC18) — de aanroeper (ProductivitySuiteView) verbergt de knop zodra
  // dit leeg is of Outlook niet verbonden is.
  const calendarWriteDestinations = useMemo(
    () => activeCalendarDestinations(calendarWritePrefs),
    [calendarWritePrefs],
  );

  // Vooraanzicht voor de weekbevestiging (S12a, deel B, AC8): puur tellen,
  // geen netwerk — dezelfde tijdlijn als de write zelf, dus het aantal
  // blokken in de dialoog klopt met wat er straks weggeschreven wordt.
  const buildWeekWriteSummary = useCallback((dateKeys) => {
    const keys = dateKeys || [];
    const blockCount = keys.reduce(
      (total, dateKey) => total + buildCalendarBlocks(buildDayBlocks(dateKey), { dateKey }).length,
      0,
    );
    return { dayCount: keys.length, blockCount };
  }, [buildDayBlocks]);

  // Gedeelde kern achter zowel de dag- als de weekknop (S12a, deel B): bouwt
  // de blokken voor `dateKey` en schrijft ze weg. Geen toast/log/refetch hier
  // — dat verschilt tussen de dag- en de weekvariant (de weekvariant logt en
  // ververst pas één keer aan het eind, AC12) en blijft dus bij de
  // aanroepers.
  const writeDayToCalendar = useCallback(async (dateKey) => {
    const blocks = buildCalendarBlocks(buildDayBlocks(dateKey), { dateKey });
    const payload = buildWritePayload({ dateKey, blocks, destinations: calendarWriteDestinations });
    const result = await writeOutlookDay(payload);
    return { blocks, result };
  }, [calendarWriteDestinations, buildDayBlocks]);

  // Hoofd-handler achter de dagknop: schrijft via `writeDayToCalendar` en
  // ververst daarna de Outlook-agendaweergave zodat een net geschreven blok
  // niet even als "extern" wordt getoond. `notify` is optioneel, zelfde
  // constructie als `handleShareDay` hierboven (App.jsx zit zelf niet onder
  // ToastProvider). Functioneel ongewijzigd t.o.v. vóór S12a (AC13): één
  // klik, geen bevestiging.
  const handleWriteDayToCalendar = useCallback(async (dateKey, notify) => {
    if (calendarWriteDestinations.length === 0) return;

    try {
      const { blocks, result } = await writeDayToCalendar(dateKey);
      const log = await recordCalendarWrite(dateKey);
      setCalendarWriteLog(log);
      refetchOutlookAgenda();

      if (typeof notify === 'function') {
        if (result?.partial) {
          notify({ message: t('planner.calendar.toast.partial', { failed: result.failed || 0 }) });
        } else if (blocks.length === 0) {
          notify({ message: t('planner.calendar.toast.cleared') });
        } else {
          notify({ message: t('planner.calendar.toast.written') });
        }
      }
    } catch (err) {
      if (typeof notify !== 'function') return;
      // Scope-upgrade krijgt een eigen toast met actie (zelfde vorm als de
      // undo-toast van handleShareDay hierboven): "Opnieuw koppelen" roept
      // exact dezelfde functie aan als de Verbinden-knop in Instellingen,
      // nu mét een returnTo (S12a, deel A) zodat je na de consent terugkomt
      // op precies deze dag.
      if (err?.code === 'scope_upgrade_required') {
        notify({
          message: t('connections.errors.scopeUpgradeRequired'),
          actionLabel: t('planner.calendar.reconnect'),
          onAction: () => startOutlookConnect(buildPlannerReturnTo(dateKey)),
        });
        return;
      }
      const key = ERROR_KEYS[err?.code] || 'connections.errors.unexpected';
      notify({ message: `${t('planner.calendar.toast.failed')} ${t(key)}` });
    }
  }, [calendarWriteDestinations, writeDayToCalendar, refetchOutlookAgenda, t]);

  // Weekvariant van "Zet in agenda": schrijft `dateKeys` sequentieel weg
  // (Graph-rate-limits, zelfde afweging als `graphBatch` intern) en meldt het
  // eindresultaat geaggregeerd. `onProgress(index, total)` geeft de
  // aanroeper zichtbare voortgang (AC9); `refetchOutlookAgenda()` en de
  // schrijf-log draaien één keer aan het eind, niet per dag (AC12).
  const handleWriteWeekToCalendar = useCallback(async (dateKeys, notify, onProgress) => {
    const keys = dateKeys || [];
    if (calendarWriteDestinations.length === 0 || keys.length === 0) return;

    const writtenDateKeys = [];
    let failedDays = 0;
    let stopError = null;
    let stopDateKey = null;

    for (let i = 0; i < keys.length; i += 1) {
      const dateKey = keys[i];
      if (typeof onProgress === 'function') onProgress(i, keys.length);
      try {
        // eslint-disable-next-line no-await-in-loop
        const { result } = await writeDayToCalendar(dateKey);
        writtenDateKeys.push(dateKey);
        if (result?.partial) failedDays += 1;
      } catch (err) {
        if (WEEK_WRITE_STOP_CODES.includes(err?.code)) {
          stopError = err;
          stopDateKey = dateKey;
          break;
        }
        failedDays += 1;
      }
    }

    if (writtenDateKeys.length > 0) {
      const log = await recordCalendarWrites(writtenDateKeys);
      setCalendarWriteLog(log);
    }
    refetchOutlookAgenda();

    if (typeof notify !== 'function') return;

    if (stopError) {
      if (stopError.code === 'scope_upgrade_required') {
        notify({
          message: t('connections.errors.scopeUpgradeRequired'),
          actionLabel: t('planner.calendar.reconnect'),
          onAction: () => startOutlookConnect(buildPlannerReturnTo(stopDateKey)),
        });
      } else {
        const key = ERROR_KEYS[stopError.code] || 'connections.errors.unexpected';
        notify({ message: `${t('planner.calendar.toast.failed')} ${t(key)}` });
      }
      return;
    }

    if (failedDays > 0) {
      notify({ message: t('planner.calendar.toast.weekPartial', { failed: failedDays }) });
    } else {
      notify({ message: t('planner.calendar.toast.weekWritten') });
    }
  }, [calendarWriteDestinations, writeDayToCalendar, refetchOutlookAgenda, t]);

  // Eén voorstel-/concept-blok overnemen resp. vastzetten: schrijft via de
  // bestaande handler en haalt het item uit de ephemere pendingPlan-state.
  const acceptPendingItem = useCallback((key) => {
    setPendingPlan(prev => {
      if (!prev) return prev;
      const item = prev.items.find(i => i.key === key);
      if (item) applyPendingAssignment(prev.dateKey, key, item.time);
      const items = prev.items.filter(i => i.key !== key);
      return items.length ? { ...prev, items } : null;
    });
  }, [applyPendingAssignment]);

  const discardPendingItem = useCallback((key) => {
    setPendingPlan(prev => {
      if (!prev) return prev;
      const items = prev.items.filter(i => i.key !== key);
      return items.length ? { ...prev, items } : null;
    });
  }, []);

  // Bulk "alles overnemen" (propose-stand). Dit is hetzelfde moment als een
  // directe indeling — de hele dag wordt in één klik weggeschreven — dus het
  // levert dezelfde snapshot en dezelfde ongedaan-maken-toast op.
  //
  // De toewijzingen worden bewust búíten de setPendingPlan-updater toegepast:
  // een updater hoort puur te zijn, en onder StrictMode wordt hij dubbel
  // aangeroepen — wat de indeling twee keer zou toepassen.
  const acceptAllPending = useCallback((notify) => {
    if (!pendingPlan) return;
    const { dateKey, items } = pendingPlan;
    const entries = applyAssignments(dateKey, items);
    setPendingPlan(null);
    if (entries.length) rememberPlanUndo({ dateKey, entries });
    if (typeof notify === 'function') {
      notify({
        message: t('planner.toast.planned'),
        actionLabel: t('common.undo'),
        onAction: undoLastPlan,
      });
    }
  }, [pendingPlan, applyAssignments, rememberPlanUndo, undoLastPlan, t]);

  const discardAllPending = useCallback(() => setPendingPlan(null), []);

  // Concept-blokken zijn aanpasbaar vóór vastzetten (S03-slepen hergebruikt,
  // zie WeekView): dit verandert alleen de ephemere tijd in pendingPlan, nooit
  // de echte opslag — pas acceptPendingItem/acceptAllPending schrijft.
  const movePendingItem = useCallback((key, time) => {
    setPendingPlan(prev => {
      if (!prev) return prev;
      return { ...prev, items: prev.items.map(i => i.key === key ? { ...i, time } : i) };
    });
  }, []);

  // Streak calculation. moduleData is the source of truth for the active
  // date; for any other day, fall back to history (which is updated on save).
  const calculateStreak = (checkFn) => {
    const todayStr = fmtDateKey(new Date());
    const todayData = activeDateKey === todayStr ? { moduleData } : history[todayStr];
    const todayDone = todayData ? checkFn(todayData, new Date()) : false;

    let streak = todayDone ? 1 : 0;
    let d = addDays(new Date(), -1);

    while (true) {
      const dateStr = fmtDateKey(d);
      const dayData = dateStr === activeDateKey ? { moduleData } : history[dateStr];
      if (!dayData) break;
      if (!checkFn(dayData, d)) break;
      streak++;
      d = addDays(d, -1);
      if (streak > 365) break;
    }
    return streak;
  };

  const getModuleStreak = (mod) => {
    const setting = streakSettings[mod.id] || {};
    
    if (mod.type === 'checklist') {
      const requireAll = setting.requireAll !== false;
      return calculateStreak(d => {
        const data = d.moduleData?.[mod.id];
        if (!data) return false;
        if (requireAll) {
          return mod.items.every(i => isChecklistItemComplete(i, data[i.id]));
        }
        return mod.items.some(i => isChecklistItemComplete(i, data[i.id]));
      });
    }
    
    if (mod.type === 'choice') {
      return calculateStreak(d => d.moduleData?.[mod.id]?.completed);
    }
    
    if (mod.type === 'counter') {
      const goal = setting.minutesGoal ?? mod.dailyGoal ?? mod.dailyGoalMinutes ?? 0;
      return calculateStreak(d => {
        const md = d.moduleData?.[mod.id];
        const tot = md?.total ?? md?.minutes ?? 0;
        return goal > 0 && tot >= goal;
      });
    }

    if (mod.type === 'projects') {
      return calculateStreak(d => d.moduleData?.[mod.id]?.touchedToday === true);
    }

    if (mod.type === 'sleep') {
      return calculateStreak((dayData, date) => {
        const goals = goalsForNight(mod.goals, date);
        if (!goals?.bed || !goals?.wake) return false;
        return isOnTarget(dayData.moduleData?.[mod.id], goals, mod.toleranceMinutes ?? 15);
      });
    }

    return 0;
  };

  // Current calendar week, used by Today-side widgets like CounterModule's
  // "deze week" totals, die altijd de echte huidige week weerspiegelen.
  const currentWeekDates = Array.from({ length: 7 }, (_, i) => {
    return fmtDateKey(addDays(startOfWeek(new Date()), i));
  });
  const weekDates = currentWeekDates;

  const dayNames = shortWeekdayLabelsMondayFirst();

  // Oppervlakte-kleuren komen uit de CSS-variabele token-laag (index.css),
  // gekozen via data-style + data-theme op <html>. Het theme-object verwijst
  // naar de r-* helper-classes; light/dark en de weergavestijl worden dus in
  // CSS bepaald, niet meer via een darkMode-ternary hier.
  const theme = {
    bg: 'r-bg',
    card: 'r-card',
    cardSecondary: 'r-card-2',
    text: 'r-text',
    textSecondary: 'r-text-2',
    textMuted: 'r-text-muted',
    border: 'r-border',
    input: 'r-input',
    hover: 'r-hover',
    progressBg: 'r-progress',
    radiusCard: 'r-radius-card',
    radiusControl: 'r-radius-control',
    padCard: 'r-pad-card',
    padRow: 'r-pad-row',
    accentBg: 'r-accent-bg',
    accentText: 'r-accent-text',
    accentRing: 'r-accent-ring',
    accentWeak: 'r-accent-weak',
  };

  // Overall completion
  const enabledNonTaskModules = modules.filter(m => m.enabled && canCountInStreak(m.type));
  const totalCompletionItems = enabledNonTaskModules.reduce((sum, m) => {
    if (m.type === 'checklist') return sum + m.items.length;
    if (m.type === 'choice') return sum + 1;
    if (m.type === 'counter') return sum + 1;
    return sum;
  }, 0);
  const completedItems = enabledNonTaskModules.reduce((sum, m) => {
    const data = moduleData[m.id] || {};
    if (m.type === 'checklist') return sum + m.items.filter(i => isChecklistItemComplete(i, data[i.id])).length;
    if (m.type === 'choice') return sum + (data.completed ? 1 : 0);
    if (m.type === 'counter') {
      const goal = m.dailyGoal ?? m.dailyGoalMinutes ?? 0;
      const tot = data.total ?? data.minutes ?? 0;
      return sum + (goal > 0 && tot >= goal ? 1 : 0);
    }
    return sum;
  }, 0);
  const overallPercentage = totalCompletionItems > 0 ? (completedItems / totalCompletionItems) * 100 : 0;
  const todayFullyComplete = isDayFullyComplete(modules, { moduleData }, activeDate);

  if (!splashDone) {
    return (
      <SplashScreen
        ready={!loading && updateChecked}
        updating={updating}
        onDone={handleSplashDone}
        darkMode={darkMode}
      />
    );
  }

  if (!hasOnboarded) {
    return <OnboardingView onComplete={(selectedModules, profile) => {
      setModules(selectedModules);
      setHasOnboarded(true);
      setOnboardingProfile(profile);
      if (profile === 'health') {
        setAppMode('health');
        // Bied de rondleiding zacht aan (opt-in): start met het welkomkaartje.
        setTourWelcome(true);
        setTourCollapsed(false);
        setTourActive(true);
      }
    }} theme={theme} darkMode={darkMode} />;
  }

  const baseEnabledModules = allModules.filter(m => m.enabled && m.type !== 'collection' && m.type !== 'measurements' && m.type !== 'medication' && m.type !== 'bodymap' && m.type !== 'injectionSchedule');
  const enabledModules = appMode === 'health' ? baseEnabledModules.filter(isHealthModule) : baseEnabledModules;

  // #151: de losse drinkkaart verdwijnt uit de Vandaag-feed zolang een
  // ingeschakelde voedingsmodule ernaar wijst — hij wordt dan al ín die
  // voedingskaart gerenderd (zie renderTodayModule hieronder). Alleen hier
  // filteren, niet in `enabledModules` (dagvoortgang/streaks/gouden rand
  // tellen de drinkmodule nog gewoon mee) en niet in `renderTodayModule`
  // (die blijft elke module ook standalone kunnen renderen, voor
  // HealthView's `renderLogModule` en de gezondheids-rondleiding).
  const mergedDrinkIds = mergedDrinkModuleIds(modules);
  const todayVisibleModules = (editable
    ? enabledModules
    : enabledModules.filter(m => moduleStatusForDay(m, { moduleData }, activeDate) !== 'none')
  ).filter(m => !mergedDrinkIds.has(m.id));

  const renderTodayModule = (mod) => {
    if (mod.type === 'projects') {
      return (
        <ProjectsModule
          key={mod.id}
          module={mod}
          Icon={ICON_OPTIONS[mod.icon] || Sparkles}
          onOpen={(id) => { setSelectedProjectId(id); setView('projects'); }}
          // Een Trello-project (`mod.source`) is afgeleid en leeft niet in
          // `modules`/settings: `ModuleEditor`'s onSave zou hem anders bij het
          // opslaan alsnog aan `settings.modules` toevoegen (AC13). Geen
          // instellingen-knop dus, net als de rest van het read-only-pad.
          onEdit={mod.source ? undefined : () => setEditingModule(mod)}
          theme={theme}
        />
      );
    }
    if (mod.type === 'counter') {
      // De resolve en de naamvertaling blijven hier: componenten krijgen geen
      // modulelijst mee, alleen het al opgeloste doel (of null als de
      // koppeling stil uit staat).
      const drinkModule = resolveDrinkModule(modules, mod);
      const drinkTarget = drinkModule
        ? { id: drinkModule.id, name: resolveModuleName(drinkModule, t) }
        : null;
      // #151: dezelfde resolve voedt nu ook de samengevoegde kaart. `drink`
      // is alleen gevuld als de koppeling staat (nutritionEnabled + een
      // resolvende teller) — anders rendert CounterModule ongewijzigd
      // (drink blijft null). Geen nieuwe schrijfpaden: de handlers hier zijn
      // dezelfde addCounterEntry/removeCounterEntry/setCounterEntryAmount
      // die de standalone drinkkaart ook gebruikt, nu vastgezet op
      // drinkModule.id.
      const drink = (nutritionEnabled(mod) && drinkModule)
        ? {
            module: drinkModule,
            name: resolveModuleName(drinkModule, t),
            data: moduleData[drinkModule.id] || {},
            onAddEntry: (amount, category) => addCounterEntry(drinkModule.id, amount, category),
            onRemoveEntry: (entryId) => removeCounterEntry(drinkModule.id, entryId),
            onSetEntryAmount: (entryId, amount) => setCounterEntryAmount(drinkModule.id, entryId, amount),
          }
        : null;
      return (
        <CounterModule
          key={mod.id}
          module={mod}
          drinkTarget={drinkTarget}
          drink={drink}
          Icon={ICON_OPTIONS[mod.icon] || Sparkles}
          data={moduleData[mod.id] || {}}
          weekDates={weekDates}
          history={history}
          today={todayKey}
          editable={editable}
          onIncrementCounter={(amount) => incrementCounter(mod.id, amount)}
          onResetCounter={() => resetCounter(mod.id)}
          onAddEntry={(amount, category) => addCounterEntry(mod.id, amount, category)}
          onRemoveEntry={(entryId) => removeCounterEntry(mod.id, entryId)}
          onSetEntryAmount={(entryId, amount) => setCounterEntryAmount(mod.id, entryId, amount)}
          onLogNutrition={(log, category) => addNutritionEntry(mod.id, log, category)}
          onSetEntryQuantity={(entryId, quantity) => setNutritionEntryQuantity(mod.id, entryId, quantity)}
          onDismissReminder={() => dismissCounterReminder(mod.id)}
          onSetNutritionPrefs={(patch) => setNutritionPrefs(mod.id, patch)}
          onEdit={() => setEditingModule(mod)}
          theme={theme}
          darkMode={darkMode}
        />
      );
    }
    if (mod.type === 'sleep') {
      return (
        <SleepModule
          key={mod.id}
          module={mod}
          Icon={ICON_OPTIONS[mod.icon] || BedDouble}
          data={moduleData[mod.id] || {}}
          editable={editable}
          date={parseDateKey(activeDateKey)}
          onUpdate={(updater) => updateModuleData(mod.id, updater)}
          onEdit={() => setEditingModule(mod)}
          theme={theme}
          darkMode={darkMode}
        />
      );
    }
    return (
      <ModuleRenderer
        key={mod.id}
        module={mod}
        data={moduleData[mod.id] || {}}
        editable={editable}
        onChecklistToggle={(itemId) => toggleChecklistItem(mod.id, itemId)}
        onChecklistIncrement={(itemId, delta) => incrementChecklistProgress(mod.id, itemId, delta)}
        onChecklistNote={(itemId, note) => setChecklistItemNote(mod.id, itemId, note)}
        onChoiceToggle={() => toggleChoice(mod.id)}
        onChoiceOptionSet={(optId) => setChoiceOption(mod.id, optId)}
        onEdit={() => setEditingModule(mod)}
        history={history}
        weekDates={weekDates}
        customTasks={customTasks}
        newTask={newTask}
        setNewTask={setNewTask}
        newTaskTime={newTaskTime}
        setNewTaskTime={setNewTaskTime}
        addTask={addTask}
        toggleTask={toggleTask}
        deleteTask={deleteTask}
        restoreTask={restoreTask}
        setTaskTime={setTaskTime}
        setTaskText={setTaskText}
        theme={theme}
        darkMode={darkMode}
      />
    );
  };

  // Prop-bundels voor Today en Health, gedeeld tussen de losse tabs (standard
  // mode) en het gecombineerde Health-scherm (health mode).
  const todayViewProps = {
    t, theme, activeDate, setActiveDate, editable, goldenBorderEnabled,
    todayFullyComplete, hasDismissedInstallBanner, setHasDismissedInstallBanner,
    enabledModules, todayVisibleModules, getModuleStreak, renderTodayModule,
    totalCompletionItems, completedItems, overallPercentage, setShowSettings,
    setView, StreakBadge,
    modules, onLogMedIntake: logMedIntake, onRemoveMedIntake: removeMedIntake,
  };
  // Gezondheids-rondleiding: stappen + ingevuld-status live afgeleid uit data.
  const tourSteps = tourActive ? buildTourSteps(modules) : [];
  const tourFilledMap = tourActive ? buildFilledMap(tourSteps, moduleData, history) : {};
  const startHealthTour = () => {
    setTourWelcome(false);
    setTourCollapsed(false);
    setTourFocusId(null);
    setTourActive(true);
  };
  const goToTourModule = (id) => {
    setView('today');
    setTourFocusId(id);
    // Klap in tot het pil-knopje zodat de module en de hint vrij zichtbaar zijn
    // en de gebruiker meteen een waarde kan toevoegen.
    setTourCollapsed(true);
  };
  const finishHealthTour = () => {
    setTourActive(false);
    setHasSeenHealthTour(true);
  };

  const healthViewProps = {
    modules,
    focusModuleId: tourFocusId,
    onFocusConsumed: consumeTourFocus,
    tourActive: appMode === 'health' && tourActive,
    onUpdateMeasurementsModule: updateMeasurementsModule,
    onAddModule: openBlankModuleEditor,
    onEditModule: (mod) => setEditingModule(mod),
    onSetupWeightLoss: setupWeightLossBundle,
    onAddMed: addMed,
    onUpdateMed: updateMed,
    onDeleteMed: deleteMed,
    onOrderMed: orderMed,
    onLogMedIntake: logMedIntake,
    onRemoveMedIntake: removeMedIntake,
    onLogInjection: logInjectionEvent,
    onRemoveInjection: removeInjectionEvent,
    onMoveInjection: moveInjectionEvent,
    onSetDotWindow: setBodymapDotWindow,
    onAddScheduleEntry: addScheduleEntry,
    onUpdateScheduleEntry: updateScheduleEntry,
    onDeleteScheduleEntry: deleteScheduleEntry,
    onRestoreScheduleEntry: restoreInjectionEntry,
    renderLogModule: renderTodayModule,
    appMode,
    theme,
  };

  return (
    <ToastProvider>
    <NutritionLibraryProvider>
    <div className={`min-h-screen ${theme.bg} p-4 transition-colors duration-300 relative overflow-hidden`}>
      <Toast theme={theme} />
      <OAuthReturn onConnected={connectionState.refresh} />
      <SyncConflictDialog
        open={Boolean(pendingConflicts && pendingConflicts.length > 0)}
        conflicts={pendingConflicts || []}
        onResolve={handleResolveConflict}
        theme={theme}
      />

      {confetti.map(c => (
        <div
          key={c.id}
          className="absolute pointer-events-none z-50"
          style={{
            left: `${c.x}%`,
            top: '-20px',
            animation: `confettiFall 2.5s ease-in ${c.delay}s forwards`,
            transform: `rotate(${c.rotation}deg)`,
          }}
        >
          <div 
            className="w-3 h-3" 
            style={{ backgroundColor: c.color, borderRadius: Math.random() > 0.5 ? '50%' : '0' }} 
          />
        </div>
      ))}

      {celebrationMsg && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
          <div className="bg-gradient-to-r from-amber-400 to-pink-500 text-white px-8 py-4 rounded-2xl shadow-2xl text-lg font-bold animate-bounce">
            {celebrationMsg}
          </div>
        </div>
      )}

      {celebrationOverlay && (
        <CelebrationOverlay
          animationId={celebrationOverlay.animationId}
          onClose={() => setCelebrationOverlay(null)}
        />
      )}

      {appMode === 'health' && tourActive && tourSteps.length > 0 && (
        <HealthTour
          steps={tourSteps}
          filledMap={tourFilledMap}
          theme={theme}
          collapsed={tourCollapsed}
          welcome={tourWelcome}
          onToggleCollapse={() => { setTourWelcome(false); setTourCollapsed(c => !c); }}
          onStartFromWelcome={() => { setTourWelcome(false); setTourCollapsed(false); }}
          onGoToModule={goToTourModule}
          onClose={finishHealthTour}
          onFinish={finishHealthTour}
        />
      )}

      <style>{`
        @keyframes confettiFall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
        @keyframes checkPop {
          0% { transform: scale(1); }
          50% { transform: scale(1.3); }
          100% { transform: scale(1); }
        }
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .check-pop { animation: checkPop 0.4s ease-out; }
        .slide-in { animation: slideIn 0.3s ease-out; }
      `}</style>

      <IsDesktopContext.Provider value={isDesktop}>
      {(() => {
        const mobileHeader = (
          <>
            <div className="flex items-start justify-between mb-6">
              <div>
                <div className="flex items-baseline gap-2 mb-1">
                  <h1 className={`text-3xl font-bold ${theme.text}`}>{t('app.title')}</h1>
                  <span className={`text-sm ${theme.textMuted}`}>· {t('app.tagline')}</span>
                </div>
                <p className={`${theme.textMuted} text-sm`}>
                  {new Date().toLocaleDateString(language === 'nl' ? 'nl-NL' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className={`p-2 ${theme.card} rounded-xl shadow-sm ${theme.hover} transition`}
                >
                  {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-600" />}
                </button>
                <button
                  onClick={() => setView('insight')}
                  aria-label={t('insight.headerButtonAria')}
                  className={`p-2 ${theme.card} rounded-xl shadow-sm ${theme.hover} transition ${view === 'insight' ? 'ring-2 ring-blue-400' : ''}`}
                >
                  <BarChart3 className={`w-5 h-5 ${view === 'insight' ? 'text-blue-500' : theme.textSecondary}`} />
                </button>
                <button
                  onClick={() => { setOpenSettingsToHelp(true); setShowSettings(true); }}
                  aria-label={t('help.title')}
                  className={`p-2 ${theme.card} rounded-xl shadow-sm ${theme.hover} transition`}
                >
                  <HelpCircle className={`w-5 h-5 ${theme.textSecondary}`} />
                </button>
                <button
                  onClick={() => setShowSettings(true)}
                  className={`p-2 ${theme.card} rounded-xl shadow-sm ${theme.hover} transition`}
                >
                  <Settings className={`w-5 h-5 ${theme.textSecondary}`} />
                </button>
              </div>
            </div>

            <TabBar view={view} setView={setView} theme={theme} appMode={appMode} />
          </>
        );
        const viewContent = (
          <>
        <ErrorBoundary key={view} darkMode={darkMode} onReset={() => setView('today')}>
        {view === 'today' && (
          appMode === 'health'
            ? <HealthView {...healthViewProps} />
            : <TodayView {...todayViewProps} />
        )}

        {view === 'projects' && (
          <ProjectsView
            modules={allModules}
            setModules={setModules}
            iconOptions={ICON_OPTIONS}
            selectedProjectId={selectedProjectId}
            setSelectedProjectId={setSelectedProjectId}
            markTouchedToday={(moduleId) => updateModuleData(moduleId, prev => ({ ...prev, touchedToday: true }))}
            onCreate={() => openModuleEditor('projects')}
            onDeleteProjectModule={(projectId) => {
              setModules(prev => prev.filter(m => m.id !== projectId));
              if (selectedProjectId === projectId) setSelectedProjectId(null);
            }}
            hasUsedSwipe={hasUsedSwipe}
            onFirstSwipe={() => setHasUsedSwipe(true)}
            onHideItem={hideSourceItem}
            onUnhideItem={unhideSourceItem}
            theme={theme}
          />
        )}

        {view === 'collections' && (
          <CollectionsView
            modules={modules}
            iconOptions={ICON_OPTIONS}
            initialFilterModuleId={selectedCollectionId}
            editable={editable}
            onAddItem={addCollectionItem}
            onUpdateItem={updateCollectionItem}
            onDeleteItem={deleteCollectionItem}
            onLogEvent={logCollectionEvent}
            onRemoveEvent={removeCollectionEvent}
            onCreate={openCollectionCreator}
            onEditCollection={(mod) => setEditingModule(mod)}
            theme={theme}
          />
        )}

        {view === 'measurements' && appMode !== 'health' && (
          <HealthView {...healthViewProps} />
        )}

        {view === 'household' && (
          <HouseholdView
            theme={theme}
            darkMode={darkMode}
          />
        )}

        {view === 'insight' && (
          <InsightView
            modules={modules}
            history={history}
            onSetNutritionPrefs={setNutritionPrefs}
            theme={theme}
            darkMode={darkMode}
            t={t}
          />
        )}

        {view === 'productivity' && (
          <ProductivitySuiteView
            modules={allModules}
            customTasks={customTasks}
            weekDays={weekDays}
            weekOffset={weekOffset}
            onWeekOffsetChange={setWeekOffset}
            todayKey={todayKey}
            initialDateKey={initialPlannerDateKey}
            agendaByDate={outlookEventsByDate}
            includedAgendaIds={agendaSelection}
            onToggleAgendaBlock={handleToggleAgendaBlock}
            outlookConnected={CONNECTIONS_ENABLED && !!outlookConnection}
            connections={connectionState.connections}
            sourcePrefs={sourcePrefs}
            setSourcePrefs={setSourcePrefs}
            priorityPrefs={priorityPrefs}
            setPriorityPrefs={setPriorityPrefs}
            agendaShown={agendaShown}
            agendaLoading={outlookAgendaLoading}
            agendaError={outlookAgendaError}
            agendaLastSyncedAt={outlookLastSyncedAt}
            onImportOrRefreshAgenda={handleImportOrRefreshAgenda}
            trelloConnected={trelloConnections.length > 0}
            trelloAccounts={trelloAccounts}
            trelloBoardPrefs={trelloBoardPrefs}
            onChangeTrelloBoardPrefs={setTrelloBoardPrefs}
            trelloCacheBoards={trelloCacheBoards}
            trelloCardsLoading={trelloCardsLoading}
            trelloCardsError={trelloCardsError}
            trelloLastSyncedAt={trelloLastSyncedAt}
            onRefreshTrelloCards={refetchTrelloCards}
            githubConnected={!!githubConnection}
            githubRepoPrefs={githubRepoPrefs}
            onChangeGithubRepoPrefs={setGithubRepoPrefs}
            githubIssuesLoading={githubIssuesLoading}
            githubIssuesError={githubIssuesError}
            githubLastSyncedAt={githubLastSyncedAt}
            onRefreshGithubIssues={refetchGithubIssues}
            onOpenConnections={handleOpenConnections}
            onAddTask={addCustomTask}
            onAddSubgoal={addProjectSubgoal}
            onToggleTask={toggleTask}
            onDeleteTask={deleteTask}
            onRestoreTask={restoreTask}
            onSetTaskTime={setTaskTime}
            onSetTaskText={setTaskText}
            onSetTaskDuration={setTaskDuration}
            onSetTaskWindow={setTaskWindow}
            onSetTaskAutoPlan={setTaskAutoPlan}
            onSetTaskDeepWork={setTaskDeepWork}
            onSetTaskPriority={setTaskPriority}
            onToggleProjectSubgoal={toggleProjectSubgoal}
            onSetTaskStatus={setTaskStatus}
            onSetSubgoalStatus={setSubgoalStatus}
            onDeleteSubgoal={deleteSubgoal}
            onRestoreSubgoal={restoreSubgoal}
            onRenameSubgoal={renameSubgoal}
            onToggleTaskInDay={toggleTaskInDay}
            onToggleModuleItemInDay={toggleModuleItemForDay}
            onToggleModuleBlockInDay={toggleChoiceForDay}
            onMoveItem={moveItemToDay}
            onSetItemDuration={setItemDuration}
            onResetItem={resetSourceItem}
            onHideItem={hideSourceItem}
            onUnhideItem={unhideSourceItem}
            pendingPlan={pendingPlan}
            onShareDay={handleShareDay}
            planUndoDateKey={planUndo?.dateKey || null}
            onUndoPlan={undoLastPlan}
            calendarWriteDestinations={calendarWriteDestinations}
            calendarWriteLog={calendarWriteLog}
            onWriteDayToCalendar={handleWriteDayToCalendar}
            onWriteWeekToCalendar={handleWriteWeekToCalendar}
            onGetWeekWriteSummary={buildWeekWriteSummary}
            onAcceptPendingItem={acceptPendingItem}
            onDiscardPendingItem={discardPendingItem}
            onAcceptAllPending={acceptAllPending}
            onDiscardAllPending={discardAllPending}
            onMovePendingItem={movePendingItem}
            planPrefs={planPrefs}
            setPlanPrefs={setPlanPrefs}
            theme={theme}
          />
        )}

        </ErrorBoundary>

        <div className={`text-center text-xs ${theme.textMuted} mt-6 pb-4`}>
          {t('app.autosave')}
        </div>
        {/* Ruimte onderaan zodat de zwevende rondleiding de inhoud niet afdekt. */}
        {appMode === 'health' && tourActive && !tourCollapsed && (
          <div className="h-80" aria-hidden="true" />
        )}
          </>
        );
        if (isDesktop) {
          return (
            <DesktopShell
              view={view}
              setView={setView}
              theme={theme}
              appMode={appMode}
              darkMode={darkMode}
              setDarkMode={setDarkMode}
              setShowSettings={setShowSettings}
              onOpenHelp={() => { setOpenSettingsToHelp(true); setShowSettings(true); }}
            >
              {viewContent}
            </DesktopShell>
          );
        }
        return (
          <div className="max-w-2xl mx-auto relative">
            {mobileHeader}
            {viewContent}
          </div>
        );
      })()}
      </IsDesktopContext.Provider>

      {showSettings && (
        <SettingsModal
          onClose={() => {
            setShowSettings(false);
            setSettingsInitialTab(null);
            setOpenSettingsToHelp(false);
            // Ververst de Outlook-koppelingsstatus na een bezoek aan
            // Instellingen → Account: een verbreken daar gebeurt via een
            // eigen useConnections-instantie (ConnectionsSection) en bereikt
            // deze instantie anders pas na een volledige herlaad (S07d).
            connectionState.refresh();
          }}
          initialTab={settingsInitialTab}
          initialHelp={openSettingsToHelp}
          currentUser={currentUser}
          modules={modules}
          setModules={setModules}
          recurringTasks={recurringTasks}
          setRecurringTasks={setRecurringTasks}
          streakSettings={streakSettings}
          setStreakSettings={setStreakSettings}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          uiStyle={uiStyle}
          setUiStyle={setUiStyle}
          soundEnabled={soundEnabled}
          setSoundEnabled={setSoundEnabled}
          soundVolume={soundVolume}
          setSoundVolume={setSoundVolume}
          goldenBorderEnabled={goldenBorderEnabled}
          setGoldenBorderEnabled={setGoldenBorderEnabled}
          appMode={appMode}
          setAppMode={setAppMode}
          planMode={planMode}
          setPlanMode={setPlanMode}
          plannerProvider={plannerProvider}
          updatePlannerProvider={updatePlannerProvider}
          switchToStandard={switchToStandard}
          calendarWritePrefs={calendarWritePrefs}
          setCalendarWritePrefs={setCalendarWritePrefs}
          outlookConnected={!!outlookConnection}
          onCalendarBlocksCleaned={handleCalendarBlocksCleaned}
          theme={theme}
          dayNames={dayNames}
          setEditingModule={setEditingModule}
          onStartTour={() => { setShowSettings(false); setSettingsInitialTab(null); setOpenSettingsToHelp(false); startHealthTour(); }}
          hiddenSourceItems={hiddenSourceItems}
          onUnhideSourceItem={unhideSourceItem}
        />
      )}

      {editingModule && (
        <ModuleEditor
          module={editingModule}
          modules={modules}
          onSave={(updated) => {
            setModules(prev => {
              const exists = prev.find(m => m.id === updated.id);
              if (exists) return prev.map(m => m.id === updated.id ? updated : m);
              return [...prev, updated];
            });
            setEditingModule(null);
          }}
          onCancel={() => setEditingModule(null)}
          onDelete={(id) => {
            setModules(prev => prev.filter(m => m.id !== id));
            setEditingModule(null);
          }}
          onRestoreModule={restoreModule}
          theme={theme}
        />
      )}
    </div>
    </NutritionLibraryProvider>
    </ToastProvider>
  );
}

// =============================================
// MODULE RENDERER
// =============================================
function ModuleRenderer({ module: mod, data, editable = true, onChecklistToggle, onChecklistIncrement, onChecklistNote, onChoiceToggle, onChoiceOptionSet, onEdit, weekDates, history, customTasks, newTask, setNewTask, newTaskTime, setNewTaskTime, addTask, toggleTask, deleteTask, restoreTask, setTaskTime, setTaskText, theme, darkMode }) {
  const { t } = useTranslation();
  const showUndoToast = useUndoToast();
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskDraft, setTaskDraft] = useState('');
  // Zie de gelijknamige refs in TaskListPanel voor de reden: ze voorkomen dat
  // een blur die na Escape of na Enter alsnog vuurt (Escape-dan-blur-race)
  // de bewerkte tekst alsnog opslaat.
  const justCancelledRef = useRef(false);
  const editSessionRef = useRef(null);
  const modName = resolveModuleName(mod, t);
  const editButton = onEdit ? (
    <button
      onClick={onEdit}
      className={`ml-auto p-1.5 ${theme.hover} rounded-lg ${theme.textMuted} transition`}
      title={t('modules.settingsTitle')}
      aria-label={t('modules.settingsAria', { name: modName })}
    >
      <Settings className="w-4 h-4" />
    </button>
  ) : null;
  const Icon = ICON_OPTIONS[mod.icon] || Sparkles;
  const colorClass = `text-${mod.color}-500`;

  // Inline tekst-edit + verwijderen-met-undo voor losse taken (V04, #127).
  // Alleen relevant voor het tasks-blok hieronder, maar hier gedeclareerd
  // omdat hooks niet na een conditionele return mogen komen.
  const startEditTask = (task) => {
    justCancelledRef.current = false;
    editSessionRef.current = task.id;
    setEditingTaskId(task.id);
    setTaskDraft(task.text);
  };
  const commitEditTask = (id) => {
    if (justCancelledRef.current) {
      justCancelledRef.current = false;
      return;
    }
    if (editSessionRef.current !== id) return;
    editSessionRef.current = null;
    setTaskText?.(id, taskDraft);
    setEditingTaskId(null);
  };
  const cancelEditTask = () => {
    justCancelledRef.current = true;
    editSessionRef.current = null;
    setEditingTaskId(null);
    setTaskDraft('');
  };
  const handleDeleteTask = (task) => {
    deleteTask?.(task.id);
    showUndoToast(t('toast.taskDeleted'), () => restoreTask?.(task));
  };

  // Nice-to-have (V04-review): editingTaskId/taskDraft overleven een
  // dag-navigatie omdat ModuleRenderer op mod.id gekeyed is, niet op de dag.
  // Zodra de dag niet meer bewerkbaar is (bv. terugbladeren), sluit een
  // eventueel openstaande inline-edit zichzelf af zonder op te slaan.
  useEffect(() => {
    if (editable) return;
    justCancelledRef.current = false;
    editSessionRef.current = null;
    setEditingTaskId(null);
    setTaskDraft('');
  }, [editable]);

  if (mod.type === 'checklist') {
    return (
      <ChecklistModule
        module={mod}
        Icon={Icon}
        data={data}
        editable={editable}
        onToggle={onChecklistToggle}
        onIncrement={onChecklistIncrement}
        onSetNote={onChecklistNote}
        onEdit={onEdit}
        theme={theme}
      />
    );
  }

  if (mod.type === 'choice') {
    const options = mod.options || [];
    const selectedLabel = options.find(o => o.id === data.selectedOption)?.label;
    return (
      <div className={`${theme.card} rounded-2xl p-5 shadow-sm mb-4`}>
        <div className="flex items-center gap-2 mb-4">
          <Icon className={`w-5 h-5 ${colorClass}`} />
          <h2 className={`font-semibold ${theme.textSecondary}`}>{modName}</h2>
          {editButton}
        </div>
        {options.length === 0 ? (
          <p className={`${theme.textMuted} text-sm text-center py-4`}>
            {t('modules.addOptionsHint')}
          </p>
        ) : (
          <>
            <div className="flex gap-2 flex-wrap">
              {options.map(opt => {
                const isActive = data.selectedOption === opt.id && data.completed;
                return (
                  <button
                    key={opt.id}
                    onClick={() => onChoiceOptionSet(opt.id)}
                    disabled={!editable}
                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2 disabled:cursor-not-allowed ${
                      isActive
                        ? `bg-${mod.color}-500 text-white shadow-md`
                        : `${theme.cardSecondary} ${theme.textMuted}`
                    } ${!editable && !isActive ? 'opacity-50' : ''}`}
                  >
                    {isActive && <Check className="w-4 h-4" />}
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {data.completed && data.selectedOption && (
              <p className={`text-xs ${theme.textMuted} mt-2 text-center`}>
                {t('modules.chosenHint', { label: selectedLabel })}
              </p>
            )}
          </>
        )}
      </div>
    );
  }


  if (mod.type === 'tasks') {
    return (
      <div className={`${theme.card} rounded-2xl p-5 shadow-sm mb-4`}>
        <div className="flex items-center gap-2 mb-4">
          <Icon className={`w-5 h-5 ${colorClass}`} />
          <h2 className={`font-semibold ${theme.textSecondary}`}>{modName}</h2>
          {editButton}
        </div>
        
        {editable && (
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTask()}
              placeholder={t('modules.addTaskPlaceholder')}
              className={`flex-1 px-3 py-2 ${theme.input} rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-${mod.color}-300`}
            />
            <TimeInput value={newTaskTime} onChange={setNewTaskTime} theme={theme} />
            <button
              onClick={addTask}
              className={`px-3 py-2 bg-${mod.color}-500 hover:bg-${mod.color}-600 text-white rounded-lg transition`}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="space-y-2">
          {customTasks.length === 0 ? (
            <p className={`text-sm ${theme.textMuted} text-center py-4`}>
              {editable ? t('modules.noTasksAdded') : t('modules.noTasksOnDay')}
            </p>
          ) : (
            customTasks.map(task => (
              <div key={task.id} className={`flex items-center gap-3 p-2 ${theme.cardSecondary} rounded-lg group`}>
                <button
                  onClick={() => toggleTask(task.id)}
                  disabled={!editable}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center transition flex-shrink-0 disabled:cursor-not-allowed ${
                    task.done ? `bg-${mod.color}-500 border-${mod.color}-500 check-pop` : 'border-slate-300'
                  }`}
                >
                  {task.done && <Check className="w-3 h-3 text-white" />}
                </button>
                {task.recurringId && <Repeat className={`w-3 h-3 ${theme.textMuted} flex-shrink-0`} />}
                {editable && editingTaskId === task.id ? (
                  <input
                    type="text"
                    autoFocus
                    value={taskDraft}
                    onChange={(e) => setTaskDraft(e.target.value)}
                    onBlur={() => commitEditTask(task.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEditTask(task.id);
                      if (e.key === 'Escape') cancelEditTask();
                    }}
                    className={`flex-1 min-w-0 px-2 py-1 text-sm ${theme.input} rounded-lg focus:outline-none focus:ring-2 focus:ring-${mod.color}-300`}
                  />
                ) : (
                  <span
                    onClick={() => editable && startEditTask(task)}
                    className={`flex-1 text-sm ${task.done ? `line-through ${theme.textMuted}` : theme.textSecondary} ${editable ? 'cursor-text' : ''}`}
                  >
                    {task.text}
                  </span>
                )}
                {editable ? (
                  <TimeInput value={task.time} onChange={(v) => setTaskTime(task.id, v)} theme={theme} className="w-24" />
                ) : task.time ? (
                  <span className={`text-xs ${theme.textMuted}`}>{task.time}</span>
                ) : null}
                {editable && (
                  <button
                    onClick={() => handleDeleteTask(task)}
                    className="opacity-50 sm:opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return null;
}

// =============================================
// STREAK BADGE
// =============================================
function StreakBadge({ label, days, color, theme }) {
  const { t } = useTranslation();
  const colorMap = {
    amber: 'from-amber-400 to-orange-500',
    purple: 'from-purple-400 to-pink-500',
    green: 'from-green-400 to-emerald-500',
    indigo: 'from-indigo-400 to-blue-500',
    cyan: 'from-cyan-400 to-blue-500',
    pink: 'from-pink-400 to-rose-500',
    blue: 'from-blue-400 to-indigo-500',
    orange: 'from-orange-400 to-red-500',
    rose: 'from-rose-400 to-pink-500',
    teal: 'from-teal-400 to-cyan-500',
  };
  
  return (
    <div className="text-center">
      <div className={`bg-gradient-to-br ${colorMap[color] || colorMap.blue} rounded-xl p-2 mb-1 shadow-sm`}>
        <div className="text-2xl font-bold text-white">{days}</div>
        <div className="text-xs text-white/90">{days === 1 ? t('common.day') : t('common.days')}</div>
      </div>
      <div className={`text-xs ${theme.textMuted} truncate`}>{label}</div>
    </div>
  );
}

// "Verborgen items"-lijst in Instellingen -> Koppelingen (V07): een verborgen
// Trello-/GitHub-kaart is nergens anders terug te halen (applyItemOverrides
// filtert hem overal weg, zie sourceItemPrefs.js), dus dit is de enige weg
// terug. Rendert niets bij een lege lijst (AC3: "bij N=0 niets tonen").
// `items` komt uit `hiddenSourceItems` in App.jsx, een lazy memo die de titel
// altijd uit de device-local cache haalt, nooit uit de gesyncte prefs.
function HiddenSourceItemsSection({ theme, items, onUnhide }) {
  const { t } = useTranslation();
  if (!items || items.length === 0) return null;
  return (
    <div className="space-y-3">
      <h3 className={`font-semibold ${theme.textSecondary}`}>
        {t('connections.hiddenItems.title', { count: items.length })}
      </h3>
      <div className="space-y-2">
        {items.map(item => (
          <div
            key={item.id}
            className={`${theme.cardSecondary} rounded-2xl p-3 flex items-center justify-between gap-3`}
          >
            <p className={`text-sm ${theme.text} truncate min-w-0`}>{item.label}</p>
            <button
              type="button"
              onClick={() => onUnhide(item.id)}
              className="text-xs font-medium shrink-0 text-blue-500 hover:underline"
            >
              {t('connections.hiddenItems.restore')}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// =============================================
// SETTINGS MODAL
// =============================================
function SettingsModal({ onClose, modules, setModules, recurringTasks, setRecurringTasks, streakSettings, setStreakSettings, darkMode, setDarkMode, uiStyle, setUiStyle, soundEnabled, setSoundEnabled, soundVolume, setSoundVolume, goldenBorderEnabled, setGoldenBorderEnabled, appMode, setAppMode, planMode, setPlanMode, plannerProvider, updatePlannerProvider, switchToStandard, calendarWritePrefs, setCalendarWritePrefs, outlookConnected, onCalendarBlocksCleaned, theme, dayNames, setEditingModule, initialTab, initialHelp, currentUser, onStartTour, hiddenSourceItems, onUnhideSourceItem }) {
  const { t, languageSetting, setLanguage } = useTranslation();
  const [activeTab, setActiveTab] = useState(initialTab || 'modules');
  // Mini-stack i.p.v. een enkel helpView-veld (#150): 'nutrition' is bereikbaar
  // vanaf zowel de help-lijst als de Voeding-tab, dus de juiste terugweg is
  // niet meer af te leiden uit alleen de huidige view. helpView blijft bestaan
  // als afgeleide van de stack, zodat de rest van deze modal ongewijzigd blijft.
  const [helpStack, setHelpStack] = useState(initialHelp ? ['list'] : []);
  const helpView = helpStack[helpStack.length - 1] ?? null; // null | 'list' | 'install' | 'feedback' | 'nutrition'
  const openHelp = (id) => setHelpStack((prev) => [...prev, id]);
  const [reorderMode, setReorderMode] = useState(false);
  const [androidPromptable, setAndroidPromptable] = useState(false);
  useEffect(() => {
    return onPromptAvailableChange(setAndroidPromptable);
  }, []);
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const moveModule = (id, dir) => {
    setModules(prev => moveById(prev, id, dir));
  };

  const reorderModules = (fromId, toId) => {
    setModules(prev => reorderById(prev, fromId, toId));
  };

  const openBlankModuleEditor = () => {
    setEditingModule({
      id: `mod_${Date.now()}`,
      name: '',
      icon: 'Star',
      color: 'blue',
      enabled: true,
      countInStreak: false,
    });
  };

  const helpTitles = {
    list: t('help.title'),
    install: t('help.install'),
    feedback: t('help.feedback'),
    nutrition: t('help.nutrition'),
  };

  const handleBack = () => setHelpStack((prev) => prev.slice(0, -1));

  return (
    <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4 overflow-y-auto">
      <div className={`${theme.card} rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto my-4`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2 min-w-0">
            {helpView !== null && (
              <button
                onClick={handleBack}
                className={`p-2 ${theme.hover} rounded-lg`}
                aria-label={t('settings.backAria')}
              >
                <ChevronLeft className={`w-5 h-5 ${theme.textSecondary}`} />
              </button>
            )}
            <h2 className={`text-xl font-bold ${theme.text} truncate`}>
              {helpView === null ? t('settings.title') : helpTitles[helpView]}
            </h2>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {helpView === null && (
              <button
                onClick={() => openHelp('list')}
                className={`p-2 ${theme.hover} rounded-lg`}
                aria-label={t('settings.helpAria')}
              >
                <HelpCircle className={`w-5 h-5 ${theme.textSecondary}`} />
              </button>
            )}
            <button onClick={onClose} className={`p-2 ${theme.hover} rounded-lg`} aria-label={t('settings.closeAria')}>
              <X className={`w-5 h-5 ${theme.textSecondary}`} />
            </button>
          </div>
        </div>

        {helpView === 'list' && (
          <HelpOverlay
            theme={theme}
            showTour={appMode === 'health' && modules.some((m) => m.enabled && isHealthModule(m))}
            onSelect={(id) => { if (id === 'tour') { onStartTour?.(); } else { openHelp(id); } }}
          />
        )}

        {helpView === 'install' && (
          <InstallGuide theme={theme} />
        )}

        {helpView === 'nutrition' && (
          <NutritionGuide theme={theme} />
        )}

        {helpView === 'feedback' && (
          <FeedbackForm theme={theme} onBack={handleBack} />
        )}

        {helpView === null && (
        <>
        <div className="mb-6 space-y-1">
          {[
            [
              { id: 'modules', label: t('settings.tabModules') },
              { id: 'streaks', label: t('settings.tabStreaks') },
              { id: 'recurring', label: t('settings.tabRecurring') },
              { id: 'theme', label: t('settings.tabTheme') },
            ],
            [
              { id: 'nutrition', label: t('settings.tabNutrition') },
              { id: 'language', label: t('settings.tabLanguage') },
              { id: 'install', label: t('install.settingsHeader') },
              { id: 'account', label: t('settings.tabAccount') },
            ],
          ].map((row, rowIndex) => (
            <div key={rowIndex} className={`flex gap-1 ${theme.cardSecondary} rounded-xl p-1`}>
              {row.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium transition ${
                    activeTab === tab.id ? 'bg-blue-500 text-white' : `${theme.textMuted}`
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ))}
        </div>

        {activeTab === 'modules' && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className={`font-semibold ${theme.textSecondary}`}>{t('settings.manageModules')}</h3>
              <button
                onClick={() => setReorderMode(v => !v)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  reorderMode
                    ? 'bg-slate-700 text-white'
                    : `border ${theme.border} ${theme.textSecondary} ${theme.hover}`
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                {reorderMode ? t('settings.reorderToggleOn') : t('settings.reorderToggleOff')}
              </button>
            </div>
            <p className={`text-xs ${theme.textMuted} mb-4`}>
              {reorderMode ? t('settings.reorderHint') : t('settings.manageHint')}
            </p>

            {reorderMode ? (
              <div className="space-y-2 mb-4">
                {modules.map((mod, index) => {
                  const Icon = ICON_OPTIONS[mod.icon] || Sparkles;
                  const isFirst = index === 0;
                  const isLast = index === modules.length - 1;
                  const isDragging = draggingId === mod.id;
                  const isDragOver = dragOverId === mod.id && draggingId && draggingId !== mod.id;
                  return (
                    <div
                      key={mod.id}
                      draggable
                      onDragStart={() => setDraggingId(mod.id)}
                      onDragEnd={() => { setDraggingId(null); setDragOverId(null); }}
                      onDragOver={(e) => { e.preventDefault(); setDragOverId(mod.id); }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggingId && draggingId !== mod.id) reorderModules(draggingId, mod.id);
                        setDraggingId(null);
                        setDragOverId(null);
                      }}
                      className={`flex items-center gap-2 p-3 ${theme.cardSecondary} rounded-lg transition cursor-default ${isDragging ? 'opacity-40' : ''} ${isDragOver ? `ring-2 ring-${mod.color}-400` : ''}`}
                    >
                      <span className={`${theme.textMuted} touch-none cursor-grab active:cursor-grabbing`} aria-hidden>
                        <GripVertical className="w-4 h-4" />
                      </span>
                      <Icon className={`w-4 h-4 ${mod.enabled ? `text-${mod.color}-500` : theme.textMuted}`} />
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium ${mod.enabled ? theme.textSecondary : theme.textMuted}`}>
                          {resolveModuleName(mod, t)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={(e) => { e.stopPropagation(); moveModule(mod.id, -1); }}
                          disabled={isFirst}
                          aria-label={t('common.moveUp')}
                          className={`p-1.5 rounded transition ${theme.hover} ${theme.textSecondary} disabled:opacity-30 disabled:cursor-not-allowed`}
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); moveModule(mod.id, 1); }}
                          disabled={isLast}
                          aria-label={t('common.moveDown')}
                          className={`p-1.5 rounded transition ${theme.hover} ${theme.textSecondary} disabled:opacity-30 disabled:cursor-not-allowed`}
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mb-4 space-y-4">
                {[
                  { key: 'today', types: ['checklist', 'choice', 'counter', 'tasks', 'sleep', 'projects'] },
                  { key: 'collections', types: ['collection'] },
                  { key: 'measurements', types: ['measurements', 'medication', 'bodymap', 'injectionSchedule'] },
                ].map(group => {
                  const groupMods = modules.filter(m => group.types.includes(m.type));
                  return (
                    <div key={group.key}>
                      <h4 className={`text-xs font-semibold uppercase tracking-wide ${theme.textMuted} mb-2`}>
                        {t(`settings.moduleGroups.${group.key}`)}
                      </h4>
                      {groupMods.length === 0 ? (
                        <p className={`text-xs ${theme.textMuted}`}>
                          {t(`settings.moduleGroups.${group.key}Empty`)}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {groupMods.map(mod => {
                            const Icon = ICON_OPTIONS[mod.icon] || Sparkles;
                            return (
                              <div
                                key={mod.id}
                                onClick={() => setEditingModule(mod)}
                                className={`flex items-center gap-2 p-3 ${theme.cardSecondary} rounded-lg transition cursor-pointer`}
                              >
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setModules(prev => prev.map(m => m.id === mod.id ? { ...m, enabled: !m.enabled } : m));
                                  }}
                                  className={`p-1.5 rounded transition ${mod.enabled ? `text-${mod.color}-500` : theme.textMuted}`}
                                  title={mod.enabled ? t('common.hide') : t('common.show')}
                                >
                                  {mod.enabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                </button>
                                <Icon className={`w-4 h-4 ${mod.enabled ? `text-${mod.color}-500` : theme.textMuted}`} />
                                <div className="flex-1 min-w-0">
                                  <div className={`text-sm font-medium ${mod.enabled ? theme.textSecondary : theme.textMuted}`}>
                                    {resolveModuleName(mod, t)}
                                  </div>
                                  <div className={`text-xs ${theme.textMuted}`}>
                                    {mod.type === 'checklist' && t('modules.summary.checklistItems', { n: (mod.items || []).length })}
                                    {mod.type === 'choice' && t('modules.summary.choice')}
                                    {mod.type === 'counter' && t('modules.summary.counter', { goal: formatAmount(mod.dailyGoal ?? mod.dailyGoalMinutes ?? 0, mod.unit || 'minutes') })}
                                    {mod.type === 'tasks' && t('modules.summary.tasks')}
                                    {mod.type === 'medication' && t('modules.summary.medication', { count: (mod.meds || []).length })}
                                    {mod.type === 'bodymap' && t('modules.summary.bodymap', { count: (mod.log || []).length })}
                                    {mod.type === 'injectionSchedule' && t('modules.summary.injectionSchedule', { count: (mod.entries || []).length })}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
                <p className={`text-xs ${theme.textMuted} mt-2`}>
                  {t('settings.moduleGroups.householdNote')}
                </p>
              </div>
            )}

            {!reorderMode && (
              <button
                onClick={openBlankModuleEditor}
                className="w-full py-3 border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg text-sm font-medium text-slate-500 hover:text-blue-500 transition flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                {t('modules.add')}
              </button>
            )}

            <button
              onClick={() => setConfirmResetOpen(true)}
              className={`w-full mt-3 py-2 text-xs ${theme.textMuted} hover:text-red-500 transition`}
            >
              {t('settings.resetModules')}
            </button>
          </div>
        )}

        {activeTab === 'streaks' && (() => {
          const activeCount = modules.filter(m => m.countInStreak === true).length;
          return (
            <div>
              <h3 className={`font-semibold ${theme.textSecondary} mb-3`}>{t('settings.streaksManage')}</h3>
              <p className={`text-xs ${theme.textMuted} mb-4`}>
                {t('settings.streaksHint')}
              </p>

              <div className={`${theme.cardSecondary} rounded-lg p-3 mb-4 text-sm ${theme.textSecondary}`}>
                {t('settings.streaksActive', { active: activeCount })}
              </div>

              <div className="space-y-4">
                {modules.filter(m => m.enabled && canCountInStreak(m.type)).map(mod => {
                  const Icon = ICON_OPTIONS[mod.icon] || Sparkles;
                  const setting = streakSettings[mod.id] || {};
                  const isActive = mod.countInStreak === true;
                  const atMax = activeCount >= 4 && !isActive;

                  return (
                    <div
                      key={mod.id}
                      className={`p-3 ${theme.cardSecondary} rounded-lg transition ${
                        isActive ? `border-2 border-${mod.color}-400` : 'border-2 border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <button
                          onClick={() => {
                            if (atMax) return;
                            setModules(prev => prev.map(m =>
                              m.id === mod.id ? { ...m, countInStreak: !isActive } : m
                            ));
                          }}
                          disabled={atMax}
                          className={`w-5 h-5 rounded border-2 flex items-center justify-center transition flex-shrink-0 ${
                            isActive ? `bg-${mod.color}-500 border-${mod.color}-500` : 'border-slate-300'
                          } ${atMax ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {isActive && <Check className="w-3 h-3 text-white" />}
                        </button>
                        <Icon className={`w-4 h-4 text-${mod.color}-500`} />
                        <span className={`font-medium text-sm ${theme.textSecondary}`}>{resolveModuleName(mod, t)}</span>
                        {atMax && (
                          <span className={`ml-auto text-xs ${theme.textMuted}`}>{t('settings.streaksMax')}</span>
                        )}
                      </div>

                      {isActive && mod.type === 'checklist' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setStreakSettings(prev => ({ ...prev, [mod.id]: { ...prev[mod.id], requireAll: true } }))}
                            className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition ${
                              setting.requireAll !== false ? `bg-${mod.color}-500 text-white` : `${theme.card} ${theme.textMuted}`
                            }`}
                          >
                            {t('settings.streakAllItems')}
                          </button>
                          <button
                            onClick={() => setStreakSettings(prev => ({ ...prev, [mod.id]: { ...prev[mod.id], requireAll: false } }))}
                            className={`flex-1 py-2 px-2 rounded-lg text-xs font-medium transition ${
                              setting.requireAll === false ? `bg-${mod.color}-500 text-white` : `${theme.card} ${theme.textMuted}`
                            }`}
                          >
                            {t('settings.streakAtLeastOne')}
                          </button>
                        </div>
                      )}

                      {isActive && mod.type === 'counter' && (mod.unit || 'minutes') === 'minutes' && (
                        <div>
                          <label className={`text-xs ${theme.textMuted} mb-2 block`}>{t('settings.streakMinutesGoal')}</label>
                          <div className="flex gap-1">
                            {[30, 60, 90, 120, 180, 240].map(min => {
                              const current = setting.minutesGoal ?? mod.dailyGoal ?? mod.dailyGoalMinutes;
                              return (
                                <button
                                  key={min}
                                  onClick={() => setStreakSettings(prev => ({ ...prev, [mod.id]: { ...prev[mod.id], minutesGoal: min } }))}
                                  className={`flex-1 py-2 rounded-lg text-xs font-medium transition ${
                                    current === min ? `bg-${mod.color}-500 text-white` : `${theme.card} ${theme.textMuted}`
                                  }`}
                                >
                                  {min < 60 ? `${min}${t('common.minute_short')}` : `${min/60}${t('common.hour_short')}`}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {isActive && mod.type === 'counter' && (mod.unit || 'minutes') !== 'minutes' && (
                        <p className={`text-xs ${theme.textMuted}`}>
                          {t('settings.streakCounterUnitHint', { goal: formatAmount(mod.dailyGoal ?? 0, mod.unit) })}
                        </p>
                      )}

                      {isActive && mod.type === 'choice' && (
                        <p className={`text-xs ${theme.textMuted}`}>
                          {t('settings.streakChoiceHint')}
                        </p>
                      )}

                      {isActive && mod.type === 'sleep' && (
                        <p className={`text-xs ${theme.textMuted}`}>
                          {t('settings.streakSleepHint')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {activeTab === 'recurring' && (
          <div>
            <RecurringSettings
              recurringTasks={recurringTasks}
              setRecurringTasks={setRecurringTasks}
              theme={theme}
              dayNames={dayNames}
            />
          </div>
        )}

        {activeTab === 'theme' && (
          <div>
            <h3 className={`font-semibold ${theme.textSecondary} mb-3`}>{t('settings.theme')}</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setDarkMode(false)}
                className={`flex-1 py-3 px-3 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2 ${
                  !darkMode ? 'bg-blue-500 text-white' : `${theme.cardSecondary} ${theme.textMuted}`
                }`}
              >
                <Sun className="w-4 h-4" /> {t('settings.themeLight')}
              </button>
              <button
                onClick={() => setDarkMode(true)}
                className={`flex-1 py-3 px-3 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2 ${
                  darkMode ? 'bg-blue-500 text-white' : `${theme.cardSecondary} ${theme.textMuted}`
                }`}
              >
                <Moon className="w-4 h-4" /> {t('settings.themeDark')}
              </button>
            </div>

            <div className={`mt-6 pt-6 border-t ${theme.border}`}>
              <h3 className={`font-semibold ${theme.textSecondary} mb-1`}>{t('settings.appMode')}</h3>
              <p className={`text-xs ${theme.textMuted} mb-3`}>{t('settings.appModeHint')}</p>
              <div className="flex gap-2">
                <button
                  onClick={switchToStandard}
                  className={`flex-1 py-3 px-3 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2 ${
                    appMode !== 'health' ? 'bg-blue-500 text-white' : `${theme.cardSecondary} ${theme.textMuted}`
                  }`}
                >
                  {t('settings.appModeStandard')}
                </button>
                <button
                  onClick={() => setAppMode('health')}
                  className={`flex-1 py-3 px-3 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2 ${
                    appMode === 'health' ? 'bg-blue-500 text-white' : `${theme.cardSecondary} ${theme.textMuted}`
                  }`}
                >
                  {t('settings.appModeHealth')}
                </button>
              </div>
            </div>

            <div className={`mt-6 pt-6 border-t ${theme.border}`}>
              <h3 className={`font-semibold ${theme.textSecondary} mb-1`}>{t('settings.planMode')}</h3>
              <p className={`text-xs ${theme.textMuted} mb-3`}>{t('settings.planModeHint')}</p>
              <div className="flex gap-2">
                {PLAN_MODE_OPTIONS.map(({ id, labelKey }) => (
                  <button
                    key={id}
                    onClick={() => setPlanMode(id)}
                    className={`flex-1 py-3 px-3 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2 ${
                      planMode === id ? 'bg-blue-500 text-white' : `${theme.cardSecondary} ${theme.textMuted}`
                    }`}
                  >
                    {t(labelKey)}
                  </button>
                ))}
              </div>
            </div>

            {/* S11: naast planMode hierboven, want beide sturen "deel mijn dag
                in" — planMode bepaalt hoe de indeling wordt toegepast, dit
                bepaalt wíé de indeling maakt. 'local' (Ollama) is alleen
                zichtbaar op desktop (AC3): PLANNER_PROVIDER_OPTIONS is al op
                `desktopOnly` gefilterd zonder tussenlaag. */}
            <div className={`mt-6 pt-6 border-t ${theme.border}`}>
              <h3 className={`font-semibold ${theme.textSecondary} mb-1`}>{t('settings.planProvider')}</h3>
              <p className={`text-xs ${theme.textMuted} mb-3`}>{t('settings.planProviderHint')}</p>
              <div className="flex gap-2">
                {PLANNER_PROVIDER_OPTIONS
                  .filter(({ desktopOnly }) => !desktopOnly || isDesktopPlatform())
                  .map(({ id, labelKey }) => (
                    <button
                      key={id}
                      onClick={() => updatePlannerProvider({ providerId: id })}
                      className={`flex-1 py-3 px-3 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2 ${
                        plannerProvider.providerId === id ? 'bg-blue-500 text-white' : `${theme.cardSecondary} ${theme.textMuted}`
                      }`}
                    >
                      {t(labelKey)}
                    </button>
                  ))}
              </div>

              {plannerProvider.providerId === 'local' && (
                <div className="mt-3 space-y-2">
                  <div>
                    <label className={`block text-xs font-medium ${theme.textMuted} mb-1`}>
                      {t('settings.planProviderLocalBaseUrl')}
                    </label>
                    <input
                      type="text"
                      value={plannerProvider.local.baseUrl}
                      onChange={(e) => updatePlannerProvider({ local: { ...plannerProvider.local, baseUrl: e.target.value } })}
                      placeholder="http://localhost:11434"
                      className={`w-full px-3 py-2 ${theme.radiusControl} text-sm ${theme.cardSecondary} ${theme.text} border ${theme.border}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium ${theme.textMuted} mb-1`}>
                      {t('settings.planProviderLocalModel')}
                    </label>
                    <input
                      type="text"
                      value={plannerProvider.local.model}
                      onChange={(e) => updatePlannerProvider({ local: { ...plannerProvider.local, model: e.target.value } })}
                      placeholder="llama3.1"
                      className={`w-full px-3 py-2 ${theme.radiusControl} text-sm ${theme.cardSecondary} ${theme.text} border ${theme.border}`}
                    />
                  </div>
                  <p className={`text-xs ${theme.textMuted}`}>{t('settings.planProviderLocalHint')}</p>
                </div>
              )}
            </div>

            {/* S12: bestemming voor "Zet in agenda" — twee onafhankelijke
                checkboxes, geen radio: beide aan (of uit) is een geldige,
                gebruikersgekozen stand (AC13/AC18). Verborgen zolang de
                koppelingen uit staan (#169). */}
            {CONNECTIONS_ENABLED && (
            <div className={`mt-6 pt-6 border-t ${theme.border}`}>
              <h3 className={`font-semibold ${theme.textSecondary} mb-1`}>{t('settings.calendarWrite')}</h3>
              <p className={`text-xs ${theme.textMuted} mb-3`}>{t('settings.calendarWriteHint')}</p>

              <label className={`flex items-center justify-between gap-3 p-3 ${theme.cardSecondary} rounded-lg mb-2`}>
                <div className="min-w-0">
                  <span className={`text-sm font-medium ${theme.textSecondary}`}>{t('settings.calendarWriteRitmo')}</span>
                  <p className={`text-xs ${theme.textMuted} mt-0.5`}>{t('settings.calendarWriteRitmoHint')}</p>
                </div>
                <input
                  type="checkbox"
                  checked={getCalendarWritePrefs(calendarWritePrefs).ritmo}
                  onChange={(e) => setCalendarWritePrefs(prev => ({ ...getCalendarWritePrefs(prev), ritmo: e.target.checked }))}
                  className="w-4 h-4 cursor-pointer flex-shrink-0"
                />
              </label>

              <label className={`flex items-center justify-between gap-3 p-3 ${theme.cardSecondary} rounded-lg mb-2`}>
                <div className="min-w-0">
                  <span className={`text-sm font-medium ${theme.textSecondary}`}>{t('settings.calendarWritePrimary')}</span>
                  <p className={`text-xs ${theme.textMuted} mt-0.5`}>{t('settings.calendarWritePrimaryHint')}</p>
                </div>
                <input
                  type="checkbox"
                  checked={getCalendarWritePrefs(calendarWritePrefs).primary}
                  onChange={(e) => setCalendarWritePrefs(prev => ({ ...getCalendarWritePrefs(prev), primary: e.target.checked }))}
                  className="w-4 h-4 cursor-pointer flex-shrink-0"
                />
              </label>

              <p className={`text-xs ${theme.textMuted}`}>{t('settings.calendarWritePrivacyHint')}</p>
            </div>
            )}

            {/* S12/#155: vangnet los van de bestemmings-checkboxes hierboven —
                verwijdert alle Ritmo-blokken ongeacht datum en ongeacht welke
                bestemming aanstaat. Alleen zichtbaar met een verbonden
                Outlook-koppeling (AC1). */}
            {outlookConnected && (
              <CalendarCleanupSection theme={theme} onCleaned={onCalendarBlocksCleaned} />
            )}

            <div className={`mt-6 pt-6 border-t ${theme.border}`}>
              <h3 className={`font-semibold ${theme.textSecondary} mb-3`}>{t('settings.effects')}</h3>

              <label className={`flex items-center justify-between gap-3 p-3 ${theme.cardSecondary} rounded-lg mb-3`}>
                <div className="min-w-0">
                  <span className={`text-sm font-medium ${theme.textSecondary}`}>{t('settings.goldenBorder')}</span>
                  <p className={`text-xs ${theme.textMuted} mt-0.5`}>{t('settings.goldenBorderHint')}</p>
                </div>
                <input
                  type="checkbox"
                  checked={goldenBorderEnabled}
                  onChange={(e) => setGoldenBorderEnabled(e.target.checked)}
                  className="w-4 h-4 cursor-pointer flex-shrink-0"
                />
              </label>
            </div>

            <div className={`mt-6 pt-6 border-t ${theme.border}`}>
              <h3 className={`font-semibold ${theme.textSecondary} mb-3`}>{t('settings.sounds')}</h3>

              <label className={`flex items-center justify-between p-3 ${theme.cardSecondary} rounded-lg mb-3`}>
                <span className={`text-sm font-medium ${theme.textSecondary}`}>{t('settings.soundEffects')}</span>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  className="w-4 h-4 cursor-pointer"
                />
              </label>

              <div className={`flex items-center gap-3 p-3 ${theme.cardSecondary} rounded-lg mb-3 ${!soundEnabled ? 'opacity-40' : ''}`}>
                <span className={`text-sm font-medium ${theme.textSecondary} min-w-[60px]`}>{t('settings.volume')}</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={soundVolume}
                  onChange={(e) => setSoundVolume(parseInt(e.target.value, 10))}
                  disabled={!soundEnabled}
                  className="flex-1"
                />
                <span className={`text-sm ${theme.textMuted} min-w-[40px] text-right`}>{soundVolume}%</span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => playSound('tick', { enabled: true, volume: soundVolume })}
                  className={`flex-1 py-2 ${theme.cardSecondary} ${theme.hover} ${theme.textSecondary} rounded-lg text-xs font-medium transition`}
                >
                  {t('settings.testTick')}
                </button>
                <button
                  onClick={() => playSound('pop', { enabled: true, volume: soundVolume })}
                  className={`flex-1 py-2 ${theme.cardSecondary} ${theme.hover} ${theme.textSecondary} rounded-lg text-xs font-medium transition`}
                >
                  {t('settings.testPop')}
                </button>
                <button
                  onClick={() => playSound('chime', { enabled: true, volume: soundVolume })}
                  className={`flex-1 py-2 ${theme.cardSecondary} ${theme.hover} ${theme.textSecondary} rounded-lg text-xs font-medium transition`}
                >
                  {t('settings.testChime')}
                </button>
              </div>

              <p className={`text-xs ${theme.textMuted} mt-3`}>
                {t('settings.soundsHint')}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'nutrition' && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className={`font-semibold ${theme.textSecondary}`}>{t('nutrition.library.title')}</h3>
              <button
                onClick={() => openHelp('nutrition')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition border ${theme.border} ${theme.textSecondary} ${theme.hover}`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {t('nutrition.guide.openButton')}
              </button>
            </div>
            <NutritionLibraryPanel theme={theme} />
          </div>
        )}

        {activeTab === 'language' && (
          <div>
            <h3 className={`font-semibold ${theme.textSecondary} mb-3`}>{t('settings.language')}</h3>
            <div className="space-y-2">
              {[
                { value: 'auto', label: t('settings.languageAuto') },
                { value: 'nl', label: 'Nederlands' },
                { value: 'en', label: 'English' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setLanguage(opt.value)}
                  className={`w-full flex items-center justify-between p-3 rounded-lg text-sm font-medium transition ${
                    languageSetting === opt.value
                      ? 'bg-blue-500 text-white'
                      : `${theme.cardSecondary} ${theme.textSecondary}`
                  }`}
                >
                  <span>{opt.label}</span>
                  {languageSetting === opt.value && <Check className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'install' && (
          <div className="space-y-3">
            <h3 className={`font-semibold ${theme.textSecondary} mb-3`}>{t('install.settingsHeader')}</h3>
            {isStandalone() ? (
              <div className="rounded-xl bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 p-3">
                <p className="text-sm font-medium text-green-900 dark:text-green-100">
                  ✓ {t('install.installed')}
                </p>
                <p className="text-sm text-green-800 dark:text-green-200 mt-0.5">
                  {t('install.installedBody')}
                </p>
              </div>
            ) : isIOS() ? (
              <div className="space-y-1 text-sm">
                <p className="font-medium">{t('install.iosTitle')}</p>
                <p className={`text-xs ${theme.textSecondary}`}>{t('install.iosNote')}</p>
                <ol className={`list-decimal list-inside space-y-1 mt-2 ${theme.textSecondary}`}>
                  <li>{t('install.iosStep1Prefix')} {t('install.iosStep1Suffix')}</li>
                  <li>{t('install.iosStep2Prefix')} <strong>{t('install.iosStep2Mid')}</strong>.</li>
                  <li>{t('install.iosStep3Prefix')} <strong>{t('install.iosStep3Action')}</strong>{t('install.iosStep3Suffix')}</li>
                </ol>
              </div>
            ) : androidPromptable ? (
              <div className="space-y-2">
                <p className={`text-sm ${theme.textSecondary}`}>{t('install.androidHint')}</p>
                <button
                  onClick={triggerInstallPrompt}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                >
                  {t('install.installButton')}
                </button>
              </div>
            ) : null}

            <hr className="border-gray-200 dark:border-gray-700 mt-4" />
            <BackupSection theme={theme} />
          </div>
        )}

        {activeTab === 'account' && (
          <div className="space-y-4">
            {isSyncEnabled() && (
              <AuthSection theme={theme} />
            )}
            <SyncStatusRow theme={theme} signedIn={!!currentUser} userId={currentUser?.id} />
            {isSyncEnabled() && currentUser && (
              <ConnectionsSection theme={theme} accountId={currentUser.id} onCalendarCleaned={onCalendarBlocksCleaned} />
            )}
            <HiddenSourceItemsSection
              theme={theme}
              items={hiddenSourceItems}
              onUnhide={onUnhideSourceItem}
            />
          </div>
        )}

        </>
        )}
      </div>
      <ConfirmDialog
        open={confirmResetOpen}
        title={t('settings.resetModulesTitle')}
        description={t('settings.resetConfirm')}
        variant="danger"
        onConfirm={() => {
          setModules(instantiateDefaults(DEFAULT_MODULES));
          setStreakSettings({});
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
        theme={theme}
      />
    </div>
  );
}

// =============================================
// MODULE EDITOR
// =============================================
const DEFAULT_SLEEP_GOALS = {
  monday:    { bed: '23:00', wake: '07:00' },
  tuesday:   { bed: '23:00', wake: '07:00' },
  wednesday: { bed: '23:00', wake: '07:00' },
  thursday:  { bed: '23:00', wake: '07:00' },
  friday:    { bed: '00:00', wake: '08:30' },
  saturday:  { bed: '00:00', wake: '09:00' },
  sunday:    { bed: '23:00', wake: '07:30' },
};

function CollectionTagGroupsEditor({ tagGroups, items, onUpdateGroups, theme }) {
  const { t } = useTranslation();
  const showUndoToast = useUndoToast();
  const [confirmPending, setConfirmPending] = useState(null);

  const applyUpdate = (newGroups, newItems) => onUpdateGroups(newGroups, newItems !== undefined ? newItems : items);

  const addGroup = () => {
    applyUpdate([...tagGroups, { id: generateTagGroupId(), label: '', color: 'blue', allowMultiple: true, tags: [] }]);
  };

  const updateGroup = (groupId, patch) => {
    applyUpdate(tagGroups.map((g) => g.id === groupId ? { ...g, ...patch } : g));
  };

  const removeGroup = (groupId) => {
    const group = tagGroups.find((g) => g.id === groupId);
    const usedTagIds = new Set((group?.tags || []).map((t) => t.id));
    const inUse = items.some((it) => (it.tags || []).some((tid) => usedTagIds.has(tid)));
    if (inUse) { setConfirmPending({ type: 'group', groupId }); return; }
    doRemoveGroup(groupId);
  };

  // Snapshot van tagGroups én items vóór de mutatie (V12, #136): het
  // verwijderen van een groep strips de bijbehorende tags ook van alle
  // items, dus undo moet beide arrays in hun geheel terugzetten, niet alleen
  // de groep zelf. applyUpdate vervangt de state volledig, dus een dubbele
  // undo-klik zet 'm gewoon nogmaals op hetzelfde snapshot (idempotent).
  const doRemoveGroup = (groupId) => {
    const oldGroups = tagGroups;
    const oldItems = items;
    const group = tagGroups.find((g) => g.id === groupId);
    const usedTagIds = new Set((group?.tags || []).map((t) => t.id));
    const newItems = items.map((it) => ({ ...it, tags: (it.tags || []).filter((tid) => !usedTagIds.has(tid)) }));
    applyUpdate(tagGroups.filter((g) => g.id !== groupId), newItems);
    setConfirmPending(null);
    showUndoToast(t('toast.tagGroupDeleted'), () => applyUpdate(oldGroups, oldItems));
  };

  const addTagToGroup = (groupId) => {
    applyUpdate(tagGroups.map((g) =>
      g.id === groupId ? { ...g, tags: [...g.tags, { id: generateTagId(), label: '' }] } : g
    ));
  };

  const updateTagInGroup = (groupId, tagId, patch) => {
    applyUpdate(tagGroups.map((g) =>
      g.id === groupId ? { ...g, tags: g.tags.map((tag) => tag.id === tagId ? { ...tag, ...patch } : tag) } : g
    ));
  };

  const removeTag = (groupId, tagId) => {
    const inUse = items.some((it) => (it.tags || []).includes(tagId));
    if (inUse) { setConfirmPending({ type: 'tag', groupId, tagId }); return; }
    doRemoveTag(groupId, tagId);
  };

  // Zelfde snapshot-redenering als doRemoveGroup hierboven, maar dan voor een
  // losse tag.
  const doRemoveTag = (groupId, tagId) => {
    const oldGroups = tagGroups;
    const oldItems = items;
    const newGroups = tagGroups.map((g) =>
      g.id === groupId ? { ...g, tags: g.tags.filter((tag) => tag.id !== tagId) } : g
    );
    const newItems = items.map((it) => ({ ...it, tags: (it.tags || []).filter((id) => id !== tagId) }));
    applyUpdate(newGroups, newItems);
    setConfirmPending(null);
    showUndoToast(t('toast.tagDeleted'), () => applyUpdate(oldGroups, oldItems));
  };

  const pendingGroup = confirmPending ? tagGroups.find((g) => g.id === confirmPending.groupId) : null;
  const pendingGroupTagCount = pendingGroup?.tags.length || 0;

  return (
    <div className="space-y-3">
      <label className={`text-sm font-medium ${theme.textSecondary} block`}>
        {t('collections.tagGroups')}
      </label>
      {tagGroups.length === 0 && (
        <p className={`text-xs ${theme.textMuted}`}>{t('collections.noTagGroups')}</p>
      )}
      {tagGroups.map((group) => {
        const groupLabel = group.labelKey ? t(group.labelKey) : (group.label || '');
        return (
          <div key={group.id} className={`p-3 ${theme.cardSecondary} rounded-lg space-y-2`}>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={groupLabel}
                onChange={(e) => updateGroup(group.id, { label: e.target.value, labelKey: undefined })}
                placeholder={t('collections.groupLabel')}
                className={`flex-1 min-w-0 px-2 py-1 ${theme.input} rounded text-sm`}
              />
              <select
                value={group.color || 'blue'}
                onChange={(e) => updateGroup(group.id, { color: e.target.value })}
                className={`max-w-[110px] px-2 py-1 ${theme.input} rounded text-xs`}
                aria-label={t('collections.tagColorAria')}
              >
                {COLOR_OPTIONS.map((c) => (
                  <option key={c} value={c}>{t(`colors.${c}`)}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => removeGroup(group.id)}
                className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition"
                aria-label={t('collections.deleteTagGroupAria')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <label className={`flex items-center gap-2 text-xs ${theme.textMuted} cursor-pointer`}>
              <input
                type="checkbox"
                checked={!!group.allowMultiple}
                onChange={(e) => updateGroup(group.id, { allowMultiple: e.target.checked })}
              />
              {t('collections.allowMultiple')}
            </label>
            {group.tags.length > 0 && (
              <ul className="space-y-1">
                {group.tags.map((tag) => {
                  const tagLabel = tag.labelKey ? t(tag.labelKey) : (tag.label || '');
                  return (
                    <li key={tag.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={tagLabel}
                        onChange={(e) => updateTagInGroup(group.id, tag.id, { label: e.target.value, labelKey: undefined })}
                        placeholder={t('collections.newTagPlaceholder')}
                        className={`flex-1 px-2 py-1 ${theme.input} rounded text-sm`}
                      />
                      <button
                        type="button"
                        onClick={() => removeTag(group.id, tag.id)}
                        className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition"
                        aria-label={t('collections.deleteTagAria')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <button
              type="button"
              onClick={() => addTagToGroup(group.id)}
              className={`flex items-center gap-1.5 text-xs ${theme.textMuted} hover:text-blue-500 transition`}
            >
              <Plus className="w-3.5 h-3.5" />
              {t('collections.addTag')}
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={addGroup}
        className={`flex items-center gap-2 text-sm ${theme.textMuted} hover:text-blue-500 transition`}
      >
        <Plus className="w-4 h-4" />
        {t('collections.addTagGroup')}
      </button>
      <ConfirmDialog
        open={confirmPending?.type === 'group'}
        title={t('collections.deleteTagGroupTitle')}
        description={t('collections.deleteTagGroupDesc', { n: pendingGroupTagCount })}
        confirmLabel={t('common.delete')}
        variant="danger"
        onConfirm={() => doRemoveGroup(confirmPending.groupId)}
        onCancel={() => setConfirmPending(null)}
        theme={theme}
      />
      <ConfirmDialog
        open={confirmPending?.type === 'tag'}
        title={t('collections.deleteTagTitle')}
        description={t('collections.deleteTagDesc')}
        confirmLabel={t('common.delete')}
        variant="danger"
        onConfirm={() => doRemoveTag(confirmPending.groupId, confirmPending.tagId)}
        onCancel={() => setConfirmPending(null)}
        theme={theme}
      />
    </div>
  );
}

// Herbruikbare "meenemen in de dagplanning"-kaarttoggle (S10c) voor choice en
// counter: dezelfde optie als het vierde item in de checklist-opties-array
// hierboven, maar los omdat choice/counter geen opties-array hebben.
function PlanInDayToggle({ editing, update, theme, t }) {
  const isOn = !!editing.planInDay;
  return (
    <button
      type="button"
      onClick={() => update('planInDay', !isOn)}
      className={`w-full flex items-start gap-3 p-3 rounded-lg text-left transition ${theme.cardSecondary} ${theme.hover}`}
    >
      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition flex-shrink-0 mt-0.5 ${
        isOn ? `bg-${editing.color}-500 border-${editing.color}-500` : 'border-slate-300'
      }`}>
        {isOn && <Check className="w-3 h-3 text-white" />}
      </div>
      <div className="flex-1">
        <div className={`text-sm font-medium ${theme.textSecondary}`}>{t('modules.optPlanInDay.title')}</div>
        <div className={`text-xs ${theme.textMuted} mt-0.5`}>{t('modules.optPlanInDay.desc')}</div>
      </div>
    </button>
  );
}

// Herbruikbare blok-configuratie (S10c): tijd, duur en dagdeel-voorkeur voor
// één module-blok — checklist in blok-modus, of een choice-/
// counter-module (die altijd één blok zijn, geen losse items). Hergebruikt
// dezelfde componenten als customTasks/subgoals (TimeInput/DurationInput/
// DagdeelSelect), nu voor het eerst op moduleconfig-niveau.
function ModulePlanBlockConfig({ editing, update, theme, t }) {
  return (
    <div className={`${theme.cardSecondary} rounded-lg p-3 space-y-3`}>
      <div>
        <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('productivity.time')}</label>
        <TimeInput
          value={editing.time}
          onChange={(v) => update('time', v || undefined)}
          theme={theme}
          className="w-full"
        />
      </div>
      <div>
        <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('planner.duration.label')}</label>
        <DurationInput
          value={editing.duration}
          onChange={(v) => update('duration', v)}
          theme={theme}
          className="w-full"
        />
      </div>
      <div>
        <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('planner.window.label')}</label>
        <DagdeelSelect
          value={editing.window}
          onChange={(v) => update('window', v || undefined)}
          theme={theme}
          className="w-full"
        />
      </div>
    </div>
  );
}

function ModuleEditor({ module: mod, modules, onSave, onCancel, onDelete, onRestoreModule, theme }) {
  const { t } = useTranslation();
  const showUndoToast = useUndoToast();
  const TYPE_OPTIONS = useMemo(() => getTypeOptions(t), [t]);
  const [editing, setEditing] = useState(mod);
  const [newItem, setNewItem] = useState('');
  const [expandedItemId, setExpandedItemId] = useState(null);
  const [removingMetric, setRemovingMetric] = useState(null);
  const [confirmDeleteModule, setConfirmDeleteModule] = useState(false);
  const [metricLibraryOpen, setMetricLibraryOpen] = useState(false);
  const [addingMedInline, setAddingMedInline] = useState(false);
  const [addingEntryInline, setAddingEntryInline] = useState(false);
  const injMeds = injectableMeds(modules);
  const isNew = !mod.name && !mod.nameKey;
  const [step, setStep] = useState(
    isNew ? (mod.type ? 'preset' : 'type') : 'config'
  );
  const [presetTab, setPresetTab] = useState('suggestions');

  const update = (key, value) => setEditing(prev => ({ ...prev, [key]: value }));

  const addEntry = (key) => {
    if (newItem.trim()) {
      setEditing(prev => ({
        ...prev,
        [key]: [...(prev[key] || []), { id: `${key}_${Date.now()}`, label: newItem.trim() }]
      }));
      setNewItem('');
    }
  };

  const removeEntry = (key, id) => {
    setEditing(prev => ({
      ...prev,
      [key]: (prev[key] || []).filter(i => i.id !== id)
    }));
  };

  const updateItem = (itemId, patch) => {
    setEditing(prev => ({
      ...prev,
      items: (prev.items || []).map(i => i.id === itemId ? { ...i, ...patch } : i),
    }));
  };

  const selectType = (typeId) => {
    setEditing(prev => ({
      ...prev,
      type: typeId,
      ...(typeId === 'projects' && !prev.subjects ? { subjects: [] } : {}),
      ...(typeId === 'counter' && prev.unit === undefined ? {
        unit: 'minutes',
        dailyGoal: prev.dailyGoalMinutes ?? 30,
        weeklyMax: prev.weeklyMaxMinutes,
        presets: [],
        categoriesEnabled: false,
        categories: [],
      } : {}),
      ...(typeId === 'sleep' ? {
        goals: prev.goals || DEFAULT_SLEEP_GOALS,
        toleranceMinutes: prev.toleranceMinutes ?? 15,
        showMorningScore: typeof prev.showMorningScore === 'boolean' ? prev.showMorningScore : true,
      } : {}),
      ...(typeId === 'collection' ? {
        trackingMode: prev.trackingMode || 'completion',
        itemFields: prev.itemFields || { rating: true, notes: true, tags: true },
        tagGroups: prev.tagGroups || [],
        items: prev.items || [],
        countInStreak: false,
      } : {}),
      ...(typeId === 'measurements' ? {
        metrics: Array.isArray(prev.metrics) ? prev.metrics : [],
        countInStreak: false,
      } : {}),
      ...(typeId === 'medication' ? {
        meds: Array.isArray(prev.meds) ? prev.meds : [],
        countInStreak: false,
      } : {}),
      ...(typeId === 'bodymap' ? {
        log: Array.isArray(prev.log) ? prev.log : [],
        countInStreak: false,
      } : {}),
      ...(typeId === 'injectionSchedule' ? {
        entries: Array.isArray(prev.entries) ? prev.entries : [],
        countInStreak: false,
      } : {}),
    }));
    // Types zonder suggesties (bv. medication/bodymap/injectionSchedule) slaan
    // de suggesties-stap over en gaan direct naar "Zelf maken".
    const hasPresets = (MODULE_PRESETS[typeId] || []).length > 0;
    if (hasPresets) {
      setStep('preset');
      setPresetTab('suggestions');
    } else {
      setStep('config');
    }
  };

  const applyPreset = (preset) => {
    setEditing(prev => applyModulePreset(prev, preset));
    setStep('config');
  };

  const startBlank = () => setStep('config');

  const displayName = editing.name ?? (editing.nameKey ? t(editing.nameKey) : '');
  const canSave = !!displayName.trim();

  const buildSavePayload = () => {
    const trimmed = displayName.trim();
    // Default-/preset-module ongewijzigd: behoud nameKey, dump `name`. Zo blijft
    // de titel taal-reactief. User-rename: schrijf `name`, dump `nameKey`.
    if (editing.nameKey && trimmed === t(editing.nameKey)) {
      const { name: _drop, ...rest } = editing;
      return rest;
    }
    const { nameKey: _dropKey, ...rest } = editing;
    return { ...rest, name: trimmed };
  };

  // Zwaarste verwijdering van de audit (V12, #136): wist ineens alle
  // medicijnen/metingen/log/items van de module, dus eerst een bevestiging
  // en daarna undo. Snapshot is `mod`, de prop zoals meegegeven bij het
  // openen van de editor, niet `editing` (dat kan onopgeslagen wijzigingen
  // bevatten die de gebruiker net aan het intypen was).
  const handleConfirmDeleteModule = () => {
    setConfirmDeleteModule(false);
    onDelete(mod.id);
    showUndoToast(t('toast.moduleDeleted'), () => onRestoreModule?.(mod));
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className={`${theme.card} rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto my-4`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            {isNew && step !== 'type' && (
              <button
                onClick={() => {
                  const hasPresets = (MODULE_PRESETS[editing.type] || []).length > 0;
                  setStep(step === 'config' && hasPresets ? 'preset' : 'type');
                }}
                className={`p-1.5 ${theme.hover} rounded-lg ${theme.textMuted}`}
                aria-label={t('common.back')}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <h2 className={`text-xl font-bold ${theme.text}`}>
              {!isNew && t('modules.editTitle')}
              {isNew && step === 'type' && t('modules.newPickType')}
              {isNew && step === 'preset' && t('modules.pickPreset')}
              {isNew && step === 'config' && t('modules.configure')}
            </h2>
          </div>
          <button onClick={onCancel} className={`p-2 ${theme.hover} rounded-lg`}>
            <X className={`w-5 h-5 ${theme.textSecondary}`} />
          </button>
        </div>

        {step === 'type' && (
          <div className="space-y-4">
            <p className={`text-sm ${theme.textMuted}`}>
              {t('modules.typePicker')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {TYPE_OPTIONS.map(typ => (
                <button
                  key={typ.id}
                  onClick={() => selectType(typ.id)}
                  className={`p-3 rounded-lg text-left transition ${theme.cardSecondary} ${theme.textSecondary} hover:bg-blue-500 hover:text-white`}
                >
                  <div className="font-medium text-sm">{typ.label}</div>
                  <div className={`text-xs ${theme.textMuted}`}>{typ.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'preset' && (
          <div className="space-y-4">
            <div className={`flex gap-1 p-1 ${theme.cardSecondary} rounded-lg`}>
              <button
                onClick={() => setPresetTab('suggestions')}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
                  presetTab === 'suggestions' ? `${theme.card} ${theme.textSecondary} shadow-sm` : theme.textMuted
                }`}
              >
                {t('modules.suggestions')}
              </button>
              <button
                onClick={startBlank}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition ${theme.textMuted}`}
              >
                {t('modules.blankSelf')}
              </button>
            </div>

            {presetTab === 'suggestions' && (
              <div className="space-y-2">
                {(MODULE_PRESETS[editing.type] || []).map((preset, idx) => {
                  const PresetIcon = ICON_OPTIONS[preset.icon] || Sparkles;
                  return (
                    <button
                      key={idx}
                      onClick={() => applyPreset(preset)}
                      className={`w-full flex items-center gap-3 p-3 ${theme.cardSecondary} rounded-lg text-left ${theme.hover} transition`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-${preset.color}-100 dark:bg-${preset.color}-900/30 text-${preset.color}-500`}>
                        <PresetIcon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium ${theme.textSecondary}`}>{t(preset.nameKey)}</div>
                        {preset.unit && (
                          <div className={`text-xs ${theme.textMuted}`}>
                            {t('modules.presetGoal', { amount: formatAmount(preset.dailyGoal, preset.unit) })}
                          </div>
                        )}
                        {preset.items && (
                          <div className={`text-xs ${theme.textMuted}`}>{t('modules.presetItems', { n: preset.items.length })}</div>
                        )}
                        {preset.options && (
                          <div className={`text-xs ${theme.textMuted}`}>{t('modules.presetOptions', { n: preset.options.length })}</div>
                        )}
                        {preset.metrics && (
                          <div className={`text-xs ${theme.textMuted}`}>{t('modules.presetMetrics', { n: preset.metrics.length })}</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}


          </div>
        )}

        {step === 'config' && (
        <div className="space-y-4">
          <div>
            <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('common.name')}</label>
            <input
              type="text"
              value={editing.name ?? (editing.nameKey ? t(editing.nameKey) : '')}
              onChange={(e) => update('name', e.target.value)}
              placeholder={t('modules.namePlaceholder')}
              className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300`}
            />
          </div>

          <div>
            <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('common.icon')}</label>
            <div className="grid grid-cols-8 gap-1">
              {Object.keys(ICON_OPTIONS).map(iconName => {
                const Icon = ICON_OPTIONS[iconName];
                return (
                  <button
                    key={iconName}
                    onClick={() => update('icon', iconName)}
                    className={`aspect-square rounded-lg flex items-center justify-center transition ${
                      editing.icon === iconName ? `bg-${editing.color}-500 text-white` : `${theme.cardSecondary} ${theme.textMuted}`
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('common.color')}</label>
            <div className="flex gap-2 flex-wrap">
              {COLOR_OPTIONS.map(c => (
                <button
                  key={c}
                  onClick={() => update('color', c)}
                  className={`w-8 h-8 rounded-lg bg-${c}-500 transition ${
                    editing.color === c ? 'ring-2 ring-offset-2 ring-slate-400' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Meenemen in de dagplanning (S10c): choice en counter zijn altijd
              één blok (geen items), dus dezelfde toggle + tijd/duur/dagdeel-
              configuratie als checklist in blok-modus hieronder. Het
              bestaande tijdveld (voorheen altijd zichtbaar maar dood — nergens
              gelezen) verhuist mee onder de toggle: het krijgt nu pas een
              echt effect (de Planner leest het), dus hoort ook pas te tonen
              zodra de gebruiker dat effect heeft aangezet. */}
          {(editing.type === 'choice' || editing.type === 'counter') && (
            <>
              <PlanInDayToggle editing={editing} update={update} theme={theme} t={t} />
              {!!editing.planInDay && (
                <ModulePlanBlockConfig editing={editing} update={update} theme={theme} t={t} />
              )}
            </>
          )}

          {editing.type === 'checklist' && (
            <>
              <div className={`pt-4 border-t ${theme.border}`}>
                <label className={`text-sm font-medium ${theme.textSecondary} mb-3 block`}>{t('common.options')}</label>
                <div className="space-y-3">
                  {[
                    { key: 'allowNotes', title: t('modules.optDailyNotes.title'), desc: t('modules.optDailyNotes.desc') },
                    { key: 'allowDescriptions', title: t('modules.optInstructions.title'), desc: t('modules.optInstructions.desc') },
                    { key: 'allowTargets', title: t('modules.optSetsPerItem.title'), desc: t('modules.optSetsPerItem.desc') },
                    { key: 'planInDay', title: t('modules.optPlanInDay.title'), desc: t('modules.optPlanInDay.desc') },
                  ].map(opt => {
                    const isOn = !!editing[opt.key];
                    return (
                      <button
                        key={opt.key}
                        onClick={() => update(opt.key, !isOn)}
                        className={`w-full flex items-start gap-3 p-3 rounded-lg text-left transition ${theme.cardSecondary} ${theme.hover}`}
                      >
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition flex-shrink-0 mt-0.5 ${
                          isOn ? `bg-${editing.color}-500 border-${editing.color}-500` : 'border-slate-300'
                        }`}>
                          {isOn && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div className="flex-1">
                          <div className={`text-sm font-medium ${theme.textSecondary}`}>{opt.title}</div>
                          <div className={`text-xs ${theme.textMuted} mt-0.5`}>{opt.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Alleen zichtbaar met de toggle hierboven aan (S10c): los per
                  item of als één blok in de Planner. Blok-modus toont daarna
                  hetzelfde tijd/duur/dagdeel-groepje als choice/counter
                  hieronder — één module is dan één plan-item, geen losse items. */}
              {!!editing.planInDay && (
                <div>
                  <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                    {t('modules.planGranularity.label')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'items', label: t('modules.planGranularity.items') },
                      { id: 'block', label: t('modules.planGranularity.block') },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => update('planGranularity', opt.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                          (editing.planGranularity || 'items') === opt.id
                            ? `bg-${editing.color}-500 text-white`
                            : `${theme.cardSecondary} ${theme.textMuted}`
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!!editing.planInDay && editing.planGranularity === 'block' && (
                <ModulePlanBlockConfig editing={editing} update={update} theme={theme} t={t} />
              )}

              <label className={`flex items-center gap-2 text-sm ${theme.textSecondary}`}>
                <input
                  type="checkbox"
                  checked={!!editing.health}
                  onChange={(e) => update('health', e.target.checked)}
                />
                {t('modules.healthModeEnabled')}
              </label>

              <div>
                <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('common.items')}</label>
                <div className="space-y-2 mb-2">
                  {(editing.items || []).map(item => {
                    const isExpanded = expandedItemId === item.id;
                    return (
                      <div key={item.id} className={`${theme.cardSecondary} rounded-lg`}>
                        <div className="flex items-center gap-2 p-2">
                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) => updateItem(item.id, { label: e.target.value })}
                            className={`flex-1 px-2 py-1 ${theme.input} rounded text-sm focus:outline-none focus:ring-2 focus:ring-${editing.color}-300`}
                          />
                          {/* Instellingen-knop staat altijd aan: naast de optionele
                              beschrijving/sets zit hier ook het optionele tijdstip
                              (voor de Dag-view), dat los staat van allowDescriptions/allowTargets. */}
                          <button
                            onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                            className={`p-1.5 rounded transition ${
                              isExpanded ? `bg-${editing.color}-500 text-white` : `${theme.textMuted} ${theme.hover}`
                            }`}
                            title={t('modules.itemSettings')}
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => removeEntry('items', item.id)}
                            className="text-slate-400 hover:text-red-500 p-1.5"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        {isExpanded && (
                          <div className="px-2 pb-2 space-y-2">
                            {editing.allowDescriptions && (
                              <div>
                                <label className={`text-xs font-medium ${theme.textMuted} mb-1 block`}>{t('modules.instruction')}</label>
                                <textarea
                                  value={item.description || ''}
                                  onChange={(e) => updateItem(item.id, { description: e.target.value })}
                                  rows={2}
                                  placeholder={t('modules.instructionPlaceholder')}
                                  className={`w-full px-2 py-1.5 ${theme.input} rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-300`}
                                />
                              </div>
                            )}
                            {editing.allowTargets && (
                              <div>
                                <label className={`text-xs font-medium ${theme.textMuted} mb-1 block`}>{t('modules.setsLabel')}</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={item.target ?? ''}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    updateItem(item.id, { target: v === '' ? undefined : Math.max(1, parseInt(v, 10) || 1) });
                                  }}
                                  placeholder={t('modules.setsPlaceholder')}
                                  className={`w-24 px-2 py-1.5 ${theme.input} rounded text-sm focus:outline-none focus:ring-2 focus:ring-rose-300`}
                                />
                              </div>
                            )}
                            {/* Alleen tonen als de module "meenemen in de
                                dagplanning" aan heeft (S10c) — anders wordt de
                                editor voller voor wie dit niet gebruikt. Het
                                tijdveld bestond al (nergens gelezen); vanaf nu
                                is dat de standaardtijd voor de Planner. */}
                            {!!editing.planInDay && (
                              <>
                                <div>
                                  <label className={`text-xs font-medium ${theme.textMuted} mb-1 block`}>{t('productivity.time')}</label>
                                  <TimeInput
                                    value={item.time}
                                    onChange={(v) => updateItem(item.id, { time: v || undefined })}
                                    theme={theme}
                                  />
                                </div>
                                <div>
                                  <label className={`text-xs font-medium ${theme.textMuted} mb-1 block`}>{t('planner.duration.label')}</label>
                                  <DurationInput
                                    value={item.duration}
                                    onChange={(v) => updateItem(item.id, { duration: v })}
                                    theme={theme}
                                  />
                                </div>
                                <div>
                                  <label className={`text-xs font-medium ${theme.textMuted} mb-1 block`}>{t('planner.window.label')}</label>
                                  <DagdeelSelect
                                    value={item.window}
                                    onChange={(v) => updateItem(item.id, { window: v || undefined })}
                                    theme={theme}
                                  />
                                </div>
                                <label className={`flex items-center gap-2 text-xs ${theme.textMuted}`}>
                                  <input
                                    type="checkbox"
                                    checked={item.planInDay !== false}
                                    onChange={(e) => updateItem(item.id, { planInDay: e.target.checked ? undefined : false })}
                                  />
                                  {t('modules.optPlanItem.title')}
                                </label>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newItem}
                    onChange={(e) => setNewItem(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addEntry('items')}
                    placeholder={t('modules.newItemPlaceholder')}
                    className={`flex-1 px-3 py-2 ${theme.input} rounded-lg text-sm`}
                  />
                  <button onClick={() => addEntry('items')} className={`px-3 py-2 bg-${editing.color}-500 text-white rounded-lg`}>
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}

          {editing.type === 'choice' && (
            <div>
              <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('common.options')}</label>
              <div className="space-y-2 mb-2">
                {(editing.options || []).map(opt => (
                  <div key={opt.id} className={`flex items-center gap-2 p-2 ${theme.cardSecondary} rounded-lg`}>
                    <span className={`flex-1 text-sm ${theme.textSecondary}`}>{opt.label}</span>
                    <button
                      onClick={() => removeEntry('options', opt.id)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newItem}
                  onChange={(e) => setNewItem(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addEntry('options')}
                  placeholder={t('modules.optionPlaceholder')}
                  className={`flex-1 px-3 py-2 ${theme.input} rounded-lg text-sm`}
                />
                <button onClick={() => addEntry('options')} className={`px-3 py-2 bg-${editing.color}-500 text-white rounded-lg`}>
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {editing.type === 'counter' && (() => {
            const unit = editing.unit || 'minutes';
            const isMinutes = unit === 'minutes';
            const dailyGoal = editing.dailyGoal ?? editing.dailyGoalMinutes ?? 0;
            const weeklyMax = editing.weeklyMax ?? editing.weeklyMaxMinutes ?? '';
            const presetsString = (editing.presets || []).join(', ');
            const categoriesString = (editing.categories || []).join(', ');
            const display = editing.counterDisplay ?? 'bar';
            const setBoth = (goalKey, legacyKey, parsed) => {
              setEditing(prev => ({ ...prev, [goalKey]: parsed, [legacyKey]: parsed }));
            };
            const updateUnit = (newUnit) => {
              setEditing(prev => ({ ...prev, unit: newUnit }));
            };
            const updatePresets = (str) => {
              const parsed = str
                .split(',')
                .map(s => parseFloat(s.trim()))
                .filter(n => !isNaN(n) && n > 0);
              update('presets', parsed);
            };
            const updateCategories = (str) => {
              const parsed = str.split(',').map(s => s.trim()).filter(Boolean);
              update('categories', parsed);
            };

            return (
              <>
                <div>
                  <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('modules.unit')}</label>
                  <select
                    value={unit}
                    onChange={(e) => updateUnit(e.target.value)}
                    className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                  >
                    {COUNTER_UNITS.map(u => (
                      <option key={u} value={u}>{t('modules.units.' + u)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>{t('modules.counterDisplay')}</label>
                  <div className="grid grid-cols-4 gap-2">
                    {DISPLAY_STYLE_KEYS.map((key) => {
                      const active = display === key;
                      const labelKey = `counterDisplay${key.charAt(0).toUpperCase()}${key.slice(1)}`;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => update('counterDisplay', key)}
                          aria-pressed={active}
                          className={`flex flex-col items-center gap-1 px-2 py-2 rounded-lg text-xs font-medium transition border ${
                            active
                              ? `border-${editing.color}-500 ${theme.cardSecondary}`
                              : `border-transparent ${theme.cardSecondary} ${theme.hover}`
                          }`}
                        >
                          <span className="flex items-center justify-center h-9">
                            <CounterDisplay
                              displayStyle={key}
                              value={6}
                              goal={10}
                              colorKey={active ? editing.color : null}
                              size={28}
                            />
                          </span>
                          <span className={active ? `text-${editing.color}-600` : theme.textSecondary}>
                            {t(`modules.${labelKey}`)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                    {isMinutes ? t('modules.dailyGoalMinutes') : t('modules.dailyGoalUnit', { unit })}
                  </label>
                  <input
                    type="number"
                    value={dailyGoal || ''}
                    onChange={(e) => setBoth('dailyGoal', 'dailyGoalMinutes', parseFloat(e.target.value) || 0)}
                    className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                  />
                </div>

                <div>
                  <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                    {isMinutes ? t('modules.weeklyMaxMinutes') : t('modules.weeklyMaxUnit', { unit })}
                  </label>
                  <input
                    type="number"
                    value={weeklyMax === null ? '' : weeklyMax}
                    onChange={(e) => {
                      const v = e.target.value ? parseFloat(e.target.value) : null;
                      setBoth('weeklyMax', 'weeklyMaxMinutes', v);
                    }}
                    placeholder={t('modules.weeklyMaxPlaceholder')}
                    className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                  />
                </div>

                <label className={`flex items-center gap-2 text-sm ${theme.textSecondary}`}>
                  <input
                    type="checkbox"
                    checked={!!editing.health}
                    onChange={(e) => update('health', e.target.checked)}
                  />
                  {t('modules.healthModeEnabled')}
                </label>

                {isMinutes ? (
                  <details className={`${theme.cardSecondary} rounded-lg p-3`}>
                    <summary className={`text-sm font-medium ${theme.textSecondary} cursor-pointer`}>
                      {t('modules.advanced')}
                    </summary>
                    <div className="mt-3 space-y-3">
                      <div>
                        <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                          {t('modules.presets')}
                        </label>
                        <input
                          type="text"
                          defaultValue={presetsString}
                          onBlur={(e) => updatePresets(e.target.value)}
                          placeholder={t('modules.presetsPlaceholderMinutes')}
                          className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                        />
                      </div>

                      <label className={`flex items-center gap-2 text-sm ${theme.textSecondary}`}>
                        <input
                          type="checkbox"
                          checked={!!editing.categoriesEnabled}
                          onChange={(e) => update('categoriesEnabled', e.target.checked)}
                        />
                        {t('modules.useCategories')}
                      </label>

                      {editing.categoriesEnabled && (
                        <div>
                          <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                            {t('modules.categories')}
                          </label>
                          <input
                            type="text"
                            defaultValue={categoriesString}
                            onBlur={(e) => updateCategories(e.target.value)}
                            placeholder={t('modules.categoriesPlaceholderWork')}
                            className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                          />
                        </div>
                      )}
                    </div>
                  </details>
                ) : (
                  <>
                    <div>
                      <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                        {t('modules.presets')}
                      </label>
                      <input
                        type="text"
                        defaultValue={presetsString}
                        onBlur={(e) => updatePresets(e.target.value)}
                        placeholder={t('modules.presetsPlaceholderUnit')}
                        className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                      />
                    </div>

                    <label className={`flex items-center gap-2 text-sm ${theme.textSecondary}`}>
                      <input
                        type="checkbox"
                        checked={!!editing.categoriesEnabled}
                        onChange={(e) => update('categoriesEnabled', e.target.checked)}
                      />
                      {t('modules.useCategories')}
                    </label>

                    {editing.categoriesEnabled && (
                      <div>
                        <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                          {t('modules.categories')}
                        </label>
                        <input
                          type="text"
                          defaultValue={categoriesString}
                          onBlur={(e) => updateCategories(e.target.value)}
                          placeholder={t('modules.categoriesPlaceholderDrink')}
                          className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                        />
                      </div>
                    )}
                  </>
                )}

                {(() => {
                  const cel = editing.celebration ?? { enabled: false, animation: 'cowDrinkMilk', mode: 'overlay' };
                  const goalSet = (editing.dailyGoal ?? editing.dailyGoalMinutes ?? 0) > 0;
                  const animationOptions = Object.values(CELEBRATION_ANIMATIONS);
                  return (
                    <div className={`${theme.cardSecondary} rounded-lg p-3 space-y-3`}>
                      <label className={`flex items-center gap-2 text-sm ${theme.textSecondary}`}>
                        <input
                          type="checkbox"
                          checked={!!cel.enabled}
                          disabled={!goalSet}
                          onChange={(e) => update('celebration', { ...cel, enabled: e.target.checked })}
                        />
                        {t('modules.celebrationEnabled')}
                      </label>
                      {!goalSet && (
                        <p className={`text-xs ${theme.textSecondary} opacity-70`}>
                          {t('modules.celebrationDisabledHint')}
                        </p>
                      )}
                      {cel.enabled && goalSet && (
                        <div>
                          <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                            {t('modules.celebrationAnimation')}
                          </label>
                          <select
                            value={cel.animation}
                            onChange={(e) => update('celebration', { ...cel, animation: e.target.value })}
                            className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                          >
                            {animationOptions.map(a => (
                              <option key={a.id} value={a.id}>{t(a.labelKey)}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {unit === 'kcal' && (() => {
                  const nutrition = editing.nutrition || defaultModuleNutrition();
                  // Alleen andere modules zijn kandidaat: een teller die naar
                  // zichzelf wijst zou zijn eigen kcal-regel verdubbelen.
                  const drinkCandidates = drinkModuleCandidates(modules).filter(m => m.id !== editing.id);
                  const savedDrinkId = nutrition.drinkModuleId || '';
                  // Opgeslagen id dat niet (meer) resolvet: de module is uit,
                  // verwijderd of van eenheid veranderd. De waarde blijft
                  // staan — de select toont hem als eigen, uitgeschakelde
                  // optie zodat hij niet stil "Geen" lijkt te zijn.
                  const drinkDangling = !!savedDrinkId && !resolveDrinkModule(modules, editing);
                  return (
                    <div className={`${theme.cardSecondary} rounded-lg p-3 space-y-3`}>
                      <label className={`flex items-center gap-2 text-sm ${theme.textSecondary}`}>
                        <input
                          type="checkbox"
                          checked={nutritionEnabled(editing)}
                          onChange={(e) => update('nutrition', { ...nutrition, enabled: e.target.checked })}
                        />
                        {t('nutrition.library.enabledLabel')}
                      </label>
                      {nutritionEnabled(editing) && (
                        <p className={`text-xs ${theme.textSecondary} opacity-70`}>
                          {t('nutrition.library.settingsHint')}
                        </p>
                      )}
                      {nutritionEnabled(editing) && (
                        <div>
                          <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                            {t('nutrition.drink.label')}
                          </label>
                          <select
                            value={savedDrinkId}
                            onChange={(e) => update('nutrition', { ...nutrition, drinkModuleId: e.target.value || null })}
                            className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                          >
                            <option value="">{t('nutrition.drink.none')}</option>
                            {drinkCandidates.map(m => (
                              <option key={m.id} value={m.id}>{resolveModuleName(m, t)}</option>
                            ))}
                            {drinkDangling && (
                              <option value={savedDrinkId} disabled>{t('nutrition.drink.unavailableOption')}</option>
                            )}
                          </select>
                          {drinkDangling && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                              {t('nutrition.drink.unavailableWarning')}
                            </p>
                          )}
                          {!drinkDangling && drinkCandidates.length === 0 && (
                            <p className={`text-xs ${theme.textSecondary} opacity-70 mt-2`}>
                              {t('nutrition.drink.noCandidatesHint')}
                            </p>
                          )}
                        </div>
                      )}
                      {nutritionEnabled(editing) && (
                        <NutritionStyleSettings
                          nutrition={nutrition}
                          onChange={(next) => update('nutrition', next)}
                          theme={theme}
                          t={t}
                        />
                      )}
                    </div>
                  );
                })()}
              </>
            );
          })()}

          {editing.type === 'sleep' && (() => {
            const goals = editing.goals || DEFAULT_SLEEP_GOALS;
            const tol = editing.toleranceMinutes ?? 15;
            const showScore = typeof editing.showMorningScore === 'boolean' ? editing.showMorningScore : true;
            const setGoal = (weekdayKey, field, value) => {
              setEditing(prev => ({
                ...prev,
                goals: {
                  ...(prev.goals || DEFAULT_SLEEP_GOALS),
                  [weekdayKey]: {
                    ...((prev.goals || DEFAULT_SLEEP_GOALS)[weekdayKey] || {}),
                    [field]: value,
                  },
                },
              }));
            };
            return (
              <>
                <div>
                  <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                    {t('modules.sleepGoalsHeader')}
                  </label>
                  <div className="space-y-1">
                    {WEEKDAY_KEYS.map((wk, i) => {
                      const dayLabel = weekdayLabelLong(wk);
                      const g = goals[wk] || { bed: '', wake: '' };
                      return (
                        <div key={wk} className="flex items-center gap-2">
                          <span className={`text-xs ${theme.textMuted} w-20 capitalize`}>{dayLabel}</span>
                          <input
                            type="time"
                            value={g.bed || ''}
                            onChange={(e) => setGoal(wk, 'bed', e.target.value)}
                            className={`flex-1 min-w-0 px-2 py-1 ${theme.input} rounded text-sm`}
                          />
                          <span className={`text-xs ${theme.textMuted}`}>{t('common.to')}</span>
                          <input
                            type="time"
                            value={g.wake || ''}
                            onChange={(e) => setGoal(wk, 'wake', e.target.value)}
                            className={`flex-1 min-w-0 px-2 py-1 ${theme.input} rounded text-sm`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                    {t('modules.tolerance')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={tol}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      update('toleranceMinutes', isNaN(v) || v < 1 ? 15 : v);
                    }}
                    className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                  />
                  <p className={`text-xs ${theme.textMuted} mt-1`}>
                    {t('modules.toleranceHint')}
                  </p>
                </div>

                <label className={`flex items-center gap-2 text-sm ${theme.textSecondary}`}>
                  <input
                    type="checkbox"
                    checked={showScore}
                    onChange={(e) => update('showMorningScore', e.target.checked)}
                  />
                  {t('modules.morningScoreAsk')}
                </label>
              </>
            );
          })()}

          {editing.type === 'collection' && (() => {
            const trackingMode = editing.trackingMode || 'completion';
            const fields = editing.itemFields || { rating: true, notes: true, tags: true };
            const tagGroups = editing.tagGroups || [];
            const showUnit = trackingMode === 'amount' || trackingMode === 'flexible';
            const setField = (key, value) => {
              setEditing(prev => ({
                ...prev,
                itemFields: { ...(prev.itemFields || { rating: true, notes: true, tags: true }), [key]: value },
              }));
            };
            return (
              <>
                <div>
                  <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                    {t('collections.trackAs')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'completion', label: t('collections.trackingModes.completion') },
                      { id: 'count', label: t('collections.trackingModes.count') },
                      { id: 'amount', label: t('collections.trackingModes.amount') },
                      { id: 'flexible', label: t('collections.trackingModes.flexible') },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => update('trackingMode', opt.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                          trackingMode === opt.id ? 'bg-blue-500 text-white' : `${theme.cardSecondary} ${theme.textMuted}`
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {showUnit && (
                  <div>
                    <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                      {t('collections.unit')}
                    </label>
                    <input
                      type="text"
                      value={editing.amountUnit || ''}
                      onChange={(e) => update('amountUnit', e.target.value)}
                      placeholder={t('collections.unitPlaceholder')}
                      className={`w-full px-3 py-2 ${theme.input} rounded-lg text-sm`}
                    />
                  </div>
                )}

                <div>
                  <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                    {t('collections.fieldsPerItem')}
                  </label>
                  <div className="space-y-1">
                    {[
                      { id: 'rating', label: t('collections.fieldRatingStars') },
                      { id: 'notes', label: t('collections.fieldNotes') },
                      { id: 'tags', label: t('collections.fieldTags') },
                    ].map(f => (
                      <label key={f.id} className={`flex items-center gap-2 text-sm ${theme.textSecondary}`}>
                        <input
                          type="checkbox"
                          checked={!!fields[f.id]}
                          onChange={(e) => setField(f.id, e.target.checked)}
                        />
                        {f.label}
                      </label>
                    ))}
                  </div>
                </div>

                {fields.tags && (
                  <CollectionTagGroupsEditor
                    tagGroups={tagGroups}
                    items={editing.items || []}
                    onUpdateGroups={(newGroups, newItems) =>
                      setEditing(prev => ({ ...prev, tagGroups: newGroups, items: newItems !== undefined ? newItems : prev.items }))
                    }
                    theme={theme}
                  />
                )}
              </>
            );
          })()}

          {editing.type === 'measurements' && (() => {
            const metrics = (editing.metrics || []).filter(Boolean);
            const updateMetric = (id, patch) => {
              setEditing(prev => ({
                ...prev,
                metrics: (prev.metrics || []).map(m =>
                  m.id === id ? { ...m, ...patch, ...(patch.name !== undefined ? { nameKey: undefined } : {}) } : m
                ),
              }));
            };
            const addMetric = () => {
              setEditing(prev => ({
                ...prev,
                metrics: [
                  ...(prev.metrics || []),
                  createMetric({ unit: 'kg', icon: 'Activity', decimals: 1 }),
                ],
              }));
            };
            const requestRemove = (metric) => {
              if ((metric.events || []).length > 0) {
                setRemovingMetric(metric);
              } else {
                setEditing(prev => ({
                  ...prev,
                  metrics: (prev.metrics || []).filter(m => m.id !== metric.id),
                }));
              }
            };
            return (
              <div>
                <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                  {t('modules.measurements.metricsLabel')}
                </label>
                <div className="space-y-2 mb-2">
                  {metrics.map((metric) => {
                    const isExpanded = expandedItemId === metric.id;
                    const MetricIcon = ICON_OPTIONS[metric.icon] || ICON_OPTIONS.Activity;
                    const displayMetricName = metric.name ?? (metric.nameKey ? t(metric.nameKey) : '');
                    return (
                      <div key={metric.id} className={`${theme.cardSecondary} rounded-lg`}>
                        <div className="flex items-center gap-2 p-2">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${theme.card} ${theme.textMuted}`}>
                            <MetricIcon className="w-4 h-4" />
                          </div>
                          <input
                            type="text"
                            value={displayMetricName}
                            onChange={(e) => updateMetric(metric.id, { name: e.target.value })}
                            placeholder={t('modules.measurements.fields.name')}
                            className={`flex-1 px-2 py-1 ${theme.input} rounded text-sm focus:outline-none focus:ring-2 focus:ring-${editing.color}-300`}
                          />
                          <select
                            value={metric.unit || 'kg'}
                            onChange={(e) => updateMetric(metric.id, { unit: e.target.value })}
                            className={`px-2 py-1 ${theme.input} rounded text-sm focus:outline-none focus:ring-2 focus:ring-${editing.color}-300`}
                            aria-label={t('modules.measurements.fields.unit')}
                          >
                            {MEASUREMENT_UNITS.map(u => (
                              <option key={u.key} value={u.key}>{unitSymbol(u.key)}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => setExpandedItemId(isExpanded ? null : metric.id)}
                            className={`p-1.5 rounded transition ${
                              isExpanded ? `bg-${editing.color}-500 text-white` : `${theme.textMuted} ${theme.hover}`
                            }`}
                            title={t('modules.itemSettings')}
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => requestRemove(metric)}
                            className="text-slate-400 hover:text-red-500 p-1.5"
                            aria-label={t('common.delete')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        {isExpanded && (
                          <div className="px-2 pb-3 space-y-3">
                            <div>
                              <label className={`text-xs font-medium ${theme.textMuted} mb-1 block`}>
                                {t('common.icon')}
                              </label>
                              <div className="grid grid-cols-8 gap-1">
                                {Object.keys(ICON_OPTIONS).map(iconName => {
                                  const Icon = ICON_OPTIONS[iconName];
                                  return (
                                    <button
                                      key={iconName}
                                      type="button"
                                      onClick={() => updateMetric(metric.id, { icon: iconName })}
                                      className={`aspect-square rounded-lg flex items-center justify-center transition ${
                                        metric.icon === iconName ? `bg-${editing.color}-500 text-white` : `${theme.card} ${theme.textMuted}`
                                      }`}
                                    >
                                      <Icon className="w-4 h-4" />
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                            <div className="flex gap-3">
                              <div className="flex-1">
                                <label className={`text-xs font-medium ${theme.textMuted} mb-1 block`}>
                                  {t('modules.measurements.fields.target')}
                                </label>
                                <input
                                  type="number"
                                  step="any"
                                  value={metric.target ?? ''}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v === '') updateMetric(metric.id, { target: null });
                                    else {
                                      const n = Number(v);
                                      if (Number.isFinite(n)) updateMetric(metric.id, { target: n });
                                    }
                                  }}
                                  placeholder="—"
                                  className={`w-full px-2 py-1.5 ${theme.input} rounded text-sm focus:outline-none focus:ring-2 focus:ring-${editing.color}-300`}
                                />
                              </div>
                              <div>
                                <label className={`text-xs font-medium ${theme.textMuted} mb-1 block`}>
                                  {t('modules.measurements.fields.decimals')}
                                </label>
                                <div className="flex gap-1">
                                  {[0, 1, 2].map(n => (
                                    <button
                                      key={n}
                                      type="button"
                                      onClick={() => updateMetric(metric.id, { decimals: n })}
                                      className={`px-3 py-1.5 rounded text-sm font-medium transition ${
                                        (metric.decimals ?? 1) === n ? `bg-${editing.color}-500 text-white` : `${theme.card} ${theme.textMuted}`
                                      }`}
                                    >
                                      {n}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => updateMetric(metric.id, { lowerIsBetter: !metric.lowerIsBetter })}
                              className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition ${theme.card} ${theme.hover}`}
                            >
                              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition flex-shrink-0 ${
                                metric.lowerIsBetter ? `bg-${editing.color}-500 border-${editing.color}-500` : 'border-slate-300'
                              }`}>
                                {metric.lowerIsBetter && <Check className="w-3 h-3 text-white" />}
                              </div>
                              <div className="flex-1">
                                <div className={`text-sm font-medium ${theme.textSecondary}`}>
                                  {t('modules.measurements.fields.lowerIsBetter')}
                                </div>
                                <div className={`text-xs ${theme.textMuted} mt-0.5`}>
                                  {t('modules.measurements.fields.lowerIsBetterDesc')}
                                </div>
                              </div>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMetricLibraryOpen(true)}
                    className={`px-3 py-2 ${theme.cardSecondary} ${theme.textSecondary} rounded-lg text-sm font-medium flex items-center justify-center gap-1 ${theme.hover}`}
                  >
                    <BookOpen className="w-4 h-4" />
                    {t('modules.measurements.fromLibrary')}
                  </button>
                  <button
                    type="button"
                    onClick={addMetric}
                    className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    {t('modules.measurements.customMetric')}
                  </button>
                </div>
                {metricLibraryOpen && (
                  <MetricLibraryModal
                    onPick={(libraryKey) => {
                      const newMetric = instantiateMetric(libraryKey);
                      if (!newMetric) return;
                      setEditing(prev => ({ ...prev, metrics: [...(prev.metrics || []), newMetric] }));
                      setMetricLibraryOpen(false);
                    }}
                    onClose={() => setMetricLibraryOpen(false)}
                    theme={theme}
                    t={t}
                  />
                )}
              </div>
            );
          })()}

          {editing.type === 'medication' && (
            <div>
              <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                {t('medication.myMeds')}
              </label>
              {(editing.meds || []).length > 0 && (
                <ul className="space-y-2 mb-2">
                  {(editing.meds || []).map((med) => (
                    <li key={med.id} className={`flex items-center gap-2 p-2 ${theme.cardSecondary} rounded-lg`}>
                      <span
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: getColorHex(med.color) }}
                        aria-hidden="true"
                      />
                      <span className={`flex-1 text-sm ${theme.textSecondary} truncate`}>{med.name}</span>
                      <button
                        type="button"
                        onClick={() => setEditing(prev => ({ ...prev, meds: (prev.meds || []).filter(m => m.id !== med.id) }))}
                        className="text-slate-400 hover:text-red-500 p-1.5"
                        aria-label={t('common.delete')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                onClick={() => setAddingMedInline(true)}
                className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 ${theme.cardSecondary} ${theme.hover} ${theme.textSecondary} rounded-lg text-sm font-medium`}
              >
                <Plus className="w-4 h-4" />
                {t('medication.addMed')}
              </button>
              <p className={`text-xs ${theme.textMuted} mt-2`}>
                {t('modules.medicationEditorNote')}
              </p>
              <MedFormModal
                open={addingMedInline}
                mode="add"
                module={editing}
                onClose={() => setAddingMedInline(false)}
                onSave={(med) => setEditing(prev => ({ ...prev, meds: [...(prev.meds || []), med] }))}
                theme={theme}
              />
            </div>
          )}

          {editing.type === 'bodymap' && (
            injMeds.length > 0 ? (
              <BodymapModuleCard
                module={editing}
                meds={injMeds}
                iconOptions={ICON_OPTIONS}
                onLogInjection={(modId, event) => setEditing(prev => logInjection(prev, event))}
                onRemoveInjection={(modId, id) => setEditing(prev => removeInjectionById(prev, id))}
                onMoveInjection={(modId, id, patch) => setEditing(prev => updateInjectionPosition(prev, id, {
                  x: patch.x,
                  y: patch.y,
                  zoneId: zoneFor(patch.x, patch.y, patch.view || 'front'),
                }))}
                onSetDotWindow={(modId, windowId) => setEditing(prev => ({ ...prev, dotWindow: windowId }))}
                theme={theme}
              />
            ) : (
              <p className={`text-xs ${theme.textMuted}`}>
                {t('modules.bodymapEditorNote')}
              </p>
            )
          )}

          {editing.type === 'injectionSchedule' && (
            <div>
              <label className={`text-sm font-medium ${theme.textSecondary} mb-2 block`}>
                {t('injectionSchedule.entryCount', { count: (editing.entries || []).length })}
              </label>
              {(editing.entries || []).length > 0 && (
                <ul className="space-y-2 mb-2">
                  {(editing.entries || []).map((entry) => {
                    const entryMed = scheduleEntryMed(entry, injMeds);
                    const entryZone = INJECTION_ZONES.find((z) => z.id === entry.zone);
                    return (
                      <li key={entry.id} className={`flex items-center gap-2 p-2 ${theme.cardSecondary} rounded-lg`}>
                        <span
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: getColorHex(entryMed?.color) }}
                          aria-hidden="true"
                        />
                        <div className="flex-1 min-w-0">
                          <span className={`block text-sm ${theme.textSecondary} truncate`}>
                            {entryMed?.name || t('injectionSchedule.unknownMed')}
                          </span>
                          <span className={`text-xs ${theme.textMuted}`}>
                            {entryZone ? t(entryZone.labelKey) : entry.zone}
                            {' · '}
                            {t(`medication.${FREQUENCY_LABEL_KEYS[entry.frequencyId] || FREQUENCY_LABEL_KEYS.weekly}`)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditing(prev => ({ ...prev, entries: (prev.entries || []).filter(e => e.id !== entry.id) }))}
                          className="text-slate-400 hover:text-red-500 p-1.5"
                          aria-label={t('common.delete')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {(editing.entries || []).length === 0 && (
                <p className={`text-xs ${theme.textMuted} mb-2`}>
                  {t('injectionSchedule.emptyEntries')}
                </p>
              )}
              <button
                type="button"
                onClick={() => setAddingEntryInline(true)}
                className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 ${theme.cardSecondary} ${theme.hover} ${theme.textSecondary} rounded-lg text-sm font-medium`}
              >
                <Plus className="w-4 h-4" />
                {t('injectionSchedule.addEntry')}
              </button>
              <p className={`text-xs ${theme.textMuted} mt-2`}>
                {t('modules.injectionScheduleEditorNote')}
              </p>
              <ScheduleEntryFormModal
                open={addingEntryInline}
                mode="add"
                meds={injMeds}
                onClose={() => setAddingEntryInline(false)}
                onSave={(entry) => setEditing(prev => ({ ...prev, entries: [...(prev.entries || []), entry] }))}
                theme={theme}
              />
            </div>
          )}
        </div>
        )}

        {step === 'config' && (
          <div className="flex gap-2 mt-6">
            {!isNew && (
              <button
                onClick={() => setConfirmDeleteModule(true)}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition"
                aria-label={t('modules.confirmDelete.deleteAria')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onCancel}
              className={`px-4 py-2 ${theme.cardSecondary} ${theme.textSecondary} rounded-lg text-sm font-medium transition`}
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={() => canSave && onSave(buildSavePayload())}
              disabled={!canSave}
              className="flex-1 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-300 text-white rounded-lg text-sm font-medium transition"
            >
              {t('common.save')}
            </button>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={!!removingMetric}
        title={t('modules.measurements.confirmDeleteMetric.title')}
        description={removingMetric
          ? t('modules.measurements.confirmDeleteMetric.description', { count: (removingMetric.events || []).length })
          : ''}
        confirmLabel={t('common.delete')}
        variant="danger"
        onConfirm={() => {
          const target = removingMetric;
          setRemovingMetric(null);
          if (!target) return;
          setEditing(prev => ({
            ...prev,
            metrics: (prev.metrics || []).filter(m => m.id !== target.id),
          }));
          showUndoToast(t('toast.metricDeleted'), () => {
            setEditing(prev => (prev.metrics || []).some(m => m.id === target.id)
              ? prev
              : { ...prev, metrics: [...(prev.metrics || []), target] });
          });
        }}
        onCancel={() => setRemovingMetric(null)}
        theme={theme}
      />
      <ConfirmDialog
        open={confirmDeleteModule}
        title={t('modules.confirmDelete.title', { name: resolveModuleName(mod, t) })}
        description={t('modules.confirmDelete.description')}
        confirmLabel={t('common.delete')}
        variant="danger"
        onConfirm={handleConfirmDeleteModule}
        onCancel={() => setConfirmDeleteModule(false)}
        theme={theme}
      />
    </div>
  );
}

// =============================================
// RECURRING SETTINGS
// =============================================
function RecurringSettings({ recurringTasks, setRecurringTasks, theme, dayNames }) {
  const { t } = useTranslation();
  const showUndoToast = useUndoToast();
  const [newRecurringText, setNewRecurringText] = useState('');
  const [newRecurringDays, setNewRecurringDays] = useState([]);
  const [newRecurringTime, setNewRecurringTime] = useState('');
  const [newRecurringDuration, setNewRecurringDuration] = useState(undefined);
  const [newRecurringWindow, setNewRecurringWindow] = useState('');
  const [newRecurringAutoPlan, setNewRecurringAutoPlan] = useState(false);
  const [newRecurringDeepWork, setNewRecurringDeepWork] = useState(false);
  const [editingRecurringId, setEditingRecurringId] = useState(null);
  const [recurringDraft, setRecurringDraft] = useState('');
  // Zelfde Escape/blur-guard als TaskListPanel (V04): Escape verwijdert de
  // input terwijl hij focus heeft, en de daaropvolgende blur zou zonder deze
  // vlag alsnog opslaan (de Escape-dan-blur-race). `editSessionRef` volgt
  // welke template-id nog actief bewerkt wordt buiten React-state om.
  const justCancelledRef = useRef(false);
  const editSessionRef = useRef(null);

  const toggleDay = (day) => {
    setNewRecurringDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const addRecurring = () => {
    if (newRecurringText.trim() && newRecurringDays.length > 0) {
      setRecurringTasks(prev => [...prev, {
        id: Date.now(),
        text: newRecurringText.trim(),
        days: newRecurringDays,
        ...(newRecurringTime ? { time: newRecurringTime } : {}),
        ...(newRecurringDuration ? { duration: newRecurringDuration } : {}),
        ...(newRecurringWindow ? { window: newRecurringWindow } : {}),
        ...(newRecurringAutoPlan ? { autoPlan: true } : {}),
        ...(newRecurringDeepWork ? { deepWork: true } : {}),
      }]);
      setNewRecurringText('');
      setNewRecurringDays([]);
      setNewRecurringTime('');
      setNewRecurringDuration(undefined);
      setNewRecurringWindow('');
      setNewRecurringAutoPlan(false);
      setNewRecurringDeepWork(false);
    }
  };

  const removeRecurring = (id) => {
    const snapshot = recurringTasks.find(rt => rt.id === id);
    setRecurringTasks(prev => prev.filter(t => t.id !== id));
    if (!snapshot) return;
    showUndoToast(t('toast.recurringDeleted'), () => setRecurringTasks(prev => prev.some(x => x.id === snapshot.id) ? prev : [...prev, snapshot]));
  };

  const setRecurringText = (id, text) => {
    if (!text.trim()) return;
    setRecurringTasks(prev => prev.map(rt => rt.id === id ? { ...rt, text: text.trim() } : rt));
  };

  const toggleRecurringDay = (id, day) => {
    setRecurringTasks(prev => prev.map(rt => {
      if (rt.id !== id) return rt;
      const has = rt.days.includes(day);
      if (has && rt.days.length <= 1) return rt;
      const days = has ? rt.days.filter(d => d !== day) : [...rt.days, day];
      return { ...rt, days };
    }));
  };

  const startEditRecurring = (rt) => {
    justCancelledRef.current = false;
    editSessionRef.current = rt.id;
    setEditingRecurringId(rt.id);
    setRecurringDraft(rt.text);
  };
  const commitEditRecurring = (id) => {
    if (justCancelledRef.current) {
      justCancelledRef.current = false;
      return;
    }
    if (editSessionRef.current !== id) return;
    editSessionRef.current = null;
    setRecurringText(id, recurringDraft);
    setEditingRecurringId(null);
  };
  const cancelEditRecurring = () => {
    justCancelledRef.current = true;
    editSessionRef.current = null;
    setEditingRecurringId(null);
    setRecurringDraft('');
  };

  const setRecurringTime = (id, time) => {
    setRecurringTasks(prev => prev.map(rt => rt.id === id ? { ...rt, time: time || undefined } : rt));
  };

  const setRecurringDuration = (id, duration) => {
    setRecurringTasks(prev => prev.map(rt => rt.id === id ? { ...rt, duration: duration || undefined } : rt));
  };

  const setRecurringWindow = (id, windowValue) => {
    setRecurringTasks(prev => prev.map(rt => rt.id === id ? { ...rt, window: windowValue || undefined } : rt));
  };

  const setRecurringAutoPlan = (id, autoPlan) => {
    setRecurringTasks(prev => prev.map(rt => rt.id === id ? { ...rt, autoPlan: autoPlan || undefined } : rt));
  };

  const setRecurringDeepWork = (id, deepWork) => {
    setRecurringTasks(prev => prev.map(rt => rt.id === id ? { ...rt, deepWork: deepWork || undefined } : rt));
  };

  return (
    <div className="space-y-6">
      <div>
        <h4 className={`font-semibold ${theme.textSecondary} mb-3 text-sm`}>{t('settings.recurringWeekly')}</h4>
        <div className="space-y-2 mb-4">
          {recurringTasks.length === 0 ? (
            <p className={`text-sm ${theme.textMuted} text-center py-2`}>{t('settings.recurringEmpty')}</p>
          ) : (
            recurringTasks.map(rt => (
              <div key={rt.id} className={`flex items-center gap-2 flex-wrap p-2 ${theme.cardSecondary} rounded-lg`}>
                <Repeat className={`w-4 h-4 ${theme.textMuted}`} />
                <div className="flex-1 min-w-[8rem]">
                  {editingRecurringId === rt.id ? (
                    <input
                      type="text"
                      autoFocus
                      value={recurringDraft}
                      onChange={(e) => setRecurringDraft(e.target.value)}
                      onBlur={() => commitEditRecurring(rt.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEditRecurring(rt.id);
                        if (e.key === 'Escape') cancelEditRecurring();
                      }}
                      className={`w-full px-2 py-1 text-sm ${theme.input} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300`}
                    />
                  ) : (
                    <div
                      onClick={() => startEditRecurring(rt)}
                      className={`text-sm cursor-text ${theme.textSecondary}`}
                    >
                      {rt.text}
                    </div>
                  )}
                  <div className="flex gap-1 mt-1">
                    {dayNames.map((day, i) => (
                      <button
                        key={i}
                        onClick={() => toggleRecurringDay(rt.id, i)}
                        className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition ${
                          rt.days.includes(i) ? 'bg-blue-500 text-white' : `${theme.cardSecondary} ${theme.textMuted}`
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>
                <TimeInput value={rt.time} onChange={(v) => setRecurringTime(rt.id, v)} theme={theme} className="w-24" />
                <DurationInput value={rt.duration} onChange={(v) => setRecurringDuration(rt.id, v)} theme={theme} className="w-16" />
                <DagdeelSelect value={rt.window} onChange={(v) => setRecurringWindow(rt.id, v)} theme={theme} />
                <label className={`flex items-center gap-1 text-[11px] ${theme.textMuted}`}>
                  <input
                    type="checkbox"
                    checked={!!rt.autoPlan}
                    onChange={(e) => setRecurringAutoPlan(rt.id, e.target.checked)}
                    className="w-3.5 h-3.5"
                  />
                  {t('planner.autoPlan.short')}
                </label>
                <label className={`flex items-center gap-1 text-[11px] ${theme.textMuted}`}>
                  <input
                    type="checkbox"
                    checked={!!rt.deepWork}
                    onChange={(e) => setRecurringDeepWork(rt.id, e.target.checked)}
                    className="w-3.5 h-3.5"
                  />
                  {t('planner.deepWork.short')}
                </label>
                <button onClick={() => removeRecurring(rt.id)} className="text-slate-400 hover:text-red-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="space-y-2">
          <div className="flex gap-2 flex-wrap">
            <input
              type="text"
              value={newRecurringText}
              onChange={(e) => setNewRecurringText(e.target.value)}
              placeholder={t('settings.recurringExamplePlaceholder')}
              className={`flex-1 min-w-[8rem] px-3 py-2 ${theme.input} rounded-lg text-sm`}
            />
            <TimeInput value={newRecurringTime} onChange={setNewRecurringTime} theme={theme} />
            <DurationInput value={newRecurringDuration} onChange={setNewRecurringDuration} theme={theme} className="w-20" />
            <DagdeelSelect value={newRecurringWindow} onChange={setNewRecurringWindow} theme={theme} />
          </div>
          <label className={`flex items-center gap-1.5 text-xs ${theme.textMuted}`}>
            <input
              type="checkbox"
              checked={newRecurringAutoPlan}
              onChange={(e) => setNewRecurringAutoPlan(e.target.checked)}
              className="w-3.5 h-3.5"
            />
            {t('planner.autoPlan.label')}
          </label>
          <label className={`flex items-center gap-1.5 text-xs ${theme.textMuted}`}>
            <input
              type="checkbox"
              checked={newRecurringDeepWork}
              onChange={(e) => setNewRecurringDeepWork(e.target.checked)}
              className="w-3.5 h-3.5"
            />
            {t('planner.deepWork.label')}
          </label>
          <div className="flex gap-1">
            {dayNames.map((day, i) => (
              <button
                key={i}
                onClick={() => toggleDay(i)}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition ${
                  newRecurringDays.includes(i) ? 'bg-blue-500 text-white' : `${theme.cardSecondary} ${theme.textMuted}`
                }`}
              >
                {day}
              </button>
            ))}
          </div>
          <button
            onClick={addRecurring}
            disabled={!newRecurringText.trim() || newRecurringDays.length === 0}
            className="w-full py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-300 text-white rounded-lg text-sm font-medium transition"
          >
            {t('tasks.add')}
          </button>
        </div>
      </div>
    </div>
  );
}