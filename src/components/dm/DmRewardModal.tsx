import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CharacterSheet, MonsterTemplate } from '../../types/dnd';
import { Icon } from '../Icons';
import { ModalDialog } from '../ModalDialog';
import {
  DMG_TREASURE_TIERS,
  GEM_ART_VALUES,
  generateDmgTreasure,
  type CombatantEntry,
  type GeneratedGemItem,
  type GeneratedLootItem,
  type TreasureTierSpec
} from './dmTypes';

interface DmRewardModalProps {
  open: boolean;
  onClose: () => void;
  combatants: CombatantEntry[];
  monsters: MonsterTemplate[];
  seatedCharacters: CharacterSheet[];
  initialTab?: 'xp' | 'treasure';
  onDistributeReward: (opts: {
    xpPerHero: number;
    gpPerHero: number;
    spPerHero: number;
    cpPerHero: number;
    clearDefeated: boolean;
  }) => Promise<void>;
  onGiveItemToHero: (heroId: string, itemName: string) => Promise<void>;
}

const GENEROSITY_PRESETS = [
  { mult: 0.5, label: '×0.5 Скудно' },
  { mult: 1, label: '×1 DMG' },
  { mult: 1.5, label: '×1.5 Щедро' },
  { mult: 2, label: '×2 Босс' }
] as const;

