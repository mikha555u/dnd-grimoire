import type { DamageTypeId, MonsterTemplate } from '../../types/dnd';
import type { PotionGlyphKind } from '../Icons';

export type DmPartyViewMode = 'overview' | 'inventory' | 'spells' | 'stats' | 'lore';
export type DmSidePanelTab = 'combat' | 'screen' | 'log';
export type AoeTargetMode = 'full' | 'half' | 'none';

export interface DmEncounterPreset {
  id: string;
  name: string;
  entries: { monsterSlug: string; count: number }[];
}

export interface DmSessionMeta {
  day: number;
  minutesOfDay: number; // 0..1439 (e.g. 540 = 09:00)
  torchMinutesLeft: number | null;
  scratchpad: string;
}

export interface DmNotePage {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

export interface TreasureTierSpec {
  id: 'cr0_4' | 'cr5_10' | 'cr11_16' | 'cr17_plus';
  labelRu: string;
  individual: {
    formulaRu: string;
    avgGp: number;
    avgSp: number;
    avgCp: number;
  };
  hoard: {
    formulaRu: string;
    avgGp: number;
    avgSp: number;
    avgCp: number;
    gemsArtRu: string;
    magicRu: string;
  };
  quickLootRu: string[];
}

export const GEM_ART_VALUES = [10, 25, 50, 100, 250, 500, 1000, 5000] as const;

export const MARKER_COLORS: { id: string; labelRu: string; hex: string }[] = [
  { id: 'crimson', labelRu: 'Красный', hex: '#D94444' },
  { id: 'cobalt', labelRu: 'Синий', hex: '#4B8BF5' },
  { id: 'amber', labelRu: 'Янтарный', hex: '#E5A129' },
  { id: 'emerald', labelRu: 'Зелёный', hex: '#34B37E' },
  { id: 'violet', labelRu: 'Фиолетовый', hex: '#A56EFF' },
  { id: 'cyan', labelRu: 'Бирюзовый', hex: '#2EBAC6' },
  { id: 'silver', labelRu: 'Белый', hex: '#D4D8DF' }
];

export interface CombatantEntry {
  id: string;
  kind: 'hero' | 'enemy' | 'ally';
  heroId?: string;
  monsterSlug?: string;
  markerColor?: string;
  name: string;
  initiative: number | null;
  ac: number;
  maxHp: number;
  currentHp: number;
  conditions: string[];
  concentrating: boolean;
  note: string;
  resistances?: DamageTypeId[];
  immunities?: DamageTypeId[];
  vulnerabilities?: DamageTypeId[];
  legendaryResUsed?: number;
  legendaryActUsed?: number;
  rechargeUsed?: Record<string, boolean>;
  conditionTimers?: Record<string, number>;
}

export function applyCombatantDamage(
  entry: CombatantEntry,
  amount: number,
  mode: 'damage' | 'heal',
  damageType: DamageTypeId = 'bludgeoning'
): { nextEntry: CombatantEntry; effectiveAmount: number; modifierLabel: string | null } {
  const abs = Math.max(0, Math.floor(amount));
  if (abs === 0) return { nextEntry: entry, effectiveAmount: 0, modifierLabel: null };

  if (mode === 'heal') {
    const nextHp = Math.min(entry.maxHp, entry.currentHp + abs);
    return {
      nextEntry: { ...entry, currentHp: nextHp },
      effectiveAmount: nextHp - entry.currentHp,
      modifierLabel: null
    };
  }

  let eff = abs;
  let modifierLabel: string | null = null;
  if ((entry.immunities || []).includes(damageType)) {
    eff = 0;
    modifierLabel = 'Иммунитет (0)';
  } else if ((entry.resistances || []).includes(damageType)) {
    eff = Math.floor(abs / 2);
    modifierLabel = `Сопр. (½ = ${eff})`;
  } else if ((entry.vulnerabilities || []).includes(damageType)) {
    eff = abs * 2;
    modifierLabel = `Уязв. (×2 = ${eff})`;
  }

  const nextHp = Math.max(0, entry.currentHp - eff);
  return {
    nextEntry: {
      ...entry,
      currentHp: nextHp,
      concentrating: nextHp === 0 ? false : entry.concentrating
    },
    effectiveAmount: eff,
    modifierLabel
  };
}

export interface DmCombatState {
  round: number;
  activeId: string | null;
  combatants: CombatantEntry[];
}

const COMBAT_STORAGE_KEY = 'grimoire-dm-combat-v1';
const SEATED_HEROES_STORAGE_KEY = 'grimoire-dm-seated-ids-v1';
const ENCOUNTERS_STORAGE_KEY = 'grimoire-dm-encounters-v1';
const CUSTOM_MONSTERS_STORAGE_KEY = 'grimoire-dm-custom-monsters-v1';
const SESSION_META_STORAGE_KEY = 'grimoire-dm-session-v1';
const NOTES_STORAGE_KEY = 'grimoire-dm-notes-v1';

export const DMG_TREASURE_TIERS: TreasureTierSpec[] = [
  {
    id: 'cr0_4',
    labelRu: 'ПО 0–4',
    individual: {
      formulaRu: '3d6 ЗМ или 4d6 СМ + 5d6 ММ (на 1 врага)',
      avgGp: 10,
      avgSp: 14,
      avgCp: 17
    },
    hoard: {
      formulaRu: '6d6×100 ММ, 3d6×100 СМ, 2d6×10 ЗМ',
      avgGp: 70,
      avgSp: 1050,
      avgCp: 2100,
      gemsArtRu: '2d6 самоцветов по 10 ЗМ (или 2d4 предметов по 25 ЗМ)',
      magicRu: '1–2 зелья лечения (2d4+2), свиток 1–2 круга, редкий предмет (Таблица A/B)'
    },
    quickLootRu: ['Зелье лечения (2d4+2)', 'Свиток 1 круга', 'Агат (10 ЗМ)', 'Серебряный кубок (25 ЗМ)', 'Сумка хранения']
  },
  {
    id: 'cr5_10',
    labelRu: 'ПО 5–10',
    individual: {
      formulaRu: '4d6×10 СМ + 2d6×10 ЗМ (на 1 врага)',
      avgGp: 70,
      avgSp: 140,
      avgCp: 0
    },
    hoard: {
      formulaRu: '2d6×100 ММ, 2d6×1000 СМ, 6d6×100 ЗМ, 3d6×10 ПМ',
      avgGp: 2400,
      avgSp: 7000,
      avgCp: 700,
      gemsArtRu: '3d6 самоцветов по 50–100 ЗМ (или 2d4 предметов по 250 ЗМ)',
      magicRu: 'Большое зелье лечения, оружие/щит +1, свитки 3–4 круга (Таблица B/C/F)'
    },
    quickLootRu: ['Большое зелье лечения (4d4+4)', 'Оружие +1', 'Щит +1', 'Жемчужина (100 ЗМ)', 'Плащ защиты']
  },
  {
    id: 'cr11_16',
    labelRu: 'ПО 11–16',
    individual: {
      formulaRu: '2d6×100 ЗМ + 2d6×10 ПМ (на 1 врага)',
      avgGp: 1400,
      avgSp: 0,
      avgCp: 0
    },
    hoard: {
      formulaRu: '4d6×1000 ЗМ, 5d6×100 ПМ',
      avgGp: 31500,
      avgSp: 0,
      avgCp: 0,
      gemsArtRu: '3d6 самоцветов по 500–1000 ЗМ (или 2d4 предметов по 750 ЗМ)',
      magicRu: 'Превосходное зелье, редкий/очень редкий артефакт (Таблица C/D/G/H)'
    },
    quickLootRu: ['Превосходное зелье лечения (8d4+8)', 'Оружие +2', 'Кольцо защиты', 'Сапфир (1000 ЗМ)', 'Свиток 6 круга']
  },
  {
    id: 'cr17_plus',
    labelRu: 'ПО 17+',
    individual: {
      formulaRu: '1d6×1000 ЗМ + 2d6×100 ПМ (на 1 врага)',
      avgGp: 10500,
      avgSp: 0,
      avgCp: 0
    },
    hoard: {
      formulaRu: '12d6×1000 ЗМ, 8d6×1000 ПМ',
      avgGp: 322000,
      avgSp: 0,
      avgCp: 0,
      gemsArtRu: '3d6 самоцветов по 5000 ЗМ (или 1d10 предметов по 2500 ЗМ)',
      magicRu: 'Очень редкие / легендарные артефакты (Таблица E/H/I)'
    },
    quickLootRu: ['Высшее зелье лечения (10d4+20)', 'Оружие +3', 'Бриллиант (5000 ЗМ)', 'Свиток 9 круга', 'Легендарный артефакт']
  }
];

export function loadDmNotes(fallbackScratchpad = ''): DmNotePage[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  const now = Date.now();
  return [
    {
      id: 'note_main',
      title: 'Текущая сессия',
      body: fallbackScratchpad || '',
      updatedAt: now
    },
    {
      id: 'note_npcs',
      title: 'NPC и локации',
      body: '',
      updatedAt: now - 1000
    }
  ];
}

export function saveDmNotes(pages: DmNotePage[]): void {
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(pages));
  } catch {
    // ignore
  }
}

