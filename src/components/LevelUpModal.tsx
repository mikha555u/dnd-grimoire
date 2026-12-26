import React, { useEffect, useMemo, useState } from 'react';
import { ModalDialog } from './ModalDialog';
import { Icon } from './Icons';
import { ClassFeatureChoicesPanel, hasInteractiveClassChoices } from './ClassFeatureChoicesPanel';
import type {
  AbilityKey,
  CharacterSheet,
  CompendiumData,
  CompendiumSpell,
  LevelHistoryEntry,
  SkillKey
} from '../types/dnd';
import {
  ABILITIES,
  abilityMod,
  applyFeatureChoicesToSheet,
  checkMulticlassPrereq,
  computeSheetResourcesForLevels,
  computeSheetSpellSlots,
  computeSpellLimitsForLevel,
  createLevelSnapshot,
  formatClassLevelsLabelRu,
  formatSigned,
  getEffectiveClassLevels,
  getEffectiveSubclasses,
  getSpellConditionalAvailability,
  getUnlockedSubclassSpellsForClass,
  isAsiLevel,
  isMetaBoilerplateFeature,
  proficiencyBonus,
  rollbackSheetToLevel,
  SKILLS
} from '../engine/rules';

interface LevelUpModalProps {
  open: boolean;
  onClose: () => void;
  hero: CharacterSheet;
  compendium: CompendiumData;
  spells: CompendiumSpell[];
  onSave: (next: CharacterSheet, logMsg?: string) => Promise<void>;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  open,
  onClose,
  hero,
  compendium,
  spells,
  onSave
}) => {
  const currentClassLevels = useMemo(() => getEffectiveClassLevels(hero), [hero]);
  const currentSubclasses = useMemo(() => getEffectiveSubclasses(hero), [hero]);

  const [targetClassSlug, setTargetClassSlug] = useState<string>(hero.classSlug);
  const [showMulticlass, setShowMulticlass] = useState(false);
  const [mcBonusSkill, setMcBonusSkill] = useState<SkillKey | ''>('');

  const [hpMode, setHpMode] = useState<'avg' | 'roll' | 'max' | 'custom'>('avg');
  const [rolledDie, setRolledDie] = useState<number>(5);
  const [customHpGain, setCustomHpGain] = useState<string>('6');

  const [chosenSubclass, setChosenSubclass] = useState<string>('');
  const [pendingFeatureChoices, setPendingFeatureChoices] = useState<Record<string, string[]>>(
    hero.featureChoices || {}
  );

  const [asiMode, setAsiMode] = useState<'plus2' | 'plus1x2' | 'feat'>('plus2');
  const [asiStatA, setAsiStatA] = useState<AbilityKey>('str');
  const [asiStatB, setAsiStatB] = useState<AbilityKey>('con');
  const [featSearch, setFeatSearch] = useState('');
  const [chosenFeatSlug, setChosenFeatSlug] = useState<string>(compendium.feats[0]?.slug || '');
  const [chosenFeatStat, setChosenFeatStat] = useState<AbilityKey | ''>('');

  const [luSpellSearch, setLuSpellSearch] = useState('');
  const [luCircleFilter, setLuCircleFilter] = useState<number | 'all'>('all');
  const [addedCantrips, setAddedCantrips] = useState<string[]>([]);
  const [addedSpells, setAddedSpells] = useState<string[]>([]);
  const [replaceFromSlug, setReplaceFromSlug] = useState<string>('');
  const [replaceToSlug, setReplaceToSlug] = useState<string>('');

  const [rollbackTarget, setRollbackTarget] = useState<number>(Math.max(1, hero.level - 1));

  // Reset step state whenever modal opens or hero advances to a new level
  useEffect(() => {
    if (!open) return;
    const defCls = compendium.classes.find((c) => c.slug === hero.classSlug) || compendium.classes[0];
    const hdAvg = Math.floor((defCls?.hitDie || 8) / 2) + 1;
    const cMod = abilityMod(hero.abilities.con);

    setTargetClassSlug(hero.classSlug);
    setShowMulticlass(false);
    setMcBonusSkill('');
    setHpMode('avg');
    setRolledDie(hdAvg);
    setCustomHpGain(String(Math.max(1, hdAvg + cMod)));

    const subs = compendium.subclasses.filter((s) => s.classSlug === hero.classSlug);
    setChosenSubclass(currentSubclasses[hero.classSlug] || subs[0]?.slug || '');
    setPendingFeatureChoices(JSON.parse(JSON.stringify(hero.featureChoices || {})));

    setAsiMode('plus2');
    setAsiStatA(defCls?.primaryAbilities[0] || 'str');
    setAsiStatB(defCls?.primaryAbilities[1] || 'con');
    setFeatSearch('');
    setChosenFeatSlug(compendium.feats[0]?.slug || '');
    setChosenFeatStat('');

    setLuSpellSearch('');
    setLuCircleFilter('all');
    setAddedCantrips([]);
    setAddedSpells([]);
    setReplaceFromSlug('');
    setReplaceToSlug('');
    setRollbackTarget(Math.max(1, hero.level - 1));
  }, [open, hero.id, hero.level]);

  const targetCls =
    compendium.classes.find((c) => c.slug === targetClassSlug) ||
    compendium.classes.find((c) => c.slug === hero.classSlug) ||
    compendium.classes[0];

  const prevClassLevel = currentClassLevels[targetCls.slug] || 0;
  const nextClassLevel = prevClassLevel + 1;
  const nextTotalLevel = Math.min(20, hero.level + 1);
  const isNewMulticlass = prevClassLevel === 0;

  const subclassesForTarget = useMemo(
    () => compendium.subclasses.filter((sc) => sc.classSlug === targetCls.slug),
    [compendium.subclasses, targetCls.slug]
  );

  // Ensure chosenSubclass belongs to targetCls when switching multiclass target
  useEffect(() => {
    const existing = currentSubclasses[targetCls.slug];
    if (existing) {
      setChosenSubclass(existing);
    } else if (subclassesForTarget.length > 0) {
      setChosenSubclass(subclassesForTarget[0].slug);
    } else {
      setChosenSubclass('');
    }
    setAsiStatA(targetCls.primaryAbilities[0] || 'str');
    setAsiStatB(targetCls.primaryAbilities[1] || 'con');
    setAddedCantrips([]);
    setAddedSpells([]);
    setReplaceFromSlug('');
    setReplaceToSlug('');
  }, [targetCls.slug]);

  const existingSubForTarget = currentSubclasses[targetCls.slug] || null;
  const needsSubclass = nextClassLevel >= targetCls.subclassLevel && !existingSubForTarget;
  const effectiveSubSlug =
    existingSubForTarget || (nextClassLevel >= targetCls.subclassLevel ? chosenSubclass || null : null);
  const activeSubObj = effectiveSubSlug
    ? subclassesForTarget.find((s) => s.slug === effectiveSubSlug) || null
    : null;

  const getsAsi = isAsiLevel(targetCls.slug, nextClassLevel);

  const nextAbilities = useMemo(() => {
    const next = { ...hero.abilities };
    if (getsAsi) {
      if (asiMode === 'plus2') {
        next[asiStatA] = Math.min(20, next[asiStatA] + 2);
      } else if (asiMode === 'plus1x2') {
        next[asiStatA] = Math.min(20, next[asiStatA] + 1);
        next[asiStatB] = Math.min(20, next[asiStatB] + 1);
      } else if (asiMode === 'feat' && chosenFeatSlug) {
        const feat = compendium.feats.find((f) => f.slug === chosenFeatSlug);
        let appliedFixed = false;
        for (const eff of feat?.effects || []) {
          if (eff.kind === 'ability-fixed' && eff.ability && typeof eff.amount === 'number') {
            const k = eff.ability as AbilityKey;
            if (next[k] !== undefined) {
              next[k] = Math.min(20, next[k] + eff.amount);
              appliedFixed = true;
            }
          }
        }
        if (!appliedFixed && chosenFeatStat) {
          next[chosenFeatStat] = Math.min(20, next[chosenFeatStat] + 1);
        }
      }
    }
    return next;
  }, [hero.abilities, getsAsi, asiMode, asiStatA, asiStatB, chosenFeatSlug, chosenFeatStat, compendium.feats]);

  // Accurate HP calculation (Hit Die + CON + Hill Dwarf + Tough + Draconic Resilience + Retroactive CON/Tough!)
  const hitDie = targetCls.hitDie || 8;
  const hitDieAvg = Math.floor(hitDie / 2) + 1;
  const oldConMod = abilityMod(hero.abilities.con);
  const newConMod = abilityMod(nextAbilities.con);
  const retroConHp = (newConMod - oldConMod) * hero.level;

  const raceObj = compendium.races.find((r) => r.slug === hero.raceSlug);
  const subraceObj = hero.subraceCode ? raceObj?.subraces.find((s) => s.code === hero.subraceCode) : null;
  const hillDwarfPerLvl =
    subraceObj?.code?.includes('hill') || subraceObj?.nameRu?.toLowerCase().includes('холмов') ? 1 : 0;
  const isAbyssalTiefling = Boolean(
    subraceObj?.code?.includes('бездн') ||
      subraceObj?.code?.includes('abyss') ||
      subraceObj?.nameRu?.toLowerCase().includes('бездн')
  );
  const abyssalGain = isAbyssalTiefling
    ? Math.max(1, Math.floor(nextTotalLevel / 2)) - Math.max(1, Math.floor(hero.level / 2))
    : 0;
  const hadTough = hero.featSlugs.some((f) => f === 'крепкий' || f === 'tough');
  const takingToughNow =
    !hadTough && getsAsi && asiMode === 'feat' && (chosenFeatSlug === 'крепкий' || chosenFeatSlug === 'tough');
  const toughGain = takingToughNow ? nextTotalLevel * 2 : hadTough ? 2 : 0;
  const draconicPerLvl = targetCls.slug === 'sorcerer' && effectiveSubSlug?.includes('дракон') ? 1 : 0;

  const baseDieValue =
    hpMode === 'avg' ? hitDieAvg : hpMode === 'max' ? hitDie : hpMode === 'roll' ? rolledDie : 0;
  const hpGain =
    hpMode === 'custom'
      ? Math.max(1, Number(customHpGain) || 1)
      : Math.max(1, baseDieValue + newConMod + hillDwarfPerLvl + draconicPerLvl) +
        retroConHp +
        toughGain +
        abyssalGain;

  // Spell progression delta at this class level
  const prevSpellLim = useMemo(
    () =>
      prevClassLevel > 0
        ? computeSpellLimitsForLevel(targetCls, existingSubForTarget, prevClassLevel, hero.abilities)
        : {
            canCast: false,
            spellListClass: targetCls.slug,
            ability: null,
            maxSpellLevel: 0,
            cantripLimit: 0,
            spellLimit: 0,
            modeLabelRu: ''
          },
    [targetCls, existingSubForTarget, prevClassLevel, hero.abilities]
  );

  const nextSpellLim = useMemo(
    () => computeSpellLimitsForLevel(targetCls, effectiveSubSlug, nextClassLevel, nextAbilities),
    [targetCls, effectiveSubSlug, nextClassLevel, nextAbilities]
  );

  const newCantripsQuota = nextSpellLim.canCast
    ? Math.max(0, nextSpellLim.cantripLimit - (prevSpellLim.canCast ? prevSpellLim.cantripLimit : 0))
    : 0;

  const isPreparedCaster =
    targetCls.spellcasting.mode === 'prepared' &&
    effectiveSubSlug !== 'fighter-мистический-рыцарь' &&
    effectiveSubSlug !== 'rogue-мистический-ловкач';

  const newSpellsQuota = nextSpellLim.canCast
    ? isPreparedCaster
      ? Math.max(0, nextSpellLim.spellLimit - hero.knownOrPreparedSpells.length)
      : Math.max(0, nextSpellLim.spellLimit - (prevSpellLim.canCast ? prevSpellLim.spellLimit : 0))
    : 0;

  const canReplaceKnownSpell =
    nextSpellLim.canCast &&
    prevClassLevel >= 1 &&
    !isPreparedCaster &&
    targetCls.spellcasting.mode !== 'spellbook' &&
    hero.knownOrPreparedSpells.length > 0;

  const unlockedFeatures = useMemo(() => {
    const hasSub = Boolean(activeSubObj);
    const classFeats = (targetCls.features || []).filter(
      (f) => f.level === nextClassLevel && !isMetaBoilerplateFeature(f.nameRu, f.body, hasSub)
    );
    const subFeats = (activeSubObj?.features || []).filter(
      (f) => f.level === nextClassLevel && !isMetaBoilerplateFeature(f.nameRu, f.body, true)
    );
    return [
      ...classFeats.map((f) => ({ source: targetCls.nameRu, ...f })),
      ...subFeats.map((f) => ({ source: activeSubObj?.nameRu || 'Архетип', ...f }))
    ];
  }, [targetCls, activeSubObj, nextClassLevel]);

  const newlyGrantedSubclassSpells = useMemo(() => {
    const prevGranted = new Set(
      prevClassLevel > 0
        ? getUnlockedSubclassSpellsForClass(targetCls.slug, activeSubObj, prevClassLevel)
            .filter((x) => x.mode === 'always_prepared')
            .map((x) => x.slug)
        : []
    );
    return getUnlockedSubclassSpellsForClass(targetCls.slug, activeSubObj, nextClassLevel)
      .filter((x) => x.mode === 'always_prepared' && !prevGranted.has(x.slug))
      .map((x) => spells.find((sp) => sp.slug === x.slug)?.nameRu || x.slug);
  }, [targetCls.slug, activeSubObj, prevClassLevel, nextClassLevel, spells]);

  const showInteractiveChoices = hasInteractiveClassChoices(targetCls.slug, effectiveSubSlug, nextClassLevel);

  // Multiclass free skill when dipping into Bard, Ranger, or Rogue
  const mcGrantsOneSkill = isNewMulticlass && ['bard', 'ranger', 'rogue'].includes(targetCls.slug);
  const mcAvailableSkills = (targetCls.skillChoices.pool || []).filter(
    (sk) => !hero.skillProficiencies.includes(sk)
  );

  const handleApplyLevelUp = async (keepOpenForNext: boolean) => {
    if (hero.level >= 20) return;

    const prevSnapshot = createLevelSnapshot(hero);

    const nextClassLevels: Record<string, number> = {
      ...currentClassLevels,
      [targetCls.slug]: nextClassLevel
    };
    const nextSubsByClass: Record<string, string> = { ...currentSubclasses };
    if (effectiveSubSlug) {
      nextSubsByClass[targetCls.slug] = effectiveSubSlug;
    }

    const nextPrimarySub =
      targetCls.slug === hero.classSlug ? effectiveSubSlug : hero.subclassSlug;

    const nextFeats =
      getsAsi && asiMode === 'feat' && chosenFeatSlug && !hero.featSlugs.includes(chosenFeatSlug)
        ? [...hero.featSlugs, chosenFeatSlug]
        : [...hero.featSlugs];

    // Spells update (additions + optional 1-for-1 known replacement)
    const nextCantrips = Array.from(new Set([...hero.cantrips, ...addedCantrips]));
    let workingSpells = [...hero.knownOrPreparedSpells];
    if (canReplaceKnownSpell && replaceFromSlug && replaceToSlug && replaceFromSlug !== replaceToSlug) {
      workingSpells = workingSpells.map((s) => (s === replaceFromSlug ? replaceToSlug : s));
    }
    const nextKnownSpells = Array.from(new Set([...workingSpells, ...addedSpells]));

    // Multiclass proficiencies (armor, weapons, optional 1 skill for Bard/Ranger/Rogue)
    const nextSkills = new Set<SkillKey>(hero.skillProficiencies);
    if (mcGrantsOneSkill && mcBonusSkill) {
      nextSkills.add(mcBonusSkill);
    }
    const nextArmors = new Set<string>(hero.armorProficiencies);
    const nextWeapons = new Set<string>(hero.weaponProficiencies);
    if (isNewMulticlass) {
      for (const ac of targetCls.armorCategories) {
        if (ac !== 'heavy' || targetCls.slug === 'cleric') nextArmors.add(ac);
      }
      for (const wc of targetCls.weaponCategories) nextWeapons.add(wc);
    }

    const nextSlots = computeSheetSpellSlots(nextClassLevels, nextSubsByClass, compendium, hero.spellSlots);
    const nextResources = computeSheetResourcesForLevels(
      nextClassLevels,
      nextSubsByClass,
      nextAbilities,
      hero.resources,
      compendium
    );

    const summaryParts = [`${targetCls.nameRu} ${nextClassLevel}`, `+${hpGain} ХП`];
    if (needsSubclass && activeSubObj) summaryParts.push(activeSubObj.nameRu);
    if (getsAsi) {
      if (asiMode === 'plus2') {
        summaryParts.push(`${ABILITIES.find((a) => a.key === asiStatA)?.shortRu} +2`);
      } else if (asiMode === 'plus1x2') {
        summaryParts.push(
          `${ABILITIES.find((a) => a.key === asiStatA)?.shortRu} +1, ${ABILITIES.find((a) => a.key === asiStatB)?.shortRu} +1`
        );
      } else if (chosenFeatSlug) {
        const fName = compendium.feats.find((f) => f.slug === chosenFeatSlug)?.nameRu || chosenFeatSlug;
        summaryParts.push(`Черта: ${fName}`);
      }
    }
    if (addedCantrips.length + addedSpells.length > 0) {
      summaryParts.push(`+${addedCantrips.length + addedSpells.length} чар`);
    }

    const historyEntry: LevelHistoryEntry = {
      totalLevel: nextTotalLevel,
      classSlug: targetCls.slug,
      classLevel: nextClassLevel,
      hpGain,
      hpMethod: hpMode,
      summaryRu: summaryParts.join(' · '),
      prevSnapshot
    };

    const intermediateSheet: CharacterSheet = {
      ...hero,
      level: nextTotalLevel,
      subclassSlug: nextPrimarySub,
      classLevels: nextClassLevels,
      subclassesByClass: nextSubsByClass,
      abilities: nextAbilities,
      maxHp: hero.maxHp + hpGain,
      currentHp: hero.currentHp + hpGain,
      cantrips: nextCantrips,
      knownOrPreparedSpells: nextKnownSpells,
      spellSlots: nextSlots,
      resources: nextResources,
      featSlugs: nextFeats,
      skillProficiencies: Array.from(nextSkills),
      armorProficiencies: Array.from(nextArmors),
      weaponProficiencies: Array.from(nextWeapons),
      levelHistory: [...(hero.levelHistory || []).filter((e) => e.totalLevel < nextTotalLevel), historyEntry]
    };

    const finalSheet = applyFeatureChoicesToSheet(intermediateSheet, pendingFeatureChoices, compendium);

    await onSave(finalSheet, `повышает уровень до ${nextTotalLevel} (${summaryParts.join(', ')})`);
    if (!keepOpenForNext || nextTotalLevel >= 20) {
      onClose();
    }
  };

  const handleRollback = async () => {
    if (hero.level <= 1) return;
    const reverted = rollbackSheetToLevel(hero, rollbackTarget, compendium);
    await onSave(reverted, `откатывает уровень ${hero.level} → ${reverted.level}`);
    onClose();
  };

  const primaryLeaveCheck = checkMulticlassPrereq(hero.abilities, hero.classSlug);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={
        hero.level >= 20
          ? `Уровень 20 (максимум)`
          : `Повышение уровня: ${hero.level} → ${nextTotalLevel}`
      }
      subtitle={`${formatClassLevelsLabelRu(hero, compendium)} · Мастерство +${proficiencyBonus(hero.level)} → +${proficiencyBonus(nextTotalLevel)}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4 text-xs">
        {/* TOP ROLLBACK & LEVEL HISTORY BAR (Whenever hero.level > 1) */}
        {hero.level > 1 && (
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[var(--fg-primary)]">
                Текущий уровень: {hero.level} ({formatClassLevelsLabelRu(hero, compendium)})
              </span>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Целевой уровень для отката"
                  value={rollbackTarget}
                  onChange={(e) => setRollbackTarget(Number(e.target.value))}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] font-semibold"
                >
                  {Array.from({ length: hero.level - 1 }, (_, i) => hero.level - 1 - i).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      до {lvl}-го уровня
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleRollback}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--status-danger)] text-[var(--status-danger)] font-bold cursor-pointer hover:bg-[var(--status-danger-soft)]"
                >
                  Откатить
                </button>
              </div>
            </div>

            {(hero.levelHistory || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(hero.levelHistory || []).map((h) => (
                  <span
                    key={h.totalLevel}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-secondary)] tabular"
                  >
                    <strong>Ур. {h.totalLevel}:</strong> {h.summaryRu}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {hero.level < 20 && (
          <>
            {/* 1. CLASS SELECTION (Continue Primary / Existing Class OR Multiclass!) */}
            <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm text-[var(--fg-primary)]">
                  1. Класс нового уровня ({targetCls.nameRu} {prevClassLevel} → {nextClassLevel})
                </span>
                <button
                  type="button"
                  onClick={() => setShowMulticlass((v) => !v)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer"
                >
                  {showMulticlass ? 'Скрыть мультикласс' : '+ Мультикласс'}
                </button>
              </div>

              {(showMulticlass || Object.keys(currentClassLevels).length > 1) && (
                <div className="space-y-2 pt-1">
                  {!primaryLeaveCheck.ok && (
                    <div className="text-[11px] text-[var(--status-warn)] font-medium">
                      По PHB для ухода в мультикласс из базового класса обычно требуется {primaryLeaveCheck.reqRu}.
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {compendium.classes.map((c) => {
                      const existingLvl = currentClassLevels[c.slug] || 0;
                      const active = targetCls.slug === c.slug;
                      const check = checkMulticlassPrereq(hero.abilities, c.slug);
                      return (
                        <button
                          key={c.slug}
                          type="button"
                          onClick={() => setTargetClassSlug(c.slug)}
                          className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer inline-flex items-baseline gap-1.5 ${
                            active
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] font-bold'
                              : existingLvl > 0
                                ? 'bg-[var(--bg-elevated)] text-[var(--fg-primary)] border-[var(--border-strong)] font-semibold'
                                : check.ok
                                  ? 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                  : 'bg-[var(--bg-canvas)] text-[var(--fg-muted)] border-[var(--border-subtle)] opacity-70'
                          }`}
                        >
                          <span>
                            {c.nameRu} {existingLvl > 0 ? `(${existingLvl}→${existingLvl + 1})` : '(новый)'}
                          </span>
                          {existingLvl === 0 && !check.ok && (
                            <span className="text-[10px] opacity-80">[{check.reqRu}]</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {mcGrantsOneSkill && mcAvailableSkills.length > 0 && (
                <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--fg-primary)]">
                    Бонусный навык мультикласса ({targetCls.nameRu}):
                  </span>
                  <select
                    value={mcBonusSkill}
                    onChange={(e) => setMcBonusSkill(e.target.value as SkillKey)}
                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-bold"
                  >
                    <option value="">Выберите 1 навык...</option>
                    {mcAvailableSkills.map((sk) => (
                      <option key={sk} value={sk}>
                        {SKILLS.find((s) => s.key === sk)?.nameRu || sk}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* 2. HIT POINTS GAIN */}
            <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-2.5">
              <div className="flex items-baseline justify-between">
                <span className="font-bold text-sm text-[var(--fg-primary)]">
                  2. Прирост хитов (кость d{hitDie})
                </span>
                <span className="font-extrabold text-sm text-[var(--status-hp)] tabular">
                  +{hpGain} ХП ({hero.maxHp} → {hero.maxHp + hpGain})
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setHpMode('avg')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                    hpMode === 'avg'
                      ? 'bg-[var(--bg-elevated)] border-2 border-[var(--fg-primary)] font-bold'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-secondary)]'
                  }`}
                >
                  <div>Среднее (PHB)</div>
                  <div className="text-[11px] text-[var(--fg-muted)] tabular mt-0.5">
                    {hitDieAvg} + ТЕЛ ({formatSigned(newConMod)})
                  </div>
                </button>

                <div
                  onClick={() => setHpMode('roll')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                    hpMode === 'roll'
                      ? 'bg-[var(--bg-elevated)] border-2 border-[var(--fg-primary)] font-bold'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-secondary)]'
                  }`}
                >
                  <div>Живой куб (d{hitDie})</div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)] tabular">
                    <input
                      type="number"
                      min={1}
                      max={hitDie}
                      value={rolledDie}
                      aria-label={`Выпавшее значение на d${hitDie}`}
                      onChange={(e) => {
                        setHpMode('roll');
                        const v = Math.max(1, Math.min(hitDie, Number(e.target.value) || 1));
                        setRolledDie(v);
                      }}
                      className="w-12 px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--fg-primary)] font-bold tabular"
                    />
                    <span>+ ТЕЛ ({formatSigned(newConMod)})</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setHpMode('max')}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                    hpMode === 'max'
                      ? 'bg-[var(--bg-elevated)] border-2 border-[var(--fg-primary)] font-bold'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-secondary)]'
                  }`}
                >
                  <div>Максимум</div>
                  <div className="text-[11px] text-[var(--fg-muted)] tabular mt-0.5">
                    {hitDie} + ТЕЛ ({formatSigned(newConMod)})
                  </div>
                </button>

                <div
                  onClick={() => setHpMode('custom')}
                  className={`p-2.5 rounded-xl border cursor-pointer ${
                    hpMode === 'custom'
                      ? 'bg-[var(--bg-elevated)] border-2 border-[var(--fg-primary)] font-bold'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-secondary)]'
                  }`}
                >
                  <div>Своё</div>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={customHpGain}
                    onChange={(e) => {
                      setHpMode('custom');
                      setCustomHpGain(e.target.value);
                    }}
                    className="mt-1 w-16 px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-strong)] tabular"
                  />
                </div>
              </div>
            </div>

            {/* 3. SUBCLASS SELECTION (When unlocking archetype at this class level!) */}
            {needsSubclass && subclassesForTarget.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-2.5">
                <div className="font-bold text-sm text-[var(--fg-primary)]">
                  3. Выбор архетипа ({targetCls.nameRu}, {nextClassLevel}-й уровень)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {subclassesForTarget.map((sc) => {
                    const active = chosenSubclass === sc.slug;
                    return (
                      <button
                        key={sc.slug}
                        type="button"
                        onClick={() => setChosenSubclass(sc.slug)}
                        className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer inline-flex items-baseline gap-1.5 ${
                          active
                            ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] font-bold'
                            : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold'
                        }`}
                      >
                        <span>{sc.nameRu}</span>
                        <span className="text-[10px] uppercase opacity-75">{sc.source}</span>
                      </button>
                    );
                  })}
                </div>
                {activeSubObj?.description && (
                  <p className="text-[var(--fg-secondary)] leading-relaxed bg-[var(--bg-elevated)] p-2.5 rounded-lg">
                    {activeSubObj.description}
                  </p>
                )}
              </div>
            )}

            {/* 4. INTERACTIVE CLASS FEATURE CHOICES (Fighting Style, Maneuvers, Invocations, Pact Boon, Metamagic, Expertise, Hunter's Prey!) */}
            {showInteractiveChoices && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-bold text-sm text-[var(--fg-primary)]">
                    Выборы специализаций класса ({targetCls.nameRu} · {nextClassLevel} ур.)
                  </span>
                  <span className="text-[11px] text-[var(--fg-muted)]">
                    Бонусы стилей, языки и компетентность сразу применятся к листу
                  </span>
                </div>
                <ClassFeatureChoicesPanel
                  compact
                  classSlug={targetCls.slug}
                  subclassSlug={effectiveSubSlug}
                  level={nextClassLevel}
                  featureChoices={pendingFeatureChoices}
                  proficientSkills={hero.skillProficiencies}
                  knownLanguages={hero.languages}
                  compendium={compendium}
                  onChange={setPendingFeatureChoices}
                />
              </div>
            )}

            {/* 5. ASI OR FEAT (Levels 4, 8, 12, 16, 19 + Fighter 6/14 + Rogue 10) */}
            {getsAsi && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sm text-[var(--fg-primary)]">
                    Повышение характеристик или Черта ({nextClassLevel}-й ур. класса)
                  </span>
                  <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold">
                    {(
                      [
                        ['plus2', '+2 к одной'],
                        ['plus1x2', '+1 к двум'],
                        ['feat', 'Взять черту (105)']
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setAsiMode(m)}
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          asiMode === m
                            ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                            : 'text-[var(--fg-secondary)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {asiMode === 'plus2' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ABILITIES.map((a) => {
                      const active = asiStatA === a.key;
                      return (
                        <button
                          key={a.key}
                          type="button"
                          onClick={() => setAsiStatA(a.key)}
                          className={`px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer tabular ${
                            active
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {a.shortRu}: {hero.abilities[a.key]} → {Math.min(20, hero.abilities[a.key] + 2)}
                        </button>
                      );
                    })}
                  </div>
                )}

                {asiMode === 'plus1x2' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={asiStatA}
                      onChange={(e) => setAsiStatA(e.target.value as AbilityKey)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] font-bold"
                    >
                      {ABILITIES.map((a) => (
                        <option key={a.key} value={a.key}>
                          +1 {a.nameRu} ({hero.abilities[a.key]} → {Math.min(20, hero.abilities[a.key] + 1)})
                        </option>
                      ))}
                    </select>
                    <select
                      value={asiStatB}
                      onChange={(e) => setAsiStatB(e.target.value as AbilityKey)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] font-bold"
                    >
                      {ABILITIES.map((a) => (
                        <option key={a.key} value={a.key}>
                          +1 {a.nameRu} ({hero.abilities[a.key]} → {Math.min(20, hero.abilities[a.key] + 1)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {asiMode === 'feat' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="search"
                        value={featSearch}
                        onChange={(e) => setFeatSearch(e.target.value)}
                        placeholder="Поиск черты (Боевой заклинатель, Меткий стрелок, Крепкий)..."
                        className="px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:outline-none"
                      />
                      <select
                        value={chosenFeatStat}
                        onChange={(e) => setChosenFeatStat((e.target.value || '') as AbilityKey | '')}
                        className="px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-semibold"
                      >
                        <option value="">Если полу-черта даёт +1 на выбор — укажите...</option>
                        {ABILITIES.map((a) => (
                          <option key={a.key} value={a.key}>
                            +1 {a.nameRu} ({hero.abilities[a.key]} → {Math.min(20, hero.abilities[a.key] + 1)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="max-h-40 overflow-y-auto divide-y divide-[var(--border-subtle)] border rounded-lg border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3">
                      {compendium.feats
                        .filter((f) => !featSearch || f.nameRu.toLowerCase().includes(featSearch.toLowerCase()))
                        .slice(0, 50)
                        .map((f) => (
                          <label key={f.slug} className="py-2 flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="radio"
                              name="levelup-feat"
                              checked={chosenFeatSlug === f.slug}
                              onChange={() => setChosenFeatSlug(f.slug)}
                              className="mt-0.5"
                            />
                            <div>
                              <div className="font-bold text-[var(--fg-primary)]">
                                {f.nameRu} <span className="font-normal text-[var(--fg-muted)]">({f.source})</span>
                              </div>
                              {f.summary && <p className="text-[var(--fg-secondary)] mt-0.5">{f.summary}</p>}
                            </div>
                          </label>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 6. NEW SPELLS / CANTRIPS & 1-FOR-1 KNOWN SPELL REPLACEMENT */}
            {nextSpellLim.canCast && (newCantripsQuota > 0 || newSpellsQuota > 0 || canReplaceKnownSpell) && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-bold text-sm text-[var(--fg-primary)]">
                    Заклинания уровня (доступно до {nextSpellLim.maxSpellLevel}-го круга)
                  </span>
                  <div className="flex items-center gap-2 font-bold tabular">
                    {newCantripsQuota > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                        Новые заговоры: {addedCantrips.length} / {newCantripsQuota}
                      </span>
                    )}
                    {newSpellsQuota > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                        Новые заклинания: {addedSpells.length} / {newSpellsQuota}
                      </span>
                    )}
                  </div>
                </div>

                {(newCantripsQuota > 0 || newSpellsQuota > 0) && (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="search"
                        value={luSpellSearch}
                        onChange={(e) => setLuSpellSearch(e.target.value)}
                        placeholder="Поиск нового заклинания..."
                        className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:outline-none"
                      />
                      {nextSpellLim.maxSpellLevel > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() => setLuCircleFilter('all')}
                            className={`px-2 py-1 rounded-lg border font-bold cursor-pointer ${
                              luCircleFilter === 'all'
                                ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]'
                            }`}
                          >
                            Все
                          </button>
                          {Array.from({ length: nextSpellLim.maxSpellLevel }, (_, i) => i + 1).map((cLvl) => (
                            <button
                              key={cLvl}
                              type="button"
                              onClick={() => setLuCircleFilter(cLvl)}
                              className={`px-2 py-1 rounded-lg border font-bold cursor-pointer tabular ${
                                luCircleFilter === cLvl
                                  ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                  : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]'
                              }`}
                            >
                              {cLvl} кр.
                            </button>
                          ))}
                        </>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {newCantripsQuota > 0 && (
                        <div className="max-h-44 overflow-y-auto divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
                          {spells
                            .filter(
                              (sp) =>
                                sp.level === 0 &&
                                sp.classes.includes(nextSpellLim.spellListClass) &&
                                !hero.cantrips.includes(sp.slug) &&
                                (!luSpellSearch || sp.nameRu.toLowerCase().includes(luSpellSearch.toLowerCase()))
                            )
                            .map((sp) => {
                              const picked = addedCantrips.includes(sp.slug);
                              return (
                                <button
                                  key={sp.slug}
                                  type="button"
                                  onClick={() =>
                                    setAddedCantrips((prev) =>
                                      picked
                                        ? prev.filter((x) => x !== sp.slug)
                                        : prev.length < newCantripsQuota
                                          ? [...prev, sp.slug]
                                          : prev
                                    )
                                  }
                                  className="w-full py-1.5 px-1.5 flex items-center justify-between text-left cursor-pointer hover:bg-[var(--bg-elevated)] rounded"
                                >
                                  <span className="font-semibold truncate">{sp.nameRu}</span>
                                  <span className="font-bold ml-2">{picked ? '✓' : '+'}</span>
                                </button>
                              );
                            })}
                        </div>
                      )}

                      {newSpellsQuota > 0 && (
                        <div
                          className={`max-h-44 overflow-y-auto divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 ${
                            newCantripsQuota === 0 ? 'md:col-span-2' : ''
                          }`}
                        >
                          {spells
                            .map((sp) => ({
                              sp,
                              avail: getSpellConditionalAvailability(
                                sp.slug,
                                sp.classes,
                                targetCls,
                                activeSubObj,
                                nextClassLevel,
                                nextSpellLim.spellListClass
                              )
                            }))
                            .filter(
                              ({ sp, avail }) =>
                                sp.level >= 1 &&
                                sp.level <= nextSpellLim.maxSpellLevel &&
                                (luCircleFilter === 'all' || sp.level === luCircleFilter) &&
                                avail.allowed &&
                                !hero.knownOrPreparedSpells.includes(sp.slug) &&
                                (!luSpellSearch || sp.nameRu.toLowerCase().includes(luSpellSearch.toLowerCase()))
                            )
                            .map(({ sp, avail }) => {
                              const picked = addedSpells.includes(sp.slug);
                              return (
                                <button
                                  key={sp.slug}
                                  type="button"
                                  onClick={() =>
                                    setAddedSpells((prev) =>
                                      picked
                                        ? prev.filter((x) => x !== sp.slug)
                                        : prev.length < newSpellsQuota
                                          ? [...prev, sp.slug]
                                          : prev
                                    )
                                  }
                                  className="w-full py-1.5 px-1.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--bg-elevated)] rounded"
                                >
                                  <span className="min-w-0 flex flex-wrap items-center gap-1.5">
                                    <strong className="text-[10px] px-1 py-0.2 rounded bg-[var(--bg-elevated)] tabular">
                                      {sp.level} кр.
                                    </strong>
                                    <span className="font-semibold text-[var(--fg-primary)] truncate">{sp.nameRu}</span>
                                    {avail.conditionBadgeRu && (
                                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[var(--status-arcane-soft)] text-[var(--status-arcane)] font-medium">
                                        {avail.conditionBadgeRu}
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-bold shrink-0">{picked ? '✓' : '+'}</span>
                                </button>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {canReplaceKnownSpell && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                    <select
                      value={replaceFromSlug}
                      onChange={(e) => setReplaceFromSlug(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                    >
                      <option value="">Заменить старое заклинание (опционально)...</option>
                      {hero.knownOrPreparedSpells.map((slug) => {
                        const sp = spells.find((x) => x.slug === slug);
                        return (
                          <option key={slug} value={slug}>
                            Забыть: {sp?.nameRu || slug} ({sp?.level || 1} кр.)
                          </option>
                        );
                      })}
                    </select>
                    {replaceFromSlug && (
                      <select
                        value={replaceToSlug}
                        onChange={(e) => setReplaceToSlug(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] font-semibold"
                      >
                        <option value="">Выберите новое взамен...</option>
                        {spells
                          .filter(
                            (sp) =>
                              sp.level >= 1 &&
                              sp.level <= nextSpellLim.maxSpellLevel &&
                              sp.classes.includes(nextSpellLim.spellListClass) &&
                              !hero.knownOrPreparedSpells.includes(sp.slug) &&
                              !addedSpells.includes(sp.slug)
                          )
                          .map((sp) => (
                            <option key={sp.slug} value={sp.slug}>
                              Взять: {sp.nameRu} ({sp.level} кр.)
                            </option>
                          ))}
                      </select>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 6.5 AUTO-GRANTED SUBCLASS SPELLS NOTICE */}
            {newlyGrantedSubclassSpells.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--status-arcane-soft)]/50 border border-[var(--status-arcane)]/30 text-xs">
                <span className="font-bold text-[var(--status-arcane)]">
                  Заклинания архетипа ({activeSubObj?.nameRu}, всегда подготовлены):{' '}
                </span>
                <span className="font-semibold text-[var(--fg-primary)]">
                  {newlyGrantedSubclassSpells.join(', ')}
                </span>
              </div>
            )}

            {/* 7. PASSIVE UNLOCKED FEATURES PREVIEW */}
            {unlockedFeatures.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-bold text-xs uppercase tracking-wider text-[var(--fg-muted)]">
                  Новые умения на этом уровне ({unlockedFeatures.length})
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {unlockedFeatures.map((f, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      <div className="font-bold text-[var(--fg-primary)]">
                        {f.nameRu} <span className="font-normal text-[var(--fg-muted)]">({f.source})</span>
                      </div>
                      <p className="text-[var(--fg-secondary)] mt-0.5 leading-relaxed line-clamp-2">{f.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FOOTER ACTIONS */}
            <div className="pt-3.5 border-t border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onClose}
                className="btn-chamfer btn-chamfer-sm text-xs"
              >
                Отмена
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {nextTotalLevel < 20 && (
                  <button
                    type="button"
                    onClick={() => handleApplyLevelUp(true)}
                    className="btn-chamfer btn-chamfer-sm text-xs"
                    title="Применить этот уровень и сразу перейти к следующему уровню не закрывая окно"
                  >
                    Применить ({nextTotalLevel} ур.) и дальше →
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleApplyLevelUp(false)}
                  className="btn-chamfer btn-chamfer-primary text-xs"
                >
                  <Icon name="check" className="w-3.5 h-3.5" />
                  Поднять до {nextTotalLevel}-го уровня
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </ModalDialog>
  );
};