export const DmRewardModal: React.FC<DmRewardModalProps> = ({
  open,
  onClose,
  combatants,
  monsters,
  seatedCharacters,
  initialTab = 'xp',
  onDistributeReward,
  onGiveItemToHero
}) => {
  const [tab, setTab] = useState<'xp' | 'treasure'>(initialTab);
  const monsterMap = useMemo(() => new Map(monsters.map((m) => [m.slug, m])), [monsters]);
  const enemies = useMemo(() => combatants.filter((c) => c.kind === 'enemy'), [combatants]);

  const { defeatedXp, allEnemiesXp, maxCr } = useMemo(() => {
    let defXp = 0;
    let allXp = 0;
    let hiCr = 0;
    for (const e of enemies) {
      const tpl = e.monsterSlug ? monsterMap.get(e.monsterSlug) : null;
      if (!tpl) continue;
      allXp += tpl.xp;
      if (e.currentHp === 0) defXp += tpl.xp;
      if (tpl.crNum > hiCr) hiCr = tpl.crNum;
    }
    return { defeatedXp: defXp, allEnemiesXp: allXp, maxCr: hiCr };
  }, [enemies, monsterMap]);

  // Tab 1: Distribution state
  const [totalXp, setTotalXp] = useState<string>('0');
  const [totalGp, setTotalGp] = useState<string>('0');
  const [totalSp, setTotalSp] = useState<string>('0');
  const [totalCp, setTotalCp] = useState<string>('0');
  const [clearDefeated, setClearDefeated] = useState<boolean>(true);

  // Tab 2: Flexible 5e DMG Treasure Calculator & Generator
  const [treasureMode, setTreasureMode] = useState<'individual' | 'hoard'>('hoard');
  const [tierId, setTierId] = useState<TreasureTierSpec['id']>('cr0_4');
  const [sourceCount, setSourceCount] = useState<number>(1);
  const [generosity, setGenerosity] = useState<number>(1);

  // Live rolled coins, gems/art & generated magic/potions
  const [rolledPp, setRolledPp] = useState<string>('0');
  const [rolledGp, setRolledGp] = useState<string>('0');
  const [rolledSp, setRolledSp] = useState<string>('0');
  const [rolledCp, setRolledCp] = useState<string>('0');
  const [gems, setGems] = useState<GeneratedGemItem[]>([]);
  const [generatedItems, setGeneratedItems] = useState<GeneratedLootItem[]>([]);
  const [gemValue, setGemValue] = useState<number>(50);
  const [gemCount, setGemCount] = useState<string>('2');
  const [includeGemsAsGold, setIncludeGemsAsGold] = useState<boolean>(true);

  // Direct item drop to hero backpack
  const [lootItemName, setLootItemName] = useState<string>('');
  const [lootHeroId, setLootHeroId] = useState<string>('');
  const [issuedLoot, setIssuedLoot] = useState<{ id: string; heroName: string; itemName: string }[]>([]);

  const prevOpenRef = useRef<boolean>(false);

  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    prevOpenRef.current = open;
    if (justOpened) {
      setTab(initialTab);
      setTotalXp(String(defeatedXp > 0 ? defeatedXp : allEnemiesXp));
      setTotalGp('0');
      setTotalSp('0');
      setTotalCp('0');
      setTierId(maxCr >= 17 ? 'cr17_plus' : maxCr >= 11 ? 'cr11_16' : maxCr >= 5 ? 'cr5_10' : 'cr0_4');
      setSourceCount(Math.max(1, enemies.length || 1));
      setGenerosity(1);
      setRolledPp('0');
      setRolledGp('0');
      setRolledSp('0');
      setRolledCp('0');
      setGems([]);
      setGeneratedItems([]);
      setLootHeroId(seatedCharacters[0]?.id || '');
      setIssuedLoot([]);
    }
  }, [open, initialTab, defeatedXp, allEnemiesXp, maxCr, enemies.length, seatedCharacters]);

  const activeTier = DMG_TREASURE_TIERS.find((t) => t.id === tierId) || DMG_TREASURE_TIERS[0];
  const spec = treasureMode === 'individual' ? activeTier.individual : activeTier.hoard;
  const effectiveScale = sourceCount * generosity;

  const avgScaledGp = Math.round(spec.avgGp * effectiveScale);
  const avgScaledSp = Math.round(spec.avgSp * effectiveScale);
  const avgScaledCp = Math.round(spec.avgCp * effectiveScale);

  const gemsTotalGp = useMemo(
    () => gems.reduce((acc, g) => acc + g.valueGp * g.count, 0),
    [gems]
  );

  const liveCoinsGpEquiv = useMemo(() => {
    const pp = Math.max(0, Number(rolledPp) || 0);
    const gp = Math.max(0, Number(rolledGp) || 0);
    const sp = Math.max(0, Number(rolledSp) || 0);
    const cp = Math.max(0, Number(rolledCp) || 0);
    return pp * 10 + gp + sp / 10 + cp / 100 + (includeGemsAsGold ? gemsTotalGp : 0);
  }, [rolledPp, rolledGp, rolledSp, rolledCp, gemsTotalGp, includeGemsAsGold]);

  const heroCount = Math.max(1, seatedCharacters.length);
  const xpPerHero = Math.floor((Number(totalXp) || 0) / heroCount);
  const gpPerHero = Math.floor((Number(totalGp) || 0) / heroCount);
  const spPerHero = Math.floor((Number(totalSp) || 0) / heroCount);
  const cpPerHero = Math.floor((Number(totalCp) || 0) / heroCount);

  const handleGenerateDmgHoard = () => {
    const res = generateDmgTreasure({
      mode: treasureMode,
      tierId,
      sourceCount,
      generosity
    });
    setRolledPp(String(res.pp));
    setRolledGp(String(res.gp));
    setRolledSp(String(res.sp));
    setRolledCp(String(res.cp));
    setGems(res.gems);
    setGeneratedItems(res.items);
  };

  const handleFillAverageToLive = () => {
    setRolledPp('0');
    setRolledGp(String(avgScaledGp));
    setRolledSp(String(avgScaledSp));
    setRolledCp(String(avgScaledCp));
  };

  const handleTransferToDistribution = () => {
    const pp = Math.max(0, Number(rolledPp) || 0);
    const gp = Math.max(0, Number(rolledGp) || 0);
    const sp = Math.max(0, Number(rolledSp) || 0);
    const cp = Math.max(0, Number(rolledCp) || 0);
    const hasCustom = pp > 0 || gp > 0 || sp > 0 || cp > 0 || gemsTotalGp > 0;

    if (hasCustom) {
      const combinedGp = gp + pp * 10 + (includeGemsAsGold ? gemsTotalGp : 0);
      setTotalGp(String(combinedGp));
      setTotalSp(String(sp));
      setTotalCp(String(cp));
    } else {
      setTotalGp(String(avgScaledGp));
      setTotalSp(String(avgScaledSp));
      setTotalCp(String(avgScaledCp));
    }
    setTab('xp');
  };

  const handleAddGem = () => {
    const cnt = Math.max(1, Math.min(99, Number(gemCount) || 1));
    setGems((prev) => [
      ...prev,
      {
        id: `gem_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        nameRu: 'Самоцвет / ценность',
        valueGp: gemValue,
        count: cnt
      }
    ]);
  };

  const handleGiveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lootItemName.trim() || !lootHeroId) return;
    const itemLabel = lootItemName.trim();
    await onGiveItemToHero(lootHeroId, itemLabel);
    const heroName = seatedCharacters.find((h) => h.id === lootHeroId)?.name || 'герою';
    setIssuedLoot((prev) => [{ id: `loot_${Date.now()}`, heroName, itemName: itemLabel }, ...prev]);
    setLootItemName('');
  };

  const handleGiveGeneratedItem = async (item: GeneratedLootItem) => {
    if (!lootHeroId) return;
    await onGiveItemToHero(lootHeroId, item.nameRu);
    const heroName = seatedCharacters.find((h) => h.id === lootHeroId)?.name || 'герою';
    setIssuedLoot((prev) => [{ id: `gen_${Date.now()}_${item.id}`, heroName, itemName: item.nameRu }, ...prev]);
    setGeneratedItems((prev) => prev.filter((x) => x.id !== item.id));
  };

  const handleSendGemToBackpack = async (g: GeneratedGemItem) => {
    if (!lootHeroId) return;
    const label = g.count > 1 ? `${g.nameRu} (${g.valueGp} ЗМ ×${g.count})` : `${g.nameRu} (${g.valueGp} ЗМ)`;
    await onGiveItemToHero(lootHeroId, label);
    const heroName = seatedCharacters.find((h) => h.id === lootHeroId)?.name || 'герою';
    setIssuedLoot((prev) => [{ id: `gemloot_${Date.now()}`, heroName, itemName: label }, ...prev]);
    setGems((prev) => prev.filter((x) => x.id !== g.id));
  };

  const handleApply = async () => {
    await onDistributeReward({ xpPerHero, gpPerHero, spPerHero, cpPerHero, clearDefeated });
    onClose();
  };

  const hasLiveRollInput =
    (Number(rolledPp) || 0) > 0 ||
    (Number(rolledGp) || 0) > 0 ||
    (Number(rolledSp) || 0) > 0 ||
    (Number(rolledCp) || 0) > 0 ||
    gemsTotalGp > 0;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Награда и калькулятор сокровищ 5e"
      subtitle={`Делится поровну между героями за столом (${seatedCharacters.length})`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4 text-xs">
        {/* Top Mode Tabs */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setTab('xp')}
            className={`btn-chamfer btn-chamfer-sm text-xs ${tab === 'xp' ? 'btn-chamfer-primary' : ''}`}
          >
            Раздача XP и монет
          </button>
          <button
            type="button"
            onClick={() => setTab('treasure')}
            className={`btn-chamfer btn-chamfer-sm text-xs ${tab === 'treasure' ? 'btn-chamfer-primary' : ''}`}
          >
            Калькулятор сокровищ 5e
          </button>
        </div>

        {/* TAB 1: XP & COINS DISTRIBUTION */}
        {tab === 'xp' && (
          <div className="space-y-4">
            {enemies.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1.5 tabular">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--fg-secondary)]">Поверженные враги (0 ХП):</span>
                  <button
                    type="button"
                    onClick={() => setTotalXp(String(defeatedXp))}
                    className="font-bold text-[var(--accent-bronze)] underline underline-offset-2 cursor-pointer"
                  >
                    {defeatedXp} XP
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--fg-secondary)]">Все враги в трекере ({enemies.length}):</span>
                  <button
                    type="button"
                    onClick={() => setTotalXp(String(allEnemiesXp))}
                    className="font-bold text-[var(--fg-primary)] underline underline-offset-2 cursor-pointer"
                  >
                    {allEnemiesXp} XP
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular">
              <label className="block">
                <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">Всего XP</span>
                <input
                  type="number"
                  min={0}
                  value={totalXp}
                  onChange={(e) => setTotalXp(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm font-extrabold"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">Золото (ЗМ)</span>
                <input
                  type="number"
                  min={0}
                  value={totalGp}
                  onChange={(e) => setTotalGp(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm font-extrabold"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">Серебро (СМ)</span>
                <input
                  type="number"
                  min={0}
                  value={totalSp}
                  onChange={(e) => setTotalSp(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm font-extrabold"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">Медь (ММ)</span>
                <input
                  type="number"
                  min={0}
                  value={totalCp}
                  onChange={(e) => setTotalCp(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm font-extrabold"
                />
              </label>
            </div>

            <div className="py-2.5 px-3 rounded-xl bg-[var(--status-hp-soft)] border border-[var(--status-hp)]/40 text-[var(--status-hp)] font-bold tabular">
              Каждому герою ({seatedCharacters.length}): +{xpPerHero} XP
              {gpPerHero > 0 ? ` · +${gpPerHero} ЗМ` : ''}
              {spPerHero > 0 ? ` · +${spPerHero} СМ` : ''}
              {cpPerHero > 0 ? ` · +${cpPerHero} ММ` : ''}
            </div>

            {enemies.some((e) => e.currentHp === 0) && (
              <label className="flex items-center gap-2 cursor-pointer text-[var(--fg-secondary)]">
                <input
                  type="checkbox"
                  checked={clearDefeated}
                  onChange={(e) => setClearDefeated(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-bronze)]"
                />
                <span>Убрать поверженных врагов (0 ХП) из трекера боя</span>
              </label>
            )}

            <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-end gap-2">
              <button type="button" onClick={onClose} className="btn-chamfer btn-chamfer-sm text-xs">
                Отмена
              </button>
              <button
                type="button"
                disabled={
                  seatedCharacters.length === 0 ||
                  (xpPerHero === 0 && gpPerHero === 0 && spPerHero === 0 && cpPerHero === 0)
                }
                onClick={handleApply}
                className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
              >
                Выдать награду отряду
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: FLEXIBLE 5E DMG TREASURE GENERATOR & CALCULATOR */}
        {tab === 'treasure' && (
          <div className="space-y-3.5 max-h-[68vh] overflow-y-auto pr-0.5">
            {/* Row 1: Type + Tier */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-0.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setTreasureMode('hoard');
                    setSourceCount(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    treasureMode === 'hoard'
                      ? 'bg-[var(--bg-elevated)] text-[var(--accent-bronze)] border border-[var(--border-strong)]'
                      : 'text-[var(--fg-muted)]'
                  }`}
                >
                  Клад / Сундук
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTreasureMode('individual');
                    setSourceCount(Math.max(1, enemies.length || 1));
                  }}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    treasureMode === 'individual'
                      ? 'bg-[var(--bg-elevated)] text-[var(--accent-bronze)] border border-[var(--border-strong)]'
                      : 'text-[var(--fg-muted)]'
                  }`}
                >
                  Личные (враги)
                </button>
              </div>

              <div className="inline-flex p-0.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs">
                {DMG_TREASURE_TIERS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTierId(t.id)}
                    className={`px-2 py-1 rounded-lg font-semibold cursor-pointer ${
                      tierId === t.id
                        ? 'bg-[var(--bg-elevated)] text-[var(--accent-bronze)] border border-[var(--border-strong)]'
                        : 'text-[var(--fg-muted)]'
                    }`}
                  >
                    {t.labelRu}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2: Manual Source Counter + Generosity Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2 tabular">
              <div className="inline-flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-[var(--fg-muted)]">
                  {treasureMode === 'individual' ? 'Врагов:' : 'Кладов:'}
                </span>
                <button
                  type="button"
                  onClick={() => setSourceCount((c) => Math.max(1, c - 1))}
                  className="w-6 h-6 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] font-bold cursor-pointer"
                >
                  −
                </button>
                <span className="w-7 text-center text-sm font-extrabold text-[var(--fg-primary)]">{sourceCount}</span>
                <button
                  type="button"
                  onClick={() => setSourceCount((c) => Math.min(30, c + 1))}
                  className="w-6 h-6 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] font-bold cursor-pointer"
                >
                  +
                </button>
              </div>

              <div className="inline-flex flex-wrap items-center gap-1">
                {GENEROSITY_PRESETS.map((g) => (
                  <button
                    key={g.mult}
                    type="button"
                    onClick={() => setGenerosity(g.mult)}
                    className={`px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      generosity === g.mult
                        ? 'bg-[var(--accent-bronze-soft)] border-[var(--accent-bronze)] text-[var(--accent-bronze)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* DMG Formula + 1-Click Hoard Generator */}
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-2 tabular">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase text-[var(--fg-muted)]">
                    Таблица DMG 5e ({activeTier.labelRu}):
                  </span>
                  <div className="text-sm font-bold text-[var(--fg-primary)] mt-0.5">{spec.formulaRu}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleGenerateDmgHoard}
                    className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
                  >
                    <Icon name="spark" className="w-3.5 h-3.5" />
                    Сгенерировать по DMG
                  </button>
                  <button
                    type="button"
                    onClick={handleFillAverageToLive}
                    className="px-2 py-1 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--fg-secondary)] cursor-pointer"
                  >
                    Среднее
                  </button>
                </div>
              </div>

              <div className="text-xs text-[var(--fg-secondary)]">
                Ориентир (×{sourceCount}
                {generosity !== 1 ? ` · ×${generosity}` : ''}):{' '}
                <strong className="text-[var(--accent-bronze)]">
                  {avgScaledGp} ЗМ
                  {avgScaledSp > 0 ? `, ${avgScaledSp} СМ` : ''}
                  {avgScaledCp > 0 ? `, ${avgScaledCp} ММ` : ''}
                </strong>
              </div>
            </div>

            {/* Live Coins & Gems Calculator */}
            <div className="p-3 rounded-xl bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)] space-y-2.5 tabular">
              <div className="text-[11px] font-bold uppercase text-[var(--fg-muted)]">
                Монеты и самоцветы (вбей свои кубы или сгенерируй выше)
              </div>

              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    ['ПМ (×10)', rolledPp, setRolledPp],
                    ['ЗМ', rolledGp, setRolledGp],
                    ['СМ', rolledSp, setRolledSp],
                    ['ММ', rolledCp, setRolledCp]
                  ] as const
                ).map(([label, val, setter]) => (
                  <label key={label} className="block">
                    <span className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-0.5">{label}</span>
                    <input
                      type="number"
                      min={0}
                      value={val}
                      onChange={(e) => setter(e.target.value)}
                      className="w-full px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--fg-primary)]"
                    />
                  </label>
                ))}
              </div>

              {/* Gems & Art Objects Adder */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-[var(--fg-muted)]">Ценности:</span>
                <select
                  value={gemValue}
                  onChange={(e) => setGemValue(Number(e.target.value))}
                  aria-label="Номинал самоцвета или предмета искусства"
                  className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
                >
                  {GEM_ART_VALUES.map((v) => (
                    <option key={v} value={v}>
                      {v} ЗМ
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-[var(--fg-muted)]">×</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={gemCount}
                  onChange={(e) => setGemCount(e.target.value)}
                  aria-label="Количество ценностей"
                  className="w-12 px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold text-center"
                />
                <button
                  type="button"
                  onClick={handleAddGem}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-xs font-semibold cursor-pointer"
                >
                  + Камень/Арт
                </button>
              </div>

              {gems.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    {gems.map((g) => (
                      <div
                        key={g.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-bronze-soft)] border border-[var(--accent-bronze)]/40 text-[var(--accent-bronze)] text-[11px] font-semibold"
                      >
                        <span>
                          {g.count}× {g.nameRu} ({g.valueGp} ЗМ)
                        </span>
                        {seatedCharacters.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSendGemToBackpack(g)}
                            title="Положить в рюкзак выбранного героя ниже"
                            className="ml-1 px-1 rounded bg-[var(--bg-canvas)]/70 hover:bg-[var(--bg-canvas)] text-[10px] text-[var(--fg-primary)] cursor-pointer"
                          >
                            → В рюкзак
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setGems((prev) => prev.filter((x) => x.id !== g.id))}
                          title="Убрать"
                          className="ml-0.5 hover:text-[var(--status-danger)] cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <label className="flex items-center gap-1.5 text-[11px] text-[var(--fg-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeGemsAsGold}
                      onChange={(e) => setIncludeGemsAsGold(e.target.checked)}
                      className="accent-[var(--accent-bronze)]"
                    />
                    <span>Перевести оставшиеся камни в ЗМ при переносе монет в раздачу</span>
                  </label>
                </div>
              )}

              {/* Live Summary + Transfer Coins */}
              <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[var(--fg-secondary)]">
                  {hasLiveRollInput ? (
                    <>
                      Итого ≈{' '}
                      <strong className="text-[var(--fg-primary)]">
                        {liveCoinsGpEquiv.toFixed(liveCoinsGpEquiv % 1 === 0 ? 0 : 1)} ЗМ
                      </strong>
                      {' · '}На героя:{' '}
                      <strong className="text-[var(--status-hp)]">
                        {Math.floor(liveCoinsGpEquiv / heroCount)} ЗМ
                      </strong>
                    </>
                  ) : (
                    <span>Нажми «Сгенерировать по DMG» или вбей кубы</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleTransferToDistribution}
                  className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
                >
                  Перенести монеты в раздачу →
                </button>
              </div>
            </div>

            {/* Target Hero Picker + Generated Potions/Scrolls/Magic Items */}
            {seatedCharacters.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase text-[var(--fg-muted)]">
                    Выдача зелий и предметов в рюкзак
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    <span className="text-[11px] text-[var(--fg-muted)]">Кому:</span>
                    <select
                      value={lootHeroId}
                      onChange={(e) => setLootHeroId(e.target.value)}
                      aria-label="Кому выдать предмет"
                      className="px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--fg-primary)]"
                    >
                      {seatedCharacters.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Generated DMG Items List (with 1-click "→ В рюкзак" per item!) */}
                {generatedItems.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--accent-bronze)]/40 space-y-1.5">
                    <div className="text-[11px] font-bold text-[var(--accent-bronze)]">
                      Выпало в кладе (кликни «→ В рюкзак» чтобы отдать выбранному герою):
                    </div>
                    <div className="space-y-1">
                      {generatedItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 py-1 px-2 rounded-lg bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] font-bold text-[var(--fg-muted)] shrink-0">
                              {item.category === 'potion' ? 'Зелье' : item.category === 'scroll' ? 'Свиток' : 'Магия'}
                            </span>
                            <span className="text-xs font-semibold text-[var(--fg-primary)] truncate">
                              {item.nameRu}
                            </span>
                          </div>
                          <div className="inline-flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleGiveGeneratedItem(item)}
                              className="px-2 py-0.5 rounded-md bg-[var(--accent-bronze-soft)] hover:bg-[var(--accent-bronze)] hover:text-[var(--accent-ink)] border border-[var(--accent-bronze)]/50 text-[11px] font-bold text-[var(--accent-bronze)] cursor-pointer"
                            >
                              → В рюкзак
                            </button>
                            <button
                              type="button"
                              onClick={() => setGeneratedItems((prev) => prev.filter((x) => x.id !== item.id))}
                              title="Убрать из списка"
                              className="px-1 text-[var(--fg-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Loot Presets + Manual Item Drop */}
                <form onSubmit={handleGiveItem} className="space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {activeTier.quickLootRu.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setLootItemName(preset)}
                        className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-secondary)] cursor-pointer"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={lootItemName}
                      onChange={(e) => setLootItemName(e.target.value)}
                      placeholder="Или впиши любой предмет вручную..."
                      className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
                    />
                    <button
                      type="submit"
                      disabled={!lootItemName.trim()}
                      className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
                    >
                      + Выдать
                    </button>
                  </div>
                </form>

                {issuedLoot.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-[var(--status-hp-soft)]/70 border border-[var(--status-hp)]/35 space-y-1">
                    <div className="text-[11px] font-bold text-[var(--status-hp)]">
                      Уже добавлено в рюкзаки героев ({issuedLoot.length}):
                    </div>
                    <div className="space-y-0.5 text-xs text-[var(--fg-primary)]">
                      {issuedLoot.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold">{item.itemName}</span>
                          <span className="text-[11px] text-[var(--fg-secondary)] shrink-0">→ {item.heroName}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
