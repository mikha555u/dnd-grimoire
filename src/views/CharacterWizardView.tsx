import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  DamageTypeIcon,
  Icon,
  PortraitCrest,
  resolveElementRowStyle,
  resolveSpellDamageType
} from '../components/Icons';
import {
  ClassFeatureChoicesPanel,
  hasInteractiveClassChoices,
  validateClassFeatureChoices
} from '../components/ClassFeatureChoicesPanel';
import type { AbilityKey, AbilityScores, CompendiumSpell, SkillKey } from '../types/dnd';
import {
  ABILITIES,
  abilityMod,
  ALIGNMENTS_3X3,
  CLASS_STARTING_GOLD,
  compileCharacterFromDraft,
  computeArmorClass,
  computeDraftRacialBonuses,
  computePointBuySpent,
  computeShopSpentCp,
  computeSpellLimitsForLevel,
  computeWeaponStyleBonuses,
  createDefaultCustomBackground,
  CUSTOM_BG_SLUG,
  type CustomBackgroundConfig,
  formatCpRu,
  formatRaceAsiLabel,
  formatSigned,
  generateRaceNameAndAppearance,
  getRaceAbilitySpec,
  parseCostToCp,
  proficiencyBonus,
  recommendAlignments,
  resolveDraftBackground,
  roll4d6DropLowest,
  rollStartingGoldGp,
  SKILLS,
  STANDARD_ARRAY
} from '../engine/rules';

const CLASS_PRIORITY_STATS: Record<string, AbilityKey[]> = {
  barbarian: ['str', 'con', 'dex', 'wis', 'cha', 'int'],
  fighter: ['str', 'con', 'dex', 'wis', 'cha', 'int'],
  paladin: ['str', 'cha', 'con', 'wis', 'dex', 'int'],
  ranger: ['dex', 'wis', 'con', 'str', 'int', 'cha'],
  rogue: ['dex', 'con', 'int', 'wis', 'cha', 'str'],
  monk: ['dex', 'wis', 'con', 'str', 'cha', 'int'],
  bard: ['cha', 'dex', 'con', 'wis', 'int', 'str'],
  cleric: ['wis', 'con', 'str', 'cha', 'dex', 'int'],
  druid: ['wis', 'con', 'dex', 'int', 'cha', 'str'],
  warlock: ['cha', 'con', 'dex', 'wis', 'int', 'str'],
  sorcerer: ['cha', 'con', 'dex', 'wis', 'int', 'str'],
  wizard: ['int', 'con', 'dex', 'wis', 'cha', 'str'],
  artificer: ['int', 'con', 'dex', 'wis', 'cha', 'str']
};

const CLASS_ACCUSATIVE_RU: Record<string, string> = {
  barbarian: 'Варвара',
  fighter: 'Воина',
  paladin: 'Паладина',
  ranger: 'Следопыта',
  rogue: 'Плута',
  monk: 'Монаха',
  bard: 'Барда',
  cleric: 'Жреца',
  druid: 'Друида',
  warlock: 'Колдуна',
  sorcerer: 'Чародея',
  wizard: 'Волшебника',
  artificer: 'Изобретателя'
};

const SOURCE_RANK: Record<string, number> = {
  PHB: 0,
  TCE: 1,
  XGE: 2,
  VGM: 3,
  MPMM: 4,
  MTF: 5,
  FTD: 6,
  SCAG: 7,
  GGR: 8,
  EGW: 9,
  MOT: 10,
  RLW: 11,
  VRGR: 12,
  SCC: 13
};

const BOOK_TITLES_RU: Record<string, string> = {
  PHB: 'PHB — Книга игрока (базовые правила)',
  TCE: 'TCE — Котёл Таши со всякой всячиной',
  XGE: 'XGE — Руководство Занатара обо всём',
  VGM: 'VGM — Справочник Воло по монстрам',
  MTF: 'MTF — Том Морденкайнена о врагах',
  MPMM: 'MPMM — Монстры мультивселенной Морденкайнена',
  FTD: 'FTD — Сокровищница драконов Физбана',
  SCAG: 'SCAG — Путеводитель приключенца по Побережью Меча',
  RLW: 'RLW — Эберрон: Из пепла Последней войны',
  GGR: 'GGR — Справочник гильдмастера по Равнике',
  MOT: 'MOT — Мифические одиссеи Тероса',
  EGW: 'EGW — Путеводитель исследователя по Дикогорью',
  VRGR: 'VRGR — Путеводитель Ван Рихтена по Равенлофту',
  SCC: 'SCC — Стриксхейвен: Учебная программа хаоса',
  WBW: 'WBW — Дикая природа за Ведьминым светом',
  SAS: 'SAS — Spelljammer: Приключения в космосе',
  SDQ: 'SDQ — Dragonlance: Тень Королевы Драконов',
  PAM: 'PAM — Planescape: Приключения в Мультивселенной',
  BPGG: 'BPGG — Бигби представляет: Слава гигантов',
  BMT: 'BMT — Книга многих вещей',
  AI: 'AI — Корпорация «Приобретения»',
  POA: 'POA — Принцы Апокалипсиса (Элементальное зло)',
  TOA: 'TOA — Гробница Аннигиляции',
  BGDA: 'BGDA — Врата Балдура: Нисхождение в Авернус',
  GOS: 'GOS — Призраки Солтмарша',
  IDRF: 'IDRF — Долина Ледяного Ветра: Иней Морозной Девы',
  TP: 'TP — Набор тортла (The Tortle Package)',
  OGA: 'OGA — На одного грунга выше (One Grung Above)',
  LR: 'LR — Восстание локатха (Locathah Rising)',
  AL00: 'AL00 — Лига приключенцев'
};

function getBookTooltipRu(code: string): string {
  return BOOK_TITLES_RU[code] || `Источник: ${code}`;
}

const ARMOR_CAT_RU: Record<string, string> = {
  light: 'Лёгкие',
  medium: 'Средние',
  heavy: 'Тяжёлые',
  shield: 'Щиты'
};

function formatArmorCategoriesRu(cats: string[]): string {
  if (!cats || cats.length === 0) return 'Без доспехов';
  const mapped = cats.map((c) => ARMOR_CAT_RU[c] || c);
  return mapped
    .map((label, idx) => (idx === 0 ? label : label.toLowerCase()))
    .join(', ');
}

