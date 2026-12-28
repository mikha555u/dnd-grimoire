import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  DamageRuneBadge,
  DamageTypeIcon,
  Icon,
  PortraitCrest,
  PotionGlyph,
  type PotionGlyphKind,
  resolveConditionStyle,
  resolveElementRowStyle,
  resolveSpellDamageType
} from '../components/Icons';
import { ModalDialog } from '../components/ModalDialog';
import { ActiveEffectsModal } from '../components/ActiveEffectsModal';
import { LevelUpModal } from '../components/LevelUpModal';
import { PdfExportModal } from '../components/PdfExportModal';
import {
  ClassFeatureChoicesPanel,
  hasInteractiveClassChoices,
  validateClassFeatureChoices
} from '../components/ClassFeatureChoicesPanel';
import type {
  AbilityKey,
  AttunedMagicItem,
  CharacterAttack,
  CharacterSheet,
  ClassResourceState,
  CompendiumSpell,
  DamageTypeId,
  InventoryItem,
  SkillKey
} from '../types/dnd';
import {
  ABILITIES,
  abilityMod,
  ALIGNMENTS_3X3,
  applyDamageOrHeal,
  applyFeatureChoicesToSheet,
  bestWeaponAbility,
  computeActiveEffectMods,
  computeArmorClass,
  computeArmorWarnings,
  computeAttacksPerAction,
  computeAutoGrantedSubclassSpells,
  computeEffectiveProficiencies,
  computeEffectiveSpeed,
  computeHitDicePools,
  computeInitiative,
  computeInnateRacialResources,
  computePactSlotInfo,
  computePassiveScore,
  computeSkillBonus,
  computeSpellLimitsForLevel,
  computeSpellStats,
  computeWeaponStyleBonuses,
  formatClassLevelsLabelRu,
  formatSigned,
  getEffectiveClassLevels,
  getEffectiveSubclasses,
  getEffectiveWeaponDamageDice,
  getSpellConditionalAvailability,
  isMetaBoilerplateFeature,
  isVersatileWeapon,
  isWeaponProficient,
  lookupWeaponPropertyHint,
  performRest,
  proficiencyBonus,
  scaleCantripDamageFormula,
  SKILLS
} from '../engine/rules';
import { downloadCharacterJson } from '../engine/importers';

type SheetMode = 'standard' | 'combat' | 'combat2';
type MobileTab = 'skills' | 'hero' | 'inventory' | 'magic';
type CombatMobileTab = 'attacks' | 'magic' | 'defense';
type SkillsSortMode = 'alpha' | 'ability';
type CombatSpellActionFilter = 'all' | 'action' | 'bonus' | 'reaction';
type AttackActionFilter = 'all' | 'action' | 'bonus' | 'limited';

const ABILITY_PLAQUE_LABELS: Record<AbilityKey, string> = {
  str: 'СИЛА',
  dex: 'ЛОВКОСТЬ',
  con: 'ТЕЛОСЛ.',
  int: 'ИНТЕЛЛ.',
  wis: 'МУДРОСТЬ',
  cha: 'ХАРИЗМА'
};

const CREST_OPTIONS: { id: CharacterSheet['portraitCrest']; labelRu: string }[] = [
  { id: 'shield', labelRu: 'Щит' },
  { id: 'axe', labelRu: 'Клинок' },
  { id: 'dagger', labelRu: 'Молния' },
  { id: 'orb', labelRu: 'Сфера' },
  { id: 'moon', labelRu: 'Луна' },
  { id: 'leaf', labelRu: 'Костёр' },
  { id: 'lute', labelRu: 'Искра' },
  { id: 'skull', labelRu: 'Пламя' }
];

const COMBAT_SKILL_KEYS: SkillKey[] = ['athletics', 'acrobatics', 'stealth', 'perception'];

const DMG_ATTUNEMENT_CATALOG: { nameRu: string; rarityRu: string; summaryRu: string }[] = [
  { nameRu: 'Плащ защиты', rarityRu: 'Необычный', summaryRu: '+1 к КД и всем спасброскам' },
  { nameRu: 'Кольцо защиты', rarityRu: 'Редкий', summaryRu: '+1 к КД и всем спасброскам' },
  { nameRu: 'Жемчужина силы', rarityRu: 'Необычный', summaryRu: 'Действием восстанавливает ячейку заклинаний до 3-го круга (1/день)' },
  { nameRu: 'Амулет здоровья', rarityRu: 'Редкий', summaryRu: 'Телосложение становится равно 19' },
  { nameRu: 'Рукавицы силы огра', rarityRu: 'Необычный', summaryRu: 'Сила становится равна 19' },
  { nameRu: 'Обруч интеллекта', rarityRu: 'Необычный', summaryRu: 'Интеллект становится равен 19' },
  { nameRu: 'Пояс силы холмового великана', rarityRu: 'Редкий', summaryRu: 'Сила становится равна 21' },
  { nameRu: 'Наручи защиты', rarityRu: 'Редкий', summaryRu: '+2 к КД, пока вы не носите доспех и не держите щит' },
  { nameRu: 'Крылатые сапоги', rarityRu: 'Необычный', summaryRu: 'Скорость полёта равна вашей скорости ходьбы (до 4 часов)' },
  { nameRu: 'Плащ эльфийских земель', rarityRu: 'Необычный', summaryRu: 'Преимущество на Скрытность, помеха на Внимательность врагов' },
  { nameRu: 'Оружие предупреждения', rarityRu: 'Необычный', summaryRu: 'Преимущество на инициативу, вас и союзников в 30 фт нельзя застать врасплох' },
  { nameRu: 'Палочка боевого мага +1', rarityRu: 'Необычный', summaryRu: '+1 к атакам заклинаниями, игнорирование укрытия на ½' },
  { nameRu: 'Амулет благочестивого +1', rarityRu: 'Необычный', summaryRu: '+1 к атакам и Сл заклинаний жреца/паладина, доп. Божественный канал 1/день' },
  { nameRu: 'Магический гримуар +1', rarityRu: 'Необычный', summaryRu: '+1 к атакам и Сл заклинаний волшебника, +1 замена при Маг. восстановлении' },
  { nameRu: 'Жезл хранителя договора +1', rarityRu: 'Необычный', summaryRu: '+1 к атакам и Сл чар колдуна, восстановление 1 ячейки договора (1/день)' },
  { nameRu: 'Кольцо хранения заклинаний', rarityRu: 'Редкий', summaryRu: 'Хранит до 5 уровней наложенных в него заклинаний' },
  { nameRu: 'Камень удачи', rarityRu: 'Необычный', summaryRu: '+1 к проверкам характеристик и спасброскам' },
  { nameRu: 'Плащ смещения', rarityRu: 'Редкий', summaryRu: 'Атаки по вам совершаются с помехой до получения урона в раунде' },
  { nameRu: 'Сапоги скорости', rarityRu: 'Редкий', summaryRu: 'Бонусным действием удваивают скорость ходьбы, провоц. атаки с помехой' },
  { nameRu: 'Посох исцеления', rarityRu: 'Редкий', summaryRu: '10 зарядов: Лечение ран, Малое восстановление, Множественное лечение ран' },
  { nameRu: 'Посох силы', rarityRu: 'Очень редкий', summaryRu: '+2 к КД, спасам и атакам чарами, 20 зарядов боевых заклинаний' },
  { nameRu: 'Кольцо свободного действия', rarityRu: 'Редкий', summaryRu: 'Игнорирует труднопроходимую местность, магия не парализует и не опутывает' }
];

