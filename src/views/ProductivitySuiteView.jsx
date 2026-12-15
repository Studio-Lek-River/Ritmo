import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CalendarRange, Loader2, RotateCcw, WandSparkles } from 'lucide-react';
import { useTranslation, resolveModuleName } from '../i18n/useTranslation';
import { useToast } from '../hooks/useToast';
import WeekView from './WeekView';
import KanbanView from './KanbanView';
import FeedView from './FeedView';
import TaskListPanel from '../components/TaskListPanel';
import TaskPoolPanel from '../components/TaskPoolPanel';
import SourcesPanel from '../components/SourcesPanel';
import { CONNECTIONS_ENABLED } from '../sync/connections';
import TrelloBoardPicker from '../components/TrelloBoardPicker';
import GithubRepoPicker from '../components/GithubRepoPicker';
import PlanPreferencesPanel from '../components/PlanPreferencesPanel';
import ConfirmDialog from '../components/ConfirmDialog';
import { buildDayTimeline } from '../utils/dayTimeline';
import { isVirtualTaskKey } from '../utils/itemKeys';
import { shortWeekdayLabelsMondayFirst, formatClockTime } from '../utils/dates';

// Bestemming -> label-key voor de weekbevestiging (S12a, deel B): hergebruikt
// de bestaande instellingen-labels (SettingsModal in App.jsx) in plaats van
// een tweede vertaling van dezelfde twee namen.
const DESTINATION_LABEL_KEYS = {
  ritmo: 'settings.calendarWriteRitmo',
  primary: 'settings.calendarWritePrimary',
};

const TABS = ['dag', 'feed', 'kanban', 'voorkeuren'];