function formatSubraceCountRu(count: number): string {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${count} подрас`;
  if (mod10 === 1) return `${count} подраса`;
  if (mod10 >= 2 && mod10 <= 4) return `${count} подрасы`;
  return `${count} подрас`;
}

const CREST_LIST = ['orb', 'axe', 'moon', 'dagger', 'shield', 'leaf', 'lute', 'skull'] as const;

const WIZARD_STEPS = [
  { id: 'race', num: 1, label: 'Раса' },
  { id: 'class', num: 2, label: 'Класс' },
  { id: 'bg', num: 3, label: 'Предыстория' },
  { id: 'abilities', num: 4, label: 'Характеристики' },
  { id: 'skills', num: 5, label: 'Навыки' },
  { id: 'gear', num: 6, label: 'Снаряжение' },
  { id: 'spells', num: 7, label: 'Заклинания' },
  { id: 'alignment', num: 8, label: 'Мировоззрение' },
  { id: 'personality', num: 9, label: 'Личность' },
  { id: 'identity', num: 10, label: 'Герой' }
] as const;

// Helper to resize uploaded character photo cleanly to 320x320 dataURL
function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Некорректное изображение'));
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const TOOL_POOL_LABELS_RU: Record<string, string> = {
  gaming_sets: '1 игровой набор на выбор',
  musical_instruments: '1 музыкальный инструмент на выбор',
  artisan_tools: '1 ремесленный инструмент на выбор'
};

const POINT_BUY_COST_TABLE: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9
};

export const CharacterWizardView: React.FC = () => {
  const {
    compendium,
    spells,
    characters,
    wizardDraft,
    wizardStep,
    updateWizardDraft,
    setWizardStep,
    saveCharacter,
    openCharacterSheet,
    setView
  } = useAppStore();

  // Donor-style source chip filters per step
  const [raceSearch, setRaceSearch] = useState('');
  const [raceSources, setRaceSources] = useState<string[]>(['PHB', 'VGM', 'TCE']);

  const [classSearch, setClassSearch] = useState('');
  const [classSources, setClassSources] = useState<string[]>(['PHB', 'TCE']);

  const [bgSearch, setBgSearch] = useState('');
  const [bgSources, setBgSources] = useState<string[]>(['PHB']);

  const [spellSearch, setSpellSearch] = useState('');
  const [spellTagFilter, setSpellTagFilter] = useState<'all' | 'damage' | 'conc' | 'ritual' | 'fast'>('all');
  const [spellCircleFilter, setSpellCircleFilter] = useState<number | 'all'>('all');
  const [bottomSpellPreview, setBottomSpellPreview] = useState<CompendiumSpell | null>(null);

  const [shopCategory, setShopCategory] = useState<'weapons' | 'armor' | 'packs' | 'tools' | 'equip'>('weapons');
  const [shopSearch, setShopSearch] = useState('');
  const [goldRollInfo, setGoldRollInfo] = useState<string | null>(null);

  const [swapSourceAbility, setSwapSourceAbility] = useState<AbilityKey | null>(null);
  const [showFullCodex, setShowFullCodex] = useState(false);
  const [expandedTraits, setExpandedTraits] = useState<Record<string, boolean>>({});
  const [classDetailTab, setClassDetailTab] = useState<'overview' | 'subclasses'>('overview');
  const photoInputRef = useRef<HTMLInputElement>(null);

  const toggleTraitChip = (key: string) => {
    setExpandedTraits((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!compendium) return null;

  const safeStep = Math.max(0, Math.min(wizardStep, WIZARD_STEPS.length - 1));

  // Always start every wizard step at the top of the page (fixes mobile landing mid-page on Step 3+)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [safeStep]);
  const currentStepId = WIZARD_STEPS[safeStep].id;

  const pickedRace = wizardDraft.raceSlug
    ? compendium.races.find((r) => r.slug === wizardDraft.raceSlug) || null
    : null;
  const selectedRace = pickedRace || compendium.races[0];
  const selectedSubrace =
    pickedRace && wizardDraft.subraceCode
      ? pickedRace.subraces.find((s) => s.code === wizardDraft.subraceCode) || null
      : null;
  const startingLevel = 1;
  const pickedClass = wizardDraft.classSlug
    ? compendium.classes.find((c) => c.slug === wizardDraft.classSlug) || null
    : null;
  const selectedClass = pickedClass || compendium.classes[0];
  const classSubclasses = pickedClass
    ? compendium.subclasses.filter((s) => s.classSlug === pickedClass.slug)
    : [];
  const activeSubclass =
    pickedClass && pickedClass.subclassLevel === 1 && wizardDraft.subclassSlug
      ? classSubclasses.find((s) => s.slug === wizardDraft.subclassSlug) || null
      : null;
  const plannedSubclass =
    pickedClass && pickedClass.subclassLevel > 1 && wizardDraft.subclassSlug
      ? classSubclasses.find((s) => s.slug === wizardDraft.subclassSlug) || null
      : null;
  const pickedBg = resolveDraftBackground(wizardDraft, compendium);
  const selectedBg = pickedBg || compendium.backgrounds[0];
  const isCustomBgActive = wizardDraft.backgroundSlug === CUSTOM_BG_SLUG;

  const livePreview = useMemo(
    () => compileCharacterFromDraft(wizardDraft, compendium),
    [wizardDraft, compendium]
  );
  const previewAc = useMemo(() => computeArmorClass(livePreview, compendium), [livePreview, compendium]);
  const raceSpec = useMemo(
    () => getRaceAbilitySpec(pickedRace || undefined, wizardDraft.subraceCode),
    [pickedRace, wizardDraft.subraceCode]
  );

  // Fixed & choice skills math (mirrors donor StepSkills + PHB duplicate replacement)
  const fixedRaceSkills = useMemo(
    () =>
      pickedRace
        ? (pickedRace.skillProficiencies || []).filter((s): s is SkillKey => SKILLS.some((k) => k.key === s))
        : [],
    [pickedRace]
  );

  const racialSkillSpec = useMemo((): { count: number; pool: SkillKey[] | null } => {
    if (!pickedRace) return { count: 0, pool: null };
    if (selectedSubrace?.code === 'variant-human') {
      return { count: 1, pool: null };
    }
    const profs = pickedRace.skillProficiencies || [];
    for (const p of profs) {
      if (p === 'any_2' || p === 'choice_2') return { count: 2, pool: null };
      if (p === 'any_1' || p === 'choice_1') return { count: 1, pool: null };
      const m = /^choice_(\d+):(.+)$/.exec(p);
      if (m) {
        const cnt = Number(m[1]) || 1;
        const allowed = m[2]
          .split(',')
          .map((s) => s.trim())
          .filter((s): s is SkillKey => SKILLS.some((k) => k.key === s));
        return { count: cnt, pool: allowed.length > 0 ? allowed : null };
      }
    }
    return { count: 0, pool: null };
  }, [pickedRace, selectedSubrace]);

  const racialFreeSkillCount = racialSkillSpec.count;

  const dupeWithRaceCount = useMemo(
    () => (pickedBg ? pickedBg.skills.filter((s) => fixedRaceSkills.includes(s)).length : 0),
    [pickedBg, fixedRaceSkills]
  );

  const totalFreeSkillCount = racialFreeSkillCount + dupeWithRaceCount;

  const extraLangCount = useMemo(() => {
    const raceChoiceLangs = pickedRace ? (pickedRace.languages || []).filter((l) => l === 'choice').length : 0;
    const subraceBonusLang = selectedSubrace?.traits?.some((t) =>
      t.nameRu.toLowerCase().includes('дополнительный язык')
    )
      ? 1
      : 0;
    return raceChoiceLangs + subraceBonusLang + (pickedBg?.languageChoices || 0);
  }, [pickedRace, selectedSubrace, pickedBg]);

  const getClassToolPoolOptions = (poolKey: string | undefined): string[] => {
    if (!poolKey) return [];
    if (poolKey === 'musical_or_artisan') {
      return Array.from(
        new Set([
          ...(compendium.pools.musical_instruments || []),
          ...(compendium.pools.artisan_tools || [])
        ])
      );
    }
    return compendium.pools[poolKey] || [];
  };

  // Alignment recommendations from Race + Subrace/Ancestry + Class/Subclass + Background
  const alignmentRec = useMemo(
    () =>
      recommendAlignments(pickedRace || undefined, pickedClass || undefined, pickedBg || undefined, {
        subraceCode: selectedSubrace?.code || wizardDraft.subraceCode,
        draconicAncestry: wizardDraft.draconicAncestry,
        subclass: activeSubclass ? { slug: activeSubclass.slug, nameRu: activeSubclass.nameRu } : null
      }),
    [pickedRace, selectedSubrace, wizardDraft.subraceCode, wizardDraft.draconicAncestry, pickedClass, activeSubclass, pickedBg]
  );

  // Source codes available in each catalog (core books first, then alphabetical)
  const sortBookCodes = (codes: string[]) =>
    [...codes].sort((a, b) => (SOURCE_RANK[a] ?? 99) - (SOURCE_RANK[b] ?? 99) || a.localeCompare(b));

  const allRaceSourceCodes = useMemo(
    () => sortBookCodes(Array.from(new Set(compendium.races.map((r) => r.source)))),
    [compendium.races]
  );
  const allClassSourceCodes = useMemo(
    () => sortBookCodes(Array.from(new Set(compendium.classes.map((c) => c.source)))),
    [compendium.classes]
  );
  const allBgSourceCodes = useMemo(
    () => sortBookCodes(Array.from(new Set(compendium.backgrounds.map((b) => b.source)))),
    [compendium.backgrounds]
  );

  const toggleSourceChip = (code: string, list: string[], setter: (next: string[]) => void) => {
    if (list.includes(code)) setter(list.filter((c) => c !== code));
    else setter([...list, code]);
  };

  // Filtered Lists for Steps 1, 2, 3
  const filteredRaces = useMemo(() => {
    const q = raceSearch.trim().toLowerCase();
    return compendium.races.filter((r) => {
      if (q) return r.nameRu.toLowerCase().includes(q) || r.nameEn.toLowerCase().includes(q);
      return raceSources.length === 0 || raceSources.includes(r.source);
    });
  }, [compendium.races, raceSearch, raceSources]);

  const filteredClasses = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    return compendium.classes.filter((c) => {
      if (q) return c.nameRu.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q);
      return classSources.length === 0 || classSources.includes(c.source);
    });
  }, [compendium.classes, classSearch, classSources]);

  const filteredBackgrounds = useMemo(() => {
    const q = bgSearch.trim().toLowerCase();
    const fixedRaceSet = new Set<SkillKey>(fixedRaceSkills);
    const alreadyPickedClassSet = new Set<SkillKey>(wizardDraft.classSkills);
    const classPoolSet = new Set<SkillKey>(
      pickedClass && pickedClass.skillChoices.pool.length < SKILLS.length ? pickedClass.skillChoices.pool : []
    );
    return compendium.backgrounds
      .filter((b) => {
        if (q) return b.nameRu.toLowerCase().includes(q) || b.nameEn.toLowerCase().includes(q);
        return bgSources.length === 0 || bgSources.includes(b.source);
      })
      .map((bg) => {
        const raceDupes = bg.skills.filter((sk) => fixedRaceSet.has(sk));
        const pickedClassDupes = bg.skills.filter((sk) => !fixedRaceSet.has(sk) && alreadyPickedClassSet.has(sk));
        // Real duplicates only: locked racial skills or skills already picked on Step 5
        const dupes = [...raceDupes, ...pickedClassDupes];
        // Soft overlap with class pool (NOT a bug/duplicate — player simply picks other class skills on Step 5)
        const classPoolOverlaps = bg.skills.filter(
          (sk) => !fixedRaceSet.has(sk) && !alreadyPickedClassSet.has(sk) && classPoolSet.has(sk)
        );
        return { bg, dupes, raceDupes, pickedClassDupes, classPoolOverlaps };
      })
      .sort((a, b) => {
        const aHasDupe = a.dupes.length > 0 ? 1 : 0;
        const bHasDupe = b.dupes.length > 0 ? 1 : 0;
        if (aHasDupe !== bHasDupe) return aHasDupe - bHasDupe;
        if (a.dupes.length !== b.dupes.length) return a.dupes.length - b.dupes.length;
        return a.bg.nameRu.localeCompare(b.bg.nameRu, 'ru');
      });
  }, [compendium.backgrounds, bgSearch, bgSources, fixedRaceSkills, pickedClass, wizardDraft.classSkills]);

  // Auto-assign abilities by class priority
  const autoAssignAbilitiesForClass = (
    classSlug: string,
    method: 'standard' | 'pointbuy' | 'roll' | 'manual' = wizardDraft.abilityMethod,
    pool = wizardDraft.rollPool,
    pbPreset: 'standard' | 'minmax' = 'standard'
  ) => {
    const order = CLASS_PRIORITY_STATS[classSlug] || ['str', 'con', 'dex', 'wis', 'cha', 'int'];
    const next: AbilityScores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
    if (method === 'roll' && pool.length === 6) {
      const sorted = [...pool].sort((a, b) => b - a);
      order.forEach((ab, idx) => {
        next[ab] = sorted[idx] ?? 10;
      });
      return next;
    }
    const template = pbPreset === 'minmax' ? [15, 15, 14, 10, 8, 8] : [...STANDARD_ARRAY];
    order.forEach((ab, idx) => {
      next[ab] = template[idx] ?? 10;
    });
    return next;
  };

  const handlePickRace = (slug: string) => {
    const r = compendium.races.find((x) => x.slug === slug);
    if (!r) return;
    const nextFixedRaceSkills = (r.skillProficiencies || []).filter((s): s is SkillKey =>
      SKILLS.some((k) => k.key === s)
    );

    updateWizardDraft({
      raceSlug: r.slug,
      subraceCode: null,
      draconicAncestry: null,
      racialFlexPicks: [],
      variantFeatSlug: null,
      variantFeatStat: undefined,
      classSkills: wizardDraft.classSkills.filter((s) => !nextFixedRaceSkills.includes(s)),
      racialSkills: []
    });
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        document.getElementById('wizard-race-codex')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  const handlePickClass = (slug: string) => {
    const cls = compendium.classes.find((c) => c.slug === slug);
    if (!cls) return;
    const nextAbilities =
      wizardDraft.abilityMethod === 'manual'
        ? wizardDraft.baseAbilities
        : autoAssignAbilitiesForClass(slug);

    const avgGold = CLASS_STARTING_GOLD[slug]?.avgGp || 100;

    setGoldRollInfo(null);
    setClassDetailTab('overview');
    updateWizardDraft({
      classSlug: slug,
      subclassSlug: null,
      baseAbilities: nextAbilities,
      asiChoices: {},
      featureChoices: {},
      classSkills: [],
      chosenClassTools: [],
      goldBudgetGp: avgGold,
      shopCart: {},
      loadoutOptionIds: {},
      loadoutSlotValues: {},
      selectedCantrips: [],
      selectedSpells: []
    });
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        document.getElementById('wizard-class-codex')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  const handlePickBackground = (slug: string) => {
    const bg = compendium.backgrounds.find((b) => b.slug === slug);
    if (!bg) return;
    const pers = bg.personalization;
    updateWizardDraft({
      backgroundSlug: slug,
      classSkills: wizardDraft.classSkills.filter((s) => !bg.skills.includes(s)),
      racialSkills: wizardDraft.racialSkills.filter((s) => !bg.skills.includes(s)),
      chosenBgTool: '',
      chosenBgEquipItem: '',
      personality: pers?.traits?.[0] || '',
      ideals: pers?.ideals?.[0] || '',
      bonds: pers?.bonds?.[0] || '',
      flaws: pers?.flaws?.[0] || '',
      personalitySource: pers?.sourceLabel || `Предыстория «${bg.nameRu}» (${bg.source})`
    });
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        document.getElementById('wizard-bg-codex')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  // Full 1-click Smart Random Character Fill (so user can also test instant full sheets!)
  const handleQuickFillAll = () => {
    const phbRaces = compendium.races.filter((r) => ['PHB', 'TCE', 'VGM'].includes(r.source));
    const r = phbRaces[Math.floor(Math.random() * phbRaces.length)] || selectedRace;
    const cls = compendium.classes[Math.floor(Math.random() * compendium.classes.length)] || selectedClass;
    const sub = r.subraces[0]?.code || null;
    const spec = getRaceAbilitySpec(r, sub);
    const flex = ABILITIES.map((a) => a.key).filter((k) => !spec.flexExclude.includes(k)).slice(0, spec.flexCount);

    // Pick a recommended 0-overlap background for this class!
    const rFixed = (r.skillProficiencies || []).filter((s): s is SkillKey => SKILLS.some((k) => k.key === s));
    const poolSet = new Set<SkillKey>([...rFixed, ...cls.skillChoices.pool]);
    const phbBgs = compendium.backgrounds.filter((b) => b.source === 'PHB');
    const bestBg =
      phbBgs.find((b) => b.skills.every((sk) => !poolSet.has(sk))) ||
      phbBgs[Math.floor(Math.random() * phbBgs.length)] ||
      selectedBg;

    const locked = new Set<SkillKey>([...bestBg.skills, ...rFixed]);
    const cSkills = cls.skillChoices.pool.filter((s) => !locked.has(s)).slice(0, cls.skillChoices.count);

    let rFreeCnt = sub === 'variant-human' ? 1 : 0;
    let rFreePool: SkillKey[] | null = null;
    for (const p of r.skillProficiencies || []) {
      if (p === 'any_2' || p === 'choice_2') rFreeCnt = 2;
      else if (p === 'any_1' || p === 'choice_1') rFreeCnt = 1;
      else {
        const m = /^choice_(\d+):(.+)$/.exec(p);
        if (m) {
          rFreeCnt = Number(m[1]) || 1;
          rFreePool = m[2]
            .split(',')
            .map((s) => s.trim())
            .filter((s): s is SkillKey => SKILLS.some((k) => k.key === s));
        }
      }
    }
    const rDupeCnt = bestBg.skills.filter((s) => rFixed.includes(s)).length;
    const rFree = SKILLS.map((s) => s.key)
      .filter((k) => !locked.has(k) && !cSkills.includes(k) && (!rFreePool || rFreePool.includes(k)))
      .slice(0, rFreeCnt);
    const rDupeRep = SKILLS.map((s) => s.key)
      .filter((k) => !locked.has(k) && !cSkills.includes(k) && !rFree.includes(k))
      .slice(0, rDupeCnt);
    const allRacialPicked = [...rFree, ...rDupeRep];

    const subObj = cls.subclassLevel === 1 ? compendium.subclasses.find((s) => s.classSlug === cls.slug) || null : null;
    const subSlug = subObj?.slug || null;
    const dracAncestry = r.draconicAncestry?.[0]?.nameRu || null;
    const recAlign =
      recommendAlignments(r, cls, bestBg, {
        subraceCode: sub,
        draconicAncestry: dracAncestry,
        subclass: subObj ? { slug: subObj.slug, nameRu: subObj.nameRu } : null
      }).recommendedCodes[0] || 'TN';
    const pers = bestBg.personalization;
    const randPick = (arr: string[] | undefined) => (arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : '');
    const genId = generateRaceNameAndAppearance(r.slug);
    const baseAbs = autoAssignAbilitiesForClass(cls.slug, 'pointbuy');

    const chosenSubObj = sub ? r.subraces.find((s) => s.code === sub) : null;
    const subBonusLang = chosenSubObj?.traits?.some((t) =>
      t.nameRu.toLowerCase().includes('дополнительный язык')
    )
      ? 1
      : 0;
    const rLangChoices =
      (r.languages || []).filter((l) => l === 'choice').length + subBonusLang + (bestBg.languageChoices || 0);
    const pickedLangs = compendium.languages
      .filter((l) => l.nameRu !== 'Общий')
      .slice(0, rLangChoices)
      .map((l) => l.nameRu);

    const randBgTool = bestBg.toolChoicePool ? compendium.pools[bestBg.toolChoicePool]?.[0] || '' : '';
    const randClsToolPool = getClassToolPoolOptions(cls.toolChoice?.pool);
    const randClsTools = cls.toolChoice ? randClsToolPool.slice(0, cls.toolChoice.count) : [];

    // Populate valid level-1 class feature choices (Fighter style, Ranger enemy + terrain, Rogue expertise)
    const randFeatureChoices: Record<string, string[]> = {};
    if (cls.slug === 'fighter') {
      const st = compendium.featurePools?.fightingStyles?.find((f) => f.classes.includes('fighter'));
      if (st) randFeatureChoices.fighting_style = [st.slug];
    } else if (cls.slug === 'ranger') {
      const fe = compendium.featurePools?.favoredEnemies?.[0];
      const tr = compendium.featurePools?.favoredTerrains?.[0];
      randFeatureChoices.ranger_favored_track = ['enemy'];
      if (fe) {
        randFeatureChoices.ranger_favored_enemies = [fe.slug];
        if (fe.suggestedLang) randFeatureChoices.ranger_favored_langs = [fe.suggestedLang];
      }
      randFeatureChoices.ranger_explorer_track = ['terrain'];
      if (tr) randFeatureChoices.ranger_terrains = [tr.slug];
    } else if (cls.slug === 'rogue') {
      const owned = Array.from(new Set<SkillKey>([...bestBg.skills, ...rFixed, ...cSkills, ...allRacialPicked]));
      randFeatureChoices.expertise = owned.slice(0, 2);
    }

    const needsLvl1Feat = r.slug === 'custom-lineage' || sub === 'variant-human';
    const randFeat = needsLvl1Feat
      ? compendium.feats.find((f) => !(f.effects || []).some((e) => e.kind === 'ability-choice'))?.slug ||
        compendium.feats[0]?.slug ||
        null
      : null;

    const spLim = computeSpellLimitsForLevel(cls, subSlug, 1, baseAbs);
    const cSpells = spells.filter((sp) => sp.classes.includes(spLim.spellListClass));
    const cCantrips = spLim.canCast ? cSpells.filter((sp) => sp.level === 0).slice(0, spLim.cantripLimit).map((s) => s.slug) : [];
    const cLvl1 = spLim.canCast ? cSpells.filter((sp) => sp.level === 1).slice(0, spLim.spellLimit).map((s) => s.slug) : [];

    updateWizardDraft({
      maxReachedStep: 9,
      raceSlug: r.slug,
      subraceCode: sub,
      draconicAncestry: r.draconicAncestry?.[0]?.nameRu || null,
      classSlug: cls.slug,
      subclassSlug: subSlug,
      backgroundSlug: bestBg.slug,
      abilityMethod: 'pointbuy',
      baseAbilities: baseAbs,
      racialFlexPicks: flex,
      variantFeatSlug: randFeat,
      variantFeatStat: undefined,
      featureChoices: randFeatureChoices,
      classSkills: cSkills,
      racialSkills: allRacialPicked,
      chosenLanguages: pickedLangs,
      chosenBgTool: randBgTool,
      chosenBgEquipItem: randBgTool,
      chosenClassTools: randClsTools,
      alignment: recAlign,
      personality: randPick(pers?.traits),
      ideals: randPick(pers?.ideals),
      bonds: randPick(pers?.bonds),
      flaws: randPick(pers?.flaws),
      personalitySource: pers?.sourceLabel || `Предыстория «${bestBg.nameRu}»`,
      name: genId.name,
      appearance: genId.appearance,
      selectedCantrips: cCantrips,
      selectedSpells: cLvl1
    });
  };

  const handleFinish = async (skipOptionalAppearance = false) => {
    const ensuredSub =
      startingLevel >= selectedClass.subclassLevel
        ? wizardDraft.subclassSlug || classSubclasses[0]?.slug || null
        : null;
    const draftToUse = {
      ...wizardDraft,
      subclassSlug: ensuredSub,
      ...(skipOptionalAppearance
        ? { appearance: { age: '', height: '', weight: '', eyes: '', skin: '', hair: '' } }
        : {})
    };
    const compiled = compileCharacterFromDraft(draftToUse, compendium);

    // If editing an existing hero, preserve their ID and session state (coins, attunements, effects, notes, XP, history)
    const existing = wizardDraft.editingHeroId
      ? characters.find((c) => c.id === wizardDraft.editingHeroId)
      : null;

    const finalSheet = existing
      ? {
          ...compiled,
          id: existing.id,
          xp: existing.xp,
          currentHp: Math.min(compiled.maxHp, existing.currentHp),
          tempHp: existing.tempHp,
          coins: existing.coins,
          attunements: existing.attunements || [],
          trackWeight: existing.trackWeight ?? true,
          activeEffects: existing.activeEffects || [],
          customEffects: existing.customEffects || [],
          externalSpells: existing.externalSpells || [],
          levelHistory: existing.levelHistory || [],
          notes: {
            ...compiled.notes,
            sessionNotes: existing.notes?.sessionNotes || compiled.notes.sessionNotes
          }
        }
      : compiled;

    await saveCharacter(
      finalSheet,
      existing
        ? `обновлён в конструкторе (${selectedRace.nameRu} · ${selectedClass.nameRu} ${startingLevel} ур.)`
        : `создан в конструкторе (${selectedRace.nameRu} · ${selectedClass.nameRu} ${startingLevel} ур.)`
    );
    openCharacterSheet(finalSheet.id);
  };

  const getSlotOptions = (poolKey: string): { value: string; label: string }[] => {
    if (poolKey === 'martial_any') {
      return compendium.weapons
        .filter((w) => w.category === 'martial')
        .map((w) => ({ value: w.slug, label: `${w.nameRu} (${w.damage} ${w.damageType})` }));
    }
    if (poolKey === 'martial_melee') {
      return compendium.weapons
        .filter((w) => w.category === 'martial' && w.subcategory === 'melee')
        .map((w) => ({ value: w.slug, label: `${w.nameRu} (${w.damage} ${w.damageType})` }));
    }
    if (poolKey === 'simple_any') {
      return compendium.weapons
        .filter((w) => w.category === 'simple')
        .map((w) => ({ value: w.slug, label: `${w.nameRu} (${w.damage} ${w.damageType})` }));
    }
    if (poolKey === 'simple_melee') {
      return compendium.weapons
        .filter((w) => w.category === 'simple' && w.subcategory === 'melee')
        .map((w) => ({ value: w.slug, label: `${w.nameRu} (${w.damage} ${w.damageType})` }));
    }
    return (compendium.pools[poolKey] || []).map((name) => ({ value: name, label: name }));
  };

  // Step-by-step sequential completion & gating (forward steps unlock only after choosing; going back is always free!)
  const wizardSpellLim = useMemo(
    () =>
      pickedClass
        ? computeSpellLimitsForLevel(pickedClass, activeSubclass?.slug || null, 1, livePreview.abilities)
        : {
            canCast: false,
            spellListClass: 'wizard',
            ability: null,
            maxSpellLevel: 0,
            cantripLimit: 0,
            spellLimit: 0,
            modeLabelRu: ''
          },
    [pickedClass, activeSubclass, livePreview.abilities]
  );

  const getStepCompletion = (idx: number): { ok: boolean; reason: string; skipped?: boolean } => {
    switch (idx) {
      case 0: { // 1. Раса + обязательная Подраса + Наследие дракона
        if (!pickedRace) return { ok: false, reason: 'Выберите расу' };
        if (
          pickedRace.hasSubrace &&
          !pickedRace.subraceOptional &&
          pickedRace.subraces.length > 0 &&
          !selectedSubrace
        ) {
          return { ok: false, reason: 'Выберите подрасу' };
        }
        if (
          pickedRace.draconicAncestry &&
          pickedRace.draconicAncestry.length > 0 &&
          !wizardDraft.draconicAncestry
        ) {
          return { ok: false, reason: 'Выберите наследие дракона' };
        }
        return { ok: true, reason: '' };
      }
      case 1: { // 2. Класс + Подкласс 1-го уровня + Боевой стиль / Избранный враг / Местность
        if (!pickedClass) return { ok: false, reason: 'Выберите класс' };
        if (pickedClass.subclassLevel === 1 && classSubclasses.length > 0 && !activeSubclass) {
          return { ok: false, reason: 'Выберите подкласс 1-го уровня' };
        }
        const featCheck = validateClassFeatureChoices(
          pickedClass.slug,
          activeSubclass?.slug || null,
          startingLevel,
          wizardDraft.featureChoices || {},
          { hideExpertise: true }
        );
        if (!featCheck.ok) return featCheck;
        return { ok: true, reason: '' };
      }
      case 2: { // 3. Предыстория (включая «Свою предысторию» по правилам PHB)
        if (!pickedBg) return { ok: false, reason: 'Выберите предысторию' };
        if (isCustomBgActive) {
          const cfg = wizardDraft.customBackground || createDefaultCustomBackground(compendium);
          if ((cfg.skills || []).length < 2) {
            return {
              ok: false,
              reason: `Выберите 2 навыка (${(cfg.skills || []).length}/2)`
            };
          }
          const needTools = cfg.profMode === '2-tool' ? 2 : cfg.profMode === '1-lang-1-tool' ? 1 : 0;
          const chosenTools = (cfg.tools || []).filter(Boolean).slice(0, needTools);
          if (chosenTools.length < needTools) {
            return { ok: false, reason: 'Выберите инструменты предыстории' };
          }
        }
        return { ok: true, reason: '' };
      }
      case 3: { // 4. Характеристики + Бонусы расы (PHB или TCoE) + Стартовая черта Варианта человека / Своего происхождения
        if (!pickedRace || !pickedClass) return { ok: false, reason: 'Сначала выберите расу и класс' };
        if (wizardDraft.tashaOriginEnabled) {
          const mode = wizardDraft.tashaOriginMode || '2-1';
          const need = mode === '1-1-1' ? 3 : 2;
          const picks = Array.from(new Set(wizardDraft.tashaOriginPicks || []));
          if (picks.length < need) {
            return {
              ok: false,
              reason: `Бонусы Таши (${picks.length}/${need})`
            };
          }
        } else if (raceSpec.flexCount > 0 && wizardDraft.racialFlexPicks.length < raceSpec.flexCount) {
          return {
            ok: false,
            reason: `Бонусы расы (${wizardDraft.racialFlexPicks.length}/${raceSpec.flexCount})`
          };
        }
        if (wizardDraft.abilityMethod === 'pointbuy' || wizardDraft.abilityMethod === 'standard') {
          const spent = computePointBuySpent(wizardDraft.baseAbilities);
          if (spent < 27) {
            return { ok: false, reason: `Распределите ещё ${27 - spent} оч. закупа` };
          }
        }
        const requiresStartingFeat =
          pickedRace.slug === 'custom-lineage' || selectedSubrace?.code === 'variant-human';
        if (requiresStartingFeat && !wizardDraft.variantFeatSlug) {
          return { ok: false, reason: 'Выберите стартовую черту 1-го уровня' };
        }
        if (wizardDraft.variantFeatSlug) {
          const featObj = compendium.feats.find((f) => f.slug === wizardDraft.variantFeatSlug);
          const choiceEff = (featObj?.effects || []).find((e) => e.kind === 'ability-choice');
          if (choiceEff && !wizardDraft.variantFeatStat) {
            return { ok: false, reason: 'Выберите +1 к характеристике от черты' };
          }
        }
        return { ok: true, reason: '' };
      }
      case 4: { // 5. Навыки + Компетентность Плута ×2 + Языки + Инструменты предыстории и класса
        if (!pickedClass) return { ok: false, reason: 'Сначала выберите класс' };
        if (wizardDraft.classSkills.length < pickedClass.skillChoices.count) {
          return {
            ok: false,
            reason: `Навыки класса (${wizardDraft.classSkills.length}/${pickedClass.skillChoices.count})`
          };
        }
        if (totalFreeSkillCount > 0 && wizardDraft.racialSkills.length < totalFreeSkillCount) {
          return {
            ok: false,
            reason: `Доп. навыки (${wizardDraft.racialSkills.length}/${totalFreeSkillCount})`
          };
        }
        if (pickedClass.slug === 'rogue') {
          const ownedSet = new Set<SkillKey>([
            ...(pickedBg ? pickedBg.skills : []),
            ...fixedRaceSkills,
            ...wizardDraft.classSkills,
            ...wizardDraft.racialSkills
          ]);
          const validExp = (wizardDraft.featureChoices?.expertise || []).filter((s) =>
            ownedSet.has(s as SkillKey)
          );
          if (validExp.length < 2) {
            return { ok: false, reason: `Компетентность ×2 (${validExp.length}/2)` };
          }
        }
        const filledLangs = wizardDraft.chosenLanguages.slice(0, extraLangCount).filter(Boolean).length;
        if (extraLangCount > 0 && filledLangs < extraLangCount) {
          return { ok: false, reason: `Доп. языки (${filledLangs}/${extraLangCount})` };
        }
        if (pickedBg?.toolChoicePool && !wizardDraft.chosenBgTool) {
          return { ok: false, reason: 'Выберите инструмент предыстории' };
        }
        const clsToolCount = pickedClass.toolChoice?.count || 0;
        if (clsToolCount > 0) {
          const filledTools = (wizardDraft.chosenClassTools || []).slice(0, clsToolCount).filter(Boolean).length;
          if (filledTools < clsToolCount) {
            return { ok: false, reason: `Инструменты класса (${filledTools}/${clsToolCount})` };
          }
        }
        return { ok: true, reason: '' };
      }
      case 5: { // 6. Снаряжение
        if (!pickedClass) return { ok: false, reason: 'Сначала выберите класс' };
        if (wizardDraft.gearMode === 'gold') {
          const spent = computeShopSpentCp(wizardDraft.shopCart || {}, compendium);
          if (spent > Math.round((wizardDraft.goldBudgetGp || 0) * 100)) {
            return { ok: false, reason: 'Перерасход бюджета золота' };
          }
        }
        return { ok: true, reason: '' };
      }
      case 6: { // 7. Заклинания
        if (!pickedClass) return { ok: false, reason: 'Сначала выберите класс' };
        if (!wizardSpellLim.canCast) return { ok: true, reason: '', skipped: true };
        if (
          wizardSpellLim.cantripLimit > 0 &&
          wizardDraft.selectedCantrips.length < wizardSpellLim.cantripLimit
        ) {
          return {
            ok: false,
            reason: `Заговоры (${wizardDraft.selectedCantrips.length}/${wizardSpellLim.cantripLimit})`
          };
        }
        if (
          wizardSpellLim.spellLimit > 0 &&
          wizardDraft.selectedSpells.length < wizardSpellLim.spellLimit
        ) {
          return {
            ok: false,
            reason: `Заклинания (${wizardDraft.selectedSpells.length}/${wizardSpellLim.spellLimit})`
          };
        }
        return { ok: true, reason: '' };
      }
      case 7: // 8. Мировоззрение
        return wizardDraft.alignment ? { ok: true, reason: '' } : { ok: false, reason: 'Выберите мировоззрение' };
      case 8: // 9. Личность
        return { ok: true, reason: '' };
      default:
        return { ok: true, reason: '' };
    }
  };

  const maxReached = Math.max(safeStep, wizardDraft.maxReachedStep || 0);

  const canOpenStep = (targetIdx: number): boolean => {
    if (targetIdx <= safeStep) return true; // Going BACK is always allowed!
    if (targetIdx > maxReached) return false; // Forward unreached steps stay locked until reached via Далее
    for (let i = 0; i < targetIdx; i++) {
      if (!getStepCompletion(i).ok) return false;
    }
    return true;
  };

  const currentStepCheck = getStepCompletion(safeStep);
  const nextActiveStepIdx =
    safeStep === 5 && pickedClass && !wizardSpellLim.canCast ? 7 : Math.min(WIZARD_STEPS.length - 1, safeStep + 1);
  const prevActiveStepIdx =
    safeStep === 7 && pickedClass && !wizardSpellLim.canCast ? 5 : Math.max(0, safeStep - 1);

  const handleGoNextStep = () => {
    if (!currentStepCheck.ok) return;
    const nextIdx = nextActiveStepIdx;
    updateWizardDraft({ maxReachedStep: Math.max(maxReached, nextIdx) });
    setWizardStep(nextIdx);
  };

  const totalWeight = livePreview.inventory.reduce((acc, i) => acc + i.qty * i.weightLb, 0);

  return (
    <div className="w-full px-3 sm:px-5 lg:px-6 pt-3 sm:pt-4 pb-6 lg:pb-10">
      {/* =====================================================================
          MOBILE / TABLET CONNECTED DIAMOND PIPELINE (< lg only — ALL 10 STEPS ON 1 SCREEN!)
          Equilateral diamonds connected by a line; active diamond splits & expands with title!
      ===================================================================== */}
      <nav
        aria-label="Шаги создания персонажа (мобильная панель)"
        className="lg:hidden pb-3 mb-3.5 border-b border-[var(--border-subtle)] flex items-center w-full select-none"
      >
        {WIZARD_STEPS.map((st, idx) => {
          const active = idx === safeStep;
          const unlocked = canOpenStep(idx);
          const comp = getStepCompletion(idx);
          const done = (idx < safeStep || (idx <= maxReached && idx !== safeStep)) && comp.ok;
          const skipped = Boolean(comp.skipped && pickedClass);
          const lineFilled = idx <= Math.max(safeStep, maxReached);

          return (
            <React.Fragment key={st.id}>
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className={`flex-1 h-[1.5px] min-w-[2px] transition-colors duration-200 ${
                    lineFilled ? 'bg-[var(--fg-primary)]' : 'bg-[var(--border-strong)] opacity-55'
                  }`}
                />
              )}

              {active ? (
                <button
                  type="button"
                  aria-current="step"
                  onClick={() => setWizardStep(idx)}
                  className="diamond-stage-expanded tabular"
                >
                  <span className="opacity-75">{st.num}</span>
                  <span className="opacity-45">·</span>
                  <span>{st.label}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!unlocked}
                  aria-label={`${st.num}. ${st.label}`}
                  title={`${st.num}. ${st.label}`}
                  onClick={() => unlocked && setWizardStep(idx)}
                  className={`w-[17px] sm:w-6 h-7 flex items-center justify-center shrink-0 ${
                    unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`w-[10.5px] h-[10.5px] sm:w-3 sm:h-3 rotate-45 rounded-[1.5px] border-[1.5px] flex items-center justify-center transition-transform duration-150 ${
                      skipped
                        ? 'border-dashed border-[var(--border-strong)] bg-transparent opacity-50'
                        : done
                          ? 'bg-[var(--fg-primary)] border-[var(--fg-primary)]'
                          : unlocked
                            ? 'bg-[var(--bg-surface)] border-[var(--fg-primary)]'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] opacity-45'
                    }`}
                  >
                    {done && !skipped && (
                      <span className="w-[3.5px] h-[3.5px] rounded-[0.5px] bg-[var(--bg-surface)]" />
                    )}
                  </span>
                </button>
              )}
            </React.Fragment>
          );
        })}
      </nav>

      {/* =====================================================================
          3-COLUMN DESKTOP BG3 LAYOUT:
          [Far Left: Large Vertical Stages 1..10] — [Center: Master-Detail / Step Content + Sticky Next Bar] — [Far Right: Hero Passport]
      ===================================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-start gap-4 xl:gap-5">
        {/* FAR-LEFT VERTICAL STAGES COLUMN (PC only — sequential unlock, free backward navigation!) */}
        <nav
          aria-label="Этапы создания персонажа"
          className="hidden lg:flex flex-col lg:w-[248px] xl:w-[272px] shrink-0 lg:sticky lg:top-18 gap-2"
        >
          <div className="flex items-baseline justify-between px-2 pb-1">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
              Этапы сборки
            </span>
            <span className="text-xs font-semibold tabular text-[var(--fg-muted)]">
              {safeStep + 1} / {WIZARD_STEPS.length}
            </span>
          </div>
          {WIZARD_STEPS.map((st, idx) => {
            const active = idx === safeStep;
            const unlocked = canOpenStep(idx);
            const comp = getStepCompletion(idx);
            const done = (idx < safeStep || (idx <= maxReached && idx !== safeStep)) && comp.ok;
            return (
              <button
                key={st.id}
                type="button"
                disabled={!unlocked}
                title={
                  unlocked
                    ? `Перейти к шагу «${st.num}. ${st.label}»`
                    : 'Завершите текущий шаг и нажмите «Далее», чтобы открыть этот этап'
                }
                onClick={() => unlocked && setWizardStep(idx)}
                className={`btn-chamfer btn-chamfer-stage w-full !justify-between ${
                  active
                    ? 'btn-chamfer-primary'
                    : unlocked
                      ? 'cursor-pointer'
                      : 'opacity-42 cursor-not-allowed'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="tabular font-bold opacity-75 w-6 text-left shrink-0">{st.num}.</span>
                  <span className="font-bold tracking-tight truncate">{st.label}</span>
                </span>
                {active ? (
                  <Icon name="chevron-right" className="w-4 h-4 opacity-85 shrink-0" />
                ) : comp.skipped && pickedClass ? (
                  <span className="text-[10px] font-semibold text-[var(--fg-muted)] shrink-0">пропуск</span>
                ) : done ? (
                  <Icon name="check" className="w-4 h-4 text-[var(--status-hp)] shrink-0" />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* CENTER STEP CONTENT AREA */}
        <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[calc(100vh-7.5rem)]">
          <div className="space-y-4 pb-6">
          {/* =================================================================
              STEP 1: РАСА — Signature Master-Detail Split (List Left, Codex Right)
          ================================================================= */}
          {currentStepId === 'race' && (() => {
            const activeAsiParts = ABILITIES.filter((a) => raceSpec.fixed[a.key]).map(
              (a) => `${a.shortRu} +${raceSpec.fixed[a.key]}`
            );
            if (raceSpec.flexCount > 0) {
              activeAsiParts.push(`+${raceSpec.flexAmount} к ${raceSpec.flexCount} на выбор`);
            }
            const activeRaceAsiLabel = activeAsiParts.join(', ') || formatRaceAsiLabel(selectedRace.abilityScores);
            const effSpeed = selectedSubrace?.speed || selectedRace.speed;
            const effDarkvision = selectedSubrace?.darkvision ?? selectedRace.darkvision;
            const combinedTraits = [...selectedRace.traits, ...(selectedSubrace?.traits || [])];

            return (
              <section className="space-y-3.5">
                {/* FULL-WIDTH SEARCH + SUPPLEMENT CHIPS BAR (Spans across both columns!) */}
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <div className="flex-1 relative">
                      <input
                        id="wizard-race-search"
                        type="search"
                        aria-label="Поиск расы"
                        value={raceSearch}
                        onChange={(e) => setRaceSearch(e.target.value)}
                        placeholder={`Поиск расы (показано ${filteredRaces.length})...`}
                        className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-sm focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setRaceSources(
                          raceSources.length === allRaceSourceCodes.length
                            ? ['PHB', 'VGM', 'TCE']
                            : [...allRaceSourceCodes]
                        )
                      }
                      className="btn-chamfer btn-chamfer-sm text-xs shrink-0"
                    >
                      {raceSources.length === allRaceSourceCodes.length
                        ? 'Базовые книги (3)'
                        : `Все книги (${allRaceSourceCodes.length})`}
                    </button>
                  </div>

                  {/* Full-Width Single-Line Supplement Chips with Instant Russian Hover Tooltip */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {allRaceSourceCodes.map((code) => {
                      const active = raceSources.includes(code);
                      const tip = getBookTooltipRu(code);
                      return (
                        <button
                          key={code}
                          type="button"
                          title={tip}
                          data-tip={tip}
                          onClick={() => toggleSourceChip(code, raceSources, setRaceSources)}
                          className={`book-chip-tip px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-surface)] text-[var(--fg-muted)] border-[var(--border-subtle)] hover:text-[var(--fg-primary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ALIGNED MASTER-DETAIL SPLIT (Both Left List & Right Codex start at the exact same top line!) */}
                <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                  {/* LEFT MASTER LIST: Compact Scrollable Race List */}
                  <div className="w-full lg:w-[290px] xl:w-[320px] shrink-0 flex flex-col">
                    <div
                      role="listbox"
                      aria-label="Список рас"
                      className={`${
                        pickedRace ? 'max-h-[30vh]' : 'max-h-[58vh]'
                      } lg:max-h-[calc(100vh-16.5rem)] overflow-y-auto pr-1 space-y-1`}
                    >
                    {filteredRaces.length === 0 ? (
                      <div className="py-8 px-4 text-center rounded-xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--fg-muted)] space-y-2">
                        <div>По запросу ничего не найдено.</div>
                        <button
                          type="button"
                          onClick={() => {
                            setRaceSearch('');
                            setRaceSources([...allRaceSourceCodes]);
                          }}
                          className="btn-chamfer btn-chamfer-sm text-xs"
                        >
                          Показать все расы
                        </button>
                      </div>
                    ) : (
                      filteredRaces.map((r) => {
                        const selected = r.slug === pickedRace?.slug;
                        const metaParts = [formatRaceAsiLabel(r.abilityScores), `${r.speed} фт`];
                        if (r.darkvision) metaParts.push(`ТЗ ${r.darkvision}`);
                        return (
                          <button
                            key={r.slug}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => handlePickRace(r.slug)}
                            className={`w-full text-left px-3 py-2.5 rounded-xl border cursor-pointer motion-expo ${
                              selected
                                ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                : 'bg-[var(--bg-surface)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-bold text-sm leading-snug truncate">{r.nameRu}</span>
                              <span
                                className={`text-[11px] font-semibold shrink-0 tabular ${
                                  selected ? 'opacity-85' : 'text-[var(--fg-muted)]'
                                }`}
                              >
                                {r.subraces.length > 0
                                  ? `${formatSubraceCountRu(r.subraceOptional ? r.subraces.length + 1 : r.subraces.length)} · `
                                  : ''}
                                <span className="uppercase tracking-wider text-[10px]">{r.source}</span>
                              </span>
                            </div>
                            <div
                              className={`text-xs mt-0.5 truncate tabular ${
                                selected ? 'opacity-85' : 'text-[var(--fg-secondary)]'
                              }`}
                            >
                              {metaParts.join(' · ')}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* RIGHT STATIONARY DETAIL CODEX — Hidden on mobile until a race is tapped; untouched on PC! */}
                <article
                  id="wizard-race-codex"
                  className={`${
                    !pickedRace ? 'hidden lg:block' : ''
                  } flex-1 min-w-0 scroll-mt-16 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-6 lg:sticky lg:top-18 lg:max-h-[calc(100vh-11.5rem)] lg:overflow-y-auto`}
                >
                  {!pickedRace ? (
                    <div className="py-16 px-4 text-center space-y-2">
                      <div className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        Шаг 1 из 10 · Народ и раса
                      </div>
                      <h2 className="text-2xl font-extrabold font-display text-[var(--fg-primary)]">
                        Выберите расу из списка слева
                      </h2>
                      <p className="text-sm text-[var(--fg-secondary)] max-w-md mx-auto leading-relaxed">
                        Кликните по любому народу, чтобы посмотреть его подрасы, бонусы характеристик, скорость и особенности — после выбора откроется следующий этап.
                      </p>
                    </div>
                  ) : (
                    <>
                  {/* Header Zone */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        Раса · {selectedRace.source} · [{selectedRace.nameEn}]
                      </div>
                      <h2 className="mt-0.5 text-2xl sm:text-3xl font-extrabold font-display text-[var(--fg-primary)] leading-tight">
                        {selectedRace.nameRu}
                        {selectedSubrace && (
                          <span className="text-base xl:text-lg font-semibold text-[var(--fg-secondary)]">
                            {' '}
                            — {selectedSubrace.nameRu}
                          </span>
                        )}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowFullCodex((v) => !v)}
                      className={`btn-chamfer btn-chamfer-sm text-xs shrink-0 ${
                        showFullCodex ? 'btn-chamfer-primary' : ''
                      }`}
                    >
                      {showFullCodex ? 'Свернуть описания' : 'Лор и все правила'}
                    </button>
                  </div>

                  {/* TOP PRIORITY: Compact Subrace / Variant Selector (Exact count, auto-width pills!) */}
                  {selectedRace.hasSubrace && selectedRace.subraces.length > 0 && (
                    <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)]">
                      <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--fg-muted)] mb-2">
                        Подраса ({selectedRace.subraceOptional ? selectedRace.subraces.length + 1 : selectedRace.subraces.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedRace.subraceOptional && (
                          <button
                            type="button"
                            onClick={() =>
                              updateWizardDraft({
                                subraceCode: null,
                                racialFlexPicks: [],
                                variantFeatSlug: null,
                                variantFeatStat: undefined
                              })
                            }
                            className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer inline-flex items-baseline gap-1.5 ${
                              selectedSubrace === null
                                ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <span className="font-bold text-xs">Базовый вариант</span>
                            <span
                              className={`text-[11px] tabular ${
                                selectedSubrace === null ? 'opacity-85' : 'text-[var(--fg-secondary)]'
                              }`}
                            >
                              {formatRaceAsiLabel(selectedRace.abilityScores)}
                            </span>
                          </button>
                        )}
                        {selectedRace.subraces.map((sr) => {
                          const srActive = selectedSubrace?.code === sr.code;
                          return (
                            <button
                              key={sr.code}
                              type="button"
                              onClick={() =>
                                updateWizardDraft({
                                  subraceCode: sr.code,
                                  racialFlexPicks: [],
                                  variantFeatSlug: sr.code === 'variant-human' ? wizardDraft.variantFeatSlug : null,
                                  variantFeatStat: sr.code === 'variant-human' ? wizardDraft.variantFeatStat : undefined
                                })
                              }
                              className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer inline-flex items-baseline gap-1.5 ${
                                srActive
                                  ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                  : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              <span className="font-bold text-xs">{sr.nameRu}</span>
                              <span
                                className={`text-[11px] tabular ${
                                  srActive ? 'opacity-85' : 'text-[var(--fg-secondary)]'
                                }`}
                              >
                                {formatRaceAsiLabel(sr.abilityScores)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TOP PRIORITY: Compact Dragonborn Draconic Ancestry Selector */}
                  {selectedRace.draconicAncestry && selectedRace.draconicAncestry.length > 0 && (() => {
                    const activeDragon =
                      selectedRace.draconicAncestry.find((d) => d.nameRu === wizardDraft.draconicAncestry) || null;
                    const activeDragonRes =
                      compendium.damageTypes.find((d) => d.id === activeDragon?.resistance)?.nameRu ||
                      activeDragon?.resistance;
                    return (
                      <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)]">
                        <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--fg-muted)] mb-2">
                          Наследие драконов ({selectedRace.draconicAncestry.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedRace.draconicAncestry.map((da) => {
                            const daActive = wizardDraft.draconicAncestry === da.nameRu;
                            const dmgRu =
                              compendium.damageTypes.find((d) => d.id === da.resistance)?.nameRu || da.resistance;
                            return (
                              <button
                                key={da.nameRu}
                                type="button"
                                onClick={() => updateWizardDraft({ draconicAncestry: da.nameRu })}
                                className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer inline-flex items-baseline gap-1.5 ${
                                  daActive
                                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                    : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                }`}
                              >
                                <span className="font-bold text-xs">{da.nameRu}</span>
                                <span
                                  className={`text-[11px] ${
                                    daActive ? 'opacity-85' : 'text-[var(--fg-muted)]'
                                  }`}
                                >
                                  {dmgRu}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {activeDragon && (
                          <div className="mt-2 text-xs text-[var(--fg-secondary)]">
                            <strong className="text-[var(--fg-primary)]">Сопротивление:</strong> {activeDragonRes} ·{' '}
                            <strong className="text-[var(--fg-primary)]">Оружие дыхания:</strong> {activeDragon.breath}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Optional Race & Subrace Lore (Hidden by default — opens when showFullCodex is ON) */}
                  {showFullCodex && (selectedRace.description || selectedSubrace?.description) && (
                    <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)] space-y-2.5 text-sm text-[var(--fg-secondary)] leading-relaxed max-w-[68ch]">
                      {selectedRace.description && <p>{selectedRace.description}</p>}
                      {selectedSubrace?.description && (
                        <p>
                          <strong className="font-bold text-[var(--fg-primary)]">{selectedSubrace.nameRu}. </strong>
                          {selectedSubrace.description}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Vertical Stacked Parameters (В столбик!) — Bolder granted bonus accents */}
                  <dl className="mt-4 py-3 border-y border-[var(--border-subtle)] space-y-2 text-xs">
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="text-[var(--fg-muted)]">Бонусы характеристик</dt>
                      <dd>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-extrabold tabular">
                          {activeRaceAsiLabel}
                        </span>
                      </dd>
                    </div>
                    {fixedRaceSkills.length > 0 && (
                      <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                        <dt className="text-[var(--fg-muted)]">Даёт навыки</dt>
                        <dd className="flex flex-wrap gap-1.5">
                          {fixedRaceSkills.map((sk) => (
                            <span
                              key={sk}
                              className="px-2 py-0.5 rounded-md bg-[var(--status-arcane-soft)] text-[var(--status-arcane)] font-extrabold"
                            >
                              {SKILLS.find((s) => s.key === sk)?.nameRu.replace(' (Расследование)', '') || sk}
                            </span>
                          ))}
                        </dd>
                      </div>
                    )}
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-baseline">
                      <dt className="text-[var(--fg-muted)]">Размер</dt>
                      <dd className="font-bold text-[var(--fg-primary)]">
                        {selectedRace.size === 'small' ? 'Маленький' : 'Средний'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                        <Icon name="boot" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                        <span>Скорость</span>
                      </dt>
                      <dd className="font-bold text-[var(--fg-primary)] tabular">
                        {effSpeed} фт.
                        {selectedRace.speedFly ? ` · полёт ${selectedRace.speedFly} фт.` : ''}
                        {selectedRace.speedSwim ? ` · плав. ${selectedRace.speedSwim} фт.` : ''}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                        <Icon name="eye" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                        <span>Тёмное зрение</span>
                      </dt>
                      <dd className="font-bold text-[var(--fg-primary)] tabular">
                        {effDarkvision ? `${effDarkvision} фт.` : 'Нет'}
                      </dd>
                    </div>
                  </dl>

                  {/* Compact Clickable Racial Trait & Subrace Lore Chips + Progressive Disclosure */}
                  {(combinedTraits.length > 0 || selectedSubrace?.description) && (() => {
                    const subLoreKey = selectedSubrace ? `sublore:${selectedRace.slug}:${selectedSubrace.code}` : '';
                    const isSubLoreChipOpen = Boolean(
                      !showFullCodex && selectedSubrace?.description && expandedTraits[subLoreKey]
                    );
                    const openTraits = combinedTraits.filter(
                      (t) => showFullCodex || expandedTraits[`race:${selectedRace.slug}:${t.nameRu}`]
                    );
                    return (
                      <div className="mt-4">
                        <div className="flex items-baseline justify-between gap-2 mb-2">
                          <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                            Особенности ({combinedTraits.length})
                          </h3>
                          {!showFullCodex && (
                            <span className="text-[11px] text-[var(--fg-muted)]">
                              Нажмите, чтобы раскрыть описание
                            </span>
                          )}
                        </div>

                        {!showFullCodex && (
                          <div className="flex flex-wrap gap-1.5">
                            {selectedSubrace?.description && (
                              <button
                                type="button"
                                onClick={() => toggleTraitChip(subLoreKey)}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                                  isSubLoreChipOpen
                                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                    : 'bg-[var(--bg-elevated)] text-[var(--fg-primary)] border-[var(--border-strong)] hover:border-[var(--fg-primary)]'
                                }`}
                              >
                                <span>О подрасе «{selectedSubrace.nameRu}»</span>
                                <span className="text-[10px] opacity-70">{isSubLoreChipOpen ? '▴' : '▾'}</span>
                              </button>
                            )}
                            {combinedTraits.map((t, tIdx) => {
                              const tKey = `race:${selectedRace.slug}:${t.nameRu}`;
                              const isOpen = !!expandedTraits[tKey];
                              return (
                                <button
                                  key={tIdx}
                                  type="button"
                                  onClick={() => toggleTraitChip(tKey)}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                                    isOpen
                                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                      : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                  }`}
                                >
                                  <span>{t.nameRu}</span>
                                  <span className="text-[10px] opacity-70">{isOpen ? '▴' : '▾'}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {(isSubLoreChipOpen || openTraits.length > 0) && (
                          <div className={`${showFullCodex ? '' : 'mt-3 pt-3 border-t border-[var(--border-subtle)]'} divide-y divide-[var(--border-subtle)]/70`}>
                            {isSubLoreChipOpen && selectedSubrace?.description && (
                              <div className="py-2 first:pt-0 last:pb-0 text-[13px] leading-relaxed max-w-[70ch]">
                                <strong className="font-bold text-[var(--fg-primary)]">{selectedSubrace.nameRu}. </strong>
                                <span className="text-[var(--fg-secondary)]">{selectedSubrace.description}</span>
                              </div>
                            )}
                            {openTraits.map((t, tIdx) => (
                              <div key={tIdx} className="py-2 first:pt-0 last:pb-0 text-[13px] leading-relaxed max-w-[70ch]">
                                <strong className="font-bold text-[var(--fg-primary)]">{t.nameRu}. </strong>
                                <span className="text-[var(--fg-secondary)]">{t.body}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                    </>
                  )}
                </article>
                </div>
              </section>
            );
          })()}

          {/* =================================================================
              STEP 2: КЛАСС — Signature Master-Detail Split
          ================================================================= */}
          {currentStepId === 'class' && (() => {
            const unlockedClassFeatures = (selectedClass.features || []).filter((f) => f.level <= startingLevel);
            const unlockedSubFeatures = (activeSubclass?.features || []).filter((f) => f.level <= startingLevel);
            const allUnlockedFeatures = [...unlockedClassFeatures, ...unlockedSubFeatures];
            const showChoiceTree = hasInteractiveClassChoices(
              selectedClass.slug,
              activeSubclass?.slug || null,
              startingLevel,
              { hideExpertise: true }
            );

            return (
              <section className="space-y-3.5">
                {/* FULL-WIDTH SEARCH + SUPPLEMENT CHIPS BAR */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="flex-1 relative">
                    <input
                      id="wizard-class-search"
                      type="search"
                      aria-label="Поиск класса"
                      value={classSearch}
                      onChange={(e) => setClassSearch(e.target.value)}
                      placeholder={`Поиск класса (показано ${filteredClasses.length})...`}
                      className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-sm focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {allClassSourceCodes.map((code) => {
                      const active = classSources.includes(code);
                      const tip = getBookTooltipRu(code);
                      return (
                        <button
                          key={code}
                          type="button"
                          title={tip}
                          data-tip={tip}
                          onClick={() => toggleSourceChip(code, classSources, setClassSources)}
                          className={`book-chip-tip px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-surface)] text-[var(--fg-muted)] border-[var(--border-subtle)] hover:text-[var(--fg-primary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                {/* LEFT MASTER LIST: Clean Class Picker */}
                <div className="w-full lg:w-[290px] xl:w-[320px] shrink-0 flex flex-col">
                  <div
                    role="listbox"
                    aria-label="Список классов"
                    className={`${
                      pickedClass ? 'max-h-[30vh]' : 'max-h-[58vh]'
                    } lg:max-h-[calc(100vh-15.5rem)] overflow-y-auto pr-1 space-y-1`}
                  >
                    {filteredClasses.map((cls) => {
                      const selected = cls.slug === pickedClass?.slug;
                      return (
                        <button
                          key={cls.slug}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => handlePickClass(cls.slug)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl border cursor-pointer motion-expo ${
                            selected
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-surface)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-bold text-sm leading-snug truncate">{cls.nameRu}</span>
                            <span
                              className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${
                                selected ? 'opacity-80' : 'text-[var(--fg-muted)]'
                              }`}
                            >
                              {cls.source}
                            </span>
                          </div>
                          <div
                            className={`text-xs mt-0.5 truncate ${
                              selected ? 'opacity-85' : 'text-[var(--fg-secondary)]'
                            }`}
                          >
                            <span className="font-semibold">{cls.primaryLabel}</span> · {cls.roleLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT STATIONARY CLASS CODEX — Hidden on mobile until a class is tapped; untouched on PC! */}
                <article
                  id="wizard-class-codex"
                  className={`${
                    !pickedClass ? 'hidden lg:block' : ''
                  } flex-1 min-w-0 scroll-mt-16 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-6 lg:sticky lg:top-18 lg:max-h-[calc(100vh-11.5rem)] lg:overflow-y-auto`}
                >
                  {!pickedClass ? (
                    <div className="py-16 px-4 text-center space-y-2">
                      <div className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        Шаг 2 из 10 · Класс героя
                      </div>
                      <h2 className="text-2xl font-extrabold font-display text-[var(--fg-primary)]">
                        Выберите класс из списка слева
                      </h2>
                      <p className="text-sm text-[var(--fg-secondary)] max-w-md mx-auto leading-relaxed">
                        Здесь откроются кость хитов, спасброски, стартовые наборы и интерактивные выборы специализаций 1-го уровня.
                      </p>
                    </div>
                  ) : (
                    <>
                  {/* Header Zone */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        Класс · {selectedClass.source} · [{selectedClass.nameEn}]
                      </div>
                      <h2 className="mt-0.5 text-2xl sm:text-3xl font-extrabold font-display text-[var(--fg-primary)] leading-tight">
                        {selectedClass.nameRu}
                        {activeSubclass && (
                          <span className="text-base xl:text-lg font-semibold text-[var(--fg-secondary)]">
                            {' '}
                            — {activeSubclass.nameRu}
                          </span>
                        )}
                        {!activeSubclass && plannedSubclass && (
                          <span className="text-sm sm:text-base font-medium text-[var(--fg-muted)]">
                            {' '}
                            · план: {plannedSubclass.nameRu}
                          </span>
                        )}
                      </h2>
                    </div>

                    {classDetailTab === 'overview' && (
                      <button
                        type="button"
                        onClick={() => setShowFullCodex((v) => !v)}
                        className={`btn-chamfer btn-chamfer-sm text-xs shrink-0 ${
                          showFullCodex ? 'btn-chamfer-primary' : ''
                        }`}
                      >
                        {showFullCodex ? 'Свернуть описания' : 'Лор и все правила'}
                      </button>
                    )}
                  </div>

                  {/* CLASS DETAIL TABS: Обзор класса | Подклассы (optional preview & plan for Lvl 2–3, mandatory for Lvl 1) */}
                  {classSubclasses.length > 0 && (
                    <div
                      role="tablist"
                      aria-label="Разделы класса"
                      className="mt-4 flex flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] pb-2.5"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={classDetailTab === 'overview'}
                        onClick={() => setClassDetailTab('overview')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                          classDetailTab === 'overview'
                            ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                            : 'bg-[var(--bg-canvas)] text-[var(--fg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--fg-primary)]'
                        }`}
                      >
                        Обзор класса
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={classDetailTab === 'subclasses'}
                        onClick={() => setClassDetailTab('subclasses')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                          classDetailTab === 'subclasses'
                            ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                            : 'bg-[var(--bg-canvas)] text-[var(--fg-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--fg-primary)]'
                        }`}
                      >
                        <span>Подклассы ({classSubclasses.length})</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold leading-none ${
                            classDetailTab === 'subclasses'
                              ? 'bg-[var(--bg-surface)]/20 text-[var(--accent-ink)]'
                              : selectedClass.subclassLevel === 1 && !activeSubclass
                                ? 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
                                : activeSubclass || plannedSubclass
                                  ? 'bg-[var(--status-hp-soft)] text-[var(--status-hp)]'
                                  : 'bg-[var(--bg-elevated)] text-[var(--fg-muted)]'
                          }`}
                        >
                          {selectedClass.subclassLevel === 1
                            ? activeSubclass
                              ? 'выбран'
                              : '1 ур. · обязат.'
                            : plannedSubclass
                              ? 'намечен'
                              : `с ${selectedClass.subclassLevel} ур. · опц.`}
                        </span>
                      </button>
                    </div>
                  )}

                  {classDetailTab === 'subclasses' && classSubclasses.length > 0 ? (() => {
                    const inspectedSlug =
                      classSubclasses.find(
                        (sc) => expandedTraits[`subtab-view:${selectedClass.slug}:${sc.slug}`]
                      )?.slug ||
                      activeSubclass?.slug ||
                      plannedSubclass?.slug ||
                      classSubclasses[0]?.slug;
                    const viewedSub =
                      classSubclasses.find((sc) => sc.slug === inspectedSlug) || classSubclasses[0];
                    const isLvl1Required = selectedClass.subclassLevel === 1;
                    const isPickedOrPlanned = wizardDraft.subclassSlug === viewedSub?.slug;

                    const selectViewedSub = (slug: string) => {
                      setExpandedTraits((prev) => {
                        const next = { ...prev };
                        for (const other of classSubclasses) {
                          delete next[`subtab-view:${selectedClass.slug}:${other.slug}`];
                        }
                        next[`subtab-view:${selectedClass.slug}:${slug}`] = true;
                        return next;
                      });
                    };

                    return (
                      <div className="mt-4 space-y-4">
                        <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                          {isLvl1Required
                            ? 'Этот класс выбирает подкласс уже на 1-м уровне. Выберите один вариант — его умения сразу попадут в лист.'
                            : `Подкласс откроется на ${selectedClass.subclassLevel}-м уровне через «Повысить уровень» на листе персонажа. Здесь можно заранее ознакомиться со всеми вариантами и по желанию наметить план — это необязательно.`}
                        </p>

                        {/* Subclass Picker Chips */}
                        <div className="flex flex-wrap gap-1.5">
                          {classSubclasses.map((sc) => {
                            const isViewed = viewedSub?.slug === sc.slug;
                            const isSaved = wizardDraft.subclassSlug === sc.slug;
                            return (
                              <button
                                key={sc.slug}
                                type="button"
                                onClick={() => {
                                  selectViewedSub(sc.slug);
                                  if (isLvl1Required) {
                                    updateWizardDraft({ subclassSlug: sc.slug });
                                  }
                                }}
                                className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                                  isSaved
                                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                    : isViewed
                                      ? 'bg-[var(--bg-elevated)] text-[var(--fg-primary)] border-2 border-[var(--fg-primary)]'
                                      : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                }`}
                              >
                                <span className="font-bold text-xs">{sc.nameRu}</span>
                                <span
                                  className={`text-[10px] font-semibold uppercase ${
                                    isSaved ? 'opacity-80' : 'text-[var(--fg-muted)]'
                                  }`}
                                >
                                  {isSaved ? (isLvl1Required ? '✓' : 'план') : sc.source}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Inspected Subclass Full Card */}
                        {viewedSub && (
                          <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] p-4 space-y-3 text-xs">
                            <div className="flex flex-wrap items-start justify-between gap-2.5 pb-2.5 border-b border-[var(--border-subtle)]">
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                                  Подкласс с {selectedClass.subclassLevel}-го уровня · {viewedSub.source}
                                </div>
                                <h3 className="text-base font-extrabold text-[var(--fg-primary)] mt-0.5">
                                  {viewedSub.nameRu}
                                </h3>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  if (isLvl1Required) {
                                    updateWizardDraft({ subclassSlug: viewedSub.slug });
                                  } else {
                                    updateWizardDraft({
                                      subclassSlug: isPickedOrPlanned ? null : viewedSub.slug
                                    });
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer shrink-0 transition-colors ${
                                  isPickedOrPlanned
                                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                    : 'bg-[var(--bg-surface)] text-[var(--fg-primary)] border-[var(--border-strong)] hover:border-[var(--fg-primary)]'
                                }`}
                              >
                                {isLvl1Required
                                  ? isPickedOrPlanned
                                    ? '✓ Выбран'
                                    : 'Выбрать подкласс'
                                  : isPickedOrPlanned
                                    ? '✓ Намечено (убрать)'
                                    : `Наметить на ${selectedClass.subclassLevel} ур.`}
                              </button>
                            </div>

                            {viewedSub.description && (
                              <p className="text-[13px] text-[var(--fg-secondary)] leading-relaxed max-w-[68ch]">
                                {viewedSub.description}
                              </p>
                            )}

                            {(viewedSub.features?.length ?? 0) > 0 && (
                              <div className="pt-1 space-y-2">
                                <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                                  Умения подкласса ({(viewedSub.features || []).length})
                                </div>
                                <div className="divide-y divide-[var(--border-subtle)] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                                  {(viewedSub.features || []).map((f, fIdx) => {
                                    const fKey = `subfeat:${viewedSub.slug}:${f.level}:${fIdx}`;
                                    const fOpen = Boolean(expandedTraits[fKey]) || f.level === selectedClass.subclassLevel;
                                    const toggleKey = `subfeat-toggled:${viewedSub.slug}:${f.level}:${fIdx}`;
                                    const isOpen =
                                      expandedTraits[toggleKey] !== undefined
                                        ? Boolean(expandedTraits[toggleKey])
                                        : fOpen;

                                    return (
                                      <div key={fKey} className="px-3 py-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedTraits((prev) => ({ ...prev, [toggleKey]: !isOpen }))
                                          }
                                          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                                        >
                                          <div className="flex items-center gap-2 min-w-0">
                                            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] font-extrabold text-[var(--fg-secondary)] tabular shrink-0">
                                              {f.level} ур.
                                            </span>
                                            <span className="font-bold text-xs text-[var(--fg-primary)] truncate">
                                              {f.nameRu}
                                            </span>
                                          </div>
                                          <span className="text-[11px] text-[var(--fg-muted)] shrink-0">
                                            {isOpen ? '▴' : '▾'}
                                          </span>
                                        </button>
                                        {isOpen && f.body && (
                                          <p className="mt-1.5 text-xs text-[var(--fg-secondary)] leading-relaxed">
                                            {f.body}
                                          </p>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })() : (
                    <>
                  {/* TOP PRIORITY: Level 1 Subclass Picker (for Cleric, Sorcerer, Warlock) */}
                  {selectedClass.subclassLevel === 1 && classSubclasses.length > 0 ? (
                    <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)]">
                      <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--fg-muted)] mb-2">
                        Подкласс 1-го уровня ({classSubclasses.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {classSubclasses.map((sc) => {
                          const scActive = activeSubclass?.slug === sc.slug;
                          return (
                            <button
                              key={sc.slug}
                              type="button"
                              onClick={() => updateWizardDraft({ subclassSlug: sc.slug })}
                              className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer inline-flex items-baseline gap-1.5 ${
                                scActive
                                  ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                  : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              <span className="font-bold text-xs">{sc.nameRu}</span>
                              <span
                                className={`text-[10px] font-semibold uppercase ${
                                  scActive ? 'opacity-80' : 'text-[var(--fg-muted)]'
                                }`}
                              >
                                {sc.source}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* Optional Class & Subclass Lore (Hidden by default — opens when showFullCodex is ON) */}
                  {showFullCodex && (selectedClass.description || activeSubclass?.description) && (
                    <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)] space-y-2.5 text-sm text-[var(--fg-secondary)] leading-relaxed max-w-[68ch]">
                      {selectedClass.description && <p>{selectedClass.description}</p>}
                      {activeSubclass?.description && (
                        <p>
                          <strong className="font-bold text-[var(--fg-primary)]">{activeSubclass.nameRu}. </strong>
                          {activeSubclass.description}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Vertical Stacked Class Parameters (В столбик! — Bolder granted proficiencies) */}
                  <dl className="mt-4 py-3 border-y border-[var(--border-subtle)] space-y-2 text-xs">
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-baseline">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                        <Icon name="star" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                        <span>Основа и роль</span>
                      </dt>
                      <dd className="font-bold text-[var(--fg-primary)]">
                        {selectedClass.primaryLabel}{' '}
                        <span className="font-normal text-[var(--fg-secondary)]">· {selectedClass.roleLabel}</span>
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                        <Icon name="heart" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                        <span>Кость хитов</span>
                      </dt>
                      <dd className="font-bold text-[var(--fg-primary)] tabular">
                        {startingLevel}d{selectedClass.hitDie} (макс. хиты на {startingLevel} ур.:{' '}
                        <span className="text-[var(--status-hp)] font-extrabold">{livePreview.maxHp}</span>)
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                        <Icon name="dice" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                        <span>Даёт спасброски</span>
                      </dt>
                      <dd className="flex flex-wrap gap-1.5">
                        {selectedClass.savingThrows.map((st) => (
                          <span
                            key={st}
                            className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-extrabold text-[var(--fg-primary)]"
                          >
                            {ABILITIES.find((a) => a.key === st)?.nameRu}
                          </span>
                        ))}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                        <Icon name="shield" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                        <span>Владение доспехами</span>
                      </dt>
                      <dd className="font-extrabold text-[var(--fg-primary)]">
                        {formatArmorCategoriesRu(selectedClass.armorCategories)}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--fg-muted)]">
                        <Icon name="spark" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                        <span>Заклинания</span>
                      </dt>
                      <dd className="font-bold text-[var(--fg-primary)]">
                        {selectedClass.spellcasting.ability
                          ? ABILITIES.find((a) => a.key === selectedClass.spellcasting.ability)?.nameRu
                          : activeSubclass?.slug === 'fighter-мистический-рыцарь' ||
                              activeSubclass?.slug === 'rogue-мистический-ловкач'
                            ? 'Интеллект (архетип)'
                            : 'Воинский класс'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-start">
                      <dt className="inline-flex items-center gap-1.5 text-[var(--fg-muted)] pt-0.5">
                        <Icon name="crown" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                        <span>
                          Навыки (
                          <strong className="text-[var(--fg-primary)]">выбор {selectedClass.skillChoices.count}</strong>)
                        </span>
                      </dt>
                      <dd className="text-[var(--fg-secondary)] font-medium leading-relaxed">
                        {selectedClass.skillChoices.pool
                          .map((sk) => SKILLS.find((s) => s.key === sk)?.nameRu.replace(' (Расследование)', ''))
                          .join(', ')}
                      </dd>
                    </div>
                  </dl>

                  {/* INTERACTIVE CLASS FEATURE CHOICES TREE (Favored Enemy + Language, Fighting Style, Expertise!) */}
                  {showChoiceTree && (
                    <div className="mt-4 pt-4 border-t border-[var(--border-strong)]">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                        <h3 className="text-xs font-extrabold uppercase tracking-[0.06em] text-[var(--fg-primary)]">
                          Выборы умений 1-го уровня
                        </h3>
                        <span className="text-[11px] text-[var(--fg-muted)]">
                          Сразу записываются в лист героя
                        </span>
                      </div>
                      <ClassFeatureChoicesPanel
                        hideExpertise
                        classSlug={selectedClass.slug}
                        subclassSlug={activeSubclass?.slug || null}
                        level={startingLevel}
                        featureChoices={wizardDraft.featureChoices || {}}
                        proficientSkills={livePreview.skillProficiencies}
                        knownLanguages={livePreview.languages}
                        compendium={compendium}
                        onChange={(nextChoices) => updateWizardDraft({ featureChoices: nextChoices })}
                      />
                    </div>
                  )}

                  {/* Interactive Unlocked Class & Subclass Features Chips (excluding features already expanded in Choice Tree above!) */}
                  {(() => {
                    const passiveFeatures = allUnlockedFeatures.filter((f) => {
                      if (!showChoiceTree) return true;
                      const low = f.nameRu.toLowerCase();
                      if (selectedClass.slug === 'fighter' && low.includes('боевой стиль')) return false;
                      if (
                        selectedClass.slug === 'ranger' &&
                        (low.includes('избранный враг') || low.includes('исследователь природы'))
                      ) {
                        return false;
                      }
                      if (selectedClass.slug === 'rogue' && low.includes('компетентность')) return false;
                      return true;
                    });
                    if (passiveFeatures.length === 0 && !activeSubclass?.description) return null;

                    const subClsLoreKey = activeSubclass ? `subclslore:${selectedClass.slug}:${activeSubclass.slug}` : '';
                    const isSubClsLoreOpen = Boolean(
                      !showFullCodex && activeSubclass?.description && expandedTraits[subClsLoreKey]
                    );
                    const openFeatures = passiveFeatures.filter(
                      (f) => showFullCodex || expandedTraits[`class:${selectedClass.slug}:${f.level}:${f.nameRu}`]
                    );
                    return (
                      <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)]">
                        <div className="flex items-baseline justify-between gap-2 mb-2">
                          <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                            Умения 1-го уровня ({passiveFeatures.length})
                          </h3>
                          {!showFullCodex && (
                            <span className="text-[11px] text-[var(--fg-muted)]">
                              Нажмите, чтобы раскрыть описание
                            </span>
                          )}
                        </div>

                        {!showFullCodex && (
                          <div className="flex flex-wrap gap-1.5">
                            {activeSubclass?.description && (
                              <button
                                type="button"
                                onClick={() => toggleTraitChip(subClsLoreKey)}
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                                  isSubClsLoreOpen
                                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                    : 'bg-[var(--bg-elevated)] text-[var(--fg-primary)] border-[var(--border-strong)] hover:border-[var(--fg-primary)]'
                                }`}
                              >
                                <span>О подклассе «{activeSubclass.nameRu}»</span>
                                <span className="text-[10px] opacity-70">{isSubClsLoreOpen ? '▴' : '▾'}</span>
                              </button>
                            )}
                            {passiveFeatures.map((f, fIdx) => {
                              const fKey = `class:${selectedClass.slug}:${f.level}:${f.nameRu}`;
                              const isOpen = !!expandedTraits[fKey];
                              return (
                                <button
                                  key={fIdx}
                                  type="button"
                                  onClick={() => toggleTraitChip(fKey)}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                                    isOpen
                                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                      : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                  }`}
                                >
                                  <span>{f.nameRu}</span>
                                  <span className="text-[10px] opacity-70">{isOpen ? '▴' : '▾'}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {(isSubClsLoreOpen || openFeatures.length > 0) && (
                          <div className={`${showFullCodex ? '' : 'mt-3 pt-3 border-t border-[var(--border-subtle)]'} divide-y divide-[var(--border-subtle)]/70`}>
                            {isSubClsLoreOpen && activeSubclass?.description && (
                              <div className="py-2 first:pt-0 last:pb-0 text-[13px] leading-relaxed max-w-[70ch]">
                                <strong className="font-bold text-[var(--fg-primary)]">{activeSubclass.nameRu}. </strong>
                                <span className="text-[var(--fg-secondary)]">{activeSubclass.description}</span>
                              </div>
                            )}
                            {openFeatures.map((f, fIdx) => (
                              <div key={fIdx} className="py-2 first:pt-0 last:pb-0 text-[13px] leading-relaxed max-w-[70ch]">
                                <strong className="font-bold text-[var(--fg-primary)]">{f.nameRu}. </strong>
                                <span className="text-[var(--fg-secondary)]">{f.body}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                    </>
                  )}
                    </>
                  )}
                </article>
                </div>
              </section>
            );
          })()}

          {/* =================================================================
              STEP 3: ПРЕДЫСТОРИЯ — Signature Master-Detail Split (Full-Width Search/Books, Concise + Expandable)
          ================================================================= */}
          {currentStepId === 'bg' && (() => {
            const selectedEntry = filteredBackgrounds.find((x) => x.bg.slug === selectedBg.slug);
            const activeDupes = selectedEntry?.dupes || [];
            const activeRaceDupes = selectedEntry?.raceDupes || [];
            const activeClassPoolOverlaps = selectedEntry?.classPoolOverlaps || [];
            const selectedToolParts = [
              ...selectedBg.toolFixed,
              ...(selectedBg.toolChoicePool ? [TOOL_POOL_LABELS_RU[selectedBg.toolChoicePool] || selectedBg.toolChoicePool] : [])
            ];
            const selectedToolLabel = selectedToolParts.length > 0 ? selectedToolParts.join(', ') : 'Нет';
            const bgFeatureKey = `bg:${selectedBg.slug}:feature`;
            const isBgFeatureOpen = showFullCodex || !!expandedTraits[bgFeatureKey];

            return (
              <section className="space-y-3.5">
                {/* FULL-WIDTH SEARCH + SUPPLEMENT CHIPS BAR */}
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <div className="flex-1 relative">
                      <input
                        id="wizard-bg-search"
                        type="search"
                        aria-label="Поиск предыстории"
                        value={bgSearch}
                        onChange={(e) => setBgSearch(e.target.value)}
                        placeholder={`Поиск предыстории (показано ${filteredBackgrounds.length})...`}
                        className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-sm focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const baseCfg =
                            wizardDraft.customBackground || createDefaultCustomBackground(compendium);
                          updateWizardDraft({
                            backgroundSlug: CUSTOM_BG_SLUG,
                            customBackground: baseCfg,
                            classSkills: wizardDraft.classSkills.filter((s) => !baseCfg.skills.includes(s)),
                            racialSkills: wizardDraft.racialSkills.filter((s) => !baseCfg.skills.includes(s)),
                            chosenBgTool: '',
                            chosenBgEquipItem: ''
                          });
                          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                            setTimeout(() => {
                              document.getElementById('wizard-bg-codex')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 40);
                          }
                        }}
                        className={`btn-chamfer btn-chamfer-sm text-xs shrink-0 ${
                          isCustomBgActive ? 'btn-chamfer-primary' : ''
                        }`}
                      >
                        + Своя предыстория
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setBgSources(bgSources.length === allBgSourceCodes.length ? ['PHB'] : [...allBgSourceCodes])
                        }
                        className="btn-chamfer btn-chamfer-sm text-xs shrink-0"
                      >
                        {bgSources.length === allBgSourceCodes.length
                          ? 'Только PHB'
                          : `Все книги (${allBgSourceCodes.length})`}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {allBgSourceCodes.map((code) => {
                      const active = bgSources.includes(code);
                      const tip = getBookTooltipRu(code);
                      return (
                        <button
                          key={code}
                          type="button"
                          title={tip}
                          data-tip={tip}
                          onClick={() => toggleSourceChip(code, bgSources, setBgSources)}
                          className={`book-chip-tip px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            active
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-surface)] text-[var(--fg-muted)] border-[var(--border-subtle)] hover:text-[var(--fg-primary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ALIGNED MASTER-DETAIL SPLIT */}
                <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                  {/* LEFT MASTER LIST: Synergy-Sorted Backgrounds */}
                  <div className="w-full lg:w-[290px] xl:w-[320px] shrink-0 flex flex-col">
                    <div
                      role="listbox"
                      aria-label="Список предысторий"
                      className={`${
                        pickedBg ? 'max-h-[30vh]' : 'max-h-[58vh]'
                      } lg:max-h-[calc(100vh-16.5rem)] overflow-y-auto pr-1 space-y-1`}
                    >
                    {filteredBackgrounds.length === 0 ? (
                      <div className="py-8 px-4 text-center rounded-xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--fg-muted)] space-y-2">
                        <div>Предыстории не найдены.</div>
                        <button
                          type="button"
                          onClick={() => {
                            setBgSearch('');
                            setBgSources([...allBgSourceCodes]);
                          }}
                          className="btn-chamfer btn-chamfer-sm text-xs"
                        >
                          Показать все книги
                        </button>
                      </div>
                    ) : (
                      filteredBackgrounds.map(({ bg, dupes }) => {
                        const selected = bg.slug === pickedBg?.slug;

                        return (
                          <button
                            key={bg.slug}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => handlePickBackground(bg.slug)}
                            className={`w-full text-left px-3 py-2.5 rounded-xl border cursor-pointer motion-expo ${
                              selected
                                ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                : 'bg-[var(--bg-surface)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-bold text-sm leading-snug truncate">{bg.nameRu}</span>
                              <span
                                className={`text-[10px] font-semibold uppercase shrink-0 ${
                                  selected ? 'opacity-80' : 'text-[var(--fg-muted)]'
                                }`}
                              >
                                {bg.source}
                              </span>
                            </div>
                            <div
                              className={`text-xs mt-0.5 truncate tabular ${
                                selected ? 'opacity-85' : 'text-[var(--fg-secondary)]'
                              }`}
                            >
                              {bg.skills.length > 0 ? (
                                bg.skills.map((sk, idx) => {
                                  const nm = SKILLS.find((s) => s.key === sk)?.nameRu.replace(' (Расследование)', '') || sk;
                                  const isDupe = dupes.includes(sk);
                                  return (
                                    <React.Fragment key={sk}>
                                      {idx > 0 && ', '}
                                      <span>{nm}</span>
                                      {isDupe && (
                                        <span
                                          className={`ml-1 px-1 py-0.2 rounded text-[10px] font-semibold ${
                                            selected
                                              ? 'bg-white/20 text-[var(--accent-ink)]'
                                              : 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
                                          }`}
                                        >
                                          дубль
                                        </span>
                                      )}
                                    </React.Fragment>
                                  );
                                })
                              ) : (
                                <span>Навыки по выбору</span>
                              )}
                              <span> · {bg.startingGold} ЗМ</span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* RIGHT STATIONARY BACKGROUND CODEX — Hidden on mobile until a background is tapped; untouched on PC! */}
                <article
                  id="wizard-bg-codex"
                  className={`${
                    !pickedBg ? 'hidden lg:block' : ''
                  } flex-1 min-w-0 scroll-mt-16 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-6 lg:sticky lg:top-18 lg:max-h-[calc(100vh-11.5rem)] lg:overflow-y-auto`}
                >
                  {!pickedBg ? (
                    <div className="py-16 px-4 text-center space-y-2">
                      <div className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        Шаг 3 из 10 · Прошлое и ремесло
                      </div>
                      <h2 className="text-2xl font-extrabold font-display text-[var(--fg-primary)]">
                        Выберите предысторию из списка слева
                      </h2>
                      <p className="text-sm text-[var(--fg-secondary)] max-w-md mx-auto leading-relaxed">
                        Варианты без пересечения навыков с вашим классом и расой уже подняты в начало списка. Или нажмите «+ Своя предыстория», чтобы собрать свою по правилам PHB.
                      </p>
                    </div>
                  ) : isCustomBgActive ? (() => {
                    const cfg: CustomBackgroundConfig =
                      wizardDraft.customBackground || createDefaultCustomBackground(compendium);
                    const phbBgs = compendium.backgrounds.filter((b) => b.source === 'PHB');
                    const phbFeatureBgs = phbBgs.filter((b) => b.feature);
                    const allToolsList = Array.from(
                      new Set<string>([
                        ...(compendium.pools.artisan_tools || []),
                        ...(compendium.pools.musical_instruments || []),
                        ...(compendium.pools.gaming_sets || []),
                        'Воровские инструменты',
                        'Набор травника',
                        'Набор отравителя',
                        'Набор для грима',
                        'Набор для фальсификации',
                        'Инструменты навигатора',
                        'Наземный транспорт',
                        'Водный транспорт'
                      ])
                    ).sort((a, b) => a.localeCompare(b, 'ru'));

                    const updateCustomBg = (patch: Partial<CustomBackgroundConfig>) => {
                      const next: CustomBackgroundConfig = { ...cfg, ...patch };
                      updateWizardDraft({
                        backgroundSlug: CUSTOM_BG_SLUG,
                        customBackground: next,
                        ...(patch.skills
                          ? {
                              classSkills: wizardDraft.classSkills.filter((s) => !next.skills.includes(s)),
                              racialSkills: wizardDraft.racialSkills.filter((s) => !next.skills.includes(s))
                            }
                          : {})
                      });
                    };

                    const toggleCustomSkill = (skKey: SkillKey) => {
                      if (cfg.skills.includes(skKey)) {
                        updateCustomBg({ skills: cfg.skills.filter((s) => s !== skKey) });
                      } else if (cfg.skills.length < 2) {
                        updateCustomBg({ skills: [...cfg.skills, skKey] });
                      }
                    };

                    const needToolCount =
                      cfg.profMode === '2-tool' ? 2 : cfg.profMode === '1-lang-1-tool' ? 1 : 0;
                    const needLangCount =
                      cfg.profMode === '2-lang' ? 2 : cfg.profMode === '1-lang-1-tool' ? 1 : 0;

                    return (
                      <div className="space-y-5">
                        {/* Header */}
                        <div className="space-y-1">
                          <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                            Своя предыстория · Правила PHB (стр. 125)
                          </div>
                          <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[var(--fg-primary)]">
                            Конструктор предыстории
                          </h2>
                          <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                            Официальная формула Книги Игрока: любые 2 навыка, 2 владения (языки и/или инструменты), умение и стартовый набор вещей.
                          </p>
                        </div>

                        {/* 1. Name */}
                        <div className="space-y-1.5">
                          <label
                            htmlFor="custom-bg-name"
                            className="block text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]"
                          >
                            1. Название предыстории
                          </label>
                          <input
                            id="custom-bg-name"
                            type="text"
                            value={cfg.nameRu}
                            onChange={(e) => updateCustomBg({ nameRu: e.target.value })}
                            placeholder="Например: Кузнец из Фандалина, Беглый алхимик..."
                            className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-sm font-semibold text-[var(--fg-primary)] focus:outline-none focus:border-[var(--fg-primary)]"
                          />
                        </div>

                        {/* 2. Pick 2 Skills */}
                        <div className="pt-3.5 border-t border-[var(--border-subtle)] space-y-2.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                              2. Выберите 2 навыка
                            </span>
                            <span
                              className={`text-xs font-extrabold tabular ${
                                cfg.skills.length === 2 ? 'text-[var(--status-hp)]' : 'text-[var(--status-warn)]'
                              }`}
                            >
                              Выбрано: {cfg.skills.length} / 2
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                            {SKILLS.map((sk) => {
                              const active = cfg.skills.includes(sk.key);
                              const disabled = !active && cfg.skills.length >= 2;
                              const onRace = fixedRaceSkills.includes(sk.key);
                              const onClass = pickedClass ? pickedClass.skillChoices.pool.includes(sk.key) : false;
                              return (
                                <button
                                  key={sk.key}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => toggleCustomSkill(sk.key)}
                                  className={`px-2.5 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-1.5 transition-colors ${
                                    active
                                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] cursor-pointer font-bold'
                                      : disabled
                                        ? 'bg-[var(--bg-canvas)] text-[var(--fg-muted)] border-[var(--border-subtle)] opacity-45 cursor-not-allowed'
                                        : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] cursor-pointer font-semibold'
                                  }`}
                                >
                                  <span className="truncate">{sk.nameRu.replace(' (Расследование)', '')}</span>
                                  {(onRace || onClass) && (
                                    <span
                                      title={onRace ? 'Уже даёт раса (станет свободным слотом)' : 'Есть в списке класса'}
                                      className={`px-1 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                                        active
                                          ? 'bg-white/20 text-[var(--accent-ink)]'
                                          : onRace
                                            ? 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
                                            : 'bg-[var(--bg-elevated)] text-[var(--fg-muted)]'
                                      }`}
                                    >
                                      {onRace ? 'раса' : 'класс'}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* 3. Two Extra Proficiencies (Languages / Tools) */}
                        <div className="pt-3.5 border-t border-[var(--border-subtle)] space-y-2.5">
                          <div className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                            3. Два доп. владения (языки и/или инструменты)
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(
                              [
                                ['2-lang', '2 языка'],
                                ['1-lang-1-tool', '1 язык + 1 инстр.'],
                                ['2-tool', '2 инструмента']
                              ] as const
                            ).map(([mode, lbl]) => {
                              const active = cfg.profMode === mode;
                              return (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() => {
                                    const nextCount = mode === '2-tool' ? 2 : mode === '1-lang-1-tool' ? 1 : 0;
                                    const nextTools = [...(cfg.tools || [])];
                                    while (nextTools.length < nextCount) {
                                      const candidate = allToolsList.find((t) => !nextTools.includes(t)) || allToolsList[0];
                                      nextTools.push(candidate);
                                    }
                                    updateCustomBg({ profMode: mode, tools: nextTools.slice(0, nextCount) });
                                  }}
                                  className={`px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                      : 'bg-[var(--bg-canvas)] text-[var(--fg-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--fg-primary)]'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              );
                            })}
                          </div>

                          {needToolCount > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {Array.from({ length: needToolCount }).map((_, idx) => (
                                <select
                                  key={idx}
                                  aria-label={`Инструмент ${idx + 1}`}
                                  value={cfg.tools[idx] || allToolsList[0]}
                                  onChange={(e) => {
                                    const nextTools = [...(cfg.tools || [])];
                                    nextTools[idx] = e.target.value;
                                    updateCustomBg({ tools: nextTools.slice(0, needToolCount) });
                                  }}
                                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--fg-primary)]"
                                >
                                  {allToolsList.map((tool) => (
                                    <option key={tool} value={tool}>
                                      {tool}
                                    </option>
                                  ))}
                                </select>
                              ))}
                            </div>
                          )}

                          {needLangCount > 0 && (
                            <p className="text-[11px] text-[var(--fg-muted)]">
                              Конкретные языки ({needLangCount} шт.) выбираются на шаге 5 («Навыки и языки»).
                            </p>
                          )}
                        </div>

                        {/* 4. Background Feature */}
                        <div className="pt-3.5 border-t border-[var(--border-subtle)] space-y-2">
                          <label
                            htmlFor="custom-bg-feature"
                            className="block text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]"
                          >
                            4. Умение предыстории
                          </label>
                          <select
                            id="custom-bg-feature"
                            value={cfg.featureSourceSlug}
                            onChange={(e) => updateCustomBg({ featureSourceSlug: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--fg-primary)]"
                          >
                            {phbFeatureBgs.map((b) => (
                              <option key={b.slug} value={b.slug}>
                                {b.nameRu} — {b.feature?.title}
                              </option>
                            ))}
                            <option value="custom">Своё умение (написать вручную)</option>
                          </select>

                          {cfg.featureSourceSlug === 'custom' ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={cfg.customFeatureTitle}
                                onChange={(e) => updateCustomBg({ customFeatureTitle: e.target.value })}
                                placeholder="Название умения (например: Связи в гильдии)"
                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--fg-primary)] focus:outline-none"
                              />
                              <textarea
                                rows={2}
                                value={cfg.customFeatureBody}
                                onChange={(e) => updateCustomBg({ customFeatureBody: e.target.value })}
                                placeholder="Кратко опишите, как умение работает в игре (по согласованию с Мастером)..."
                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs text-[var(--fg-primary)] focus:outline-none"
                              />
                            </div>
                          ) : selectedBg.feature ? (
                            <p className="text-xs text-[var(--fg-secondary)] leading-relaxed bg-[var(--bg-canvas)] rounded-xl border border-[var(--border-subtle)] p-3">
                              <strong className="text-[var(--fg-primary)]">{selectedBg.feature.title}. </strong>
                              {selectedBg.feature.body}
                            </p>
                          ) : null}
                        </div>

                        {/* 5. Starting Equipment & Gold */}
                        <div className="pt-3.5 border-t border-[var(--border-subtle)] space-y-2">
                          <label
                            htmlFor="custom-bg-equip"
                            className="block text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]"
                          >
                            5. Стартовое снаряжение и золото
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              id="custom-bg-equip"
                              value={cfg.equipmentSourceSlug}
                              onChange={(e) => updateCustomBg({ equipmentSourceSlug: e.target.value })}
                              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--fg-primary)]"
                            >
                              {phbBgs.map((b) => (
                                <option key={b.slug} value={b.slug}>
                                  Набор «{b.nameRu}» ({b.startingGold} ЗМ + {b.equipmentItems.length} предм.)
                                </option>
                              ))}
                              <option value="gold-only">Только стартовое золото (без набора вещей)</option>
                            </select>

                            {cfg.equipmentSourceSlug === 'gold-only' && (
                              <div className="inline-flex items-center gap-1.5 text-xs">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  aria-label="Стартовое золото (ЗМ)"
                                  value={cfg.startingGold}
                                  onChange={(e) =>
                                    updateCustomBg({ startingGold: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
                                  }
                                  className="w-18 px-2.5 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs font-extrabold text-center tabular"
                                />
                                <span className="font-bold text-[var(--fg-secondary)]">ЗМ</span>
                              </div>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--fg-secondary)] leading-relaxed">
                            {selectedBg.equipmentItems.length > 0
                              ? `${selectedBg.equipmentItems.join(', ')} · ${selectedBg.startingGold} ЗМ в кошель`
                              : `${selectedBg.startingGold} ЗМ в кошель`}
                          </p>
                        </div>
                      </div>
                    );
                  })() : (
                    <>
                  {/* Header Zone */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                        Предыстория · {selectedBg.source}
                        {selectedBg.nameEn ? ` · [${selectedBg.nameEn}]` : ''}
                      </div>
                      <h2 className="mt-0.5 text-2xl sm:text-3xl font-extrabold font-display text-[var(--fg-primary)] leading-tight">
                        {selectedBg.nameRu}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowFullCodex((v) => !v)}
                      className={`btn-chamfer btn-chamfer-sm text-xs shrink-0 ${
                        showFullCodex ? 'btn-chamfer-primary' : ''
                      }`}
                    >
                      {showFullCodex ? 'Свернуть описания' : 'Лор и все правила'}
                    </button>
                  </div>

                  {showFullCodex && selectedBg.description && (
                    <p className="mt-3.5 pt-3 border-t border-[var(--border-subtle)] text-sm text-[var(--fg-secondary)] leading-relaxed max-w-[68ch]">
                      {selectedBg.description}
                    </p>
                  )}

                  {activeRaceDupes.length > 0 && (
                    <p className="mt-2 text-xs font-medium text-[var(--status-hp)]">
                      Совпавший с расой навык автоматически даст свободный выбор любого навыка на шаге 5.
                    </p>
                  )}

                  {/* Vertical Stacked Background Parameters (Bolder High-Contrast Pills for "Что даёт предыстория"!) */}
                  <dl className="mt-4 py-3.5 border-y border-[var(--border-strong)] space-y-2.5 text-xs">
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="font-bold uppercase tracking-wider text-[11px] text-[var(--fg-secondary)]">
                        Даёт навыки
                      </dt>
                      <dd className="flex flex-wrap items-center gap-1.5">
                        {selectedBg.skills.length > 0 ? (
                          selectedBg.skills.map((sk) => {
                            const nm = SKILLS.find((s) => s.key === sk)?.nameRu.replace(' (Расследование)', '') || sk;
                            const isDupe = activeDupes.includes(sk);
                            const isRaceDupe = activeRaceDupes.includes(sk);
                            const isPoolOverlap = activeClassPoolOverlaps.includes(sk);
                            return (
                              <span
                                key={sk}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-xs font-extrabold text-[var(--fg-primary)]"
                              >
                                <span>{nm}</span>
                                {isDupe ? (
                                  <span className="px-1.5 py-0.2 rounded bg-[var(--status-warn-soft)] text-[var(--status-warn)] text-[10px] font-bold">
                                    дубль ({isRaceDupe ? 'раса' : 'уже выбран'})
                                  </span>
                                ) : isPoolOverlap ? (
                                  <span
                                    title="Этот навык есть в списке вашего класса — на шаге 5 просто выберите другие из доступных"
                                    className="px-1.5 py-0.2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--fg-muted)] text-[10px] font-semibold"
                                  >
                                    есть в списке класса
                                  </span>
                                ) : null}
                              </span>
                            );
                          })
                        ) : (
                          <span className="font-extrabold text-[var(--fg-primary)]">По выбору</span>
                        )}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="font-bold uppercase tracking-wider text-[11px] text-[var(--fg-secondary)]">
                        Инструменты
                      </dt>
                      <dd>
                        {selectedToolLabel !== 'Нет' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-extrabold text-[var(--fg-primary)]">
                            {selectedToolLabel}
                          </span>
                        ) : (
                          <span className="font-semibold text-[var(--fg-muted)]">Нет</span>
                        )}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="font-bold uppercase tracking-wider text-[11px] text-[var(--fg-secondary)]">
                        Доп. языки
                      </dt>
                      <dd>
                        {selectedBg.languageChoices > 0 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[var(--status-arcane-soft)] text-[var(--status-arcane)] font-extrabold">
                            +{selectedBg.languageChoices} на выбор
                          </span>
                        ) : (
                          <span className="font-semibold text-[var(--fg-muted)]">Нет</span>
                        )}
                      </dd>
                    </div>
                    <div className="grid grid-cols-[135px_1fr] sm:grid-cols-[160px_1fr] gap-2 items-center">
                      <dt className="font-bold uppercase tracking-wider text-[11px] text-[var(--fg-secondary)]">
                        Стартовый кошель
                      </dt>
                      <dd>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--fg-primary)] font-extrabold tabular">
                          {selectedBg.startingGold} ЗМ
                        </span>
                      </dd>
                    </div>
                  </dl>

                  {/* Unpacked Starting Items (Coins & tools already shown in parameters above — no repeat!) */}
                  {selectedBg.equipmentItems.length > 0 && (
                    <div className="mt-4">
                      <h3 className="text-base font-bold text-[var(--fg-primary)] mb-2">
                        Вещи предыстории (автоматически в рюкзак)
                      </h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs text-[var(--fg-secondary)]">
                        {selectedBg.equipmentItems.map((item, idx) => (
                          <li key={idx} className="flex items-baseline gap-2 leading-snug">
                            <span className="text-[var(--fg-muted)] select-none">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Interactive Background Feature Chip + Disclosure */}
                  {selectedBg.feature && (
                    <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)]">
                      <div className="flex items-baseline justify-between gap-2 mb-2">
                        <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--fg-muted)]">
                          Умение предыстории
                        </h3>
                        {!showFullCodex && (
                          <span className="text-[11px] text-[var(--fg-muted)]">
                            Нажмите, чтобы прочитать
                          </span>
                        )}
                      </div>

                      {!showFullCodex && (
                        <button
                          type="button"
                          onClick={() => toggleTraitChip(bgFeatureKey)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                            isBgFeatureOpen
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <span>{selectedBg.feature.title}</span>
                          <span className="text-[10px] opacity-70">{isBgFeatureOpen ? '▴' : '▾'}</span>
                        </button>
                      )}

                      {isBgFeatureOpen && (
                        <div className={`${showFullCodex ? '' : 'mt-2.5'} text-[13px] leading-relaxed max-w-[70ch]`}>
                          <strong className="font-bold text-[var(--fg-primary)]">{selectedBg.feature.title}. </strong>
                          <span className="text-[var(--fg-secondary)]">{selectedBg.feature.body}</span>
                        </div>
                      )}
                    </div>
                  )}
                    </>
                  )}
                </article>
                </div>
              </section>
            );
          })()}

          {/* =================================================================
              STEP 4: ХАРАКТЕРИСТИКИ — 3-Mode System (Закуп 27 / Бросок 4d6 / Вручную 3–20) + Highlighted Total
          ================================================================= */}
          {currentStepId === 'abilities' && (() => {
            const isRollMode = wizardDraft.abilityMethod === 'roll';
            const isManualMode = wizardDraft.abilityMethod === 'manual';
            const isPointBuyMode = !isRollMode && !isManualMode;
            const pointsSpent = computePointBuySpent(wizardDraft.baseAbilities);
            const pointsRemaining = 27 - pointsSpent;
            const classAccRu = CLASS_ACCUSATIVE_RU[selectedClass.slug] || selectedClass.nameRu;

            return (
              <section className="space-y-4">
                {/* Top Header + 3 Distinct Mode Tabs (1 clean row on mobile, unchanged on PC!) */}
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
                  <h1 className="text-2xl sm:text-[26px] font-extrabold font-display text-[var(--fg-primary)]">Характеристики</h1>

                  <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5 sm:gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setSwapSourceAbility(null);
                        const vals = Object.values(wizardDraft.baseAbilities);
                        const validForPb =
                          vals.every((v) => v >= 8 && v <= 15) &&
                          computePointBuySpent(wizardDraft.baseAbilities) <= 27;
                        updateWizardDraft({
                          abilityMethod: 'pointbuy',
                          baseAbilities: validForPb
                            ? wizardDraft.baseAbilities
                            : autoAssignAbilitiesForClass(selectedClass.slug, 'pointbuy', [], 'standard')
                        });
                      }}
                      className={`btn-chamfer btn-chamfer-sm text-[11px] sm:text-xs !px-2 sm:!px-3.5 whitespace-nowrap ${
                        isPointBuyMode ? 'btn-chamfer-primary' : ''
                      }`}
                    >
                      <span className="sm:hidden">Закуп (27)</span>
                      <span className="hidden sm:inline">Закуп очков (27)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSwapSourceAbility(null);
                        const pool =
                          wizardDraft.rollPool.length === 6
                            ? wizardDraft.rollPool
                            : Array.from({ length: 6 }, () => roll4d6DropLowest()).sort((a, b) => b - a);
                        updateWizardDraft({
                          abilityMethod: 'roll',
                          rollPool: pool,
                          baseAbilities: autoAssignAbilitiesForClass(selectedClass.slug, 'roll', pool)
                        });
                      }}
                      className={`btn-chamfer btn-chamfer-sm text-[11px] sm:text-xs !px-2 sm:!px-3.5 whitespace-nowrap ${
                        isRollMode ? 'btn-chamfer-primary' : ''
                      }`}
                    >
                      Бросок 4d6
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSwapSourceAbility(null);
                        updateWizardDraft({
                          abilityMethod: 'manual'
                        });
                      }}
                      title="Свободная песочница от 3 до 20: для живых кубов за столом, хоумбрю или ролевого понижения стата до 6"
                      className={`btn-chamfer btn-chamfer-sm text-[11px] sm:text-xs !px-2 sm:!px-3.5 whitespace-nowrap ${
                        isManualMode ? 'btn-chamfer-primary' : ''
                      }`}
                    >
                      <span className="sm:hidden">Вручную</span>
                      <span className="hidden sm:inline">Вручную (3–20)</span>
                    </button>
                  </div>
                </div>

                {/* Tasha's Customizing Your Origin (TCoE) Toggle — Optional Free Racial Ability Bonuses (+2/+1 or +1/+1/+1) */}
                {(() => {
                  const tashaOn = Boolean(wizardDraft.tashaOriginEnabled);
                  const tashaMode = wizardDraft.tashaOriginMode || '2-1';
                  const tashaPicks = Array.from(new Set(wizardDraft.tashaOriginPicks || []));
                  const defaultPrio = (CLASS_PRIORITY_STATS[selectedClass.slug] || ['str', 'con', 'dex']).slice(0, 3);

                  return (
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 sm:p-4 text-xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={tashaOn}
                            onChange={(e) => {
                              const nextOn = e.target.checked;
                              if (nextOn) {
                                const initPicks =
                                  tashaPicks.length >= (tashaMode === '1-1-1' ? 3 : 2)
                                    ? tashaPicks
                                    : defaultPrio.slice(0, tashaMode === '1-1-1' ? 3 : 2);
                                updateWizardDraft({
                                  tashaOriginEnabled: true,
                                  tashaOriginMode: tashaMode,
                                  tashaOriginPicks: initPicks
                                });
                              } else {
                                updateWizardDraft({ tashaOriginEnabled: false });
                              }
                            }}
                            className="w-4 h-4 rounded accent-[var(--accent-bronze)] cursor-pointer"
                          />
                          <span className="font-bold text-[var(--fg-primary)]">
                            Свободные бонусы расы (правила Таши · TCoE)
                          </span>
                        </label>

                        {tashaOn ? (
                          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                            {(
                              [
                                ['2-1', '+2 и +1'],
                                ['1-1-1', '+1, +1 и +1']
                              ] as const
                            ).map(([m, lbl]) => {
                              const active = tashaMode === m;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => {
                                    const need = m === '1-1-1' ? 3 : 2;
                                    const nextPicks = [...tashaPicks];
                                    for (const cand of defaultPrio) {
                                      if (nextPicks.length >= need) break;
                                      if (!nextPicks.includes(cand)) nextPicks.push(cand);
                                    }
                                    updateWizardDraft({
                                      tashaOriginMode: m,
                                      tashaOriginPicks: nextPicks.slice(0, need)
                                    });
                                  }}
                                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                                      : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[var(--fg-muted)]">
                            По умолчанию — фиксированные бонусы расы (PHB)
                          </span>
                        )}
                      </div>

                      {tashaOn && tashaMode === '2-1' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
                          <label className="flex items-center gap-2">
                            <span className="px-2 py-1 rounded-lg bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-extrabold tabular shrink-0">
                              +2
                            </span>
                            <select
                              aria-label="Характеристика +2 (Таша)"
                              value={tashaPicks[0] || ''}
                              onChange={(e) => {
                                const val = e.target.value as AbilityKey;
                                const second =
                                  tashaPicks[1] && tashaPicks[1] !== val
                                    ? tashaPicks[1]
                                    : ABILITIES.find((a) => a.key !== val)?.key;
                                updateWizardDraft({
                                  tashaOriginPicks: second ? [val, second] : [val]
                                });
                              }}
                              className="flex-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs font-bold text-[var(--fg-primary)]"
                            >
                              {ABILITIES.map((a) => (
                                <option key={a.key} value={a.key}>
                                  {a.nameRu}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="flex items-center gap-2">
                            <span className="px-2 py-1 rounded-lg bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-extrabold tabular shrink-0">
                              +1
                            </span>
                            <select
                              aria-label="Характеристика +1 (Таша)"
                              value={tashaPicks[1] || ''}
                              onChange={(e) => {
                                const val = e.target.value as AbilityKey;
                                const first =
                                  tashaPicks[0] && tashaPicks[0] !== val
                                    ? tashaPicks[0]
                                    : ABILITIES.find((a) => a.key !== val)?.key;
                                updateWizardDraft({
                                  tashaOriginPicks: first ? [first, val] : [val]
                                });
                              }}
                              className="flex-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs font-bold text-[var(--fg-primary)]"
                            >
                              {ABILITIES.map((a) => (
                                <option key={a.key} value={a.key} disabled={a.key === tashaPicks[0]}>
                                  {a.nameRu}
                                  {a.key === tashaPicks[0] ? ' (уже +2)' : ''}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      )}

                      {tashaOn && tashaMode === '1-1-1' && (
                        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[var(--fg-secondary)]">Выберите 3 разные характеристики (+1 к каждой):</span>
                            <span
                              className={`font-extrabold tabular ${
                                tashaPicks.length === 3 ? 'text-[var(--status-hp)]' : 'text-[var(--status-warn)]'
                              }`}
                            >
                              {tashaPicks.length} / 3
                            </span>
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                            {ABILITIES.map((a) => {
                              const active = tashaPicks.includes(a.key);
                              const disabled = !active && tashaPicks.length >= 3;
                              return (
                                <button
                                  key={a.key}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => {
                                    const next = active
                                      ? tashaPicks.filter((k) => k !== a.key)
                                      : [...tashaPicks, a.key];
                                    updateWizardDraft({ tashaOriginPicks: next });
                                  }}
                                  className={`px-2 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                                    active
                                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] cursor-pointer'
                                      : disabled
                                        ? 'bg-[var(--bg-canvas)] text-[var(--fg-muted)] border-[var(--border-subtle)] opacity-45 cursor-not-allowed'
                                        : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] cursor-pointer'
                                  }`}
                                >
                                  {a.shortRu} {active ? '+1' : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Flexible Racial Choice Chips (Shown ONLY when Tasha is OFF and race actually requires choosing +1 stats) */}
                {!wizardDraft.tashaOriginEnabled && raceSpec.flexCount > 0 && (
                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 text-xs space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-[var(--fg-primary)]">
                        Свободный бонус расы ({selectedSubrace?.nameRu || selectedRace.nameRu}): +{raceSpec.flexAmount} к{' '}
                        {raceSpec.flexCount} на выбор
                      </strong>
                      <span className="font-semibold text-[var(--fg-secondary)] tabular">
                        Выбрано {wizardDraft.racialFlexPicks.length} из {raceSpec.flexCount}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {ABILITIES.filter((a) => !raceSpec.flexExclude.includes(a.key)).map((ab) => {
                        const picked = wizardDraft.racialFlexPicks.includes(ab.key);
                        return (
                          <button
                            key={ab.key}
                            type="button"
                            onClick={() => {
                              if (picked) {
                                updateWizardDraft({
                                  racialFlexPicks: wizardDraft.racialFlexPicks.filter((k) => k !== ab.key)
                                });
                              } else if (wizardDraft.racialFlexPicks.length < raceSpec.flexCount) {
                                updateWizardDraft({
                                  racialFlexPicks: [...wizardDraft.racialFlexPicks, ab.key]
                                });
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                              picked
                                ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                : 'bg-[var(--bg-elevated)] text-[var(--fg-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {ab.nameRu} {picked ? `+${raceSpec.flexAmount}` : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 5-Column Ability Card with Integrated Top Action Toolbar (Presets docked right above the numbers!) */}
                <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] overflow-hidden">
                  {/* Integrated Toolbar directly above the table (Compact zero-overflow stack on mobile, exact same row on PC!) */}
                  <div className="px-3 sm:px-4 py-2.5 sm:py-3 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
                    {isPointBuyMode ? (
                      <>
                        <div className="flex items-center justify-between sm:justify-start flex-wrap gap-2">
                          <span className="text-xs sm:text-sm font-semibold tabular">Очков закупа:</span>
                          <span
                            className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-lg text-xs sm:text-sm font-extrabold tabular ${
                              pointsRemaining === 0
                                ? 'bg-[var(--status-hp-soft)] text-[var(--status-hp)]'
                                : 'bg-[var(--bg-elevated)] text-[var(--fg-primary)]'
                            }`}
                          >
                            осталось {pointsRemaining} из 27
                          </span>
                          <span className="text-[11px] text-[var(--fg-muted)] hidden xl:inline">
                            (до 13 — по 1 оч., 14–15 — по 2 оч.)
                          </span>
                        </div>

                        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 text-xs w-full sm:w-auto">
                          <span className="hidden sm:inline text-[var(--fg-muted)] mr-1">
                            Быстро под {classAccRu}:
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateWizardDraft({
                                abilityMethod: 'pointbuy',
                                baseAbilities: autoAssignAbilitiesForClass(selectedClass.slug, 'pointbuy', [], 'standard')
                              })
                            }
                            className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer tabular text-center whitespace-nowrap"
                            title="Классический сбалансированный набор: 15, 14, 13, 12, 10, 8 (27 очков)"
                          >
                            Баланс 15–8
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateWizardDraft({
                                abilityMethod: 'pointbuy',
                                baseAbilities: autoAssignAbilitiesForClass(selectedClass.slug, 'pointbuy', [], 'minmax')
                              })
                            }
                            className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer tabular text-center whitespace-nowrap"
                            title="Максимальный упор в главные характеристики класса: 15, 15, 14, 10, 8, 8 (27 очков)"
                          >
                            <span className="sm:hidden">Макс. 15/15</span>
                            <span className="hidden sm:inline">Макс. основа (15/15/14)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateWizardDraft({
                                abilityMethod: 'pointbuy',
                                baseAbilities: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }
                              })
                            }
                            className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] font-semibold cursor-pointer tabular text-center whitespace-nowrap"
                            title="Обнулить распределение до базовых 8 и раскидать все 27 очков самостоятельно"
                          >
                            <span className="sm:hidden">Сброс (8)</span>
                            <span className="hidden sm:inline">Сбросить (все по 8)</span>
                          </button>
                        </div>
                      </>
                    ) : isManualMode ? (
                      <>
                        <div className="text-xs text-[var(--fg-secondary)]">
                          <strong className="text-[var(--fg-primary)]">Песочница (3–20):</strong> любые базовые значения без лимита очков — для живых кубов за столом, хоумбрю или ролевых статов вроде 6.
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              updateWizardDraft({
                                abilityMethod: 'manual',
                                baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer tabular"
                          >
                            Все по 10
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateWizardDraft({
                                abilityMethod: 'manual',
                                baseAbilities: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer tabular"
                          >
                            Все по 8
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateWizardDraft({
                                abilityMethod: 'manual',
                                baseAbilities: autoAssignAbilitiesForClass(selectedClass.slug, 'pointbuy', [], 'standard')
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer"
                          >
                            Под {classAccRu}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="text-[var(--fg-muted)] mr-1">Броски 4d6:</span>
                          {wizardDraft.rollPool.map((val, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-bold tabular"
                            >
                              {val}
                            </span>
                          ))}
                          <span className="text-[11px] text-[var(--fg-muted)] ml-1 hidden xl:inline">
                            — кликните два значения ниже для обмена
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setSwapSourceAbility(null);
                              const rolled = Array.from({ length: 6 }, () => roll4d6DropLowest()).sort((a, b) => b - a);
                              updateWizardDraft({
                                rollPool: rolled,
                                baseAbilities: autoAssignAbilitiesForClass(selectedClass.slug, 'roll', rolled)
                              });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <Icon name="dice" className="w-3.5 h-3.5" />
                            Перебросить
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSwapSourceAbility(null);
                              updateWizardDraft({
                                baseAbilities: autoAssignAbilitiesForClass(
                                  selectedClass.slug,
                                  'roll',
                                  wizardDraft.rollPool
                                )
                              });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer"
                          >
                            Под {classAccRu}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  {/* Desktop / Tablet Header (6 columns in Point Buy with Цена, 5 columns in Roll/Manual) + Mobile Compact Header (< sm) */}
                  <div
                    className={`hidden sm:grid ${
                      isPointBuyMode
                        ? 'sm:grid-cols-[1.4fr_132px_68px_84px_68px_56px]'
                        : 'sm:grid-cols-[1.4fr_140px_80px_92px_80px]'
                    } gap-2 px-4 py-2.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)] items-center`}
                  >
                    <span>Характеристика</span>
                    <span className="text-center">Базовое</span>
                    <span className="text-center">Раса</span>
                    <span className="text-center text-[var(--fg-primary)] font-extrabold">Итого</span>
                    <span className="text-right">Мод.</span>
                    {isPointBuyMode && <span className="text-right">Цена</span>}
                  </div>
                  <div className="sm:hidden flex items-center justify-between px-3 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    <span>Характеристика</span>
                    <span>База · Итого · Мод.</span>
                  </div>

                  <div className="divide-y divide-[var(--border-subtle)]">
                    {(() => {
                      const effectiveRacialBonuses = computeDraftRacialBonuses(wizardDraft, raceSpec);
                      return ABILITIES.map((ab) => {
                      const base = wizardDraft.baseAbilities[ab.key];
                      const pointCost = POINT_BUY_COST_TABLE[base] ?? 0;
                      const rBonus = effectiveRacialBonuses[ab.key] || 0;
                      const total = livePreview.abilities[ab.key];
                      const asiBonus = total - (base + rBonus);
                      const mod = abilityMod(total);
                      const isPrimary = selectedClass.primaryAbilities.includes(ab.key);

                      const canMinus = isManualMode ? base > 3 : isPointBuyMode && base > 8;
                      const nextStepCost =
                        isPointBuyMode && base < 15
                          ? (POINT_BUY_COST_TABLE[base + 1] ?? 99) - (POINT_BUY_COST_TABLE[base] ?? 0)
                          : 99;
                      const canPlus = isManualMode ? base < 20 : isPointBuyMode && base < 15 && nextStepCost <= pointsRemaining;

                      const stepPointBuy = (delta: number) => {
                        if (isManualMode) {
                          const next = Math.max(3, Math.min(20, base + delta));
                          updateWizardDraft({
                            abilityMethod: 'manual',
                            baseAbilities: { ...wizardDraft.baseAbilities, [ab.key]: next }
                          });
                          return;
                        }
                        const next = base + delta;
                        if (next < 8 || next > 15) return;
                        const cand = { ...wizardDraft.baseAbilities, [ab.key]: next };
                        if (computePointBuySpent(cand) > 27) return;
                        updateWizardDraft({ abilityMethod: 'pointbuy', baseAbilities: cand });
                      };

                      const handleSwapRolledRow = () => {
                        if (swapSourceAbility === null) {
                          setSwapSourceAbility(ab.key);
                          return;
                        }
                        if (swapSourceAbility === ab.key) {
                          setSwapSourceAbility(null);
                          return;
                        }
                        const srcVal = wizardDraft.baseAbilities[swapSourceAbility];
                        updateWizardDraft({
                          baseAbilities: {
                            ...wizardDraft.baseAbilities,
                            [swapSourceAbility]: base,
                            [ab.key]: srcVal
                          }
                        });
                        setSwapSourceAbility(null);
                      };

                      const isSwapSelected = isRollMode && swapSourceAbility === ab.key;

                      const modColorCls =
                        mod > 0
                          ? 'text-[var(--status-hp)]'
                          : mod < 0
                            ? 'text-[var(--status-danger)]'
                            : 'text-[var(--fg-secondary)]';

                      const renderBaseControl = (compactMobile = false) =>
                        isPointBuyMode ? (
                          <>
                            <button
                              type="button"
                              disabled={!canMinus}
                              onClick={() => stepPointBuy(-1)}
                              className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-bold disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
                            >
                              −
                            </button>
                            <span
                              className={`${
                                compactMobile ? 'w-6' : 'w-7'
                              } text-center font-semibold text-[var(--fg-secondary)]`}
                            >
                              {base}
                            </span>
                            <button
                              type="button"
                              disabled={!canPlus}
                              onClick={() => stepPointBuy(1)}
                              className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-bold disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
                            >
                              +
                            </button>
                          </>
                        ) : isManualMode ? (
                          <>
                            <button
                              type="button"
                              disabled={!canMinus}
                              onClick={() => stepPointBuy(-1)}
                              className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-bold disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min={3}
                              max={20}
                              aria-label={`Базовое значение: ${ab.nameRu}`}
                              value={base}
                              onChange={(e) => {
                                const raw = Number(e.target.value);
                                if (!Number.isFinite(raw)) return;
                                const clamped = Math.max(3, Math.min(20, Math.round(raw)));
                                updateWizardDraft({
                                  abilityMethod: 'manual',
                                  baseAbilities: { ...wizardDraft.baseAbilities, [ab.key]: clamped }
                                });
                              }}
                              className={`${
                                compactMobile ? 'w-10' : 'w-11'
                              } h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-center font-bold text-[var(--fg-primary)] focus:outline-none tabular`}
                            />
                            <button
                              type="button"
                              disabled={!canPlus}
                              onClick={() => stepPointBuy(1)}
                              className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-bold disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
                            >
                              +
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={handleSwapRolledRow}
                            title="Нажмите, чтобы поменять значение местами с другой характеристикой"
                            className={`px-2.5 sm:px-3 py-1 rounded-xl border font-bold text-sm cursor-pointer ${
                              isSwapSelected
                                ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                : 'bg-[var(--bg-elevated)] text-[var(--fg-primary)] border-[var(--border-strong)] hover:border-[var(--fg-primary)]'
                            }`}
                          >
                            {base} <span className="text-[11px] opacity-70 ml-0.5">⇄</span>
                          </button>
                        );

                      return (
                        <React.Fragment key={ab.key}>
                          {/* MOBILE ROW (< sm): Zero clipping on 340px–390px phones! */}
                          <div className="sm:hidden flex items-center justify-between gap-2 px-3 py-2.5 text-sm tabular">
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-[var(--fg-primary)] truncate leading-tight">
                                {ab.nameRu}
                              </div>
                              {(isPrimary || rBonus > 0 || asiBonus > 0 || isPointBuyMode) && (
                                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10.5px] leading-none">
                                  {isPrimary && (
                                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-semibold text-[var(--fg-secondary)]">
                                      ключ.
                                    </span>
                                  )}
                                  {rBonus > 0 && (
                                    <span className="font-bold text-[var(--status-hp)]">раса +{rBonus}</span>
                                  )}
                                  {asiBonus > 0 && (
                                    <span className="font-bold text-[var(--status-arcane)]">черта +{asiBonus}</span>
                                  )}
                                  {isPointBuyMode && (
                                    <span className="font-medium text-[var(--fg-muted)] tabular">
                                      цена {pointCost}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">{renderBaseControl(true)}</div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="inline-flex items-center justify-center min-w-[38px] h-8 px-2 rounded-xl bg-[var(--accent-bronze)] text-[var(--accent-ink)] text-base font-extrabold tracking-tight">
                                {total}
                              </span>
                              <span className={`w-7 text-right font-extrabold text-sm ${modColorCls}`}>
                                {formatSigned(mod)}
                              </span>
                            </div>
                          </div>

                          {/* DESKTOP / TABLET ROW (sm+) */}
                          <div
                            className={`hidden sm:grid ${
                              isPointBuyMode
                                ? 'sm:grid-cols-[1.4fr_132px_68px_84px_68px_56px]'
                                : 'sm:grid-cols-[1.4fr_140px_80px_92px_80px]'
                            } gap-2 px-4 py-3 items-center text-sm tabular`}
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-[var(--fg-primary)]">{ab.nameRu}</span>
                              {isPrimary && (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--fg-secondary)]">
                                  ключ.
                                </span>
                              )}
                            </div>

                            <div className="flex items-center justify-center gap-2">{renderBaseControl(false)}</div>

                            <div className="text-center font-bold text-[var(--status-hp)]">
                              {rBonus > 0 || asiBonus > 0 ? (
                                <span>
                                  {rBonus > 0 ? `+${rBonus}` : ''}
                                  {asiBonus > 0 ? (
                                    <span className="text-[var(--status-arcane)] ml-0.5" title="Повышение за уровни / черты">
                                      +{asiBonus}
                                    </span>
                                  ) : null}
                                </span>
                              ) : (
                                <span className="text-[var(--fg-muted)] font-normal">—</span>
                              )}
                            </div>

                            <div className="flex justify-center">
                              <span className="inline-flex items-center justify-center min-w-[50px] h-9 px-2.5 rounded-xl bg-[var(--accent-bronze)] text-[var(--accent-ink)] text-lg font-extrabold tracking-tight">
                                {total}
                              </span>
                            </div>

                            <div className={`text-right font-bold text-base ${modColorCls}`}>
                              {formatSigned(mod)}
                            </div>

                            {isPointBuyMode && (
                              <div
                                title={`Стоимость значения ${base} в системе 27 очков`}
                                className={`text-right font-semibold text-sm tabular ${
                                  pointCost > 0 ? 'text-[var(--fg-secondary)]' : 'text-[var(--fg-muted)]'
                                }`}
                              >
                                {pointCost}
                              </div>
                            )}
                          </div>
                        </React.Fragment>
                      );
                    });
                    })()}
                  </div>
                </div>

                {/* Bonus Starting Feat (Mandatory for Variant Human & Custom Lineage; Optional DM Free Feat otherwise) */}
                {(() => {
                  const isFeatRequired =
                    selectedRace.slug === 'custom-lineage' || selectedSubrace?.code === 'variant-human';
                  const pickedFeatObj = wizardDraft.variantFeatSlug
                    ? compendium.feats.find((f) => f.slug === wizardDraft.variantFeatSlug) || null
                    : null;
                  const featChoiceEff = (pickedFeatObj?.effects || []).find(
                    (e) => e.kind === 'ability-choice'
                  ) as { kind: string; abilities?: AbilityKey[] } | undefined;
                  const allowedFeatAbilities = featChoiceEff?.abilities?.length
                    ? ABILITIES.filter((a) => featChoiceEff.abilities!.includes(a.key))
                    : [];

                  return (
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[var(--fg-primary)]">
                          {isFeatRequired
                            ? `Стартовая черта 1-го уровня (обязательно — ${selectedSubrace?.nameRu || selectedRace.nameRu})`
                            : 'Стартовая черта 1-го уровня (опционально — бонус Мастера)'}
                        </span>
                        {wizardDraft.variantFeatSlug && !isFeatRequired && (
                          <button
                            type="button"
                            onClick={() => updateWizardDraft({ variantFeatSlug: null, variantFeatStat: undefined })}
                            className="text-[var(--status-danger)] font-semibold cursor-pointer hover:underline"
                          >
                            Убрать черту
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          value={wizardDraft.variantFeatSlug || ''}
                          onChange={(e) => {
                            const nextSlug = e.target.value || null;
                            const nextFeat = nextSlug
                              ? compendium.feats.find((f) => f.slug === nextSlug)
                              : null;
                            const fixedEff = (nextFeat?.effects || []).find(
                              (ef) => ef.kind === 'ability-fixed'
                            ) as { ability?: AbilityKey } | undefined;
                            updateWizardDraft({
                              variantFeatSlug: nextSlug,
                              variantFeatStat: fixedEff?.ability || undefined
                            });
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] font-semibold"
                        >
                          <option value="">
                            {isFeatRequired ? 'Выберите стартовую черту...' : 'Без стартовой черты (по умолчанию)'}
                          </option>
                          {compendium.feats.map((ft) => (
                            <option key={ft.slug} value={ft.slug}>
                              {ft.nameRu} ({ft.source})
                            </option>
                          ))}
                        </select>
                        {pickedFeatObj && allowedFeatAbilities.length > 0 && (
                          <select
                            value={wizardDraft.variantFeatStat || ''}
                            onChange={(e) =>
                              updateWizardDraft({
                                variantFeatStat: (e.target.value || undefined) as AbilityKey | undefined
                              })
                            }
                            className="px-3 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] font-semibold"
                          >
                            <option value="">Выберите +1 к характеристике от черты...</option>
                            {allowedFeatAbilities.map((ab) => (
                              <option key={ab.key} value={ab.key}>
                                +1 {ab.nameRu}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </section>
            );
          })()}

          {/* =================================================================
              STEP 5: НАВЫКИ (Exact copy of donor's StepSkills + Languages/Tools)
          ================================================================= */}
          {currentStepId === 'skills' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl sm:text-[26px] font-extrabold font-display text-[var(--fg-primary)]">
                    Владение навыками
                  </h1>
                  <p className="text-xs text-[var(--fg-secondary)] mt-1">
                    Тёмные уже выбраны (раса, предыстория или класс). Нажмите на доступный навык, чтобы выбрать или снять его.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-extrabold tabular">
                    Класс ({selectedClass.nameRu}): {wizardDraft.classSkills.length} / {selectedClass.skillChoices.count}
                  </span>
                  {totalFreeSkillCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--status-warn-soft)] text-[var(--status-warn)] font-extrabold tabular">
                      Свободные слоты: {wizardDraft.racialSkills.length} / {totalFreeSkillCount}
                    </span>
                  )}
                  {livePreview.skillExpertise.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-bold">
                      Компетентность ×2:{' '}
                      {livePreview.skillExpertise
                        .map((s) => SKILLS.find((k) => k.key === s)?.nameRu.replace(' (Расследование)', ''))
                        .join(', ')}
                    </span>
                  )}
                </div>
              </div>

              {/* Split 18 Skills into 2 Clear Groups: (1) Owned & Selectable vs (2) Outside Class Pool */}
              {(() => {
                const isTopSkillGroup = (skKey: SkillKey) => {
                  const fromBg = selectedBg.skills.includes(skKey);
                  const fromRaceFixed = fixedRaceSkills.includes(skKey);
                  const inClassPool = selectedClass.skillChoices.pool.includes(skKey);
                  const inRacialFreePool =
                    totalFreeSkillCount > 0 &&
                    (dupeWithRaceCount > 0 || !racialSkillSpec.pool || racialSkillSpec.pool.includes(skKey));
                  return fromBg || fromRaceFixed || inClassPool || inRacialFreePool;
                };

                const primarySkills = SKILLS.filter((sk) => isTopSkillGroup(sk.key));
                const otherSkills = SKILLS.filter((sk) => !isTopSkillGroup(sk.key));

                const renderSkillCard = (sk: (typeof SKILLS)[number]) => {
                  const fromBg = selectedBg.skills.includes(sk.key);
                  const fromRaceFixed = fixedRaceSkills.includes(sk.key);
                  const isLocked = fromBg || fromRaceFixed;

                  const inClassPool = selectedClass.skillChoices.pool.includes(sk.key);
                  const pickedClass = wizardDraft.classSkills.includes(sk.key);
                  const pickedFree = wizardDraft.racialSkills.includes(sk.key);
                  const isPicked = pickedClass || pickedFree;

                  const inRacialPool = !racialSkillSpec.pool || racialSkillSpec.pool.includes(sk.key);
                  const pickedFromRacialPoolCount = racialSkillSpec.pool
                    ? wizardDraft.racialSkills.filter((s) => racialSkillSpec.pool!.includes(s)).length
                    : wizardDraft.racialSkills.length;
                  const pickedOutsideRacialPoolCount = racialSkillSpec.pool
                    ? wizardDraft.racialSkills.filter((s) => !racialSkillSpec.pool!.includes(s)).length
                    : 0;

                  const canPickClass = inClassPool && wizardDraft.classSkills.length < selectedClass.skillChoices.count;
                  const canPickFree =
                    wizardDraft.racialSkills.length < totalFreeSkillCount &&
                    (inRacialPool
                      ? pickedFromRacialPoolCount < racialFreeSkillCount ||
                        pickedOutsideRacialPoolCount < dupeWithRaceCount ||
                        !racialSkillSpec.pool
                      : pickedOutsideRacialPoolCount < dupeWithRaceCount);
                  const canToggle = !isLocked && (isPicked || canPickClass || canPickFree);

                  const abShort = ABILITIES.find((a) => a.key === sk.ability)?.shortRu;

                  let badge: React.ReactNode = null;
                  if (fromBg && fromRaceFixed) {
                    badge = (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--status-warn-soft)] text-[var(--status-warn)] text-[11px] font-bold shrink-0">
                        Дубль → +1 слот
                      </span>
                    );
                  } else if (fromBg) {
                    badge = (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] text-[var(--fg-primary)] text-[11px] font-bold shrink-0">
                        Предыстория
                      </span>
                    );
                  } else if (fromRaceFixed) {
                    badge = (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--status-arcane-soft)] text-[var(--status-arcane)] text-[11px] font-bold shrink-0">
                        Раса
                      </span>
                    );
                  } else if (pickedFree) {
                    badge = (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)]/20 border border-current/20 text-[var(--accent-ink)] text-[11px] font-bold shrink-0">
                        Своб. слот
                      </span>
                    );
                  } else if (pickedClass) {
                    badge = (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--status-hp)] text-white text-[11px] font-bold shrink-0">
                        Класс
                      </span>
                    );
                  } else if (inClassPool) {
                    badge = (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--fg-secondary)] shrink-0">
                        Список класса
                      </span>
                    );
                  } else if (canPickFree) {
                    badge = (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--fg-secondary)] shrink-0">
                        Своб. выбор
                      </span>
                    );
                  } else {
                    badge = (
                      <span className="text-[11px] font-medium text-[var(--fg-muted)] shrink-0">
                        Нет у класса
                      </span>
                    );
                  }

                  const handleToggleSkill = () => {
                    if (isLocked) return;
                    let nextClassSkills = wizardDraft.classSkills;
                    let nextRacialSkills = wizardDraft.racialSkills;
                    if (pickedClass) {
                      nextClassSkills = wizardDraft.classSkills.filter((k) => k !== sk.key);
                    } else if (pickedFree) {
                      nextRacialSkills = wizardDraft.racialSkills.filter((k) => k !== sk.key);
                    } else if (canPickClass) {
                      nextClassSkills = [...wizardDraft.classSkills, sk.key];
                    } else if (canPickFree) {
                      nextRacialSkills = [...wizardDraft.racialSkills, sk.key];
                    }
                    const nextOwned = new Set<SkillKey>([
                      ...selectedBg.skills,
                      ...fixedRaceSkills,
                      ...nextClassSkills,
                      ...nextRacialSkills
                    ]);
                    const prevExp = wizardDraft.featureChoices?.expertise || [];
                    const prunedExp = prevExp.filter((e) => nextOwned.has(e as SkillKey));
                    updateWizardDraft({
                      classSkills: nextClassSkills,
                      racialSkills: nextRacialSkills,
                      ...(prunedExp.length !== prevExp.length
                        ? { featureChoices: { ...(wizardDraft.featureChoices || {}), expertise: prunedExp } }
                        : {})
                    });
                  };

                  const isOwned = isLocked || isPicked;

                  const hintTitle = isLocked
                    ? 'Жёстко закреплено за выбранной расой или предысторией'
                    : isPicked
                      ? 'Нажмите, чтобы снять выбор навыка'
                      : canToggle
                        ? 'Нажмите, чтобы выбрать навык'
                        : inClassPool
                          ? 'Все слоты навыков класса уже заняты — снимите один из выбранных, чтобы взять этот'
                          : `Этого навыка нет в списке класса «${selectedClass.nameRu}»`;

                  return (
                    <button
                      key={sk.key}
                      type="button"
                      title={hintTitle}
                      disabled={!isLocked && !canToggle}
                      onClick={handleToggleSkill}
                      className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 motion-expo ${
                        isOwned
                          ? `bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] ${
                              isLocked ? 'cursor-default' : 'cursor-pointer'
                            }`
                          : canToggle
                            ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] border-[var(--border-strong)] hover:border-[var(--fg-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer'
                            : inClassPool
                              ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] border-[var(--border-subtle)] opacity-55 cursor-not-allowed'
                              : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-sm leading-snug truncate block">
                          {sk.nameRu.replace(' (Расследование)', '')}
                        </span>
                        <span
                          className={`text-xs font-semibold block mt-0.5 ${
                            isOwned ? 'opacity-80' : 'text-[var(--fg-muted)]'
                          }`}
                        >
                          {abShort}
                        </span>
                      </div>
                      {badge}
                    </button>
                  );
                };

                return (
                  <div className="space-y-6">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-primary)]">
                          Ваши навыки и доступный выбор ({primarySkills.length})
                        </h2>
                        <span className="text-[11px] text-[var(--fg-muted)]">
                          Получено от расы/предыстории + список класса «{selectedClass.nameRu}»
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                        {primarySkills.map(renderSkillCard)}
                      </div>
                    </div>

                    {otherSkills.length > 0 && (
                      <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
                        <div>
                          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                            Остальные навыки ({otherSkills.length})
                          </h2>
                          <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                            Не входят в список класса «{selectedClass.nameRu}» — открыть их можно через другую предысторию, расу или черты.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                          {otherSkills.map(renderSkillCard)}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Rogue Level-1 Expertise (×2) — Picked here AFTER skills exist so all owned skills are selectable! */}
              {selectedClass.slug === 'rogue' && (() => {
                const ownedRogueSkills = Array.from(
                  new Set<SkillKey>([
                    ...selectedBg.skills,
                    ...fixedRaceSkills,
                    ...wizardDraft.classSkills,
                    ...wizardDraft.racialSkills
                  ])
                );
                const chosenExp = (wizardDraft.featureChoices?.expertise || []).filter((s) =>
                  ownedRogueSkills.includes(s as SkillKey)
                );
                const toggleRogueExp = (sk: SkillKey) => {
                  let nextExp: string[];
                  if (chosenExp.includes(sk)) {
                    nextExp = chosenExp.filter((x) => x !== sk);
                  } else if (chosenExp.length >= 2) {
                    nextExp = [chosenExp[1], sk];
                  } else {
                    nextExp = [...chosenExp, sk];
                  }
                  updateWizardDraft({
                    featureChoices: { ...(wizardDraft.featureChoices || {}), expertise: nextExp }
                  });
                };

                return (
                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 space-y-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[var(--fg-primary)]">
                        Компетентность Плута — удвоенный бонус мастерства (×2)
                      </span>
                      <span className="font-extrabold tabular text-[var(--fg-primary)]">
                        Выбрано: {chosenExp.length} / 2
                      </span>
                    </div>
                    {ownedRogueSkills.length < 2 ? (
                      <p className="text-[var(--fg-muted)]">
                        Сначала отметьте навыки выше, чтобы выбрать 2 из них для удвоенного мастерства.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {ownedRogueSkills.map((sk) => {
                          const def = SKILLS.find((x) => x.key === sk);
                          const active = chosenExp.includes(sk);
                          return (
                            <button
                              key={sk}
                              type="button"
                              onClick={() => toggleRogueExp(sk)}
                              className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${
                                active
                                  ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                  : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              {def?.nameRu.replace(' (Расследование)', '') || sk} {active ? '×2' : ''}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Languages & Tool Proficiencies (Background + Class Tool Choices, Explicit Pick Required!) */}
              {(extraLangCount > 0 || selectedBg.toolChoicePool || selectedClass.toolChoice) && (() => {
                const clsToolCount = selectedClass.toolChoice?.count || 0;
                const clsToolOptions = getClassToolPoolOptions(selectedClass.toolChoice?.pool);

                return (
                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 space-y-3 text-xs">
                    <div className="font-bold text-sm text-[var(--fg-primary)]">Дополнительные языки и инструменты</div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {Array.from({ length: extraLangCount }, (_, lIdx) => (
                        <label key={`lang-${lIdx}`} className="block">
                          <span className="text-[var(--fg-muted)] block mb-1">Доп. язык #{lIdx + 1}</span>
                          <select
                            value={wizardDraft.chosenLanguages[lIdx] || ''}
                            onChange={(e) => {
                              const next = [...wizardDraft.chosenLanguages];
                              next[lIdx] = e.target.value;
                              updateWizardDraft({ chosenLanguages: next });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
                          >
                            <option value="">Выберите язык...</option>
                            {compendium.languages
                              .filter((l) => l.nameRu !== 'Общий')
                              .map((l) => (
                                <option key={l.slug} value={l.nameRu}>
                                  {l.nameRu}
                                </option>
                              ))}
                          </select>
                        </label>
                      ))}

                      {selectedBg.toolChoicePool && (
                        <label className="block">
                          <span className="text-[var(--fg-muted)] block mb-1">
                            Инструмент от предыстории ({selectedBg.nameRu})
                          </span>
                          <select
                            value={wizardDraft.chosenBgTool || ''}
                            onChange={(e) =>
                              updateWizardDraft({ chosenBgTool: e.target.value, chosenBgEquipItem: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
                          >
                            <option value="">Выберите инструмент...</option>
                            {(compendium.pools[selectedBg.toolChoicePool] || []).map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      {Array.from({ length: clsToolCount }, (_, tIdx) => (
                        <label key={`cls-tool-${tIdx}`} className="block">
                          <span className="text-[var(--fg-muted)] block mb-1">
                            Инструмент класса ({selectedClass.nameRu})
                            {clsToolCount > 1 ? ` #${tIdx + 1}` : ''}
                          </span>
                          <select
                            value={wizardDraft.chosenClassTools[tIdx] || ''}
                            onChange={(e) => {
                              const next = [...(wizardDraft.chosenClassTools || [])];
                              next[tIdx] = e.target.value;
                              updateWizardDraft({ chosenClassTools: next });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]"
                          >
                            <option value="">Выберите инструмент...</option>
                            {clsToolOptions.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </section>
          )}

          {/* =================================================================
              STEP 6: СНАРЯЖЕНИЕ — Preset Class Packs OR Starting Gold Shop ("Закуп на золото")!
          ================================================================= */}
          {currentStepId === 'gear' && (() => {
            const isGoldMode = wizardDraft.gearMode === 'gold';
            const goldSpec = CLASS_STARTING_GOLD[selectedClass.slug] || CLASS_STARTING_GOLD.fighter;
            const budgetCp = Math.max(0, Math.round((wizardDraft.goldBudgetGp || 0) * 100));
            const spentCp = computeShopSpentCp(wizardDraft.shopCart || {}, compendium);
            const remainingCp = budgetCp - spentCp;

            const setCartQty = (itemKey: string, nextQty: number) => {
              const copy = { ...(wizardDraft.shopCart || {}) };
              if (nextQty <= 0) delete copy[itemKey];
              else copy[itemKey] = nextQty;
              updateWizardDraft({ shopCart: copy });
            };

            const q = shopSearch.trim().toLowerCase();
            type ShopRow = {
              key: string;
              nameRu: string;
              subRu: string;
              costLabel: string;
              costCp: number;
              weightLb: number;
              proficient?: boolean;
            };

            const weaponRows: ShopRow[] = compendium.weapons.map((w) => ({
              key: `weapon:${w.slug}`,
              nameRu: w.nameRu,
              subRu: `${w.damage} ${w.damageType}${w.properties.length ? ` · ${w.properties.slice(0, 2).join(', ')}` : ''}`,
              costLabel: w.cost || '—',
              costCp: parseCostToCp(w.cost),
              weightLb: w.weightLb,
              proficient:
                selectedClass.weaponCategories.includes(w.category) ||
                selectedClass.weaponSlugs.includes(w.slug)
            }));

            const armorRows: ShopRow[] = compendium.armor.map((a) => ({
              key: `armor:${a.slug}`,
              nameRu: a.slug === 'щит' ? 'Щит (+2 КД)' : `${a.nameRu} доспех`,
              subRu:
                a.slug === 'щит'
                  ? '+2 к КД · в одну руку'
                  : `КД ${a.baseAc}${a.addDex ? (a.maxDex < 99 ? ` + ЛОВ (макс. ${a.maxDex})` : ' + ЛОВ') : ''} · ${ARMOR_CAT_RU[a.category] || a.category}`,
              costLabel: a.cost || '—',
              costCp: parseCostToCp(a.cost),
              weightLb: a.weightLb,
              proficient: selectedClass.armorCategories.includes(a.category)
            }));

            const packRows: ShopRow[] = Object.values(compendium.packs).map((p) => ({
              key: `pack:${p.id}`,
              nameRu: p.nameRu,
              subRu: `Распакуется на ${p.items.length} позиций (${p.items
                .slice(0, 3)
                .map((x) => x.nameRu)
                .join(', ')}...)`,
              costLabel: `${p.costGp} зм`,
              costCp: Math.round((p.costGp || 0) * 100),
              weightLb: p.items.reduce((s, i) => s + i.weightLb * i.qty, 0)
            }));

            const toolRows: ShopRow[] = compendium.tools.map((t) => ({
              key: `tool:${t.slug}`,
              nameRu: t.nameRu,
              subRu: t.category || 'Инструмент',
              costLabel: t.cost || '—',
              costCp: parseCostToCp(t.cost),
              weightLb: t.weightLb
            }));

            const equipRows: ShopRow[] = compendium.equipment.map((e) => ({
              key: `equip:${e.slug}`,
              nameRu: e.nameRu,
              subRu: e.category || 'Снаряжение приключенца',
              costLabel: e.cost || '—',
              costCp: parseCostToCp(e.cost),
              weightLb: e.weightLb
            }));

            const activePool: ShopRow[] = q
              ? [...weaponRows, ...armorRows, ...packRows, ...toolRows, ...equipRows].filter(
                  (r) => r.nameRu.toLowerCase().includes(q) || r.subRu.toLowerCase().includes(q)
                )
              : shopCategory === 'weapons'
                ? weaponRows
                : shopCategory === 'armor'
                  ? armorRows
                  : shopCategory === 'packs'
                    ? packRows
                    : shopCategory === 'tools'
                      ? toolRows
                      : equipRows;

            const pb = proficiencyBonus(startingLevel);
            const totalShopItems =
              weaponRows.length + armorRows.length + packRows.length + toolRows.length + equipRows.length;

            return (
              <section className="space-y-5">
                {/* Header */}
                <div>
                  <h1 className="text-2xl sm:text-[26px] font-extrabold font-display text-[var(--fg-primary)]">Стартовое снаряжение</h1>
                  <p className="text-xs text-[var(--fg-secondary)] mt-1">
                    Выберите способ получения экипировки: готовые наборы класса или свободный закуп в лавке на золото.
                  </p>
                </div>

                {/* Two Equal Side-by-Side Mode Cards (Вариант А: Готовые наборы vs Вариант Б: Лавка на золото) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Способ получения стартового снаряжения">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!isGoldMode}
                    onClick={() => updateWizardDraft({ gearMode: 'packs' })}
                    className={`text-left rounded-2xl p-4 transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                      !isGoldMode
                        ? 'bg-[var(--bg-surface)] border-2 border-[var(--fg-primary)] shadow-sm'
                        : 'bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center text-xs font-bold shrink-0 ${
                            !isGoldMode
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-surface)] text-[var(--fg-muted)] border-[var(--border-subtle)]'
                          }`}
                        >
                          А
                        </span>
                        <span className="text-sm font-bold text-[var(--fg-primary)] leading-tight">
                          Готовые наборы
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--fg-secondary)] shrink-0 tabular">
                        +{selectedBg.startingGold} ЗМ
                      </span>
                    </div>
                    <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                      Оружие, доспехи и рюкзак класса ({selectedClass.nameRu}) плюс вещи предыстории. Рюкзак раскладывается по предметам сам.
                    </p>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={isGoldMode}
                    onClick={() =>
                      updateWizardDraft({
                        gearMode: 'gold',
                        goldBudgetGp: wizardDraft.goldBudgetGp || goldSpec.avgGp
                      })
                    }
                    className={`text-left rounded-2xl p-4 transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isGoldMode
                        ? 'bg-[var(--bg-surface)] border-2 border-[var(--fg-primary)] shadow-sm'
                        : 'bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center text-xs font-bold shrink-0 ${
                            isGoldMode
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-surface)] text-[var(--fg-muted)] border-[var(--border-subtle)]'
                          }`}
                        >
                          Б
                        </span>
                        <span className="text-sm font-bold text-[var(--fg-primary)] leading-tight">
                          Закуп на золото в лавке
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--fg-primary)] shrink-0 tabular">
                        ~{goldSpec.avgGp} ЗМ
                      </span>
                    </div>
                    <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                      Бюджет по классу ({goldSpec.formulaRu}) или своя сумма. В лавке {totalShopItems} предметов — всё сразу экипируется, сдача идёт в кошель.
                    </p>
                  </button>
                </div>

                {!isGoldMode ? (
                  <div className="space-y-3.5">
                    {selectedClass.loadoutChoices.map((group, gIdx) => {
                      const chosenId = wizardDraft.loadoutOptionIds[group.id] || group.options[0]?.id;
                      const letters = ['а', 'б', 'в', 'г'];

                      return (
                        <div
                          key={group.id}
                          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 space-y-2.5"
                        >
                          <div className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                            Набор {gIdx + 1} — {group.label}
                          </div>

                          <div className="space-y-2">
                            {group.options.map((opt, oIdx) => {
                              const isSelected = opt.id === chosenId;
                              const slotKey = `${group.id}:${opt.id}`;
                              const slotOpts = opt.slotPool ? getSlotOptions(opt.slotPool) : [];

                              return (
                                <label
                                  key={opt.id}
                                  onClick={() =>
                                    updateWizardDraft({
                                      loadoutOptionIds: { ...wizardDraft.loadoutOptionIds, [group.id]: opt.id }
                                    })
                                  }
                                  className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 cursor-pointer text-xs ${
                                    isSelected
                                      ? 'bg-[var(--bg-elevated)] border-2 border-[var(--fg-primary)] font-semibold'
                                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <input
                                      type="radio"
                                      name={`eq-${group.id}`}
                                      checked={isSelected}
                                      onChange={() => {}}
                                      className="sr-only"
                                    />
                                    <span
                                      className={`w-6 h-6 rounded-lg border flex items-center justify-center font-bold uppercase shrink-0 ${
                                        isSelected
                                          ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                          : 'bg-[var(--bg-surface)] text-[var(--fg-muted)] border-[var(--border-subtle)]'
                                      }`}
                                    >
                                      {letters[oIdx] || '•'}
                                    </span>
                                    <div className="min-w-0">
                                      <span className="text-sm font-semibold text-[var(--fg-primary)] block">
                                        {opt.label}
                                      </span>
                                      {opt.pack && compendium.packs[opt.pack] && (
                                        <span className="text-[11px] font-normal text-[var(--fg-muted)] block mt-0.5 leading-snug">
                                          Состав:{' '}
                                          {compendium.packs[opt.pack].items
                                            .map((pi) => (pi.qty > 1 ? `${pi.nameRu} ×${pi.qty}` : pi.nameRu))
                                            .join(', ')}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {opt.slotPool && slotOpts.length > 0 && (
                                    <select
                                      value={wizardDraft.loadoutSlotValues[slotKey] || opt.slotDefault || slotOpts[0].value}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={(e) =>
                                        updateWizardDraft({
                                          loadoutOptionIds: { ...wizardDraft.loadoutOptionIds, [group.id]: opt.id },
                                          loadoutSlotValues: {
                                            ...wizardDraft.loadoutSlotValues,
                                            [slotKey]: e.target.value
                                          }
                                        })
                                      }
                                      className="px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--fg-primary)]"
                                    >
                                      {slotOpts.map((so) => (
                                        <option key={so.value} value={so.value}>
                                          ✔ {so.label}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}

                      {/* "Плюс всегда:" Donor Block + Background Gear (Tool picked on Step 5 flows in cleanly without a duplicate dropdown!) */}
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 text-xs space-y-2">
                      <div className="font-bold text-[var(--fg-primary)]">
                        Плюс автоматически от класса и предыстории:
                      </div>
                      <p className="text-[var(--fg-secondary)] leading-relaxed">
                        {[
                          ...selectedClass.fixedLoadout.weapons.map(
                            (w) =>
                              `${compendium.weapons.find((x) => x.slug === w.slug)?.nameRu || w.slug}${w.qty > 1 ? ` ×${w.qty}` : ''}`
                          ),
                          ...selectedClass.fixedLoadout.armor.map(
                            (a) => `${compendium.armor.find((x) => x.slug === a)?.nameRu || a} доспех`
                          ),
                          ...(selectedClass.fixedLoadout.shield ? ['Щит (+2 КД)'] : []),
                          ...selectedClass.fixedLoadout.items.map((i) => i.nameRu),
                          ...selectedBg.equipmentItems,
                          ...(selectedBg.equipmentChoicePool
                            ? [
                                wizardDraft.chosenBgEquipItem ||
                                  wizardDraft.chosenBgTool ||
                                  compendium.pools[selectedBg.equipmentChoicePool]?.[0] ||
                                  ''
                              ].filter(Boolean)
                            : []),
                          `${selectedBg.startingGold} ЗМ в кошель`
                        ].join(' · ')}
                      </p>
                    </div>
                  </div>
                ) : (
                  /* STARTING GOLD SHOP ("ЗАКУП НА ЗОЛОТО") */
                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] overflow-hidden text-xs">
                    {/* Top Gold Budget & Purse Bar */}
                    <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[var(--fg-primary)]">Бюджет (ЗМ):</span>
                        <input
                          type="number"
                          min={0}
                          max={50000}
                          aria-label="Бюджет золота в ЗМ"
                          value={wizardDraft.goldBudgetGp}
                          onChange={(e) => {
                            setGoldRollInfo(null);
                            updateWizardDraft({ goldBudgetGp: Math.max(0, Number(e.target.value) || 0) });
                          }}
                          className="w-24 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] font-extrabold text-sm tabular focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const r = rollStartingGoldGp(selectedClass.slug);
                            setGoldRollInfo(`[${r.rolls.join(' + ')}] = ${r.totalGp} ЗМ`);
                            updateWizardDraft({ goldBudgetGp: r.totalGp });
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] hover:border-[var(--fg-primary)] font-bold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Icon name="dice" className="w-3.5 h-3.5" />
                          Бросить ({goldSpec.formulaRu})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGoldRollInfo(null);
                            updateWizardDraft({ goldBudgetGp: goldSpec.avgGp });
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer tabular"
                        >
                          Среднее {goldSpec.avgGp} ЗМ
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGoldRollInfo(null);
                            updateWizardDraft({ goldBudgetGp: 25 });
                          }}
                          className="px-2 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-semibold cursor-pointer tabular"
                        >
                          25 ЗМ
                        </button>
                        {goldRollInfo && (
                          <span className="text-[11px] font-semibold text-[var(--fg-secondary)] tabular">
                            Бросок: {goldRollInfo}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 tabular">
                        <span className="text-[var(--fg-secondary)]">
                          Потрачено: <strong className="text-[var(--fg-primary)]">{formatCpRu(spentCp)}</strong>
                        </span>
                        <span
                          className={`px-3 py-1 rounded-lg font-extrabold text-sm ${
                            remainingCp < 0
                              ? 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                              : 'bg-[var(--status-hp-soft)] text-[var(--status-hp)]'
                          }`}
                        >
                          Остаток: {formatCpRu(remainingCp)}
                        </span>
                        {Object.keys(wizardDraft.shopCart || {}).length > 0 && (
                          <button
                            type="button"
                            onClick={() => updateWizardDraft({ shopCart: {} })}
                            className="text-[var(--status-danger)] font-bold hover:underline cursor-pointer"
                          >
                            Очистить
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Search & Category Tabs */}
                    <div className="p-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center gap-3">
                      <input
                        type="search"
                        aria-label="Поиск товара в лавке"
                        value={shopSearch}
                        onChange={(e) => setShopSearch(e.target.value)}
                        placeholder="Поиск по всей лавке (длинный лук, проклёпанный, щит, факел, зелье...)"
                        className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-xs focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            ['weapons', `Оружие (${weaponRows.length})`],
                            ['armor', `Доспехи (${armorRows.length})`],
                            ['packs', `Наборы (${packRows.length})`],
                            ['tools', `Инструменты (${toolRows.length})`],
                            ['equip', `Вещи (${equipRows.length})`]
                          ] as const
                        ).map(([catId, lbl]) => {
                          const active = !q && shopCategory === catId;
                          return (
                            <button
                              key={catId}
                              type="button"
                              onClick={() => {
                                setShopSearch('');
                                setShopCategory(catId);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                                active
                                  ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                  : 'bg-[var(--bg-canvas)] text-[var(--fg-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              {lbl}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Shop Items Grid */}
                    <div className="max-h-[420px] overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {activePool.map((row) => {
                        const qty = (wizardDraft.shopCart || {})[row.key] || 0;
                        const canAffordMore = row.costCp <= remainingCp;
                        return (
                          <div
                            key={row.key}
                            className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                              qty > 0
                                ? 'bg-[var(--bg-elevated)] border-[var(--fg-primary)]'
                                : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-sm text-[var(--fg-primary)] truncate">
                                  {row.nameRu}
                                </span>
                                {row.proficient && (
                                  <span className="px-1.5 py-0.2 rounded bg-[var(--status-hp-soft)] text-[var(--status-hp)] text-[10px] font-bold shrink-0">
                                    влад.
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--fg-muted)] truncate">{row.subRu}</div>
                            </div>

                            <div className="text-right shrink-0 tabular mr-1">
                              <div className="font-extrabold text-xs text-[var(--fg-primary)]">{row.costLabel}</div>
                              <div className="text-[10px] text-[var(--fg-muted)]">
                                {row.weightLb > 0 ? `${row.weightLb} фнт` : '—'}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0 tabular">
                              {qty > 0 && (
                                <>
                                  <button
                                    type="button"
                                    aria-label={`Уменьшить ${row.nameRu}`}
                                    onClick={() => setCartQty(row.key, qty - 1)}
                                    className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] font-bold cursor-pointer"
                                  >
                                    −
                                  </button>
                                  <span className="w-6 text-center font-extrabold text-sm">{qty}</span>
                                </>
                              )}
                              <button
                                type="button"
                                disabled={!canAffordMore}
                                aria-label={`Купить ${row.nameRu}`}
                                title={canAffordMore ? `Купить (${row.costLabel})` : 'Недостаточно золота в бюджете'}
                                onClick={() => setCartQty(row.key, qty + 1)}
                                className={`h-7 px-2.5 rounded-lg border font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                                  qty > 0
                                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                    : 'bg-[var(--bg-surface)] text-[var(--fg-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
                                }`}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* EXPANDED SYSTEM: Full Live Unpacked Backpack & Ready Weapon Attacks */}
                <div className="rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] p-4 text-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
                    <span className="inline-flex items-center gap-2 font-bold text-sm text-[var(--fg-primary)]">
                      <Icon name="pack" className="w-4 h-4 text-[var(--fg-secondary)] shrink-0" />
                      <span>
                        Автоматически распакованный рюкзак ({livePreview.inventory.length} предм.) и готовые атаки
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold tabular text-[var(--fg-secondary)]">
                      <Icon name="shield" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                      <span>
                        <strong className="text-[var(--fg-primary)]">КД {previewAc.total}</strong> · Вес{' '}
                        {totalWeight.toFixed(1)} фнт. · Кошель: {livePreview.coins.gp} ЗМ
                        {livePreview.coins.sp > 0 ? ` ${livePreview.coins.sp} СМ` : ''}
                        {livePreview.coins.cp > 0 ? ` ${livePreview.coins.cp} ММ` : ''}
                      </span>
                    </span>
                  </div>

                  {livePreview.attacks.length > 0 && (
                    <div className="flex flex-wrap gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
                      {livePreview.attacks.map((atk) => {
                        const mod = abilityMod(livePreview.abilities[atk.ability]);
                        const styleB = computeWeaponStyleBonuses(livePreview, atk, compendium);
                        const hit = mod + (atk.proficient ? pb : 0) + styleB.hitBonus;
                        const dmgMod = mod + styleB.dmgBonus;
                        return (
                          <span
                            key={atk.id}
                            className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] font-semibold tabular"
                          >
                            {atk.nameRu}: {formatSigned(hit)} к попаданию · {atk.damageDice}
                            {dmgMod !== 0 ? formatSigned(dmgMod) : ''} {atk.damageType}
                            {styleB.styleTag ? ` (${styleB.styleTag})` : ''}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {livePreview.inventory.length === 0 ? (
                    <p className="text-[var(--fg-muted)] py-2">
                      Корзина пока пуста — наберите оружие, доспех и снаряжение выше.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-1">
                      {livePreview.inventory.map((it) => (
                        <div
                          key={it.id}
                          className="py-1 flex items-center justify-between border-b border-[var(--border-subtle)]/50"
                        >
                          <span className="text-[var(--fg-primary)] truncate">
                            {it.nameRu} {it.qty > 1 ? `×${it.qty}` : ''}
                          </span>
                          <span className="text-[var(--fg-muted)] tabular shrink-0 ml-2">
                            {it.weightLb > 0 ? `${(it.weightLb * it.qty).toFixed(1)} фнт` : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          })()}

          {/* =================================================================
              STEP 7: ЗАКЛИНАНИЯ (Dynamic Multi-Circle Spells for Levels 1–20!)
          ================================================================= */}
          {currentStepId === 'spells' && (() => {
            const spellLim = computeSpellLimitsForLevel(
              selectedClass,
              activeSubclass?.slug || null,
              startingLevel,
              livePreview.abilities
            );

            if (!spellLim.canCast) {
              return (
                <section className="space-y-5">
                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-8 text-center space-y-2">
                    <h2 className="text-lg font-bold text-[var(--fg-primary)]">
                      Класс «{selectedClass.nameRu}» не использует заклинания на 1-м уровне
                    </h2>
                    <p className="text-xs text-[var(--fg-secondary)] max-w-xl mx-auto">
                      Если ваш класс или архетип получает магию на 2–3 уровне (Следопыт, Паладин, Мистический рыцарь, Мистический ловкач), выбор заклинаний откроется прямо в окне повышения уровня на готовом листе героя.
                    </p>
                  </div>
                </section>
              );
            }

            const effectiveCircleFilter =
              spellCircleFilter !== 'all' && spellCircleFilter > spellLim.maxSpellLevel
                ? 'all'
                : spellCircleFilter;

            const cantripList = spells.filter((sp) => {
              if (sp.level !== 0) return false;
              if (!sp.classes.includes(spellLim.spellListClass)) return false;
              if (spellSearch && !sp.nameRu.toLowerCase().includes(spellSearch.toLowerCase())) return false;
              if (spellTagFilter === 'damage' && !sp.damageFormula) return false;
              if (spellTagFilter === 'conc' && !sp.concentration) return false;
              if (spellTagFilter === 'ritual' && !sp.ritual) return false;
              if (spellTagFilter === 'fast' && sp.actionType !== 'bonus' && sp.actionType !== 'reaction') return false;
              return true;
            });

            const leveledList = spells.filter((sp) => {
              if (sp.level < 1 || sp.level > spellLim.maxSpellLevel) return false;
              if (effectiveCircleFilter !== 'all' && sp.level !== effectiveCircleFilter) return false;
              if (!sp.classes.includes(spellLim.spellListClass)) return false;
              if (spellSearch && !sp.nameRu.toLowerCase().includes(spellSearch.toLowerCase())) return false;
              if (spellTagFilter === 'damage' && !sp.damageFormula) return false;
              if (spellTagFilter === 'conc' && !sp.concentration) return false;
              if (spellTagFilter === 'ritual' && !sp.ritual) return false;
              if (spellTagFilter === 'fast' && sp.actionType !== 'bonus' && sp.actionType !== 'reaction') return false;
              return true;
            });

            const toggleCantrip = (slug: string) => {
              const curr = wizardDraft.selectedCantrips;
              const next = curr.includes(slug)
                ? curr.filter((s) => s !== slug)
                : curr.length < spellLim.cantripLimit
                  ? [...curr, slug]
                  : curr;
              updateWizardDraft({ selectedCantrips: next });
            };

            const toggleSpell = (slug: string) => {
              const curr = wizardDraft.selectedSpells;
              const next = curr.includes(slug)
                ? curr.filter((s) => s !== slug)
                : curr.length < spellLim.spellLimit
                  ? [...curr, slug]
                  : curr;
              updateWizardDraft({ selectedSpells: next });
            };

            return (
              <section className="space-y-5">
                <div>
                  <h1 className="text-2xl sm:text-[26px] font-extrabold font-display text-[var(--fg-primary)]">Заклинания</h1>
                  <p className="text-xs text-[var(--fg-secondary)] mt-0.5">
                    {spellLim.modeLabelRu}. Нажмите <strong>«+»</strong> для выбора, а по названию — чтобы прочитать описание внизу.
                  </p>
                </div>

                {/* Search + Tag & Circle Filters */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="search"
                      value={spellSearch}
                      onChange={(e) => setSpellSearch(e.target.value)}
                      placeholder="Быстрый поиск заклинания..."
                      className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs focus:outline-none"
                    />
                    {(
                      [
                        ['all', 'Все'],
                        ['damage', 'С уроном'],
                        ['fast', 'Бонус / Реакция'],
                        ['conc', 'Концентрация'],
                        ['ritual', 'Ритуал']
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSpellTagFilter(id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                          spellTagFilter === id
                            ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                            : 'bg-[var(--bg-surface)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {spellLim.maxSpellLevel > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-[var(--fg-muted)] font-semibold mr-1">Круг заклинаний:</span>
                      <button
                        type="button"
                        onClick={() => setSpellCircleFilter('all')}
                        className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                          effectiveCircleFilter === 'all'
                            ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                            : 'bg-[var(--bg-surface)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        Все (1–{spellLim.maxSpellLevel})
                      </button>
                      {Array.from({ length: spellLim.maxSpellLevel }, (_, i) => i + 1).map((cLvl) => (
                        <button
                          key={cLvl}
                          type="button"
                          onClick={() => setSpellCircleFilter(cLvl)}
                          className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer tabular ${
                            effectiveCircleFilter === cLvl
                              ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                              : 'bg-[var(--bg-surface)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                          }`}
                        >
                          {cLvl} круг
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Cantrips & Leveled Spells Columns */}
                <div
                  className={`grid grid-cols-1 ${
                    spellLim.cantripLimit > 0 ? 'md:grid-cols-2' : ''
                  } gap-4 items-start`}
                >
                  {spellLim.cantripLimit > 0 && (
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 text-xs">
                      <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[var(--border-subtle)]">
                        <span className="font-bold text-sm text-[var(--fg-primary)]">Заговоры (0 круг)</span>
                        <span className="font-bold tabular text-[var(--fg-secondary)]">
                          {wizardDraft.selectedCantrips.length} / {spellLim.cantripLimit}
                        </span>
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]/70 pr-1">
                        {cantripList.map((sp) => {
                          const added = wizardDraft.selectedCantrips.includes(sp.slug);
                          const previewing = bottomSpellPreview?.slug === sp.slug;
                          const spDmgType = resolveSpellDamageType(sp);
                          const spElemStyle = resolveElementRowStyle(spDmgType);
                          return (
                            <div
                              key={sp.slug}
                              style={spElemStyle}
                              className={`py-2 px-1.5 rounded-lg flex items-center justify-between gap-2 ${
                                spElemStyle ? 'elem-row-grad' : ''
                              } ${
                                previewing ? 'bg-[var(--bg-elevated)]' : ''
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setBottomSpellPreview(sp)}
                                className="text-left min-w-0 flex-1 cursor-pointer"
                              >
                                <div className="font-bold text-[15px] text-[var(--fg-primary)] truncate">{sp.nameRu}</div>
                                <div className="text-xs text-[var(--fg-muted)] truncate flex items-center gap-1">
                                  <span className="truncate">
                                    {sp.schoolRu} · {sp.castingTime.split(',')[0]}
                                  </span>
                                  {sp.damageFormula && (
                                    <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-[var(--fg-secondary)]">
                                      · <DamageTypeIcon type={spDmgType} className="w-3 h-3" /> {sp.damageFormula}
                                    </span>
                                  )}
                                  {sp.concentration ? <span className="shrink-0">· Конц.</span> : null}
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={() => toggleCantrip(sp.slug)}
                                aria-label={added ? `Убрать ${sp.nameRu}` : `Быстро добавить ${sp.nameRu}`}
                                className={`w-8 h-8 rounded-xl border flex items-center justify-center font-bold text-sm shrink-0 cursor-pointer ${
                                  added
                                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                    : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--fg-primary)] border-[var(--border-strong)]'
                                }`}
                              >
                                {added ? '✓' : '+'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 text-xs">
                    <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-[var(--border-subtle)]">
                      <span className="font-bold text-sm text-[var(--fg-primary)]">
                        {effectiveCircleFilter === 'all'
                          ? spellLim.maxSpellLevel === 1
                            ? 'Заклинания 1 круга'
                            : `Заклинания 1–${spellLim.maxSpellLevel} кругов`
                          : `Заклинания ${effectiveCircleFilter} круга`}
                      </span>
                      <span className="font-bold tabular text-[var(--fg-secondary)]">
                        {wizardDraft.selectedSpells.length} / {spellLim.spellLimit}
                      </span>
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]/70 pr-1">
                      {leveledList.map((sp) => {
                        const added = wizardDraft.selectedSpells.includes(sp.slug);
                        const previewing = bottomSpellPreview?.slug === sp.slug;
                        const spDmgType = resolveSpellDamageType(sp);
                        const spElemStyle = resolveElementRowStyle(spDmgType);
                        return (
                          <div
                            key={sp.slug}
                            style={spElemStyle}
                            className={`py-2 px-1.5 rounded-lg flex items-center justify-between gap-2 ${
                              spElemStyle ? 'elem-row-grad' : ''
                            } ${
                              previewing ? 'bg-[var(--bg-elevated)]' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setBottomSpellPreview(sp)}
                              className="text-left min-w-0 flex-1 cursor-pointer"
                            >
                              <div className="flex items-center gap-1.5">
                                {spellLim.maxSpellLevel > 1 && (
                                  <span className="px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] font-bold tabular shrink-0">
                                    {sp.level} кр.
                                  </span>
                                )}
                                <span className="font-bold text-[15px] text-[var(--fg-primary)] truncate">
                                  {sp.nameRu}
                                </span>
                              </div>
                              <div className="text-xs text-[var(--fg-muted)] truncate mt-0.5 flex items-center gap-1">
                                <span className="truncate">
                                  {sp.schoolRu} · {sp.castingTime.split(',')[0]}
                                </span>
                                {sp.damageFormula && (
                                  <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-[var(--fg-secondary)]">
                                    · <DamageTypeIcon type={spDmgType} className="w-3 h-3" /> {sp.damageFormula}
                                  </span>
                                )}
                                {sp.concentration ? <span className="shrink-0">· Конц.</span> : null}
                                {sp.ritual ? <span className="shrink-0">· Ритуал</span> : null}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleSpell(sp.slug)}
                              aria-label={added ? `Убрать ${sp.nameRu}` : `Быстро добавить ${sp.nameRu}`}
                              className={`w-8 h-8 rounded-xl border flex items-center justify-center font-bold text-sm shrink-0 cursor-pointer ${
                                added
                                  ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                                  : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--fg-primary)] border-[var(--border-strong)]'
                              }`}
                            >
                              {added ? '✓' : '+'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Calm Bottom Spell Description Panel */}
                <div className="rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] p-4 text-xs">
                  {bottomSpellPreview ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                        <h3 className="text-base font-bold text-[var(--fg-primary)]">
                          {bottomSpellPreview.nameRu}{' '}
                          <span className="font-normal text-[var(--fg-muted)]">
                            ({bottomSpellPreview.level === 0 ? 'Заговор' : `${bottomSpellPreview.level} круг`} ·{' '}
                            {bottomSpellPreview.schoolRu} · {bottomSpellPreview.source})
                          </span>
                        </h3>
                        <span className="text-[var(--fg-secondary)]">
                          {bottomSpellPreview.castingTime} · {bottomSpellPreview.range} · {bottomSpellPreview.duration}
                        </span>
                      </div>
                      <p className="text-[var(--fg-secondary)] leading-relaxed whitespace-pre-line">
                        {bottomSpellPreview.description}
                      </p>
                    </div>
                  ) : (
                    <p className="text-[var(--fg-muted)] text-center py-2">
                      Нажмите на название любого заклинания выше, чтобы прочитать его полное описание здесь внизу.
                    </p>
                  )}
                </div>
              </section>
            );
          })()}

          {/* =================================================================
              STEP 8: МИРОВОЗЗРЕНИЕ (Recommended from Race + Class + Background + Explanations!)
          ================================================================= */}
          {currentStepId === 'alignment' && (
            <section className="space-y-5">
              <div>
                <h1 className="text-2xl sm:text-[26px] font-extrabold font-display text-[var(--fg-primary)]">Мировоззрение и моральный компас</h1>
                <p className="text-xs text-[var(--fg-secondary)] mt-0.5">
                  Подсветили наиболее органичные варианты исходя из вашей связки «{selectedSubrace ? selectedSubrace.nameRu : selectedRace.nameRu} + {selectedClass.nameRu}{activeSubclass ? ` (${activeSubclass.nameRu})` : ''} + {selectedBg.nameRu}».
                </p>
              </div>

              {/* Personalized Synergy Breakdown */}
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 space-y-2 text-xs">
                <div className="font-bold text-sm text-[var(--fg-primary)]">Почему рекомендуются эти варианты:</div>
                {alignmentRec.reasons.map((r, idx) => (
                  <div key={idx} className="leading-relaxed">
                    <strong className="text-[var(--fg-primary)]">{r.source}: </strong>
                    <span className="text-[var(--fg-secondary)]">{r.text}</span>
                  </div>
                ))}
              </div>

              {/* 3x3 Canonical Alignment Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ALIGNMENTS_3X3.map((al) => {
                  const selected = wizardDraft.alignment === al.code;
                  const isRec = alignmentRec.recommendedCodes.includes(al.code);
                  const isTopRec = alignmentRec.recommendedCodes[0] === al.code;

                  return (
                    <button
                      key={al.code}
                      type="button"
                      onClick={() => updateWizardDraft({ alignment: al.code })}
                      className={`p-4 rounded-2xl border text-left flex flex-col justify-between gap-2 ${
                        selected
                          ? 'bg-[var(--bg-elevated)] border-2 border-[var(--fg-primary)] shadow-xs'
                          : isRec
                            ? 'bg-[var(--bg-surface)] border-[var(--border-strong)]'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[var(--fg-primary)]">{al.nameRu}</span>
                          {isRec && (
                            <span className="px-2 py-0.5 rounded bg-[var(--status-hp-soft)] text-[var(--status-hp)] text-[10px] font-bold shrink-0">
                              {isTopRec ? 'Лучший выбор' : 'Подходит'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--fg-muted)] mt-0.5">{al.axisRu}</div>
                      </div>
                      <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">{al.descRu}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* =================================================================
              STEP 9: ЛИЧНОСТЬ ИЗ ПРЕДЫСТОРИИ (Traits, Ideals, Bonds, Flaws with Source Attribution!)
          ================================================================= */}
          {currentStepId === 'personality' && (
            <section className="space-y-5">
              {(() => {
                const pers = selectedBg.personalization;
                const srcLabel = pers?.sourceLabel || `Предыстория «${selectedBg.nameRu}» (${selectedBg.source})`;

                const randomizeFromBg = () => {
                  if (!pers) return;
                  const pick = (arr: string[]) => (arr.length ? arr[Math.floor(Math.random() * arr.length)] : '');
                  updateWizardDraft({
                    personality: pick(pers.traits),
                    ideals: pick(pers.ideals),
                    bonds: pick(pers.bonds),
                    flaws: pick(pers.flaws),
                    personalitySource: srcLabel
                  });
                };

                const clearAllForLater = () => {
                  updateWizardDraft({
                    personality: '',
                    ideals: '',
                    bonds: '',
                    flaws: '',
                    personalitySource: srcLabel
                  });
                };

                const blocks = [
                  {
                    field: 'personality' as const,
                    title: 'Черты характера',
                    options: pers?.traits || []
                  },
                  {
                    field: 'ideals' as const,
                    title: 'Идеалы',
                    options: pers?.ideals || []
                  },
                  {
                    field: 'bonds' as const,
                    title: 'Привязанности',
                    options: pers?.bonds || []
                  },
                  {
                    field: 'flaws' as const,
                    title: 'Слабости',
                    options: pers?.flaws || []
                  }
                ];

                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h1 className="text-xl font-bold text-[var(--fg-primary)]">
                          Характер, идеалы, привязанности и слабости
                        </h1>
                        <p className="text-xs text-[var(--fg-secondary)] mt-0.5">
                          Готовые заготовки из предыстории (источник: <strong>{srcLabel}</strong>), свой текст или <strong>«Заполню позже»</strong> — пустые поля всегда можно дописать уже на готовом листе персонажа.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={clearAllForLater}
                          className="btn-chamfer btn-chamfer-sm text-xs"
                          title="Оставить все 4 блока пустыми и заполнить их позже прямо на листе персонажа"
                        >
                          Заполню позже (очистить всё)
                        </button>
                        <button type="button" onClick={randomizeFromBg} className="btn-chamfer btn-chamfer-sm text-xs">
                          <Icon name="dice" className="w-3.5 h-3.5" />
                          Случайный набор из предыстории
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {blocks.map((blk) => {
                        const currentVal = wizardDraft[blk.field];
                        const isPresetPicked = blk.options.includes(currentVal);
                        const isCustomOrLater = !isPresetPicked;
                        const inputId = `wizard-pers-${blk.field}`;
                        return (
                          <div
                            key={blk.field}
                            className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 space-y-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-[var(--fg-primary)]">{blk.title}</span>
                              {isCustomOrLater && (
                                <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-muted)]">
                                  {currentVal.trim().length === 0 ? 'Заполню на листе' : 'Свой вариант'}
                                </span>
                              )}
                            </div>

                            {/* Clickable Preset Chips from Background Table + Concise "Свой вариант / заполню позже" Card */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {blk.options.map((optText, oIdx) => {
                                const active = currentVal === optText;
                                return (
                                  <button
                                    key={oIdx}
                                    type="button"
                                    onClick={() =>
                                      updateWizardDraft({
                                        [blk.field]: optText,
                                        personalitySource: srcLabel
                                      })
                                    }
                                    className={`p-2.5 rounded-xl border text-left leading-snug cursor-pointer ${
                                      active
                                        ? 'bg-[var(--bg-elevated)] border-2 border-[var(--fg-primary)] font-semibold text-[var(--fg-primary)]'
                                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--fg-secondary)]'
                                    }`}
                                  >
                                    {optText}
                                  </button>
                                );
                              })}

                              <button
                                type="button"
                                onClick={() => {
                                  if (isPresetPicked) {
                                    updateWizardDraft({ [blk.field]: '' });
                                  }
                                  setTimeout(() => {
                                    const el = document.getElementById(inputId) as HTMLTextAreaElement | null;
                                    el?.focus();
                                  }, 0);
                                }}
                                className={`p-2.5 rounded-xl border text-left leading-snug cursor-pointer flex items-center ${
                                  isCustomOrLater
                                    ? 'bg-[var(--bg-elevated)] border-2 border-[var(--fg-primary)] font-bold text-[var(--fg-primary)]'
                                    : 'bg-[var(--bg-canvas)] border-dashed border-[var(--border-strong)] hover:border-[var(--fg-primary)] font-semibold text-[var(--fg-secondary)]'
                                }`}
                              >
                                Свой вариант / заполню позже
                              </button>
                            </div>

                            <textarea
                              id={inputId}
                              rows={2}
                              value={currentVal}
                              onChange={(e) => updateWizardDraft({ [blk.field]: e.target.value })}
                              placeholder={`Впишите свой текст или оставьте пустым — заполните позже на листе...`}
                              className="w-full p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none text-[var(--fg-primary)]"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </section>
          )}

          {/* =================================================================
              STEP 10: ИМЯ, ФОТО ГЕРОЯ И ВНЕШНОСТЬ (Skippable optional appearance!)
          ================================================================= */}
          {currentStepId === 'identity' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-[var(--fg-primary)]">Имя, портрет и внешность героя</h1>
                <button
                  type="button"
                  onClick={() => {
                    const gen = generateRaceNameAndAppearance(selectedRace.slug);
                    updateWizardDraft({
                      name: wizardDraft.name || gen.name,
                      appearance: gen.appearance
                    });
                  }}
                  className="btn-chamfer btn-chamfer-sm text-xs"
                >
                  <Icon name="dice" className="w-3.5 h-3.5" />
                  Заполнить под расу
                </button>
              </div>

              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-5 space-y-5 text-xs">
                {/* Portrait Photo Upload + Crest Fallback */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-5 border-b border-[var(--border-subtle)]">
                  <PortraitCrest
                    crest={wizardDraft.portraitCrest}
                    portraitDataUrl={wizardDraft.portraitDataUrl}
                    alt="Портрет героя"
                    className="w-24 h-24 rounded-2xl"
                  />

                  <div className="space-y-2.5">
                    <div className="font-bold text-sm text-[var(--fg-primary)]">Фото или арт персонажа</div>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await resizeImageToDataUrl(file);
                        updateWizardDraft({ portraitDataUrl: dataUrl });
                      }}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="btn-chamfer btn-chamfer-sm text-xs"
                      >
                        <Icon name="upload" className="w-3.5 h-3.5" />
                        Загрузить картинку
                      </button>
                      {wizardDraft.portraitDataUrl && (
                        <button
                          type="button"
                          onClick={() => updateWizardDraft({ portraitDataUrl: null })}
                          className="btn-chamfer btn-chamfer-sm btn-chamfer-danger text-xs"
                        >
                          Убрать фото
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="text-[var(--fg-muted)] mr-1">Или эмблема:</span>
                      {CREST_LIST.map((cr) => (
                        <button
                          key={cr}
                          type="button"
                          onClick={() => updateWizardDraft({ portraitCrest: cr, portraitDataUrl: null })}
                          className={`p-1 rounded-xl border ${
                            !wizardDraft.portraitDataUrl && wizardDraft.portraitCrest === cr
                              ? 'border-2 border-[var(--fg-primary)] bg-[var(--bg-elevated)]'
                              : 'border-[var(--border-subtle)]'
                          }`}
                        >
                          <PortraitCrest crest={cr} className="w-7 h-7" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Character Name & Player Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-[var(--fg-primary)] mb-1">Имя персонажа</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={wizardDraft.name}
                        onChange={(e) => updateWizardDraft({ name: e.target.value })}
                        placeholder={`${selectedRace.nameRu} ${selectedClass.nameRu}`}
                        className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-sm font-semibold focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateWizardDraft({ name: generateRaceNameAndAppearance(selectedRace.slug).name })
                        }
                        title="Сгенерировать имя"
                        className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)]"
                      >
                        <Icon name="dice" className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--fg-primary)] mb-1">Имя игрока</label>
                    <input
                      type="text"
                      value={wizardDraft.playerName}
                      onChange={(e) => updateWizardDraft({ playerName: e.target.value })}
                      placeholder="Ваше имя за столом"
                      className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-sm focus:outline-none"
                    />
                  </div>
                </div>

                {/* Optional Appearance Grid (Возраст, Рост, Вес, Глаза, Кожа, Волосы) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-[var(--fg-primary)]">Внешность</span>
                    {Object.values(wizardDraft.appearance).some((v) => v.trim().length > 0) ? (
                      <button
                        type="button"
                        onClick={() =>
                          updateWizardDraft({
                            appearance: { age: '', height: '', weight: '', eyes: '', skin: '', hair: '' }
                          })
                        }
                        className="text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] underline cursor-pointer"
                      >
                        Очистить внешность
                      </button>
                    ) : (
                      <span className="text-[var(--fg-muted)]">Необязательно</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {(
                      [
                        ['age', 'Возраст', 'Напр. 27 лет'],
                        ['height', 'Рост', 'Напр. 176 см'],
                        ['weight', 'Вес', 'Напр. 70 кг'],
                        ['eyes', 'Глаза', 'Напр. Зелёные'],
                        ['skin', 'Кожа', 'Напр. Смуглая'],
                        ['hair', 'Волосы', 'Напр. Тёмно-русые']
                      ] as const
                    ).map(([key, label, ph]) => (
                      <label key={key} className="block">
                        <span className="text-[var(--fg-muted)] block mb-1">{label}</span>
                        <input
                          type="text"
                          value={wizardDraft.appearance[key]}
                          onChange={(e) =>
                            updateWizardDraft({
                              appearance: { ...wizardDraft.appearance, [key]: e.target.value }
                            })
                          }
                          placeholder={ph}
                          className="w-full px-3 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[var(--fg-primary)] mb-1">
                    Краткая история героя
                  </label>
                  <textarea
                    rows={2}
                    value={wizardDraft.backstory}
                    onChange={(e) => updateWizardDraft({ backstory: e.target.value })}
                    placeholder="Откуда родом герой, как получил свой первый шрам или почему отправился в дорогу..."
                    className="w-full p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>
              </div>
            </section>
          )}

          </div>

          {/* =================================================================
              STICKY PINNED BOTTOM BAR
              - Mobile (< lg): Compact single-row bar with large prominent "Далее" in the right corner!
              - Desktop (lg+): 100% untouched classic footer!
          ================================================================= */}
          <footer className="sticky bottom-0 z-20 py-2.5 lg:py-3 px-3 sm:px-4 -mx-3 sm:-mx-5 lg:mx-0 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-t border-[var(--border-strong)]">
            {/* MOBILE FOOTER (< lg) */}
            <div className="lg:hidden space-y-1.5">
              {!currentStepCheck.ok && currentStepCheck.reason && (
                <div className="text-[11px] font-semibold text-[var(--fg-secondary)] truncate">
                  Нужно выбрать: <span className="text-[var(--fg-primary)] font-bold">{currentStepCheck.reason}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 shrink-0">
                  {safeStep === 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        wizardDraft.editingHeroId
                          ? openCharacterSheet(wizardDraft.editingHeroId)
                          : setView('library')
                      }
                      className="btn-chamfer btn-chamfer-sm text-xs min-h-[40px]"
                    >
                      {wizardDraft.editingHeroId ? '← К листу' : 'Отмена'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setWizardStep(prevActiveStepIdx)}
                      className="btn-chamfer btn-chamfer-sm text-xs min-h-[40px]"
                    >
                      <Icon name="chevron-left" className="w-4 h-4" />
                      Назад
                    </button>
                  )}
                  {wizardDraft.editingHeroId ? (
                    safeStep < WIZARD_STEPS.length - 1 && (
                      <button
                        type="button"
                        onClick={() => handleFinish(false)}
                        className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs min-h-[40px] font-bold"
                      >
                        <Icon name="check" className="w-3.5 h-3.5" />
                        Сохранить
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={handleQuickFillAll}
                      aria-label="Случайный герой"
                      title="Случайный герой"
                      className="btn-chamfer btn-chamfer-sm text-xs min-h-[40px] !px-2.5"
                    >
                      <Icon name="dice" className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {safeStep < WIZARD_STEPS.length - 1 ? (
                  <button
                    type="button"
                    disabled={!currentStepCheck.ok}
                    onClick={handleGoNextStep}
                    className={`btn-chamfer ml-auto min-h-[44px] !px-5 text-sm font-bold ${
                      currentStepCheck.ok
                        ? 'btn-chamfer-primary cursor-pointer'
                        : 'opacity-45 cursor-not-allowed'
                    }`}
                  >
                    Далее: {WIZARD_STEPS[nextActiveStepIdx].label}
                    <Icon name="chevron-right" className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleFinish(false)}
                    className="btn-chamfer btn-chamfer-primary ml-auto min-h-[44px] !px-5 text-sm font-bold"
                  >
                    <Icon name="check" className="w-4 h-4" />
                    {wizardDraft.editingHeroId ? 'Сохранить изменения' : 'Создать персонажа'}
                  </button>
                )}
              </div>
            </div>

            {/* DESKTOP FOOTER (lg+ — 100% Untouched!) */}
            <div className="hidden lg:flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    wizardDraft.editingHeroId
                      ? openCharacterSheet(wizardDraft.editingHeroId)
                      : setView('library')
                  }
                  className="btn-chamfer btn-chamfer-sm text-xs"
                >
                  {wizardDraft.editingHeroId ? '← Вернуться к листу' : 'Отмена'}
                </button>
                {wizardDraft.editingHeroId && (
                  <button
                    type="button"
                    onClick={() => handleFinish(false)}
                    className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
                  >
                    <Icon name="check" className="w-3.5 h-3.5" />
                    Сохранить изменения
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleQuickFillAll}
                  className="btn-chamfer btn-chamfer-sm text-xs"
                >
                  <Icon name="dice" className="w-3.5 h-3.5" />
                  Случайный герой
                </button>

                {!currentStepCheck.ok && currentStepCheck.reason && (
                  <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--fg-primary)] font-semibold">
                    Для перехода далее: {currentStepCheck.reason}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={safeStep === 0}
                  onClick={() => setWizardStep(prevActiveStepIdx)}
                  className="btn-chamfer btn-chamfer-sm text-xs disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <Icon name="chevron-left" className="w-4 h-4" />
                  Назад
                </button>

                {safeStep < WIZARD_STEPS.length - 1 ? (
                  <button
                    type="button"
                    disabled={!currentStepCheck.ok}
                    onClick={handleGoNextStep}
                    className={`btn-chamfer text-xs ${
                      currentStepCheck.ok
                        ? 'btn-chamfer-primary cursor-pointer'
                        : 'opacity-45 cursor-not-allowed'
                    }`}
                  >
                    Далее: {WIZARD_STEPS[nextActiveStepIdx].label}
                    <Icon name="chevron-right" className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleFinish(false)}
                    className="btn-chamfer btn-chamfer-primary text-xs"
                  >
                    <Icon name="check" className="w-4 h-4" />
                    {wizardDraft.editingHeroId ? 'Сохранить изменения' : 'Создать персонажа'}
                  </button>
                )}
              </div>
            </div>
          </footer>
        </div>

        {/* FAR-RIGHT CHARACTER PASSPORT / SUMMARY CARD (PC only — hidden on mobile so there is no redundant bottom card!) */}
        <aside className="hidden lg:block lg:w-[265px] xl:w-[290px] shrink-0 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 lg:sticky lg:top-18 space-y-3 text-xs">
          <div className="flex items-center gap-3 pb-3 border-b border-[var(--border-subtle)]">
            <PortraitCrest
              crest={wizardDraft.portraitCrest}
              portraitDataUrl={wizardDraft.portraitDataUrl}
              alt={wizardDraft.name || 'Новый герой'}
              className="w-11 h-11"
            />
            <div className="min-w-0">
              <div className="font-bold text-sm text-[var(--fg-primary)] truncate">
                {wizardDraft.name.trim() || 'Новый герой'}
              </div>
              <div className="text-[11px] text-[var(--fg-muted)] truncate">
                1-й уровень · Повышение на листе
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center py-2.5 border-b border-[var(--border-subtle)] tabular">
            <div className="flex flex-col items-center justify-center gap-1">
              <div className="text-xl font-extrabold leading-none text-[var(--status-hp)]">
                {pickedClass ? livePreview.maxHp : '—'}
              </div>
              <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <Icon name="heart" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                <span>Хиты</span>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center gap-1">
              <div className="text-xl font-extrabold leading-none text-[var(--fg-primary)]">
                {pickedClass ? previewAc.total : '10'}
              </div>
              <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <Icon name="shield" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                <span>КД</span>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center gap-1">
              <div className="text-xl font-extrabold leading-none text-[var(--fg-primary)]">
                {pickedRace ? (
                  <>
                    {livePreview.speed}
                    <span className="text-[10px] font-semibold text-[var(--fg-muted)] ml-0.5">фт</span>
                  </>
                ) : (
                  '—'
                )}
              </div>
              <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <Icon name="boot" className="w-3.5 h-3.5 text-[var(--fg-secondary)] shrink-0" />
                <span>Скорость</span>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 divide-y divide-[var(--border-subtle)]/60">
            <div className="pt-1 flex justify-between gap-2">
              <span className="text-[var(--fg-muted)]">1. Раса</span>
              <span className="font-semibold text-right text-[var(--fg-primary)] truncate">
                {pickedRace ? (selectedSubrace ? selectedSubrace.nameRu : pickedRace.nameRu) : '—'}
              </span>
            </div>
            <div className="pt-1.5 flex justify-between gap-2">
              <span className="text-[var(--fg-muted)]">2. Класс</span>
              <span className="font-semibold text-right text-[var(--fg-primary)] truncate">
                {pickedClass ? (
                  <>
                    {pickedClass.nameRu}
                    {activeSubclass ? ` (${activeSubclass.nameRu})` : ''}
                    {!activeSubclass && plannedSubclass && (
                      <span className="block text-[10px] font-normal text-[var(--fg-muted)] truncate">
                        план: {plannedSubclass.nameRu}
                      </span>
                    )}
                  </>
                ) : (
                  '—'
                )}
              </span>
            </div>
            <div className="pt-1.5 flex justify-between gap-2">
              <span className="text-[var(--fg-muted)]">3. Предыстория</span>
              <span className="font-semibold text-right text-[var(--fg-primary)] truncate">
                {pickedBg ? pickedBg.nameRu : '—'}
              </span>
            </div>
            <div className="pt-1.5">
              <div className="text-[var(--fg-muted)] mb-1">4. Характеристики</div>
              <div className="grid grid-cols-3 gap-1 tabular text-[11px]">
                {ABILITIES.map((a) => {
                  const sc = livePreview.abilities[a.key];
                  return (
                    <div key={a.key} className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] flex justify-between">
                      <span className="text-[var(--fg-muted)]">{a.shortRu}</span>
                      <strong className="text-[var(--fg-primary)]">{sc}</strong>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="pt-1.5 flex justify-between gap-2">
              <span className="text-[var(--fg-muted)]">5. Навыки</span>
              <span className="font-semibold tabular">{livePreview.skillProficiencies.length} влад.</span>
            </div>
            <div className="pt-1.5 flex justify-between gap-2">
              <span className="text-[var(--fg-muted)]">6. Рюкзак</span>
              <span className="font-semibold tabular">
                {livePreview.inventory.length > 0
                  ? `${livePreview.inventory.length} поз. (${totalWeight.toFixed(0)} фнт)`
                  : '—'}
              </span>
            </div>
            <div className="pt-1.5 flex justify-between gap-2">
              <span className="text-[var(--fg-muted)]">8. Мировоззрение</span>
              <span className="font-semibold text-right truncate">
                {ALIGNMENTS_3X3.find((a) => a.code === wizardDraft.alignment)?.nameRu || '—'}
              </span>
            </div>
            {(() => {
              const filledPers = [
                wizardDraft.personality,
                wizardDraft.ideals,
                wizardDraft.bonds,
                wizardDraft.flaws
              ].filter((s) => s.trim().length > 0).length;
              return (
                <div className="pt-1.5 flex justify-between gap-2">
                  <span className="text-[var(--fg-muted)]">9. Личность</span>
                  <span
                    className={`font-semibold ${
                      !pickedBg
                        ? 'text-[var(--fg-muted)]'
                        : filledPers > 0
                          ? 'text-[var(--status-hp)]'
                          : 'text-[var(--fg-secondary)]'
                    }`}
                  >
                    {!pickedBg ? '—' : filledPers > 0 ? `${filledPers} / 4 поля` : 'Позже на листе'}
                  </span>
                </div>
              );
            })()}
          </div>
        </aside>
      </div>
    </div>
  );
};
