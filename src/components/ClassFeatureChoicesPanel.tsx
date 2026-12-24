import React, { useState } from 'react';
import { SKILLS } from '../engine/rules';
import type { CompendiumData, SkillKey } from '../types/dnd';

interface ClassFeatureChoicesPanelProps {
  classSlug: string;
  subclassSlug: string | null;
  level: number;
  featureChoices: Record<string, string[]>;
  proficientSkills: SkillKey[];
  knownLanguages: string[];
  compendium: CompendiumData;
  onChange: (nextChoices: Record<string, string[]>) => void;
  compact?: boolean;
  hideExpertise?: boolean;
}

const WARLOCK_INVOCATION_COUNTS = [0, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8];

export function hasInteractiveClassChoices(
  classSlug: string,
  subclassSlug: string | null,
  level: number,
  options?: { hideExpertise?: boolean }
): boolean {
  if (classSlug === 'ranger') return true;
  if (classSlug === 'fighter') return true;
  if (classSlug === 'rogue' && !options?.hideExpertise) return true;
  if (classSlug === 'paladin' && level >= 2) return true;
  if (classSlug === 'warlock' && level >= 2) return true;
  if (classSlug === 'artificer' && level >= 2) return true;
  if (classSlug === 'bard' && level >= 3 && !options?.hideExpertise) return true;
  if (classSlug === 'sorcerer' && level >= 3) return true;
  if (subclassSlug === 'fighter-мастер-боевых-искусств' && level >= 3) return true;
  if (subclassSlug === 'ranger-охотник' && level >= 3) return true;
  return false;
}

