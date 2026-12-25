import React, { useMemo, useState } from 'react';
import type {
  AbilityKey,
  CharacterSheet,
  CompendiumData,
  CompendiumSpell,
  DamageTypeId,
  SkillKey
} from '../../types/dnd';
import {
  DamageRuneBadge,
  DamageTypeIcon,
  Icon,
  PortraitCrest,
  PotionGlyph,
  resolveConditionStyle,
  resolveElementRowStyle,
  resolveSpellDamageType
} from '../Icons';
import {
  ABILITIES,
  abilityMod,
  ALIGNMENTS_3X3,
  computeArmorClass,
  computePassiveScore,
  computeSpellStats,
  formatSigned,
  proficiencyBonus,
  SKILLS
} from '../../engine/rules';
import { detectPotionKind, DM_CONDITION_SHORT, type DmPartyViewMode } from './dmTypes';

interface DmPartyCardProps {
  hero: CharacterSheet;
  compendium: CompendiumData;
  spells: CompendiumSpell[];
  viewMode: DmPartyViewMode;
  passiveSkill: 'none' | SkillKey;
  passiveDc: number;
  checkSaveAbility: 'none' | AbilityKey;
  isActiveTurn: boolean;
  onRemoveFromTable: (hero: CharacterSheet) => void;
  onHeroHpDelta: (
    hero: CharacterSheet,
    amount: number,
    mode: 'damage' | 'heal' | 'temphp',
    damageType?: DamageTypeId
  ) => void;
  onSaveHero: (sheet: CharacterSheet, logEvent?: string) => void;
  onOpenSheet: (heroId: string) => void;
  onInspectSpell: (spell: CompendiumSpell) => void;
}

