import React, { useMemo, useState } from 'react';
import type { CharacterSheet, CompendiumData, DamageTypeId, MonsterTemplate } from '../../types/dnd';
import { DamageTypeIcon, Icon, resolveConditionStyle } from '../Icons';
import {
  abilityMod,
  computeArmorClass,
  computePassiveScore,
  formatSigned
} from '../../engine/rules';
import {
  applyCombatantDamage,
  computeEncounterDifficulty,
  generateRandomNpcName,
  MARKER_COLORS,
  NPC_NAME_STYLES,
  type CombatantEntry,
  type DmCombatState,
  type NpcNameStyle
} from './dmTypes';

interface DmCombatTrackerProps {
  combat: DmCombatState;
  setCombat: React.Dispatch<React.SetStateAction<DmCombatState>>;
  characters: CharacterSheet[];
  compendium: CompendiumData;
  monsters: MonsterTemplate[];
  onInspectMonster: (combatantId: string) => void;
  onNextTurn: () => void;
  onOpenBestiary: () => void;
  onOpenEncounters: () => void;
  onOpenReward: () => void;
  onLog: (actor: string, message: string) => void;
}

export const DmCombatTracker: React.FC<DmCombatTrackerProps> = ({
  combat,
  setCombat,
  characters,
  compendium,
  monsters,
  onInspectMonster,
  onNextTurn,
  onOpenBestiary,
  onOpenEncounters,
  onOpenReward,
  onLog
}) => {
  const [customOpen, setCustomOpen] = useState(false);

  // Custom NPC form state
  const [newName, setNewName] = useState('');
  const [npcStyle, setNpcStyle] = useState<NpcNameStyle>('human');
  const [newCount, setNewCount] = useState<number>(1);
  const [newAc, setNewAc] = useState<string>('13');
  const [newHp, setNewHp] = useState<string>('15');
  const [newInit, setNewInit] = useState<string>('');
  const [newKind, setNewKind] = useState<'enemy' | 'ally'>('enemy');

  const [confirmReset, setConfirmReset] = useState(false);
  const [diffDetailsOpen, setDiffDetailsOpen] = useState(false);
  const [hpInputId, setHpInputId] = useState<string | null>(null);
  const [hpInputVal, setHpInputVal] = useState<string>('');
  const [hpInputType, setHpInputType] = useState<DamageTypeId>('slashing');

  const monsterMap = useMemo(() => new Map(monsters.map((m) => [m.slug, m])), [monsters]);

  const pickNextMarkerColor = (offset: number): string => {
    const existingEnemies = combat.combatants.filter((c) => c.kind !== 'hero').length;
    return MARKER_COLORS[(existingEnemies + offset) % MARKER_COLORS.length].id;
  };

  const sortCombatantList = (list: CombatantEntry[]): CombatantEntry[] =>
    [...list].sort((a, b) => {
      const ai = a.initiative ?? -999;
      const bi = b.initiative ?? -999;
      if (bi !== ai) return bi - ai;
      const aHero = a.heroId ? characters.find((c) => c.id === a.heroId) : null;
      const bHero = b.heroId ? characters.find((c) => c.id === b.heroId) : null;
      const aTpl = a.monsterSlug ? monsterMap.get(a.monsterSlug) : null;
      const bTpl = b.monsterSlug ? monsterMap.get(b.monsterSlug) : null;
      const aDex = aHero ? aHero.abilities.dex : aTpl ? aTpl.abilities.dex : 10;
      const bDex = bHero ? bHero.abilities.dex : bTpl ? bTpl.abilities.dex : 10;
      if (bDex !== aDex) return bDex - aDex;
      return a.name.localeCompare(b.name, 'ru');
    });

  const addPartyToCombat = () => {
    const existingHeroIds = new Set(combat.combatants.filter((c) => c.heroId).map((c) => c.heroId));
    const toAdd: CombatantEntry[] = [];
    for (const hero of characters) {
      if (existingHeroIds.has(hero.id)) continue;
      const ac = computeArmorClass(hero, compendium);
      toAdd.push({
        id: `hero_${hero.id}`,
        kind: 'hero',
        heroId: hero.id,
        name: hero.name,
        initiative: null,
        ac: ac.total,
        maxHp: hero.maxHp,
        currentHp: hero.currentHp,
        conditions: [],
        concentrating: Boolean(hero.concentrationSpell),
        note: ''
      });
    }
    if (toAdd.length === 0) return;
    setCombat((prev) => ({
      ...prev,
      combatants: [...prev.combatants, ...toAdd],
      activeId: prev.activeId || toAdd[0].id
    }));
    onLog('Бой', `в трекер инициативы добавлен отряд (${toAdd.length})`);
  };

  const handleAddNpc = (e: React.FormEvent) => {
    e.preventDefault();
    const baseName = newName.trim() || (newKind === 'enemy' ? 'Враг' : 'Союзник');
    const count = Math.max(1, Math.min(8, Number(newCount) || 1));
    const ac = Math.max(1, Math.min(35, Number(newAc) || 12));
    const maxHp = Math.max(1, Math.min(2000, Number(newHp) || 10));
    const initNum = newInit.trim() === '' ? null : Number(newInit);

    const created: CombatantEntry[] = Array.from({ length: count }, (_, idx) => ({
      id: `npc_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      kind: newKind,
      markerColor: pickNextMarkerColor(idx),
      name: count > 1 ? `${baseName} #${idx + 1}` : baseName,
      initiative: initNum !== null && !Number.isNaN(initNum) ? initNum : null,
      ac,
      maxHp,
      currentHp: maxHp,
      conditions: [],
      concentrating: false,
      note: ''
    }));

    setCombat((prev) => {
      const nextList = sortCombatantList([...prev.combatants, ...created]);
      return {
        ...prev,
        combatants: nextList,
        activeId: prev.activeId || nextList[0]?.id || null
      };
    });
    onLog('Бой', `добавлен участник: ${count > 1 ? `${baseName} ×${count}` : baseName} (КД ${ac}, ХП ${maxHp})`);
    setNewName('');
    setNewCount(1);
    setNewInit('');
    setCustomOpen(false);
  };

  const sortCombatants = (preserveActive = false) => {
    setCombat((prev) => {
      const sorted = sortCombatantList(prev.combatants);
      return {
        ...prev,
        combatants: sorted,
        activeId: preserveActive && prev.activeId ? prev.activeId : sorted[0]?.id || null
      };
    });
  };

  const updateCombatant = (id: string, patch: Partial<CombatantEntry>) => {
    setCombat((prev) => ({
      ...prev,
      combatants: prev.combatants.map((c) => (c.id === id ? { ...c, ...patch } : c))
    }));
  };

  const cycleMarkerColor = (entry: CombatantEntry) => {
    const idx = MARKER_COLORS.findIndex((m) => m.id === entry.markerColor);
    const next = MARKER_COLORS[(idx + 1) % MARKER_COLORS.length];
    updateCombatant(entry.id, { markerColor: next.id });
  };

  const cycleConditionTimer = (entry: CombatantEntry, slug: string) => {
    const steps: (number | undefined)[] = [undefined, 1, 2, 3, 5, 10];
    const cur = entry.conditionTimers?.[slug];
    const idx = steps.indexOf(cur);
    const nextVal = steps[(idx + 1) % steps.length];
    const nextTimers = { ...(entry.conditionTimers || {}) };
    if (nextVal === undefined) {
      delete nextTimers[slug];
    } else {
      nextTimers[slug] = nextVal;
    }
    updateCombatant(entry.id, { conditionTimers: nextTimers });
  };

  const removeCombatant = (id: string) => {
    setCombat((prev) => {
      const next = prev.combatants.filter((c) => c.id !== id);
      return {
        ...prev,
        combatants: next,
        activeId: prev.activeId === id ? next[0]?.id || null : prev.activeId
      };
    });
  };

  const resetCombat = () => {
    setCombat({ round: 1, activeId: null, combatants: [] });
    setConfirmReset(false);
    onLog('Бой', 'трекер инициативы очищен');
  };

  const applyTypedNpcHp = (
    entry: CombatantEntry,
    amount: number,
    mode: 'damage' | 'heal',
    dmgType: DamageTypeId = 'bludgeoning'
  ) => {
    const res = applyCombatantDamage(entry, amount, mode, dmgType);
    updateCombatant(entry.id, res.nextEntry);
    const dtName = compendium.damageTypes.find((d) => d.id === dmgType)?.nameRu.toLowerCase() || '';
    if (mode === 'damage') {
      onLog(
        entry.name,
        `получает ${res.effectiveAmount} урона${dtName ? ` (${dtName})` : ''}${res.modifierLabel ? ` [${res.modifierLabel}]` : ''} → ХП ${res.nextEntry.currentHp}/${res.nextEntry.maxHp}`
      );
    } else {
      onLog(entry.name, `восстанавливает ${res.effectiveAmount} ХП → ${res.nextEntry.currentHp}/${res.nextEntry.maxHp}`);
    }
  };

  const heroIdsInCombat = new Set(combat.combatants.filter((c) => c.heroId).map((c) => c.heroId));
  const missingHeroesCount = characters.filter((h) => !heroIdsInCombat.has(h.id)).length;
  const hasCombatants = combat.combatants.length > 0;

  const liveDifficulty = useMemo(() => {
    const enemyXps: number[] = [];
    for (const c of combat.combatants) {
      if (c.kind !== 'enemy') continue;
      const tpl = c.monsterSlug ? monsterMap.get(c.monsterSlug) : null;
      enemyXps.push(tpl ? tpl.xp : 100);
    }
    if (enemyXps.length === 0) return null;
    const levels = characters.map((h) => h.level);
    return computeEncounterDifficulty(levels, enemyXps);
  }, [combat.combatants, monsterMap, characters]);

  const diffToneClass = (diff: string) =>
    diff === 'deadly'
      ? 'bg-[var(--status-danger-soft)] border-[var(--status-danger)] text-[var(--status-danger)]'
      : diff === 'hard'
        ? 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
        : diff === 'medium'
          ? 'bg-[var(--accent-bronze-soft)] border-[var(--accent-bronze)] text-[var(--accent-bronze)]'
          : 'bg-[var(--status-hp-soft)] border-[var(--status-hp)] text-[var(--status-hp)]';

  return (
    <div className="space-y-3">
      {/* HORIZONTAL TOP CONTROLS BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 tabular mr-1">
            <Icon name="sword" className="w-4 h-4 text-[var(--accent-bronze)]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--fg-secondary)]">
              {hasCombatants ? `Порядок хода · Раунд ${combat.round}` : 'Трекер боя'}
            </span>
          </div>

          {/* LIVE 5E ENCOUNTER DIFFICULTY BADGE */}
          {liveDifficulty && (
            <button
              type="button"
              onClick={() => setDiffDetailsOpen((v) => !v)}
              title="Нажми, чтобы раскрыть пороги сложности и дневной бюджет XP"
              className={`px-2.5 py-0.5 rounded-lg border text-xs font-bold tabular cursor-pointer ${diffToneClass(
                liveDifficulty.difficulty
              )}`}
            >
              {liveDifficulty.labelRu} · {liveDifficulty.rawXp} XP
            </button>
          )}

          {missingHeroesCount > 0 && (
            <button
              type="button"
              onClick={addPartyToCombat}
              className="btn-chamfer btn-chamfer-sm text-xs"
            >
              <Icon name="users" className="w-3.5 h-3.5" />
              + Отряд ({missingHeroesCount})
            </button>
          )}
          <button
            type="button"
            onClick={onOpenBestiary}
            title="Каталог существ и конструктор боссов (клавиша B)"
            className="btn-chamfer btn-chamfer-sm text-xs"
          >
            <Icon name="book" className="w-3.5 h-3.5" />
            Бестиарий
          </button>
          <button
            type="button"
            onClick={onOpenEncounters}
            title="Запустить подготовленную сцену (клавиша E)"
            className="btn-chamfer btn-chamfer-sm text-xs"
          >
            Сцены
          </button>
          <button
            type="button"
            onClick={() => setCustomOpen((v) => !v)}
            className={`btn-chamfer btn-chamfer-sm text-xs ${customOpen ? 'btn-chamfer-primary' : ''}`}
          >
            <Icon name="plus" className="w-3.5 h-3.5" />
            NPC
          </button>
          {combat.combatants.some((c) => c.kind === 'enemy') && (
            <button
              type="button"
              onClick={onOpenReward}
              title="Раздать XP и золото за бой"
              className="btn-chamfer btn-chamfer-success btn-chamfer-sm text-xs"
            >
              Награда
            </button>
          )}
        </div>

        {/* Right: Sort + Next Turn + Reset */}
        {hasCombatants && (
          <div className="flex flex-wrap items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-2 py-1 text-xs text-[var(--fg-muted)] hover:text-[var(--status-danger)] cursor-pointer"
              >
                Завершить
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={resetCombat}
                  className="px-2 py-0.5 rounded-md bg-[var(--status-danger-soft)] text-[var(--status-danger)] text-xs font-semibold cursor-pointer"
                >
                  Очистить бой
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-1.5 py-0.5 text-xs text-[var(--fg-muted)] cursor-pointer"
                >
                  Нет
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => sortCombatants(false)}
              disabled={combat.combatants.length < 2}
              title="Отсортировать по инициативе (автосортировка также работает по Enter)"
              className="btn-chamfer btn-chamfer-sm text-xs"
            >
              Сортировать
            </button>
            <button
              type="button"
              onClick={onNextTurn}
              title="Следующий ход (клавиша N)"
              className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
            >
              След. ход →
            </button>
          </div>
        )}
      </div>

      {/* LIVE ENCOUNTER DIFFICULTY BREAKDOWN (On click of difficulty badge) */}
      {liveDifficulty && diffDetailsOpen && (
        <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs tabular text-[var(--fg-secondary)]">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              База: <strong className="text-[var(--fg-primary)]">{liveDifficulty.rawXp} XP</strong>
            </span>
            <span>
              Скорр. (×{liveDifficulty.multiplier}):{' '}
              <strong className="text-[var(--accent-bronze)]">{liveDifficulty.adjustedXp} XP</strong>
            </span>
            <span>
              На героя ({Math.max(1, characters.length)}):{' '}
              <strong className="text-[var(--fg-primary)]">
                {Math.floor(liveDifficulty.rawXp / Math.max(1, characters.length))} XP
              </strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--fg-muted)]">
            <span>
              Пороги: Лёгк {liveDifficulty.thresholds.easy} · Сред {liveDifficulty.thresholds.medium} · Слож{' '}
              {liveDifficulty.thresholds.hard} · Смерт {liveDifficulty.thresholds.deadly}
            </span>
            <span className="text-[var(--fg-secondary)] font-semibold">
              Бюджет дня: {liveDifficulty.dailyBudget} XP
            </span>
          </div>
        </div>
      )}

      {/* INLINE CUSTOM NPC FORM */}
      {customOpen && (
        <form
          onSubmit={handleAddNpc}
          className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-end gap-2 text-xs"
        >
          <div className="flex-1 min-w-[190px]">
            <div className="flex items-center justify-between gap-1 mb-0.5">
              <span className="text-[10px] font-bold uppercase text-[var(--fg-muted)]">Имя NPC / врага</span>
              <div className="inline-flex items-center gap-1">
                <select
                  value={npcStyle}
                  onChange={(e) => setNpcStyle(e.target.value as NpcNameStyle)}
                  aria-label="Стиль имени NPC"
                  className="px-1 py-0 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[10px] text-[var(--fg-secondary)]"
                >
                  {NPC_NAME_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.labelRu}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setNewName(generateRandomNpcName(npcStyle))}
                  title="Сгенерировать случайное имя"
                  className="px-1.5 py-0.5 rounded bg-[var(--accent-bronze-soft)] border border-[var(--accent-bronze)]/40 text-[10px] font-bold text-[var(--accent-bronze)] cursor-pointer"
                >
                  Имя
                </button>
              </div>
            </div>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Напр. Разбойник"
              autoFocus
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
            />
          </div>
          <label>
            <span className="block text-[10px] font-bold uppercase text-[var(--fg-muted)] mb-0.5">Сторона</span>
            <select
              value={newKind}
              onChange={(e) => setNewKind(e.target.value as 'enemy' | 'ally')}
              className="px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            >
              <option value="enemy">Враг</option>
              <option value="ally">Союзник</option>
            </select>
          </label>
          <label className="w-16 tabular">
            <span className="block text-[10px] font-bold uppercase text-[var(--fg-muted)] mb-0.5">КД</span>
            <input
              type="number"
              min={1}
              max={35}
              value={newAc}
              onChange={(e) => setNewAc(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold"
            />
          </label>
          <label className="w-16 tabular">
            <span className="block text-[10px] font-bold uppercase text-[var(--fg-muted)] mb-0.5">ХП</span>
            <input
              type="number"
              min={1}
              max={2000}
              value={newHp}
              onChange={(e) => setNewHp(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold"
            />
          </label>
          <label className="w-16 tabular">
            <span className="block text-[10px] font-bold uppercase text-[var(--fg-muted)] mb-0.5">Иниц.</span>
            <input
              type="number"
              min={-10}
              max={40}
              value={newInit}
              onChange={(e) => setNewInit(e.target.value)}
              placeholder="—"
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold"
            />
          </label>
          <label className="w-14 tabular">
            <span className="block text-[10px] font-bold uppercase text-[var(--fg-muted)] mb-0.5">×</span>
            <input
              type="number"
              min={1}
              max={8}
              value={newCount}
              onChange={(e) => setNewCount(Number(e.target.value))}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold"
            />
          </label>
          <button type="submit" className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs">
            Добавить
          </button>
          <button
            type="button"
            onClick={() => setCustomOpen(false)}
            className="px-2 py-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
          >
            Отмена
          </button>
        </form>
      )}

      {/* HORIZONTAL INITIATIVE RIBBON (BG3-style Turn Order Strip!) */}
      {hasCombatants && (
        <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-stretch gap-2.5 overflow-x-auto pb-1">
          {combat.combatants.map((entry) => {
            const linkedHero = entry.heroId ? characters.find((c) => c.id === entry.heroId) || null : null;
            const tpl = entry.monsterSlug ? monsterMap.get(entry.monsterSlug) || null : null;
            const isActive = combat.activeId === entry.id;

            const liveAc = linkedHero ? computeArmorClass(linkedHero, compendium).total : entry.ac;
            const liveHp = linkedHero ? linkedHero.currentHp : entry.currentHp;
            const liveMaxHp = linkedHero ? linkedHero.maxHp : entry.maxHp;
            const liveTempHp = linkedHero ? linkedHero.tempHp : 0;
            const liveConds = linkedHero ? linkedHero.conditions : entry.conditions;
            const liveConc = linkedHero ? Boolean(linkedHero.concentrationSpell) : entry.concentrating;

            const initMod = linkedHero
              ? abilityMod(linkedHero.abilities.dex) + (linkedHero.initiativeBonus || 0)
              : tpl
                ? abilityMod(tpl.abilities.dex)
                : null;

            const ratio = Math.max(0, Math.min(1, liveHp / Math.max(1, liveMaxHp)));
            const isDown = liveHp === 0;
            const isBloodied = !linkedHero && liveHp > 0 && liveHp <= Math.floor(liveMaxHp / 2);
            const isLow = ratio <= 0.35 && liveHp > 0;
            const marker = MARKER_COLORS.find((m) => m.id === entry.markerColor);

            return (
              <div
                key={entry.id}
                className={`w-[228px] shrink-0 rounded-xl p-2.5 border flex flex-col justify-between gap-2 transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-bronze-soft)] border-[var(--accent-bronze)]'
                    : 'bg-[var(--bg-canvas)]/70 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                } ${isDown ? 'opacity-60' : ''}`}
              >
                {/* Tile Top: Initiative Box + Marker + Name + Close */}
                <div className="flex items-start gap-2">
                  <div className="shrink-0 flex flex-col items-center">
                    <input
                      type="number"
                      min={-10}
                      max={40}
                      value={entry.initiative === null ? '' : entry.initiative}
                      onChange={(e) => {
                        const raw = e.target.value;
                        updateCombatant(entry.id, { initiative: raw === '' ? null : Number(raw) });
                      }}
                      onBlur={() => sortCombatants(false)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
                      }}
                      aria-label={`Инициатива ${linkedHero?.name || entry.name}`}
                      placeholder="Иниц"
                      title={initMod !== null ? `Инициатива: впиши результат броска (Лов ${formatSigned(initMod)})` : 'Инициатива: впиши результат броска'}
                      className={`w-12 py-0.5 text-center rounded-lg border text-xs font-extrabold tabular ${
                        isActive
                          ? 'bg-[var(--bg-surface)] border-[var(--accent-bronze)] text-[var(--accent-bronze)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-strong)]/60 text-[var(--fg-primary)]'
                      }`}
                    />
                    {initMod !== null && (
                      <span className="text-[11px] text-[var(--fg-muted)] tabular leading-tight mt-0.5">
                        {formatSigned(initMod)}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      {!linkedHero ? (
                        <button
                          type="button"
                          onClick={() => cycleMarkerColor(entry)}
                          title={`Метка: ${marker?.labelRu || 'Сменить'} (клик)`}
                          aria-label={`Сменить цветную метку для ${entry.name}`}
                          className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-[var(--border-strong)] cursor-pointer"
                          style={{ backgroundColor: marker?.hex || '#D94444' }}
                        />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-[var(--status-hp)] shrink-0" />
                      )}

                      <button
                        type="button"
                        onClick={() => setCombat((p) => ({ ...p, activeId: entry.id }))}
                        className={`text-[13px] font-bold truncate text-left cursor-pointer ${
                          isDown ? 'line-through text-[var(--fg-muted)]' : 'text-[var(--fg-primary)]'
                        }`}
                        title="Сделать ход активным"
                      >
                        {linkedHero?.name || entry.name}
                      </button>

                      {liveConc && <Icon name="focus" className="w-3.5 h-3.5 text-[var(--status-warn)] shrink-0" />}
                    </div>

                    {/* Meta row: AC + Passive Perception (hero) or Statblock/Bloodied (monster) */}
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] tabular">
                      <span className="inline-flex items-center gap-0.5 font-bold text-[var(--fg-secondary)]">
                        <Icon name="shield" className="w-3 h-3 text-[var(--accent-bronze)]" />
                        {liveAc}
                      </span>
                      {linkedHero && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[var(--fg-muted)]"
                          title="Пассивная внимательность"
                        >
                          <Icon name="eye" className="w-3 h-3 text-[var(--accent-bronze)]" />
                          {computePassiveScore(linkedHero, 'perception')}
                        </span>
                      )}
                      {isBloodied && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--status-danger-soft)] text-[var(--status-danger)] text-[11px] font-bold leading-none">
                          Окровавлен
                        </span>
                      )}
                      {tpl && (
                        <button
                          type="button"
                          onClick={() => onInspectMonster(entry.id)}
                          className="text-[11px] font-bold text-[var(--accent-bronze)] hover:underline underline-offset-2 cursor-pointer"
                        >
                          Статблок
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeCombatant(entry.id)}
                    aria-label={`Убрать ${linkedHero?.name || entry.name} из боя`}
                    className="p-0.5 text-[var(--fg-muted)] hover:text-[var(--status-danger)] cursor-pointer shrink-0"
                  >
                    <Icon name="close" className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Active Monster Quick Attack Preview */}
                {isActive && tpl && tpl.actions[0] && (
                  <button
                    type="button"
                    onClick={() => onInspectMonster(entry.id)}
                    className="flex items-center gap-1 text-[11px] text-[var(--fg-secondary)] hover:text-[var(--accent-bronze)] truncate cursor-pointer text-left"
                  >
                    <DamageTypeIcon type={tpl.actions[0].damageType} className="w-3 h-3" />
                    <span className="truncate">
                      {tpl.actions[0].name}
                      {tpl.actions[0].hitBonus !== undefined ? ` ${formatSigned(tpl.actions[0].hitBonus)}` : ''}
                      {tpl.actions[0].damage ? ` · ${tpl.actions[0].damage}` : ''}
                    </span>
                  </button>
                )}

                {/* HP Bar + Segmented Quick Delta (Monsters/NPCs only — heroes have HP controls on their cards right below!) */}
                <div className="space-y-1.5 tabular">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                      <div
                        className={`h-full bar-scale ${
                          isDown
                            ? 'bg-[var(--status-danger)]'
                            : isLow
                              ? 'bg-[var(--status-warn)]'
                              : entry.kind === 'enemy'
                                ? 'bg-[var(--status-danger)]/85'
                                : 'bg-[var(--status-hp)]'
                        }`}
                        style={{ transform: `scaleX(${ratio})` }}
                      />
                    </div>
                    <span className="text-xs font-extrabold shrink-0">
                      <span className={isDown ? 'text-[var(--status-danger)]' : 'text-[var(--fg-primary)]'}>
                        {liveHp}
                      </span>
                      <span className="text-[11px] text-[var(--fg-muted)]">/{liveMaxHp}</span>
                      {liveTempHp > 0 && <span className="text-[11px] text-[var(--status-arcane)] ml-0.5">+{liveTempHp}</span>}
                    </span>
                  </div>

                  {/* Unified Segmented HP Adjuster ONLY for Enemies/Allies (no duplication with Hero Cards!) */}
                  {!linkedHero && (
                    <div className="grid grid-cols-5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-x divide-[var(--border-subtle)] overflow-hidden text-[11px] font-semibold">
                      {([-5, -1] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => applyTypedNpcHp(entry, Math.abs(d), 'damage', 'bludgeoning')}
                          className="py-0.5 hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          {d}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setHpInputId(hpInputId === entry.id ? null : entry.id);
                          setHpInputVal('');
                        }}
                        title="Точный урон со стихией / лечение"
                        className="py-0.5 text-[var(--accent-bronze)] font-bold hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        ±
                      </button>
                      {([1, 5] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => applyTypedNpcHp(entry, d, 'heal')}
                          className="py-0.5 hover:bg-[var(--bg-hover)] cursor-pointer"
                        >
                          +{d}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Exact Typed Damage Drawer for Monster */}
                  {!linkedHero && hpInputId === entry.id && (
                    <div className="flex items-center gap-1 pt-0.5">
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={hpInputVal}
                        onChange={(e) => setHpInputVal(e.target.value)}
                        placeholder="№"
                        autoFocus
                        className="w-12 px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-bold tabular"
                      />
                      <select
                        value={hpInputType}
                        onChange={(e) => setHpInputType(e.target.value as DamageTypeId)}
                        aria-label="Тип урона"
                        className="flex-1 min-w-0 px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px]"
                      >
                        {compendium.damageTypes.map((dt) => (
                          <option key={dt.id} value={dt.id}>
                            {dt.shortRu || dt.nameRu}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const v = Number(hpInputVal) || 0;
                          if (v > 0) applyTypedNpcHp(entry, v, 'damage', hpInputType);
                          setHpInputId(null);
                        }}
                        className="px-1.5 py-0.5 rounded bg-[var(--status-danger-soft)] text-[var(--status-danger)] text-[10px] font-bold cursor-pointer"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const v = Number(hpInputVal) || 0;
                          if (v > 0) applyTypedNpcHp(entry, v, 'heal', hpInputType);
                          setHpInputId(null);
                        }}
                        className="px-1.5 py-0.5 rounded bg-[var(--status-hp-soft)] text-[var(--status-hp)] text-[10px] font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  )}

                  {/* Monster Conditions & Concentration Compact Footer */}
                  {!linkedHero && (
                    <div className="flex flex-wrap items-center gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => updateCombatant(entry.id, { concentrating: !entry.concentrating })}
                        title="Концентрация"
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                          entry.concentrating
                            ? 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--fg-muted)]'
                        }`}
                      >
                        К
                      </button>
                      <select
                        value=""
                        aria-label={`Добавить статус для ${entry.name}`}
                        onChange={(e) => {
                          const slug = e.target.value;
                          const curConds = Array.isArray(entry.conditions) ? entry.conditions : [];
                          if (!slug || curConds.includes(slug)) return;
                          updateCombatant(entry.id, { conditions: [...curConds, slug] });
                        }}
                        className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-muted)] max-w-[82px]"
                      >
                        <option value="">+ Статус</option>
                        {compendium.conditions.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.nameRu}
                          </option>
                        ))}
                      </select>

                      {(Array.isArray(liveConds) ? liveConds : []).map((slug) => {
                        const cDef = compendium.conditions.find((c) => c.slug === slug);
                        const remRounds = entry.conditionTimers?.[slug];
                        const isExpired = remRounds === 0;
                        return (
                          <div
                            key={slug}
                            style={resolveConditionStyle(slug)}
                            className={`status-pennant status-pennant-cond !text-[11px] !py-0.5 ${
                              isExpired ? 'opacity-75' : ''
                            }`}
                          >
                            <span className="truncate max-w-[72px]">{cDef?.nameRu || slug}</span>
                            <button
                              type="button"
                              onClick={() => cycleConditionTimer(entry, slug)}
                              title="Таймер в раундах"
                              className="px-0.5 rounded bg-black/15 tabular cursor-pointer"
                            >
                              {remRounds === undefined ? '⏱' : isExpired ? '0р!' : `${remRounds}р`}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const nextTimers = { ...(entry.conditionTimers || {}) };
                                delete nextTimers[slug];
                                updateCombatant(entry.id, {
                                  conditions: (Array.isArray(entry.conditions) ? entry.conditions : []).filter((x) => x !== slug),
                                  conditionTimers: nextTimers
                                });
                              }}
                              aria-label={`Снять ${cDef?.nameRu || slug}`}
                              className="cursor-pointer opacity-75 hover:opacity-100"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
