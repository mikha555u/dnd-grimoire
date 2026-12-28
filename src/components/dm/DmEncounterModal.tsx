import React, { useMemo, useState } from 'react';
import type { CharacterSheet, MonsterTemplate } from '../../types/dnd';
import { ModalDialog } from '../ModalDialog';
import { Icon } from '../Icons';
import { computeEncounterDifficulty, type DmEncounterPreset } from './dmTypes';

interface DmEncounterModalProps {
  open: boolean;
  onClose: () => void;
  encounters: DmEncounterPreset[];
  onSaveEncounters: (next: DmEncounterPreset[]) => void;
  monsters: MonsterTemplate[];
  seatedCharacters: CharacterSheet[];
  onLaunchEncounter: (preset: DmEncounterPreset) => void;
}

export const DmEncounterModal: React.FC<DmEncounterModalProps> = ({
  open,
  onClose,
  encounters,
  onSaveEncounters,
  monsters,
  seatedCharacters,
  onLaunchEncounter
}) => {
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sceneName, setSceneName] = useState('');
  const [draftEntries, setDraftEntries] = useState<{ monsterSlug: string; count: number }[]>([]);
  const [search, setSearch] = useState('');

  const monsterMap = useMemo(() => new Map(monsters.map((m) => [m.slug, m])), [monsters]);
  const partyLevels = useMemo(() => seatedCharacters.map((c) => c.level), [seatedCharacters]);

  const draftXps = useMemo(() => {
    const arr: number[] = [];
    for (const e of draftEntries) {
      const m = monsterMap.get(e.monsterSlug);
      if (!m) continue;
      for (let i = 0; i < e.count; i++) arr.push(m.xp);
    }
    return arr;
  }, [draftEntries, monsterMap]);

  const draftEval = useMemo(() => computeEncounterDifficulty(partyLevels, draftXps), [partyLevels, draftXps]);

  const filteredMonsters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monsters.filter((m) => !q || m.nameRu.toLowerCase().includes(q) || m.typeRu.toLowerCase().includes(q));
  }, [monsters, search]);

  const adjustDraft = (slug: string, delta: number) => {
    setDraftEntries((prev) => {
      const existing = prev.find((e) => e.monsterSlug === slug);
      if (!existing) {
        return delta > 0 ? [...prev, { monsterSlug: slug, count: delta }] : prev;
      }
      const nextCount = existing.count + delta;
      if (nextCount <= 0) return prev.filter((e) => e.monsterSlug !== slug);
      return prev.map((e) => (e.monsterSlug === slug ? { ...e, count: Math.min(12, nextCount) } : e));
    });
  };

  const handleEditScene = (enc: DmEncounterPreset) => {
    setEditingId(enc.id);
    setSceneName(enc.name);
    setDraftEntries(enc.entries.map((e) => ({ ...e })));
    setBuilderOpen(true);
  };

  const handleSaveScene = (launchNow: boolean) => {
    if (draftEntries.length === 0) return;
    const preset: DmEncounterPreset = {
      id: editingId || `enc_${Date.now()}`,
      name: sceneName.trim() || `Сцена #${encounters.length + 1}`,
      entries: draftEntries
    };
    const nextList = editingId
      ? encounters.map((e) => (e.id === editingId ? preset : e))
      : [preset, ...encounters];
    onSaveEncounters(nextList);
    setEditingId(null);
    setSceneName('');
    setDraftEntries([]);
    setBuilderOpen(false);
    if (launchNow) {
      onLaunchEncounter(preset);
      onClose();
    }
  };

  const diffBadgeClass = (diff: string) =>
    diff === 'deadly'
      ? 'bg-[var(--status-danger-soft)] border-[var(--status-danger)] text-[var(--status-danger)]'
      : diff === 'hard'
        ? 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
        : diff === 'medium'
          ? 'bg-[var(--accent-bronze-soft)] border-[var(--accent-bronze)] text-[var(--accent-bronze)]'
          : 'bg-[var(--status-hp-soft)] border-[var(--status-hp)] text-[var(--status-hp)]';

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Сцены боя и калькулятор сложности 5e"
      subtitle={`Расчёт под текущий стол: ${seatedCharacters.length || 4} героев (${partyLevels.length > 0 ? `ур. ${partyLevels.join(', ')}` : 'демо ур. 1'})`}
    >
      <div className="space-y-5 text-xs">
        {/* Saved Scenes */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Подготовленные сцены ({encounters.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                if (builderOpen) {
                  setBuilderOpen(false);
                  setEditingId(null);
                } else {
                  setEditingId(null);
                  setSceneName('');
                  setDraftEntries([]);
                  setBuilderOpen(true);
                }
              }}
              className={`btn-chamfer btn-chamfer-sm text-xs ${builderOpen ? '' : 'btn-chamfer-primary'}`}
            >
              <Icon name={builderOpen ? 'close' : 'plus'} className="w-3.5 h-3.5" />
              {builderOpen ? 'Свернуть конструктор' : 'Подготовить сцену'}
            </button>
          </div>
          {encounters.length === 0 ? (
            <p className="text-[var(--fg-muted)]">Пока нет сохранённых сцен — нажми «Подготовить сцену», чтобы собрать бой заранее.</p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] max-h-60 overflow-y-auto">
              {encounters.map((enc) => {
                const xps: number[] = [];
                const summaryParts: string[] = [];
                for (const item of enc.entries) {
                  const m = monsterMap.get(item.monsterSlug);
                  if (!m) continue;
                  summaryParts.push(`${m.nameRu} ×${item.count}`);
                  for (let i = 0; i < item.count; i++) xps.push(m.xp);
                }
                const ev = computeEncounterDifficulty(partyLevels, xps);
                return (
                  <div key={enc.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-bold text-[var(--fg-primary)]">{enc.name}</span>
                        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${diffBadgeClass(ev.difficulty)}`}>
                          {ev.labelRu} · {ev.rawXp} XP
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--fg-muted)] truncate mt-0.5">
                        {summaryParts.join(', ')}
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditScene(enc)}
                        title="Редактировать состав сцены"
                        className="px-2 py-1 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--fg-secondary)] cursor-pointer"
                      >
                        Изм.
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onLaunchEncounter(enc);
                          onClose();
                        }}
                        className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-[11px]"
                      >
                        В бой →
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveEncounters(encounters.filter((x) => x.id !== enc.id))}
                        aria-label={`Удалить сцену ${enc.name}`}
                        className="p-1 text-[var(--fg-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <Icon name="trash" className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* New Scene Builder (Collapsed by default so Scenes modal stays super clean!) */}
        {builderOpen && (
        <div className="pt-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              {editingId ? 'Редактировать сцену' : 'Собрать заготовку сцены'}
            </h3>
            {draftEntries.length > 0 && (
              <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold tabular ${diffBadgeClass(draftEval.difficulty)}`}>
                {draftEval.labelRu} · {draftEval.rawXp} XP (скорр. {draftEval.adjustedXp}, ×{draftEval.multiplier})
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={sceneName}
              onChange={(e) => setSceneName(e.target.value)}
              placeholder="Название сцены (напр. Логово дракона)"
              className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--fg-primary)]"
            />
            <div className="relative flex-1 min-w-[160px]">
              <Icon name="search" className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск монстра..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
              />
            </div>
          </div>

          {/* Selected Draft Monsters Pills */}
          {draftEntries.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {draftEntries.map((item) => {
                const m = monsterMap.get(item.monsterSlug);
                if (!m) return null;
                return (
                  <div
                    key={item.monsterSlug}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs font-semibold tabular"
                  >
                    <span>{m.nameRu}</span>
                    <button
                      type="button"
                      onClick={() => adjustDraft(item.monsterSlug, -1)}
                      className="px-1 text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                    >
                      −
                    </button>
                    <span className="font-extrabold text-[var(--accent-bronze)]">{item.count}</span>
                    <button
                      type="button"
                      onClick={() => adjustDraft(item.monsterSlug, 1)}
                      className="px-1 text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Monster Picker List */}
          <div className="max-h-44 overflow-y-auto divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] pr-0.5">
            {filteredMonsters.map((m) => (
              <div key={m.slug} className="py-1.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-semibold text-[var(--fg-primary)]">{m.nameRu}</span>
                  <span className="ml-2 text-[11px] text-[var(--fg-muted)] tabular">
                    ПО {m.cr} · {m.xp} XP · КД {m.ac} · ХП {m.hp}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => adjustDraft(m.slug, 1)}
                  className="btn-chamfer btn-chamfer-sm text-[11px] px-2.5 py-0.5 shrink-0"
                >
                  + Добавить
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--fg-muted)] tabular">
            <span>
              Пороги стола: Лёгк {draftEval.thresholds.easy} · Сред {draftEval.thresholds.medium} · Слож {draftEval.thresholds.hard} · Смерт {draftEval.thresholds.deadly} XP
            </span>
            <div className="inline-flex gap-2">
              <button
                type="button"
                disabled={draftEntries.length === 0}
                onClick={() => handleSaveScene(true)}
                className="btn-chamfer btn-chamfer-sm text-xs"
              >
                И сразу в бой →
              </button>
              <button
                type="button"
                disabled={draftEntries.length === 0}
                onClick={() => handleSaveScene(false)}
                className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
              >
                {editingId ? 'Сохранить изменения' : 'Сохранить в заготовки'}
              </button>
            </div>
          </div>
        </div>
        )}
      </div>
    </ModalDialog>
  );
};