export function validateClassFeatureChoices(
  classSlug: string,
  subclassSlug: string | null,
  level: number,
  featureChoices: Record<string, string[]> = {},
  options?: { hideExpertise?: boolean }
): { ok: boolean; reason: string } {
  // 1. Fighting Style (Fighter 1+, Paladin 2+, Ranger 2+)
  const needsFightingStyle =
    classSlug === 'fighter' ||
    (classSlug === 'paladin' && level >= 2) ||
    (classSlug === 'ranger' && level >= 2);
  if (needsFightingStyle) {
    const fsLimit = classSlug === 'fighter' && subclassSlug === 'fighter-чемпион' && level >= 10 ? 2 : 1;
    const pickedFs = (featureChoices.fighting_style || []).filter(Boolean);
    if (pickedFs.length < fsLimit) {
      return {
        ok: false,
        reason: fsLimit > 1 ? `Выберите боевой стиль (${pickedFs.length}/${fsLimit})` : 'Выберите боевой стиль'
      };
    }
  }

  // 2. Ranger 1+ (Favored Enemy / Foe + Natural / Deft Explorer + Hunter's Prey)
  if (classSlug === 'ranger') {
    const favoredTrack = (featureChoices.ranger_favored_track || ['enemy'])[0];
    if (favoredTrack === 'enemy') {
      const enemyLim = level >= 14 ? 3 : level >= 6 ? 2 : 1;
      const pickedEnemies = (featureChoices.ranger_favored_enemies || []).slice(0, enemyLim).filter(Boolean);
      if (pickedEnemies.length < enemyLim) {
        return {
          ok: false,
          reason:
            enemyLim > 1
              ? `Выберите избранного врага (${pickedEnemies.length}/${enemyLim})`
              : 'Выберите избранного врага'
        };
      }
    }

    const explorerTrack = (featureChoices.ranger_explorer_track || ['terrain'])[0];
    if (explorerTrack === 'terrain') {
      const terrLim = level >= 10 ? 3 : level >= 6 ? 2 : 1;
      const pickedTerr = (featureChoices.ranger_terrains || []).slice(0, terrLim).filter(Boolean);
      if (pickedTerr.length < terrLim) {
        return {
          ok: false,
          reason:
            terrLim > 1
              ? `Выберите любимую местность (${pickedTerr.length}/${terrLim})`
              : 'Выберите любимую местность'
        };
      }
    } else if (explorerTrack === 'deft') {
      const deftSkill = (featureChoices.ranger_deft_skill || [])[0] || '';
      if (!deftSkill) {
        return { ok: false, reason: 'Выберите навык компетентности (Искусный исследователь)' };
      }
      const deftLangs = (featureChoices.ranger_deft_langs || []).slice(0, 2).filter(Boolean);
      if (deftLangs.length < 2) {
        return { ok: false, reason: `Выберите языки исследователя (${deftLangs.length}/2)` };
      }
    }

    if (subclassSlug === 'ranger-охотник' && level >= 3 && !(featureChoices.hunters_prey || [])[0]) {
      return { ok: false, reason: 'Выберите умение «Добыча охотника»' };
    }
  }

  // 3. Expertise (Rogue 1/6, Bard 3/10) when not delegated to Skills step
  if (!options?.hideExpertise && (classSlug === 'rogue' || (classSlug === 'bard' && level >= 3))) {
    const expLim = classSlug === 'rogue' ? (level >= 6 ? 4 : 2) : level >= 10 ? 4 : 2;
    const pickedExp = (featureChoices.expertise || []).slice(0, expLim).filter(Boolean);
    if (pickedExp.length < expLim) {
      return { ok: false, reason: `Компетентность ×2 (${pickedExp.length}/${expLim})` };
    }
  }

  // 4. Battle Master Maneuvers (3+)
  if (subclassSlug === 'fighter-мастер-боевых-искусств' && level >= 3) {
    const manLim = level >= 15 ? 9 : level >= 10 ? 7 : level >= 7 ? 5 : 3;
    const pickedMan = (featureChoices.maneuvers || []).slice(0, manLim).filter(Boolean);
    if (pickedMan.length < manLim) {
      return { ok: false, reason: `Боевые приёмы (${pickedMan.length}/${manLim})` };
    }
  }

  // 5. Warlock Pact Boon (3+) & Invocations (2+)
  if (classSlug === 'warlock') {
    if (level >= 3 && !(featureChoices.pact_boon || [])[0]) {
      return { ok: false, reason: 'Выберите предмет договора' };
    }
    if (level >= 2) {
      const invLim = WARLOCK_INVOCATION_COUNTS[Math.min(19, Math.max(0, level - 1))] || 2;
      const pickedInv = (featureChoices.invocations || []).slice(0, invLim).filter(Boolean);
      if (pickedInv.length < invLim) {
        return { ok: false, reason: `Таинственные воззвания (${pickedInv.length}/${invLim})` };
      }
    }
  }

  // 6. Sorcerer Metamagic (3+)
  if (classSlug === 'sorcerer' && level >= 3) {
    const mmLim = level >= 17 ? 4 : level >= 10 ? 3 : 2;
    const pickedMm = (featureChoices.metamagic || []).slice(0, mmLim).filter(Boolean);
    if (pickedMm.length < mmLim) {
      return { ok: false, reason: `Метамагия (${pickedMm.length}/${mmLim})` };
    }
  }

  // 7. Artificer Infusions (2+)
  if (classSlug === 'artificer' && level >= 2) {
    const infLim = level >= 18 ? 12 : level >= 14 ? 10 : level >= 10 ? 8 : level >= 6 ? 6 : 4;
    const pickedInf = (featureChoices.infusions || []).slice(0, infLim).filter(Boolean);
    if (pickedInf.length < infLim) {
      return { ok: false, reason: `Инфузии изобретателя (${pickedInf.length}/${infLim})` };
    }
  }

  return { ok: true, reason: '' };
}