export const CharacterSheetView: React.FC = () => {
  const {
    compendium,
    spells,
    characters,
    activeCharacterId,
    openCharacterSheet,
    editCharacterInWizard,
    saveCharacter,
    concentrationAlerts,
    pushConcentrationAlert,
    dismissConcentrationAlert,
    setView
  } = useAppStore();

  const [sheetMode, setSheetMode] = useState<SheetMode>('standard');
  const isCombatMode = sheetMode === 'combat' || sheetMode === 'combat2';
  const isCombatV2 = sheetMode === 'combat2';

  // Combat Mode is dedicated to phones & tablets (< 1280px); wide desktop always stays on Standard Sheet
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1280px)');
    const syncDesktop = () => {
      if (mq.matches) setSheetMode('standard');
    };
    syncDesktop();
    mq.addEventListener?.('change', syncDesktop);
    return () => mq.removeEventListener?.('change', syncDesktop);
  }, []);
  const [mobileTab, setMobileTab] = useState<MobileTab>('skills');
  const [mobileHeaderExpanded, setMobileHeaderExpanded] = useState(false);
  const [combatMobileTab, setCombatMobileTab] = useState<CombatMobileTab>('attacks');
  const [combatActionsModalOpen, setCombatActionsModalOpen] = useState(false);
  const [combatSkillsModalOpen, setCombatSkillsModalOpen] = useState(false);
  const [activeCombatFeatureKey, setActiveCombatFeatureKey] = useState<string | null>(null);
  const [lastConsumedCombatItem, setLastConsumedCombatItem] = useState<InventoryItem | null>(null);
  const [skillsSort, setSkillsSort] = useState<SkillsSortMode>('alpha');
  const [combatSpellFilter, setCombatSpellFilter] = useState<CombatSpellActionFilter>('all');
  const [combat2StrikeFilter, setCombat2StrikeFilter] = useState<CombatSpellActionFilter>('all');
  const [combat2BasicTip, setCombat2BasicTip] = useState<string | null>(null);
  const [attackActionFilter, setAttackActionFilter] = useState<AttackActionFilter>('all');

  const [hpInput, setHpInput] = useState('');
  const [dmgType, setDmgType] = useState<DamageTypeId | ''>('');
  const [editingCurrentHp, setEditingCurrentHp] = useState(false);
  const [directHpDraft, setDirectHpDraft] = useState('');
  const [editingMaxHp, setEditingMaxHp] = useState(false);
  const [directMaxHpDraft, setDirectMaxHpDraft] = useState('');
  const [editingTempHp, setEditingTempHp] = useState(false);
  const [directTempDraft, setDirectTempDraft] = useState('');
  const [liveHitDieRoll, setLiveHitDieRoll] = useState('5');

  const [effectsModalOpen, setEffectsModalOpen] = useState(false);
  const [levelUpOpen, setLevelUpOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [portraitModalOpen, setPortraitModalOpen] = useState(false);
  const [proficienciesModalOpen, setProficienciesModalOpen] = useState(false);
  const [editingAbility, setEditingAbility] = useState<AbilityKey | null>(null);
  const [defenseModalOpen, setDefenseModalOpen] = useState(false);
  const [armorModalOpen, setArmorModalOpen] = useState(false);
  const [weaponModalOpen, setWeaponModalOpen] = useState(false);
  const [editingAttack, setEditingAttack] = useState<CharacterAttack | null>(null);
  const [inspectedPropHint, setInspectedPropHint] = useState<{ title: string; rule: string } | null>(null);

  const [spellPickerOpen, setSpellPickerOpen] = useState(false);
  const [spellPickerExternal, setSpellPickerExternal] = useState(false);
  const [spellPickerScope, setSpellPickerScope] = useState<'class' | 'all'>('class');
  const [spellSearch, setSpellSearch] = useState('');
  const [spellCircleFilter, setSpellCircleFilter] = useState<number | 'all'>('all');
  const [inspectedSpell, setInspectedSpell] = useState<CompendiumSpell | null>(null);

  const [equipmentModalOpen, setEquipmentModalOpen] = useState(false);
  const [equipmentModalTab, setEquipmentModalTab] = useState<'gear' | 'tools' | 'packs' | 'custom'>('gear');
  const [equipmentSearch, setEquipmentSearch] = useState('');
  const [customGearName, setCustomGearName] = useState('');
  const [customGearQty, setCustomGearQty] = useState('1');
  const [customGearWeight, setCustomGearWeight] = useState('1');
  const [removedInventoryItem, setRemovedInventoryItem] = useState<{ item: InventoryItem; index: number } | null>(null);

  const [attunementModalOpen, setAttunementModalOpen] = useState(false);
  const [attunementSearch, setAttunementSearch] = useState('');
  const [jsonExportedFeedback, setJsonExportedFeedback] = useState(false);

  const [featModalOpen, setFeatModalOpen] = useState(false);
  const [subclassModalOpen, setSubclassModalOpen] = useState(false);
  const [featureFilter, setFeatureFilter] = useState<'all' | 'class' | 'race' | 'feats'>('all');
  const [featureTreeOpen, setFeatureTreeOpen] = useState(true);
  const [expandedFeatures, setExpandedFeatures] = useState<Record<string, boolean>>({});

  const [newItemName, setNewItemName] = useState('');
  const [newAttunementName, setNewAttunementName] = useState('');
  const [newResourceName, setNewResourceName] = useState('');
  const [newResourceMax, setNewResourceMax] = useState('2');
  const [newResourceReset, setNewResourceReset] = useState<'short' | 'long'>('long');
  const [newLangInput, setNewLangInput] = useState('');
  const [newToolInput, setNewToolInput] = useState('');

  const portraitFileRef = useRef<HTMLInputElement>(null);

  const hero = characters.find((c) => c.id === activeCharacterId) || characters[0];

  if (!compendium || !hero) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold">Персонаж не выбран</h1>
        <button
          type="button"
          onClick={() => setView('library')}
          className="mt-4 btn-chamfer btn-chamfer-primary text-xs"
        >
          Вернуться к списку героев
        </button>
      </div>
    );
  }

  const cls = compendium.classes.find((c) => c.slug === hero.classSlug);
  const subclassesForClass = compendium.subclasses.filter((s) => s.classSlug === hero.classSlug);
  const activeSubclass = compendium.subclasses.find((s) => s.slug === hero.subclassSlug) || null;
  const race = compendium.races.find((r) => r.slug === hero.raceSlug);
  const subrace = hero.subraceCode ? race?.subraces.find((s) => s.code === hero.subraceCode) || null : null;
  const bg = compendium.backgrounds.find((b) => b.slug === hero.backgroundSlug);

  const raceFullLabelRu = subrace
    ? subrace.nameRu.toLowerCase().includes((race?.nameRu || '').toLowerCase())
      ? subrace.nameRu
      : `${race?.nameRu || hero.raceSlug} (${subrace.nameRu})`
    : race?.nameRu || hero.raceSlug;

  const sizeLabelRu =
    race?.size?.toLowerCase() === 'small'
      ? 'Маленький'
      : race?.size?.toLowerCase() === 'large'
        ? 'Большой'
        : 'Средний';

  const pb = proficiencyBonus(hero.level);
  const effectMods = useMemo(() => computeActiveEffectMods(hero, compendium), [hero, compendium]);
  const acInfo = useMemo(() => computeArmorClass(hero, compendium), [hero, compendium]);
  const armorWarnings = useMemo(() => computeArmorWarnings(hero, compendium), [hero, compendium]);
  const effectiveProfs = useMemo(() => computeEffectiveProficiencies(hero, compendium), [hero, compendium]);
  const initInfo = useMemo(() => computeInitiative(hero, compendium), [hero, compendium]);
  const attacksPerAction = useMemo(() => computeAttacksPerAction(hero), [hero]);
  const effectiveSpeed = useMemo(() => computeEffectiveSpeed(hero, compendium), [hero, compendium]);
  const hitDicePools = useMemo(() => computeHitDicePools(hero, compendium), [hero, compendium]);
  const pactSlotInfo = useMemo(() => computePactSlotInfo(hero), [hero]);

  const effectiveMaxHp = Math.max(
    1,
    Math.floor((hero.maxHp + effectMods.maxHpBonus) * (hero.exhaustion >= 4 ? 0.5 : 1))
  );
  const spellStats = computeSpellStats(hero, compendium);
  const spellLimits = useMemo(() => {
    const primaryClassLvl = getEffectiveClassLevels(hero)[hero.classSlug] || hero.level;
    return computeSpellLimitsForLevel(cls, hero.subclassSlug, primaryClassLvl, hero.abilities);
  }, [cls, hero.subclassSlug, hero.classLevels, hero.classSlug, hero.level, hero.abilities]);
  const isPrepOrBookCaster =
    cls?.spellcasting.mode === 'prepared' || cls?.spellcasting.mode === 'spellbook';
  const dailyPrepLimit = useMemo(() => {
    if (!cls || !spellStats || !isPrepOrBookCaster) return null;
    const mod = abilityMod(hero.abilities[spellStats.ability]);
    const clLvl = getEffectiveClassLevels(hero)[cls.slug] || hero.level;
    if (cls.spellcasting.progression === 'half' || cls.spellcasting.progression === 'artificer') {
      return Math.max(1, Math.floor(clLvl / 2) + mod);
    }
    return Math.max(1, clLvl + mod);
  }, [cls, spellStats, isPrepOrBookCaster, hero]);

  const conSaveBonus =
    abilityMod(hero.abilities.con) +
    (hero.savingThrowProficiencies.includes('con') ? pb : 0) +
    effectMods.saveFlatBonus;

  const activeEffectsCount =
    (hero.activeEffects?.length || 0) +
    (hero.customEffects?.length || 0) +
    hero.conditions.length +
    (hero.exhaustion > 0 ? 1 : 0);

  const heroConcAlert = concentrationAlerts.find((a) => a.characterId === hero.id);

  // Merge stored resources with innate racial resources (deduplicating Warlock Pact Slots already tracked in Spellbook)
  const displayResources: ClassResourceState[] = useMemo(() => {
    const innate = computeInnateRacialResources(hero);
    const existingIds = new Set(hero.resources.map((r) => r.id));
    const missingInnate = innate.filter((r) => !existingIds.has(r.id));
    return [...hero.resources, ...missingInnate].filter((r) => {
      const low = (r.nameRu || '').toLowerCase();
      if (pactSlotInfo && (r.id.includes('pact') || low.includes('магии договора') || low.includes('ячейка магии договора'))) {
        return false;
      }
      return true;
    });
  }, [hero, pactSlotInfo]);

  const externalSpellSet = useMemo(() => new Set(hero.externalSpells || []), [hero.externalSpells]);
  const autoSubclassSpells = useMemo(
    () => computeAutoGrantedSubclassSpells(hero, compendium),
    [hero, compendium]
  );
  const autoSubclassMap = useMemo(
    () => new Map(autoSubclassSpells.map((x) => [x.slug, x.sourceRu])),
    [autoSubclassSpells]
  );

  const preparedSpellSet = useMemo(() => {
    const autoSlugs = autoSubclassSpells.map((x) => x.slug);
    if (!isPrepOrBookCaster) {
      return new Set([...hero.knownOrPreparedSpells, ...(hero.externalSpells || []), ...autoSlugs]);
    }
    const base = hero.preparedSpells ?? hero.knownOrPreparedSpells;
    return new Set([...base, ...(hero.externalSpells || []), ...autoSlugs]);
  }, [isPrepOrBookCaster, hero.preparedSpells, hero.knownOrPreparedSpells, hero.externalSpells, autoSubclassSpells]);

  const preparedCountAgainstLimit = useMemo(() => {
    if (!isPrepOrBookCaster) return 0;
    const base = hero.preparedSpells ?? hero.knownOrPreparedSpells;
    return base.filter(
      (slug) =>
        !externalSpellSet.has(slug) &&
        !autoSubclassMap.has(slug) &&
        hero.knownOrPreparedSpells.includes(slug)
    ).length;
  }, [isPrepOrBookCaster, hero.preparedSpells, hero.knownOrPreparedSpells, externalSpellSet, autoSubclassMap]);

  const heroSpells = useMemo(() => {
    const allSlugs = new Set([
      ...hero.cantrips,
      ...hero.knownOrPreparedSpells,
      ...(hero.externalSpells || []),
      ...autoSubclassSpells.map((x) => x.slug)
    ]);
    return spells
      .filter((s) => allSlugs.has(s.slug))
      .sort((a, b) => a.level - b.level || a.nameRu.localeCompare(b.nameRu, 'ru'));
  }, [spells, hero.cantrips, hero.knownOrPreparedSpells, hero.externalSpells, autoSubclassSpells]);

  const spellsByCircle = useMemo(() => {
    const map = new Map<number, CompendiumSpell[]>();
    for (const sp of heroSpells) {
      const arr = map.get(sp.level) || [];
      arr.push(sp);
      map.set(sp.level, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [heroSpells]);

  // Combat Cantrips automatically surfaced in the Attacks & Cantrips section!
  const combatCantrips = useMemo(() => {
    const hasAgonizing = (hero.featureChoices?.invocations || []).includes('agonizing-blast');
    const chaMod = abilityMod(hero.abilities.cha);
    return heroSpells
      .filter((s) => s.level === 0 && Boolean(s.damageFormula))
      .map((sp) => {
        const isEb = sp.slug === 'eldritch-blast' || sp.nameRu.toLowerCase().includes('мистический заряд');
        const scaledDmg =
          scaleCantripDamageFormula(sp.damageFormula, hero.level, {
            isEldritchBlast: isEb,
            agonizingChaMod: isEb && hasAgonizing ? chaMod : 0
          }) || sp.damageFormula || '';
        const hitOrSave = sp.saveAbility
          ? `Спас ${ABILITIES.find((a) => a.key === sp.saveAbility)?.shortRu || sp.saveAbility.toUpperCase()} Сл ${spellStats?.dc || 8 + pb}`
          : formatSigned(spellStats?.attackBonus ?? pb);
        return { spell: sp, scaledDmg, hitOrSave, isSave: Boolean(sp.saveAbility) };
      });
  }, [heroSpells, hero.featureChoices, hero.abilities.cha, hero.level, spellStats, pb]);

  // Equipment catalog for smart autocomplete with true PHB weights
  const equipmentCatalog = useMemo(() => {
    const map = new Map<string, { nameRu: string; weightLb: number; metaRu: string }>();
    for (const eq of compendium.equipment || []) {
      map.set(eq.nameRu.toLowerCase(), { nameRu: eq.nameRu, weightLb: eq.weightLb || 0, metaRu: eq.cost || '' });
    }
    for (const tl of compendium.tools || []) {
      map.set(tl.nameRu.toLowerCase(), { nameRu: tl.nameRu, weightLb: tl.weightLb || 0, metaRu: tl.cost || '' });
    }
    for (const wp of compendium.weapons || []) {
      map.set(wp.nameRu.toLowerCase(), { nameRu: wp.nameRu, weightLb: wp.weightLb || 0, metaRu: wp.damage });
    }
    return Array.from(map.values()).sort((a, b) => a.nameRu.localeCompare(b.nameRu, 'ru'));
  }, [compendium.equipment, compendium.tools, compendium.weapons]);

  const activeFightingStylesRu = useMemo(() => {
    const slugs = hero.featureChoices?.fighting_style || [];
    const pool = compendium.featurePools?.fightingStyles || [];
    return slugs.map((s) => pool.find((p) => p.slug === s)?.nameRu || s);
  }, [hero.featureChoices, compendium.featurePools]);

  // Compile all unlocked Class, Subclass, Racial/Background, and Feat features (clean gameplay abilities only — zero book/spell-table noise!)
  const allSheetFeatures = useMemo(() => {
    const list: { key: string; group: 'class' | 'race' | 'feats'; badge: string; title: string; body: string }[] = [];
    const seenTitles = new Set<string>();
    const clMap = getEffectiveClassLevels(hero);
    const subMap = getEffectiveSubclasses(hero);

    for (const [cSlug, cLvl] of Object.entries(clMap)) {
      if (cLvl <= 0) continue;
      const cDef = compendium.classes.find((x) => x.slug === cSlug);
      const subSlug = subMap[cSlug];
      const hasSub = Boolean(subSlug);

      // Clean Ritual Casting badge if class supports ritual casting (replaces noisy 4-paragraph Spellcasting chapter text)
      if (cDef?.spellcasting.ritual && !seenTitles.has('ритуальное колдовство')) {
        seenTitles.add('ритуальное колдовство');
        list.push({
          key: `cls_${cSlug}_ritual`,
          group: 'class',
          badge: `1 ур. · ${cDef.nameRu}`,
          title: 'Ритуальное колдовство',
          body:
            cDef.spellcasting.mode === 'spellbook'
              ? 'Вы можете сотворять любое заклинание волшебника с пометкой «ритуал» из вашей книги заклинаний без траты ячейки (+10 минут к времени накладывания), даже если оно не подготовлено сегодня.'
              : `Вы можете сотворять подготовленное или известное заклинание класса (${cDef.nameRu.toLowerCase()}) с пометкой «ритуал» без траты ячейки (+10 минут к времени накладывания).`
        });
      }

      for (const cf of cDef?.features || []) {
        if (cf.level <= cLvl) {
          if (isMetaBoilerplateFeature(cf.nameRu, cf.body, hasSub)) continue;

          let cleanBody = cf.body;
          const lowerName = cf.nameRu.trim().toLowerCase();
          if (lowerName === 'боевой стиль' && (hero.featureChoices?.fighting_style || []).length > 0) {
            const chosen = (hero.featureChoices?.fighting_style || [])
              .map((sl) => compendium.featurePools?.fightingStyles.find((p) => p.slug === sl))
              .filter(Boolean);
            if (chosen.length > 0) {
              cleanBody = chosen.map((p) => `${p!.nameRu}: ${p!.summary}`).join('\n');
            }
          } else if (lowerName === 'предмет договора' && (hero.featureChoices?.pact_boon || []).length > 0) {
            const chosen = (hero.featureChoices?.pact_boon || [])
              .map((sl) => compendium.featurePools?.pactBoons.find((p) => p.slug === sl))
              .filter(Boolean);
            if (chosen.length > 0) {
              cleanBody = chosen.map((p) => `${p!.nameRu}: ${p!.summary}`).join('\n');
            }
          }

          seenTitles.add(lowerName);
          list.push({
            key: `cls_${cSlug}_${cf.level}_${cf.nameRu}`,
            group: 'class',
            badge: `${cf.level} ур. · ${cDef?.nameRu || cSlug}`,
            title: cf.nameRu,
            body: cleanBody
          });
        }
      }

      const subDef = subSlug ? compendium.subclasses.find((x) => x.slug === subSlug) : null;
      for (const sf of subDef?.features || []) {
        if (sf.level <= cLvl) {
          if (isMetaBoilerplateFeature(sf.nameRu, sf.body, true)) continue;
          seenTitles.add(sf.nameRu.toLowerCase());
          list.push({
            key: `sub_${cSlug}_${sf.level}_${sf.nameRu}`,
            group: 'class',
            badge: `${sf.level} ур. · ${subDef?.nameRu}`,
            title: sf.nameRu,
            body: sf.body
          });
        }
      }
    }

    for (const fSlug of hero.featSlugs) {
      const f = compendium.feats.find((x) => x.slug === fSlug);
      if (f) {
        seenTitles.add(f.nameRu.toLowerCase());
        list.push({
          key: `feat_${f.slug}`,
          group: 'feats',
          badge: `Черта · ${f.source}`,
          title: f.nameRu,
          body: f.summary
        });
      }
    }

    for (let i = 0; i < hero.traitsAndFeatures.length; i++) {
      const tr = hero.traitsAndFeatures[i];
      if (seenTitles.has(tr.title.toLowerCase())) continue;
      if (isMetaBoilerplateFeature(tr.title, tr.body, Boolean(hero.subclassSlug))) continue;
      list.push({
        key: `tr_${i}_${tr.title}`,
        group: 'race',
        badge: tr.source,
        title: tr.title,
        body: tr.body
      });
    }

    return list;
  }, [hero, compendium.classes, compendium.subclasses, compendium.feats, compendium.featurePools]);

  const visibleFeatures = allSheetFeatures.filter((f) => featureFilter === 'all' || f.group === featureFilter);

  const totalWeight = hero.inventory.reduce((sum, i) => sum + i.qty * i.weightLb, 0);
  const carryCapacity = hero.abilities.str * 15;
  const trackWeight = hero.trackWeight ?? true;
  const hpRatio = Math.max(0, Math.min(1, hero.currentHp / Math.max(1, effectiveMaxHp)));
  const attunements = hero.attunements || [];
  const activeAttunementCount = attunements.filter((a) => a.active).length;

  const handleHpChange = async (mode: 'damage' | 'heal' | 'temphp') => {
    const val = Number(hpInput) || 0;
    if (val <= 0) return;
    const effectiveDmgType = dmgType ? (dmgType as DamageTypeId) : undefined;
    const res = applyDamageOrHeal({ ...hero, maxHp: effectiveMaxHp }, val, mode, effectiveDmgType);
    const fixedSheet = { ...res.nextSheet, maxHp: hero.maxHp };
    const dmgName = effectiveDmgType
      ? compendium.damageTypes.find((d) => d.id === effectiveDmgType)?.nameRu.toLowerCase() || ''
      : '';
    const msg =
      mode === 'damage'
        ? `получает ${res.effectiveAmount} урона${dmgName ? ` (${dmgName})` : ''}${res.modifierLabel ? ` [${res.modifierLabel}]` : ''} → ХП ${fixedSheet.currentHp}/${effectiveMaxHp}`
        : mode === 'heal'
          ? `исцеляет ${res.effectiveAmount} ХП → ${fixedSheet.currentHp}/${effectiveMaxHp}`
          : `получает ${res.effectiveAmount} временных хитов`;

    await saveCharacter(fixedSheet, msg);
    setHpInput('');
    if (res.concentrationDc && hero.concentrationSpell) {
      pushConcentrationAlert({
        characterId: hero.id,
        characterName: hero.name,
        spellName: hero.concentrationSpell,
        dc: res.concentrationDc
      });
    }
  };

  const handleQuickHpDelta = async (delta: number) => {
    const mode: 'damage' | 'heal' = delta < 0 ? 'damage' : 'heal';
    const val = Math.abs(delta);
    const res = applyDamageOrHeal({ ...hero, maxHp: effectiveMaxHp }, val, mode);
    const fixedSheet = { ...res.nextSheet, maxHp: hero.maxHp };
    const msg =
      mode === 'damage'
        ? `получает ${res.effectiveAmount} урона → ХП ${fixedSheet.currentHp}/${effectiveMaxHp}`
        : `исцеляет ${res.effectiveAmount} ХП → ${fixedSheet.currentHp}/${effectiveMaxHp}`;
    await saveCharacter(fixedSheet, msg);
    if (res.concentrationDc && hero.concentrationSpell) {
      pushConcentrationAlert({
        characterId: hero.id,
        characterName: hero.name,
        spellName: hero.concentrationSpell,
        dc: res.concentrationDc
      });
    }
  };

  const handleConsumeCombatItem = async (item: InventoryItem, actionVerb = 'использует') => {
    const nextInv =
      item.qty <= 1
        ? hero.inventory.filter((x) => x.id !== item.id)
        : hero.inventory.map((x) => (x.id === item.id ? { ...x, qty: x.qty - 1 } : x));
    setLastConsumedCombatItem({ ...item, qty: 1 });
    await saveCharacter({ ...hero, inventory: nextInv }, `${actionVerb} «${item.nameRu}»`);
  };

  const handleUndoCombatItem = async () => {
    if (!lastConsumedCombatItem) return;
    const target = lastConsumedCombatItem;
    const existing = hero.inventory.find(
      (x) => x.id === target.id || x.nameRu.toLowerCase() === target.nameRu.toLowerCase()
    );
    const nextInv = existing
      ? hero.inventory.map((x) => (x.id === existing.id ? { ...x, qty: x.qty + 1 } : x))
      : [...hero.inventory, { ...target, qty: 1 }];
    setLastConsumedCombatItem(null);
    await saveCharacter({ ...hero, inventory: nextInv }, `возвращает «${target.nameRu}»`);
  };

  const findLowestAvailableSlotCircle = (minCircle: number): number | null => {
    if (minCircle <= 0) return null;
    const regular = hero.spellSlots
      .filter((s) => s.level >= minCircle && s.used < s.max)
      .sort((a, b) => a.level - b.level)[0];
    if (regular) return regular.level;
    if (
      pactSlotInfo &&
      pactSlotInfo.isStandaloneMulticlass &&
      pactSlotInfo.level >= minCircle &&
      pactSlotInfo.used < pactSlotInfo.max
    ) {
      return pactSlotInfo.level;
    }
    return null;
  };

  const handleAdjustHitDiePool = async (die: number, deltaUsed: number, healRollVal?: number) => {
    const nextByDie: Record<string, number> = {};
    for (const p of hitDicePools) {
      nextByDie[`d${p.die}`] = p.used;
    }
    const pool = hitDicePools.find((p) => p.die === die);
    if (!pool) return;
    const nextPoolUsed = Math.max(0, Math.min(pool.max, pool.used + deltaUsed));
    if (nextPoolUsed === pool.used) return;
    nextByDie[`d${die}`] = nextPoolUsed;
    const totalUsed = Object.values(nextByDie).reduce((s, n) => s + n, 0);

    let nextHp = hero.currentHp;
    let logMsg: string | undefined;
    if (deltaUsed > 0 && typeof healRollVal === 'number') {
      const conMod = abilityMod(hero.abilities.con);
      const heal = Math.max(1, healRollVal + conMod);
      nextHp = Math.min(effectiveMaxHp, hero.currentHp + heal);
      logMsg = `тратит кость хитов d${die} (${healRollVal}${formatSigned(conMod)}) → +${heal} ХП`;
    }

    await saveCharacter(
      {
        ...hero,
        hitDiceUsed: totalUsed,
        hitDiceUsedByClass: nextByDie,
        currentHp: nextHp
      },
      logMsg
    );
  };

  const handleUpdateResource = async (resObj: ClassResourceState, nextCurrent: number) => {
    const clamped = Math.max(0, Math.min(resObj.max, nextCurrent));
    const existsInHero = hero.resources.some((r) => r.id === resObj.id);
    const nextList = existsInHero
      ? hero.resources.map((r) => (r.id === resObj.id ? { ...r, current: clamped } : r))
      : [...hero.resources, { ...resObj, current: clamped }];
    await saveCharacter({ ...hero, resources: nextList });
  };

  const toggleSaveProf = async (abKey: AbilityKey) => {
    const exists = hero.savingThrowProficiencies.includes(abKey);
    const next = exists
      ? hero.savingThrowProficiencies.filter((k) => k !== abKey)
      : [...hero.savingThrowProficiencies, abKey];
    await saveCharacter({ ...hero, savingThrowProficiencies: next });
  };

  const toggleSkillProf = async (sk: SkillKey) => {
    const isProf = hero.skillProficiencies.includes(sk);
    const isExp = hero.skillExpertise.includes(sk);
    let nextProf = [...hero.skillProficiencies];
    let nextExp = [...hero.skillExpertise];
    if (!isProf) {
      nextProf.push(sk);
    } else if (!isExp) {
      nextExp.push(sk);
    } else {
      nextProf = nextProf.filter((x) => x !== sk);
      nextExp = nextExp.filter((x) => x !== sk);
    }
    await saveCharacter({ ...hero, skillProficiencies: nextProf, skillExpertise: nextExp });
  };

  const toggleSpellPrepared = async (slug: string) => {
    if (!isPrepOrBookCaster || externalSpellSet.has(slug) || autoSubclassMap.has(slug)) return;
    const base = hero.preparedSpells ?? hero.knownOrPreparedSpells;
    const isPrep = base.includes(slug);
    const nextPrep = isPrep ? base.filter((s) => s !== slug) : [...base, slug];
    await saveCharacter({ ...hero, preparedSpells: nextPrep });
  };

  const spendSpellSlotForLevel = async (circle: number) => {
    if (circle <= 0) return;
    // Prefer regular slot of that circle if available; otherwise Warlock Pact slot if matching/higher
    const slotIdx = hero.spellSlots.findIndex((s) => s.level === circle && s.used < s.max);
    if (slotIdx >= 0) {
      const nextSlots = hero.spellSlots.map((s, idx) =>
        idx === slotIdx ? { ...s, used: Math.min(s.max, s.used + 1) } : s
      );
      await saveCharacter({ ...hero, spellSlots: nextSlots }, `тратит ячейку ${circle}-го круга`);
      return;
    }
    if (pactSlotInfo && pactSlotInfo.isStandaloneMulticlass && pactSlotInfo.level >= circle && pactSlotInfo.used < pactSlotInfo.max) {
      await saveCharacter(
        { ...hero, pactSlotsUsed: pactSlotInfo.used + 1 },
        `тратит ячейку договора (${pactSlotInfo.level}-й круг)`
      );
    }
  };

  const handlePortraitUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        saveCharacter({ ...hero, portraitDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const openBlankCustomAttack = () => {
    setEditingAttack({
      id: `atk_custom_${Date.now()}`,
      weaponSlug: null,
      nameRu: 'Безоружный удар',
      ability: hero.abilities.dex > hero.abilities.str && hero.classSlug === 'monk' ? 'dex' : 'str',
      proficient: true,
      magicBonus: 0,
      damageDice: hero.classSlug === 'monk' ? '1d4' : '1',
      damageType: 'дробящий',
      properties: [],
      notes: ''
    });
  };

  // Shared Renderers for Combat Blocks (used in both Standard & Combat Mode so state & UX stay 100% unified!)
  const renderAcInitSpeedBlock = () => (
      <div className="grid grid-cols-3 gap-3 items-stretch text-center tabular">
        <button
          type="button"
          onClick={() => setArmorModalOpen(true)}
          title={acInfo.breakdown}
          className="min-h-[84px] rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] py-2.5 px-2 flex flex-col items-center justify-center gap-1.5 hover:bg-[var(--bg-elevated)] cursor-pointer"
        >
          <span className="text-3xl font-extrabold leading-none text-[var(--fg-primary)]">
            {acInfo.total}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
            <Icon name="shield" className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
            <span>КД</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setArmorModalOpen(true)}
          title={`Инициатива: ${initInfo.breakdown}`}
          className="min-h-[84px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] py-2.5 px-2 flex flex-col items-center justify-center gap-1.5 hover:bg-[var(--bg-elevated)] cursor-pointer"
        >
          <span className="text-3xl font-extrabold leading-none text-[var(--fg-primary)]">
            {formatSigned(initInfo.total)}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
            <Icon name="bolt" className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
            <span>Инициатива</span>
          </span>
        </button>

        <div className="min-h-[84px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] py-2.5 px-2 flex flex-col items-center justify-center gap-1.5">
          <span
            className={`text-3xl font-extrabold leading-none ${
              effectiveSpeed > hero.speed
                ? 'text-[var(--status-hp)]'
                : effectiveSpeed < hero.speed
                  ? 'text-[var(--status-warn)]'
                  : 'text-[var(--fg-primary)]'
            }`}
          >
            {effectiveSpeed}
            <span className="text-xs font-semibold text-[var(--fg-muted)] ml-0.5">фт</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
            <Icon name="boot" className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
            <span>Скорость</span>
          </span>
        </div>
      </div>
  );

  const renderArmorAndShieldBar = () => (
      /* 1-Click Shield (+2 AC) & Equipped Armor Bar */
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] px-4 py-2.5 space-y-2 text-xs no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            title={hero.shieldEquipped ? 'Щит надет и даёт +2 к КД' : 'Отметьте, если герой держит щит (+2 к КД)'}
            className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer inline-flex items-center gap-2 tabular select-none motion-expo ${
              hero.shieldEquipped
                ? 'bg-[var(--bg-elevated)] text-[var(--fg-primary)] border-[var(--border-strong)]'
                : 'bg-[var(--bg-canvas)] text-[var(--fg-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
          >
            <input
              type="checkbox"
              checked={hero.shieldEquipped}
              onChange={() =>
                saveCharacter(
                  { ...hero, shieldEquipped: !hero.shieldEquipped },
                  hero.shieldEquipped ? 'убирает щит' : 'берёт в руку щит (+2 КД)'
                )
              }
              className="w-3.5 h-3.5 accent-[var(--accent-bronze)] cursor-pointer"
            />
            <span>Щит (+2 КД)</span>
          </label>

          <div className="flex items-center gap-1.5 flex-1 min-w-[150px]">
            <select
              aria-label="Быстрый выбор надетого доспеха"
              value={hero.equippedArmorSlug || ''}
              onChange={(e) =>
                saveCharacter({
                  ...hero,
                  equippedArmorSlug: e.target.value || null
                })
              }
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-semibold text-xs text-[var(--fg-primary)] focus:outline-none cursor-pointer"
            >
              <option value="">Без доспеха</option>
              {compendium.armor
                .filter((a) => a.category !== 'shield')
                .map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.nameRu} (
                    {a.addDex
                      ? a.maxDex < 99
                        ? `${a.baseAc} + ЛОВ, макс. ${a.maxDex}`
                        : `${a.baseAc} + ЛОВ`
                      : `КД ${a.baseAc}`}
                    )
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={() => setArmorModalOpen(true)}
              title="Настройка КД, Доспехов мага и Инициативы"
              className="px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--fg-secondary)] font-semibold cursor-pointer"
            >
              КД+
            </button>
          </div>
        </div>

        {armorWarnings.length > 0 && (
          <div className="pt-1.5 border-t border-[var(--border-subtle)] flex flex-wrap gap-1.5 text-[11px] text-[var(--status-warn)] font-medium">
            {armorWarnings.map((w, idx) => (
              <span key={idx} className="inline-flex items-center gap-1">
                <Icon name="alert" className="w-3.5 h-3.5 shrink-0" />
                <span>{w}</span>
              </span>
            ))}
          </div>
        )}
      </div>
  );

  const renderHpPlaque = (combatQuick = false) => (
    <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 space-y-3">
      <div className="flex items-center justify-between text-xs text-[var(--fg-muted)] tabular">
        <span className="inline-flex items-center gap-1.5">
          <Icon name="heart" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Макс. хиты:</span>{' '}
          {editingMaxHp ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Math.max(1, Math.min(999, Math.round(Number(directMaxHpDraft) || hero.maxHp)));
                const nextEffMax = Math.max(
                  1,
                  Math.floor((parsed + effectMods.maxHpBonus) * (hero.exhaustion >= 4 ? 0.5 : 1))
                );
                const wasFull = hero.currentHp === effectiveMaxHp;
                const nextCurrent = wasFull ? nextEffMax : Math.min(hero.currentHp, nextEffMax);
                saveCharacter({ ...hero, maxHp: parsed, currentHp: nextCurrent });
                setEditingMaxHp(false);
              }}
              className="inline-flex items-center"
            >
              <input
                type="number"
                min={1}
                max={999}
                autoFocus
                value={directMaxHpDraft}
                onChange={(e) => setDirectMaxHpDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setEditingMaxHp(false);
                }}
                onBlur={() => {
                  const parsed = Math.max(1, Math.min(999, Math.round(Number(directMaxHpDraft) || hero.maxHp)));
                  const nextEffMax = Math.max(
                    1,
                    Math.floor((parsed + effectMods.maxHpBonus) * (hero.exhaustion >= 4 ? 0.5 : 1))
                  );
                  const wasFull = hero.currentHp === effectiveMaxHp;
                  const nextCurrent = wasFull ? nextEffMax : Math.min(hero.currentHp, nextEffMax);
                  saveCharacter({ ...hero, maxHp: parsed, currentHp: nextCurrent });
                  setEditingMaxHp(false);
                }}
                aria-label="Изменить базовый максимум хитов"
                className="w-16 px-1.5 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm font-extrabold text-[var(--fg-primary)] tabular"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDirectMaxHpDraft(String(hero.maxHp));
                setEditingMaxHp(true);
              }}
              title="Нажмите, чтобы изменить базовый максимум хитов"
              className="text-sm font-extrabold text-[var(--fg-primary)] hover:underline underline-offset-2 decoration-dotted cursor-pointer"
            >
              {effectiveMaxHp}
            </button>
          )}
          {effectMods.maxHpBonus > 0 ? ` (+${effectMods.maxHpBonus} эффект)` : ''}
        </span>
        <button
          type="button"
          onClick={() => setDefenseModalOpen(true)}
          className="text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] underline underline-offset-2 no-print cursor-pointer"
        >
          Сопр. / Имм. / Уязв.
        </button>
      </div>

      <div className="flex items-baseline justify-between gap-3 tabular">
        <div>
          {editingCurrentHp ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = Math.max(0, Math.min(effectiveMaxHp, Number(directHpDraft) || 0));
                saveCharacter({
                  ...hero,
                  currentHp: parsed,
                  deathSaves: parsed > 0 ? { successes: 0, failures: 0 } : hero.deathSaves
                });
                setEditingCurrentHp(false);
              }}
              className="inline-flex items-center gap-1.5"
            >
              <input
                type="number"
                min={0}
                max={effectiveMaxHp}
                autoFocus
                value={directHpDraft}
                onChange={(e) => setDirectHpDraft(e.target.value)}
                onBlur={() => {
                  const parsed = Math.max(0, Math.min(effectiveMaxHp, Number(directHpDraft) || 0));
                  saveCharacter({
                    ...hero,
                    currentHp: parsed,
                    deathSaves: parsed > 0 ? { successes: 0, failures: 0 } : hero.deathSaves
                  });
                  setEditingCurrentHp(false);
                }}
                aria-label="Прямой ввод текущих хитов"
                className="w-20 px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-2xl font-bold tabular"
              />
              <span className="text-base text-[var(--fg-muted)]">/ {effectiveMaxHp}</span>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDirectHpDraft(String(hero.currentHp));
                setEditingCurrentHp(true);
              }}
              title="Нажмите, чтобы вписать текущие хиты напрямую"
              className="text-3xl font-bold text-[var(--fg-primary)] leading-none hover:opacity-75 cursor-pointer text-left"
            >
              {hero.currentHp}
              {hero.tempHp > 0 && (
                <span className="text-xl font-bold text-[var(--status-arcane)] ml-1">+{hero.tempHp}</span>
              )}{' '}
              <span className="text-base font-normal text-[var(--fg-muted)]">/ {effectiveMaxHp}</span>
            </button>
          )}
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mt-1">
            Текущие хиты
          </div>
        </div>

        <div className="text-right">
          {editingTempHp ? (
            <input
              type="number"
              min={0}
              max={999}
              autoFocus
              value={directTempDraft}
              onChange={(e) => setDirectTempDraft(e.target.value)}
              onBlur={() => {
                const parsed = Math.max(0, Number(directTempDraft) || 0);
                saveCharacter({ ...hero, tempHp: parsed });
                setEditingTempHp(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const parsed = Math.max(0, Number(directTempDraft) || 0);
                  saveCharacter({ ...hero, tempHp: parsed });
                  setEditingTempHp(false);
                }
              }}
              aria-label="Прямой ввод временных хитов"
              className="w-16 px-2 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-lg font-bold text-right text-[var(--status-arcane)] tabular"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setDirectTempDraft(String(hero.tempHp));
                setEditingTempHp(true);
              }}
              title="Нажмите, чтобы задать временные хиты (списываются при уроне первыми)"
              className="px-2.5 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-lg font-bold text-[var(--status-arcane)] leading-tight cursor-pointer"
            >
              {hero.tempHp > 0 ? `+${hero.tempHp}` : '0'}
            </button>
          )}
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mt-1">
            Временные хиты
          </div>
        </div>
      </div>

      <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden flex">
        <div
          className={`h-full transition-[width] duration-200 ${
            hero.currentHp === 0
              ? 'bg-[var(--status-danger)]'
              : hpRatio <= 0.35
                ? 'bg-[var(--status-warn)]'
                : 'bg-[var(--status-hp)]'
          }`}
          style={{
            width: `${(hero.currentHp / Math.max(1, Math.max(effectiveMaxHp, hero.currentHp + hero.tempHp))) * 100}%`
          }}
        />
        {hero.tempHp > 0 && (
          <div
            className="h-full bg-[var(--status-arcane)] transition-[width] duration-200"
            style={{
              width: `${(hero.tempHp / Math.max(1, Math.max(effectiveMaxHp, hero.currentHp + hero.tempHp))) * 100}%`
            }}
          />
        )}
      </div>

      {/* Active Resistances / Immunities / Vulnerabilities Chips */}
      {(hero.resistances.length > 0 ||
        effectMods.extraResistances.length > 0 ||
        hero.immunities.length > 0 ||
        hero.vulnerabilities.length > 0) && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {Array.from(new Set([...hero.resistances, ...effectMods.extraResistances])).map((dt) => (
            <DamageRuneBadge
              key={`res_${dt}`}
              type={dt}
              label={`Сопр: ${compendium.damageTypes.find((d) => d.id === dt)?.shortRu || dt}`}
            />
          ))}
          {hero.immunities.map((dt) => (
            <DamageRuneBadge
              key={`imm_${dt}`}
              type={dt}
              label={`Имм: ${compendium.damageTypes.find((d) => d.id === dt)?.shortRu || dt}`}
            />
          ))}
          {hero.vulnerabilities.map((dt) => (
            <DamageRuneBadge
              key={`vul_${dt}`}
              type={dt}
              label={`Уязв: ${compendium.damageTypes.find((d) => d.id === dt)?.shortRu || dt}`}
            />
          ))}
        </div>
      )}

      {/* Damage / Heal Quick Input (Always has optional damage type, blank by default!) */}
      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 text-xs no-print">
        {combatQuick && (
          <div className="grid grid-cols-4 gap-1.5 tabular">
            {([-5, -1, 1, 5] as const).map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => handleQuickHpDelta(delta)}
                className={`py-1 rounded-lg border font-bold cursor-pointer motion-expo ${
                  delta < 0
                    ? 'bg-[var(--status-danger-soft)] border-[var(--status-danger)]/40 text-[var(--status-danger)] hover:border-[var(--status-danger)]'
                    : 'bg-[var(--status-hp-soft)] border-[var(--status-hp)]/40 text-[var(--status-hp)] hover:border-[var(--status-hp)]'
                }`}
              >
                {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="number"
            min={1}
            max={999}
            value={hpInput}
            onChange={(e) => setHpInput(e.target.value)}
            placeholder="Число..."
            aria-label="Значение урона или лечения"
            className="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none font-bold tabular text-[var(--fg-primary)] placeholder:font-normal placeholder:text-[var(--fg-muted)]"
          />
          <select
            value={dmgType}
            onChange={(e) => setDmgType(e.target.value as DamageTypeId | '')}
            aria-label="Вид урона (необязательно)"
            className="flex-1 min-w-[110px] px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--fg-secondary)] focus:text-[var(--fg-primary)] focus:outline-none"
          >
            <option value="">Вид урона…</option>
            {compendium.damageTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.nameRu}
              </option>
            ))}
          </select>
        </div>

        <div className={`grid ${combatQuick ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5`}>
          <button
            type="button"
            disabled={!hpInput || Number(hpInput) <= 0}
            onClick={() => handleHpChange('damage')}
            className="btn-chamfer btn-chamfer-sm btn-chamfer-danger text-xs disabled:opacity-45 justify-center"
          >
            − Урон
          </button>
          <button
            type="button"
            disabled={!hpInput || Number(hpInput) <= 0}
            onClick={() => handleHpChange('heal')}
            className="btn-chamfer btn-chamfer-sm btn-chamfer-success text-xs disabled:opacity-45 justify-center"
          >
            + ХП
          </button>
          {combatQuick && (
            <button
              type="button"
              disabled={!hpInput || Number(hpInput) <= 0}
              onClick={() => handleHpChange('temphp')}
              className="btn-chamfer btn-chamfer-sm text-xs disabled:opacity-45 justify-center text-[var(--status-arcane)]"
            >
              + Врем.
            </button>
          )}
        </div>
      </div>
    </section>
  );

  const renderHitDiceAndDeathSaves = () => {
    const primaryPool = hitDicePools.find((p) => p.used < p.max) || hitDicePools[0];
    const conMod = abilityMod(hero.abilities.con);
    return (
      <div className="grid grid-cols-2 gap-2.5 text-xs">
        {/* Multiclass-Accurate Hit Dice Box (Live Tabletop Dice Friendly!) */}
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="space-y-1.5 tabular">
              {hitDicePools.map((pool) => {
                const avail = pool.max - pool.used;
                return (
                  <div key={pool.die} className="flex items-center justify-between gap-1.5">
                    <span className="font-semibold text-[var(--fg-secondary)]">d{pool.die}</span>
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={avail <= 0}
                        aria-label={`Списать кость d${pool.die}`}
                        onClick={() => handleAdjustHitDiePool(pool.die, 1)}
                        className="w-5 h-5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] disabled:opacity-35 font-bold cursor-pointer no-print"
                      >
                        −
                      </button>
                      <span className="min-w-[36px] text-center font-bold text-sm text-[var(--fg-primary)]">
                        {avail}/{pool.max}
                      </span>
                      <button
                        type="button"
                        disabled={pool.used <= 0}
                        aria-label={`Вернуть кость d${pool.die}`}
                        onClick={() => handleAdjustHitDiePool(pool.die, -1)}
                        className="w-5 h-5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] disabled:opacity-35 font-bold cursor-pointer no-print"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {primaryPool && (
              <div className="pt-1.5 border-t border-[var(--border-subtle)] flex items-center gap-1 no-print tabular">
                <input
                  type="number"
                  min={1}
                  max={primaryPool.die}
                  value={liveHitDieRoll}
                  onChange={(e) => setLiveHitDieRoll(e.target.value)}
                  aria-label="Результат броска живой кости хитов"
                  title={`Впишите результат на кубе d${primaryPool.die} (автоматически прибавится ТЕЛ ${formatSigned(conMod)})`}
                  className="w-10 px-1 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center font-bold text-[11px]"
                />
                <button
                  type="button"
                  disabled={primaryPool.used >= primaryPool.max}
                  onClick={() =>
                    handleAdjustHitDiePool(
                      primaryPool.die,
                      1,
                      Math.max(1, Math.min(primaryPool.die, Number(liveHitDieRoll) || 1))
                    )
                  }
                  className="flex-1 py-1 px-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 border border-[var(--border-subtle)] font-semibold text-[11px] truncate cursor-pointer"
                >
                  Лечить ({formatSigned(conMod)})
                </button>
              </div>
            )}
          </div>
          <div className="mt-2 pt-1.5 border-t border-[var(--border-subtle)] text-center text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
            Кости хитов
          </div>
        </section>

        {/* Death Saves Box (Zero virtual dice — pure tactile checkboxes for live table!) */}
        <section
          className={`rounded-2xl bg-[var(--bg-surface)] border p-3 flex flex-col justify-between ${
            hero.currentHp === 0 ? 'border-2 border-[var(--status-danger)]' : 'border-[var(--border-strong)]'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[var(--fg-secondary)]">Успехи</span>
              <div className="inline-flex gap-1.5">
                {[1, 2, 3].map((n) => {
                  const filled = hero.deathSaves.successes >= n;
                  return (
                    <button
                      key={n}
                      type="button"
                      aria-label={`Успех спасброска от смерти ${n}`}
                      onClick={() =>
                        saveCharacter({
                          ...hero,
                          deathSaves: {
                            ...hero.deathSaves,
                            successes: hero.deathSaves.successes === n ? n - 1 : n
                          }
                        })
                      }
                      className={`w-3.5 h-3.5 rune-pip border cursor-pointer ${
                        filled
                          ? 'bg-[var(--status-hp)] border-[var(--status-hp)]'
                          : 'border-[var(--border-strong)] bg-transparent'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[var(--fg-secondary)]">Провалы</span>
              <div className="inline-flex gap-1.5">
                {[1, 2, 3].map((n) => {
                  const filled = hero.deathSaves.failures >= n;
                  return (
                    <button
                      key={n}
                      type="button"
                      aria-label={`Провал спасброска от смерти ${n}`}
                      onClick={() =>
                        saveCharacter({
                          ...hero,
                          deathSaves: {
                            ...hero.deathSaves,
                            failures: hero.deathSaves.failures === n ? n - 1 : n
                          }
                        })
                      }
                      className={`w-3.5 h-3.5 rune-pip border cursor-pointer ${
                        filled
                          ? 'bg-[var(--status-danger)] border-[var(--status-danger)]'
                          : 'border-[var(--border-strong)] bg-transparent'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {(hero.currentHp === 0 || hero.deathSaves.successes > 0 || hero.deathSaves.failures > 0) && (
              <div className="pt-1 flex items-center gap-1 no-print">
                {hero.currentHp === 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      saveCharacter(
                        { ...hero, currentHp: 1, deathSaves: { successes: 0, failures: 0 } },
                        'выбрасывает 20 на живом кубе и приходит в сознание с 1 ХП'
                      )
                    }
                    className="flex-1 py-1 px-1.5 rounded-lg bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-bold text-[10px] cursor-pointer"
                  >
                    Нат. 20 → 1 ХП
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    saveCharacter({ ...hero, deathSaves: { successes: 0, failures: 0 } })
                  }
                  className="py-1 px-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] font-medium text-[var(--fg-secondary)] cursor-pointer"
                >
                  Сброс
                </button>
              </div>
            )}
          </div>
          <div className="mt-2 pt-1.5 border-t border-[var(--border-subtle)] text-center text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
            Спасброски смерти
          </div>
        </section>
      </div>
    );
  };

  const renderResourcesBlock = (compactCombat = false, embedded = false) => (
    <section
      className={
        embedded
          ? 'pb-3.5 border-b border-[var(--border-subtle)] space-y-2.5 text-xs'
          : 'rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5 space-y-2.5 text-xs'
      }
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
          Ресурсы класса и расы
        </span>
        <span className="text-[10px] text-[var(--fg-muted)]">↺ кор. / длин. отдых</span>
      </div>

      {displayResources.length > 0 ? (
        <div className="divide-y divide-[var(--border-subtle)]">
          {displayResources.map((res) => (
            <div key={res.id} className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 tabular">
              <div className="min-w-0">
                <span className="font-semibold text-[var(--fg-primary)] truncate block">{res.nameRu}</span>
                <span className="text-[10px] text-[var(--fg-muted)]">
                  {res.reset === 'short' ? '↺ короткий отдых' : '↺ длинный отдых'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleUpdateResource(res, res.current - 1)}
                  className="w-6 h-6 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] font-bold cursor-pointer"
                >
                  −
                </button>
                <span className="w-11 text-center font-bold text-[var(--fg-primary)]">
                  {res.current}/{res.max}
                </span>
                <button
                  type="button"
                  onClick={() => handleUpdateResource(res, res.current + 1)}
                  className="w-6 h-6 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] font-bold cursor-pointer"
                >
                  +
                </button>
                {res.id.startsWith('res_') && !compactCombat && (
                  <button
                    type="button"
                    aria-label={`Удалить ресурс ${res.nameRu}`}
                    onClick={() =>
                      saveCharacter({
                        ...hero,
                        resources: hero.resources.filter((r) => r.id !== res.id)
                      })
                    }
                    className="text-[var(--fg-muted)] hover:text-[var(--status-danger)] ml-0.5 cursor-pointer no-print"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[var(--fg-muted)]">Нет активных счётчиков ресурсов.</p>
      )}

      {!compactCombat && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newResourceName.trim()) return;
            const m = Math.max(1, Number(newResourceMax) || 1);
            saveCharacter({
              ...hero,
              resources: [
                ...hero.resources,
                {
                  id: `res_${Date.now()}`,
                  nameRu: newResourceName.trim(),
                  current: m,
                  max: m,
                  reset: newResourceReset
                }
              ]
            });
            setNewResourceName('');
          }}
          className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-1.5 no-print"
        >
          <input
            type="text"
            value={newResourceName}
            onChange={(e) => setNewResourceName(e.target.value)}
            placeholder="Свой счётчик (напр. Везунчик)"
            className="flex-1 min-w-[130px] px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
          />
          <input
            type="number"
            min={1}
            max={99}
            value={newResourceMax}
            onChange={(e) => setNewResourceMax(e.target.value)}
            aria-label="Максимум ресурса"
            className="w-12 px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] tabular text-center"
          />
          <select
            value={newResourceReset}
            onChange={(e) => setNewResourceReset(e.target.value as 'short' | 'long')}
            aria-label="Восстановление ресурса"
            className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px]"
          >
            <option value="short">Кор.</option>
            <option value="long">Длин.</option>
          </select>
          <button
            type="submit"
            className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] font-semibold cursor-pointer"
          >
            +
          </button>
        </form>
      )}
    </section>
  );

  const getAttackAmmoSpec = (atk: CharacterAttack) => {
    const low = atk.nameRu.toLowerCase();
    const hasAmmoProp = (atk.properties || []).some((p) => p.toLowerCase().includes('боеприпас'));
    if (low.includes('арбалет')) {
      return { defaultName: 'Арбалетные болты', matchRe: /болт/i, defaultQty: 20 };
    }
    if (low.includes('лук')) {
      return { defaultName: 'Стрелы', matchRe: /стрел/i, defaultQty: 20 };
    }
    if (low.includes('пращ')) {
      return { defaultName: 'Снаряды для пращи', matchRe: /снаряд|пул/i, defaultQty: 20 };
    }
    if (low.includes('духов')) {
      return { defaultName: 'Иглы для духовой трубки', matchRe: /игл/i, defaultQty: 50 };
    }
    if (hasAmmoProp) {
      return { defaultName: 'Боеприпасы', matchRe: /стрел|болт|боеприпас|снаряд|игл/i, defaultQty: 20 };
    }
    return null;
  };

  const adjustAttackAmmo = (
    spec: { defaultName: string; matchRe: RegExp; defaultQty: number },
    delta: number
  ) => {
    const idx = hero.inventory.findIndex((it) => spec.matchRe.test(it.nameRu));
    if (idx >= 0) {
      const target = hero.inventory[idx];
      const nextQty = Math.max(0, target.qty + delta);
      const nextInv = hero.inventory.map((it, i) => (i === idx ? { ...it, qty: nextQty } : it));
      saveCharacter(
        { ...hero, inventory: nextInv },
        delta < 0 ? `тратит боеприпас (${target.nameRu}: ${nextQty})` : `пополняет ${target.nameRu} (${nextQty})`
      );
    } else if (delta > 0) {
      const nextInv: InventoryItem[] = [
        ...hero.inventory,
        {
          id: `ammo_${Date.now()}`,
          nameRu: spec.defaultName,
          qty: delta,
          weightLb: 0.05
        }
      ];
      saveCharacter({ ...hero, inventory: nextInv }, `добавляет ${spec.defaultName} (${delta})`);
    }
  };

  const renderAttacksAndCantripsBlock = () => {
    const filteredAttacks = hero.attacks.filter((atk) => {
      if (attackActionFilter === 'all' || attackActionFilter === 'action') return true;
      if (attackActionFilter === 'bonus') {
        return (atk.properties || []).some((p) => p.toLowerCase().includes('лёгк') || p.toLowerCase().includes('легк'));
      }
      if (attackActionFilter === 'limited') {
        return (
          Boolean(getAttackAmmoSpec(atk)) ||
          (atk.properties || []).some((p) => p.toLowerCase().includes('метательн'))
        );
      }
      return true;
    });

    const filteredCantrips = combatCantrips.filter(({ spell }) => {
      if (attackActionFilter === 'all') return true;
      if (attackActionFilter === 'action') return spell.actionType === 'action';
      if (attackActionFilter === 'bonus') return spell.actionType === 'bonus';
      return false;
    });

    return (
    <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 text-xs space-y-2.5">
      {/* Action Economy Header: Extra Attacks & Active Fighting Style */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-base font-bold text-[var(--fg-primary)]">
            <Icon name="sword" className="w-4 h-4 text-[var(--fg-secondary)] shrink-0" />
            <span>Атаки и заговоры</span>
          </span>
          <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold tabular text-[var(--fg-primary)]">
            Атак за действие: {attacksPerAction}
          </span>
          {activeFightingStylesRu.map((stName) => (
            <span
              key={stName}
              className="px-2 py-0.5 rounded-md bg-[var(--status-hp-soft)] text-[var(--status-hp)] text-[11px] font-semibold"
            >
              {stName}
            </span>
          ))}
        </div>
        {effectMods.attackModeHint !== 'normal' && (
          <span
            className={`px-2 py-0.5 rounded font-bold text-[11px] ${
              effectMods.attackModeHint === 'advantage'
                ? 'bg-[var(--status-hp-soft)] text-[var(--status-hp)]'
                : 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
            }`}
          >
            {effectMods.attackModeHint === 'advantage' ? 'Преимущество на атаки' : 'Помеха на атаки'}
          </span>
        )}
      </div>

      {/* Quick Action Filters: Все | Действие | Бонус | С использованиями */}
      <div className="flex flex-wrap items-center gap-1 no-print" role="tablist" aria-label="Фильтр действий">
        {(
          [
            ['all', 'Все'],
            ['action', 'Действие'],
            ['bonus', 'Бонус'],
            ['limited', 'С использованиями']
          ] as [AttackActionFilter, string][]
        ).map(([fKey, fLabel]) => (
          <button
            key={fKey}
            type="button"
            role="tab"
            aria-selected={attackActionFilter === fKey}
            onClick={() => setAttackActionFilter(fKey)}
            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
              attackActionFilter === fKey
                ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                : 'bg-[var(--bg-elevated)] text-[var(--fg-secondary)] border-[var(--border-subtle)] hover:text-[var(--fg-primary)]'
            }`}
          >
            {fLabel}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[1fr_68px_108px] gap-2 pb-1 border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
        <span>Оружие / Заговор</span>
        <span className="text-center">Попадание</span>
        <span className="text-right">Урон</span>
      </div>

      <div className="divide-y divide-[var(--border-subtle)]">
        {filteredAttacks.map((atk) => {
          const statMod = abilityMod(hero.abilities[atk.ability]) + atk.magicBonus;
          const styleB = computeWeaponStyleBonuses(hero, atk, compendium);
          const toHit = statMod + (atk.proficient ? pb : 0) + effectMods.attackFlatBonus + styleB.hitBonus;
          const dmgFlat =
            statMod + (atk.ability === 'str' ? effectMods.meleeDamageFlatBonus : 0) + styleB.dmgBonus;
          const effDice = getEffectiveWeaponDamageDice(atk);
          const dmgFormula = `${effDice}${dmgFlat !== 0 ? formatSigned(dmgFlat) : ''}${effectMods.weaponDamageDiceSuffix}`;
          const versatile = isVersatileWeapon(atk);
          const atkElemStyle = resolveElementRowStyle(atk.damageType);
          const ammoSpec = getAttackAmmoSpec(atk);
          const ammoItem = ammoSpec ? hero.inventory.find((it) => ammoSpec.matchRe.test(it.nameRu)) || null : null;

          return (
            <div
              key={atk.id}
              style={atkElemStyle}
              className={`py-2.5 space-y-1.5 ${atkElemStyle ? 'elem-row-grad px-2 -mx-2 rounded-lg' : ''}`}
            >
              <div className="grid grid-cols-[1fr_68px_108px] gap-2 items-center tabular">
                <div className="min-w-0">
                  <div className="text-[15px] font-bold text-[var(--fg-primary)] flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingAttack({ ...atk })}
                      title="Настроить атаку (характеристика, бонус +1/+2/+3, кость, заметки)"
                      className="hover:underline text-left truncate cursor-pointer"
                    >
                      {atk.nameRu}
                      {atk.magicBonus > 0 ? ` +${atk.magicBonus}` : ''}
                    </button>
                    {versatile && (
                      <button
                        type="button"
                        onClick={() =>
                          saveCharacter({
                            ...hero,
                            attacks: hero.attacks.map((a) =>
                              a.id === atk.id ? { ...a, twoHanded: !a.twoHanded } : a
                            )
                          })
                        }
                        title="Переключить хват Универсального оружия (1 рука / 2 руки)"
                        className={`px-1.5 py-0.2 rounded border text-[10px] font-bold cursor-pointer no-print ${
                          atk.twoHanded
                            ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                            : 'bg-[var(--bg-elevated)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {atk.twoHanded ? '2H' : '1H'}
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--fg-muted)] truncate flex items-center gap-1">
                    <span>{ABILITIES.find((a) => a.key === atk.ability)?.shortRu} ·</span>
                    <DamageTypeIcon type={atk.damageType} className="w-3 h-3" />
                    <span className="truncate">{atk.damageType}</span>
                    {!atk.proficient ? ' · без влад.' : ''}
                    {styleB.styleTag ? (
                      <span className="ml-1 font-semibold text-[var(--status-hp)]">· {styleB.styleTag}</span>
                    ) : null}
                  </div>
                </div>

                {/* Live Dice Reference To-Hit Badge */}
                <div className="py-1 px-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-extrabold text-center text-base text-[var(--fg-primary)]">
                  {formatSigned(toHit)}
                  {effectMods.attackDiceSuffix && (
                    <span className="text-[10px] text-[var(--status-hp)] block leading-none">
                      {effectMods.attackDiceSuffix}
                    </span>
                  )}
                </div>

                {/* Live Dice Reference Damage Formula */}
                <div className="py-1 px-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-extrabold text-right text-sm text-[var(--fg-primary)] truncate">
                  {dmgFormula}
                </div>
              </div>

              {/* Compact Ammo Counter for Bows / Crossbows / Slings */}
              {ammoSpec && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] tabular no-print">
                  <span className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)]">
                    <Icon name="ammo" className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                    <span>{ammoItem ? ammoItem.nameRu : ammoSpec.defaultName}:</span>
                    <strong
                      className={`font-extrabold ${
                        ammoItem && ammoItem.qty === 0 ? 'text-[var(--status-danger)]' : 'text-[var(--fg-primary)]'
                      }`}
                    >
                      {ammoItem ? ammoItem.qty : 0}
                    </strong>
                  </span>
                  <div className="inline-flex items-center gap-1">
                    {ammoItem ? (
                      <>
                        <button
                          type="button"
                          disabled={ammoItem.qty <= 0}
                          onClick={() => adjustAttackAmmo(ammoSpec, -1)}
                          aria-label={`Потратить 1 (${ammoItem.nameRu})`}
                          className="px-2 py-0.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] font-bold text-[var(--fg-primary)] disabled:opacity-40 cursor-pointer"
                        >
                          −1
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustAttackAmmo(ammoSpec, 1)}
                          aria-label={`Добавить 1 (${ammoItem.nameRu})`}
                          className="px-1.5 py-0.5 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--fg-secondary)] cursor-pointer"
                        >
                          +1
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => adjustAttackAmmo(ammoSpec, ammoSpec.defaultQty)}
                        className="px-2 py-0.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] font-semibold text-[var(--fg-secondary)] cursor-pointer"
                      >
                        + {ammoSpec.defaultQty} в рюкзак
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Property Rule Chips & Notes */}
              {((atk.properties && atk.properties.length > 0) || atk.notes) && (
                <div className="flex flex-wrap items-center gap-1">
                  {(atk.properties || []).map((prop) => (
                    <button
                      key={prop}
                      type="button"
                      onClick={() => setInspectedPropHint(lookupWeaponPropertyHint(prop))}
                      className="px-1.5 py-0.2 rounded bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] text-[var(--fg-secondary)] cursor-pointer"
                    >
                      {prop}
                    </button>
                  ))}
                  {atk.notes && (
                    <span className="text-[10px] text-[var(--fg-muted)] italic ml-1">{atk.notes}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Combat Cantrips auto-listed right inside Attacks & Cantrips! */}
        {filteredCantrips.map(({ spell, scaledDmg, hitOrSave, isSave }) => {
          const cantripDmgType = resolveSpellDamageType(spell);
          const cantripElemStyle = resolveElementRowStyle(cantripDmgType);
          return (
          <div
            key={`cantrip_${spell.slug}`}
            style={cantripElemStyle}
            className={`py-2 grid grid-cols-[1fr_68px_108px] gap-2 items-center tabular ${
              cantripElemStyle ? 'elem-row-grad px-2 -mx-2 rounded-lg' : ''
            }`}
          >
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => setInspectedSpell(spell)}
                className="text-[15px] font-bold text-[var(--fg-primary)] hover:underline text-left truncate block max-w-full cursor-pointer"
              >
                {spell.nameRu}
              </button>
              <div className="text-xs text-[var(--fg-muted)] truncate">
                Заговор · {spell.range}
              </div>
            </div>
            <div
              className={`py-1 px-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-center font-extrabold ${
                isSave ? 'text-[10px] leading-tight text-[var(--fg-secondary)]' : 'text-sm text-[var(--fg-primary)]'
              }`}
            >
              {hitOrSave}
            </div>
            <div className="py-1 px-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-extrabold text-right text-[var(--status-arcane)] flex items-center justify-end gap-1 min-w-0">
              <DamageTypeIcon type={cantripDmgType} className="w-3.5 h-3.5" />
              <span className="truncate">{scaledDmg}</span>
            </div>
          </div>
          );
        })}

        {filteredAttacks.length === 0 && filteredCantrips.length === 0 && !(attackActionFilter === 'limited' && displayResources.length > 0) && (
          <p className="py-3 text-[var(--fg-muted)] text-center">
            {attackActionFilter === 'all'
              ? 'Оружие или боевые заговоры ещё не добавлены.'
              : attackActionFilter === 'bonus'
                ? 'Нет лёгкого парного оружия или боевых заговоров за бонусное действие.'
                : 'Нет атак с боеприпасами или ограниченным числом использований.'}
          </p>
        )}
      </div>

      {attackActionFilter === 'limited' && displayResources.length > 0 && (
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          {renderResourcesBlock(true, true)}
        </div>
      )}

      <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 no-print">
        <button
          type="button"
          onClick={() => setWeaponModalOpen(true)}
          className="text-xs font-semibold text-[var(--fg-primary)] hover:underline cursor-pointer"
        >
          + Оружие из справочника
        </button>
        <button
          type="button"
          onClick={openBlankCustomAttack}
          className="text-xs font-semibold text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] hover:underline cursor-pointer"
        >
          + Своя атака
        </button>
      </div>
    </section>
    );
  };

  const renderSlotPipsBar = () => (
    <div className="space-y-2 text-xs">
      {/* Warlock Pact Magic Slots (Short Rest Recharge!) */}
      {pactSlotInfo && (
        <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 px-2.5 rounded-xl bg-[var(--status-arcane-soft)]/50 border border-[var(--status-arcane)]/30">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[var(--status-arcane)] tabular">
              Магия договора ({pactSlotInfo.level} круг)
            </span>
            <span className="text-[10px] text-[var(--fg-secondary)]">↺ кор. отдых</span>
          </div>
          <div className="flex items-center gap-1.5 tabular">
            {Array.from({ length: pactSlotInfo.max }, (_, pIdx) => {
              const avail = pactSlotInfo.max - pactSlotInfo.used;
              const filled = pIdx < avail;
              return (
                <button
                  key={pIdx}
                  type="button"
                  aria-label={`Ячейка договора ${pactSlotInfo.level} круга`}
                  onClick={() => {
                    const nextUsed = filled
                      ? Math.min(pactSlotInfo.max, pactSlotInfo.used + 1)
                      : Math.max(0, pactSlotInfo.used - 1);
                    if (pactSlotInfo.isStandaloneMulticlass) {
                      saveCharacter({ ...hero, pactSlotsUsed: nextUsed });
                    } else {
                      const nextSlots = hero.spellSlots.map((s, idx) =>
                        idx === 0 ? { ...s, used: nextUsed } : s
                      );
                      saveCharacter({ ...hero, spellSlots: nextSlots });
                    }
                  }}
                  className={`w-4 h-4 rounded-full border cursor-pointer ${
                    filled
                      ? 'bg-[var(--status-arcane)] border-[var(--status-arcane)]'
                      : 'bg-transparent border-[var(--border-strong)]'
                  }`}
                />
              );
            })}
            <span className="text-[var(--fg-secondary)] font-semibold ml-1">
              {pactSlotInfo.max - pactSlotInfo.used}/{pactSlotInfo.max}
            </span>
          </div>
        </div>
      )}

      {/* Standard Spellcasting Slots (1-9) */}
      {hero.spellSlots.length > 0 && !(pactSlotInfo && !pactSlotInfo.isStandaloneMulticlass) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {hero.spellSlots.map((slot, sIdx) => {
            const avail = slot.max - slot.used;
            return (
              <div key={slot.level} className="flex items-center gap-1.5">
                <span className="font-bold text-[var(--fg-secondary)] tabular">{slot.level} кр.</span>
                <div className="flex items-center gap-1">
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
                          saveCharacter({ ...hero, spellSlots: nextSlots });
                        }}
                        className={`w-3 h-3 rune-pip border cursor-pointer ${
                          filled
                            ? 'bg-[var(--status-arcane)] border-[var(--status-arcane)]'
                            : 'bg-transparent border-[var(--border-strong)]'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="text-[var(--fg-muted)] tabular text-[11px]">
                  {avail}/{slot.max}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`max-w-[1400px] mx-auto px-3 sm:px-5 lg:px-6 pt-5 pb-24 ${
        isCombatMode ? 'combat-landscape-compact-wrap' : ''
      }`}
    >
      <input
        ref={portraitFileRef}
        type="file"
        accept="image/*"
        onChange={handlePortraitUpload}
        className="hidden"
      />

      {/* CONCENTRATION ALERT BANNER (Live Physical Dice Ready — Zero Virtual Rolls!) */}
      {heroConcAlert && (
        <div className="mb-4 py-2.5 px-4 rounded-xl bg-[var(--status-warn-soft)] border border-[var(--status-warn)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Icon name="focus" className="w-4 h-4 text-[var(--status-warn)] shrink-0" />
            <span>
              Проверка Концентрации на <strong>«{heroConcAlert.spellName}»</strong> — бросьте живой спасбросок{' '}
              <strong className="tabular">
                ТЕЛ ({formatSigned(conSaveBonus)}
                {effectMods.saveDiceSuffix})
              </strong>{' '}
              со <strong className="tabular">Сл {heroConcAlert.dc}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => dismissConcentrationAlert(hero.id, false)}
              className="px-3 py-1 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-semibold cursor-pointer"
            >
              Удержал
            </button>
            <button
              type="button"
              onClick={() => dismissConcentrationAlert(hero.id, true)}
              className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--status-danger)] font-semibold cursor-pointer"
            >
              Сбросить концентрацию
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          TOP HEADER BANNER (Canonical 6-Field Header in Standard Mode, Ultra-Compact 2-Row in Combat Mode)
      ===================================================================== */}
      <header
        className={`rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] ${
          isCombatMode
            ? 'p-3 combat-landscape-header'
            : mobileHeaderExpanded
              ? 'p-4 sm:p-5'
              : 'p-3 xl:p-4'
        }`}
      >
        <div
          className={`grid grid-cols-1 xl:grid-cols-12 ${
            isCombatMode ? 'gap-2 items-center' : 'gap-4 xl:items-stretch'
          }`}
        >
          {/* Left Identity Box: Full-Height Portrait + Hero Name + Level & Active Effects side-by-side */}
          <div
            className={`${
              isCombatMode ? 'xl:col-span-12' : 'xl:col-span-5'
            } flex items-center justify-between gap-3 min-w-0`}
          >
            <div
              className={`flex items-center ${
                isCombatMode || !mobileHeaderExpanded ? 'gap-3 xl:gap-4' : 'gap-4'
              } min-w-0 flex-1`}
            >
              <button
                type="button"
                onClick={() => setPortraitModalOpen(true)}
                title="Открыть профиль, портрет и личную информацию героя"
                className="shrink-0 rounded-2xl hover:opacity-90 cursor-pointer focus:outline-none"
              >
                <PortraitCrest
                  crest={hero.portraitCrest}
                  portraitDataUrl={hero.portraitDataUrl}
                  alt={hero.name}
                  className={
                    isCombatMode
                      ? 'w-10 h-10'
                      : mobileHeaderExpanded
                        ? 'w-24 h-24 xl:w-36 xl:h-36'
                        : 'w-14 h-14 xl:w-36 xl:h-36'
                  }
                />
              </button>
              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <div className="flex items-center gap-2 min-w-0">
                  {characters.length > 1 ? (
                    <select
                      aria-label="Переключить героя"
                      value={hero.id}
                      onChange={(e) => openCharacterSheet(e.target.value)}
                      className={`max-w-full font-display font-extrabold text-[var(--fg-primary)] bg-transparent border-b border-transparent hover:border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none cursor-pointer truncate pr-1 ${
                        isCombatMode
                          ? 'text-lg leading-tight'
                          : mobileHeaderExpanded
                            ? 'text-2xl sm:text-3xl leading-tight'
                            : 'text-xl xl:text-3xl leading-tight'
                      }`}
                    >
                      {characters.map((c) => (
                        <option key={c.id} value={c.id} className="text-sm font-normal">
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={hero.name}
                      onChange={(e) => saveCharacter({ ...hero, name: e.target.value })}
                      aria-label="Имя персонажа"
                      className={`w-full min-w-[110px] font-display font-extrabold text-[var(--fg-primary)] bg-transparent border-b border-transparent hover:border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none truncate ${
                        isCombatMode
                          ? 'text-lg leading-tight'
                          : mobileHeaderExpanded
                            ? 'text-2xl sm:text-3xl leading-tight'
                            : 'text-xl xl:text-3xl leading-tight'
                      }`}
                    />
                  )}
                </div>

                <div className={`${isCombatMode ? 'mt-0.5' : 'mt-2'} flex flex-wrap items-center gap-2 text-xs`}>
                  {isCombatMode ? (
                    <span className="text-[11px] text-[var(--fg-secondary)] font-medium truncate">
                      {raceFullLabelRu} · {formatClassLevelsLabelRu(hero, compendium)} · БМ +{pb}
                    </span>
                  ) : (
                    <>
                      {!mobileHeaderExpanded && (
                        <span className="xl:hidden text-[11px] text-[var(--fg-secondary)] font-medium truncate">
                          {formatClassLevelsLabelRu(hero, compendium)} · {raceFullLabelRu}
                        </span>
                      )}
                      <span className={mobileHeaderExpanded ? 'inline-flex flex-wrap items-center gap-2' : 'hidden xl:inline-flex xl:flex-wrap xl:items-center xl:gap-2'}>
                        <button
                          type="button"
                          onClick={() => setLevelUpOpen(true)}
                          className="btn-chamfer btn-chamfer-sm text-xs tabular no-print"
                        >
                          <Icon name="plus" className="w-3 h-3" />
                          <span>Уровень {hero.level}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEffectsModalOpen(true)}
                          className={`btn-chamfer btn-chamfer-sm text-xs no-print ${
                            activeEffectsCount > 0 ? 'btn-chamfer-primary' : ''
                          }`}
                        >
                          <Icon name="spark" className="w-3.5 h-3.5" />
                          <span>Что на мне сейчас</span>
                          {activeEffectsCount > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-white/20 tabular">
                              {activeEffectsCount}
                            </span>
                          )}
                        </button>
                      </span>
                    </>
                  )}
                </div>

                {/* Active Buffs / Conditions / Concentration Chips right under Level + Effects */}
                {sheetMode === 'standard' &&
                  ((hero.activeEffects || []).length > 0 ||
                    hero.conditions.length > 0 ||
                    hero.exhaustion > 0 ||
                    Boolean(hero.concentrationSpell)) && (
                    <div
                      className={`mt-2 ${
                        mobileHeaderExpanded ? 'flex' : 'hidden xl:flex'
                      } flex-wrap items-center gap-1.5 no-print`}
                    >
                      {(hero.activeEffects || []).map((slug) => {
                        const eff = (compendium.effects || []).find((e) => e.slug === slug);
                        const isDebuff = eff?.category === 'debuff';
                        return (
                          <button
                            key={slug}
                            type="button"
                            onClick={() => setEffectsModalOpen(true)}
                            className={`status-pennant cursor-pointer ${
                              isDebuff ? 'status-pennant-blight' : 'status-pennant-hp'
                            }`}
                          >
                            {eff?.nameRu || slug}
                          </button>
                        );
                      })}

                      {hero.conditions.map((cSlug) => {
                        const cDef = compendium.conditions.find((c) => c.slug === cSlug);
                        return (
                          <button
                            key={cSlug}
                            type="button"
                            onClick={() => setEffectsModalOpen(true)}
                            style={resolveConditionStyle(cSlug)}
                            className="status-pennant status-pennant-cond cursor-pointer"
                          >
                            {cDef?.nameRu || cSlug}
                          </button>
                        );
                      })}

                      {hero.exhaustion > 0 && (
                        <button
                          type="button"
                          onClick={() => setEffectsModalOpen(true)}
                          className={`status-pennant cursor-pointer ${
                            hero.exhaustion >= 4 ? 'status-pennant-danger' : 'status-pennant-warn'
                          }`}
                        >
                          Истощение {hero.exhaustion}
                        </button>
                      )}

                      {hero.concentrationSpell && (
                        <button
                          type="button"
                          onClick={() => saveCharacter({ ...hero, concentrationSpell: null }, 'прекращает Концентрацию')}
                          title="Снять Концентрацию"
                          className="status-pennant status-pennant-warn cursor-pointer"
                        >
                          <Icon name="focus" className="w-3.5 h-3.5 shrink-0" />
                          <span>Конц.: {hero.concentrationSpell} ×</span>
                        </button>
                      )}
                    </div>
                  )}
              </div>
            </div>

            {sheetMode === 'standard' && (
              <button
                type="button"
                onClick={() => setMobileHeaderExpanded((v) => !v)}
                aria-expanded={mobileHeaderExpanded}
                aria-label={mobileHeaderExpanded ? 'Свернуть шапку' : 'Развернуть шапку'}
                className="xl:hidden px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] shrink-0 cursor-pointer no-print"
              >
                {mobileHeaderExpanded ? 'Свернуть ▴' : 'Ещё ▾'}
              </button>
            )}

            {/* Inline Mode Switcher in the 1st row when in Combat / Combat 2 Mode */}
            {isCombatMode && (
              <div
                role="group"
                aria-label="Режим отображения листа"
                className="xl:hidden inline-flex p-0.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[11px] shrink-0 no-print"
              >
                <button
                  type="button"
                  onClick={() => setSheetMode('standard')}
                  aria-label="Стандартный лист"
                  title="Стандартный лист"
                  className="px-2 py-1 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                >
                  <Icon name="book" className="w-3 h-3" />
                  <span>Лист</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSheetMode('combat')}
                  aria-label="Боевой режим"
                  title="Боевой режим (вариант 1)"
                  className={`px-2 py-1 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    sheetMode === 'combat'
                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                      : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  <Icon name="sword" className="w-3 h-3" />
                  <span>Бой</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSheetMode('combat2')}
                  aria-label="Боевой режим 2"
                  title="Боевой режим 2 (фильтр действий в Ударах)"
                  className={`px-2 py-1 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer ${
                    sheetMode === 'combat2'
                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                      : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  <span>Бой 2</span>
                </button>
              </div>
            )}
          </div>

          {/* Right Side (Standard Mode): 6-Field Meta Grid + Compact Export Strip aligned to bottom */}
          {sheetMode === 'standard' && (
            <div
              className={`xl:col-span-7 ${
                mobileHeaderExpanded ? 'flex' : 'hidden xl:flex'
              } flex-col justify-between gap-3 pt-3 xl:pt-0 border-t xl:border-t-0 xl:border-l border-[var(--border-subtle)] xl:pl-5`}
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 text-sm">
                <div>
                  <button
                    type="button"
                    onClick={() => setLevelUpOpen(true)}
                    className="text-[15px] font-bold text-[var(--fg-primary)] hover:underline text-left truncate block w-full cursor-pointer"
                  >
                    {formatClassLevelsLabelRu(hero, compendium)}
                  </button>
                  <div className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)] border-t border-[var(--border-subtle)] mt-0.5 pt-0.5">
                    Класс и уровень
                  </div>
                </div>

                <div>
                  <div className="text-[15px] font-bold text-[var(--fg-primary)] truncate">{hero.backgroundNameRu || bg?.nameRu || hero.backgroundSlug}</div>
                  <div className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)] border-t border-[var(--border-subtle)] mt-0.5 pt-0.5">
                    Предыстория
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={hero.playerName}
                    onChange={(e) => saveCharacter({ ...hero, playerName: e.target.value })}
                    aria-label="Имя игрока"
                    className="w-full text-[15px] font-bold text-[var(--fg-primary)] bg-transparent focus:outline-none truncate"
                  />
                  <div className="text-[11px] text-[var(--fg-muted)] border-t border-[var(--border-subtle)] mt-0.5 pt-0.5">
                    Имя игрока
                  </div>
                </div>

                <div>
                  <div className="font-semibold text-[var(--fg-primary)] truncate" title={raceFullLabelRu}>
                    {raceFullLabelRu}
                  </div>
                  <div className="text-[11px] text-[var(--fg-muted)] border-t border-[var(--border-subtle)] mt-0.5 pt-0.5">
                    Раса и происхождение
                  </div>
                </div>

                <div>
                  <div className="font-semibold text-[var(--fg-primary)] truncate">
                    {ALIGNMENTS_3X3.find((a) => a.code === hero.alignment)?.nameRu || hero.alignment || '—'}
                  </div>
                  <div className="text-[11px] text-[var(--fg-muted)] border-t border-[var(--border-subtle)] mt-0.5 pt-0.5">
                    Мировоззрение
                  </div>
                </div>

                <div>
                  <input
                    type="number"
                    min={0}
                    value={hero.xp}
                    onChange={(e) => saveCharacter({ ...hero, xp: Math.max(0, Number(e.target.value) || 0) })}
                    aria-label="Опыт персонажа"
                    className="w-full font-semibold tabular text-[var(--fg-primary)] bg-transparent focus:outline-none"
                  />
                  <div className="text-[11px] text-[var(--fg-muted)] border-t border-[var(--border-subtle)] mt-0.5 pt-0.5">
                    Опыт (XP)
                  </div>
                </div>
              </div>

              {/* Bottom Right Strip: Mobile Mode Switcher + JSON / PDF Export */}
              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-center xl:justify-end gap-2 text-xs no-print">
                <div
                  role="group"
                  aria-label="Режим отображения листа"
                  className="xl:hidden inline-flex p-0.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setSheetMode('standard')}
                    aria-label="Стандартный лист"
                    title="Стандартный лист"
                    className="px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer bg-[var(--accent-bronze)] text-[var(--accent-ink)]"
                  >
                    <Icon name="book" className="w-3.5 h-3.5" />
                    <span>Лист</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheetMode('combat')}
                    aria-label="Боевой режим"
                    title="Боевой режим (вариант 1)"
                    className="px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                  >
                    <Icon name="sword" className="w-3.5 h-3.5" />
                    <span>Бой</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheetMode('combat2')}
                    aria-label="Боевой режим 2"
                    title="Боевой режим 2 (фильтр действий в Ударах)"
                    className="px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                  >
                    <span>Бой 2</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    downloadCharacterJson(`${hero.name.toLowerCase().replace(/\s+/g, '-')}.json`, hero);
                    setJsonExportedFeedback(true);
                    setTimeout(() => setJsonExportedFeedback(false), 2200);
                  }}
                  aria-label="Скачать резервную копию персонажа в файл JSON"
                  title="Сразу скачает файл .json с персонажем на устройство"
                  className="btn-chamfer btn-chamfer-sm text-xs"
                >
                  <Icon name="download" className="w-3.5 h-3.5" />
                  <span>{jsonExportedFeedback ? 'Скачано (.json) ✓' : 'Скачать JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPdfModalOpen(true)}
                  aria-label="Экспорт в PDF (стандартный лист D&D 2014 / 2024)"
                  title="Экспорт и печать в формате стандартного листа D&D (2014 и 2024)"
                  className="btn-chamfer btn-chamfer-sm text-xs"
                >
                  <Icon name="printer" className="w-3.5 h-3.5" />
                  <span>PDF (2014 / 2024)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* =====================================================================
          MODE A: DEDICATED COMBAT MODE ("БОЕВОЙ РЕЖИМ" & "БОЙ 2")
          Split "Удары" (weapons) & "Магия" (cantrips/spells) for hybrid classes!
      ===================================================================== */}
      {isCombatMode ? (
        (() => {
          const hasCombatMagic = Boolean(spellStats || heroSpells.length > 0);
          const showDeathSavesInCombat =
            hero.currentHp === 0 || hero.deathSaves.successes > 0 || hero.deathSaves.failures > 0;
          const selectedCombatFeature =
            allSheetFeatures.find((f) => f.key === activeCombatFeatureKey) || null;
          const athleticsTotal = computeSkillBonus(hero, 'athletics').total;
          const combatCantripBySlug = new Map(combatCantrips.map((c) => [c.spell.slug, c]));

          // Auto-surface potions & combat consumables directly from hero.inventory
          const isHealingPotionName = (name: string) => {
            const low = name.toLowerCase();
            return (
              low.includes('зелье леч') ||
              low.includes('зелье исцел') ||
              low.includes('зелье здоров') ||
              low.includes('potion of healing')
            );
          };
          const getHealingPotionFormula = (name: string): string => {
            const match = name.match(/(\d+d\d+(?:\s*\+\s*\d+)?)/i);
            if (match) return match[1].replace(/\s+/g, '');
            const low = name.toLowerCase();
            if (low.includes('величайш') || low.includes('supreme')) return '10d4+20';
            if (low.includes('превосходн') || low.includes('superior')) return '8d4+8';
            if (low.includes('больш') || low.includes('greater')) return '4d4+4';
            return '2d4+2';
          };
          const isOtherCombatConsumableName = (name: string) => {
            const low = name.toLowerCase();
            return (
              low.includes('зелье') ||
              low.includes('эликсир') ||
              low.includes('масло') ||
              low.includes('яд') ||
              low.includes('противояд') ||
              low.includes('святая вода') ||
              low.includes('алхимический огонь') ||
              low.includes('кислот') ||
              low.includes('свиток') ||
              low.includes('potion') ||
              low.includes('oil')
            );
          };
          const getPotionGlyphKind = (name: string): PotionGlyphKind => {
            const low = name.toLowerCase();
            if (isHealingPotionName(name)) {
              if (low.includes('величайш') || low.includes('превосходн') || low.includes('superior') || low.includes('supreme')) {
                return 'superior';
              }
              if (low.includes('больш') || low.includes('велик') || low.includes('greater')) {
                return 'greater';
              }
              return 'heal';
            }
            if (low.includes('масло') || low.includes('яд') || low.includes('oil') || low.includes('poison')) {
              return 'oil';
            }
            if (low.includes('эликсир') || low.includes('невидим') || low.includes('скорост') || low.includes('elixir')) {
              return 'elixir';
            }
            if (low.includes('алхимический огонь') || low.includes('кислот') || low.includes('святая вода')) {
              return 'fire';
            }
            return 'antidote';
          };
          const combatHealingPotions = hero.inventory.filter((it) => it.qty > 0 && isHealingPotionName(it.nameRu));
          const combatOtherPotions = hero.inventory.filter(
            (it) => it.qty > 0 && !isHealingPotionName(it.nameRu) && isOtherCombatConsumableName(it.nameRu)
          );

          const filteredCombatSpells = heroSpells
            .filter((sp) => sp.level === 0 || preparedSpellSet.has(sp.slug))
            .filter((sp) => combatSpellFilter === 'all' || sp.actionType === combatSpellFilter);

          const effectiveTab: CombatMobileTab =
            !hasCombatMagic && combatMobileTab === 'magic' ? 'attacks' : combatMobileTab;

          // Unified live combat statuses list (rendered directly above AC & HP; collapses into button if > 4)
          const combatStatusPills: {
            key: string;
            label: string;
            tone: 'warn' | 'hp' | 'danger' | 'cond';
            condSlug?: string;
            onClick: () => void;
          }[] = [];
          if (hero.concentrationSpell) {
            combatStatusPills.push({
              key: 'conc',
              label: `Конц.: ${hero.concentrationSpell} ×`,
              tone: 'warn',
              onClick: () => saveCharacter({ ...hero, concentrationSpell: null }, 'прекращает Концентрацию')
            });
          }
          for (const cSlug of hero.conditions) {
            const cDef = compendium.conditions.find((c) => c.slug === cSlug);
            combatStatusPills.push({
              key: `cond_${cSlug}`,
              label: cDef?.nameRu || cSlug,
              tone: 'cond',
              condSlug: cSlug,
              onClick: () => setEffectsModalOpen(true)
            });
          }
          if (hero.exhaustion > 0) {
            combatStatusPills.push({
              key: 'exh',
              label: `Истощение ${hero.exhaustion}`,
              tone: hero.exhaustion >= 4 ? 'danger' : 'warn',
              onClick: () => setEffectsModalOpen(true)
            });
          }
          for (const slug of hero.activeEffects || []) {
            const eff = (compendium.effects || []).find((e) => e.slug === slug);
            combatStatusPills.push({
              key: `eff_${slug}`,
              label: eff?.nameRu || slug,
              tone: 'hp',
              onClick: () => setEffectsModalOpen(true)
            });
          }
          for (const ce of hero.customEffects || []) {
            combatStatusPills.push({
              key: `ce_${ce.id}`,
              label: ce.nameRu,
              tone: 'hp',
              onClick: () => setEffectsModalOpen(true)
            });
          }
          const collapseStatuses = combatStatusPills.length > 4;
          const visibleStatuses = collapseStatuses ? combatStatusPills.slice(0, 3) : combatStatusPills;

          return (
            <div className="mt-3 space-y-3">
              {/* LIVE STATUSES (Rendered ONLY when active — zero "+ Статус" button when empty!) */}
              {combatStatusPills.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs no-print">
                  {visibleStatuses.map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={st.onClick}
                      style={st.tone === 'cond' && st.condSlug ? resolveConditionStyle(st.condSlug) : undefined}
                      className={`status-pennant cursor-pointer ${
                        st.tone === 'cond'
                          ? 'status-pennant-cond'
                          : st.tone === 'danger'
                            ? 'status-pennant-danger'
                            : st.tone === 'warn'
                              ? 'status-pennant-warn'
                              : 'status-pennant-hp'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                  {collapseStatuses && (
                    <button
                      type="button"
                      onClick={() => setEffectsModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-bold tabular cursor-pointer"
                    >
                      Статусы ({combatStatusPills.length})
                    </button>
                  )}
                </div>
              )}

              {/* FULL-WIDTH SLIM ACTION & SKILLS BAR RIGHT ABOVE AC & HP (Бой v1 only; hidden in Бой 2!) */}
              {!isCombatV2 && (
                <div className="grid grid-cols-2 gap-2 text-xs no-print">
                  <button
                    type="button"
                    onClick={() => setCombatActionsModalOpen(true)}
                    className="btn-chamfer btn-chamfer-sm w-full justify-center text-xs"
                  >
                    <Icon name="shield" className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Действия 5e</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCombatSkillsModalOpen(true)}
                    className="btn-chamfer btn-chamfer-sm w-full justify-center text-xs tabular"
                  >
                    <Icon name="eye" className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Навыки · {computePassiveScore(hero, 'perception')}</span>
                  </button>
                </div>
              )}

              <div className="combat-landscape-grid grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* ===========================================================
                    LEFT ZONE (5/12): GIANT AC + HP SCOREBOARD, QUICK ±HP,
                    MOBILE TABS, DEATH SAVES, GIANT 3×2 SAVES, RESOURCES, ACTIONS
                =========================================================== */}
                <div className="lg:col-span-5 space-y-3.5 combat-landscape-col-vitals">
                  {/* GIANT AC + HP SCOREBOARD */}
                  <div className="grid grid-cols-12 gap-2.5 tabular">
                    {/* Giant Clickable AC Shield Tile */}
                    <div className="col-span-4 rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] p-3 flex flex-col items-center justify-between text-center">
                      <button
                        type="button"
                        onClick={() =>
                          saveCharacter(
                            { ...hero, shieldEquipped: !hero.shieldEquipped },
                            hero.shieldEquipped ? 'убирает щит' : 'берёт в руку щит (+2 КД)'
                          )
                        }
                        title={acInfo.breakdown}
                        className="w-full flex flex-col items-center cursor-pointer hover:opacity-80"
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                          КД {hero.shieldEquipped ? '· Щит ✓' : ''}
                        </span>
                        <span className="text-4xl font-extrabold leading-none text-[var(--fg-primary)] mt-1.5">
                          {acInfo.total}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setArmorModalOpen(true)}
                        title="Настройка КД, доспеха, Доспехов мага и Инициативы"
                        className="mt-2 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--fg-secondary)] cursor-pointer no-print"
                      >
                        {hero.shieldEquipped ? 'Снять щит / КД+' : '+ Щит / КД+'}
                      </button>
                    </div>

                    {/* Giant HP Tile with Speed, Initiative, Concentration & Bar */}
                    <div className="col-span-8 rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] p-3 flex flex-col justify-between gap-2">
                      <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--fg-muted)]">
                        <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider">
                          <Icon name="heart" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                          <span>Хиты</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setArmorModalOpen(true)}
                          title={`Инициатива: ${initInfo.breakdown}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-0.5">
                            <Icon name="bolt" className="w-3 h-3" />
                            {formatSigned(initInfo.total)}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5">
                            <Icon name="boot" className="w-3 h-3" />
                            {effectiveSpeed} фт
                          </span>
                        </button>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        {editingCurrentHp ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const parsed = Math.max(0, Math.min(effectiveMaxHp, Number(directHpDraft) || 0));
                              saveCharacter({
                                ...hero,
                                currentHp: parsed,
                                deathSaves: parsed > 0 ? { successes: 0, failures: 0 } : hero.deathSaves
                              });
                              setEditingCurrentHp(false);
                            }}
                            className="inline-flex items-baseline gap-1"
                          >
                            <input
                              type="number"
                              min={0}
                              max={effectiveMaxHp}
                              autoFocus
                              value={directHpDraft}
                              onChange={(e) => setDirectHpDraft(e.target.value)}
                              onBlur={() => {
                                const parsed = Math.max(0, Math.min(effectiveMaxHp, Number(directHpDraft) || 0));
                                saveCharacter({
                                  ...hero,
                                  currentHp: parsed,
                                  deathSaves: parsed > 0 ? { successes: 0, failures: 0 } : hero.deathSaves
                                });
                                setEditingCurrentHp(false);
                              }}
                              aria-label="Прямой ввод текущих хитов"
                              className="w-20 px-2 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-3xl font-extrabold tabular"
                            />
                            <span className="text-sm text-[var(--fg-muted)]">/ {effectiveMaxHp}</span>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setDirectHpDraft(String(hero.currentHp));
                              setEditingCurrentHp(true);
                            }}
                            title="Нажмите, чтобы вписать текущие хиты напрямую"
                            className="text-4xl font-extrabold leading-none text-[var(--fg-primary)] hover:opacity-75 cursor-pointer text-left"
                          >
                            {hero.currentHp}
                            {hero.tempHp > 0 && (
                              <span className="text-xl font-bold text-[var(--status-arcane)] ml-1">
                                +{hero.tempHp}
                              </span>
                            )}{' '}
                            <span className="text-base font-normal text-[var(--fg-muted)]">
                              / {effectiveMaxHp}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setDefenseModalOpen(true)}
                          className="text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--fg-primary)] underline underline-offset-2 shrink-0 cursor-pointer no-print"
                        >
                          Сопр.
                        </button>
                      </div>

                      <div className="w-full h-3 rounded-full bg-[var(--bg-elevated)] overflow-hidden flex">
                        <div
                          className={`h-full transition-[width] duration-200 ${
                            hero.currentHp === 0
                              ? 'bg-[var(--status-danger)]'
                              : hpRatio <= 0.35
                                ? 'bg-[var(--status-warn)]'
                                : 'bg-[var(--status-hp)]'
                          }`}
                          style={{
                            width: `${(hero.currentHp / Math.max(1, Math.max(effectiveMaxHp, hero.currentHp + hero.tempHp))) * 100}%`
                          }}
                        />
                        {hero.tempHp > 0 && (
                          <div
                            className="h-full bg-[var(--status-arcane)] transition-[width] duration-200"
                            style={{
                              width: `${(hero.tempHp / Math.max(1, Math.max(effectiveMaxHp, hero.currentHp + hero.tempHp))) * 100}%`
                            }}
                          />
                        )}
                      </div>

                      {(hero.resistances.length > 0 ||
                        effectMods.extraResistances.length > 0 ||
                        hero.immunities.length > 0 ||
                        hero.vulnerabilities.length > 0 ||
                        armorWarnings.length > 0) && (
                        <div className="flex flex-wrap gap-1 text-[10px]">
                          {Array.from(new Set([...hero.resistances, ...effectMods.extraResistances])).map((dt) => (
                            <span
                              key={`cres_${dt}`}
                              className="px-1.5 py-0.5 rounded bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-semibold"
                            >
                              Сопр: {compendium.damageTypes.find((d) => d.id === dt)?.shortRu || dt}
                            </span>
                          ))}
                          {hero.immunities.map((dt) => (
                            <span
                              key={`cimm_${dt}`}
                              className="px-1.5 py-0.5 rounded bg-[var(--status-arcane-soft)] text-[var(--status-arcane)] font-semibold"
                            >
                              Имм: {compendium.damageTypes.find((d) => d.id === dt)?.shortRu || dt}
                            </span>
                          ))}
                          {hero.vulnerabilities.map((dt) => (
                            <span
                              key={`cvul_${dt}`}
                              className="px-1.5 py-0.5 rounded bg-[var(--status-danger-soft)] text-[var(--status-danger)] font-semibold"
                            >
                              Уязв: {compendium.damageTypes.find((d) => d.id === dt)?.shortRu || dt}
                            </span>
                          ))}
                          {armorWarnings.map((w, idx) => (
                            <span
                              key={`cwarn_${idx}`}
                              className="px-1.5 py-0.5 rounded bg-[var(--status-warn-soft)] text-[var(--status-warn)] font-semibold"
                            >
                              {w}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* THUMB-FRIENDLY BIG ±HP BUTTONS + EXACT DAMAGE/HEAL INPUT */}
                  <div className="space-y-2 no-print">
                    <div className="grid grid-cols-4 gap-2 tabular">
                      {([-5, -1, 1, 5] as const).map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => handleQuickHpDelta(delta)}
                          className={`py-2 rounded-xl border font-extrabold text-sm cursor-pointer motion-expo ${
                            delta < 0
                              ? 'bg-[var(--status-danger-soft)] border-[var(--status-danger)]/50 text-[var(--status-danger)] hover:border-[var(--status-danger)]'
                              : 'bg-[var(--status-hp-soft)] border-[var(--status-hp)]/50 text-[var(--status-hp)] hover:border-[var(--status-hp)]'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-2 flex flex-wrap items-center gap-1.5 text-xs">
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={hpInput}
                        onChange={(e) => setHpInput(e.target.value)}
                        placeholder="Число..."
                        aria-label="Значение урона или лечения"
                        className="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none font-bold tabular text-[var(--fg-primary)]"
                      />
                      <select
                        value={dmgType}
                        onChange={(e) => setDmgType(e.target.value as DamageTypeId | '')}
                        aria-label="Вид урона (необязательно)"
                        className="flex-1 min-w-[100px] px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--fg-secondary)] focus:outline-none"
                      >
                        <option value="">Вид урона…</option>
                        {compendium.damageTypes.map((dt) => (
                          <option key={dt.id} value={dt.id}>
                            {dt.nameRu}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!hpInput || Number(hpInput) <= 0}
                        onClick={() => handleHpChange('damage')}
                        className="btn-chamfer btn-chamfer-sm btn-chamfer-danger text-xs disabled:opacity-40"
                      >
                        − Урон
                      </button>
                      <button
                        type="button"
                        disabled={!hpInput || Number(hpInput) <= 0}
                        onClick={() => handleHpChange('heal')}
                        className="btn-chamfer btn-chamfer-sm btn-chamfer-success text-xs disabled:opacity-40"
                      >
                        + ХП
                      </button>
                      <button
                        type="button"
                        disabled={!hpInput || Number(hpInput) <= 0}
                        onClick={() => handleHpChange('temphp')}
                        className="btn-chamfer btn-chamfer-sm text-xs disabled:opacity-40 text-[var(--status-arcane)]"
                      >
                        + Вр
                      </button>
                    </div>

                    {/* Healing Potions Belt (Flat BG3 Flasks — tap any flask to drink -1) */}
                    {(combatHealingPotions.length > 0 || (lastConsumedCombatItem && isHealingPotionName(lastConsumedCombatItem.nameRu))) && (
                      <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 space-y-2 tabular text-xs">
                        {combatHealingPotions.map((pot) => {
                          const formula = getHealingPotionFormula(pot.nameRu);
                          const cleanName = pot.nameRu.replace(/\s*\(\d+d\d+(?:\s*\+\s*\d+)?\)\s*/i, '').trim();
                          const glyphKind = getPotionGlyphKind(pot.nameRu);
                          return (
                            <div key={pot.id} className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="font-bold text-[var(--fg-primary)] truncate">{cleanName}</span>
                                <span className="font-extrabold text-[var(--status-hp)] ml-1.5">{formula}</span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {pot.qty <= 5 ? (
                                  Array.from({ length: pot.qty }, (_, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() => handleConsumeCombatItem(pot, 'выпивает (бонусным действием)')}
                                      title={`Выпить ${cleanName} (${formula}, −1)`}
                                      aria-label={`Выпить ${cleanName}`}
                                      className="p-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-[var(--fg-primary)] cursor-pointer motion-expo active:scale-90"
                                    >
                                      <PotionGlyph kind={glyphKind} className="w-6 h-6" />
                                    </button>
                                  ))
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleConsumeCombatItem(pot, 'выпивает (бонусным действием)')}
                                    title={`Выпить ${cleanName} (${formula}, −1)`}
                                    className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-[var(--fg-primary)] inline-flex items-center gap-1 font-extrabold cursor-pointer motion-expo active:scale-95"
                                  >
                                    <PotionGlyph kind={glyphKind} className="w-6 h-6" />
                                    <span>×{pot.qty}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {lastConsumedCombatItem && isHealingPotionName(lastConsumedCombatItem.nameRu) && (
                          <div className="pt-1.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[var(--fg-muted)] truncate">
                              Выпито: <strong className="text-[var(--fg-primary)]">{lastConsumedCombatItem.nameRu}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={handleUndoCombatItem}
                              className="px-2 py-0.5 rounded-md bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-bold shrink-0 cursor-pointer"
                            >
                              Отменить
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* CONDITIONAL DEATH SAVES (Appears automatically at 0 HP or when marked) */}
                  {showDeathSavesInCombat && (
                    <section className="rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--status-danger)] p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--status-danger)]">
                          Спасброски от смерти
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            saveCharacter({ ...hero, deathSaves: { successes: 0, failures: 0 } })
                          }
                          className="text-[11px] text-[var(--fg-secondary)] hover:underline cursor-pointer"
                        >
                          Сбросить
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[var(--status-hp)]">Успехи</span>
                          <div className="inline-flex gap-1.5">
                            {[1, 2, 3].map((n) => {
                              const filled = hero.deathSaves.successes >= n;
                              return (
                                <button
                                  key={n}
                                  type="button"
                                  aria-label={`Успех спасброска от смерти ${n}`}
                                  onClick={() =>
                                    saveCharacter({
                                      ...hero,
                                      deathSaves: {
                                        ...hero.deathSaves,
                                        successes: hero.deathSaves.successes === n ? n - 1 : n
                                      }
                                    })
                                  }
                                  className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                                    filled
                                      ? 'bg-[var(--status-hp)] border-[var(--status-hp)]'
                                      : 'border-[var(--border-strong)] bg-transparent'
                                  }`}
                                />
                              );
                            })}
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[var(--status-danger)]">Провалы</span>
                          <div className="inline-flex gap-1.5">
                            {[1, 2, 3].map((n) => {
                              const filled = hero.deathSaves.failures >= n;
                              return (
                                <button
                                  key={n}
                                  type="button"
                                  aria-label={`Провал спасброска от смерти ${n}`}
                                  onClick={() =>
                                    saveCharacter({
                                      ...hero,
                                      deathSaves: {
                                        ...hero.deathSaves,
                                        failures: hero.deathSaves.failures === n ? n - 1 : n
                                      }
                                    })
                                  }
                                  className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                                    filled
                                      ? 'bg-[var(--status-danger)] border-[var(--status-danger)]'
                                      : 'border-[var(--border-strong)] bg-transparent'
                                  }`}
                                />
                              );
                            })}
                          </div>
                        </div>
                      </div>
                      {hero.currentHp === 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            saveCharacter(
                              { ...hero, currentHp: 1, deathSaves: { successes: 0, failures: 0 } },
                              'выбрасывает 20 на живом кубе и приходит в сознание с 1 ХП'
                            )
                          }
                          className="w-full py-2 rounded-xl bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-bold text-xs cursor-pointer"
                        >
                          Натуральная 20 на кубе → 1 ХП
                        </button>
                      )}
                    </section>
                  )}

                  {/* MOBILE PORTRAIT TABS: SPLIT "УДАРЫ" | "МАГИЯ" | "СПАСЫ" */}
                  <nav
                    aria-label="Разделы боевого режима"
                    className={`lg:hidden combat-landscape-hide grid ${
                      hasCombatMagic ? 'grid-cols-3' : 'grid-cols-2'
                    } gap-1.5 text-sm font-bold no-print`}
                  >
                    <button
                      type="button"
                      onClick={() => setCombatMobileTab('attacks')}
                      className={`btn-chamfer w-full justify-center py-2 px-2 text-sm font-bold ${
                        effectiveTab === 'attacks' ? 'btn-chamfer-primary' : ''
                      }`}
                    >
                      Удары
                    </button>
                    {hasCombatMagic && (
                      <button
                        type="button"
                        onClick={() => setCombatMobileTab('magic')}
                        className={`btn-chamfer w-full justify-center py-2 px-2 text-sm font-bold ${
                          effectiveTab === 'magic' ? 'btn-chamfer-primary' : ''
                        }`}
                      >
                        Магия
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setCombatMobileTab('defense')}
                      className={`btn-chamfer w-full justify-center py-2 px-2 text-sm font-bold ${
                        effectiveTab === 'defense' ? 'btn-chamfer-primary' : ''
                      }`}
                    >
                      Спасы
                    </button>
                  </nav>

                  {/* SAVES, RESOURCES, ACTIONS 5e, SKILLS & FEATURE CHIPS (Always visible on desktop/landscape; in "Спасы" tab on portrait) */}
                  <div
                    className={`space-y-3.5 ${
                      effectiveTab !== 'defense' ? 'hidden lg:block combat-landscape-show' : ''
                    }`}
                  >
                    {/* GIANT 3×2 SAVING THROWS + INSPIRATION */}
                    <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5 space-y-2.5 tabular">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                          Спасброски
                        </span>
                        <button
                          type="button"
                          onClick={() => saveCharacter({ ...hero, inspiration: !hero.inspiration })}
                          className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                            hero.inspiration
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-elevated)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                          }`}
                        >
                          <Icon name="spark" className="w-3 h-3" />
                          <span>Вдохновение: {hero.inspiration ? 'Есть' : 'Нет'}</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {ABILITIES.map((ab) => {
                          const mod = abilityMod(hero.abilities[ab.key]);
                          const isSaveProf = hero.savingThrowProficiencies.includes(ab.key);
                          const saveTotal = mod + (isSaveProf ? pb : 0) + effectMods.saveFlatBonus;
                          return (
                            <div
                              key={ab.key}
                              title={`${ab.nameRu}: проверка ${formatSigned(mod)}, спасбросок ${formatSigned(saveTotal)}`}
                              className={`rounded-xl bg-[var(--bg-elevated)] border py-2 px-2 text-center ${
                                isSaveProf ? 'border-[var(--border-strong)]' : 'border-[var(--border-subtle)]'
                              }`}
                            >
                              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)] inline-flex items-center justify-center gap-1">
                                {isSaveProf && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg-primary)] inline-block" />
                                )}
                                <span>{ab.shortRu}</span>
                              </div>
                              <div className="text-2xl font-extrabold leading-tight text-[var(--fg-primary)]">
                                {formatSigned(saveTotal)}
                                {effectMods.saveDiceSuffix && (
                                  <span className="text-[11px] font-bold text-[var(--status-hp)]">
                                    {effectMods.saveDiceSuffix}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* In Бой 2, Skills button lives cleanly inside Спасы right below Saving Throws */}
                      {isCombatV2 && (
                        <div className="pt-2 border-t border-[var(--border-subtle)] no-print">
                          <button
                            type="button"
                            onClick={() => setCombatSkillsModalOpen(true)}
                            className="btn-chamfer btn-chamfer-sm w-full justify-center text-xs tabular"
                          >
                            <Icon name="eye" className="w-3.5 h-3.5 shrink-0" />
                            <span>Навыки · Пасс. Вним. {computePassiveScore(hero, 'perception')}</span>
                          </button>
                        </div>
                      )}
                    </section>

                    {/* COMPACT CLICKABLE FEATURE CHIPS */}
                    {allSheetFeatures.length > 0 && (
                      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5 text-xs space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                            Умения и черты ({allSheetFeatures.length})
                          </span>
                          <span className="text-[10px] text-[var(--fg-muted)]">клик → правило</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {allSheetFeatures.map((feat) => {
                            const isSelected = activeCombatFeatureKey === feat.key;
                            return (
                              <button
                                key={feat.key}
                                type="button"
                                onClick={() => setActiveCombatFeatureKey(isSelected ? null : feat.key)}
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer motion-expo ${
                                  isSelected
                                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                    : 'bg-[var(--bg-elevated)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                }`}
                              >
                                {feat.title}
                              </button>
                            );
                          })}
                        </div>
                        {selectedCombatFeature && (
                          <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-bold text-[var(--fg-primary)]">
                                {selectedCombatFeature.title}
                              </span>
                              <span className="text-[10px] text-[var(--fg-muted)] shrink-0">
                                {selectedCombatFeature.badge}
                              </span>
                            </div>
                            <p className="text-[var(--fg-secondary)] leading-relaxed whitespace-pre-line">
                              {selectedCombatFeature.body}
                            </p>
                          </div>
                        )}
                      </section>
                    )}
                  </div>
                </div>

                {/* ===========================================================
                    RIGHT ZONE (7/12): SPLIT "УДАРЫ" (WEAPONS) & "МАГИЯ" (SPELLS)
                =========================================================== */}
                <div className="lg:col-span-7 space-y-4 combat-landscape-col-main">
                  {/* SECTION 1: УДАРЫ (WEAPONS & GRAPPLE/SHOVE) */}
                  <section
                    className={`rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 space-y-3 ${
                      effectiveTab !== 'attacks' ? 'hidden lg:block combat-landscape-show' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
                          {isCombatV2 ? 'Удары и действия' : 'Удары (оружие)'}
                        </h2>
                        <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-bold tabular text-[var(--fg-primary)]">
                          Атак за действие: {attacksPerAction}
                        </span>
                        {activeFightingStylesRu.map((stName) => (
                          <span
                            key={stName}
                            className="px-2 py-0.5 rounded-md bg-[var(--status-hp-soft)] text-[var(--status-hp)] text-[11px] font-semibold"
                          >
                            {stName}
                          </span>
                        ))}
                        {effectMods.attackModeHint !== 'normal' && (
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                              effectMods.attackModeHint === 'advantage'
                                ? 'bg-[var(--status-hp-soft)] text-[var(--status-hp)]'
                                : 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                            }`}
                          >
                            {effectMods.attackModeHint === 'advantage' ? 'Преимущество' : 'Помеха'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 text-xs no-print">
                        <button
                          type="button"
                          onClick={() => setWeaponModalOpen(true)}
                          className="font-semibold text-[var(--fg-primary)] hover:underline cursor-pointer"
                        >
                          + Оружие
                        </button>
                        <button
                          type="button"
                          onClick={openBlankCustomAttack}
                          className="font-semibold text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] hover:underline cursor-pointer"
                        >
                          + Своя
                        </button>
                      </div>
                    </div>

                    {/* Бой 2: Action Economy Filter inside Удары (Все | Действие | Бонусное | Реакция) */}
                    {isCombatV2 && (
                      <div className="grid grid-cols-4 gap-1 text-xs no-print">
                        {(
                          [
                            ['all', 'Все'],
                            ['action', 'Действие'],
                            ['bonus', 'Бонусное'],
                            ['reaction', 'Реакция']
                          ] as const
                        ).map(([fKey, lbl]) => (
                          <button
                            key={fKey}
                            type="button"
                            onClick={() => {
                              setCombat2StrikeFilter(fKey);
                              setCombat2BasicTip(null);
                            }}
                            className={`py-1.5 px-1 rounded-lg border font-bold text-center cursor-pointer ${
                              combat2StrikeFilter === fKey
                                ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                : 'bg-[var(--bg-elevated)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="space-y-2 tabular">
                      {(!isCombatV2 || combat2StrikeFilter === 'all' || combat2StrikeFilter === 'action') && (
                        <>
                          {isCombatV2 && combat2StrikeFilter === 'all' && (
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                              Действие
                            </div>
                          )}
                          {hero.attacks.map((atk) => {
                        const statMod = abilityMod(hero.abilities[atk.ability]) + atk.magicBonus;
                        const styleB = computeWeaponStyleBonuses(hero, atk, compendium);
                        const toHit =
                          statMod + (atk.proficient ? pb : 0) + effectMods.attackFlatBonus + styleB.hitBonus;
                        const dmgFlat =
                          statMod +
                          (atk.ability === 'str' ? effectMods.meleeDamageFlatBonus : 0) +
                          styleB.dmgBonus;
                        const effDice = getEffectiveWeaponDamageDice(atk);
                        const dmgFormula = `${effDice}${dmgFlat !== 0 ? formatSigned(dmgFlat) : ''}${effectMods.weaponDamageDiceSuffix}`;
                        const versatile = isVersatileWeapon(atk);

                        return (
                          <div
                            key={atk.id}
                            className="rounded-xl bg-[var(--bg-elevated)]/65 border border-[var(--border-subtle)] px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingAttack({ ...atk })}
                                  title="Настроить оружие (характеристика, бонус +1/+2/+3, кость)"
                                  className="text-base font-extrabold text-[var(--fg-primary)] hover:underline text-left truncate cursor-pointer"
                                >
                                  {atk.nameRu}
                                  {atk.magicBonus > 0 ? ` +${atk.magicBonus}` : ''}
                                </button>
                                {versatile && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      saveCharacter({
                                        ...hero,
                                        attacks: hero.attacks.map((a) =>
                                          a.id === atk.id ? { ...a, twoHanded: !a.twoHanded } : a
                                        )
                                      })
                                    }
                                    title="Переключить хват Универсального оружия (1 рука / 2 руки)"
                                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold cursor-pointer no-print ${
                                      atk.twoHanded
                                        ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                        : 'bg-[var(--bg-surface)] text-[var(--fg-secondary)] border-[var(--border-strong)]'
                                    }`}
                                  >
                                    {atk.twoHanded ? '2H' : '1H'}
                                  </button>
                                )}
                              </div>
                              <div className="text-xs text-[var(--fg-muted)] mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                <span>
                                  {ABILITIES.find((a) => a.key === atk.ability)?.shortRu} · {atk.damageType}
                                  {!atk.proficient ? ' · без влад.' : ''}
                                </span>
                                {styleB.styleTag && (
                                  <span className="font-semibold text-[var(--status-hp)]">
                                    · {styleB.styleTag}
                                  </span>
                                )}
                                {(atk.properties || []).map((prop) => (
                                  <button
                                    key={prop}
                                    type="button"
                                    onClick={() => setInspectedPropHint(lookupWeaponPropertyHint(prop))}
                                    className="px-1.5 py-0.2 rounded bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[10px] text-[var(--fg-secondary)] cursor-pointer"
                                  >
                                    {prop}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-center min-w-[64px]">
                                <div className="text-[10px] font-semibold uppercase text-[var(--fg-muted)] leading-none">
                                  попад.
                                </div>
                                <div className="text-xl font-extrabold leading-tight text-[var(--fg-primary)]">
                                  {formatSigned(toHit)}
                                  {effectMods.attackDiceSuffix && (
                                    <span className="text-[11px] text-[var(--status-hp)] block leading-none">
                                      {effectMods.attackDiceSuffix}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-center min-w-[88px]">
                                <div className="text-[10px] font-semibold uppercase text-[var(--fg-muted)] leading-none">
                                  урон
                                </div>
                                <div className="text-lg font-extrabold leading-tight text-[var(--fg-primary)]">
                                  {dmgFormula}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {hero.attacks.length === 0 && (
                        <p className="py-3 text-xs text-[var(--fg-muted)] text-center">
                          Оружие ещё не добавлено. Нажмите «+ Оружие» выше.
                        </p>
                      )}

                      {/* Quick Grapple / Shove Strip */}
                      <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-bold text-[var(--fg-primary)]">Захват / Толчок</span>
                          <span className="text-[var(--fg-muted)] ml-1.5">
                            вместо 1 атаки · встречная Атлетика
                          </span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] font-extrabold text-sm text-[var(--fg-primary)]">
                          {formatSigned(athleticsTotal)}
                        </span>
                      </div>

                      {/* Бой 2: Standard 5e Actions Chips inline under Action (replaces separate modal!) */}
                      {isCombatV2 && (() => {
                        const stealthBonus = computeSkillBonus(hero, 'stealth').total;
                        const basicActions = [
                          {
                            id: 'dodge',
                            label: 'Уклонение',
                            rule: 'До начала вашего следующего хода атаки по вам с помехой, спасброски ЛОВ — с преимуществом.'
                          },
                          {
                            id: 'ready',
                            label: 'Подготовка',
                            rule: 'Задайте триггер и действие; срабатывает по Реакции (подготовленное заклинание требует Концентрации).'
                          },
                          {
                            id: 'disengage',
                            label: 'Отход',
                            rule: 'До конца этого хода ваше перемещение не вызывает провоцированных атак.'
                          },
                          {
                            id: 'dash',
                            label: `Рывок (+${effectiveSpeed} фт)`,
                            rule: `Вы получаете дополнительное перемещение +${effectiveSpeed} фт в этот ход.`
                          },
                          {
                            id: 'help',
                            label: 'Помощь',
                            rule: 'Союзник получает преимущество на следующую проверку или первый бросок атаки по врагу в 5 фт от вас.'
                          },
                          {
                            id: 'hide',
                            label: `Засада (${formatSigned(stealthBonus)})`,
                            rule: `Проверка Скрытности (${formatSigned(stealthBonus)}) против Пассивной Внимательности врагов вне прямой видимости.`
                          }
                        ];
                        const openedTip = basicActions.find((a) => a.id === combat2BasicTip);
                        return (
                          <div className="pt-1 space-y-1.5 no-print">
                            <div className="flex flex-wrap gap-1.5">
                              {basicActions.map((act) => (
                                <button
                                  key={act.id}
                                  type="button"
                                  onClick={() =>
                                    setCombat2BasicTip(combat2BasicTip === act.id ? null : act.id)
                                  }
                                  className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                                    combat2BasicTip === act.id
                                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                      : 'bg-[var(--bg-canvas)] text-[var(--fg-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                  }`}
                                >
                                  {act.label}
                                </button>
                              ))}
                            </div>
                            {openedTip && (
                              <div className="px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs text-[var(--fg-secondary)] leading-relaxed">
                                <strong className="text-[var(--fg-primary)]">{openedTip.label}:</strong>{' '}
                                {openedTip.rule}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                        </>
                      )}

                      {/* Бой 2: BONUS ACTION SECTION (Off-Hand Light Attack + Potions Shelf) */}
                      {isCombatV2 && (combat2StrikeFilter === 'all' || combat2StrikeFilter === 'bonus') && (() => {
                        const lightWeapon = hero.attacks.find((a) =>
                          (a.properties || []).some((p) => p.toLowerCase().includes('лёгк') || p.toLowerCase().includes('легк'))
                        );
                        const lwHit = lightWeapon
                          ? abilityMod(hero.abilities[lightWeapon.ability]) +
                            lightWeapon.magicBonus +
                            (lightWeapon.proficient ? pb : 0) +
                            effectMods.attackFlatBonus +
                            computeWeaponStyleBonuses(hero, lightWeapon, compendium).hitBonus
                          : null;
                        return (
                          <div
                            className={`space-y-2 ${
                              combat2StrikeFilter === 'all' ? 'pt-3 border-t border-[var(--border-subtle)]' : ''
                            }`}
                          >
                            {combat2StrikeFilter === 'all' && (
                              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                                Бонусное действие
                              </div>
                            )}
                            {lightWeapon && lwHit !== null ? (
                              <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                                <div className="min-w-0">
                                  <div className="font-bold text-[var(--fg-primary)] truncate">
                                    Удар второй рукой ({lightWeapon.nameRu})
                                  </div>
                                  <div className="text-[11px] text-[var(--fg-muted)]">
                                    После атаки лёгким оружием · без мод. к урону
                                  </div>
                                </div>
                                <span className="px-2.5 py-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] font-extrabold text-xs text-[var(--fg-primary)] shrink-0">
                                  {formatSigned(lwHit)} · {lightWeapon.damageDice}
                                </span>
                              </div>
                            ) : (
                              combat2StrikeFilter === 'bonus' &&
                              combatOtherPotions.length === 0 && (
                                <p className="py-1 text-xs text-[var(--fg-muted)]">
                                  Зелье себе пьётся бонусным действием; удар второй рукой доступен при лёгком оружии в обеих руках.
                                </p>
                              )
                            )}
                          </div>
                        );
                      })()}

                      {/* Other Potions, Elixirs & Oils Shelf (In Бой v1 always shown; in Бой 2 shown under Все / Бонусное!) */}
                      {(!isCombatV2 || combat2StrikeFilter === 'all' || combat2StrikeFilter === 'bonus') &&
                        (combatOtherPotions.length > 0 || (lastConsumedCombatItem && !isHealingPotionName(lastConsumedCombatItem.nameRu))) && (
                        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2 tabular">
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                            <span>Зелья, эликсиры и масла</span>
                            <span className="normal-case font-medium">тап = исп. (−1)</span>
                          </div>
                          {combatOtherPotions.length > 0 && (
                            <div className="grid grid-cols-3 gap-2">
                              {combatOtherPotions.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => handleConsumeCombatItem(item, 'использует в бою')}
                                  title={`Использовать «${item.nameRu}» (−1 из рюкзака)`}
                                  className="rounded-xl bg-[var(--bg-elevated)]/65 hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] py-2 px-1.5 flex flex-col items-center text-center gap-1 text-[var(--fg-primary)] cursor-pointer motion-expo active:scale-95"
                                >
                                  <div className="relative">
                                    <PotionGlyph kind={getPotionGlyphKind(item.nameRu)} className="w-8 h-8" />
                                    <span className="absolute -top-1 -right-2.5 px-1 rounded bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[10px] font-extrabold leading-tight text-[var(--fg-primary)]">
                                      ×{item.qty}
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-bold leading-tight line-clamp-2 w-full">
                                    {item.nameRu}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}

                          {lastConsumedCombatItem && !isHealingPotionName(lastConsumedCombatItem.nameRu) && (
                            <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-[var(--fg-muted)] truncate">
                                Использовано: <strong className="text-[var(--fg-primary)]">{lastConsumedCombatItem.nameRu}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={handleUndoCombatItem}
                                className="px-2 py-0.5 rounded-md bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-bold shrink-0 cursor-pointer"
                              >
                                Отменить
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Бой 2: REACTION SECTION (Opportunity Attack + Ready Trigger + Reaction Spells Link) */}
                      {isCombatV2 && (combat2StrikeFilter === 'all' || combat2StrikeFilter === 'reaction') && (() => {
                        const oppAtk = hero.attacks[0] || null;
                        const oppHit = oppAtk
                          ? abilityMod(hero.abilities[oppAtk.ability]) +
                            oppAtk.magicBonus +
                            (oppAtk.proficient ? pb : 0) +
                            effectMods.attackFlatBonus +
                            computeWeaponStyleBonuses(hero, oppAtk, compendium).hitBonus
                          : null;
                        const oppDmgFlat = oppAtk
                          ? abilityMod(hero.abilities[oppAtk.ability]) +
                            oppAtk.magicBonus +
                            (oppAtk.ability === 'str' ? effectMods.meleeDamageFlatBonus : 0) +
                            computeWeaponStyleBonuses(hero, oppAtk, compendium).dmgBonus
                          : 0;
                        const oppDmg = oppAtk
                          ? `${getEffectiveWeaponDamageDice(oppAtk)}${oppDmgFlat !== 0 ? formatSigned(oppDmgFlat) : ''}`
                          : null;
                        const reactionSpellsCount = heroSpells.filter(
                          (sp) => (sp.level === 0 || preparedSpellSet.has(sp.slug)) && sp.actionType === 'reaction'
                        ).length;

                        return (
                          <div
                            className={`space-y-2 ${
                              combat2StrikeFilter === 'all' ? 'pt-3 border-t border-[var(--border-subtle)]' : ''
                            }`}
                          >
                            {combat2StrikeFilter === 'all' && (
                              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                                Реакция (1 в раунд)
                              </div>
                            )}
                            <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                              <div className="min-w-0">
                                <div className="font-bold text-[var(--fg-primary)] truncate">
                                  Провоцированная атака{oppAtk ? ` (${oppAtk.nameRu})` : ''}
                                </div>
                                <div className="text-[11px] text-[var(--fg-muted)]">
                                  Когда видимый враг выходит из досягаемости
                                </div>
                              </div>
                              {oppHit !== null && oppDmg && (
                                <span className="px-2.5 py-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] font-extrabold text-xs text-[var(--fg-primary)] shrink-0">
                                  {formatSigned(oppHit)} · {oppDmg}
                                </span>
                              )}
                            </div>

                            <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] px-3.5 py-2 text-xs">
                              <span className="font-bold text-[var(--fg-primary)]">Срабатывание «Подготовки»: </span>
                              <span className="text-[var(--fg-muted)]">
                                выполнить заготовленное действие по заданному триггеру.
                              </span>
                            </div>

                            {hasCombatMagic && reactionSpellsCount > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCombatSpellFilter('reaction');
                                  setCombatMobileTab('magic');
                                }}
                                className="w-full py-1.5 px-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-xs font-bold text-[var(--fg-primary)] text-center cursor-pointer no-print"
                              >
                                + Заклинания-реакции в «Магии» ({reactionSpellsCount}) →
                              </button>
                            )}
                          </div>
                        );
                      })()}

                      {/* Class & Race Resources live inside Удары for non-casters (Rage, Second Wind, Ki) */}
                      {!hasCombatMagic && displayResources.length > 0 && (
                        <div className="pt-3 border-t border-[var(--border-subtle)]">
                          {renderResourcesBlock(true, true)}
                        </div>
                      )}
                    </div>
                  </section>

                  {/* SECTION 2: МАГИЯ (SLOTS, COMBAT CANTRIPS & PREPARED SPELLS) */}
                  {hasCombatMagic && (
                    <section
                      className={`rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 space-y-3 ${
                        effectiveTab !== 'magic' ? 'hidden lg:block combat-landscape-show' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
                          Магия (заговоры и заклинания)
                        </h2>
                        {spellStats && (
                          <div className="flex items-center gap-3 text-xs tabular">
                            <span className="px-2.5 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold">
                              Сл <strong className="text-sm text-[var(--fg-primary)]">{spellStats.dc}</strong>
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold">
                              Атака{' '}
                              <strong className="text-sm text-[var(--fg-primary)]">
                                {formatSigned(spellStats.attackBonus)}
                              </strong>
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Spell Slots & Pact Magic Pips */}
                      {(hero.spellSlots.length > 0 || pactSlotInfo) && (
                        <div className="pb-2.5 border-b border-[var(--border-subtle)]">
                          {renderSlotPipsBar()}
                        </div>
                      )}

                      {/* Class & Race Resources (Bardic Inspiration, Channel Divinity, Sorcery Points, Portent) */}
                      {displayResources.length > 0 && renderResourcesBlock(true, true)}

                      {/* Action Economy Spell Filter */}
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            ['all', 'Все'],
                            ['action', 'Действие'],
                            ['bonus', 'Бонусное'],
                            ['reaction', 'Реакция']
                          ] as const
                        ).map(([fKey, lbl]) => (
                          <button
                            key={fKey}
                            type="button"
                            onClick={() => setCombatSpellFilter(fKey)}
                            className={`px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                              combatSpellFilter === fKey
                                ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                : 'bg-[var(--bg-elevated)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2 tabular">
                        {filteredCombatSpells.map((sp) => {
                          const isConcActive = hero.concentrationSpell === sp.nameRu;
                          const lowestSlotCircle =
                            sp.level > 0 ? findLowestAvailableSlotCircle(sp.level) : null;
                          const isUpcast = lowestSlotCircle !== null && lowestSlotCircle > sp.level;
                          const cantripMeta = sp.level === 0 ? combatCantripBySlug.get(sp.slug) : null;
                          const displayHitOrSave = cantripMeta
                            ? cantripMeta.hitOrSave
                            : sp.saveAbility
                              ? `Сл ${spellStats?.dc || 8 + pb} ${ABILITIES.find((a) => a.key === sp.saveAbility)?.shortRu || ''}`
                              : sp.damageFormula && spellStats
                                ? formatSigned(spellStats.attackBonus)
                                : null;
                          const displayDamage = cantripMeta
                            ? cantripMeta.scaledDmg
                            : sp.damageFormula || null;
                          const combatSpellDmgType = resolveSpellDamageType(sp);
                          const combatSpellElemStyle = resolveElementRowStyle(combatSpellDmgType);

                          return (
                            <div
                              key={sp.slug}
                              style={combatSpellElemStyle}
                              className={`rounded-xl bg-[var(--bg-elevated)]/65 border border-[var(--border-subtle)] px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 ${
                                combatSpellElemStyle ? 'elem-row-grad' : ''
                              } ${
                                sp.level > 0 && lowestSlotCircle === null ? 'opacity-55' : ''
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setInspectedSpell(sp)}
                                className="text-left min-w-0 flex-1 hover:underline cursor-pointer"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-bold text-[10px] text-[var(--fg-secondary)] shrink-0">
                                    {sp.level === 0 ? 'Заг' : `${sp.level} кр`}
                                  </span>
                                  <span className="text-sm font-extrabold text-[var(--fg-primary)] truncate">
                                    {sp.nameRu}
                                  </span>
                                </div>
                                <div className="text-xs text-[var(--fg-muted)] truncate mt-0.5">
                                  {sp.castingTime} · {sp.range}
                                </div>
                              </button>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {displayHitOrSave && (
                                  <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-sm font-extrabold text-[var(--fg-primary)]">
                                    {displayHitOrSave}
                                  </span>
                                )}
                                {displayDamage && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-sm font-extrabold text-[var(--status-arcane)]">
                                    <DamageTypeIcon type={combatSpellDmgType} className="w-3.5 h-3.5" />
                                    <span>{displayDamage}</span>
                                  </span>
                                )}
                                {sp.concentration && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      saveCharacter(
                                        { ...hero, concentrationSpell: isConcActive ? null : sp.nameRu },
                                        isConcActive ? 'снимает Концентрацию' : `концентрируется на «${sp.nameRu}»`
                                      )
                                    }
                                    title="Включить или снять Концентрацию"
                                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer ${
                                      isConcActive
                                        ? 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
                                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--fg-secondary)]'
                                    }`}
                                  >
                                    К
                                  </button>
                                )}
                                {sp.level > 0 && (
                                  <button
                                    type="button"
                                    disabled={lowestSlotCircle === null}
                                    onClick={async () => {
                                      if (lowestSlotCircle === null) return;
                                      await spendSpellSlotForLevel(lowestSlotCircle);
                                    }}
                                    title={
                                      isUpcast
                                        ? `Ячейки ${sp.level}-го круга закончились — потратить ячейку ${lowestSlotCircle}-го круга`
                                        : `Потратить ячейку ${sp.level}-го круга`
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] disabled:opacity-35 font-extrabold text-xs cursor-pointer"
                                  >
                                    {isUpcast ? `−1 (${lowestSlotCircle}к)` : '−1'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {filteredCombatSpells.length === 0 && (
                          <p className="py-3 text-xs text-[var(--fg-muted)] text-center">
                            Нет подготовленных заклинаний с таким типом действия.
                          </p>
                        )}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            </div>
          );
        })()
      ) : (
        /* ===================================================================
           MODE B: CANONICAL STANDARD D&D 5E / LSS SHEET
        =================================================================== */
        <>
          {/* MOBILE ICON-UNDERLINE TABS (< xl, Standard Mode only — LSS-inspired clean bar!) */}
          {(() => {
            const hasStandardMagic = Boolean(spellStats || heroSpells.length > 0);
            const stdTabs: readonly { id: MobileTab; label: string; icon: 'd6' | 'hero-stance' | 'pack' | 'spark' }[] =
              hasStandardMagic
                ? [
                    { id: 'skills', label: 'Навыки', icon: 'd6' },
                    { id: 'hero', label: 'Герой', icon: 'hero-stance' },
                    { id: 'inventory', label: 'Инвентарь', icon: 'pack' },
                    { id: 'magic', label: 'Магия', icon: 'spark' }
                  ]
                : [
                    { id: 'skills', label: 'Навыки', icon: 'd6' },
                    { id: 'hero', label: 'Герой', icon: 'hero-stance' },
                    { id: 'inventory', label: 'Инвентарь', icon: 'pack' }
                  ];
            return (
              <nav
                aria-label="Разделы листа"
                className={`xl:hidden mt-4 grid ${
                  hasStandardMagic ? 'grid-cols-5' : 'grid-cols-4'
                } border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-t-xl px-0.5 no-print`}
              >
                {stdTabs.map((tab) => {
                  const active = mobileTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMobileTab(tab.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`py-2.5 px-0.5 flex flex-col items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--accent-bronze)] text-[var(--fg-primary)]'
                          : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-secondary)]'
                      }`}
                    >
                      <Icon name={tab.icon} className="w-5 h-5" />
                      <span className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wide leading-none truncate max-w-full">
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setEffectsModalOpen(true)}
                  aria-label="Статусы и активные эффекты"
                  className={`py-2.5 px-0.5 flex flex-col items-center justify-center gap-1 border-b-2 border-transparent transition-colors cursor-pointer ${
                    activeEffectsCount > 0 || hero.concentrationSpell
                      ? 'text-[var(--accent-bronze)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg-secondary)]'
                  }`}
                >
                  <span className="relative inline-flex">
                    <Icon name="focus" className="w-5 h-5" />
                    {(activeEffectsCount > 0 || hero.concentrationSpell) && (
                      <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[var(--accent-bronze)] text-[var(--accent-ink)] text-[9px] font-extrabold leading-[14px] text-center tabular">
                        {activeEffectsCount + (hero.concentrationSpell ? 1 : 0)}
                      </span>
                    )}
                  </span>
                  <span className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wide leading-none truncate max-w-full">
                    Статусы
                  </span>
                </button>
              </nav>
            );
          })()}

          {/* CLASSIC 3-COLUMN D&D 5E SHEET GRID */}
          <div className="mt-5 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* ===============================================================
                COLUMN 1 (Left): 6 Large Ability Plaques + Inspiration/Prof + Saves + 18 Skills + Passives + Languages
            =============================================================== */}
            <div className={`xl:col-span-4 space-y-4 ${mobileTab !== 'skills' ? 'hidden xl:block' : ''}`}>
              <div className="grid grid-cols-[88px_1fr] gap-3 items-stretch">
                {/* FAR-LEFT VERTICAL RAIL: 6 ICONIC D&D ABILITY PLAQUES + BOTTOM-ALIGNED REST ACTIONS */}
                <div className="flex flex-col justify-between">
                  <div className="space-y-2.5">
                    {ABILITIES.map((ab) => {
                      const score = hero.abilities[ab.key];
                      const mod = abilityMod(score);
                      return (
                        <div
                          key={ab.key}
                          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] pt-2 pb-1.5 px-1.5 flex flex-col items-center text-center"
                        >
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                            {ABILITY_PLAQUE_LABELS[ab.key]}
                          </span>
                          <div className="my-1.5 text-[28px] sm:text-3xl font-extrabold tabular text-[var(--fg-primary)] leading-none">
                            {formatSigned(mod)}
                            {effectMods.checkDiceSuffix && (
                              <span className="block text-[10px] text-[var(--status-hp)] mt-0.5">
                                {effectMods.checkDiceSuffix}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditingAbility(ab.key)}
                            title="Изменить значение характеристики"
                            className="px-3 py-0.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-xs font-bold tabular text-[var(--fg-primary)] cursor-pointer"
                          >
                            {score}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Rest Actions separated by clean air and bottom-aligned with the Skills card */}
                  <div className="mt-auto pt-6 space-y-2 no-print">
                    <button
                      type="button"
                      onClick={() => saveCharacter(performRest(hero, 'short', compendium), 'провёл короткий отдых')}
                      title="Короткий отдых: восстанавливает ресурсы короткого отдыха и ячейки договора"
                      className="w-full rounded-2xl bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-strong)] py-2.5 px-1.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer"
                    >
                      <Icon name="camp" className="w-4 h-4 text-[var(--fg-primary)]" />
                      <span className="text-[10px] font-bold uppercase tracking-wider leading-tight text-[var(--fg-primary)]">
                        Короткий
                        <br />
                        отдых
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => saveCharacter(performRest(hero, 'long', compendium), 'провёл длинный отдых')}
                      title="Длинный отдых: полностью восстанавливает ХП, ячейки заклинаний, половину костей хитов и ресурсы"
                      className="w-full rounded-2xl bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-strong)] py-2.5 px-1.5 flex flex-col items-center justify-center gap-1 text-center cursor-pointer"
                    >
                      <Icon name="moon" className="w-4 h-4 text-[var(--fg-primary)]" />
                      <span className="text-[10px] font-bold uppercase tracking-wider leading-tight text-[var(--fg-primary)]">
                        Длинный
                        <br />
                        отдых
                      </span>
                    </button>
                  </div>
                </div>

                {/* ADJACENT RIGHT RAIL: Inspiration + Proficiency + Saving Throws + 18 Skills */}
                <div className="space-y-3.5 min-w-0">
                  {/* Inspiration Box */}
                  <button
                    type="button"
                    onClick={() => saveCharacter({ ...hero, inspiration: !hero.inspiration })}
                    className={`w-full rounded-2xl bg-[var(--bg-surface)] border px-3.5 py-2.5 flex items-center gap-2.5 text-left cursor-pointer ${
                      hero.inspiration ? 'border-[var(--accent-bronze)]' : 'border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                        hero.inspiration
                          ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--fg-muted)]'
                      }`}
                    >
                      <Icon name="star" className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] leading-tight">
                        Вдохновение
                      </span>
                      <span className="block text-base font-extrabold text-[var(--fg-primary)] leading-tight mt-0.5">
                        {hero.inspiration ? 'Активно' : 'Нет'}
                      </span>
                    </div>
                  </button>

                  {/* Proficiency Bonus Box */}
                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--fg-secondary)] shrink-0">
                        <Icon name="crown" className="w-4 h-4" />
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] leading-tight">
                        Бонус мастерства
                      </span>
                    </div>
                    <span className="text-2xl font-extrabold tabular text-[var(--fg-primary)] shrink-0 leading-none">
                      +{pb}
                    </span>
                  </div>

                  {/* Saving Throws Plaque */}
                  <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5">
                    <div className="pb-2 mb-1.5 border-b border-[var(--border-subtle)] text-sm font-bold text-[var(--fg-primary)]">
                      Спасброски
                    </div>
                    <div className="space-y-0.5">
                      {ABILITIES.map((ab) => {
                        const isProf = hero.savingThrowProficiencies.includes(ab.key);
                        const val = abilityMod(hero.abilities[ab.key]) + (isProf ? pb : 0) + effectMods.saveFlatBonus;
                        return (
                          <div
                            key={ab.key}
                            className={`flex items-center justify-between gap-1.5 text-sm py-1 px-1.5 -mx-1.5 rounded-lg ${
                              isProf ? 'bg-[var(--accent-bronze-soft)]/55' : ''
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={() => toggleSaveProf(ab.key)}
                                aria-label={`Владение спасброском: ${ab.nameRu}`}
                                className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 cursor-pointer ${
                                  isProf
                                    ? 'bg-[var(--accent-bronze)] border-[var(--accent-bronze)]'
                                    : 'border-[var(--fg-muted)]/70 bg-transparent'
                                }`}
                              />
                              <span className={`truncate ${isProf ? 'font-bold text-[var(--fg-primary)]' : 'text-[var(--fg-secondary)]'}`}>
                                {ab.nameRu}
                              </span>
                            </div>
                            <span
                              className={`tabular shrink-0 ${
                                isProf
                                  ? 'text-base font-extrabold text-[var(--fg-primary)]'
                                  : 'text-sm font-semibold text-[var(--fg-secondary)]'
                              }`}
                            >
                              {formatSigned(val)}
                              {effectMods.saveDiceSuffix && (
                                <span className="text-[11px] text-[var(--status-hp)] ml-0.5">
                                  {effectMods.saveDiceSuffix}
                                </span>
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* 18 Skills Plaque with LSS-style Sort Toggle (А–Я vs По статам) */}
                  <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5">
                    <div className="pb-2 mb-1.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 no-print">
                      <span className="text-sm font-bold text-[var(--fg-primary)]">
                        Навыки
                      </span>
                    <div className="inline-flex rounded-lg bg-[var(--bg-elevated)] p-0.5 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setSkillsSort('alpha')}
                          className={`px-1.5 py-0.5 rounded-md cursor-pointer ${
                            skillsSort === 'alpha'
                              ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)]'
                              : 'text-[var(--fg-muted)]'
                          }`}
                        >
                          А–Я
                        </button>
                        <button
                          type="button"
                          onClick={() => setSkillsSort('ability')}
                          className={`px-1.5 py-0.5 rounded cursor-pointer ${
                            skillsSort === 'ability'
                              ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)]'
                              : 'text-[var(--fg-muted)]'
                          }`}
                        >
                          По статам
                        </button>
                      </div>
                    </div>

                    {skillsSort === 'alpha' ? (
                      <div className="space-y-0.5">
                        {SKILLS.map((sk) => {
                          const { total, isProf, isExpert } = computeSkillBonus(hero, sk.key);
                          const abShort = ABILITIES.find((a) => a.key === sk.ability)?.shortRu;
                          return (
                            <div
                              key={sk.key}
                              className={`flex items-center justify-between gap-1 text-sm py-1 px-1.5 -mx-1.5 rounded-lg ${
                                isProf ? 'bg-[var(--accent-bronze-soft)]/55' : ''
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => toggleSkillProf(sk.key)}
                                  aria-label={`Владение навыком: ${sk.nameRu}`}
                                  title="Клик: нет → владение → компетентность (×2)"
                                  className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 cursor-pointer ${
                                    isExpert
                                      ? 'bg-[var(--accent-bronze)] border-[var(--accent-bronze)] ring-2 ring-[var(--accent-bronze)]/35'
                                      : isProf
                                        ? 'bg-[var(--accent-bronze)] border-[var(--accent-bronze)]'
                                        : 'border-[var(--fg-muted)]/70 bg-transparent'
                                  }`}
                                />
                                <span className={`truncate ${isProf ? 'font-bold text-[var(--fg-primary)]' : 'text-[var(--fg-secondary)]'}`}>
                                  {sk.nameRu.replace(' (Расследование)', '')}{' '}
                                  <span className="text-[11px] font-normal text-[var(--fg-muted)]">({abShort})</span>
                                </span>
                              </div>
                              <span
                                className={`tabular shrink-0 ${
                                  isProf
                                    ? 'text-base font-extrabold text-[var(--fg-primary)]'
                                    : 'text-sm font-semibold text-[var(--fg-secondary)]'
                                }`}
                              >
                                {formatSigned(total)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {ABILITIES.filter((ab) => SKILLS.some((s) => s.ability === ab.key)).map((ab) => (
                          <div key={ab.key} className="space-y-0.5">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                              {ab.nameRu} ({formatSigned(abilityMod(hero.abilities[ab.key]))})
                            </div>
                            {SKILLS.filter((s) => s.ability === ab.key).map((sk) => {
                              const { total, isProf, isExpert } = computeSkillBonus(hero, sk.key);
                              return (
                                <div
                                  key={sk.key}
                                  className={`flex items-center justify-between gap-1 text-sm py-1 px-1.5 -mx-1.5 rounded-lg ${
                                    isProf ? 'bg-[var(--accent-bronze-soft)]/55' : ''
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => toggleSkillProf(sk.key)}
                                      aria-label={`Владение навыком: ${sk.nameRu}`}
                                      className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 cursor-pointer ${
                                        isExpert
                                          ? 'bg-[var(--accent-bronze)] border-[var(--accent-bronze)] ring-2 ring-[var(--accent-bronze)]/35'
                                          : isProf
                                            ? 'bg-[var(--accent-bronze)] border-[var(--accent-bronze)]'
                                            : 'border-[var(--fg-muted)]/70 bg-transparent'
                                      }`}
                                    />
                                    <span className={`truncate ${isProf ? 'font-bold text-[var(--fg-primary)]' : 'text-[var(--fg-secondary)]'}`}>
                                      {sk.nameRu.replace(' (Расследование)', '')}
                                    </span>
                                  </div>
                                  <span
                                    className={`tabular shrink-0 ${
                                      isProf
                                        ? 'text-base font-extrabold text-[var(--fg-primary)]'
                                        : 'text-sm font-semibold text-[var(--fg-secondary)]'
                                    }`}
                                  >
                                    {formatSigned(total)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>

              {/* Passive Wisdom (Perception) & Senses Pill Box */}
              <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--fg-secondary)] shrink-0">
                      <Icon name="eye" className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] leading-tight">
                      Пассивная внимательность
                    </span>
                  </div>
                  <span className="text-2xl font-extrabold tabular text-[var(--fg-primary)] shrink-0 leading-none">
                    {computePassiveScore(hero, 'perception')}
                  </span>
                </div>
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[var(--fg-secondary)] tabular">
                  <span>
                    <span className="text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">Прониц. </span>
                    <strong className="text-sm font-extrabold text-[var(--fg-primary)]">{computePassiveScore(hero, 'insight')}</strong>
                  </span>
                  <span>
                    <span className="text-[10px] uppercase tracking-wider text-[var(--fg-muted)]">Анализ </span>
                    <strong className="text-sm font-extrabold text-[var(--fg-primary)]">{computePassiveScore(hero, 'investigation')}</strong>
                  </span>
                </div>
              </section>

              {/* Other Proficiencies & Languages Box (Editable via Modal!) */}
              <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5 space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-[var(--fg-primary)]">Языки: </span>
                  <span className="text-[var(--fg-secondary)]">{hero.languages.join(', ') || 'Общий'}</span>
                </div>
                <div>
                  <span className="font-semibold text-[var(--fg-primary)]">Доспехи: </span>
                  <span className="text-[var(--fg-secondary)]">
                    {effectiveProfs.armor.length > 0
                      ? effectiveProfs.armor
                          .map((c) =>
                            c === 'light'
                              ? 'Лёгкие'
                              : c === 'medium'
                                ? 'Средние'
                                : c === 'heavy'
                                  ? 'Тяжёлые'
                                  : c === 'shield'
                                    ? 'Щиты'
                                    : c
                          )
                          .join(', ')
                      : 'Нет'}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[var(--fg-primary)]">Оружие: </span>
                  <span className="text-[var(--fg-secondary)]">
                    {effectiveProfs.weapons.length > 0
                      ? effectiveProfs.weapons
                          .map((w) => (w === 'simple' ? 'Простое' : w === 'martial' ? 'Воинское' : w))
                          .join(', ')
                      : 'По классу'}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[var(--fg-primary)]">Инструменты: </span>
                  <span className="text-[var(--fg-secondary)]">
                    {hero.toolProficiencies.length > 0 ? hero.toolProficiencies.join(', ') : 'Нет'}
                  </span>
                </div>
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    Прочие владения и языки
                  </span>
                  <button
                    type="button"
                    onClick={() => setProficienciesModalOpen(true)}
                    className="text-[11px] font-semibold text-[var(--fg-primary)] hover:underline cursor-pointer no-print"
                  >
                    Изменить
                  </button>
                </div>
              </section>
            </div>

            {/* ===============================================================
                COLUMN 2 (Center): AC/Init/Speed + HP + Hit Dice & Death Saves + Armor + Attacks (Mobile: "Герой") + Equipment/Attunement (Mobile: "Инвентарь")
            =============================================================== */}
            <div
              className={`xl:col-span-4 space-y-4 ${
                mobileTab !== 'hero' && mobileTab !== 'inventory' ? 'hidden xl:block' : ''
              }`}
            >
              <div className={`space-y-4 ${mobileTab !== 'hero' ? 'hidden xl:block' : ''}`}>
                {renderAcInitSpeedBlock()}
                {renderHpPlaque()}
                {renderHitDiceAndDeathSaves()}
                {renderArmorAndShieldBar()}
                {renderAttacksAndCantripsBlock()}
              </div>

              {/* Equipment, Coins & 3-Slot Magic Item Attunement (Mobile: dedicated "Инвентарь" tab!) */}
              <section
                className={`rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3.5 text-xs space-y-3.5 ${
                  mobileTab !== 'inventory' ? 'hidden xl:block' : ''
                }`}
              >
                {/* 5 Coin Pouches — Clean Divided Linear Strip */}
                <div className="grid grid-cols-5 divide-x divide-[var(--border-subtle)] border-b border-[var(--border-subtle)] pb-2.5 tabular">
                  {(
                    [
                      ['cp', 'ММ'],
                      ['sp', 'СМ'],
                      ['ep', 'ЭМ'],
                      ['gp', 'ЗМ'],
                      ['pp', 'ПМ']
                    ] as const
                  ).map(([ck, label]) => (
                    <label key={ck} className="px-1 text-center block">
                      <span className="text-[10px] font-bold text-[var(--fg-muted)] block">{label}</span>
                      <input
                        type="number"
                        min={0}
                        value={hero.coins[ck]}
                        onChange={(e) =>
                          saveCharacter({
                            ...hero,
                            coins: { ...hero.coins, [ck]: Math.max(0, Number(e.target.value) || 0) }
                          })
                        }
                        className="w-full text-center font-bold text-sm text-[var(--fg-primary)] bg-transparent focus:outline-none mt-0.5"
                      />
                    </label>
                  ))}
                </div>

                {/* DMG / LSS Magic Item Attunement Slots (0 / 3) */}
                <div className="space-y-2 pb-2.5 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                      Настройка на маг. предметы
                    </span>
                    <span
                      className={`text-[11px] font-bold tabular ${
                        activeAttunementCount >= 3 ? 'text-[var(--status-warn)]' : 'text-[var(--fg-secondary)]'
                      }`}
                    >
                      {activeAttunementCount} / 3
                    </span>
                  </div>

                  {attunements.length > 0 && (
                    <div className="space-y-1.5">
                      {attunements.map((att) => (
                        <div key={att.id} className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={att.active}
                              onChange={() => {
                                if (!att.active && activeAttunementCount >= 3) return;
                                const next = attunements.map((x) =>
                                  x.id === att.id ? { ...x, active: !x.active } : x
                                );
                                saveCharacter({ ...hero, attunements: next });
                              }}
                            />
                            <span className={`truncate ${att.active ? 'font-semibold text-[var(--fg-primary)]' : 'text-[var(--fg-muted)]'}`}>
                              {att.nameRu}
                            </span>
                          </label>
                          <button
                            type="button"
                            aria-label={`Удалить настройку ${att.nameRu}`}
                            onClick={() =>
                              saveCharacter({
                                ...hero,
                                attunements: attunements.filter((x) => x.id !== att.id)
                              })
                            }
                            className="text-[var(--fg-muted)] hover:text-[var(--status-danger)] cursor-pointer no-print"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const trimmed = newAttunementName.trim();
                      if (!trimmed) {
                        setAttunementModalOpen(true);
                        return;
                      }
                      const item: AttunedMagicItem = {
                        id: `att_${Date.now()}`,
                        nameRu: trimmed,
                        active: activeAttunementCount < 3
                      };
                      saveCharacter({ ...hero, attunements: [...attunements, item] });
                      setNewAttunementName('');
                    }}
                    className="flex items-center gap-1.5 no-print"
                  >
                    <input
                      type="text"
                      value={newAttunementName}
                      onChange={(e) => setNewAttunementName(e.target.value)}
                      placeholder="Напр. Плащ защиты или нажмите «+» для выбора..."
                      className="flex-1 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:outline-none text-[11px]"
                    />
                    <button
                      type="submit"
                      aria-label={
                        newAttunementName.trim()
                          ? 'Добавить магический предмет с настройкой'
                          : 'Открыть каталог магических предметов с настройкой'
                      }
                      title={
                        newAttunementName.trim()
                          ? 'Добавить вписанный предмет'
                          : 'Выбрать магический предмет из рюкзака или каталога DMG'
                      }
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] font-semibold text-[11px] cursor-pointer shrink-0"
                    >
                      {newAttunementName.trim() ? '+ Добавить' : '+ Каталог'}
                    </button>
                  </form>
                </div>

                {/* Smart Backpack Input with PHB Equipment & Tools Autocomplete + Full Picker Modal on Empty "+" */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = newItemName.trim();
                    if (!trimmed) {
                      setEquipmentModalOpen(true);
                      return;
                    }
                    const found = equipmentCatalog.find((c) => c.nameRu.toLowerCase() === trimmed.toLowerCase());
                    const weightLb = found ? found.weightLb : 1;
                    const existing = hero.inventory.find((i) => i.nameRu.toLowerCase() === trimmed.toLowerCase());
                    const nextInv = existing
                      ? hero.inventory.map((i) => (i.id === existing.id ? { ...i, qty: i.qty + 1 } : i))
                      : [
                          ...hero.inventory,
                          { id: `item_${Date.now()}`, nameRu: found ? found.nameRu : trimmed, qty: 1, weightLb }
                        ];
                    saveCharacter({ ...hero, inventory: nextInv });
                    setNewItemName('');
                  }}
                  className="flex items-center gap-1.5 no-print"
                >
                  <input
                    type="text"
                    list="grimoire-equipment-catalog"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="Снаряжение PHB или свой предмет..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:outline-none"
                  />
                  <datalist id="grimoire-equipment-catalog">
                    {equipmentCatalog.map((item) => (
                      <option key={item.nameRu} value={item.nameRu}>
                        {trackWeight && item.weightLb > 0 ? `${item.weightLb} фнт` : ''} {item.metaRu}
                      </option>
                    ))}
                  </datalist>
                  <button
                    type="submit"
                    aria-label={
                      newItemName.trim()
                        ? 'Добавить предмет в снаряжение'
                        : 'Открыть справочник снаряжения и наборов PHB'
                    }
                    title={
                      newItemName.trim()
                        ? 'Добавить предмет в рюкзак'
                        : 'Открыть справочник снаряжения, инструментов и наборов PHB'
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] font-semibold text-[11px] cursor-pointer shrink-0"
                  >
                    {newItemName.trim() ? '+ В рюкзак' : '+ PHB'}
                  </button>
                </form>

                {/* Inline Undo / Restore Strip when the last copy (qty = 1) of an item is removed */}
                {removedInventoryItem && (
                  <div className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-between gap-2 text-[11px] no-print">
                    <span className="text-[var(--fg-secondary)] truncate">
                      Убрано: <strong className="text-[var(--fg-primary)]">{removedInventoryItem.item.nameRu}</strong>
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const restored = removedInventoryItem.item;
                          const existing = hero.inventory.find(
                            (x) => x.id === restored.id || x.nameRu.toLowerCase() === restored.nameRu.toLowerCase()
                          );
                          let nextInv: InventoryItem[];
                          if (existing) {
                            nextInv = hero.inventory.map((x) =>
                              x.id === existing.id ? { ...x, qty: x.qty + restored.qty } : x
                            );
                          } else {
                            nextInv = [...hero.inventory];
                            const insertAt = Math.max(0, Math.min(nextInv.length, removedInventoryItem.index));
                            nextInv.splice(insertAt, 0, { ...restored, qty: Math.max(1, restored.qty) });
                          }
                          saveCharacter({ ...hero, inventory: nextInv });
                          setRemovedInventoryItem(null);
                        }}
                        className="px-2 py-0.5 rounded-md bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-semibold cursor-pointer"
                      >
                        Восстановить
                      </button>
                      <button
                        type="button"
                        aria-label="Скрыть уведомление об удалённом предмете"
                        onClick={() => setRemovedInventoryItem(null)}
                        className="px-1 text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                )}

                <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-subtle)]/70 pr-1">
                  {hero.inventory.map((it, idx) => (
                    <div key={it.id} className="py-1.5 flex items-center justify-between gap-2">
                      <span className="text-[var(--fg-primary)]">{it.nameRu}</span>
                      <div className="flex items-center gap-1.5 tabular shrink-0">
                        {trackWeight && it.weightLb > 0 && (
                          <span className="text-[11px] text-[var(--fg-muted)]">
                            {(it.weightLb * it.qty).toFixed(1)} фнт
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={`Уменьшить количество: ${it.nameRu}`}
                          onClick={() => {
                            if (it.qty <= 1) {
                              setRemovedInventoryItem({ item: { ...it, qty: 1 }, index: idx });
                              saveCharacter({
                                ...hero,
                                inventory: hero.inventory.filter((x) => x.id !== it.id)
                              });
                            } else {
                              saveCharacter({
                                ...hero,
                                inventory: hero.inventory.map((x) =>
                                  x.id === it.id ? { ...x, qty: x.qty - 1 } : x
                                )
                              });
                            }
                          }}
                          className="w-5 h-5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer no-print"
                        >
                          −
                        </button>
                        <span className="w-5 text-center font-semibold">{it.qty}</span>
                        <button
                          type="button"
                          aria-label={`Увеличить количество: ${it.nameRu}`}
                          onClick={() =>
                            saveCharacter({
                              ...hero,
                              inventory: hero.inventory.map((x) => (x.id === it.id ? { ...x, qty: x.qty + 1 } : x))
                            })
                          }
                          className="w-5 h-5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer no-print"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)] tabular">
                  <span>Снаряжение</span>
                  <div className="flex items-center gap-2">
                    {trackWeight && (
                      <span className={totalWeight > carryCapacity ? 'text-[var(--status-danger)]' : ''}>
                        Вес: {totalWeight.toFixed(1)} / {carryCapacity} фнт
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => saveCharacter({ ...hero, trackWeight: !trackWeight })}
                      title={
                        trackWeight
                          ? 'Отключить отображение и учёт веса предметов'
                          : 'Включить отображение веса и грузоподъёмности'
                      }
                      className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[10px] font-semibold normal-case tracking-normal text-[var(--fg-secondary)] cursor-pointer no-print"
                    >
                      {trackWeight ? 'Скрыть вес' : 'Вес: откл. (включить)'}
                    </button>
                  </div>
                </div>
              </section>
            </div>

            {/* ===============================================================
                COLUMN 3 (Right): 4 Classic Personality Boxes (Desktop xl+; on Mobile lives inside Portrait Modal!) + Unlocked Features & Feats (Mobile: "Герой")
            =============================================================== */}
            <div className={`xl:col-span-4 space-y-4 ${mobileTab !== 'hero' ? 'hidden xl:block' : ''}`}>
              {/* 4 CLASSIC D&D PERSONALITY BOXES (Desktop xl+ only; on mobile moved to Portrait / Personal Info modal) */}
              <section className="hidden xl:block rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] divide-y divide-[var(--border-subtle)] text-sm">
                <div className="px-4 py-2.5 bg-[var(--bg-elevated)] rounded-t-2xl text-sm text-[var(--fg-primary)] font-bold truncate">
                  {hero.notes.personalitySource || (bg ? `Предыстория «${bg.nameRu}»` : 'Личность героя')}
                </div>
                {(
                  [
                    ['personality', 'Черты характера', 'Впишите черты характера...'],
                    ['ideals', 'Идеалы', 'Впишите идеалы...'],
                    ['bonds', 'Привязанности', 'Впишите привязанности...'],
                    ['flaws', 'Слабости', 'Впишите слабости...']
                  ] as const
                ).map(([field, label, placeholder]) => {
                  const val = hero.notes[field] || '';
                  const lineCount = Math.max(1, Math.min(3, Math.ceil(val.length / 54)));
                  return (
                    <div key={field} className="px-3 py-2 space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)] leading-none">
                        {label}
                      </div>
                      <textarea
                        rows={lineCount}
                        value={val}
                        onChange={(e) =>
                          saveCharacter({
                            ...hero,
                            notes: { ...hero.notes, [field]: e.target.value }
                          })
                        }
                        placeholder={placeholder}
                        className="w-full block bg-transparent text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:outline-none resize-none leading-snug"
                      />
                    </div>
                  );
                })}
              </section>

              {/* UNLOCKED CLASS, SUBCLASS, RACE FEATURES & FEATS */}
              <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 text-sm space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                  <span className="inline-flex items-center gap-1.5 text-base font-bold text-[var(--fg-primary)]">
                    <Icon name="spark" className="w-4 h-4 text-[var(--fg-secondary)] shrink-0" />
                    <span>Умения и особенности</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px]">
                    {(
                      [
                        ['all', `Все (${allSheetFeatures.length})`],
                        ['class', 'Класс'],
                        ['race', 'Раса/Фон'],
                        ['feats', `Черты (${hero.featSlugs.length})`]
                      ] as const
                    ).map(([fId, label]) => (
                      <button
                        key={fId}
                        type="button"
                        onClick={() => setFeatureFilter(fId)}
                        className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                          featureFilter === fId
                            ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)]'
                            : 'text-[var(--fg-muted)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 no-print">
                    <button
                      type="button"
                      onClick={() => setSubclassModalOpen(true)}
                      className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-medium text-[11px] cursor-pointer"
                    >
                      {activeSubclass ? 'Архетип' : '+ Архетип'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeatModalOpen(true)}
                      className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-medium text-[11px] cursor-pointer"
                    >
                      + Черта
                    </button>
                  </div>
                </div>

                {/* Interactive Class Feature Choices Tree: shown ONLY when a hero still has unpicked choices (e.g. after LSS import) or for Artificer Infusions; locked once chosen! */}
                {(() => {
                  const hasChoices = hasInteractiveClassChoices(hero.classSlug, hero.subclassSlug, hero.level);
                  const validation = hasChoices
                    ? validateClassFeatureChoices(hero.classSlug, hero.subclassSlug, hero.level, hero.featureChoices || {})
                    : { ok: true, reason: '' };
                  const allowSheetEditing = hasChoices && (!validation.ok || (hero.classSlug === 'artificer' && hero.level >= 2));
                  if (!(featureFilter === 'all' || featureFilter === 'class') || !allowSheetEditing) return null;
                  return (
                    <div className="py-2.5 border-y border-[var(--border-strong)] space-y-2.5 no-print">
                      <button
                        type="button"
                        onClick={() => setFeatureTreeOpen((v) => !v)}
                        className="w-full flex items-center justify-between text-left cursor-pointer"
                      >
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-primary)]">
                          {validation.ok ? 'Инфузии изобретателя' : `Выбор умения: ${validation.reason}`}
                        </span>
                        <span className="text-[11px] font-bold text-[var(--fg-secondary)]">
                          {featureTreeOpen ? 'Свернуть ▴' : 'Настроить ▾'}
                        </span>
                      </button>
                      {featureTreeOpen && (
                        <ClassFeatureChoicesPanel
                          compact
                          classSlug={hero.classSlug}
                          subclassSlug={hero.subclassSlug}
                          level={hero.level}
                          featureChoices={hero.featureChoices || {}}
                          proficientSkills={hero.skillProficiencies}
                          knownLanguages={hero.languages}
                          compendium={compendium}
                          onChange={(nextChoices) =>
                            saveCharacter(
                              applyFeatureChoicesToSheet(hero, nextChoices, compendium),
                              'обновил специализацию классовых умений'
                            )
                          }
                        />
                      )}
                    </div>
                  );
                })()}

                <div className="max-h-[540px] overflow-y-auto divide-y divide-[var(--border-subtle)] pr-1">
                  {visibleFeatures.map((feat) => {
                    const isOpen = expandedFeatures[feat.key] ?? true;
                    return (
                      <div key={feat.key} className="py-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedFeatures((prev) => ({ ...prev, [feat.key]: !isOpen }))
                          }
                          className="w-full text-left flex items-baseline justify-between gap-2 cursor-pointer"
                        >
                          <span className="text-[15px] font-bold text-[var(--fg-primary)]">{feat.title}</span>
                          <span className="text-xs text-[var(--fg-muted)] shrink-0">{feat.badge}</span>
                        </button>
                        {isOpen && (
                          <p className="mt-1.5 text-sm text-[var(--fg-secondary)] leading-relaxed whitespace-pre-line">
                            {feat.body}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] text-center text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Умения и особенности
                </div>
              </section>
            </div>
          </div>

          {/* =================================================================
              PAGE 3 PHB / LSS: FULL-WIDTH SPELLBOOK ORGANIZED BY CIRCLES (0..9)
          ================================================================= */}
          {(spellStats || heroSpells.length > 0) && (
            <section
              className={`mt-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-5 space-y-4 ${
                mobileTab !== 'magic' ? 'hidden xl:block' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-center gap-5">
                  <h2 className="font-display text-xl font-bold text-[var(--fg-primary)]">Лист заклинателя</h2>
                  {spellStats && (
                    <div className="flex flex-wrap items-center gap-4 text-xs tabular">
                      <span>
                        Базовая хар-ка:{' '}
                        <strong>{ABILITIES.find((a) => a.key === spellStats.ability)?.nameRu}</strong>
                      </span>
                      <span>
                        Сл спасброска: <strong className="text-sm">{spellStats.dc}</strong>
                      </span>
                      <span>
                        Бонус атаки заклинанием:{' '}
                        <strong className="text-sm">{formatSigned(spellStats.attackBonus)}</strong>
                      </span>
                      {dailyPrepLimit !== null && (
                        <span>
                          {cls?.spellcasting.mode === 'spellbook' && (
                            <span className="text-[var(--fg-muted)] mr-2">
                              В книге: <strong className="text-[var(--fg-primary)]">{hero.knownOrPreparedSpells.length}</strong> ·
                            </span>
                          )}
                          Подготовлено:{' '}
                          <strong
                            className={`text-sm ${
                              preparedCountAgainstLimit > dailyPrepLimit ? 'text-[var(--status-warn)]' : ''
                            }`}
                          >
                            {preparedCountAgainstLimit} / {dailyPrepLimit}
                          </strong>
                        </span>
                      )}
                      {!isPrepOrBookCaster && spellLimits.canCast && (
                        <span className="text-[var(--fg-muted)]">
                          Известно чар: <strong>{hero.knownOrPreparedSpells.length}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => {
                      setSpellPickerExternal(false);
                      setSpellPickerScope('class');
                      setSpellPickerOpen(true);
                    }}
                    className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
                  >
                    <Icon name="plus" className="w-3.5 h-3.5" />
                    <span>Заклинание класса</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSpellPickerExternal(true);
                      setSpellPickerScope('all');
                      setSpellPickerOpen(true);
                    }}
                    title="Заклинания от расы, черты или предмета — всегда подготовлены и не занимают лимит"
                    className="btn-chamfer btn-chamfer-sm text-xs"
                  >
                    + От расы / черты
                  </button>
                </div>
              </div>

              {/* Pact Magic & Regular Spell Slots Summary Bar */}
              {(hero.spellSlots.length > 0 || pactSlotInfo) && (
                <div className="pb-3.5 border-b border-[var(--border-subtle)]">
                  {renderSlotPipsBar()}
                </div>
              )}

              {/* Class & Race Resources moved cleanly into Spellbook (flat, zero nested cards!) */}
              {renderResourcesBlock(false, true)}

              {/* Grouped by Spell Circle (0 = Заговоры, 1..9 круги) */}
              {spellsByCircle.length === 0 ? (
                <p className="text-xs text-[var(--fg-muted)] py-2">
                  В книге пока нет заговоров и заклинаний. Добавьте их кнопкой выше.
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {spellsByCircle.map(([circle, circleSpells]) => {
                    const slotObj = hero.spellSlots.find((s) => s.level === circle);
                    return (
                      <div key={circle} className="space-y-1.5">
                        <div className="pb-1.5 border-b border-[var(--border-strong)] flex items-center justify-between text-xs">
                          <span className="font-bold uppercase tracking-wider text-[var(--fg-primary)]">
                            {circle === 0 ? 'Заговоры (0 круг)' : `${circle}-й круг`}
                          </span>
                          {circle > 0 && slotObj && (
                            <span className="tabular text-[11px] font-semibold text-[var(--status-arcane)]">
                              Ячейки: {slotObj.max - slotObj.used} / {slotObj.max}
                            </span>
                          )}
                        </div>

                        <div className="divide-y divide-[var(--border-subtle)]">
                          {circleSpells.map((sp) => {
                            const isConcActive = hero.concentrationSpell === sp.nameRu;
                            const isExternal = externalSpellSet.has(sp.slug);
                            const autoSubSource = autoSubclassMap.get(sp.slug) || null;
                            const isAlwaysPreparedBonus = isExternal || Boolean(autoSubSource);
                            const isPrepared = sp.level === 0 || preparedSpellSet.has(sp.slug);
                            const canSpendSlot =
                              sp.level > 0 &&
                              ((slotObj && slotObj.used < slotObj.max) ||
                                Boolean(
                                  pactSlotInfo &&
                                    pactSlotInfo.isStandaloneMulticlass &&
                                    pactSlotInfo.level >= sp.level &&
                                    pactSlotInfo.used < pactSlotInfo.max
                                ));

                            const spellDmgType = resolveSpellDamageType(sp);
                            const spellElemStyle = resolveElementRowStyle(spellDmgType);

                            return (
                              <div
                                key={sp.slug}
                                style={spellElemStyle}
                                className={`py-2 flex items-center justify-between gap-2.5 text-xs ${
                                  spellElemStyle ? 'elem-row-grad px-2 -mx-2 rounded-lg' : ''
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {sp.level > 0 && isPrepOrBookCaster && (
                                    <button
                                      type="button"
                                      disabled={isAlwaysPreparedBonus}
                                      onClick={() => toggleSpellPrepared(sp.slug)}
                                      title={
                                        autoSubSource
                                          ? `Всегда подготовлено (${autoSubSource}, не занимает лимит подготовки)`
                                          : isExternal
                                            ? 'Всегда подготовлено (от расы / черты / предмета)'
                                            : isPrepared
                                              ? 'Подготовлено (нажмите, чтобы снять подготовку)'
                                              : 'В книге, не подготовлено сегодня'
                                      }
                                      aria-label={`Подготовка: ${sp.nameRu}`}
                                      className={`w-3.5 h-3.5 rounded-full border shrink-0 cursor-pointer ${
                                        isPrepared
                                          ? 'bg-[var(--fg-primary)] border-[var(--fg-primary)]'
                                          : 'bg-transparent border-[var(--fg-muted)]'
                                      }`}
                                    />
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => setInspectedSpell(sp)}
                                    className={`text-left min-w-0 hover:underline cursor-pointer ${
                                      !isPrepared ? 'opacity-60' : ''
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-bold text-[var(--fg-primary)] truncate">{sp.nameRu}</span>
                                      {sp.ritual && (
                                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[var(--status-arcane-soft)] text-[var(--status-arcane)] font-semibold">
                                          Р
                                        </span>
                                      )}
                                      {autoSubSource && (
                                        <span
                                          title={`Всегда подготовлено от архетипа «${autoSubSource}»`}
                                          className="text-[10px] px-1.5 py-0.2 rounded bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-semibold"
                                        >
                                          {autoSubSource}
                                        </span>
                                      )}
                                      {isExternal && !autoSubSource && (
                                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] text-[var(--fg-secondary)] font-medium">
                                          Внешн.
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-[var(--fg-muted)] mt-0.5 truncate">
                                      {sp.castingTime} · {sp.range} · {sp.components.join(', ')}
                                    </div>
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 tabular">
                                  {sp.damageFormula && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-semibold text-[11px] text-[var(--fg-secondary)]">
                                      <DamageTypeIcon type={spellDmgType} className="w-3 h-3" />
                                      <span>
                                        {sp.level === 0
                                          ? scaleCantripDamageFormula(sp.damageFormula, hero.level)
                                          : sp.damageFormula}
                                      </span>
                                    </span>
                                  )}
                                  {sp.concentration && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        saveCharacter(
                                          { ...hero, concentrationSpell: isConcActive ? null : sp.nameRu },
                                          isConcActive ? 'снимает Концентрацию' : `концентрируется на «${sp.nameRu}»`
                                        )
                                      }
                                      className={`px-2 py-1 rounded-lg border font-semibold cursor-pointer ${
                                        isConcActive
                                          ? 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
                                          : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--fg-secondary)]'
                                      }`}
                                    >
                                      Конц.
                                    </button>
                                  )}
                                  {sp.level > 0 && isPrepared && (
                                    <button
                                      type="button"
                                      disabled={!canSpendSlot}
                                      onClick={() => spendSpellSlotForLevel(sp.level)}
                                      title="Сотворить: списать 1 ячейку"
                                      className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-35 border border-[var(--border-strong)] font-bold cursor-pointer no-print"
                                    >
                                      −1 яч.
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Non-caster Class & Race Resources (if hero has no Spellbook section) */}
          {!(spellStats || heroSpells.length > 0) && displayResources.length > 0 && (
            <div className="mt-6">
              {renderResourcesBlock(false, false)}
            </div>
          )}

          {/* =================================================================
              PAGE 2 PHB: APPEARANCE, SIZE, BACKSTORY, ALLIES/NOTES & LEVEL CHRONICLE
              Desktop (xl+) stays untouched; on mobile (< xl) lives inside the Portrait modal!
          ================================================================= */}
          <section className="hidden xl:block mt-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-5 space-y-5 text-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Внешность и физические данные
                </span>
                <span className="text-[11px] text-[var(--fg-secondary)]">
                  Размер: <strong>{sizeLabelRu}</strong>
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                {(
                  [
                    ['age', 'Возраст'],
                    ['height', 'Рост'],
                    ['weight', 'Вес'],
                    ['eyes', 'Глаза'],
                    ['skin', 'Кожа'],
                    ['hair', 'Волосы']
                  ] as const
                ).map(([k, lbl]) => (
                  <label key={k} className="block">
                    <span className="text-[10px] text-[var(--fg-muted)] block">{lbl}</span>
                    <input
                      type="text"
                      value={hero.appearance?.[k] || ''}
                      onChange={(e) =>
                        saveCharacter({
                          ...hero,
                          appearance: {
                            age: hero.appearance?.age || '',
                            height: hero.appearance?.height || '',
                            weight: hero.appearance?.weight || '',
                            eyes: hero.appearance?.eyes || '',
                            skin: hero.appearance?.skin || '',
                            hair: hero.appearance?.hair || '',
                            [k]: e.target.value
                          }
                        })
                      }
                      placeholder="—"
                      className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--fg-primary)] focus:outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--border-subtle)]">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                  История и биография персонажа
                </label>
                <textarea
                  rows={4}
                  value={hero.notes.backstory}
                  onChange={(e) =>
                    saveCharacter({
                      ...hero,
                      notes: { ...hero.notes, backstory: e.target.value }
                    })
                  }
                  placeholder="Происхождение героя, важные события прошлого, личная цель..."
                  className="w-full p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none text-xs text-[var(--fg-primary)] leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                  Заметки сессии, союзники и организации
                </label>
                <textarea
                  rows={4}
                  value={hero.notes.sessionNotes}
                  onChange={(e) =>
                    saveCharacter({
                      ...hero,
                      notes: { ...hero.notes, sessionNotes: e.target.value }
                    })
                  }
                  placeholder="Текущие квесты, имена NPC, фракции, обещания и находки..."
                  className="w-full p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none text-xs text-[var(--fg-primary)] leading-relaxed"
                />
              </div>
            </div>

            {(hero.levelHistory || []).length > 0 && (
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2">
                  Хроника развития героя
                </div>
                <div className="flex flex-wrap gap-2">
                  {(hero.levelHistory || []).map((entry) => (
                    <span
                      key={entry.totalLevel}
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-secondary)] tabular"
                    >
                      <strong className="text-[var(--fg-primary)]">Ур. {entry.totalLevel}:</strong> {entry.summaryRu}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* =====================================================================
          MODALS
      ===================================================================== */}
      <ActiveEffectsModal
        open={effectsModalOpen}
        onClose={() => setEffectsModalOpen(false)}
        hero={hero}
        compendium={compendium}
        onSave={saveCharacter}
      />

      <LevelUpModal
        open={levelUpOpen}
        onClose={() => setLevelUpOpen(false)}
        hero={hero}
        compendium={compendium}
        spells={spells}
        onSave={saveCharacter}
      />

      <PdfExportModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        hero={hero}
        compendium={compendium}
        spells={spells}
        cleanFeatures={allSheetFeatures}
      />

      {/* PHB Equipment, Tools & Packs Picker Modal */}
      <ModalDialog
        open={equipmentModalOpen}
        onClose={() => setEquipmentModalOpen(false)}
        title="Справочник снаряжения PHB"
        subtitle="Снаряжение приключенца, инструменты, готовые наборы PHB и свои предметы"
      >
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['gear', `Снаряжение (${compendium.equipment?.length || 0})`],
                ['tools', `Инструменты (${compendium.tools?.length || 0})`],
                ['packs', `Наборы PHB (${Object.keys(compendium.packs || {}).length})`],
                ['custom', 'Свой предмет']
              ] as const
            ).map(([tabId, tabLabel]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setEquipmentModalTab(tabId)}
                className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                  equipmentModalTab === tabId
                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                {tabLabel}
              </button>
            ))}
          </div>

          {equipmentModalTab === 'custom' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = customGearName.trim();
                if (!trimmed) return;
                const qty = Math.max(1, Number(customGearQty) || 1);
                const w = Math.max(0, Number(customGearWeight) || 0);
                const existing = hero.inventory.find((i) => i.nameRu.toLowerCase() === trimmed.toLowerCase());
                const nextInv = existing
                  ? hero.inventory.map((i) => (i.id === existing.id ? { ...i, qty: i.qty + qty } : i))
                  : [...hero.inventory, { id: `item_${Date.now()}`, nameRu: trimmed, qty, weightLb: w }];
                saveCharacter({ ...hero, inventory: nextInv });
                setCustomGearName('');
                setCustomGearQty('1');
              }}
              className="space-y-3 pt-1"
            >
              <label className="block">
                <span className="text-[var(--fg-secondary)] font-medium">Название предмета</span>
                <input
                  type="text"
                  required
                  value={customGearName}
                  onChange={(e) => setCustomGearName(e.target.value)}
                  placeholder="Напр. Письмо с печатью бургомистра..."
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[var(--fg-secondary)] font-medium">Количество</span>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={customGearQty}
                    onChange={(e) => setCustomGearQty(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] tabular"
                  />
                </label>
                <label className="block">
                  <span className="text-[var(--fg-secondary)] font-medium">Вес 1 шт. (фунтов)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={customGearWeight}
                    onChange={(e) => setCustomGearWeight(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] tabular"
                  />
                </label>
              </div>
              <button type="submit" className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs">
                Добавить в рюкзак
              </button>
            </form>
          ) : equipmentModalTab === 'packs' ? (
            <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)] pr-1">
              {Object.values(compendium.packs || {}).map((pack) => (
                <div key={pack.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-[var(--fg-primary)]">
                      {pack.nameRu}{' '}
                      <span className="font-normal text-[var(--fg-muted)] tabular">({pack.costGp} ЗМ)</span>
                    </div>
                    <p className="text-[11px] text-[var(--fg-secondary)] mt-0.5 leading-snug">
                      {pack.items.map((pi) => `${pi.nameRu}${pi.qty > 1 ? ` ×${pi.qty}` : ''}`).join(', ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      let nextInv = [...hero.inventory];
                      pack.items.forEach((pi, pIdx) => {
                        const existing = nextInv.find((x) => x.nameRu.toLowerCase() === pi.nameRu.toLowerCase());
                        if (existing) {
                          nextInv = nextInv.map((x) =>
                            x.id === existing.id ? { ...x, qty: x.qty + pi.qty } : x
                          );
                        } else {
                          nextInv.push({
                            id: `item_${Date.now()}_${pIdx}`,
                            nameRu: pi.nameRu,
                            qty: pi.qty,
                            weightLb: pi.weightLb || 0
                          });
                        }
                      });
                      saveCharacter({ ...hero, inventory: nextInv });
                      setEquipmentModalOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-semibold shrink-0 cursor-pointer"
                  >
                    Распаковать
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <>
              <input
                type="search"
                value={equipmentSearch}
                onChange={(e) => setEquipmentSearch(e.target.value)}
                placeholder="Поиск по названию снаряжения..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
              <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)] pr-1">
                {(equipmentModalTab === 'gear' ? compendium.equipment || [] : compendium.tools || [])
                  .filter((item) => !equipmentSearch || item.nameRu.toLowerCase().includes(equipmentSearch.toLowerCase()))
                  .map((item) => {
                    const inBag = hero.inventory.find((x) => x.nameRu.toLowerCase() === item.nameRu.toLowerCase());
                    return (
                      <div key={item.slug || item.nameRu} className="py-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--fg-primary)] truncate">{item.nameRu}</div>
                          <div className="text-[11px] text-[var(--fg-muted)] tabular">
                            {item.cost || '—'}
                            {trackWeight && item.weightLb ? ` · ${item.weightLb} фнт` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextInv = inBag
                              ? hero.inventory.map((x) => (x.id === inBag.id ? { ...x, qty: x.qty + 1 } : x))
                              : [
                                  ...hero.inventory,
                                  {
                                    id: `item_${Date.now()}`,
                                    nameRu: item.nameRu,
                                    qty: 1,
                                    weightLb: item.weightLb || 0
                                  }
                                ];
                            saveCharacter({ ...hero, inventory: nextInv });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] font-semibold shrink-0 cursor-pointer tabular"
                        >
                          {inBag ? `+1 (есть ${inBag.qty})` : '+ В рюкзак'}
                        </button>
                      </div>
                    );
                  })}
              </div>
            </>
          )}
        </div>
      </ModalDialog>

      {/* DMG Magic Item Attunement Picker Modal */}
      <ModalDialog
        open={attunementModalOpen}
        onClose={() => setAttunementModalOpen(false)}
        title="Настройка на магический предмет"
        subtitle={`По правилам D&D 5e персонаж может быть настроен максимум на 3 предмета одновременно (сейчас ${activeAttunementCount} / 3)`}
      >
        <div className="space-y-3 text-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = attunementSearch.trim();
              if (!trimmed) return;
              const item: AttunedMagicItem = {
                id: `att_${Date.now()}`,
                nameRu: trimmed,
                active: activeAttunementCount < 3
              };
              saveCharacter({ ...hero, attunements: [...attunements, item] });
              setAttunementSearch('');
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={attunementSearch}
              onChange={(e) => setAttunementSearch(e.target.value)}
              placeholder="Поиск в каталоге DMG или название своего артефакта..."
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
            />
            {attunementSearch.trim() && (
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-semibold shrink-0 cursor-pointer"
              >
                + Свой предмет
              </button>
            )}
          </form>

          {/* Items already in Hero's Backpack / Attacks that aren't attuned yet */}
          {hero.inventory.length > 0 && !attunementSearch && (
            <div className="pb-2.5 border-b border-[var(--border-subtle)] space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                Быстрая настройка на предмет из рюкзака
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                {hero.inventory
                  .filter((inv) => !attunements.some((a) => a.nameRu.toLowerCase() === inv.nameRu.toLowerCase()))
                  .slice(0, 10)
                  .map((inv) => (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => {
                        saveCharacter({
                          ...hero,
                          attunements: [
                            ...attunements,
                            {
                              id: `att_${Date.now()}`,
                              nameRu: inv.nameRu,
                              active: activeAttunementCount < 3
                            }
                          ]
                        });
                      }}
                      className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] font-medium cursor-pointer"
                    >
                      + {inv.nameRu}
                    </button>
                  ))}
              </div>
            </div>
          )}

          <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-subtle)] pr-1">
            {DMG_ATTUNEMENT_CATALOG.filter(
              (m) =>
                !attunementSearch ||
                m.nameRu.toLowerCase().includes(attunementSearch.toLowerCase()) ||
                m.summaryRu.toLowerCase().includes(attunementSearch.toLowerCase())
            ).map((m) => {
              const already = attunements.some((a) => a.nameRu.toLowerCase() === m.nameRu.toLowerCase());
              return (
                <div key={m.nameRu} className="py-2.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-[var(--fg-primary)]">
                      {m.nameRu}{' '}
                      <span className="font-normal text-[11px] text-[var(--fg-muted)]">· {m.rarityRu}</span>
                    </div>
                    <p className="text-[11px] text-[var(--fg-secondary)] mt-0.5">{m.summaryRu}</p>
                  </div>
                  <button
                    type="button"
                    disabled={already}
                    onClick={() => {
                      saveCharacter({
                        ...hero,
                        attunements: [
                          ...attunements,
                          {
                            id: `att_${Date.now()}`,
                            nameRu: m.nameRu,
                            active: activeAttunementCount < 3
                          }
                        ]
                      });
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border font-semibold shrink-0 cursor-pointer ${
                      already
                        ? 'bg-[var(--bg-elevated)] text-[var(--fg-muted)] border-[var(--border-subtle)]'
                        : 'bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--fg-primary)]'
                    }`}
                  >
                    {already ? 'Добавлен ✓' : '+ Настроиться'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </ModalDialog>

      {/* Hero Profile, Large Portrait, Appearance, Backstory & Session Notes Modal */}
      <ModalDialog
        open={portraitModalOpen}
        onClose={() => setPortraitModalOpen(false)}
        title={hero.name || 'Профиль героя'}
        subtitle={`${raceFullLabelRu} · ${formatClassLevelsLabelRu(hero, compendium)} · Размер: ${sizeLabelRu}`}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-5 text-xs">
          {/* Large Portrait Showcase + Upload / Crest Controls */}
          <div className="flex flex-col items-center gap-3">
            {hero.portraitDataUrl ? (
              <img
                src={hero.portraitDataUrl}
                alt={hero.name}
                className="w-full max-h-80 object-contain rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)]"
              />
            ) : (
              <PortraitCrest crest={hero.portraitCrest} alt={hero.name} className="w-28 h-28" />
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => portraitFileRef.current?.click()}
                className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
              >
                <Icon name="upload" className="w-3.5 h-3.5" />
                <span>{hero.portraitDataUrl ? 'Сменить портрет' : 'Загрузить портрет'}</span>
              </button>
              {hero.portraitDataUrl && (
                <button
                  type="button"
                  onClick={() => saveCharacter({ ...hero, portraitDataUrl: null })}
                  className="btn-chamfer btn-chamfer-sm text-xs"
                >
                  Убрать фото
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPortraitModalOpen(false);
                  editCharacterInWizard(hero);
                }}
                title="Вернуться в пошаговый конструктор, чтобы изменить расу, класс, боевой стиль, характеристики или предысторию"
                className="btn-chamfer btn-chamfer-sm text-xs"
              >
                <Icon name="book" className="w-3.5 h-3.5" />
                <span>Открыть в конструкторе</span>
              </button>
            </div>
          </div>

          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] block mb-1">
              Имя персонажа
            </span>
            <input
              type="text"
              value={hero.name}
              onChange={(e) => saveCharacter({ ...hero, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] font-semibold text-sm text-[var(--fg-primary)]"
            />
          </label>

          {/* Background Personality Boxes (Traits / Ideals / Bonds / Flaws — accessible right in Personal Info on Portrait!) */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              {hero.notes.personalitySource || (bg ? `Предыстория «${bg.nameRu}»` : 'Характер и личность')}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  ['personality', 'Черты характера', 'Впишите черты характера...'],
                  ['ideals', 'Идеалы', 'Впишите идеалы...'],
                  ['bonds', 'Привязанности', 'Впишите привязанности...'],
                  ['flaws', 'Слабости', 'Впишите слабости...']
                ] as const
              ).map(([field, label, placeholder]) => (
                <label key={field} className="block">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)] block mb-1">
                    {label}
                  </span>
                  <textarea
                    rows={2}
                    value={hero.notes[field] || ''}
                    onChange={(e) =>
                      saveCharacter({
                        ...hero,
                        notes: { ...hero.notes, [field]: e.target.value }
                      })
                    }
                    placeholder={placeholder}
                    className="w-full p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none text-xs text-[var(--fg-primary)] leading-snug resize-none"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Appearance & Physical Details */}
          <div className="pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                Внешность и физические данные
              </span>
              <span className="text-[11px] text-[var(--fg-secondary)]">
                Размер: <strong>{sizeLabelRu}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(
                [
                  ['age', 'Возраст'],
                  ['height', 'Рост'],
                  ['weight', 'Вес'],
                  ['eyes', 'Глаза'],
                  ['skin', 'Кожа'],
                  ['hair', 'Волосы']
                ] as const
              ).map(([k, lbl]) => (
                <label key={k} className="block">
                  <span className="text-[10px] text-[var(--fg-muted)] block">{lbl}</span>
                  <input
                    type="text"
                    value={hero.appearance?.[k] || ''}
                    onChange={(e) =>
                      saveCharacter({
                        ...hero,
                        appearance: {
                          age: hero.appearance?.age || '',
                          height: hero.appearance?.height || '',
                          weight: hero.appearance?.weight || '',
                          eyes: hero.appearance?.eyes || '',
                          skin: hero.appearance?.skin || '',
                          hair: hero.appearance?.hair || '',
                          [k]: e.target.value
                        }
                      })
                    }
                    placeholder="—"
                    className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--fg-primary)] focus:outline-none"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Backstory & Session Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--border-subtle)]">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                История и биография персонажа
              </label>
              <textarea
                rows={4}
                value={hero.notes.backstory}
                onChange={(e) =>
                  saveCharacter({
                    ...hero,
                    notes: { ...hero.notes, backstory: e.target.value }
                  })
                }
                placeholder="Происхождение героя, важные события прошлого, личная цель..."
                className="w-full p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none text-xs text-[var(--fg-primary)] leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                Заметки сессии, союзники и организации
              </label>
              <textarea
                rows={4}
                value={hero.notes.sessionNotes}
                onChange={(e) =>
                  saveCharacter({
                    ...hero,
                    notes: { ...hero.notes, sessionNotes: e.target.value }
                  })
                }
                placeholder="Текущие квесты, имена NPC, фракции, обещания и находки..."
                className="w-full p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none text-xs text-[var(--fg-primary)] leading-relaxed"
              />
            </div>
          </div>

          {(hero.levelHistory || []).length > 0 && (
            <div className="pt-3 border-t border-[var(--border-subtle)]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2">
                Хроника развития героя
              </div>
              <div className="flex flex-wrap gap-2">
                {(hero.levelHistory || []).map((entry) => (
                  <span
                    key={entry.totalLevel}
                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-secondary)] tabular"
                  >
                    <strong className="text-[var(--fg-primary)]">Ур. {entry.totalLevel}:</strong> {entry.summaryRu}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Fallback Vector Crest Picker */}
          <div className="pt-3 border-t border-[var(--border-subtle)]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-2">
              Герб (если нет фото)
            </div>
            <div className="grid grid-cols-4 gap-2">
              {CREST_OPTIONS.map((cr) => {
                const active = !hero.portraitDataUrl && hero.portraitCrest === cr.id;
                return (
                  <button
                    key={cr.id}
                    type="button"
                    onClick={() => saveCharacter({ ...hero, portraitCrest: cr.id, portraitDataUrl: null })}
                    className={`p-2 rounded-xl border flex flex-col items-center gap-1 cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-elevated)] border-2 border-[var(--fg-primary)] font-bold'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-secondary)]'
                    }`}
                  >
                    <PortraitCrest crest={cr.id} className="w-7 h-7" />
                    <span>{cr.labelRu}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </ModalDialog>

      {/* Languages & Proficiencies Editor Modal */}
      <ModalDialog
        open={proficienciesModalOpen}
        onClose={() => setProficienciesModalOpen(false)}
        title="Языки, доспехи и инструменты"
      >
        <div className="space-y-4 text-xs">
          <div>
            <div className="font-bold text-[var(--fg-primary)] mb-1.5">Владение доспехами</div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['light', 'Лёгкие'],
                  ['medium', 'Средние'],
                  ['heavy', 'Тяжёлые'],
                  ['shield', 'Щиты']
                ] as const
              ).map(([cat, lbl]) => {
                const active = hero.armorProficiencies.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? hero.armorProficiencies.filter((x) => x !== cat)
                        : [...hero.armorProficiencies, cat];
                      saveCharacter({ ...hero, armorProficiencies: next });
                    }}
                    className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-secondary)]'
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <div className="font-bold text-[var(--fg-primary)]">Языки</div>
            <div className="flex flex-wrap gap-1.5">
              {hero.languages.map((ln) => (
                <button
                  key={ln}
                  type="button"
                  onClick={() =>
                    saveCharacter({ ...hero, languages: hero.languages.filter((x) => x !== ln) })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-medium cursor-pointer"
                >
                  {ln} ×
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newLangInput.trim()) return;
                if (!hero.languages.includes(newLangInput.trim())) {
                  saveCharacter({ ...hero, languages: [...hero.languages, newLangInput.trim()] });
                }
                setNewLangInput('');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                list="grimoire-langs-list"
                value={newLangInput}
                onChange={(e) => setNewLangInput(e.target.value)}
                placeholder="Добавить язык..."
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
              <datalist id="grimoire-langs-list">
                {compendium.languages.map((l) => (
                  <option key={l.slug} value={l.nameRu} />
                ))}
              </datalist>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-semibold cursor-pointer"
              >
                Добавить
              </button>
            </form>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <div className="font-bold text-[var(--fg-primary)]">Инструменты</div>
            <div className="flex flex-wrap gap-1.5">
              {hero.toolProficiencies.map((tl) => (
                <button
                  key={tl}
                  type="button"
                  onClick={() =>
                    saveCharacter({
                      ...hero,
                      toolProficiencies: hero.toolProficiencies.filter((x) => x !== tl)
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-medium cursor-pointer"
                >
                  {tl} ×
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newToolInput.trim()) return;
                if (!hero.toolProficiencies.includes(newToolInput.trim())) {
                  saveCharacter({ ...hero, toolProficiencies: [...hero.toolProficiencies, newToolInput.trim()] });
                }
                setNewToolInput('');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                list="grimoire-tools-list"
                value={newToolInput}
                onChange={(e) => setNewToolInput(e.target.value)}
                placeholder="Добавить инструмент..."
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
              <datalist id="grimoire-tools-list">
                {compendium.tools.map((t) => (
                  <option key={t.slug} value={t.nameRu} />
                ))}
              </datalist>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-semibold cursor-pointer"
              >
                Добавить
              </button>
            </form>
          </div>
        </div>
      </ModalDialog>

      {/* Direct Ability Score Editor Modal */}
      <ModalDialog
        open={Boolean(editingAbility)}
        onClose={() => setEditingAbility(null)}
        title={editingAbility ? `Характеристика: ${ABILITIES.find((a) => a.key === editingAbility)?.nameRu}` : ''}
        maxWidthClass="max-w-sm"
      >
        {editingAbility && (
          <div className="flex items-center justify-between gap-4 py-2 tabular">
            <button
              type="button"
              onClick={() =>
                saveCharacter({
                  ...hero,
                  abilities: { ...hero.abilities, [editingAbility]: Math.max(1, hero.abilities[editingAbility] - 1) }
                })
              }
              className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-lg font-bold cursor-pointer"
            >
              −
            </button>
            <div className="text-center">
              <div className="text-4xl font-bold">{hero.abilities[editingAbility]}</div>
              <div className="text-xs text-[var(--fg-muted)] mt-1">
                Модификатор {formatSigned(abilityMod(hero.abilities[editingAbility]))}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                saveCharacter({
                  ...hero,
                  abilities: { ...hero.abilities, [editingAbility]: Math.min(30, hero.abilities[editingAbility] + 1) }
                })
              }
              className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-lg font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        )}
      </ModalDialog>

      {/* Resistances / Immunities / Vulnerabilities Modal */}
      <ModalDialog
        open={defenseModalOpen}
        onClose={() => setDefenseModalOpen(false)}
        title="Сопротивления, иммунитеты и уязвимости"
        subtitle="Автоматически учитываются при нанесении урона на листе и на Столе Мастера"
      >
        <div className="divide-y divide-[var(--border-subtle)] text-xs max-h-96 overflow-y-auto">
          {compendium.damageTypes.map((dt) => {
            const isRes = hero.resistances.includes(dt.id);
            const isImm = hero.immunities.includes(dt.id);
            const isVul = hero.vulnerabilities.includes(dt.id);

            const setMode = (mode: 'none' | 'res' | 'imm' | 'vul') => {
              saveCharacter({
                ...hero,
                resistances:
                  mode === 'res' ? [...hero.resistances.filter((x) => x !== dt.id), dt.id] : hero.resistances.filter((x) => x !== dt.id),
                immunities:
                  mode === 'imm' ? [...hero.immunities.filter((x) => x !== dt.id), dt.id] : hero.immunities.filter((x) => x !== dt.id),
                vulnerabilities:
                  mode === 'vul'
                    ? [...hero.vulnerabilities.filter((x) => x !== dt.id), dt.id]
                    : hero.vulnerabilities.filter((x) => x !== dt.id)
              });
            };

            return (
              <div key={dt.id} className="py-2 flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--fg-primary)]">{dt.nameRu}</span>
                <div className="inline-flex gap-1">
                  <button
                    type="button"
                    onClick={() => setMode(isRes ? 'none' : 'res')}
                    className={`px-2 py-1 rounded border font-medium cursor-pointer ${
                      isRes
                        ? 'bg-[var(--status-hp-soft)] border-[var(--status-hp)] text-[var(--status-hp)]'
                        : 'border-[var(--border-subtle)] text-[var(--fg-muted)]'
                    }`}
                  >
                    Сопр. ½
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode(isImm ? 'none' : 'imm')}
                    className={`px-2 py-1 rounded border font-medium cursor-pointer ${
                      isImm
                        ? 'bg-[var(--status-arcane-soft)] border-[var(--status-arcane)] text-[var(--status-arcane)]'
                        : 'border-[var(--border-subtle)] text-[var(--fg-muted)]'
                    }`}
                  >
                    Имм. 0
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode(isVul ? 'none' : 'vul')}
                    className={`px-2 py-1 rounded border font-medium cursor-pointer ${
                      isVul
                        ? 'bg-[var(--status-danger-soft)] border-[var(--status-danger)] text-[var(--status-danger)]'
                        : 'border-[var(--border-subtle)] text-[var(--fg-muted)]'
                    }`}
                  >
                    Уязв. ×2
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </ModalDialog>

      {/* Subclass / Archetype Picker Modal */}
      <ModalDialog
        open={subclassModalOpen}
        onClose={() => setSubclassModalOpen(false)}
        title={`Архетип класса: ${cls?.nameRu || ''}`}
        subtitle={`Доступно архетипов в базе: ${subclassesForClass.length}`}
      >
        <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border-subtle)] text-xs pr-1">
          {subclassesForClass.map((sc) => {
            const active = hero.subclassSlug === sc.slug;
            return (
              <div key={sc.slug} className="py-3 flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-[var(--fg-primary)]">
                    {sc.nameRu} {sc.source ? <span className="font-normal text-[var(--fg-muted)]">({sc.source})</span> : null}
                  </div>
                  {sc.description && <p className="text-[var(--fg-secondary)] mt-1">{sc.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    saveCharacter({ ...hero, subclassSlug: sc.slug }, `выбирает архетип «${sc.nameRu}»`);
                    setSubclassModalOpen(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg border font-semibold shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                  }`}
                >
                  {active ? 'Выбран ✓' : 'Выбрать'}
                </button>
              </div>
            );
          })}
        </div>
      </ModalDialog>

      {/* Armor, AC & Initiative Modal */}
      <ModalDialog open={armorModalOpen} onClose={() => setArmorModalOpen(false)} title="Защита (КД) и Инициатива">
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] space-y-1 text-[var(--fg-secondary)]">
            <div>
              КД: <strong className="text-[var(--fg-primary)]">{acInfo.total}</strong> ({acInfo.breakdown})
            </div>
            <div>
              Инициатива: <strong className="text-[var(--fg-primary)]">{formatSigned(initInfo.total)}</strong> ({initInfo.breakdown})
            </div>
          </div>

          <div>
            <label className="block text-[var(--fg-secondary)] mb-1">Надетый доспех</label>
            <select
              value={hero.equippedArmorSlug || ''}
              onChange={(e) => saveCharacter({ ...hero, equippedArmorSlug: e.target.value || null })}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
            >
              <option value="">Без доспеха</option>
              {compendium.armor
                .filter((a) => a.category !== 'shield')
                .map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.nameRu} (
                    {a.addDex
                      ? a.maxDex < 99
                        ? `${a.baseAc} + ЛОВ, макс. ${a.maxDex}`
                        : `${a.baseAc} + ЛОВ`
                      : `КД ${a.baseAc}`}
                    )
                  </option>
                ))}
            </select>
          </div>

          <label className="flex items-center justify-between py-2 border-t border-[var(--border-subtle)] cursor-pointer">
            <span className="font-medium">Щит в руке (+2 КД)</span>
            <input
              type="checkbox"
              checked={hero.shieldEquipped}
              onChange={(e) => saveCharacter({ ...hero, shieldEquipped: e.target.checked })}
            />
          </label>

          <label className="flex items-center justify-between py-2 border-y border-[var(--border-subtle)] cursor-pointer">
            <span className="font-medium">Доспехи мага активны (база 13 + ЛОВ без брони)</span>
            <input
              type="checkbox"
              checked={hero.mageArmorActive}
              onChange={(e) => saveCharacter({ ...hero, mageArmorActive: e.target.checked })}
            />
          </label>

          <div className="flex items-center justify-between">
            <span>Постоянный бонус экипировки к КД (кольцо/плащ)</span>
            <input
              type="number"
              value={hero.acBonus}
              onChange={(e) => saveCharacter({ ...hero, acBonus: Number(e.target.value) || 0 })}
              className="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] tabular text-right"
            />
          </div>

          <div className="flex items-center justify-between">
            <span>Доп. ручной бонус к Инициативе</span>
            <input
              type="number"
              value={hero.initiativeBonus || 0}
              onChange={(e) => saveCharacter({ ...hero, initiativeBonus: Number(e.target.value) || 0 })}
              className="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] tabular text-right"
            />
          </div>
        </div>
      </ModalDialog>

      {/* Add Weapon from Compendium Modal */}
      <ModalDialog open={weaponModalOpen} onClose={() => setWeaponModalOpen(false)} title="Добавить оружие из справочника">
        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)] text-xs">
          {compendium.weapons.map((w) => {
            const prof =
              isWeaponProficient(w, cls, race) ||
              effectiveProfs.weapons.includes(w.category) ||
              effectiveProfs.weapons.includes(w.slug);
            return (
              <div key={w.slug} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[var(--fg-primary)]">{w.nameRu}</div>
                  <div className="text-[var(--fg-muted)]">
                    {w.damage} {w.damageType} · {prof ? 'Владеет' : 'Без владения'}
                    {w.properties.length > 0 ? ` · ${w.properties.join(', ')}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    saveCharacter({
                      ...hero,
                      attacks: [
                        ...hero.attacks,
                        {
                          id: `atk_${Date.now()}`,
                          weaponSlug: w.slug,
                          nameRu: w.nameRu,
                          ability: bestWeaponAbility(w, hero.abilities),
                          proficient: prof,
                          magicBonus: 0,
                          damageDice: w.damage,
                          damageType: w.damageType,
                          properties: w.properties
                        }
                      ]
                    });
                    setWeaponModalOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-semibold shrink-0 cursor-pointer"
                >
                  Добавить
                </button>
              </div>
            );
          })}
        </div>
      </ModalDialog>

      {/* Full LSS-Style Attack / Weapon Editor Modal */}
      <ModalDialog
        open={Boolean(editingAttack)}
        onClose={() => setEditingAttack(null)}
        title={editingAttack ? `Настройка атаки: ${editingAttack.nameRu}` : ''}
        subtitle="Гибкая настройка характеристики (СИЛ/ЛОВ/ХАР/ИНТ), магического бонуса и кости урона"
      >
        {editingAttack && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const exists = hero.attacks.some((a) => a.id === editingAttack.id);
              const nextAttacks = exists
                ? hero.attacks.map((a) => (a.id === editingAttack.id ? editingAttack : a))
                : [...hero.attacks, editingAttack];
              saveCharacter({ ...hero, attacks: nextAttacks });
              setEditingAttack(null);
            }}
            className="space-y-3.5 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[var(--fg-secondary)] font-medium">Название</span>
                <input
                  type="text"
                  required
                  value={editingAttack.nameRu}
                  onChange={(e) => setEditingAttack({ ...editingAttack, nameRu: e.target.value })}
                  className="mt-1 w-full px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] font-semibold"
                />
              </label>

              <label className="block">
                <span className="text-[var(--fg-secondary)] font-medium">Характеристика атаки</span>
                <select
                  value={editingAttack.ability}
                  onChange={(e) =>
                    setEditingAttack({ ...editingAttack, ability: e.target.value as AbilityKey })
                  }
                  className="mt-1 w-full px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-strong)] font-semibold"
                >
                  {ABILITIES.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.nameRu} ({formatSigned(abilityMod(hero.abilities[a.key]))})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-[var(--fg-secondary)] font-medium">Кость урона (напр. 1d8, 2d6)</span>
                <input
                  type="text"
                  required
                  value={editingAttack.damageDice}
                  onChange={(e) => setEditingAttack({ ...editingAttack, damageDice: e.target.value })}
                  className="mt-1 w-full px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] tabular font-semibold"
                />
              </label>

              <label className="block">
                <span className="text-[var(--fg-secondary)] font-medium">Вид урона</span>
                <input
                  type="text"
                  value={editingAttack.damageType}
                  onChange={(e) => setEditingAttack({ ...editingAttack, damageType: e.target.value })}
                  className="mt-1 w-full px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                />
              </label>

              <label className="block">
                <span className="text-[var(--fg-secondary)] font-medium">Магический бонус (+0..+3)</span>
                <input
                  type="number"
                  min={-5}
                  max={10}
                  value={editingAttack.magicBonus}
                  onChange={(e) =>
                    setEditingAttack({ ...editingAttack, magicBonus: Number(e.target.value) || 0 })
                  }
                  className="mt-1 w-full px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] tabular font-semibold"
                />
              </label>

              <label className="flex items-center gap-2 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingAttack.proficient}
                  onChange={(e) =>
                    setEditingAttack({ ...editingAttack, proficient: e.target.checked })
                  }
                />
                <span className="font-semibold text-[var(--fg-primary)]">
                  Владение оружием (+{pb} к попаданию)
                </span>
              </label>
            </div>

            <label className="block">
              <span className="text-[var(--fg-secondary)] font-medium">Заметка (дистанция, особое свойство)</span>
              <input
                type="text"
                value={editingAttack.notes || ''}
                onChange={(e) => setEditingAttack({ ...editingAttack, notes: e.target.value })}
                placeholder="Напр. дист. 80/320 фт, серебряное, оружие договора..."
                className="mt-1 w-full px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              />
            </label>

            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
              {hero.attacks.some((a) => a.id === editingAttack.id) ? (
                <button
                  type="button"
                  onClick={() => {
                    saveCharacter({
                      ...hero,
                      attacks: hero.attacks.filter((a) => a.id !== editingAttack.id)
                    });
                    setEditingAttack(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[var(--status-danger)] text-[var(--status-danger)] font-semibold cursor-pointer"
                >
                  Удалить атаку
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAttack(null)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-medium cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
                >
                  Сохранить
                </button>
              </div>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Weapon Property PHB Rule Hint Modal */}
      <ModalDialog
        open={Boolean(inspectedPropHint)}
        onClose={() => setInspectedPropHint(null)}
        title={inspectedPropHint?.title || ''}
        subtitle="Свойство оружия (PHB 2014)"
        maxWidthClass="max-w-md"
      >
        {inspectedPropHint && (
          <p className="text-xs text-[var(--fg-primary)] leading-relaxed">{inspectedPropHint.rule}</p>
        )}
      </ModalDialog>

      {/* Add Spell / Cantrip Modal (Class + Conditional Subclass/TCE Spells or External Race/Feat/Item) */}
      <ModalDialog
        open={spellPickerOpen}
        onClose={() => setSpellPickerOpen(false)}
        title={
          spellPickerExternal
            ? 'Заклинание от расы, черты или предмета'
            : `Заклинания класса: ${cls?.nameRu || 'Справочник'}`
        }
        subtitle={
          spellPickerExternal
            ? 'Всегда подготовлено и не занимает дневной лимит подготовки класса'
            : 'Включает базовый список класса, заклинания архетипа/покровителя и доп. список Таши (TCE)'
        }
      >
        <div className="space-y-2.5 mb-3 text-xs">
          {!spellPickerExternal && cls && (
            <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  setSpellPickerScope('class');
                  if (spellCircleFilter !== 'all' && spellCircleFilter > spellLimits.maxSpellLevel) {
                    setSpellCircleFilter('all');
                  }
                }}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  spellPickerScope === 'class'
                    ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)]'
                    : 'text-[var(--fg-muted)]'
                }`}
              >
                Доступные классу и архетипу
              </button>
              <button
                type="button"
                onClick={() => setSpellPickerScope('all')}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  spellPickerScope === 'all'
                    ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)]'
                    : 'text-[var(--fg-muted)]'
                }`}
              >
                Все заклинания (524)
              </button>
            </div>
          )}
          <input
            type="search"
            value={spellSearch}
            onChange={(e) => setSpellSearch(e.target.value)}
            placeholder="Поиск заклинания по названию..."
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
          />
          <div className="flex flex-wrap gap-1">
            {(['all', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const)
              .filter(
                (c) =>
                  spellPickerExternal ||
                  spellPickerScope === 'all' ||
                  c === 'all' ||
                  c === 0 ||
                  c <= Math.max(1, spellLimits.maxSpellLevel)
              )
              .map((c) => (
                <button
                  key={String(c)}
                  type="button"
                  onClick={() => setSpellCircleFilter(c)}
                  className={`px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                    spellCircleFilter === c
                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                      : 'bg-[var(--bg-canvas)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                  }`}
                >
                  {c === 'all' ? 'Все' : c === 0 ? 'Заг' : `${c} кр`}
                </button>
              ))}
          </div>
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)] text-xs">
          {spells
            .filter((s) => {
              if (!spellPickerExternal && spellPickerScope === 'class' && s.level > spellLimits.maxSpellLevel) {
                return false;
              }
              return spellCircleFilter === 'all' || s.level === spellCircleFilter;
            })
            .filter((s) => !spellSearch || s.nameRu.toLowerCase().includes(spellSearch.toLowerCase()))
            .map((sp) => {
              const classLvl = getEffectiveClassLevels(hero)[hero.classSlug] || hero.level;
              const avail = getSpellConditionalAvailability(
                sp.slug,
                sp.classes,
                cls,
                activeSubclass,
                classLvl,
                spellLimits.spellListClass
              );
              return { sp, avail };
            })
            .filter(({ avail }) => spellPickerExternal || spellPickerScope === 'all' || avail.allowed)
            .slice(0, 110)
            .map(({ sp, avail }) => {
              const autoSubSource = autoSubclassMap.get(sp.slug) || null;
              const ownedExternal = (hero.externalSpells || []).includes(sp.slug);
              const ownedClass =
                Boolean(autoSubSource) ||
                hero.cantrips.includes(sp.slug) ||
                hero.knownOrPreparedSpells.includes(sp.slug);
              const owned = spellPickerExternal ? ownedExternal : ownedClass;
              const pickerDmgType = resolveSpellDamageType(sp);
              const pickerElemStyle = resolveElementRowStyle(pickerDmgType);

              return (
                <div
                  key={sp.slug}
                  style={pickerElemStyle}
                  className={`py-2 flex items-center justify-between gap-2 ${
                    pickerElemStyle ? 'elem-row-grad px-2 -mx-2 rounded-lg' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInspectedSpell(sp)}
                        className="font-semibold text-[var(--fg-primary)] hover:underline text-left cursor-pointer"
                      >
                        {sp.nameRu}
                      </button>
                      <span className="text-[var(--fg-muted)]">
                        {sp.level === 0 ? 'Заговор' : `${sp.level} круг`} · {sp.source}
                      </span>
                      {sp.damageFormula && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[var(--fg-secondary)] tabular">
                          <DamageTypeIcon type={pickerDmgType} className="w-3 h-3" />
                          <span>{sp.damageFormula}</span>
                        </span>
                      )}
                      {avail.conditionBadgeRu && (
                        <span className="px-1.5 py-0.2 rounded bg-[var(--status-arcane-soft)] text-[var(--status-arcane)] text-[10px] font-semibold">
                          {avail.conditionBadgeRu}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!spellPickerExternal && Boolean(autoSubSource)}
                    onClick={() => {
                      if (spellPickerExternal) {
                        if (sp.level === 0) {
                          const nextC = ownedClass
                            ? hero.cantrips.filter((x) => x !== sp.slug)
                            : [...hero.cantrips, sp.slug];
                          saveCharacter({ ...hero, cantrips: nextC });
                        } else {
                          const currExt = hero.externalSpells || [];
                          const nextExt = ownedExternal
                            ? currExt.filter((x) => x !== sp.slug)
                            : [...currExt, sp.slug];
                          saveCharacter({ ...hero, externalSpells: nextExt });
                        }
                      } else if (sp.level === 0) {
                        const next = ownedClass
                          ? hero.cantrips.filter((x) => x !== sp.slug)
                          : [...hero.cantrips, sp.slug];
                        saveCharacter({ ...hero, cantrips: next });
                      } else {
                        const next = ownedClass
                          ? hero.knownOrPreparedSpells.filter((x) => x !== sp.slug)
                          : [...hero.knownOrPreparedSpells, sp.slug];
                        const nextPrep = hero.preparedSpells
                          ? ownedClass
                            ? hero.preparedSpells.filter((x) => x !== sp.slug)
                            : [...hero.preparedSpells, sp.slug]
                          : undefined;
                        saveCharacter({
                          ...hero,
                          knownOrPreparedSpells: next,
                          ...(nextPrep ? { preparedSpells: nextPrep } : {})
                        });
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg border font-semibold shrink-0 cursor-pointer ${
                      owned
                        ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-strong)] text-[var(--fg-primary)]'
                    }`}
                  >
                    {autoSubSource && !spellPickerExternal
                      ? 'От архетипа ✓'
                      : owned
                        ? 'Добавлено ✓'
                        : '+ Добавить'}
                  </button>
                </div>
              );
            })}
        </div>
      </ModalDialog>

      {/* Add Feat Modal */}
      <ModalDialog open={featModalOpen} onClose={() => setFeatModalOpen(false)} title="Черты D&D 5e (105)">
        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)] text-xs">
          {compendium.feats.map((f) => {
            const owned = hero.featSlugs.includes(f.slug);
            return (
              <div key={f.slug} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-[var(--fg-primary)]">
                    {f.nameRu} <span className="font-normal text-[var(--fg-muted)]">({f.source})</span>
                  </div>
                  {f.summary && <p className="text-[var(--fg-secondary)] mt-0.5">{f.summary}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = owned ? hero.featSlugs.filter((x) => x !== f.slug) : [...hero.featSlugs, f.slug];
                    saveCharacter({ ...hero, featSlugs: next });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-semibold shrink-0 cursor-pointer"
                >
                  {owned ? 'Убрать' : 'Взять'}
                </button>
              </div>
            );
          })}
        </div>
      </ModalDialog>

      {/* Combat 5e Standard Actions Cheat Sheet Modal */}
      <ModalDialog
        open={combatActionsModalOpen}
        onClose={() => setCombatActionsModalOpen(false)}
        title="Действия в бою (D&D 5e)"
        subtitle="Шпаргалка по стандартным действиям, реакциям и укрытиям"
      >
        <div className="space-y-4 text-xs">
          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Основные действия
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              <div className="py-2">
                <span className="font-bold text-[var(--fg-primary)]">Уклонение (Dodge): </span>
                <span className="text-[var(--fg-secondary)]">
                  До начала вашего следующего хода все броски атак по вам совершаются с помехой (если вы видите атакующего), а ваши спасброски Ловкости — с преимуществом.
                </span>
              </div>
              <div className="py-2">
                <span className="font-bold text-[var(--fg-primary)]">Подготовка (Ready): </span>
                <span className="text-[var(--fg-secondary)]">
                  Задайте условие-триггер и выберите действие (или движение). Когда триггер сработает, потратьте Реакцию. Подготовленное заклинание требует Концентрации до срабатывания.
                </span>
              </div>
              <div className="py-2">
                <span className="font-bold text-[var(--fg-primary)]">Отход (Disengage): </span>
                <span className="text-[var(--fg-secondary)]">
                  До конца этого хода ваше перемещение не вызывает провоцированных атак.
                </span>
              </div>
              <div className="py-2">
                <span className="font-bold text-[var(--fg-primary)]">Рывок (Dash): </span>
                <span className="text-[var(--fg-secondary)]">
                  Вы получаете дополнительное перемещение на этот ход, равное вашей скорости (ещё +{effectiveSpeed} фт).
                </span>
              </div>
              <div className="py-2">
                <span className="font-bold text-[var(--fg-primary)]">Помощь (Help): </span>
                <span className="text-[var(--fg-secondary)]">
                  Союзник получает преимущество на следующую проверку характеристики или на первый бросок атаки по врагу в пределах 5 фт от вас.
                </span>
              </div>
              <div className="py-2">
                <span className="font-bold text-[var(--fg-primary)]">
                  Захват / Толчок (вместо одной атаки · Атлетика{' '}
                  <span className="tabular">{formatSigned(computeSkillBonus(hero, 'athletics').total)}</span>):{' '}
                </span>
                <span className="text-[var(--fg-secondary)]">
                  Встречная проверка вашей Атлетики против Атлетики или Акробатики цели (не более чем на 1 размер больше вас). Захват обнуляет скорость цели; Толчок сбивает с ног или отталкивает на 5 фт.
                </span>
              </div>
              <div className="py-2">
                <span className="font-bold text-[var(--fg-primary)]">
                  Засада (Hide · Скрытность{' '}
                  <span className="tabular">{formatSigned(computeSkillBonus(hero, 'stealth').total)}</span>):{' '}
                </span>
                <span className="text-[var(--fg-secondary)]">
                  Проверка Скрытности против Пассивной Внимательности врагов, если вы вне прямой видимости.
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1">
                Бонусное и Реакция
              </div>
              <p className="text-[var(--fg-secondary)] leading-relaxed">
                <strong className="text-[var(--fg-primary)]">Зелье (Бонусное):</strong> выпить самому — Бонусным действием; влить союзнику — Действием.
                <br />
                <strong className="text-[var(--fg-primary)]">Бой двумя оружиями:</strong> после атаки лёгким оружием — удар вторым лёгким оружием бонусным действием (без модификатора к урону).
                <br />
                <strong className="text-[var(--fg-primary)]">Провоцированная атака (Реакция):</strong> 1 рукопашная атака, когда видимый враг выходит из вашей досягаемости.
              </p>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1">
                Укрытия
              </div>
              <p className="text-[var(--fg-secondary)] leading-relaxed tabular">
                <strong className="text-[var(--fg-primary)]">Укрытие на ½:</strong> +2 к КД и спасброскам ЛОВ.
                <br />
                <strong className="text-[var(--fg-primary)]">Укрытие на ¾:</strong> +5 к КД и спасброскам ЛОВ.
                <br />
                <strong className="text-[var(--fg-primary)]">Полное укрытие:</strong> нельзя выбрать целью атаки или заклинания напрямую.
              </p>
            </div>
          </div>
        </div>
      </ModalDialog>

      {/* Quick Combat Skills Modal (On-Demand 1-Click Access to All 18 Skills) */}
      <ModalDialog
        open={combatSkillsModalOpen}
        onClose={() => setCombatSkillsModalOpen(false)}
        title="Навыки"
        subtitle={`Пассивная Внимательность: ${computePassiveScore(hero, 'perception')} · 4 боевых навыка сверху`}
      >
        <div className="space-y-4 text-xs tabular">
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Частые в бою
            </div>
            <div className="grid grid-cols-2 gap-2">
              {COMBAT_SKILL_KEYS.map((skKey) => {
                const skDef = SKILLS.find((s) => s.key === skKey)!;
                const { total, isProf, isExpert } = computeSkillBonus(hero, skKey);
                return (
                  <div
                    key={skKey}
                    className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-between gap-2"
                  >
                    <span className="font-bold text-[var(--fg-primary)] truncate">
                      {isExpert ? '◈ ' : isProf ? '● ' : ''}
                      {skDef.nameRu}
                    </span>
                    <span className="font-bold text-sm text-[var(--fg-primary)]">
                      {formatSigned(total)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Остальные навыки
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 divide-y divide-[var(--border-subtle)] sm:divide-y-0">
              {SKILLS.filter((s) => !COMBAT_SKILL_KEYS.includes(s.key))
                .sort((a, b) => a.nameRu.localeCompare(b.nameRu, 'ru'))
                .map((sk) => {
                  const { total, isProf, isExpert } = computeSkillBonus(hero, sk.key);
                  return (
                    <div
                      key={sk.key}
                      className="py-1.5 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)]/60"
                    >
                      <span
                        className={`truncate ${
                          isProf ? 'font-semibold text-[var(--fg-primary)]' : 'text-[var(--fg-secondary)]'
                        }`}
                      >
                        {isExpert ? '◈ ' : isProf ? '● ' : ''}
                        {sk.nameRu}
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          isProf ? 'text-[var(--fg-primary)]' : 'text-[var(--fg-secondary)]'
                        }`}
                      >
                        {formatSigned(total)}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </ModalDialog>

      {/* Spell Detail Modal */}
      <ModalDialog
        open={Boolean(inspectedSpell)}
        onClose={() => setInspectedSpell(null)}
        title={inspectedSpell?.nameRu || ''}
        subtitle={
          inspectedSpell
            ? `${inspectedSpell.level === 0 ? 'Заговор' : `${inspectedSpell.level} круг`} · ${inspectedSpell.schoolRu} · ${inspectedSpell.source}`
            : ''
        }
      >
        {inspectedSpell && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2 pb-3 border-b border-[var(--border-subtle)] text-[var(--fg-secondary)]">
              <div>Время: {inspectedSpell.castingTime}</div>
              <div>Дистанция: {inspectedSpell.range}</div>
              <div>Длительность: {inspectedSpell.duration}</div>
              <div>
                Компоненты: {inspectedSpell.components.join(', ')}
                {inspectedSpell.materials ? ` (${inspectedSpell.materials})` : ''}
              </div>
            </div>
            <p className="text-sm text-[var(--fg-primary)] leading-relaxed whitespace-pre-line">
              {inspectedSpell.description}
            </p>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