// Werkruimte voor de Planner: kop + Dag/Feed/Kanban/Voorkeuren-toggle. Dag
// rendert het weekrooster (WeekView, met zijn eigen interne Dag/Week-toggle)
// met de takenpool van de geselecteerde dag ernaast; Feed (S10) rendert
// FeedView over de volle breedte, zoals Voorkeuren dat al deed — geen
// linkerpaneel nodig, de feed is zelf al gegroepeerd; Kanban rendert het
// ongewijzigde statusbord met de gedeelde takenlijst. Lokale useState zodat de
// tabkeuze en de geselecteerde dag lichte, niet-persistente UI-voorkeuren
// blijven (principe 2: geen gedrag opgelegd).
export default function ProductivitySuiteView({
  modules,
  customTasks,
  weekDays,
  weekOffset,
  onWeekOffsetChange,
  todayKey,
  initialDateKey,
  agendaByDate,
  includedAgendaIds,
  onToggleAgendaBlock,
  outlookConnected,
  connections,
  sourcePrefs,
  setSourcePrefs,
  priorityPrefs,
  setPriorityPrefs,
  agendaShown,
  agendaLoading,
  agendaError,
  agendaLastSyncedAt,
  onImportOrRefreshAgenda,
  trelloConnected,
  trelloAccounts,
  trelloBoardPrefs,
  onChangeTrelloBoardPrefs,
  trelloCacheBoards,
  trelloCardsLoading,
  trelloCardsError,
  trelloLastSyncedAt,
  onRefreshTrelloCards,
  githubConnected,
  githubRepoPrefs,
  onChangeGithubRepoPrefs,
  githubIssuesLoading,
  githubIssuesError,
  githubLastSyncedAt,
  onRefreshGithubIssues,
  onOpenConnections,
  onAddTask,
  onAddSubgoal,
  onToggleTask,
  onDeleteTask,
  onRestoreTask,
  onSetTaskTime,
  onSetTaskText,
  onSetTaskDuration,
  onSetTaskWindow,
  onSetTaskAutoPlan,
  onSetTaskDeepWork,
  onSetTaskPriority,
  onToggleProjectSubgoal,
  onSetTaskStatus,
  onSetSubgoalStatus,
  onDeleteSubgoal,
  onRestoreSubgoal,
  onRenameSubgoal,
  onToggleTaskInDay,
  onToggleModuleItemInDay,
  onToggleModuleBlockInDay,
  onMoveItem,
  onSetItemDuration,
  onResetItem,
  onHideItem,
  onUnhideItem,
  pendingPlan,
  onShareDay,
  planUndoDateKey,
  onUndoPlan,
  calendarWriteDestinations,
  calendarWriteLog,
  onWriteDayToCalendar,
  onWriteWeekToCalendar,
  onGetWeekWriteSummary,
  onAcceptPendingItem,
  onDiscardPendingItem,
  onAcceptAllPending,
  onDiscardAllPending,
  onMovePendingItem,
  planPrefs,
  setPlanPrefs,
  theme,
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [tab, setTab] = useState('dag');
  // S12a (deel A): een terugkeer van "Opnieuw koppelen" (App.jsx's
  // `initialDateKey`, via de returnTo-state) seedt de selectie meteen op de
  // dag waarvoor werd weggeschreven — de vangrail hieronder blijft gewoon
  // van toepassing zodra die dag buiten de getoonde week valt.
  const [selectedDateKey, setSelectedDateKey] = useState(initialDateKey || todayKey);

  // App.jsx zelf zit niet onder ToastProvider (zie App.jsx), dus een mislukte
  // Outlook-fetch wordt hier gemeld zodra `agendaError` verandert — één toast
  // per nieuwe fout, geen stil console.warn-slikken (AC6). De melding is
  // provider-agnostisch (`planner.sources.fetchFailed`, S08): Trello's eigen
  // fetch-fout hieronder hergebruikt dezelfde key.
  useEffect(() => {
    if (agendaError) {
      showToast({ message: t('planner.sources.fetchFailed', { provider: t('connections.providers.outlook') }) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agendaError]);

  // Zelfde patroon voor een mislukte Trello-kaartenfetch (S08, AC14): de
  // bestaande borden blijven staan (useTrelloCards veegt de state nooit leeg
  // bij een fout), alleen deze toast meldt het.
  useEffect(() => {
    if (trelloCardsError) {
      showToast({ message: t('planner.sources.fetchFailed', { provider: t('connections.providers.trello') }) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trelloCardsError]);

  // Zelfde patroon voor een mislukte GitHub-issuesfetch (S09, AC10): de
  // bestaande repo's blijven staan (useGithubIssues veegt de state nooit leeg
  // bij een fout), alleen deze toast meldt het.
  useEffect(() => {
    if (githubIssuesError) {
      showToast({ message: t('planner.sources.fetchFailed', { provider: t('connections.providers.github') }) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [githubIssuesError]);

  // De selectie volgt de getoonde week: bij het bladeren valt de oude keuze
  // buiten `weekDays`. Vandaag als die in de week zit, anders de maandag van die
  // week — zonder dit bleef `selectedDateKey` op een dag uit een andere week
  // staan en week de selectie af van wat het rooster oplichtte.
  useEffect(() => {
    const days = weekDays || [];
    if (days.length === 0) return;
    if (days.some(d => d.dateKey === selectedDateKey)) return;
    setSelectedDateKey(days.some(d => d.dateKey === todayKey) ? todayKey : days[0].dateKey);
  }, [weekDays, selectedDateKey, todayKey]);

  const tasksColor = modules.find(m => m.enabled && m.type === 'tasks')?.color;

  // `modules` is hier `allModules` (App.jsx, S08/S09): bevat ook de afgeleide
  // Trello- en GitHub-projecten. Die horen in de takenpool én, sinds ze een
  // eigen dag en tijd kunnen krijgen (sourceItemPrefs.js), in het weekrooster:
  // anders verdwijnt een kaart zodra je hem inplant, want de pool toont alleen
  // items zónder tijd. Alleen een kaart die de gebruiker zelf op een dag heeft
  // gezet komt in het rooster terecht — een vrij blok zonder binding blijft in
  // de pool en zou anders in elke dagkolom staan.
  //
  // Het Kanban-bord houdt ze wél buiten: KANBAN_COLUMNS mapt niet op externe
  // statussen zonder informatieverlies. `localModules` is daarvoor de
  // settings-only deelverzameling (elke module met een `source`-binding eruit,
  // ongeacht provider).
  const localModules = useMemo(() => modules.filter(m => !m.source), [modules]);

  const selectedDay = (weekDays || []).find(d => d.dateKey === selectedDateKey) || weekDays?.[0];

  // "Alles overnemen" schrijft de hele dag in één klik weg en meldt dat met een
  // ongedaan-maken-toast. App.jsx zit zelf niet onder ToastProvider, dus het
  // krijgt showToast van hier — zelfde constructie als onShareDay hieronder.
  // Zo blijft showToast buiten WeekView.
  const acceptAllPendingWithToast = useCallback(() => onAcceptAllPending(showToast), [onAcceptAllPending, showToast]);

  // S11: `onShareDay` is async (een AI-provider kan een netwerkcall zijn) —
  // deze lokale laadstand is puur UI, geen persistente state, en voorkomt
  // dubbele klikken tijdens een lopende call.
  const [isSharingDay, setIsSharingDay] = useState(false);
  const handleClickShareDay = useCallback(async () => {
    setIsSharingDay(true);
    try {
      await onShareDay(selectedDay?.dateKey || todayKey, showToast);
    } finally {
      setIsSharingDay(false);
    }
  }, [onShareDay, selectedDay, todayKey, showToast]);

  // S12: "Zet in agenda" — exact de vorm van handleClickShareDay hierboven
  // (lokale laadstand, geen persistente state, voorkomt dubbele klikken
  // tijdens de lopende call). Alleen zichtbaar als Outlook gekoppeld is én
  // minstens één bestemming aanstaat (`calendarWriteDestinations`, S12
  // AC12/AC18); een dag zonder gekozen bestemming toont dus geen knop.
  const [isWritingDay, setIsWritingDay] = useState(false);
  const handleClickWriteDayToCalendar = useCallback(async () => {
    setIsWritingDay(true);
    try {
      await onWriteDayToCalendar(selectedDay?.dateKey || todayKey, showToast);
    } finally {
      setIsWritingDay(false);
    }
  }, [onWriteDayToCalendar, selectedDay, todayKey, showToast]);

  const canWriteToCalendar = outlookConnected && (calendarWriteDestinations || []).length > 0;

  // S12a (deel B): "Zet hele week in agenda" — dezelfde conditie als de
  // dagknop (`canWriteToCalendar`), maar altijd de zichtbare week, niet de
  // geselecteerde dag. Klikken opent eerst een bevestiging (Ontwerpbeslissing
  // 4: dit maakt dagen zonder planning leeg in Outlook); pas na bevestigen
  // gaat de daadwerkelijke write van start.
  const weekDateKeys = useMemo(() => (weekDays || []).map((d) => d.dateKey), [weekDays]);
  const [weekConfirm, setWeekConfirm] = useState(null); // { dateKeys, dayCount, blockCount } | null
  const [isWritingWeek, setIsWritingWeek] = useState(false);
  const [weekWriteProgress, setWeekWriteProgress] = useState(null); // { index, total } | null

  const handleClickWriteWeekToCalendar = useCallback(() => {
    const summary = onGetWeekWriteSummary(weekDateKeys);
    setWeekConfirm({ dateKeys: weekDateKeys, ...summary });
  }, [onGetWeekWriteSummary, weekDateKeys]);

  const handleConfirmWriteWeek = useCallback(async () => {
    const dateKeys = weekConfirm?.dateKeys || [];
    setWeekConfirm(null);
    setIsWritingWeek(true);
    setWeekWriteProgress({ index: 0, total: dateKeys.length });
    try {
      await onWriteWeekToCalendar(dateKeys, showToast, (index, total) => setWeekWriteProgress({ index, total }));
    } finally {
      setIsWritingWeek(false);
      setWeekWriteProgress(null);
    }
  }, [weekConfirm, onWriteWeekToCalendar, showToast]);

  const weekConfirmDestinations = useMemo(
    () => (calendarWriteDestinations || []).map((d) => t(DESTINATION_LABEL_KEYS[d] || d)).join(', '),
    [calendarWriteDestinations, t],
  );
  const calendarLastWrittenAt = calendarWriteLog?.[selectedDay?.dateKey || todayKey] || null;
  const calendarLastWrittenTime = calendarLastWrittenAt ? formatClockTime(calendarLastWrittenAt) : null;

  // De knop rendert alleen als er echt iets terug te draaien is, dus deze
  // bevestiging liegt nooit.
  const handleUndoPlan = useCallback(() => {
    onUndoPlan();
    showToast({ message: t('planner.toast.planUndone') });
  }, [onUndoPlan, showToast, t]);

  const shortLabels = useMemo(() => shortWeekdayLabelsMondayFirst(), []);
  const dayOptions = useMemo(() => (weekDays || []).map((d, idx) => ({
    dateKey: d.dateKey,
    label: `${shortLabels[idx]} ${d.date.getDate()}`,
  })), [weekDays, shortLabels]);

  const poolItems = useMemo(() => {
    if (!selectedDay) return [];
    const items = buildDayTimeline({
      modules,
      customTasks: selectedDay.customTasks,
      moduleData: selectedDay.moduleData,
      resolveName: mod => resolveModuleName(mod, t),
      referenceDate: selectedDay.date,
      handlers: {
        onToggleTask: (id) => onToggleTaskInDay(selectedDay.dateKey, id),
        onToggleProjectSubgoal,
        onToggleModuleItem: (moduleId, itemId) => onToggleModuleItemInDay(selectedDay.dateKey, moduleId, itemId),
        onToggleModuleBlock: (moduleId) => onToggleModuleBlockInDay(selectedDay.dateKey, moduleId),
      },
    });
    return items
      .filter(item => !item.time)
      .map(item => (isVirtualTaskKey(item.key) ? { ...item, toggle: undefined } : item));
  }, [selectedDay, modules, onToggleTaskInDay, onToggleProjectSubgoal, onToggleModuleItemInDay, onToggleModuleBlockInDay, t]);

  // Generieke provider -> actie-map voor SourcesPanel (S07d, uitgebreid in
  // S08/S09): alleen een provider met een echte actie krijgt een entry, dus
  // een provider zonder koppeling blijft ongemoeid zonder hardcoded
  // providerlijst hier. `onRefresh` hergebruikt dezelfde handler als de oude
  // knoppenbalk (import de eerste keer, daarna vernieuwen). Trello en GitHub
  // hebben geen aparte "importeren"-stap (het aanvinken van een bord/repo in
  // `panel` IS de opt-in), dus `shown` is simpelweg "is er al iets
  // aangevinkt".
  const trelloBoardsIncluded = Object.values(trelloBoardPrefs?.boards || {}).some(b => b?.include);
  const githubReposIncluded = Object.values(githubRepoPrefs?.repos || {}).some(r => r?.include);
  const sourceActions = useMemo(() => ({
    ...(outlookConnected ? {
      outlook: {
        onRefresh: onImportOrRefreshAgenda,
        loading: agendaLoading,
        shown: agendaShown,
        lastSyncedAt: agendaLastSyncedAt,
      },
    } : {}),
    ...(trelloConnected ? {
      trello: {
        onRefresh: onRefreshTrelloCards,
        loading: trelloCardsLoading,
        shown: trelloBoardsIncluded,
        lastSyncedAt: trelloLastSyncedAt,
        panel: (
          <TrelloBoardPicker
            accounts={trelloAccounts}
            boardPrefs={trelloBoardPrefs}
            onChangeBoardPrefs={onChangeTrelloBoardPrefs}
            cacheBoards={trelloCacheBoards}
            theme={theme}
          />
        ),
      },
    } : {}),
    ...(githubConnected ? {
      github: {
        onRefresh: onRefreshGithubIssues,
        loading: githubIssuesLoading,
        shown: githubReposIncluded,
        lastSyncedAt: githubLastSyncedAt,
        panel: (
          <GithubRepoPicker
            repoPrefs={githubRepoPrefs}
            onChangeRepoPrefs={onChangeGithubRepoPrefs}
            theme={theme}
          />
        ),
      },
    } : {}),
  }), [
    outlookConnected, onImportOrRefreshAgenda, agendaLoading, agendaShown, agendaLastSyncedAt,
    trelloConnected, trelloAccounts, onRefreshTrelloCards, trelloCardsLoading, trelloBoardsIncluded, trelloLastSyncedAt,
    trelloBoardPrefs, onChangeTrelloBoardPrefs, trelloCacheBoards, theme,
    githubConnected, onRefreshGithubIssues, githubIssuesLoading, githubReposIncluded, githubLastSyncedAt,
    githubRepoPrefs, onChangeGithubRepoPrefs,
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className={`text-2xl font-bold ${theme.text}`}>{t('productivity.title')}</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleClickShareDay}
            disabled={isSharingDay}
            aria-busy={isSharingDay}
            className={`flex items-center gap-1.5 px-3 py-2 ${theme.radiusControl} text-sm font-medium transition ${theme.accentBg} shadow ${isSharingDay ? 'opacity-70 cursor-wait' : ''}`}
          >
            {isSharingDay ? <Loader2 className="w-4 h-4 animate-spin" /> : <WandSparkles className="w-4 h-4" />}
            {t(isSharingDay ? 'planner.actions.sharingDay' : 'planner.actions.shareDay')}
          </button>
          {/* Alleen zichtbaar zolang de laatste indeling van de getoonde dag
              is: bij het bladeren naar een andere dag verdwijnt hij en bij
              terugkeer staat hij er weer. Secundair gestyled — indelen blijft
              de primaire actie. */}
          {planUndoDateKey === (selectedDay?.dateKey || todayKey) && (
            <button
              type="button"
              onClick={handleUndoPlan}
              className={`flex items-center gap-1.5 px-3 py-2 ${theme.radiusControl} text-sm font-medium transition ${theme.cardSecondary} ${theme.textSecondary} ${theme.hover}`}
            >
              <RotateCcw className="w-4 h-4" />
              {t('planner.actions.undoPlan')}
            </button>
          )}
          {/* S12: alleen zichtbaar als Outlook gekoppeld is én minstens één
              bestemming aanstaat (settings.calendarWrite*) — nooit ongevraagd
              zichtbaar of actief (AC12/AC18). */}
          {canWriteToCalendar && (
            <button
              type="button"
              onClick={handleClickWriteDayToCalendar}
              disabled={isWritingDay}
              aria-busy={isWritingDay}
              className={`flex items-center gap-1.5 px-3 py-2 ${theme.radiusControl} text-sm font-medium transition ${theme.cardSecondary} ${theme.textSecondary} ${theme.hover} disabled:opacity-70 disabled:cursor-wait`}
            >
              {isWritingDay ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarCheck className="w-4 h-4" />}
              {t(isWritingDay ? 'planner.actions.writingToCalendar' : 'planner.actions.writeToCalendar')}
            </button>
          )}
          {/* S12a (deel B): compacte icoon-knop naast "Zet in agenda" — de
              week heeft al vier tabs plus de dagknop, dus bewust geen vierde
              volle knop. Zelfde conditie als de dagknop; opent altijd eerst
              een bevestiging (Ontwerpbeslissing 4, AC8). */}
          {canWriteToCalendar && (
            <button
              type="button"
              onClick={handleClickWriteWeekToCalendar}
              disabled={isWritingWeek}
              aria-busy={isWritingWeek}
              aria-label={t('planner.actions.writeWeekToCalendar')}
              title={t('planner.actions.writeWeekToCalendar')}
              className={`flex items-center gap-1.5 px-3 py-2 ${theme.radiusControl} text-sm font-medium transition ${theme.cardSecondary} ${theme.textSecondary} ${theme.hover} disabled:opacity-70 disabled:cursor-wait`}
            >
              {isWritingWeek ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarRange className="w-4 h-4" />}
              {isWritingWeek && weekWriteProgress && (
                <span>
                  {t('planner.actions.writingWeekToCalendar', {
                    current: weekWriteProgress.index + 1,
                    total: weekWriteProgress.total,
                  })}
                </span>
              )}
            </button>
          )}
          <div className={`flex gap-1 p-1 ${theme.cardSecondary} ${theme.radiusControl}`}>
            {TABS.map(id => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-pressed={tab === id}
                className={`px-4 py-2 ${theme.radiusControl} text-sm font-medium transition ${
                  tab === id ? `${theme.accentBg} shadow` : `${theme.textMuted} ${theme.hover}`
                }`}
              >
                {t(`productivity.${id}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* S12: alleen zichtbaar samen met de knop erboven, dus nooit een
          "bijgewerkt om"-regel voor een agenda die niemand kan schrijven. */}
      {canWriteToCalendar && (
        <p className={`text-xs ${theme.textMuted} -mt-3`}>
          {calendarLastWrittenTime
            ? t('planner.calendar.lastWritten', { time: calendarLastWrittenTime })
            : t('planner.calendar.neverWritten')}
        </p>
      )}

      {tab === 'voorkeuren' ? (
        <PlanPreferencesPanel
          planPrefs={planPrefs}
          setPlanPrefs={setPlanPrefs}
          priorityPrefs={priorityPrefs}
          setPriorityPrefs={setPriorityPrefs}
          theme={theme}
        />
      ) : tab === 'feed' ? (
        <FeedView
          modules={modules}
          customTasks={customTasks}
          sourcePrefs={sourcePrefs}
          theme={theme}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(320px,28%)_minmax(0,1fr)] items-start">
          {tab === 'dag' ? (
            <div className="space-y-4">
              {/* Toevoegen kan op elke dag van de getoonde week, niet alleen
                  vandaag: `addCustomTask` schrijft de meegegeven dag via
                  writeTasksForDay rechtstreeks naar het dagrecord. Zonder die
                  dag mee te geven zou een taak stilletjes op vandaag landen. */}
              <TaskPoolPanel
                items={poolItems}
                dayOptions={dayOptions}
                selectedDateKey={selectedDay?.dateKey || todayKey}
                canAddTask
                onAddTask={(text) => onAddTask(text, undefined, {}, selectedDay?.dateKey || todayKey)}
                onMoveItem={onMoveItem}
                onSetItemDuration={onSetItemDuration}
                onResetItem={onResetItem}
                onHideItem={onHideItem}
                onUnhideItem={onUnhideItem}
                priorityPrefs={priorityPrefs}
                theme={theme}
              />
              {CONNECTIONS_ENABLED && (
                <SourcesPanel
                  connections={connections}
                  sourcePrefs={sourcePrefs}
                  setSourcePrefs={setSourcePrefs}
                  sourceActions={sourceActions}
                  onOpenConnections={onOpenConnections}
                  theme={theme}
                />
              )}
            </div>
          ) : (
            <TaskListPanel
              tasks={customTasks}
              color={tasksColor}
              onAddTask={onAddTask}
              onToggleTask={onToggleTask}
              onDeleteTask={onDeleteTask}
              onRestoreTask={onRestoreTask}
              onSetTaskTime={onSetTaskTime}
              onSetTaskText={onSetTaskText}
              onSetTaskDuration={onSetTaskDuration}
              onSetTaskWindow={onSetTaskWindow}
              onSetTaskAutoPlan={onSetTaskAutoPlan}
              onSetTaskDeepWork={onSetTaskDeepWork}
              onSetTaskPriority={onSetTaskPriority}
              theme={theme}
            />
          )}

          {tab === 'dag' ? (
            <WeekView
              weekDays={weekDays || []}
              weekOffset={weekOffset}
              onWeekOffsetChange={onWeekOffsetChange}
              modules={modules}
              agendaByDate={agendaByDate}
              includedAgendaIds={includedAgendaIds}
              onToggleAgendaBlock={onToggleAgendaBlock}
              sourcePrefs={sourcePrefs}
              selectedDateKey={selectedDay?.dateKey || todayKey}
              onSelectDate={setSelectedDateKey}
              onToggleTask={onToggleTaskInDay}
              onToggleProjectSubgoal={onToggleProjectSubgoal}
              onToggleModuleItem={onToggleModuleItemInDay}
              onToggleModuleBlock={onToggleModuleBlockInDay}
              onMoveItem={onMoveItem}
              pendingPlan={pendingPlan}
              onAcceptPendingItem={onAcceptPendingItem}
              onDiscardPendingItem={onDiscardPendingItem}
              onAcceptAllPending={acceptAllPendingWithToast}
              onDiscardAllPending={onDiscardAllPending}
              onMovePendingItem={onMovePendingItem}
              theme={theme}
            />
          ) : (
            <KanbanView
              modules={localModules}
              customTasks={customTasks}
              onAddTask={onAddTask}
              onAddSubgoal={onAddSubgoal}
              onSetTaskStatus={onSetTaskStatus}
              onSetSubgoalStatus={onSetSubgoalStatus}
              onDeleteTask={onDeleteTask}
              onRestoreTask={onRestoreTask}
              onSetTaskText={onSetTaskText}
              onDeleteSubgoal={onDeleteSubgoal}
              onRestoreSubgoal={onRestoreSubgoal}
              onRenameSubgoal={onRenameSubgoal}
              theme={theme}
            />
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!weekConfirm}
        title={t('planner.calendar.confirmWeek.title')}
        description={weekConfirm ? t('planner.calendar.confirmWeek.description', {
          dayCount: weekConfirm.dayCount,
          blockCount: weekConfirm.blockCount,
          destinations: weekConfirmDestinations,
        }) : ''}
        confirmLabel={t('planner.calendar.confirmWeek.confirm')}
        onConfirm={handleConfirmWriteWeek}
        onCancel={() => setWeekConfirm(null)}
        theme={theme}
      />
    </div>
  );
}