export const DmPartyCard: React.FC<DmPartyCardProps> = ({
  hero,
  compendium,
  spells,
  viewMode,
  passiveSkill,
  passiveDc,
  checkSaveAbility,
  isActiveTurn,
  onRemoveFromTable,
  onHeroHpDelta,
  onSaveHero,
  onOpenSheet,
  onInspectSpell
}) => {
  const [customHpOpen, setCustomHpOpen] = useState(false);
  const [customAmount, setCustomAmount] = useState('10');
  const [customMode, setCustomMode] = useState<'damage' | 'heal' | 'temphp'>('damage');
  const [customDmgType, setCustomDmgType] = useState<DamageTypeId>('slashing');

  const [newItemName, setNewItemName] = useState('');
  const [coinsOpen, setCoinsOpen] = useState(false);
  const [coinAmount, setCoinAmount] = useState('10');
  const [coinType, setCoinType] = useState<'gp' | 'sp' | 'cp' | 'pp'>('gp');
  const [concOpen, setConcOpen] = useState(false);
  const [concInput, setConcInput] = useState('');
  const [editingBackstory, setEditingBackstory] = useState(false);
  const [backstoryDraft, setBackstoryDraft] = useState('');
  const [storyOpen, setStoryOpen] = useState(false);
  const [expandedFeatureKey, setExpandedFeatureKey] = useState<string | null>(null);

  const cls = compendium.classes.find((c) => c.slug === hero.classSlug);
  const race = compendium.races.find((r) => r.slug === hero.raceSlug);
  const bg = compendium.backgrounds.find((b) => b.slug === hero.backgroundSlug);
  const alignMeta = ALIGNMENTS_3X3.find((a) => a.code === hero.alignment);
  const ac = computeArmorClass(hero, compendium);
  const spStats = computeSpellStats(hero, compendium);
  const pb = proficiencyBonus(hero.level);

  const hpRatio = Math.max(0, Math.min(1, hero.currentHp / Math.max(1, hero.maxHp)));
  const isLow = hpRatio <= 0.35 && hero.currentHp > 0;
  const isDown = hero.currentHp === 0;

  const checkedPassiveVal = passiveSkill !== 'none' ? computePassiveScore(hero, passiveSkill) : null;
  const passedPassive = checkedPassiveVal !== null && checkedPassiveVal >= passiveDc;

  const checkedSave = useMemo(() => {
    if (checkSaveAbility === 'none') return null;
    const ab = ABILITIES.find((a) => a.key === checkSaveAbility);
    const mod = abilityMod(hero.abilities[checkSaveAbility]);
    const prof = hero.savingThrowProficiencies.includes(checkSaveAbility);
    return {
      shortRu: ab?.shortRu || checkSaveAbility.toUpperCase(),
      val: mod + (prof ? pb : 0),
      prof
    };
  }, [checkSaveAbility, hero.abilities, hero.savingThrowProficiencies, pb]);

  const totalWeight = useMemo(
    () => hero.inventory.reduce((acc, it) => acc + (it.weightLb || 0) * (it.qty || 1), 0),
    [hero.inventory]
  );
  const maxCarry = hero.abilities.str * 15;

  const heroSpellGroups = useMemo(() => {
    const mapBySlug = new Map(spells.map((s) => [s.slug, s]));
    const cantripList = hero.cantrips
      .map((slug) => mapBySlug.get(slug))
      .filter((s): s is CompendiumSpell => Boolean(s));

    const knownSlugs = Array.from(
      new Set([...(hero.preparedSpells && hero.preparedSpells.length > 0 ? hero.preparedSpells : hero.knownOrPreparedSpells), ...(hero.externalSpells || [])])
    );
    const leveled = knownSlugs
      .map((slug) => mapBySlug.get(slug))
      .filter((s): s is CompendiumSpell => Boolean(s && s.level > 0))
      .sort((a, b) => a.level - b.level || a.nameRu.localeCompare(b.nameRu, 'ru'));

    const groups: { level: number; label: string; items: CompendiumSpell[] }[] = [];
    if (cantripList.length > 0) {
      groups.push({ level: 0, label: 'Заговоры', items: cantripList });
    }
    const byLvl = new Map<number, CompendiumSpell[]>();
    for (const sp of leveled) {
      const arr = byLvl.get(sp.level) || [];
      arr.push(sp);
      byLvl.set(sp.level, arr);
    }
    for (const [lvl, list] of Array.from(byLvl.entries()).sort((a, b) => a[0] - b[0])) {
      groups.push({ level: lvl, label: `${lvl} круг`, items: list });
    }
    return groups;
  }, [hero.cantrips, hero.knownOrPreparedSpells, hero.preparedSpells, hero.externalSpells, spells]);

  const heroConcSpells = useMemo(() => {
    const mapBySlug = new Map(spells.map((s) => [s.slug, s]));
    const slugs = Array.from(
      new Set([...hero.cantrips, ...hero.knownOrPreparedSpells, ...(hero.preparedSpells || []), ...(hero.externalSpells || [])])
    );
    return slugs
      .map((slug) => mapBySlug.get(slug))
      .filter((s): s is CompendiumSpell => Boolean(s && s.concentration))
      .slice(0, 6);
  }, [hero.cantrips, hero.knownOrPreparedSpells, hero.preparedSpells, hero.externalSpells, spells]);

  const handleAdjustCoins = (sign: 1 | -1) => {
    const amt = Math.max(0, Math.floor(Number(coinAmount) || 0));
    if (amt <= 0) return;
    const labels: Record<'gp' | 'sp' | 'cp' | 'pp', string> = { gp: 'ЗМ', sp: 'СМ', cp: 'ММ', pp: 'ПМ' };
    const nextVal = Math.max(0, (hero.coins[coinType] || 0) + sign * amt);
    onSaveHero(
      { ...hero, coins: { ...hero.coins, [coinType]: nextVal } },
      `${sign > 0 ? '+' : '−'}${amt} ${labels[coinType]} (итого ${nextVal} ${labels[coinType]})`
    );
    setCoinsOpen(false);
  };

  const handleSetConcentration = (spellName: string) => {
    const clean = spellName.trim();
    if (!clean) return;
    onSaveHero({ ...hero, concentrationSpell: clean }, `начинает Концентрацию на «${clean}»`);
    setConcInput('');
    setConcOpen(false);
  };

  const handleApplyCustomHp = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Math.floor(Number(customAmount) || 0));
    if (amt <= 0) return;
    onHeroHpDelta(hero, amt, customMode, customDmgType);
    setCustomHpOpen(false);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newItemName.trim();
    if (!title) return;
    const nextInv = [
      ...hero.inventory,
      { id: `dm_item_${Date.now()}`, nameRu: title, qty: 1, weightLb: 0.5 }
    ];
    onSaveHero({ ...hero, inventory: nextInv }, `получает предмет «${title}»`);
    setNewItemName('');
  };

  const handleItemQty = (itemId: string, delta: number) => {
    const target = hero.inventory.find((i) => i.id === itemId);
    if (!target) return;
    const nextQty = target.qty + delta;
    const nextInv =
      nextQty <= 0
        ? hero.inventory.filter((i) => i.id !== itemId)
        : hero.inventory.map((i) => (i.id === itemId ? { ...i, qty: nextQty } : i));
    onSaveHero(
      { ...hero, inventory: nextInv },
      nextQty <= 0
        ? `использовал/убрал «${target.nameRu}»`
        : `${delta > 0 ? '+' : '−'}1 «${target.nameRu}» (ост. ${nextQty})`
    );
  };

  const toggleDeathSave = (kind: 'successes' | 'failures', idx: number) => {
    const cur = hero.deathSaves[kind];
    const nextVal = idx < cur ? idx : idx + 1;
    onSaveHero(
      { ...hero, deathSaves: { ...hero.deathSaves, [kind]: nextVal } },
      kind === 'successes' ? `спасброски от смерти: успехов ${nextVal}/3` : `спасброски от смерти: провалов ${nextVal}/3`
    );
  };

  return (
    <article
      className={`dm-card-oct p-5 flex flex-col justify-between transition-colors ${
        isActiveTurn ? 'dm-card-oct-active' : ''
      }`}
    >
      <div>
        {/* CARD HEADER: In Overview, portrait moves below into the 1/4 Hero Quadrant! */}
        <div className={`flex items-start justify-between gap-2 ${viewMode === 'overview' ? 'min-h-[58px]' : 'min-h-[64px]'}`}>
          <div className="flex items-center gap-3 min-w-0">
            {viewMode !== 'overview' && (
              <PortraitCrest
                crest={hero.portraitCrest}
                portraitDataUrl={hero.portraitDataUrl}
                alt={hero.name}
                className="w-14 h-14"
              />
            )}
            <div className="min-w-0">
              <h2 className="font-display text-lg font-extrabold text-[var(--fg-primary)] leading-snug line-clamp-2">
                {hero.name}
              </h2>
              <p className="text-[13px] text-[var(--fg-secondary)] truncate mt-0.5">
                {race?.nameRu || hero.raceSlug} · {cls?.nameRu || hero.classSlug} {hero.level}
              </p>
              {hero.playerName && (
                <p className="text-xs text-[var(--fg-muted)] truncate mt-0.5">
                  Игрок: {hero.playerName}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onSaveHero(
                    { ...hero, inspiration: !hero.inspiration },
                    hero.inspiration ? 'потратил Вдохновение' : 'получил Вдохновение Мастера'
                  )
                }
                title={hero.inspiration ? 'Вдохновение активно (клик — потратить)' : 'Выдать Вдохновение Мастера'}
                className={`inline-flex items-center gap-1 rounded-md cursor-pointer transition-colors ${
                  hero.inspiration
                    ? 'px-2 py-0.5 bg-[var(--accent-bronze)] text-[var(--accent-ink)] text-[11px] font-bold shadow-sm'
                    : 'p-1 text-[var(--fg-muted)] opacity-50 hover:opacity-100 hover:text-[var(--accent-bronze)]'
                }`}
              >
                <Icon name="star" className="w-3.5 h-3.5" />
                {hero.inspiration && <span>Вдохн.</span>}
              </button>
              <button
                type="button"
                onClick={() => onRemoveFromTable(hero)}
                title="Убрать героя со Стола Мастера (из библиотеки не удаляется)"
                aria-label={`Убрать ${hero.name} со стола`}
                className="p-1 rounded text-[var(--fg-muted)] opacity-50 hover:opacity-100 hover:text-[var(--status-danger)] cursor-pointer"
              >
                <Icon name="close" className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Contextual Strip: Active Turn + Larger Passive Verdict with Eye Icon + Save Bonus */}
        {(isActiveTurn || checkedPassiveVal !== null || checkedSave !== null) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 tabular">
            {isActiveTurn && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] text-xs font-bold">
                <Icon name="bolt" className="w-3.5 h-3.5" />
                Ход сейчас
              </span>
            )}
            {checkedPassiveVal !== null && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-bold border ${
                  passedPassive
                    ? 'bg-[var(--status-hp-soft)] border-[var(--status-hp)]/60 text-[var(--status-hp)]'
                    : 'bg-[var(--bg-canvas)] border-[var(--border-strong)]/60 text-[var(--fg-secondary)]'
                }`}
              >
                <Icon name="eye" className="w-4 h-4 shrink-0" />
                <span>
                  {checkedPassiveVal} · {passedPassive ? 'Заметил' : 'Мимо'}
                </span>
              </span>
            )}
            {checkedSave && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  checkedSave.prof
                    ? 'bg-[var(--accent-bronze-soft)] border-[var(--accent-bronze)]/60 text-[var(--accent-bronze)]'
                    : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-secondary)]'
                }`}
              >
                Спас {checkedSave.shortRu} {formatSigned(checkedSave.val)}
              </span>
            )}
          </div>
        )}

        {/* COMPACT VITALS STRIP in Inventory / Spells / Stats modes */}
        {viewMode !== 'overview' && (
          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 tabular">
            <div className="flex-1 min-w-0 flex items-center gap-2.5">
              <div className="flex-1 h-2 rounded-full bg-[var(--bg-canvas)] overflow-hidden">
                <div
                  className={`h-full bar-scale ${
                    isDown
                      ? 'bg-[var(--status-danger)]'
                      : isLow
                        ? 'bg-[var(--status-warn)]'
                        : 'bg-[var(--status-hp)]'
                  }`}
                  style={{ transform: `scaleX(${hpRatio})` }}
                />
              </div>
              <div className="text-sm font-extrabold shrink-0">
                <span className={isDown ? 'text-[var(--status-danger)]' : 'text-[var(--fg-primary)]'}>
                  {hero.currentHp}
                </span>
                <span className="text-xs text-[var(--fg-muted)] font-semibold">/{hero.maxHp}</span>
                {hero.tempHp > 0 && <span className="ml-1 text-xs text-[var(--status-arcane)]">+{hero.tempHp}</span>}
              </div>
            </div>
            <div className="inline-flex items-center gap-1 text-sm font-extrabold text-[var(--fg-primary)] shrink-0" title={ac.breakdown}>
              <Icon name="shield" className="w-3.5 h-3.5 text-[var(--accent-bronze)]" />
              <span>{ac.total}</span>
            </div>
          </div>
        )}

        {/* ================================================================
            MODE 1: OVERVIEW (1/4 Hero Portrait + Right AC/Speed/DV + Full-Width HP)
            ================================================================ */}
        {viewMode === 'overview' && (
          <>
            <div className="mt-4 space-y-3 tabular">
              {/* TOP QUADRANT: Left 1/4 Hero Portrait + Right AC & Mobility/Vision */}
              <div className="grid grid-cols-12 gap-3 items-stretch">
                {/* Left (6/12): Large Hero Portrait (~1/4 of card area) */}
                <div className="col-span-6 flex items-stretch">
                  <PortraitCrest
                    crest={hero.portraitCrest}
                    portraitDataUrl={hero.portraitDataUrl}
                    alt={hero.name}
                    className="w-full aspect-square"
                  />
                </div>

                {/* Right (6/12): Compact AC + Speed, Darkvision & Initiative */}
                <div className="col-span-6 flex flex-col justify-between gap-2">
                  <div
                    title={ac.breakdown}
                    className="rounded-xl bg-[var(--bg-canvas)]/75 border border-[var(--border-strong)] px-3 py-2 flex flex-col items-center justify-center text-center"
                  >
                    <div className="inline-flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                        <Icon name="shield" className="w-3.5 h-3.5 text-[var(--accent-bronze)]" />
                        <span>КД</span>
                      </span>
                      <span className="text-2xl font-extrabold leading-none text-[var(--fg-primary)]">
                        {ac.total}
                      </span>
                    </div>
                    {spStats && (
                      <span
                        title="Сложность спасбросков от заклинаний героя"
                        className="text-[11px] font-bold text-[var(--accent-bronze)] mt-1 whitespace-nowrap"
                      >
                        Сл чар {spStats.dc}
                      </span>
                    )}
                  </div>

                  {/* Speed, Darkvision, Initiative & Exhaustion neatly tucked beside portrait */}
                  <div className="space-y-1.5 px-1 text-[13px] text-[var(--fg-secondary)]">
                    <div className="flex items-center gap-1.5">
                      <Icon name="boot" className="w-4 h-4 text-[var(--accent-bronze)] shrink-0" />
                      <strong className="text-[var(--fg-primary)] truncate">{hero.speed} фт</strong>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Icon name="eye" className="w-4 h-4 text-[var(--accent-bronze)] shrink-0" />
                      <strong className="text-[var(--fg-primary)] truncate">
                        {hero.darkvision > 0 ? `ТЗ ${hero.darkvision} фт` : 'Обычное'}
                      </strong>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Icon name="bolt" className="w-3.5 h-3.5 text-[var(--accent-bronze)] shrink-0" />
                      <span className="text-[var(--fg-muted)] text-xs">Иниц</span>
                      <strong className="text-[var(--fg-primary)]">
                        {formatSigned(abilityMod(hero.abilities.dex) + (hero.initiativeBonus || 0))}
                      </strong>
                    </div>
                    {hero.exhaustion > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveHero(
                            { ...hero, exhaustion: Math.max(0, hero.exhaustion - 1) },
                            `снизил Истощение до ${Math.max(0, hero.exhaustion - 1)}`
                          )
                        }
                        title="Клик — снять 1 ступень истощения"
                        className="text-xs font-bold text-[var(--status-warn)] cursor-pointer"
                      >
                        Истощение {hero.exhaustion}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* FULL-WIDTH HP SCOREBOARD BELOW PORTRAIT & AC */}
              <div className="rounded-xl bg-[var(--bg-canvas)]/75 border border-[var(--border-strong)] p-3 flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    <Icon name="heart" className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
                    <span>Хиты</span>
                  </span>
                  <div className="text-2xl font-extrabold leading-none">
                    <span
                      className={
                        isDown
                          ? 'text-[var(--status-danger)]'
                          : isLow
                            ? 'text-[var(--status-warn)]'
                            : 'text-[var(--fg-primary)]'
                      }
                    >
                      {hero.currentHp}
                    </span>
                    <span className="text-sm text-[var(--fg-muted)] font-semibold">/{hero.maxHp}</span>
                    {hero.tempHp > 0 && (
                      <span className="ml-1.5 text-xs font-bold text-[var(--status-arcane)]">+{hero.tempHp}</span>
                    )}
                  </div>
                </div>

                <div className="w-full h-2.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                  <div
                    className={`h-full bar-scale ${
                      isDown
                        ? 'bg-[var(--status-danger)]'
                        : isLow
                          ? 'bg-[var(--status-warn)]'
                          : 'bg-[var(--status-hp)]'
                    }`}
                    style={{ transform: `scaleX(${hpRatio})` }}
                  />
                </div>

                <div className="grid grid-cols-5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-x divide-[var(--border-subtle)] overflow-hidden text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onHeroHpDelta(hero, 5, 'damage', 'bludgeoning')}
                    className="py-1.5 hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    −5
                  </button>
                  <button
                    type="button"
                    onClick={() => onHeroHpDelta(hero, 1, 'damage', 'bludgeoning')}
                    className="py-1.5 hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    −1
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomHpOpen((v) => !v)}
                    title="Точный урон, лечение или временные ХП"
                    className={`py-1.5 font-bold cursor-pointer ${
                      customHpOpen
                        ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                        : 'text-[var(--accent-bronze)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    ±
                  </button>
                  <button
                    type="button"
                    onClick={() => onHeroHpDelta(hero, 1, 'heal')}
                    className="py-1.5 hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={() => onHeroHpDelta(hero, 5, 'heal')}
                    className="py-1.5 hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    +5
                  </button>
                </div>
              </div>

              {/* Inline Exact Damage / Heal / Temp HP Drawer */}
              {customHpOpen && (
                <form
                  onSubmit={handleApplyCustomHp}
                  className="mt-2.5 pt-2.5 border-t border-[var(--border-subtle)] space-y-2 text-xs"
                >
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['damage', 'Урон'],
                        ['heal', 'Хил'],
                        ['temphp', 'Врем.']
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setCustomMode(m)}
                        className={`py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                          customMode === m
                            ? m === 'damage'
                              ? 'bg-[var(--status-danger-soft)] border-[var(--status-danger)] text-[var(--status-danger)]'
                              : m === 'heal'
                                ? 'bg-[var(--status-hp-soft)] border-[var(--status-hp)] text-[var(--status-hp)]'
                                : 'bg-[var(--status-arcane-soft)] border-[var(--status-arcane)] text-[var(--status-arcane)]'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-muted)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      autoFocus
                      aria-label="Точное значение ХП"
                      className="w-16 px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold tabular"
                    />
                    {customMode === 'damage' && (
                      <select
                        value={customDmgType}
                        onChange={(e) => setCustomDmgType(e.target.value as DamageTypeId)}
                        aria-label="Тип урона"
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-secondary)]"
                      >
                        {compendium.damageTypes.map((dt) => (
                          <option key={dt.id} value={dt.id}>
                            {dt.nameRu}
                          </option>
                        ))}
                      </select>
                    )}
                    <button type="submit" className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-[11px] shrink-0">
                      ОК
                    </button>
                  </div>
                </form>
              )}

              {/* Death Saves (when at 0 HP) */}
              {isDown && (
                <div className="mt-2.5 pt-2 border-t border-[var(--status-danger)]/40 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[var(--status-danger)]">Смерть:</span>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center gap-1.5" title="Успехи спасбросков от смерти">
                      <span className="text-[var(--status-hp)] font-bold">У</span>
                      {[0, 1, 2].map((i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => toggleDeathSave('successes', i)}
                          aria-label={`Успех смерти ${i + 1}`}
                          className={`w-2.5 h-2.5 rune-pip border cursor-pointer ${
                            i < hero.deathSaves.successes
                              ? 'bg-[var(--status-hp)] border-[var(--status-hp)]'
                              : 'bg-transparent border-[var(--fg-muted)]'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="inline-flex items-center gap-1.5" title="Провалы спасбросков от смерти">
                      <span className="text-[var(--status-danger)] font-bold">П</span>
                      {[0, 1, 2].map((i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => toggleDeathSave('failures', i)}
                          aria-label={`Провал смерти ${i + 1}`}
                          className={`w-2.5 h-2.5 rune-pip border cursor-pointer ${
                            i < hero.deathSaves.failures
                              ? 'bg-[var(--status-danger)] border-[var(--status-danger)]'
                              : 'bg-transparent border-[var(--fg-muted)]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Key Class Resources (Spell Slots moved to "Бой и магия" for a cleaner Summary) */}
            {hero.resources.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] space-y-2 text-[13px]">
                {hero.resources.slice(0, 3).map((res, rIdx) => (
                  <div key={res.id} className="flex items-center justify-between gap-2 tabular text-xs">
                    <span className="text-[var(--fg-secondary)] truncate">{res.nameRu}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextRes = hero.resources.map((r, i) =>
                          i === rIdx ? { ...r, current: r.current > 0 ? r.current - 1 : r.max } : r
                        );
                        onSaveHero({ ...hero, resources: nextRes });
                      }}
                      className="text-[13px] font-bold text-[var(--accent-bronze)] cursor-pointer shrink-0"
                    >
                      {res.current}/{res.max}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Resistances + Concentration + Conditions (grouped without divider spam) */}
            <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
              {hero.resistances.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {hero.resistances.map((r) => {
                    const dt = compendium.damageTypes.find((d) => d.id === r);
                    return <DamageRuneBadge key={r} type={r} label={dt?.shortRu || dt?.nameRu || r} />;
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {hero.concentrationSpell ? (
                  <button
                    type="button"
                    onClick={() =>
                      onSaveHero({ ...hero, concentrationSpell: null }, 'снимает Концентрацию')
                    }
                    title="Снять Концентрацию"
                    className="status-pennant status-pennant-warn max-w-full cursor-pointer"
                  >
                    <Icon name="focus" className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{hero.concentrationSpell} ×</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConcOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-semibold cursor-pointer ${
                      concOpen
                        ? 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                    }`}
                  >
                    <Icon name="focus" className="w-3.5 h-3.5" />
                    <span>+ Концентр.</span>
                  </button>
                )}

                {hero.conditions.map((cSlug) => {
                  const cDef = compendium.conditions.find((c) => c.slug === cSlug);
                  return (
                    <button
                      key={cSlug}
                      type="button"
                      title={DM_CONDITION_SHORT[cSlug] || cDef?.description || 'Снять состояние'}
                      onClick={() =>
                        onSaveHero({
                          ...hero,
                          conditions: hero.conditions.filter((x) => x !== cSlug)
                        })
                      }
                      style={resolveConditionStyle(cSlug)}
                      className="status-pennant status-pennant-cond cursor-pointer"
                    >
                      {cDef?.nameRu || cSlug} ×
                    </button>
                  );
                })}

                <select
                  value=""
                  aria-label={`Добавить состояние для ${hero.name}`}
                  onChange={(e) => {
                    const slug = e.target.value;
                    if (!slug || hero.conditions.includes(slug)) return;
                    const cDef = compendium.conditions.find((c) => c.slug === slug);
                    onSaveHero(
                      { ...hero, conditions: [...hero.conditions, slug] },
                      `получает статус «${cDef?.nameRu || slug}»`
                    );
                  }}
                  className="px-2 py-1 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                >
                  <option value="">+ Статус</option>
                  {compendium.conditions.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.nameRu}
                    </option>
                  ))}
                </select>
              </div>

              {/* Inline Concentration Picker */}
              {concOpen && !hero.concentrationSpell && (
                <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 text-xs">
                  {heroConcSpells.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {heroConcSpells.map((sp) => (
                        <button
                          key={sp.slug}
                          type="button"
                          onClick={() => handleSetConcentration(sp.nameRu)}
                          className="px-2 py-0.5 rounded-md bg-[var(--status-warn-soft)] border border-[var(--status-warn)]/40 text-[var(--status-warn)] text-[11px] font-semibold cursor-pointer"
                        >
                          {sp.nameRu}
                        </button>
                      ))}
                    </div>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSetConcentration(concInput);
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={concInput}
                      onChange={(e) => setConcInput(e.target.value)}
                      placeholder="Заклинание концентрации..."
                      autoFocus
                      className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
                    />
                    <button
                      type="submit"
                      disabled={!concInput.trim()}
                      className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-[11px] shrink-0"
                    >
                      ОК
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Collapsible Story & Roleplay Drawer inside Summary (1 clean row when closed) */}
            <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] text-xs">
              <button
                type="button"
                onClick={() => setStoryOpen((v) => !v)}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer group"
              >
                <span className="text-[var(--fg-secondary)] truncate">
                  <strong className="text-[var(--fg-primary)] font-semibold">{bg?.nameRu || hero.backgroundSlug}</strong>
                  {alignMeta && (
                    <>
                      <span className="mx-1.5 text-[var(--fg-muted)]">·</span>
                      <span>{alignMeta.nameRu}</span>
                    </>
                  )}
                </span>
                <span className="text-[11px] font-bold text-[var(--accent-bronze)] shrink-0 group-hover:underline">
                  {storyOpen ? 'Свернуть ▴' : 'История ▾'}
                </span>
              </button>

              {storyOpen && (
                <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] max-h-[280px] overflow-y-auto space-y-2.5 pr-0.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                        История героя
                      </span>
                      {!editingBackstory && (
                        <button
                          type="button"
                          onClick={() => {
                            setBackstoryDraft(hero.notes?.backstory || '');
                            setEditingBackstory(true);
                          }}
                          className="text-[11px] font-semibold text-[var(--accent-bronze)] hover:underline cursor-pointer"
                        >
                          {hero.notes?.backstory ? 'Изменить' : '+ Добавить'}
                        </button>
                      )}
                    </div>

                    {editingBackstory ? (
                      <div className="space-y-1.5">
                        <textarea
                          value={backstoryDraft}
                          onChange={(e) => setBackstoryDraft(e.target.value)}
                          rows={3}
                          autoFocus
                          placeholder="Сюжетная предыстория героя, цели, враги, зацепки..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs text-[var(--fg-primary)] leading-relaxed resize-y"
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingBackstory(false)}
                            className="px-2 py-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                          >
                            Отмена
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSaveHero(
                                { ...hero, notes: { ...hero.notes, backstory: backstoryDraft.trim() } },
                                'обновлена история героя'
                              );
                              setEditingBackstory(false);
                            }}
                            className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-[11px]"
                          >
                            Сохранить
                          </button>
                        </div>
                      </div>
                    ) : hero.notes?.backstory ? (
                      <p className="text-xs text-[var(--fg-primary)] leading-relaxed whitespace-pre-line">
                        {hero.notes.backstory}
                      </p>
                    ) : (
                      <p className="text-xs text-[var(--fg-muted)] italic">
                        Пока не заполнена — нажми «+ Добавить» или заполни в листе.
                      </p>
                    )}
                  </div>

                  {hero.appearance &&
                    Object.values(hero.appearance).some((v) => Boolean(v && v.trim())) && (
                      <div className="pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--fg-secondary)]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] block mb-0.5">
                          Внешность
                        </span>
                        {[
                          hero.appearance.age && `Возраст: ${hero.appearance.age}`,
                          hero.appearance.height && `Рост: ${hero.appearance.height}`,
                          hero.appearance.weight && `Вес: ${hero.appearance.weight}`,
                          hero.appearance.eyes && `Глаза: ${hero.appearance.eyes}`,
                          hero.appearance.hair && `Волосы: ${hero.appearance.hair}`
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}

                  {hero.notes?.personality && (
                    <div className="pt-2 border-t border-[var(--border-subtle)]">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Характер</div>
                      <p className="mt-0.5 text-xs text-[var(--fg-secondary)] leading-relaxed">{hero.notes.personality}</p>
                    </div>
                  )}
                  {hero.notes?.ideals && (
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Идеалы</div>
                      <p className="mt-0.5 text-xs text-[var(--fg-secondary)] leading-relaxed">{hero.notes.ideals}</p>
                    </div>
                  )}
                  {hero.notes?.bonds && (
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Привязанности</div>
                      <p className="mt-0.5 text-xs text-[var(--fg-secondary)] leading-relaxed">{hero.notes.bonds}</p>
                    </div>
                  )}
                  {hero.notes?.flaws && (
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Слабости</div>
                      <p className="mt-0.5 text-xs text-[var(--fg-secondary)] leading-relaxed">{hero.notes.flaws}</p>
                    </div>
                  )}
                  {hero.notes?.sessionNotes && (
                    <div className="pt-2 border-t border-[var(--border-subtle)]">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Заметки игрока</div>
                      <p className="mt-0.5 text-xs text-[var(--fg-secondary)] italic leading-relaxed">
                        «{hero.notes.sessionNotes}»
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================
            MODE 2: INVENTORY (Синхронный рюкзак всей партии как в BG3!)
            ================================================================ */}
        {viewMode === 'inventory' && (
          <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
            {/* Coins & Carry Weight + Inline Coin Adjuster */}
            <div className="space-y-2 tabular">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                  {hero.coins.pp > 0 && <span className="text-[var(--fg-primary)]">{hero.coins.pp} ПМ</span>}
                  <span className="text-[var(--accent-bronze)]">{hero.coins.gp} ЗМ</span>
                  {hero.coins.sp > 0 && <span className="text-[var(--fg-secondary)]">{hero.coins.sp} СМ</span>}
                  {hero.coins.cp > 0 && <span className="text-[var(--fg-muted)]">{hero.coins.cp} ММ</span>}
                </div>
                <div className="inline-flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCoinsOpen((v) => !v)}
                    className={`px-1.5 py-0.5 rounded border text-[11px] font-bold cursor-pointer ${
                      coinsOpen
                        ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--accent-bronze)]'
                    }`}
                  >
                    ± Монеты
                  </button>
                  <span
                    className={`text-[11px] ${
                      totalWeight > maxCarry ? 'text-[var(--status-danger)] font-bold' : 'text-[var(--fg-muted)]'
                    }`}
                  >
                    {Math.round(totalWeight)}/{maxCarry}
                  </span>
                </div>
              </div>

              {coinsOpen && (
                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="number"
                    min={1}
                    max={99999}
                    value={coinAmount}
                    onChange={(e) => setCoinAmount(e.target.value)}
                    aria-label="Количество монет"
                    className="w-16 px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold tabular"
                  />
                  <select
                    value={coinType}
                    onChange={(e) => setCoinType(e.target.value as 'gp' | 'sp' | 'cp' | 'pp')}
                    aria-label="Тип монет"
                    className="px-1.5 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-semibold"
                  >
                    <option value="gp">ЗМ</option>
                    <option value="sp">СМ</option>
                    <option value="cp">ММ</option>
                    <option value="pp">ПМ</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAdjustCoins(1)}
                    className="px-2 py-1 rounded-lg bg-[var(--status-hp-soft)] border border-[var(--status-hp)]/40 text-[var(--status-hp)] text-xs font-bold cursor-pointer"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjustCoins(-1)}
                    className="px-2 py-1 rounded-lg bg-[var(--status-danger-soft)] border border-[var(--status-danger)]/40 text-[var(--status-danger)] text-xs font-bold cursor-pointer"
                  >
                    −
                  </button>
                </div>
              )}
            </div>

            {/* Backpack Items List */}
            <div className="max-h-[300px] overflow-y-auto divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] pr-0.5">
              {hero.inventory.length === 0 ? (
                <div className="py-4 text-center text-[11px] text-[var(--fg-muted)]">Рюкзак пуст</div>
              ) : (
                hero.inventory.map((it) => {
                  const potionKind = detectPotionKind(it.nameRu);
                  return (
                    <div key={it.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {potionKind && <PotionGlyph kind={potionKind} className="w-5 h-5" />}
                        <span className="text-[13px] text-[var(--fg-primary)] truncate" title={it.nameRu}>
                          {it.nameRu}
                        </span>
                      </div>
                      <div className="inline-flex items-center gap-1 shrink-0 tabular">
                        <button
                          type="button"
                          onClick={() => handleItemQty(it.id, -1)}
                          aria-label={`Уменьшить ${it.nameRu}`}
                          className="w-5 h-5 rounded bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs leading-none cursor-pointer"
                        >
                          −
                        </button>
                        <span className="min-w-[1.4rem] text-center text-xs font-bold text-[var(--fg-secondary)]">
                          {it.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleItemQty(it.id, 1)}
                          aria-label={`Увеличить ${it.nameRu}`}
                          className="w-5 h-5 rounded bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs leading-none cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Drop Loot Input */}
            <form onSubmit={handleAddItem} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="+ Выдать лут..."
                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-primary)]"
              />
              <button
                type="submit"
                disabled={!newItemName.trim()}
                className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[11px] font-semibold text-[var(--fg-primary)] disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
            </form>
          </div>
        )}

        {/* ================================================================
            MODE 5: COMBAT & MAGIC (Оружие/атаки + ячейки и заклинания)
            ================================================================ */}
        {viewMode === 'spells' && (
          <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] space-y-3 text-xs">
            {/* Weapon Attacks with Elemental Wash */}
            {hero.attacks.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Оружие и атаки
                </div>
                {hero.attacks.map((atk) => {
                  const mod = abilityMod(hero.abilities[atk.ability]) + atk.magicBonus;
                  const hit = mod + (atk.proficient ? pb : 0);
                  const elemStyle = resolveElementRowStyle(atk.damageType);
                  return (
                    <div
                      key={atk.id}
                      style={elemStyle}
                      className={`py-1.5 px-2.5 rounded-lg border border-[var(--border-subtle)]/70 flex items-center justify-between gap-2 tabular ${
                        elemStyle ? 'elem-row-grad' : 'bg-[var(--bg-canvas)]/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <DamageTypeIcon type={atk.damageType} className="w-3.5 h-3.5" />
                        <span className="text-xs font-semibold text-[var(--fg-primary)] truncate">
                          {atk.nameRu}
                        </span>
                      </span>
                      <span className="text-xs font-bold text-[var(--accent-bronze)] shrink-0">
                        {formatSigned(hit)} · {atk.damageDice}
                        {mod !== 0 ? formatSigned(mod) : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Magic Section */}
            {heroSpellGroups.length === 0 && hero.spellSlots.length === 0 ? (
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                <div className="text-[11px] text-[var(--fg-muted)]">Не владеет заклинаниями</div>
                {hero.resources.length > 0 && (
                  <div className="space-y-1.5">
                    {hero.resources.map((res, rIdx) => (
                      <div key={res.id} className="flex items-center justify-between gap-2 tabular">
                        <span className="text-[var(--fg-secondary)] truncate">{res.nameRu}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextRes = hero.resources.map((r, i) =>
                              i === rIdx ? { ...r, current: r.current > 0 ? r.current - 1 : r.max } : r
                            );
                            onSaveHero({ ...hero, resources: nextRes });
                          }}
                          className="font-bold text-[var(--accent-bronze)] cursor-pointer"
                        >
                          {res.current}/{res.max}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className={hero.attacks.length > 0 ? 'pt-2.5 border-t border-[var(--border-subtle)] space-y-2.5' : 'space-y-2.5'}>
                {/* Spell DC / Attack + Interactive .rune-pip Slots */}
                {spStats && (
                  <div className="flex items-center justify-between text-xs tabular text-[var(--fg-secondary)]">
                    <span>
                      Сл чар <strong className="text-[var(--fg-primary)]">{spStats.dc}</strong>
                    </span>
                    <span>
                      Атака <strong className="text-[var(--accent-bronze)]">{formatSigned(spStats.attackBonus)}</strong>
                    </span>
                    {hero.concentrationSpell && (
                      <button
                        type="button"
                        onClick={() => onSaveHero({ ...hero, concentrationSpell: null }, 'снимает Концентрацию')}
                        title={`Снять: ${hero.concentrationSpell}`}
                        className="inline-flex items-center gap-0.5 text-[var(--status-warn)] font-bold truncate max-w-[110px] cursor-pointer"
                      >
                        <Icon name="focus" className="w-3 h-3 shrink-0" />
                        <span className="truncate">{hero.concentrationSpell}</span>
                      </button>
                    )}
                  </div>
                )}

                {hero.spellSlots.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    {hero.spellSlots.map((slot, sIdx) => {
                      const avail = slot.max - slot.used;
                      return (
                        <div key={slot.level} className="inline-flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-[var(--fg-muted)] tabular">{slot.level}кр</span>
                          {Array.from({ length: slot.max }, (_, pIdx) => {
                            const filled = pIdx < avail;
                            return (
                              <button
                                key={pIdx}
                                type="button"
                                aria-label={`Ячейка ${slot.level} круга`}
                                onClick={() => {
                                  const nextSlots = hero.spellSlots.map((s, i) =>
                                    i === sIdx
                                      ? { ...s, used: filled ? Math.min(s.max, s.used + 1) : Math.max(0, s.used - 1) }
                                      : s
                                  );
                                  onSaveHero({ ...hero, spellSlots: nextSlots });
                                }}
                                className={`w-3 h-3 rune-pip border cursor-pointer ${
                                  filled
                                    ? 'bg-[var(--status-arcane)] border-[var(--status-arcane)]'
                                    : 'bg-transparent border-[var(--fg-muted)]'
                                }`}
                              />
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Grouped Spells List with Elemental Wash */}
                <div className="max-h-[260px] overflow-y-auto space-y-2.5 border-t border-[var(--border-subtle)] pt-2 pr-0.5">
                  {heroSpellGroups.map((grp) => (
                    <div key={grp.level}>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1">
                        {grp.label}
                      </div>
                      <div className="space-y-1">
                        {grp.items.map((sp) => {
                          const dmgType = resolveSpellDamageType(sp);
                          const elemStyle = resolveElementRowStyle(dmgType);
                          const isConcActive = hero.concentrationSpell === sp.nameRu;
                          return (
                            <div
                              key={sp.slug}
                              style={elemStyle}
                              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)]/70 ${
                                elemStyle ? 'elem-row-grad' : 'bg-[var(--bg-canvas)]/60'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => onInspectSpell(sp)}
                                className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                {dmgType && <DamageTypeIcon type={dmgType} className="w-4 h-4" />}
                                <span className="text-[13px] font-semibold text-[var(--fg-primary)] truncate">
                                  {sp.nameRu}
                                </span>
                              </button>

                              <div className="inline-flex items-center gap-1 shrink-0">
                                {sp.concentration && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSaveHero(
                                        { ...hero, concentrationSpell: isConcActive ? null : sp.nameRu },
                                        isConcActive
                                          ? `снимает Концентрацию с «${sp.nameRu}»`
                                          : `концентрируется на «${sp.nameRu}»`
                                      )
                                    }
                                    title={isConcActive ? 'Снять концентрацию' : 'Включить концентрацию'}
                                    className={`px-1 rounded text-[11px] font-bold cursor-pointer ${
                                      isConcActive
                                        ? 'bg-[var(--status-warn)] text-[var(--accent-ink)]'
                                        : 'text-[var(--status-warn)] opacity-75 hover:opacity-100'
                                    }`}
                                  >
                                    К
                                  </button>
                                )}
                                <span className="text-[11px] text-[var(--fg-muted)] tabular">
                                  {sp.actionType === 'bonus'
                                    ? 'БД'
                                    : sp.actionType === 'reaction'
                                      ? 'Р'
                                      : sp.actionType === 'ritual_long'
                                        ? 'Рит'
                                        : 'Д'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            MODE 2: STATS & SKILLS (Характеристики, спасброски и навыки)
            ================================================================ */}
        {viewMode === 'stats' && (
          <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] space-y-3 text-xs">
            {/* 6 Abilities & Saves Grid */}
            <div className="grid grid-cols-3 gap-1.5 tabular">
              {ABILITIES.map((a) => {
                const sc = hero.abilities[a.key];
                const mod = abilityMod(sc);
                const prof = hero.savingThrowProficiencies.includes(a.key);
                const saveVal = mod + (prof ? pb : 0);
                return (
                  <div
                    key={a.key}
                    className="py-1.5 px-2 rounded-lg bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] font-bold text-[var(--fg-muted)]">{a.shortRu}</span>
                      <span className="text-sm font-extrabold text-[var(--fg-primary)]">{formatSigned(mod)}</span>
                    </div>
                    <div className="flex items-baseline justify-between mt-0.5 text-[11px]">
                      <span className="text-[var(--fg-muted)]">{sc}</span>
                      <span className={prof ? 'font-bold text-[var(--accent-bronze)]' : 'text-[var(--fg-muted)]'}>
                        Сп {formatSigned(saveVal)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Proficient & Expertise Skills */}
            {hero.skillProficiencies.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Владения навыками
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 tabular">
                  {SKILLS.filter((s) => hero.skillProficiencies.includes(s.key) || hero.skillExpertise.includes(s.key)).map(
                    (sk) => {
                      const isExp = hero.skillExpertise.includes(sk.key);
                      const bonus = abilityMod(hero.abilities[sk.ability]) + (isExp ? pb * 2 : pb);
                      return (
                        <div key={sk.key} className="flex items-center justify-between gap-1 text-xs">
                          <span className="text-[var(--fg-secondary)] truncate" title={sk.nameRu}>
                            {sk.nameRu.replace(' (Расследование)', '')}
                            {isExp && <span className="ml-1 text-[10px] font-bold text-[var(--accent-bronze)]">×2</span>}
                          </span>
                          <span className="font-bold text-[var(--fg-primary)] shrink-0">{formatSigned(bonus)}</span>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            )}

            {/* Resistances / Immunities / Vulnerabilities */}
            {(hero.resistances.length > 0 || hero.immunities.length > 0 || hero.vulnerabilities.length > 0) && (
              <div className="flex flex-wrap gap-1 pt-2 border-t border-[var(--border-subtle)]">
                {hero.resistances.map((r) => (
                  <DamageRuneBadge
                    key={`r_${r}`}
                    type={r}
                    label={`Сопр: ${compendium.damageTypes.find((d) => d.id === r)?.shortRu || r}`}
                  />
                ))}
                {hero.immunities.map((r) => (
                  <DamageRuneBadge
                    key={`i_${r}`}
                    type={r}
                    label={`Имм: ${compendium.damageTypes.find((d) => d.id === r)?.shortRu || r}`}
                  />
                ))}
                {hero.vulnerabilities.map((r) => (
                  <DamageRuneBadge
                    key={`v_${r}`}
                    type={r}
                    label={`Уязв: ${compendium.damageTypes.find((d) => d.id === r)?.shortRu || r}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            MODE 4: FEATURES & TRAITS (Умения расы, класса, подкласса и черты)
            ================================================================ */}
        {viewMode === 'lore' && (() => {
          const featureItems: { key: string; source: string; title: string; body: string }[] = [];
          const seenTitles = new Set<string>();

          for (let i = 0; i < (hero.traitsAndFeatures || []).length; i++) {
            const tf = hero.traitsAndFeatures[i];
            const norm = tf.title.trim().toLowerCase();
            if (seenTitles.has(norm)) continue;
            seenTitles.add(norm);
            featureItems.push({
              key: `tf_${i}_${tf.title}`,
              source: tf.source || 'Умение',
              title: tf.title,
              body: tf.body
            });
          }

          for (const fSlug of hero.featSlugs || []) {
            const feat = compendium.feats.find((f) => f.slug === fSlug);
            if (!feat) continue;
            const norm = feat.nameRu.trim().toLowerCase();
            if (seenTitles.has(norm)) continue;
            seenTitles.add(norm);
            featureItems.push({
              key: `feat_${fSlug}`,
              source: 'Черта',
              title: feat.nameRu,
              body: feat.summary || ''
            });
          }

          if (bg?.feature) {
            const norm = bg.feature.title.trim().toLowerCase();
            if (!seenTitles.has(norm)) {
              seenTitles.add(norm);
              featureItems.push({
                key: `bg_${bg.slug}`,
                source: bg.nameRu,
                title: bg.feature.title,
                body: bg.feature.body
              });
            }
          }

          return (
            <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                <span className="font-bold uppercase tracking-wider">Умения расы и класса</span>
                <span className="tabular font-semibold">{featureItems.length}</span>
              </div>

              <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-0.5">
                {featureItems.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--fg-muted)]">
                    Умения пока не добавлены
                  </p>
                ) : (
                  featureItems.map((item) => {
                    const isOpen = expandedFeatureKey === item.key;
                    return (
                      <div
                        key={item.key}
                        className="rounded-lg bg-[var(--bg-canvas)]/65 border border-[var(--border-subtle)] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedFeatureKey(isOpen ? null : item.key)}
                          className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-hover)]/60 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[var(--fg-primary)] truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[var(--fg-muted)] truncate">{item.source}</div>
                          </div>
                          <span className="text-xs text-[var(--fg-muted)] shrink-0">{isOpen ? '▴' : '▾'}</span>
                        </button>
                        {isOpen && item.body && (
                          <div className="px-2.5 pb-2.5 pt-1 border-t border-[var(--border-subtle)]/70 text-xs text-[var(--fg-secondary)] leading-relaxed whitespace-pre-line">
                            {item.body}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {(hero.languages.length > 0 || hero.toolProficiencies.length > 0) && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1 text-xs text-[var(--fg-muted)]">
                    {hero.languages.length > 0 && (
                      <div>
                        <strong className="text-[var(--fg-secondary)]">Языки: </strong>
                        {hero.languages.join(', ')}
                      </div>
                    )}
                    {hero.toolProficiencies.length > 0 && (
                      <div>
                        <strong className="text-[var(--fg-secondary)]">Инструменты: </strong>
                        {hero.toolProficiencies.join(', ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* CARD FOOTER ACTION (Full-size standard .btn-chamfer for crisp desktop readability) */}
      <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex justify-end">
        <button
          type="button"
          onClick={() => onOpenSheet(hero.id)}
          aria-label={`Открыть полный лист ${hero.name}`}
          title="Открыть полный лист персонажа"
          className="btn-chamfer btn-chamfer-primary w-full text-[13px]"
        >
          Открыть лист →
        </button>
      </div>
    </article>
  );
};