export const ClassFeatureChoicesPanel: React.FC<ClassFeatureChoicesPanelProps> = ({
  classSlug,
  subclassSlug,
  level,
  featureChoices,
  proficientSkills,
  knownLanguages,
  compendium,
  onChange,
  compact = false,
  hideExpertise = false
}) => {
  const [invSearch, setInvSearch] = useState('');
  const [maneuverSearch, setManeuverSearch] = useState('');

  const pools = compendium.featurePools;
  if (!pools || !hasInteractiveClassChoices(classSlug, subclassSlug, level, { hideExpertise })) {
    return null;
  }

  const allLangNames = Array.from(
    new Set([
      'Драконий',
      'Эльфийский',
      'Дварфийский',
      'Великаний',
      'Гоблинский',
      'Орочий',
      'Гномий',
      'Полуросликов',
      'Сильван',
      'Подземный',
      'Инфернальный',
      'Бездны',
      'Небесный',
      'Первичный',
      'Глубинная речь',
      ...compendium.languages.map((l) => l.nameRu)
    ])
  );

  const setKey = (key: string, values: string[], extraPatch?: Record<string, string[]>) => {
    onChange({
      ...featureChoices,
      [key]: values,
      ...(extraPatch || {})
    });
  };

  const toggleMulti = (key: string, slug: string, limit: number) => {
    const curr = featureChoices[key] || [];
    if (curr.includes(slug)) {
      setKey(
        key,
        curr.filter((x) => x !== slug)
      );
      return;
    }
    if (limit === 1) {
      setKey(key, [slug]);
      return;
    }
    if (curr.length >= limit) {
      setKey(key, [...curr.slice(1), slug]);
    } else {
      setKey(key, [...curr, slug]);
    }
  };

  // Fighting Style block (Fighter lvl 1+, Paladin lvl 2+, Ranger lvl 2+)
  const showFightingStyle =
    classSlug === 'fighter' ||
    (classSlug === 'paladin' && level >= 2) ||
    (classSlug === 'ranger' && level >= 2);
  const fightingStyleLimit =
    classSlug === 'fighter' && subclassSlug === 'fighter-чемпион' && level >= 10 ? 2 : 1;
  const availableStyles = (pools.fightingStyles || []).filter((fs) => fs.classes.includes(classSlug));
  const chosenStyles = featureChoices.fighting_style || [];

  // Ranger Favored Enemy / Favored Foe
  const isRanger = classSlug === 'ranger';
  const favoredTrack = (featureChoices.ranger_favored_track || ['enemy'])[0]; // 'enemy' | 'foe'
  const favoredEnemyLimit = level >= 14 ? 3 : level >= 6 ? 2 : 1;
  const chosenEnemies = (featureChoices.ranger_favored_enemies || []).slice(0, favoredEnemyLimit);
  const chosenEnemyLangs = featureChoices.ranger_favored_langs || [];

  // Ranger Natural Explorer / Deft Explorer
  const explorerTrack = (featureChoices.ranger_explorer_track || ['terrain'])[0]; // 'terrain' | 'deft'
  const terrainLimit = level >= 10 ? 3 : level >= 6 ? 2 : 1;
  const chosenTerrains = (featureChoices.ranger_terrains || []).slice(0, terrainLimit);
  const chosenDeftSkill = (featureChoices.ranger_deft_skill || [])[0] || '';
  const chosenDeftLangs = featureChoices.ranger_deft_langs || ['', ''];

  // Ranger Hunter's Prey (lvl 3)
  const showHuntersPrey = classSlug === 'ranger' && subclassSlug === 'ranger-охотник' && level >= 3;
  const chosenPrey = (featureChoices.hunters_prey || [])[0] || '';

  // Expertise (Rogue lvl 1/6, Bard lvl 3/10)
  const showExpertise = !hideExpertise && (classSlug === 'rogue' || (classSlug === 'bard' && level >= 3));
  const expertiseLimit =
    classSlug === 'rogue'
      ? level >= 6
        ? 4
        : 2
      : level >= 10
        ? 4
        : 2;
  const chosenExpertise = (featureChoices.expertise || []).slice(0, expertiseLimit);
  const clsDef = compendium.classes.find((c) => c.slug === classSlug);
  const candidateSkillsForExp: SkillKey[] =
    proficientSkills.length >= expertiseLimit
      ? proficientSkills
      : Array.from(new Set([...proficientSkills, ...(clsDef?.skillChoices.pool || [])]));

  // Battle Master Maneuvers
  const showManeuvers = subclassSlug === 'fighter-мастер-боевых-искусств' && level >= 3;
  const maneuverLimit = level >= 15 ? 9 : level >= 10 ? 7 : level >= 7 ? 5 : 3;
  const chosenManeuvers = (featureChoices.maneuvers || []).slice(0, maneuverLimit);

  // Warlock Pact Boon & Eldritch Invocations
  const showWarlockInvocations = classSlug === 'warlock' && level >= 2;
  const invocationLimit = WARLOCK_INVOCATION_COUNTS[Math.min(19, Math.max(0, level - 1))] || 2;
  const chosenInvocations = (featureChoices.invocations || []).slice(0, invocationLimit);
  const showPactBoon = classSlug === 'warlock' && level >= 3;
  const chosenPactBoon = (featureChoices.pact_boon || [])[0] || '';

  // Sorcerer Metamagic
  const showMetamagic = classSlug === 'sorcerer' && level >= 3;
  const metamagicLimit = level >= 17 ? 4 : level >= 10 ? 3 : 2;
  const chosenMetamagic = (featureChoices.metamagic || []).slice(0, metamagicLimit);

  // Artificer Infusions
  const showInfusions = classSlug === 'artificer' && level >= 2;
  const infusionLimit = level >= 18 ? 12 : level >= 14 ? 10 : level >= 10 ? 8 : level >= 6 ? 6 : 4;
  const chosenInfusions = (featureChoices.infusions || []).slice(0, infusionLimit);

  const handleToggleRangerEnemy = (enemySlug: string) => {
    const enemyObj = pools.favoredEnemies.find((e) => e.slug === enemySlug);
    const curr = chosenEnemies;
    let nextEnemies: string[];
    if (curr.includes(enemySlug)) {
      nextEnemies = curr.filter((x) => x !== enemySlug);
    } else if (favoredEnemyLimit === 1) {
      nextEnemies = [enemySlug];
    } else if (curr.length >= favoredEnemyLimit) {
      nextEnemies = [...curr.slice(1), enemySlug];
    } else {
      nextEnemies = [...curr, enemySlug];
    }

    const nextLangs = [...chosenEnemyLangs];
    nextEnemies.forEach((es, idx) => {
      const eDef = pools.favoredEnemies.find((x) => x.slug === es);
      if (favoredEnemyLimit === 1 && es === enemySlug && enemyObj?.suggestedLang) {
        nextLangs[0] = enemyObj.suggestedLang;
      } else if (!nextLangs[idx] && eDef?.suggestedLang) {
        nextLangs[idx] = eDef.suggestedLang;
      }
    });

    onChange({
      ...featureChoices,
      ranger_favored_track: ['enemy'],
      ranger_favored_enemies: nextEnemies,
      ranger_favored_langs: nextLangs.slice(0, favoredEnemyLimit)
    });
  };

  const pillCls = (active: boolean) =>
    `rounded-lg border px-2.5 py-1.5 text-left text-xs cursor-pointer motion-expo ${
      active
        ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] font-bold'
        : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold'
    }`;

  const selectCls =
    'w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-bold text-[var(--fg-primary)] focus:outline-none';

  return (
    <div className={compact ? 'space-y-3.5' : 'space-y-4'}>
      {/* 1. FIGHTING STYLE */}
      {showFightingStyle && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
              Боевой стиль {classSlug === 'fighter' ? '(1 ур.)' : '(2 ур.)'}
            </div>
            <span className="tabular text-[11px] font-bold text-[var(--fg-muted)]">
              Выбрано: {chosenStyles.length} / {fightingStyleLimit}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {availableStyles.map((st) => (
              <button
                key={st.slug}
                type="button"
                onClick={() => toggleMulti('fighting_style', st.slug, fightingStyleLimit)}
                className={pillCls(chosenStyles.includes(st.slug))}
              >
                {st.nameRu}
              </button>
            ))}
          </div>
          {chosenStyles.map((slug) => {
            const st = availableStyles.find((s) => s.slug === slug);
            if (!st) return null;
            return (
              <div key={slug} className="pt-1.5 border-t border-[var(--border-subtle)] text-xs text-[var(--fg-secondary)]">
                <span className="font-bold text-[var(--fg-primary)]">{st.nameRu}:</span> {st.summary}
              </div>
            );
          })}
        </div>
      )}

      {/* 2. RANGER: FAVORED ENEMY + NESTED LANGUAGE OR FAVORED FOE */}
      {isRanger && (
        <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5 first:border-t-0 first:pt-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
              Охотничья специализация (1 ур.)
            </div>
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setKey('ranger_favored_track', ['enemy'])}
                className={`rounded-md px-2 py-0.5 cursor-pointer ${
                  favoredTrack === 'enemy'
                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                    : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                }`}
              >
                Избранный враг (PHB)
              </button>
              <button
                type="button"
                onClick={() => setKey('ranger_favored_track', ['foe'])}
                className={`rounded-md px-2 py-0.5 cursor-pointer ${
                  favoredTrack === 'foe'
                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                    : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                }`}
              >
                Враг по Таше (+1к4)
              </button>
            </div>
          </div>

          {favoredTrack === 'enemy' ? (
            <>
              <div className="flex items-center justify-between text-xs text-[var(--fg-secondary)]">
                <span>Выберите тип существ (преимущество на выслеживание и знания о них):</span>
                <span className="tabular text-[11px] font-bold text-[var(--fg-primary)]">
                  {chosenEnemies.length} / {favoredEnemyLimit}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pools.favoredEnemies.map((en) => (
                  <button
                    key={en.slug}
                    type="button"
                    onClick={() => handleToggleRangerEnemy(en.slug)}
                    className={pillCls(chosenEnemies.includes(en.slug))}
                  >
                    {en.nameRu.replace(/\s*\(.*\)/, '')}
                  </button>
                ))}
              </div>

              {/* Nested Child Choice: Enemy Language! */}
              {chosenEnemies.length > 0 && (
                <div className="pt-2 border-t border-[var(--border-subtle)]">
                  <div className="mb-1.5 text-[11px] font-bold text-[var(--fg-primary)]">
                    Связанный выбор → Язык избранного врага (автоматически добавляется в лист):
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {chosenEnemies.map((es, idx) => {
                      const eDef = pools.favoredEnemies.find((x) => x.slug === es);
                      const val = chosenEnemyLangs[idx] || '';
                      return (
                        <div key={es} className="flex items-center gap-2">
                          <span className="shrink-0 text-xs font-semibold text-[var(--fg-secondary)]">
                            {eDef?.nameRu.split(' ')[0]}:
                          </span>
                          <select
                            aria-label={`Язык избранного врага ${idx + 1}`}
                            value={val}
                            onChange={(e) => {
                              const next = [...chosenEnemyLangs];
                              next[idx] = e.target.value;
                              setKey('ranger_favored_langs', next);
                            }}
                            className={selectCls}
                          >
                            <option value="">Без доп. языка</option>
                            {allLangNames.map((ln) => (
                              <option key={ln} value={ln}>
                                {ln}
                                {knownLanguages.includes(ln) && ln !== val ? ' (известен)' : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="pt-1.5 border-t border-[var(--border-subtle)] text-xs text-[var(--fg-secondary)]">
              <span className="font-bold text-[var(--fg-primary)]">Предпочтительный противник (TCE):</span> При попадании по врагу можете отметить его (концентрация, 1 мин): первое попадание в ход наносит дополнительно{' '}
              <span className="tabular font-bold text-[var(--fg-primary)]">
                {level >= 14 ? '+1к8' : level >= 6 ? '+1к6' : '+1к4'}
              </span>{' '}
              урона. Применений в длинный отдых = бонус мастерства.
            </div>
          )}
        </div>
      )}

      {/* 3. RANGER: NATURAL EXPLORER OR DEFT EXPLORER (EXPERTISE + 2 LANGUAGES) */}
      {isRanger && (
        <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
              Путь в дикой природе (1 ур.)
            </div>
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setKey('ranger_explorer_track', ['terrain'])}
                className={`rounded-md px-2 py-0.5 cursor-pointer ${
                  explorerTrack === 'terrain'
                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                    : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                }`}
              >
                Любимая местность (PHB)
              </button>
              <button
                type="button"
                onClick={() => setKey('ranger_explorer_track', ['deft'])}
                className={`rounded-md px-2 py-0.5 cursor-pointer ${
                  explorerTrack === 'deft'
                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                    : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                }`}
              >
                Искусный исследователь (TCE)
              </button>
            </div>
          </div>

          {explorerTrack === 'terrain' ? (
            <>
              <div className="flex items-center justify-between text-xs text-[var(--fg-secondary)]">
                <span>Выберите избранную местность (удвоенное мастерство и бонусы в пути):</span>
                <span className="tabular text-[11px] font-bold text-[var(--fg-primary)]">
                  {chosenTerrains.length} / {terrainLimit}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {pools.favoredTerrains.map((tr) => (
                  <button
                    key={tr.slug}
                    type="button"
                    onClick={() => toggleMulti('ranger_terrains', tr.slug, terrainLimit)}
                    className={pillCls(chosenTerrains.includes(tr.slug))}
                  >
                    {tr.nameRu}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
              <div className="text-xs text-[var(--fg-secondary)]">
                <span className="font-bold text-[var(--fg-primary)]">Осведомлённый (1 ур.):</span> Компетентность (×2 мастерство) в одном навыке и +2 языка.
                {level >= 6 && (
                  <span className="ml-1 font-bold text-[var(--status-hp)]">
                    · Скиталец (6 ур.): +5 фт. к скорости активны!
                  </span>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[var(--fg-muted)]">Навык ×2 (Компетентность)</label>
                  <select
                    value={chosenDeftSkill}
                    onChange={(e) => setKey('ranger_deft_skill', e.target.value ? [e.target.value] : [])}
                    className={selectCls}
                  >
                    <option value="">Выберите навык...</option>
                    {(proficientSkills.length > 0 ? proficientSkills : SKILLS.map((s) => s.key)).map((sk) => {
                      const def = SKILLS.find((x) => x.key === sk);
                      return (
                        <option key={sk} value={sk}>
                          {def?.nameRu.replace(' (Расследование)', '') || sk}
                        </option>
                      );
                    })}
                  </select>
                </div>
                {[0, 1].map((idx) => (
                  <div key={idx}>
                    <label className="mb-1 block text-[11px] font-bold text-[var(--fg-muted)]">Доп. язык #{idx + 1}</label>
                    <select
                      value={chosenDeftLangs[idx] || ''}
                      onChange={(e) => {
                        const next = [chosenDeftLangs[0] || '', chosenDeftLangs[1] || ''];
                        next[idx] = e.target.value;
                        setKey('ranger_deft_langs', next);
                      }}
                      className={selectCls}
                    >
                      <option value="">Выберите язык...</option>
                      {allLangNames.map((ln) => (
                        <option key={ln} value={ln}>
                          {ln}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. RANGER HUNTER'S PREY (LVL 3) */}
      {showHuntersPrey && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
            Добыча охотника (Охотник · 3 ур.)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {pools.huntersPrey.map((hp) => (
              <button
                key={hp.slug}
                type="button"
                onClick={() => setKey('hunters_prey', [hp.slug])}
                className={pillCls(chosenPrey === hp.slug)}
              >
                {hp.nameRu}
              </button>
            ))}
          </div>
          {chosenPrey && (
            <div className="pt-1.5 border-t border-[var(--border-subtle)] text-xs text-[var(--fg-secondary)]">
              {pools.huntersPrey.find((h) => h.slug === chosenPrey)?.summary}
            </div>
          )}
        </div>
      )}

      {/* 5. ROGUE / BARD EXPERTISE */}
      {showExpertise && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5 first:border-t-0 first:pt-0">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
              Компетентность — удвоенный бонус мастерства (×2)
            </div>
            <span className="tabular text-[11px] font-bold text-[var(--fg-muted)]">
              Выбрано: {chosenExpertise.length} / {expertiseLimit}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {candidateSkillsForExp.map((sk) => {
              const def = SKILLS.find((s) => s.key === sk);
              const active = chosenExpertise.includes(sk);
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => toggleMulti('expertise', sk, expertiseLimit)}
                  className={pillCls(active)}
                >
                  {def?.nameRu.replace(/\s*\(.*\)/, '') || sk} {active ? '×2' : ''}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. BATTLE MASTER MANEUVERS */}
      {showManeuvers && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
              Боевые приёмы (Мастер боевых искусств)
            </div>
            <span className="tabular text-[11px] font-bold text-[var(--fg-muted)]">
              Выбрано: {chosenManeuvers.length} / {maneuverLimit}
            </span>
          </div>
          <input
            type="text"
            value={maneuverSearch}
            onChange={(e) => setManeuverSearch(e.target.value)}
            placeholder="Поиск приёма..."
            className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs focus:outline-none"
          />
          <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {pools.maneuvers
              .filter((m) => !maneuverSearch.trim() || m.nameRu.toLowerCase().includes(maneuverSearch.toLowerCase()))
              .map((m) => (
                <button
                  key={m.slug}
                  type="button"
                  title={m.summary}
                  onClick={() => toggleMulti('maneuvers', m.slug, maneuverLimit)}
                  className={pillCls(chosenManeuvers.includes(m.slug))}
                >
                  {m.nameRu}
                </button>
              ))}
          </div>
          {chosenManeuvers.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)] text-xs">
              {chosenManeuvers.map((ms) => {
                const m = pools.maneuvers.find((x) => x.slug === ms);
                if (!m) return null;
                return (
                  <div key={ms} className="text-[var(--fg-secondary)]">
                    <span className="font-bold text-[var(--fg-primary)]">{m.nameRu}:</span> {m.summary}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 7. WARLOCK PACT BOON (LVL 3) */}
      {showPactBoon && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5 first:border-t-0 first:pt-0">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
            Предмет договора (3 ур.)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {pools.pactBoons.map((pb) => (
              <button
                key={pb.slug}
                type="button"
                onClick={() => setKey('pact_boon', [pb.slug])}
                className={pillCls(chosenPactBoon === pb.slug)}
              >
                {pb.nameRu}
              </button>
            ))}
          </div>
          {chosenPactBoon && (
            <div className="pt-1.5 border-t border-[var(--border-subtle)] text-xs text-[var(--fg-secondary)]">
              {pools.pactBoons.find((p) => p.slug === chosenPactBoon)?.summary}
            </div>
          )}
        </div>
      )}

      {/* 8. WARLOCK ELDRITCH INVOCATIONS (LVL 2+) */}
      {showWarlockInvocations && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5 first:border-t-0 first:pt-0">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
              Таинственные воззвания (Колдун)
            </div>
            <span className="tabular text-[11px] font-bold text-[var(--fg-muted)]">
              Выбрано: {chosenInvocations.length} / {invocationLimit}
            </span>
          </div>
          <input
            type="text"
            value={invSearch}
            onChange={(e) => setInvSearch(e.target.value)}
            placeholder="Поиск воззвания (напр. Мучительный заряд, Доспехи теней)..."
            className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs focus:outline-none"
          />
          <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {pools.invocations
              .filter(
                (inv) =>
                  !invSearch.trim() ||
                  inv.nameRu.toLowerCase().includes(invSearch.toLowerCase()) ||
                  inv.summary.toLowerCase().includes(invSearch.toLowerCase())
              )
              .map((inv) => (
                <button
                  key={inv.slug}
                  type="button"
                  title={inv.prerequisiteRu ? `[${inv.prerequisiteRu}] ${inv.summary}` : inv.summary}
                  onClick={() => toggleMulti('invocations', inv.slug, invocationLimit)}
                  className={pillCls(chosenInvocations.includes(inv.slug))}
                >
                  {inv.nameRu}
                </button>
              ))}
          </div>
          {chosenInvocations.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)] text-xs">
              {chosenInvocations.map((is) => {
                const inv = pools.invocations.find((x) => x.slug === is);
                if (!inv) return null;
                return (
                  <div key={is} className="text-[var(--fg-secondary)]">
                    <span className="font-bold text-[var(--fg-primary)]">{inv.nameRu}</span>
                    {inv.prerequisiteRu ? <span className="text-[10px]"> ({inv.prerequisiteRu})</span> : null}: {inv.summary}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 9. SORCERER METAMAGIC (LVL 3+) */}
      {showMetamagic && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5 first:border-t-0 first:pt-0">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
              Метамагия (Чародей · 3 ур.)
            </div>
            <span className="tabular text-[11px] font-bold text-[var(--fg-muted)]">
              Выбрано: {chosenMetamagic.length} / {metamagicLimit}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {pools.metamagic.map((mm) => (
              <button
                key={mm.slug}
                type="button"
                title={mm.summary}
                onClick={() => toggleMulti('metamagic', mm.slug, metamagicLimit)}
                className={pillCls(chosenMetamagic.includes(mm.slug))}
              >
                {mm.nameRu.replace(' заклинание', '')}
              </button>
            ))}
          </div>
          {chosenMetamagic.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)] text-xs">
              {chosenMetamagic.map((ms) => {
                const mm = pools.metamagic.find((x) => x.slug === ms);
                if (!mm) return null;
                return (
                  <div key={ms} className="text-[var(--fg-secondary)]">
                    <span className="font-bold text-[var(--fg-primary)]">{mm.nameRu}:</span> {mm.summary}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 10. ARTIFICER INFUSIONS (LVL 2+) */}
      {showInfusions && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5 first:border-t-0 first:pt-0">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
              Инфузии изобретателя
            </div>
            <span className="tabular text-[11px] font-bold text-[var(--fg-muted)]">
              Известно: {chosenInfusions.length} / {infusionLimit}
            </span>
          </div>
          <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {pools.infusions
              .filter((inf) => inf.minLevel <= level)
              .map((inf) => (
                <button
                  key={inf.slug}
                  type="button"
                  title={`${inf.itemRu ? `[${inf.itemRu}] ` : ''}${inf.summary}`}
                  onClick={() => toggleMulti('infusions', inf.slug, infusionLimit)}
                  className={pillCls(chosenInfusions.includes(inf.slug))}
                >
                  {inf.nameRu}
                </button>
              ))}
          </div>
          {chosenInfusions.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)] text-xs">
              {chosenInfusions.map((is) => {
                const inf = pools.infusions.find((x) => x.slug === is);
                if (!inf) return null;
                return (
                  <div key={is} className="text-[var(--fg-secondary)]">
                    <span className="font-bold text-[var(--fg-primary)]">{inf.nameRu}:</span> {inf.summary}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