export const DEFAULT_ENCOUNTERS: DmEncounterPreset[] = [
  {
    id: 'preset_ambush',
    name: 'Засада на тракте',
    entries: [
      { monsterSlug: 'goblin', count: 3 },
      { monsterSlug: 'bugbear', count: 1 }
    ]
  },
  {
    id: 'preset_crypt',
    name: 'Склеп нежити',
    entries: [
      { monsterSlug: 'skeleton', count: 3 },
      { monsterSlug: 'zombie', count: 2 }
    ]
  }
];

export const DEFAULT_SESSION_META: DmSessionMeta = {
  day: 1,
  minutesOfDay: 540,
  torchMinutesLeft: null,
  scratchpad: ''
};

export function loadDmEncounters(): DmEncounterPreset[] {
  try {
    const raw = localStorage.getItem(ENCOUNTERS_STORAGE_KEY);
    if (!raw) return DEFAULT_ENCOUNTERS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_ENCOUNTERS;
    return parsed
      .filter((e): e is DmEncounterPreset => Boolean(e && typeof e === 'object'))
      .map((e) => ({
        ...e,
        entries: Array.isArray(e.entries) ? e.entries : []
      }));
  } catch {
    return DEFAULT_ENCOUNTERS;
  }
}

export function saveDmEncounters(list: DmEncounterPreset[]): void {
  try {
    localStorage.setItem(ENCOUNTERS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadCustomMonsters(): MonsterTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MONSTERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((m): m is MonsterTemplate => Boolean(m && typeof m === 'object'))
      .map((m) => ({
        ...m,
        actions: Array.isArray(m.actions) ? m.actions : [],
        traits: Array.isArray(m.traits) ? m.traits : [],
        resistances: Array.isArray(m.resistances) ? m.resistances : [],
        immunities: Array.isArray(m.immunities) ? m.immunities : [],
        vulnerabilities: Array.isArray(m.vulnerabilities) ? m.vulnerabilities : []
      }));
  } catch {
    return [];
  }
}

export function saveCustomMonsters(list: MonsterTemplate[]): void {
  try {
    localStorage.setItem(CUSTOM_MONSTERS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadDmSessionMeta(): DmSessionMeta {
  try {
    const raw = localStorage.getItem(SESSION_META_STORAGE_KEY);
    if (!raw) return DEFAULT_SESSION_META;
    const parsed = JSON.parse(raw) as Partial<DmSessionMeta>;
    return {
      day: typeof parsed.day === 'number' && parsed.day >= 1 ? parsed.day : 1,
      minutesOfDay: typeof parsed.minutesOfDay === 'number' ? ((parsed.minutesOfDay % 1440) + 1440) % 1440 : 540,
      torchMinutesLeft: typeof parsed.torchMinutesLeft === 'number' ? parsed.torchMinutesLeft : null,
      scratchpad: typeof parsed.scratchpad === 'string' ? parsed.scratchpad : ''
    };
  } catch {
    return DEFAULT_SESSION_META;
  }
}

export function saveDmSessionMeta(meta: DmSessionMeta): void {
  try {
    localStorage.setItem(SESSION_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export function formatGameTime(minutesOfDay: number): { hhmm: string; periodRu: string } {
  const norm = ((Math.floor(minutesOfDay) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  const hhmm = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const periodRu =
    h >= 5 && h < 12 ? 'Утро' : h >= 12 && h < 18 ? 'День' : h >= 18 && h < 22 ? 'Вечер' : 'Ночь';
  return { hhmm, periodRu };
}

const XP_THRESHOLDS_BY_LEVEL: Record<number, [number, number, number, number]> = {
  1: [25, 50, 75, 100],
  2: [50, 100, 150, 200],
  3: [75, 150, 225, 400],
  4: [125, 250, 375, 500],
  5: [250, 500, 750, 1100],
  6: [300, 600, 900, 1400],
  7: [350, 750, 1100, 1700],
  8: [450, 900, 1400, 2100],
  9: [550, 1100, 1600, 2400],
  10: [600, 1200, 1900, 2800],
  11: [800, 1600, 2400, 3600],
  12: [1000, 2000, 3000, 4500],
  13: [1100, 2200, 3400, 5100],
  14: [1250, 2500, 3800, 5700],
  15: [1400, 2800, 4300, 6400],
  16: [1600, 3200, 4800, 7200],
  17: [2000, 3900, 5900, 8800],
  18: [2100, 4200, 6300, 9500],
  19: [2400, 4900, 7300, 10900],
  20: [2800, 5700, 8500, 12700]
};

export const CR_TO_XP: Record<string, { num: number; xp: number }> = {
  '0': { num: 0, xp: 10 },
  '1/8': { num: 0.125, xp: 25 },
  '1/4': { num: 0.25, xp: 50 },
  '1/2': { num: 0.5, xp: 100 },
  '1': { num: 1, xp: 200 },
  '2': { num: 2, xp: 450 },
  '3': { num: 3, xp: 700 },
  '4': { num: 4, xp: 1100 },
  '5': { num: 5, xp: 1800 },
  '6': { num: 6, xp: 2300 },
  '7': { num: 7, xp: 2900 },
  '8': { num: 8, xp: 3900 },
  '9': { num: 9, xp: 5000 },
  '10': { num: 10, xp: 5900 },
  '11': { num: 11, xp: 7200 },
  '12': { num: 12, xp: 8400 },
  '13': { num: 13, xp: 10000 },
  '14': { num: 14, xp: 11500 },
  '15': { num: 15, xp: 13000 },
  '16': { num: 16, xp: 15000 },
  '17': { num: 17, xp: 18000 },
  '18': { num: 18, xp: 20000 },
  '19': { num: 19, xp: 22000 },
  '20': { num: 20, xp: 25000 },
  '21': { num: 21, xp: 33000 }
};

// Official 5e (2014 DMG) Adventuring Day XP Budget per Character Level
const DAILY_XP_BY_LEVEL: Record<number, number> = {
  1: 300, 2: 600, 3: 1200, 4: 1700, 5: 3500,
  6: 4000, 7: 5000, 8: 6000, 9: 7500, 10: 9000,
  11: 10500, 12: 11500, 13: 13500, 14: 15000, 15: 18000,
  16: 20000, 17: 25000, 18: 27000, 19: 30000, 20: 40000
};

export function computeEncounterDifficulty(
  partyLevels: number[],
  monsterXps: number[]
): {
  rawXp: number;
  adjustedXp: number;
  multiplier: number;
  difficulty: 'trivial' | 'easy' | 'medium' | 'hard' | 'deadly';
  labelRu: string;
  thresholds: { easy: number; medium: number; hard: number; deadly: number };
  dailyBudget: number;
} {
  const levels = partyLevels.length > 0 ? partyLevels : [1, 1, 1, 1];
  let dailyBudget = 0;
  const thresholds = levels.reduce(
    (acc, lvl) => {
      const clamped = Math.max(1, Math.min(20, Math.round(lvl)));
      dailyBudget += DAILY_XP_BY_LEVEL[clamped];
      const [e, m, h, d] = XP_THRESHOLDS_BY_LEVEL[clamped];
      return {
        easy: acc.easy + e,
        medium: acc.medium + m,
        hard: acc.hard + h,
        deadly: acc.deadly + d
      };
    },
    { easy: 0, medium: 0, hard: 0, deadly: 0 }
  );

  const rawXp = monsterXps.reduce((s, x) => s + x, 0);
  const count = monsterXps.length;
  const steps = [1, 1.5, 2, 2.5, 3, 4];
  let idx = count <= 1 ? 0 : count === 2 ? 1 : count <= 6 ? 2 : count <= 10 ? 3 : count <= 14 ? 4 : 5;
  if (levels.length < 3) idx = Math.min(steps.length - 1, idx + 1);
  if (levels.length >= 6) idx = Math.max(0, idx - 1);
  const multiplier = count === 0 ? 1 : steps[idx];
  const adjustedXp = Math.round(rawXp * multiplier);

  let difficulty: 'trivial' | 'easy' | 'medium' | 'hard' | 'deadly' = 'trivial';
  let labelRu = 'Тривиальный';
  if (adjustedXp >= thresholds.deadly && count > 0) {
    difficulty = 'deadly';
    labelRu = 'Смертельный';
  } else if (adjustedXp >= thresholds.hard && count > 0) {
    difficulty = 'hard';
    labelRu = 'Сложный';
  } else if (adjustedXp >= thresholds.medium && count > 0) {
    difficulty = 'medium';
    labelRu = 'Средний';
  } else if (adjustedXp >= thresholds.easy && count > 0) {
    difficulty = 'easy';
    labelRu = 'Лёгкий';
  }

  return { rawXp, adjustedXp, multiplier, difficulty, labelRu, thresholds, dailyBudget };
}

export function loadSeatedHeroIds(): string[] | null {
  try {
    const raw = localStorage.getItem(SEATED_HEROES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : null;
  } catch {
    return null;
  }
}

export function saveSeatedHeroIds(ids: string[]): void {
  try {
    localStorage.setItem(SEATED_HEROES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore in restricted file/iframe sandboxes
  }
}

export const DEFAULT_COMBAT_STATE: DmCombatState = {
  round: 1,
  activeId: null,
  combatants: []
};

export function loadDmCombatState(): DmCombatState {
  try {
    const raw = localStorage.getItem(COMBAT_STORAGE_KEY);
    if (!raw) return DEFAULT_COMBAT_STATE;
    const parsed = JSON.parse(raw) as Partial<DmCombatState>;
    if (!parsed || !Array.isArray(parsed.combatants)) return DEFAULT_COMBAT_STATE;
    return {
      round: typeof parsed.round === 'number' && parsed.round >= 1 ? parsed.round : 1,
      activeId: typeof parsed.activeId === 'string' ? parsed.activeId : null,
      combatants: parsed.combatants
        .filter((c): c is CombatantEntry => Boolean(c && typeof c === 'object' && c.id))
        .map((c) => ({
          ...c,
          conditions: Array.isArray(c.conditions) ? c.conditions : [],
          resistances: Array.isArray(c.resistances) ? c.resistances : [],
          immunities: Array.isArray(c.immunities) ? c.immunities : [],
          vulnerabilities: Array.isArray(c.vulnerabilities) ? c.vulnerabilities : [],
          rechargeUsed: c.rechargeUsed && typeof c.rechargeUsed === 'object' ? c.rechargeUsed : {}
        }))
    };
  } catch {
    return DEFAULT_COMBAT_STATE;
  }
}

export function saveDmCombatState(state: DmCombatState): void {
  try {
    localStorage.setItem(COMBAT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore in restricted file/iframe sandboxes
  }
}

export function detectPotionKind(itemName: string): PotionGlyphKind | null {
  const s = itemName.toLowerCase();
  if (/фонар/.test(s)) return null;
  if (!/(зель|эликсир|масло|противояд|алхимич|яд|настойк|флакон)/.test(s)) return null;
  if (/превосход|высш|верховн/.test(s)) return 'superior';
  if (/больш|сильн/.test(s) && /лечен|исцел/.test(s)) return 'greater';
  if (/лечен|исцел/.test(s)) return 'heal';
  if (/эликсир|настойк/.test(s)) return 'elixir';
  if (/масло|яд/.test(s)) return 'oil';
  if (/огн|кислот|алхимич/.test(s)) return 'fire';
  if (/противояд/.test(s)) return 'antidote';
  return 'heal';
}

// Concise D&D 5e (2014) DM Screen Reference Tables
export const DM_DC_TABLE: { label: string; dc: number; example: string }[] = [
  { label: 'Очень лёгкая', dc: 5, example: 'Залезть по верёвке с узлами' },
  { label: 'Лёгкая', dc: 10, example: 'Услышать разговор за дверью' },
  { label: 'Средняя', dc: 15, example: 'Взломать обычный замок, выследить по траве' },
  { label: 'Сложная', dc: 20, example: 'Убедить враждебного стража, переплыть бурный поток' },
  { label: 'Очень сложная', dc: 25, example: 'Заметить искусную засаду, вскрыть сейф гильдии' },
  { label: 'Почти невозможная', dc: 30, example: 'Перепрыгнуть пропасть в шторм, обмануть дракона' }
];

export const DM_COVER_TABLE: { cover: string; bonus: string; rule: string }[] = [
  { cover: 'Укрытие на ½', bonus: '+2 КД и спас. ЛОВ', rule: 'Низкая стена, мебель, другое существо' },
  { cover: 'Укрытие на ¾', bonus: '+5 КД и спас. ЛОВ', rule: 'Бойница, ствол дерева, решётка' },
  { cover: 'Полное укрытие', bonus: 'Нельзя выбрать целью', rule: 'Полностью скрыт за препятствием (кроме AoE)' }
];

export const DM_LIGHT_AND_TRAVEL: { title: string; rule: string }[] = [
  { title: 'Тусклый свет (сумерки)', rule: 'Слабо заслонённая местность — помеха на проверки Внимательности (зрение).' },
  { title: 'Темнота', rule: 'Сильно заслонённая местность — без Тёмного зрения существо считается Ослеплённым.' },
  { title: 'Падение', rule: '1d6 дробящего за каждые 10 фт. (макс. 20d6); при уроне падает ничком.' },
  { title: 'Задержка дыхания', rule: '1 + мод. ТЕЛ минут (мин. 30 сек); затем мод. ТЕЛ раундов (мин. 1) до 0 ХП.' },
  { title: 'Прыжок в длину / высоту', rule: 'С разбега 10 фт.: длина = СИЛ фт., высота = 3 + мод. СИЛ фт. (с места — вдвое меньше).' }
];

export const DM_COMBAT_ACTIONS: { name: string; summary: string }[] = [
  { name: 'Атака', summary: 'Совершить рукопашную или дальнобойную атаку (или несколько с Доп. атакой).' },
  { name: 'Рывок (Dash)', summary: 'Дополнительное перемещение на текущую скорость в этот ход.' },
  { name: 'Отход (Disengage)', summary: 'Перемещение в этот ход не провоцирует атаки по возможности.' },
  { name: 'Уклонение (Dodge)', summary: 'До начала следующего хода атаки по вам с помехой; спасброски ЛОВ с преимуществом.' },
  { name: 'Помощь (Help)', summary: 'Дать союзнику преимущество на следующую проверку характеристики или атаку по цели в 5 фт.' },
  { name: 'Засада (Hide)', summary: 'Проверка Ловкости (Скрытность) против пассивной Внимательности врагов.' },
  { name: 'Подготовка (Ready)', summary: 'Задать триггер и подготовить действие/заклинание (тратит Реакцию; заклинание требует Концентрации).' },
  { name: 'Захват / Толчок', summary: 'Вместо 1 атаки: ваша Атлетика против Атлетики или Акробатики цели (схватить / сбить с ног / оттолкнуть на 5 фт.).' }
];

export const DM_EXHAUSTION_LEVELS: { level: number; effect: string }[] = [
  { level: 1, effect: 'Помеха на проверки характеристик' },
  { level: 2, effect: 'Скорость уменьшена вдвое' },
  { level: 3, effect: 'Помеха на броски атак и спасброски' },
  { level: 4, effect: 'Максимум хитов уменьшен вдвое' },
  { level: 5, effect: 'Скорость снижена до 0' },
  { level: 6, effect: 'Смерть' }
];

export const DM_CONDITION_SHORT: Record<string, string> = {
  blinded: 'Не видит; провал проверок зрения. Атаки по цели с преимуществом, её атаки с помехой.',
  charmed: 'Не может атаковать очаровавшего; у того преимущество на соц. проверки против цели.',
  deafened: 'Не слышит; автопровал проверок, зависящих от слуха.',
  frightened: 'Помеха на проверки и атаки, пока источник страха в поле зрения; нельзя приближаться к нему.',
  grappled: 'Скорость 0; не получает бонусов к скорости. Заканчивается при недееспособности схватившего.',
  incapacitated: 'Не может совершать действия и реакции (концентрация обрывается).',
  invisible: 'Невидим без магии/особых чувств. Атаки по цели с помехой, её атаки с преимуществом.',
  paralyzed: 'Недееспособен, скорость 0, автопровал спас. СИЛ/ЛОВ. Атаки с преимуществом, в 5 фт. — автокрит.',
  petrified: 'Превращён в камень, вес ×10, недееспособен, сопротивление всему урону, иммунитет к яду/болезням.',
  poisoned: 'Помеха на броски атак и проверки характеристик.',
  prone: 'Ползает (×2 трата движения). Помеха на свои атаки; атаки в 5 фт. с преимуществом, издали с помехой.',
  restrained: 'Скорость 0. Атаки по цели с преимуществом, её атаки и спас. ЛОВ с помехой.',
  stunned: 'Недееспособен, не может двигаться, автопровал спас. СИЛ/ЛОВ. Атаки по цели с преимуществом.',
  unconscious: 'Недееспособен, роняет всё, падает ничком, автопровал СИЛ/ЛОВ. В 5 фт. — автокрит.',
  exhaustion: 'Накопительные штрафы от 1 до 6 ступени (6 — смерть). Длинный отдых снимает 1 ступень.'
};


// =============================================================================
// DMG 5e (2014) TREASURE HOARD & INDIVIDUAL LOOT GENERATOR (DM Prep Tool)
// =============================================================================

export interface GeneratedGemItem {
  id: string;
  nameRu: string;
  valueGp: number;
  count: number;
}

export interface GeneratedLootItem {
  id: string;
  nameRu: string;
  category: 'potion' | 'scroll' | 'magic';
}

export interface GeneratedTreasureResult {
  pp: number;
  gp: number;
  sp: number;
  cp: number;
  gems: GeneratedGemItem[];
  items: GeneratedLootItem[];
}

function rollDiceSum(count: number, sides: number): number {
  let total = 0;
  for (let i = 0; i < count; i++) {
    total += 1 + Math.floor(Math.random() * sides);
  }
  return total;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const GEMS_AND_ART_BY_VALUE: Record<number, string[]> = {
  10: ['Агат', 'Голубой кварц', 'Бирюза', 'Лазурит', 'Малахит', 'Обсидиан'],
  25: ['Серебряный кубок', 'Резная костяная статуэтка', 'Шёлковый плащ с вышивкой', 'Медальон из электрума', 'Золотой браслет'],
  50: ['Яшма', 'Кровавик', 'Сердолик', 'Лунный камень', 'Оникс', 'Халцедон'],
  100: ['Янтарь', 'Аметист', 'Жемчужина', 'Гранат', 'Нефрит', 'Коралл'],
  250: ['Золотое кольцо с печаткой', 'Шёлковая мантия с горностаем', 'Серебряное ожерелье с самоцветом', 'Кубок из резной слоновой кости'],
  500: ['Александрит', 'Аквамарин', 'Чёрная жемчужина', 'Топаз', 'Голубая шпинель'],
  1000: ['Чёрный опал', 'Изумруд', 'Сапфир', 'Огненный опал', 'Звёздчатый рубин'],
  5000: ['Бриллиант', 'Рубин', 'Чёрный сапфир', 'Яцинт']
};

const MAGIC_LOOT_BY_TIER: Record<
  TreasureTierSpec['id'],
  { nameRu: string; category: 'potion' | 'scroll' | 'magic' }[]
> = {
  cr0_4: [
    { nameRu: 'Зелье лечения (2d4+2)', category: 'potion' },
    { nameRu: 'Зелье лазания', category: 'potion' },
    { nameRu: 'Свиток: Огненные ладони (1 кр.)', category: 'scroll' },
    { nameRu: 'Свиток: Щит (1 кр.)', category: 'scroll' },
    { nameRu: 'Свиток: Лечащее слово (1 кр.)', category: 'scroll' },
    { nameRu: 'Свиток: Туманный шаг (2 кр.)', category: 'scroll' },
    { nameRu: 'Сумка хранения', category: 'magic' },
    { nameRu: 'Очки ночного зрения', category: 'magic' },
    { nameRu: 'Свеча бездымного пламени', category: 'magic' },
    { nameRu: 'Посеребрённое оружие (кинжал/стрелы ×10)', category: 'magic' }
  ],
  cr5_10: [
    { nameRu: 'Большое зелье лечения (4d4+4)', category: 'potion' },
    { nameRu: 'Зелье сопротивления (огонь/холод)', category: 'potion' },
    { nameRu: 'Зелье силы холмового великана', category: 'potion' },
    { nameRu: 'Свиток: Огненный шар (3 кр.)', category: 'scroll' },
    { nameRu: 'Свиток: Возрождение (3 кр.)', category: 'scroll' },
    { nameRu: 'Свиток: Полёт (3 кр.)', category: 'scroll' },
    { nameRu: 'Оружие +1', category: 'magic' },
    { nameRu: 'Щит +1', category: 'magic' },
    { nameRu: 'Плащ защиты (+1 КД и спасы)', category: 'magic' },
    { nameRu: 'Сапоги эльфов', category: 'magic' },
    { nameRu: 'Жезл волшебных стрел', category: 'magic' }
  ],
  cr11_16: [
    { nameRu: 'Превосходное зелье лечения (8d4+8)', category: 'potion' },
    { nameRu: 'Зелье скорости', category: 'potion' },
    { nameRu: 'Зелье невидимости', category: 'potion' },
    { nameRu: 'Свиток: Цепная молния (6 кр.)', category: 'scroll' },
    { nameRu: 'Свиток: Исцеление (6 кр.)', category: 'scroll' },
    { nameRu: 'Оружие +2', category: 'magic' },
    { nameRu: 'Доспех +1', category: 'magic' },
    { nameRu: 'Кольцо защиты (+1 КД и спасы)', category: 'magic' },
    { nameRu: 'Амулет здоровья (ТЕЛ 19)', category: 'magic' },
    { nameRu: 'Огненный язык (меч +2d6 огня)', category: 'magic' }
  ],
  cr17_plus: [
    { nameRu: 'Высшее зелье лечения (10d4+20)', category: 'potion' },
    { nameRu: 'Зелье силы штормового великана', category: 'potion' },
    { nameRu: 'Свиток: Исполнение желаний (9 кр.)', category: 'scroll' },
    { nameRu: 'Свиток: Метеоритный дождь (9 кр.)', category: 'scroll' },
    { nameRu: 'Оружие +3', category: 'magic' },
    { nameRu: 'Доспех +2', category: 'magic' },
    { nameRu: 'Посох силы', category: 'magic' },
    { nameRu: 'Плащ невидимости', category: 'magic' },
    { nameRu: 'Кольцо регенерации', category: 'magic' }
  ]
};

export function generateDmgTreasure(opts: {
  mode: 'individual' | 'hoard';
  tierId: TreasureTierSpec['id'];
  sourceCount: number;
  generosity: number;
}): GeneratedTreasureResult {
  const { mode, tierId, sourceCount, generosity } = opts;
  let pp = 0;
  let gp = 0;
  let sp = 0;
  let cp = 0;
  const gems: GeneratedGemItem[] = [];
  const items: GeneratedLootItem[] = [];

  const n = Math.max(1, Math.min(30, sourceCount));

  if (mode === 'individual') {
    for (let i = 0; i < n; i++) {
      if (tierId === 'cr0_4') {
        const d = rollDiceSum(1, 100);
        if (d <= 30) cp += rollDiceSum(5, 6);
        else if (d <= 60) sp += rollDiceSum(4, 6);
        else if (d <= 95) gp += rollDiceSum(3, 6);
        else pp += rollDiceSum(1, 6);
      } else if (tierId === 'cr5_10') {
        sp += rollDiceSum(4, 6) * 10;
        gp += rollDiceSum(2, 6) * 10;
      } else if (tierId === 'cr11_16') {
        gp += rollDiceSum(2, 6) * 100;
        pp += rollDiceSum(2, 6) * 10;
      } else {
        gp += rollDiceSum(1, 6) * 1000;
        pp += rollDiceSum(2, 6) * 100;
      }
    }
  } else {
    // Hoard: Coins + Gems/Art + Potions/Scrolls/Magic Items
    for (let i = 0; i < n; i++) {
      if (tierId === 'cr0_4') {
        cp += rollDiceSum(6, 6) * 100;
        sp += rollDiceSum(3, 6) * 100;
        gp += rollDiceSum(2, 6) * 10;
      } else if (tierId === 'cr5_10') {
        cp += rollDiceSum(2, 6) * 100;
        sp += rollDiceSum(2, 6) * 1000;
        gp += rollDiceSum(6, 6) * 100;
        pp += rollDiceSum(3, 6) * 10;
      } else if (tierId === 'cr11_16') {
        gp += rollDiceSum(4, 6) * 1000;
        pp += rollDiceSum(5, 6) * 100;
      } else {
        gp += rollDiceSum(12, 6) * 1000;
        pp += rollDiceSum(8, 6) * 1000;
      }
    }

    // Gems / Art Objects
    const gemVal =
      tierId === 'cr0_4'
        ? pickRandom([10, 25])
        : tierId === 'cr5_10'
          ? pickRandom([50, 100, 250])
          : tierId === 'cr11_16'
            ? pickRandom([500, 1000])
            : 5000;
    const gemQty = Math.max(1, Math.round(rollDiceSum(2, 4) * generosity));
    gems.push({
      id: `gem_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      nameRu: pickRandom(GEMS_AND_ART_BY_VALUE[gemVal] || ['Самоцвет']),
      valueGp: gemVal,
      count: gemQty
    });

    // Magic Items / Potions / Scrolls (1 to 3+ depending on generosity)
    const pool = MAGIC_LOOT_BY_TIER[tierId];
    const lootCount = Math.max(1, Math.min(5, Math.round((1 + Math.floor(Math.random() * 3)) * generosity)));
    for (let i = 0; i < lootCount; i++) {
      const picked = pickRandom(pool);
      items.push({
        id: `loot_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
        nameRu: picked.nameRu,
        category: picked.category
      });
    }
  }

  return {
    pp: Math.round(pp * generosity),
    gp: Math.round(gp * generosity),
    sp: Math.round(sp * generosity),
    cp: Math.round(cp * generosity),
    gems,
    items
  };
}

// =============================================================================
// COMPACT NPC / BOSS NAME & TRAIT GENERATOR (For Improv at the Table)
// =============================================================================

export type NpcNameStyle = 'human' | 'dwarf' | 'elf' | 'goblinoid';

export const NPC_NAME_STYLES: { id: NpcNameStyle; labelRu: string }[] = [
  { id: 'human', labelRu: 'Люди' },
  { id: 'dwarf', labelRu: 'Дварфы' },
  { id: 'elf', labelRu: 'Эльфы' },
  { id: 'goblinoid', labelRu: 'Гоблины / Орки' }
];

const NPC_NAMES: Record<NpcNameStyle, { first: string[]; second: string[] }> = {
  human: {
    first: ['Алдрик', 'Бран', 'Варрен', 'Гарет', 'Дарий', 'Йорик', 'Кассия', 'Лиана', 'Марта', 'Ролан', 'Селина', 'Эдгар'],
    second: ['Ворон', 'Седой', 'Крепкий', 'из Невервинтера', 'Хромой', 'Лисий Хвост', 'Кузнец', 'Травник', 'Чёрный Плащ', 'Светлый']
  },
  dwarf: {
    first: ['Боррин', 'Гимлир', 'Даррак', 'Торин', 'Ульфгар', 'Хельга', 'Брунхильда', 'Орсик', 'Рурк', 'Флинт'],
    second: ['Меднобород', 'Камнеруб', 'Железный Щит', 'Золотоискатель', 'Глубококоп', 'Молотобоец', 'Угрюмый', 'Огнебород']
  },
  elf: {
    first: ['Аэлин', 'Варис', 'Гален', 'Кайлен', 'Лираэль', 'Мириэль', 'Сильварис', 'Таэлон', 'Фэнар', 'Элара'],
    second: ['Лунный Свет', 'Тихий Шаг', 'Звёздный Лист', 'Ветрокрыл', 'Серебряный Лук', 'Сумеречный', 'Росистый']
  },
  goblinoid: {
    first: ['Грызлик', 'Скрип', 'Клыкач', 'Хрюк', 'Визг', 'Шрам', 'Дрог', 'Углук', 'Зубаст', 'Череполом', 'Грош', 'Хрясь'],
    second: ['Одноглазый', 'Рваное Ухо', 'Грязнозуб', 'Костогрыз', 'Кровавый Нож', 'Быстрый', 'Кривой', 'Злой']
  }
};

const NPC_ROLES = [
  'трактирщик',
  'стражник',
  'кузнец',
  'бродячий торговец',
  'рудокоп',
  'разведчик',
  'наёмник',
  'лекарь',
  'контрабандист',
  'книжник'
];

const NPC_TRAITS = [
  'говорит шёпотом и вечно щурится',
  'постоянно крутит в пальцах медную монету',
  'смеётся невпопад, но держит слово',
  'подозревает каждого чужака в шпионаже',
  'торгуется до последнего медяка',
  'знает все местные сплетни и любит поболтать',
  'носит старый шрам через бровь и не любит магов',
  'вечно жуёт травинку и говорит короткими фразами'
];

export function generateRandomNpcName(style: NpcNameStyle = 'human'): string {
  const pool = NPC_NAMES[style];
  return `${pickRandom(pool.first)} ${pickRandom(pool.second)}`;
}

export function generateRandomNpcCard(style: NpcNameStyle = 'human'): {
  name: string;
  styleRu: string;
  roleRu: string;
  traitRu: string;
} {
  return {
    name: generateRandomNpcName(style),
    styleRu: NPC_NAME_STYLES.find((s) => s.id === style)?.labelRu || 'Люди',
    roleRu: pickRandom(NPC_ROLES),
    traitRu: pickRandom(NPC_TRAITS)
  };
}
