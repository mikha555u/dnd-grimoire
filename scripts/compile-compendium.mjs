import fs from 'node:fs';
import path from 'node:path';

const RAW = 'E:/ANTIGRAVITY/dnd-grimoire/data-raw';
const NORM = path.join(RAW, 'normalized');
const OUT = 'E:/ANTIGRAVITY/dnd-grimoire/public/data';
fs.mkdirSync(OUT, { recursive: true });

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const uiIndex = readJson(path.join(NORM, 'ui_index.json'));
const sourcesRaw = readJson(path.join(RAW, 'catalog/sources.json'));
const weaponsRaw = readJson(path.join(NORM, 'inventory/weapons.json'));
const armorRaw = readJson(path.join(NORM, 'inventory/armor.json'));
const toolsRaw = readJson(path.join(NORM, 'inventory/tools.json'));
const equipRaw = readJson(path.join(NORM, 'inventory/equipment.json'));
const poolsRaw = readJson(path.join(NORM, 'pools.json'));
const condRaw = readJson(path.join(NORM, 'conditions.json'));
const condEnrich = readJson(path.join(RAW, 'conditions_enrichment.json')).enrichment || {};
const effectsRaw = readJson(path.join(NORM, 'effects.json')).effects || [];
const featsEngine = readJson(path.join(RAW, 'feats_engine.json')).feats || {};

const cleanText = (str) =>
  String(str || '')
    .replace(/\bД\s+Ма\b/g, 'Мастера')
    .replace(/\bД\s+Му\b/g, 'Мастеру')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();

const capFirst = (str) => {
  const s = cleanText(str);
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
};

// 18 Canonical Skill definitions mapped from Russian & English names
const SKILL_MAP_RU = {
  'акробатика': 'acrobatics',
  'анализ': 'investigation',
  'расследование': 'investigation',
  'атлетика': 'athletics',
  'внимательность': 'perception',
  'восприятие': 'perception',
  'выживание': 'survival',
  'выступление': 'performance',
  'запугивание': 'intimidation',
  'история': 'history',
  'ловкость рук': 'sleight_of_hand',
  'магия': 'arcana',
  'медицина': 'medicine',
  'обман': 'deception',
  'природа': 'nature',
  'проницательность': 'insight',
  'религия': 'religion',
  'скрытность': 'stealth',
  'убеждение': 'persuasion',
  'уход за животными': 'animal_handling',
  'обращение с животными': 'animal_handling'
};

// All 7 PHB Adventuring Packs unpacked into real individual items with weight (lb)
const PACKS = {
  burglar_pack: {
    id: 'burglar_pack',
    nameRu: 'Набор взломщика',
    costGp: 16,
    items: [
      { nameRu: 'Рюкзак', qty: 1, weightLb: 5 },
      { nameRu: 'Металлические шарики (сумка, 1000 шт.)', qty: 1, weightLb: 2 },
      { nameRu: 'Леска (10 футов)', qty: 1, weightLb: 0 },
      { nameRu: 'Колокольчик', qty: 1, weightLb: 0 },
      { nameRu: 'Свеча', qty: 5, weightLb: 0 },
      { nameRu: 'Ломик', qty: 1, weightLb: 5 },
      { nameRu: 'Молоток', qty: 1, weightLb: 3 },
      { nameRu: 'Шлямбур', qty: 10, weightLb: 0.25 },
      { nameRu: 'Фонарь закрытый', qty: 1, weightLb: 2 },
      { nameRu: 'Масло (фляга)', qty: 2, weightLb: 1 },
      { nameRu: 'Рационы (1 день)', qty: 5, weightLb: 2 },
      { nameRu: 'Трутница', qty: 1, weightLb: 1 },
      { nameRu: 'Бурдюк', qty: 1, weightLb: 5 },
      { nameRu: 'Верёвка пеньковая (50 футов)', qty: 1, weightLb: 10 }
    ]
  },
  diplomat_pack: {
    id: 'diplomat_pack',
    nameRu: 'Набор дипломата',
    costGp: 39,
    items: [
      { nameRu: 'Сундук', qty: 1, weightLb: 25 },
      { nameRu: 'Тубус для карт и свитков', qty: 2, weightLb: 1 },
      { nameRu: 'Комплект отличной одежды', qty: 1, weightLb: 6 },
      { nameRu: 'Чернила (флакон)', qty: 1, weightLb: 0 },
      { nameRu: 'Писчее перо', qty: 1, weightLb: 0 },
      { nameRu: 'Лампа', qty: 1, weightLb: 1 },
      { nameRu: 'Масло (фляга)', qty: 2, weightLb: 1 },
      { nameRu: 'Лист бумаги', qty: 5, weightLb: 0 },
      { nameRu: 'Духи (флакон)', qty: 1, weightLb: 0 },
      { nameRu: 'Сургуч', qty: 1, weightLb: 0 },
      { nameRu: 'Мыло', qty: 1, weightLb: 0 }
    ]
  },
  dungeoneer_pack: {
    id: 'dungeoneer_pack',
    nameRu: 'Набор исследователя подземелий',
    costGp: 12,
    items: [
      { nameRu: 'Рюкзак', qty: 1, weightLb: 5 },
      { nameRu: 'Ломик', qty: 1, weightLb: 5 },
      { nameRu: 'Молоток', qty: 1, weightLb: 3 },
      { nameRu: 'Шлямбур', qty: 10, weightLb: 0.25 },
      { nameRu: 'Факел', qty: 10, weightLb: 1 },
      { nameRu: 'Трутница', qty: 1, weightLb: 1 },
      { nameRu: 'Рационы (1 день)', qty: 10, weightLb: 2 },
      { nameRu: 'Бурдюк', qty: 1, weightLb: 5 },
      { nameRu: 'Верёвка пеньковая (50 футов)', qty: 1, weightLb: 10 }
    ]
  },
  entertainer_pack: {
    id: 'entertainer_pack',
    nameRu: 'Набор артиста',
    costGp: 40,
    items: [
      { nameRu: 'Рюкзак', qty: 1, weightLb: 5 },
      { nameRu: 'Спальник', qty: 1, weightLb: 7 },
      { nameRu: 'Костюм', qty: 2, weightLb: 4 },
      { nameRu: 'Свеча', qty: 5, weightLb: 0 },
      { nameRu: 'Рационы (1 день)', qty: 5, weightLb: 2 },
      { nameRu: 'Бурдюк', qty: 1, weightLb: 5 },
      { nameRu: 'Набор для грима', qty: 1, weightLb: 3 }
    ]
  },
  explorer_pack: {
    id: 'explorer_pack',
    nameRu: 'Набор путешественника',
    costGp: 10,
    items: [
      { nameRu: 'Рюкзак', qty: 1, weightLb: 5 },
      { nameRu: 'Спальник', qty: 1, weightLb: 7 },
      { nameRu: 'Столовый набор', qty: 1, weightLb: 1 },
      { nameRu: 'Трутница', qty: 1, weightLb: 1 },
      { nameRu: 'Факел', qty: 10, weightLb: 1 },
      { nameRu: 'Рационы (1 день)', qty: 10, weightLb: 2 },
      { nameRu: 'Бурдюк', qty: 1, weightLb: 5 },
      { nameRu: 'Верёвка пеньковая (50 футов)', qty: 1, weightLb: 10 }
    ]
  },
  priest_pack: {
    id: 'priest_pack',
    nameRu: 'Набор священника',
    costGp: 19,
    items: [
      { nameRu: 'Рюкзак', qty: 1, weightLb: 5 },
      { nameRu: 'Одеяло', qty: 1, weightLb: 3 },
      { nameRu: 'Свеча', qty: 10, weightLb: 0 },
      { nameRu: 'Трутница', qty: 1, weightLb: 1 },
      { nameRu: 'Ящик для пожертвований', qty: 1, weightLb: 2 },
      { nameRu: 'Благовония (блок)', qty: 2, weightLb: 0 },
      { nameRu: 'Кадило', qty: 1, weightLb: 1 },
      { nameRu: 'Облачение', qty: 1, weightLb: 4 },
      { nameRu: 'Рационы (1 день)', qty: 2, weightLb: 2 },
      { nameRu: 'Бурдюк', qty: 1, weightLb: 5 }
    ]
  },
  scholar_pack: {
    id: 'scholar_pack',
    nameRu: 'Набор учёного',
    costGp: 40,
    items: [
      { nameRu: 'Рюкзак', qty: 1, weightLb: 5 },
      { nameRu: 'Научная книга', qty: 1, weightLb: 5 },
      { nameRu: 'Чернила (флакон)', qty: 1, weightLb: 0 },
      { nameRu: 'Писчее перо', qty: 1, weightLb: 0 },
      { nameRu: 'Лист пергамента', qty: 10, weightLb: 0 },
      { nameRu: 'Мешочек с песком', qty: 1, weightLb: 0.5 },
      { nameRu: 'Небольшой нож', qty: 1, weightLb: 0.5 }
    ]
  }
};

// Complete 13-class rules, weapon/armor proficiencies, skill pools, resources, and BG3-style interactive loadouts
const CLASS_RULES = {
  barbarian: {
    hitDie: 12,
    primaryAbilities: ['str', 'con'],
    savingThrows: ['str', 'con'],
    armorCategories: ['light', 'medium', 'shield'],
    weaponCategories: ['simple', 'martial'],
    weaponSlugs: [],
    toolFixed: [],
    toolChoice: null,
    skillChoices: { count: 2, pool: ['animal_handling', 'athletics', 'intimidation', 'nature', 'perception', 'survival'] },
    spellcasting: { ability: null, progression: 'none', mode: 'none', cantripsAt1: 0, spellsAt1: 0, ritual: false },
    subclassLevel: 3,
    resources: [{ id: 'rage', nameRu: 'Ярость', maxAt1: 2, reset: 'long' }],
    loadoutChoices: [
      {
        id: 'main_weapon',
        label: 'Основное оружие',
        options: [
          { id: 'greataxe', label: 'Секира (1d12 руб.)', weapons: [{ slug: 'секира', qty: 1 }] },
          { id: 'any_martial', label: 'Любое воинское рукопашное оружие', slotPool: 'martial_melee', slotDefault: 'двуручный-меч' }
        ]
      },
      {
        id: 'secondary_weapon',
        label: 'Второе оружие',
        options: [
          { id: 'handaxes', label: 'Два ручных топора', weapons: [{ slug: 'ручной-топор', qty: 2 }] },
          { id: 'any_simple', label: 'Любое простое оружие', slotPool: 'simple_any', slotDefault: 'копьё' }
        ]
      }
    ],
    fixedLoadout: {
      pack: 'explorer_pack',
      weapons: [{ slug: 'метательное-копьё', qty: 4 }],
      armor: [],
      shield: false,
      items: []
    }
  },
  bard: {
    hitDie: 8,
    primaryAbilities: ['cha', 'dex'],
    savingThrows: ['dex', 'cha'],
    armorCategories: ['light'],
    weaponCategories: ['simple'],
    weaponSlugs: ['арбалет-ручной', 'длинный-меч', 'рапира', 'короткий-меч'],
    toolFixed: [],
    toolChoice: { count: 3, pool: 'musical_instruments' },
    skillChoices: { count: 3, pool: Object.values(SKILL_MAP_RU).filter((v, i, a) => a.indexOf(v) === i) },
    spellcasting: { ability: 'cha', progression: 'full', mode: 'known', cantripsAt1: 2, spellsAt1: 4, ritual: true },
    subclassLevel: 3,
    resources: [{ id: 'bardic_insp', nameRu: 'Вдохновение барда (d6)', maxFormula: 'chaModMin1', reset: 'long' }],
    loadoutChoices: [
      {
        id: 'weapon',
        label: 'Оружие',
        options: [
          { id: 'rapier', label: 'Рапира (1d8 кол., фехт.)', weapons: [{ slug: 'рапира', qty: 1 }] },
          { id: 'longsword', label: 'Длинный меч (1d8/1d10 руб.)', weapons: [{ slug: 'длинный-меч', qty: 1 }] },
          { id: 'any_simple', label: 'Любое простое оружие', slotPool: 'simple_any', slotDefault: 'арбалет-лёгкий' }
        ]
      },
      {
        id: 'pack',
        label: 'Снаряжение приключенца',
        options: [
          { id: 'diplomat', label: 'Набор дипломата', pack: 'diplomat_pack' },
          { id: 'entertainer', label: 'Набор артиста', pack: 'entertainer_pack' }
        ]
      },
      {
        id: 'instrument',
        label: 'Музыкальный инструмент (фокусировка)',
        options: [
          { id: 'lute', label: 'Лютня', items: [{ nameRu: 'Лютня (музыкальная фокусировка)', qty: 1, weightLb: 2 }] },
          { id: 'pick_inst', label: 'Другой музыкальный инструмент', slotPool: 'musical_instruments', slotDefault: 'Флейта' }
        ]
      }
    ],
    fixedLoadout: {
      pack: null,
      weapons: [{ slug: 'кинжал', qty: 1 }],
      armor: ['кожаный'],
      shield: false,
      items: []
    }
  },
  cleric: {
    hitDie: 8,
    primaryAbilities: ['wis', 'con'],
    savingThrows: ['wis', 'cha'],
    armorCategories: ['light', 'medium', 'shield'],
    weaponCategories: ['simple'],
    weaponSlugs: [],
    toolFixed: [],
    toolChoice: null,
    skillChoices: { count: 2, pool: ['history', 'insight', 'medicine', 'persuasion', 'religion'] },
    spellcasting: { ability: 'wis', progression: 'full', mode: 'prepared', cantripsAt1: 3, spellsAt1: 0, ritual: true },
    subclassLevel: 1,
    resources: [{ id: 'channel_divinity', nameRu: 'Божественный канал (со 2 ур.)', maxAt1: 0, reset: 'short' }],
    loadoutChoices: [
      {
        id: 'weapon',
        label: 'Рукопашное оружие',
        options: [
          { id: 'mace', label: 'Булава (1d6 дроб.)', weapons: [{ slug: 'булава', qty: 1 }] },
          { id: 'warhammer', label: 'Боевой молот (если есть владение)', weapons: [{ slug: 'боевой-молот', qty: 1 }] }
        ]
      },
      {
        id: 'armor',
        label: 'Доспех',
        options: [
          { id: 'scale', label: 'Чешуйчатый доспех (КД 14 + ЛОВ макс. 2)', armor: ['чешуйчатый'] },
          { id: 'leather', label: 'Кожаный доспех (КД 11 + ЛОВ)', armor: ['кожаный'] },
          { id: 'chain', label: 'Кольчуга (КД 16, при владении тяж.)', armor: ['кольчуга'] }
        ]
      },
      {
        id: 'ranged',
        label: 'Дальнобойное / запасное оружие',
        options: [
          { id: 'xbow', label: 'Лёгкий арбалет + 20 болтов', weapons: [{ slug: 'арбалет-лёгкий', qty: 1 }], items: [{ nameRu: 'Арбалетные болты', qty: 20, weightLb: 0.075 }] },
          { id: 'any_simple', label: 'Любое простое оружие', slotPool: 'simple_any', slotDefault: 'боевой-посох' }
        ]
      },
      {
        id: 'pack',
        label: 'Рюкзак',
        options: [
          { id: 'priest', label: 'Набор священника', pack: 'priest_pack' },
          { id: 'explorer', label: 'Набор путешественника', pack: 'explorer_pack' }
        ]
      }
    ],
    fixedLoadout: {
      pack: null,
      weapons: [],
      armor: [],
      shield: true,
      items: [{ nameRu: 'Священный символ (эмблема на щите / амулет)', qty: 1, weightLb: 1 }]
    }
  },
  druid: {
    hitDie: 8,
    primaryAbilities: ['wis', 'con'],
    savingThrows: ['int', 'wis'],
    armorCategories: ['light', 'medium', 'shield'],
    weaponCategories: [],
    weaponSlugs: ['боевой-посох', 'булава', 'дротик', 'дубинка', 'кинжал', 'копьё', 'метательное-копьё', 'праща', 'серп', 'скимитар'],
    toolFixed: ['Набор травника'],
    toolChoice: null,
    skillChoices: { count: 2, pool: ['arcana', 'animal_handling', 'insight', 'medicine', 'nature', 'perception', 'religion', 'survival'] },
    spellcasting: { ability: 'wis', progression: 'full', mode: 'prepared', cantripsAt1: 2, spellsAt1: 0, ritual: true },
    subclassLevel: 2,
    resources: [{ id: 'wild_shape', nameRu: 'Дикий облик (со 2 ур.)', maxAt1: 0, reset: 'short' }],
    loadoutChoices: [
      {
        id: 'offhand',
        label: 'Щит или оружие',
        options: [
          { id: 'wooden_shield', label: 'Деревянный щит (+2 КД)', shield: true },
          { id: 'any_simple', label: 'Любое простое оружие', slotPool: 'simple_any', slotDefault: 'копьё' }
        ]
      },
      {
        id: 'main',
        label: 'Основное оружие',
        options: [
          { id: 'scimitar', label: 'Скимитар (1d6 руб., фехт.)', weapons: [{ slug: 'скимитар', qty: 1 }] },
          { id: 'quarterstaff', label: 'Боевой посох (1d6/1d8 дроб.)', weapons: [{ slug: 'боевой-посох', qty: 1 }] }
        ]
      }
    ],
    fixedLoadout: {
      pack: 'explorer_pack',
      weapons: [],
      armor: ['кожаный'],
      shield: false,
      items: [{ nameRu: 'Фокусировка друида (ветвь омелы / тотем)', qty: 1, weightLb: 1 }]
    }
  },
  fighter: {
    hitDie: 10,
    primaryAbilities: ['str', 'dex', 'con'],
    savingThrows: ['str', 'con'],
    armorCategories: ['light', 'medium', 'heavy', 'shield'],
    weaponCategories: ['simple', 'martial'],
    weaponSlugs: [],
    toolFixed: [],
    toolChoice: null,
    skillChoices: { count: 2, pool: ['acrobatics', 'animal_handling', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'survival'] },
    spellcasting: { ability: null, progression: 'none', mode: 'none', cantripsAt1: 0, spellsAt1: 0, ritual: false },
    subclassLevel: 3,
    resources: [{ id: 'second_wind', nameRu: 'Второе дыхание (1d10+ур.)', maxAt1: 1, reset: 'short' }],
    loadoutChoices: [
      {
        id: 'armor',
        label: 'Доспех и стрелковый комплект',
        options: [
          { id: 'chain', label: 'Кольчуга (КД 16, тяж.)', armor: ['кольчуга'] },
          { id: 'leather_bow', label: 'Кожаный доспех + Длинный лук + 20 стрел', armor: ['кожаный'], weapons: [{ slug: 'длинный-лук', qty: 1 }], items: [{ nameRu: 'Стрелы в колчане', qty: 20, weightLb: 0.05 }] }
        ]
      },
      {
        id: 'weapons',
        label: 'Воинское вооружение',
        options: [
          { id: 'sword_board', label: 'Воинское оружие + Щит (+2 КД)', shield: true, slotPool: 'martial_any', slotDefault: 'длинный-меч' },
          { id: 'two_handed', label: 'Двуручное воинское оружие + запасной клинок', weapons: [{ slug: 'короткий-меч', qty: 1 }], slotPool: 'martial_melee', slotDefault: 'двуручный-меч' }
        ]
      },
      {
        id: 'ranged',
        label: 'Дистанционное оружие',
        options: [
          { id: 'xbow', label: 'Лёгкий арбалет + 20 болтов', weapons: [{ slug: 'арбалет-лёгкий', qty: 1 }], items: [{ nameRu: 'Арбалетные болты', qty: 20, weightLb: 0.075 }] },
          { id: 'handaxes', label: 'Два ручных топора', weapons: [{ slug: 'ручной-топор', qty: 2 }] }
        ]
      },
      {
        id: 'pack',
        label: 'Рюкзак',
        options: [
          { id: 'dungeoneer', label: 'Набор исследователя подземелий', pack: 'dungeoneer_pack' },
          { id: 'explorer', label: 'Набор путешественника', pack: 'explorer_pack' }
        ]
      }
    ],
    fixedLoadout: { pack: null, weapons: [], armor: [], shield: false, items: [] }
  },
  monk: {
    hitDie: 8,
    primaryAbilities: ['dex', 'wis'],
    savingThrows: ['str', 'dex'],
    armorCategories: [],
    weaponCategories: ['simple'],
    weaponSlugs: ['короткий-меч'],
    toolFixed: [],
    toolChoice: { count: 1, pool: 'musical_or_artisan' },
    skillChoices: { count: 2, pool: ['acrobatics', 'athletics', 'history', 'insight', 'religion', 'stealth'] },
    spellcasting: { ability: null, progression: 'none', mode: 'none', cantripsAt1: 0, spellsAt1: 0, ritual: false },
    subclassLevel: 3,
    resources: [{ id: 'ki', nameRu: 'Очки Ци (со 2 ур.)', maxAt1: 0, reset: 'short' }],
    loadoutChoices: [
      {
        id: 'weapon',
        label: 'Оружие монаха',
        options: [
          { id: 'shortsword', label: 'Короткий меч (1d6 кол., фехт.)', weapons: [{ slug: 'короткий-меч', qty: 1 }] },
          { id: 'quarterstaff', label: 'Боевой посох (1d6/1d8 дроб.)', weapons: [{ slug: 'боевой-посох', qty: 1 }] },
          { id: 'any_simple', label: 'Другое простое оружие', slotPool: 'simple_any', slotDefault: 'копьё' }
        ]
      },
      {
        id: 'pack',
        label: 'Рюкзак',
        options: [
          { id: 'dungeoneer', label: 'Набор исследователя подземелий', pack: 'dungeoneer_pack' },
          { id: 'explorer', label: 'Набор путешественника', pack: 'explorer_pack' }
        ]
      }
    ],
    fixedLoadout: {
      pack: null,
      weapons: [{ slug: 'дротик', qty: 10 }],
      armor: [],
      shield: false,
      items: []
    }
  },
  paladin: {
    hitDie: 10,
    primaryAbilities: ['str', 'cha'],
    savingThrows: ['wis', 'cha'],
    armorCategories: ['light', 'medium', 'heavy', 'shield'],
    weaponCategories: ['simple', 'martial'],
    weaponSlugs: [],
    toolFixed: [],
    toolChoice: null,
    skillChoices: { count: 2, pool: ['athletics', 'insight', 'intimidation', 'medicine', 'persuasion', 'religion'] },
    spellcasting: { ability: 'cha', progression: 'half', mode: 'prepared', cantripsAt1: 0, spellsAt1: 0, ritual: false },
    subclassLevel: 3,
    resources: [{ id: 'lay_on_hands', nameRu: 'Наложение рук (пул ХП)', maxAt1: 5, reset: 'long' }],
    loadoutChoices: [
      {
        id: 'weapons',
        label: 'Основное вооружение',
        options: [
          { id: 'sword_board', label: 'Воинское оружие + Щит (+2 КД)', shield: true, slotPool: 'martial_any', slotDefault: 'длинный-меч' },
          { id: 'heavy_weapon', label: 'Двуручное воинское оружие + кинжал', weapons: [{ slug: 'кинжал', qty: 1 }], slotPool: 'martial_melee', slotDefault: 'молот' }
        ]
      },
      {
        id: 'secondary',
        label: 'Метательное / запасное оружие',
        options: [
          { id: 'javelins', label: '5 метательных копий', weapons: [{ slug: 'метательное-копьё', qty: 5 }] },
          { id: 'simple_melee', label: 'Любое простое рукопашное оружие', slotPool: 'simple_melee', slotDefault: 'булава' }
        ]
      },
      {
        id: 'pack',
        label: 'Рюкзак',
        options: [
          { id: 'priest', label: 'Набор священника', pack: 'priest_pack' },
          { id: 'explorer', label: 'Набор путешественника', pack: 'explorer_pack' }
        ]
      }
    ],
    fixedLoadout: {
      pack: null,
      weapons: [],
      armor: ['кольчуга'],
      shield: false,
      items: [{ nameRu: 'Священный символ (реликварий / герб)', qty: 1, weightLb: 1 }]
    }
  },
  ranger: {
    hitDie: 10,
    primaryAbilities: ['dex', 'wis'],
    savingThrows: ['str', 'dex'],
    armorCategories: ['light', 'medium', 'shield'],
    weaponCategories: ['simple', 'martial'],
    weaponSlugs: [],
    toolFixed: [],
    toolChoice: null,
    skillChoices: { count: 3, pool: ['animal_handling', 'athletics', 'insight', 'investigation', 'nature', 'perception', 'stealth', 'survival'] },
    spellcasting: { ability: 'wis', progression: 'half', mode: 'known', cantripsAt1: 0, spellsAt1: 0, ritual: false },
    subclassLevel: 3,
    resources: [],
    loadoutChoices: [
      {
        id: 'armor',
        label: 'Доспех',
        options: [
          { id: 'scale', label: 'Чешуйчатый доспех (КД 14 + ЛОВ макс. 2)', armor: ['чешуйчатый'] },
          { id: 'leather', label: 'Кожаный доспех (КД 11 + ЛОВ, без помехи Скрытности)', armor: ['кожаный'] }
        ]
      },
      {
        id: 'melee',
        label: 'Клинки ближнего боя',
        options: [
          { id: 'shortswords', label: 'Два коротких меча (парное фехт.)', weapons: [{ slug: 'короткий-меч', qty: 2 }] },
          { id: 'simple_pair', label: 'Два простых рукопашных оружия', weapons: [{ slug: 'ручной-топор', qty: 2 }] }
        ]
      },
      {
        id: 'pack',
        label: 'Рюкзак',
        options: [
          { id: 'explorer', label: 'Набор путешественника', pack: 'explorer_pack' },
          { id: 'dungeoneer', label: 'Набор исследователя подземелий', pack: 'dungeoneer_pack' }
        ]
      }
    ],
    fixedLoadout: {
      pack: null,
      weapons: [{ slug: 'длинный-лук', qty: 1 }],
      armor: [],
      shield: false,
      items: [{ nameRu: 'Стрелы в колчане', qty: 20, weightLb: 0.05 }]
    }
  },
  rogue: {
    hitDie: 8,
    primaryAbilities: ['dex', 'int', 'cha'],
    savingThrows: ['dex', 'int'],
    armorCategories: ['light'],
    weaponCategories: ['simple'],
    weaponSlugs: ['арбалет-ручной', 'длинный-меч', 'рапира', 'короткий-меч'],
    toolFixed: ['Воровские инструменты'],
    toolChoice: null,
    skillChoices: { count: 4, pool: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'performance', 'persuasion', 'sleight_of_hand', 'stealth'] },
    spellcasting: { ability: null, progression: 'none', mode: 'none', cantripsAt1: 0, spellsAt1: 0, ritual: false },
    subclassLevel: 3,
    resources: [{ id: 'sneak_attack', nameRu: 'Скрытая атака (1d6 за ход)', maxAt1: 1, reset: 'short' }],
    loadoutChoices: [
      {
        id: 'main',
        label: 'Основной клинок',
        options: [
          { id: 'rapier', label: 'Рапира (1d8 кол., фехт.)', weapons: [{ slug: 'рапира', qty: 1 }] },
          { id: 'shortsword', label: 'Короткий меч (1d6 кол., фехт., лёгкое)', weapons: [{ slug: 'короткий-меч', qty: 1 }] }
        ]
      },
      {
        id: 'secondary',
        label: 'Стрелковое или второй клинок',
        options: [
          { id: 'shortbow', label: 'Короткий лук + 20 стрел', weapons: [{ slug: 'короткий-лук', qty: 1 }], items: [{ nameRu: 'Стрелы в колчане', qty: 20, weightLb: 0.05 }] },
          { id: 'off_shortsword', label: 'Второй короткий меч', weapons: [{ slug: 'короткий-меч', qty: 1 }] }
        ]
      },
      {
        id: 'pack',
        label: 'Рюкзак',
        options: [
          { id: 'burglar', label: 'Набор взломщика', pack: 'burglar_pack' },
          { id: 'dungeoneer', label: 'Набор исследователя подземелий', pack: 'dungeoneer_pack' },
          { id: 'explorer', label: 'Набор путешественника', pack: 'explorer_pack' }
        ]
      }
    ],
    fixedLoadout: {
      pack: null,
      weapons: [{ slug: 'кинжал', qty: 2 }],
      armor: ['кожаный'],
      shield: false,
      items: [{ nameRu: 'Воровские инструменты', qty: 1, weightLb: 1 }]
    }
  },
  sorcerer: {
    hitDie: 6,
    primaryAbilities: ['cha', 'con'],
    savingThrows: ['con', 'cha'],
    armorCategories: [],
    weaponCategories: [],
    weaponSlugs: ['боевой-посох', 'дротик', 'кинжал', 'арбалет-лёгкий', 'праща'],
    toolFixed: [],
    toolChoice: null,
    skillChoices: { count: 2, pool: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'] },
    spellcasting: { ability: 'cha', progression: 'full', mode: 'known', cantripsAt1: 4, spellsAt1: 2, ritual: false },
    subclassLevel: 1,
    resources: [{ id: 'sorcery_points', nameRu: 'Единицы чародейства (со 2 ур.)', maxAt1: 0, reset: 'long' }],
    loadoutChoices: [
      {
        id: 'weapon',
        label: 'Оружие',
        options: [
          { id: 'xbow', label: 'Лёгкий арбалет + 20 болтов', weapons: [{ slug: 'арбалет-лёгкий', qty: 1 }], items: [{ nameRu: 'Арбалетные болты', qty: 20, weightLb: 0.075 }] },
          { id: 'staff', label: 'Боевой посох (1d6/1d8 дроб.)', weapons: [{ slug: 'боевой-посох', qty: 1 }] }
        ]
      },
      {
        id: 'focus',
        label: 'Магическая фокусировка',
        options: [
          { id: 'crystal', label: 'Кристалл (магическая фокусировка)', items: [{ nameRu: 'Кристалл (магическая фокусировка)', qty: 1, weightLb: 1 }] },
          { id: 'pouch', label: 'Мешочек с компонентами (поясной аналог фокусировки для бесплатных компонентов)', items: [{ nameRu: 'Мешочек с компонентами', qty: 1, weightLb: 2 }] }
        ]
      },
      {
        id: 'pack',
        label: 'Рюкзак',
        options: [
          { id: 'dungeoneer', label: 'Набор исследователя подземелий', pack: 'dungeoneer_pack' },
          { id: 'explorer', label: 'Набор путешественника', pack: 'explorer_pack' }
        ]
      }
    ],
    fixedLoadout: {
      pack: null,
      weapons: [{ slug: 'кинжал', qty: 2 }],
      armor: [],
      shield: false,
      items: []
    }
  },
  warlock: {
    hitDie: 8,
    primaryAbilities: ['cha', 'con'],
    savingThrows: ['wis', 'cha'],
    armorCategories: ['light'],
    weaponCategories: ['simple'],
    weaponSlugs: [],
    toolFixed: [],
    toolChoice: null,
    skillChoices: { count: 2, pool: ['arcana', 'deception', 'history', 'intimidation', 'investigation', 'nature', 'religion'] },
    spellcasting: { ability: 'cha', progression: 'pact', mode: 'pact', cantripsAt1: 2, spellsAt1: 2, ritual: false },
    subclassLevel: 1,
    resources: [{ id: 'pact_slots', nameRu: 'Ячейка магии договора', maxAt1: 1, reset: 'short' }],
    loadoutChoices: [
      {
        id: 'weapon',
        label: 'Оружие',
        options: [
          { id: 'xbow', label: 'Лёгкий арбалет + 20 болтов', weapons: [{ slug: 'арбалет-лёгкий', qty: 1 }], items: [{ nameRu: 'Арбалетные болты', qty: 20, weightLb: 0.075 }] },
          { id: 'any_simple', label: 'Любое простое оружие', slotPool: 'simple_any', slotDefault: 'боевой-посох' }
        ]
      },
      {
        id: 'focus',
        label: 'Фокусировка',
        options: [
          { id: 'orb', label: 'Сфера (магическая фокусировка)', items: [{ nameRu: 'Сфера (магическая фокусировка)', qty: 1, weightLb: 3 }] },
          { id: 'pouch', label: 'Мешочек с компонентами (поясной аналог фокусировки для бесплатных компонентов)', items: [{ nameRu: 'Мешочек с компонентами', qty: 1, weightLb: 2 }] }
        ]
      },
      {
        id: 'pack',
        label: 'Рюкзак',
        options: [
          { id: 'scholar', label: 'Набор учёного', pack: 'scholar_pack' },
          { id: 'dungeoneer', label: 'Набор исследователя подземелий', pack: 'dungeoneer_pack' }
        ]
      }
    ],
    fixedLoadout: {
      pack: null,
      weapons: [{ slug: 'кинжал', qty: 2 }],
      armor: ['кожаный'],
      shield: false,
      items: []
    }
  },
  wizard: {
    hitDie: 6,
    primaryAbilities: ['int', 'con', 'dex'],
    savingThrows: ['int', 'wis'],
    armorCategories: [],
    weaponCategories: [],
    weaponSlugs: ['боевой-посох', 'дротик', 'кинжал', 'арбалет-лёгкий', 'праща'],
    toolFixed: [],
    toolChoice: null,
    skillChoices: { count: 2, pool: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'religion'] },
    spellcasting: { ability: 'int', progression: 'full', mode: 'spellbook', cantripsAt1: 3, spellsAt1: 6, ritual: true },
    subclassLevel: 2,
    resources: [{ id: 'arcane_recovery', nameRu: 'Магическое восстановление', maxAt1: 1, reset: 'long' }],
    loadoutChoices: [
      {
        id: 'weapon',
        label: 'Оружие волшебника',
        options: [
          { id: 'staff', label: 'Боевой посох (1d6/1d8 дроб.)', weapons: [{ slug: 'боевой-посох', qty: 1 }] },
          { id: 'dagger', label: 'Кинжал (1d4 кол., фехт., мет.)', weapons: [{ slug: 'кинжал', qty: 1 }] }
        ]
      },
      {
        id: 'focus',
        label: 'Фокусировка или компоненты',
        options: [
          { id: 'focus_wand', label: 'Волшебная палочка (магическая фокусировка в руку)', items: [{ nameRu: 'Волшебная палочка (фокусировка)', qty: 1, weightLb: 1 }] },
          { id: 'pouch', label: 'Мешочек с компонентами (поясной аналог фокусировки для бесплатных компонентов)', items: [{ nameRu: 'Мешочек с компонентами', qty: 1, weightLb: 2 }] }
        ]
      },
      {
        id: 'pack',
        label: 'Рюкзак',
        options: [
          { id: 'scholar', label: 'Набор учёного', pack: 'scholar_pack' },
          { id: 'explorer', label: 'Набор путешественника', pack: 'explorer_pack' }
        ]
      }
    ],
    fixedLoadout: {
      pack: null,
      weapons: [],
      armor: [],
      shield: false,
      items: [{ nameRu: 'Книга заклинаний (гримуар)', qty: 1, weightLb: 3 }]
    }
  },
  artificer: {
    hitDie: 8,
    primaryAbilities: ['int', 'con'],
    savingThrows: ['con', 'int'],
    armorCategories: ['light', 'medium', 'shield'],
    weaponCategories: ['simple'],
    weaponSlugs: [],
    toolFixed: ['Воровские инструменты', 'Инструменты ремонтника'],
    toolChoice: { count: 1, pool: 'artisan_tools' },
    skillChoices: { count: 2, pool: ['arcana', 'history', 'investigation', 'medicine', 'nature', 'perception', 'sleight_of_hand'] },
    spellcasting: { ability: 'int', progression: 'artificer', mode: 'prepared', cantripsAt1: 2, spellsAt1: 0, ritual: true },
    subclassLevel: 3,
    resources: [{ id: 'magical_tinkering', nameRu: 'Магический мастеровой', maxFormula: 'intModMin1', reset: 'long' }],
    loadoutChoices: [
      {
        id: 'armor',
        label: 'Доспех',
        options: [
          { id: 'studded', label: 'Проклёпанная кожа (КД 12 + ЛОВ)', armor: ['проклёпанный-кожаный'] },
          { id: 'scale', label: 'Чешуйчатый доспех (КД 14 + ЛОВ макс. 2)', armor: ['чешуйчатый'] }
        ]
      },
      {
        id: 'weapons',
        label: 'Два простых оружия',
        options: [
          { id: 'staff_dagger', label: 'Боевой посох + Кинжал', weapons: [{ slug: 'боевой-посох', qty: 1 }, { slug: 'кинжал', qty: 1 }] },
          { id: 'mace_spear', label: 'Булава + Копьё', weapons: [{ slug: 'булава', qty: 1 }, { slug: 'копьё', qty: 1 }] }
        ]
      }
    ],
    fixedLoadout: {
      pack: 'dungeoneer_pack',
      weapons: [{ slug: 'арбалет-лёгкий', qty: 1 }],
      armor: [],
      shield: false,
      items: [
        { nameRu: 'Арбалетные болты', qty: 20, weightLb: 0.075 },
        { nameRu: 'Воровские инструменты (фокусировка)', qty: 1, weightLb: 1 }
      ]
    }
  }
};

// Parse class level features from classes/*.json sections (full text, zero mid-word truncation!)
function extractClassFeatures(detail) {
  const sec = (detail.sections || []).find((s) => s.title === 'Классовые умения');
  if (!sec || !Array.isArray(sec.children)) return [];
  const out = [];
  for (const ch of sec.children) {
    const titleRaw = cleanText(ch.title || '');
    if (!titleRaw || titleRaw.toLowerCase().includes('хиты, владение и снаряжение')) continue;
    const rawBody = Array.isArray(ch.body) ? ch.body.join('\n') : String(ch.body || '');
    const lvlMatch = rawBody.match(/(\d+)-й\s+уровень|начиная\s+с\s+(\d+)-го\s+уровня|на\s+(\d+)-м\s+уровне/i);
    const level = lvlMatch ? Number(lvlMatch[1] || lvlMatch[2] || lvlMatch[3] || 1) : 1;
    const cleanedBody = cleanText(
      rawBody.replace(/^\d+-й\s+уровень,[^\n]*\n?/i, '')
    );
    const niceTitle =
      titleRaw === titleRaw.toUpperCase() ? capFirst(titleRaw.toLowerCase()) : capFirst(titleRaw);
    out.push({
      level,
      nameRu: niceTitle,
      body: cleanedBody
    });
  }
  return out.sort((a, b) => a.level - b.level);
}

// Extract TCE "Дополнительные заклинания <класса>" spell slugs so they appear as conditional spells during Level-Up!
function extractTceOptionalSpellSlugs(detail) {
  const sec = (detail.sections || []).find((s) => s.title === 'Классовые умения');
  const addCh = (sec?.children || []).find((c) => (c.title || '').toLowerCase().includes('дополнительные заклинания'));
  if (!addCh) return [];
  const txt = Array.isArray(addCh.body) ? addCh.body.join('\n') : String(addCh.body || '');
  return [...txt.matchAll(/\[([a-zA-Z' /\-]+)\]/g)].map((m) =>
    m[1]
      .toLowerCase()
      .trim()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  );
}

// Compile Classes
const ROLE_LABELS = {
  barbarian: 'Боец',
  bard: 'Заклинатель',
  cleric: 'Заклинатель',
  druid: 'Заклинатель',
  fighter: 'Боец',
  monk: 'Боец',
  paladin: 'Универсал',
  ranger: 'Универсал',
  rogue: 'Специалист',
  sorcerer: 'Заклинатель',
  warlock: 'Заклинатель',
  wizard: 'Заклинатель',
  artificer: 'Универсал'
};

const PRIMARY_LABELS = {
  barbarian: 'СИЛ',
  bard: 'ХАР',
  cleric: 'МДР',
  druid: 'МДР',
  fighter: 'СИЛ или ЛОВ',
  monk: 'ЛОВ и МДР',
  paladin: 'СИЛ и ХАР',
  ranger: 'ЛОВ и МДР',
  rogue: 'ЛОВ',
  sorcerer: 'ХАР',
  warlock: 'ХАР',
  wizard: 'ИНТ',
  artificer: 'ИНТ'
};

const compiledClasses = uiIndex.classes.map((c) => {
  const detailPath = path.join(NORM, 'classes', `${c.slug}.json`);
  const detail = fs.existsSync(detailPath) ? readJson(detailPath) : {};
  const rules = CLASS_RULES[c.slug] || CLASS_RULES.fighter;
  return {
    slug: c.slug,
    nameRu: c.name.ru,
    nameEn: c.name.en,
    source: c.source?.code || 'PHB',
    roleLabel: ROLE_LABELS[c.slug] || 'Универсал',
    primaryLabel: PRIMARY_LABELS[c.slug] || 'СИЛ',
    description: cleanText((detail.description || '').split('\n')[0]),
    features: extractClassFeatures(detail),
    tceOptionalSpells: extractTceOptionalSpellSlugs(detail),
    ...rules
  };
});

// Compile Subclasses (with full level features & structured subclassSpells!)
const compiledSubclasses = uiIndex.subclasses.map((sc) => {
  const detailPath = path.join(NORM, 'subclasses', `${sc.slug}.json`);
  const d = fs.existsSync(detailPath) ? readJson(detailPath) : {};
  const subclassSpells = Array.isArray(d.subclass_spells)
    ? d.subclass_spells
        .filter((row) => Array.isArray(row?.spells) && row.spells.length > 0)
        .map((row) => ({
          slotLevel: Number(row.slot_level || 1),
          spells: row.spells.map((s) => String(s))
        }))
    : [];
  return {
    slug: sc.slug,
    classSlug: sc.class_slug,
    nameRu: sc.name.ru,
    nameEn: sc.name.en || '',
    source: sc.source?.code || d.source?.code || 'PHB',
    description: cleanText((d.description || '').split('\n')[0]),
    subclassSpells,
    features: (d.features || [])
      .filter((f) => cleanText(f.name_ru || '').length > 0)
      .map((f) => ({
        level: Number(f.level || 3),
        nameRu: capFirst(f.name_ru || ''),
        body: cleanText(String(f.description || '').replace(/^\d+-й\s+уровень,[^\n]*\n?/i, ''))
      }))
  };
});

// Extract subrace lore description from race detail.sections tree
function extractSubraceDescription(detail, subraceNameRu, raceNameRu = '') {
  if (!detail || !Array.isArray(detail.sections) || !subraceNameRu) return '';
  const target = cleanText(subraceNameRu).toLowerCase();
  const baseTarget = target.replace(/\s*\([^)]*\)\s*/g, '').trim();
  const raceWord = cleanText(raceNameRu).toLowerCase();
  const shortTarget = raceWord ? baseTarget.replace(raceWord, '').trim() : '';

  let matchedSec = null;
  const visit = (list) => {
    for (const sec of list || []) {
      const t = cleanText(sec.title || '').toLowerCase();
      const tBase = t.replace(/\s*\[[^\]]*\]\s*/g, '').replace(/\s*\([^)]*\)\s*/g, '').trim();
      if (
        t === target ||
        (baseTarget.length >= 4 && tBase === baseTarget) ||
        (shortTarget.length >= 4 && tBase === shortTarget)
      ) {
        matchedSec = sec;
        return;
      }
      if (Array.isArray(sec.children)) visit(sec.children);
      if (matchedSec) return;
    }
  };
  visit(detail.sections);
  if (!matchedSec) return '';

  const cutMechanicalTail = (raw) => {
    const lines = String(raw || '')
      .split('\n')
      .map((l) => cleanText(l))
      .filter(Boolean);
    const loreLines = [];
    for (const line of lines) {
      if (
        /^(Увеличение характеристик|Возраст|Мировоззрение|Размер|Скорость|Тёмное зрение|Превосходное тёмное зрение|Языки|Дьявольское наследие|Наследие |Магия Бездны|Внешний вид|Звероподобный)(?=\s|\.|,|:|$)/i.test(
          line
        )
      ) {
        break;
      }
      loreLines.push(line);
    }
    return loreLines.join(' ').trim();
  };

  if (Array.isArray(matchedSec.body) && matchedSec.body.length > 0) {
    const intro = cutMechanicalTail(matchedSec.body[0]);
    if (intro) return intro;
  }

  if (Array.isArray(matchedSec.children) && matchedSec.children.length > 0) {
    for (const ch of matchedSec.children) {
      const chTitle = cleanText(ch.title || '').toLowerCase();
      if (chTitle.startsWith('особенности') || chTitle.startsWith('имена') || chTitle.includes('черта')) continue;
      if (Array.isArray(ch.body) && ch.body.length > 0) {
        const intro = cutMechanicalTail(ch.body[0]);
        if (intro) return intro;
      }
    }
  }
  return '';
}

// Compile Races (all 54 with subraces, subrace descriptions, subraceOptional, traits, flexible ASI, skills, languages)
const compiledRaces = uiIndex.races.map((r) => {
  const detailPath = path.join(NORM, 'races', `${r.slug}.json`);
  const d = fs.existsSync(detailPath) ? readJson(detailPath) : {};
  const hasSubrace = Boolean(d.has_subrace && Array.isArray(d.subraces) && d.subraces.length > 0);
  return {
    slug: r.slug,
    nameRu: r.name.ru,
    nameEn: r.name.en,
    source: r.source?.code || 'PHB',
    description: cleanText((d.description || '').split('\n')[0]),
    size: d.size || 'medium',
    speed: d.speed || r.speed || 30,
    speedFly: d.speed_fly || r.speed_fly || 0,
    speedSwim: d.speed_swim || r.speed_swim || 0,
    darkvision: d.darkvision || 0,
    draconicAncestry: (d.draconic_ancestry || []).map((da) => ({
      nameRu: cleanText(da.name_ru),
      damageType: da.damage_type,
      resistance: da.resistance,
      breath: cleanText(da.breath)
    })),
    abilityScores: d.ability_scores || r.ability_scores || {},
    languages: d.languages || ['common'],
    skillProficiencies: d.skill_proficiencies || [],
    weaponProficiencies: d.weapon_proficiencies || [],
    armorProficiencies: d.armor_proficiencies || [],
    toolProficiencies: d.tool_proficiencies || [],
    resistances: d.resistances || [],
    traits: (d.traits || []).map((t) => ({
      nameRu: cleanText(t.name_ru),
      body: cleanText(t.body)
    })),
    hasSubrace,
    subraceOptional: hasSubrace ? Boolean(d.subrace_optional) : false,
    subraces: (() => {
      const rawSubs = d.subraces || [];
      const codeCounts = {};
      for (const s of rawSubs) {
        const c = s.code || s.name_ru || 'sub';
        codeCounts[c] = (codeCounts[c] || 0) + 1;
      }
      const usedCodes = new Set();
      return rawSubs.map((sr, idx) => {
        const rawCode = sr.code || 'sub';
        let uniqueCode = rawCode;
        if (codeCounts[rawCode] > 1 || usedCodes.has(uniqueCode)) {
          const slugName = cleanText(sr.name_ru || String(idx))
            .toLowerCase()
            .replace(/[^a-zа-яё0-9]+/gi, '-')
            .replace(/^-|-$/g, '');
          uniqueCode = `${rawCode}-${slugName || idx}`;
        }
        usedCodes.add(uniqueCode);
        const srName = cleanText(sr.name_ru);
        const srTraits = (sr.traits || []).map((t) => ({
          nameRu: cleanText(t.name_ru),
          body: cleanText(t.body)
        }));
        if (srTraits.length === 0 && Array.isArray(sr.innate_spells) && sr.innate_spells.length > 0) {
          const spellList = sr.innate_spells
            .map((sp) => `${sp.spell_ru || sp.spell_en}${sp.min_char_level > 1 ? ` (с ${sp.min_char_level} ур.)` : ' (заговор)'}`)
            .join(', ');
          srTraits.push({
            nameRu: 'Врождённое колдовство подрасы',
            body: `Вы получаете доступ к заклинаниям наследия: ${spellList}.`
          });
        }
        return {
          code: uniqueCode,
          nameRu: srName,
          description: extractSubraceDescription(d, srName, r.name.ru),
          abilityScores: sr.ability_scores || {},
          asiReplacesRace: Boolean(sr.asi_replaces_race),
          speed: sr.speed || null,
          darkvision: sr.darkvision || null,
          resistances: sr.resistances || [],
          traits: srTraits
        };
      });
    })()
  };
});

// Compile Backgrounds (all 70 with parsed skills, tool slots, languages, gold, and clean equipment!)
const fileForBg = (slug) => (slug === 'urchin' ? 'urchin-bg' : slug);

const stripNumberPrefix = (s) => cleanText(String(s || '').replace(/^\d+\.\s*/, ''));

// Pre-read PHB fallback personalization tables for supplement backgrounds lacking their own
const phbPersCache = {};
for (const phbSlug of ['sage', 'noble', 'soldier', 'outlander', 'criminal', 'acolyte', 'folk-hero', 'entertainer']) {
  const fp = path.join(NORM, 'backgrounds', `${phbSlug}.json`);
  if (fs.existsSync(fp)) {
    const pd = readJson(fp);
    if (pd.personalization) {
      phbPersCache[phbSlug] = {
        bgNameRu: pd.name?.ru || phbSlug,
        source: pd.source?.code || 'PHB',
        traits: (pd.personalization.traits || []).map(stripNumberPrefix).filter(Boolean),
        ideals: (pd.personalization.ideals || []).map(stripNumberPrefix).filter(Boolean),
        bonds: (pd.personalization.bonds || []).map(stripNumberPrefix).filter(Boolean),
        flaws: (pd.personalization.flaws || []).map(stripNumberPrefix).filter(Boolean)
      };
    }
  }
}

function pickFallbackPhbSlug(bgSkills) {
  const s = new Set(bgSkills || []);
  if (s.has('arcana') || s.has('history') || s.has('investigation')) return 'sage';
  if (s.has('persuasion') && s.has('history')) return 'noble';
  if (s.has('athletics') || s.has('intimidation')) return 'soldier';
  if (s.has('survival') || s.has('nature') || s.has('animal_handling')) return 'outlander';
  if (s.has('stealth') || s.has('deception') || s.has('sleight_of_hand')) return 'criminal';
  if (s.has('performance') || s.has('acrobatics')) return 'entertainer';
  if (s.has('religion') || s.has('insight')) return 'acolyte';
  return 'folk-hero';
}

const compiledBackgrounds = uiIndex.backgrounds.map((bg) => {
  const detailPath = path.join(NORM, 'backgrounds', `${fileForBg(bg.slug)}.json`);
  const d = fs.existsSync(detailPath) ? readJson(detailPath) : {};
  const details = Array.isArray(d.details) ? d.details : [];

  let languageChoices = 0;
  let toolFixed = [];
  let toolChoicePool = null;
  let startingGold = 10;
  let equipmentItems = [];
  let equipmentChoicePool = null;

  for (const line of details) {
    const low = line.toLowerCase();
    if (low.startsWith('языки:')) {
      if (low.includes('два')) languageChoices = 2;
      else if (low.includes('один')) languageChoices = 1;
      else if (low.includes('три')) languageChoices = 3;
    } else if (low.startsWith('владение инструментами:')) {
      const body = line.replace(/^владение инструментами:\s*/i, '').replace(/\.$/, '');
      if (low.includes('музыкальн')) toolChoicePool = 'musical_instruments';
      else if (low.includes('игров')) toolChoicePool = 'gaming_sets';
      else if (low.includes('ремеслен')) toolChoicePool = 'artisan_tools';

      for (const part of body.split(',')) {
        const p = part.trim();
        const pl = p.toLowerCase();
        if (!p) continue;
        if (pl.includes('один') || pl.includes('выбор') || pl.includes('вид')) continue;
        toolFixed.push(capFirst(p));
      }
    } else if (low.startsWith('снаряжение:')) {
      const body = line.replace(/^снаряжение:\s*/i, '').replace(/\.$/, '');
      const gm = body.match(/(\d+)\s*зм/i);
      if (gm) startingGold = Number(gm[1]);

      // Split top-level commas (outside parentheses), merging Russian subordinate clauses
      const rawTokens = [];
      let depth = 0;
      let cur = '';
      for (const ch of body) {
        if (ch === '(') depth++;
        if (ch === ')') depth = Math.max(0, depth - 1);
        if (ch === ',' && depth === 0) {
          rawTokens.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      if (cur.trim()) rawTokens.push(cur.trim());

      const parts = [];
      for (const tok of rawTokens) {
        if (
          parts.length > 0 &&
          /^(на котор|котор|с котор|в котор|о котор|где\b|что\b|чтобы\b|подарен|украшен|доказывающ)/i.test(tok)
        ) {
          parts[parts.length - 1] += ', ' + tok;
        } else {
          parts.push(tok);
        }
      }

      for (const rawPart of parts) {
        const pl = rawPart.toLowerCase();
        if (pl.includes('зм') && (pl.includes('кошел') || pl.includes('монет') || /^\d+\s*зм$/i.test(pl))) {
          continue; // Gold already routed to coins
        }
        if ((pl.includes('музыкальный инструмент') || pl.includes('музыкальные инструменты')) && (pl.includes('выбор') || !equipmentChoicePool)) {
          equipmentChoicePool = 'musical_instruments';
          continue;
        }
        if ((pl.includes('ремесленные инструменты') || pl.includes('инструменты ремесленника')) && (pl.includes('выбор') || !equipmentChoicePool)) {
          equipmentChoicePool = 'artisan_tools';
          continue;
        }
        if (pl.includes('игровой набор') && (pl.includes('выбор') || !equipmentChoicePool)) {
          equipmentChoicePool = 'gaming_sets';
          continue;
        }
        const cleaned = capFirst(rawPart);
        if (cleaned) equipmentItems.push(cleaned);
      }
    }
  }

  const hasOwnPers = d.personalization && (d.personalization.traits?.length || d.personalization.ideals?.length);
  let personalization;
  if (hasOwnPers) {
    personalization = {
      sourceLabel: `Предыстория «${bg.name.ru}» (${bg.source?.code || 'PHB'})`,
      isFallback: false,
      traits: (d.personalization.traits || []).map(stripNumberPrefix).filter(Boolean),
      ideals: (d.personalization.ideals || []).map(stripNumberPrefix).filter(Boolean),
      bonds: (d.personalization.bonds || []).map(stripNumberPrefix).filter(Boolean),
      flaws: (d.personalization.flaws || []).map(stripNumberPrefix).filter(Boolean)
    };
  } else {
    const fb = phbPersCache[pickFallbackPhbSlug(bg.skill_proficiencies)] || phbPersCache.sage;
    personalization = {
      sourceLabel: `Набор близкой предыстории «${fb.bgNameRu}» (${fb.source})`,
      isFallback: true,
      traits: fb.traits,
      ideals: fb.ideals,
      bonds: fb.bonds,
      flaws: fb.flaws
    };
  }

  return {
    slug: bg.slug,
    nameRu: bg.name.ru,
    nameEn: bg.name.en,
    source: bg.source?.code || 'PHB',
    skills: bg.skill_proficiencies || [],
    toolFixed,
    toolChoicePool,
    languageChoices,
    startingGold,
    equipmentItems,
    equipmentChoicePool,
    rawEquipmentText: cleanText(d.equipment?.text || ''),
    description: cleanText(d.description || ''),
    feature: d.ability
      ? {
          title: capFirst(String(d.ability.title || '').toLowerCase()),
          body: cleanText(d.ability.body || '')
        }
      : null,
    personalization
  };
});

// Normalize Weapons, Armor, Tools
const parseWeight = (w) => {
  if (!w) return 0;
  const s = String(w).replace(',', '.');
  if (s.includes('1/2')) return 0.5;
  if (s.includes('1/4')) return 0.25;
  const m = s.match(/[\d.]+/);
  return m ? Number(m[0]) : 0;
};

const weapons = (weaponsRaw.items || weaponsRaw).map((w) => ({
  slug: w.slug,
  nameRu: capFirst(w.name_ru),
  cost: w.cost || '',
  damage: w.damage || '1d4',
  damageType: w.damage_type || 'дробящий',
  weightLb: parseWeight(w.weight),
  properties: w.properties || [],
  category: w.category || 'simple', // 'simple' | 'martial'
  subcategory: w.subcategory || 'melee' // 'melee' | 'ranged'
}));

const armor = (armorRaw.items || armorRaw).map((a) => {
  const acStr = String(a.ac || '11');
  const baseMatch = acStr.match(/\d+/);
  const baseAc = baseMatch ? Number(baseMatch[0]) : 11;
  const addDex = acStr.toLowerCase().includes('лов');
  const maxDex = acStr.includes('макс') ? 2 : addDex ? 99 : 0;
  return {
    slug: a.slug,
    nameRu: capFirst(a.name_ru),
    cost: a.cost || '',
    baseAc,
    addDex,
    maxDex,
    strRequired: a.str_required || null,
    stealthDisadvantage: Boolean(a.stealth_disadvantage),
    weightLb: parseWeight(a.weight),
    category: a.category || 'light'
  };
});

const tools = (toolsRaw.items || toolsRaw).map((t) => ({
  slug: t.slug,
  nameRu: capFirst(t.name_ru),
  cost: t.cost || '',
  weightLb: parseWeight(t.weight),
  category: t.category || 'misc'
}));

const usedEquipSlugs = new Set();
const equipment = (equipRaw.items || equipRaw).map((e, idx) => {
  let uSlug = String(e.slug || `eq-${idx}`);
  if (usedEquipSlugs.has(uSlug) || /^\d+$/.test(uSlug)) {
    const cleanSlug = cleanText(e.name_ru || uSlug)
      .toLowerCase()
      .replace(/[^a-zа-яё0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
    uSlug = cleanSlug || `eq-${idx}`;
  }
  if (usedEquipSlugs.has(uSlug)) uSlug = `${uSlug}-${idx}`;
  usedEquipSlugs.add(uSlug);
  return {
    slug: uSlug,
    nameRu: capFirst(e.name_ru),
    cost: e.cost || '',
    weightLb: parseWeight(e.weight),
    category: e.category || 'equipment'
  };
});

// Deduplicate Languages
const seenLangs = new Set();
const languages = [];
for (const l of uiIndex.languages || []) {
  const name = capFirst(l.name_ru);
  if (!name || seenLangs.has(name.toLowerCase())) continue;
  seenLangs.add(name.toLowerCase());
  languages.push({
    slug: l.slug,
    nameRu: name,
    category: l.category || 'standard',
    script: l.script || ''
  });
}

// Conditions (15 conditions with clean semantic icon keys & mods, zero emojis!)
const COND_ICON_KEYS = {
  blinded: 'eye-off',
  charmed: 'spark',
  deafened: 'ear-off',
  exhaustion: 'weight',
  frightened: 'alert',
  grappled: 'lock',
  incapacitated: 'ban',
  invisible: 'ghost',
  paralyzed: 'bolt',
  petrified: 'stone',
  poisoned: 'flask',
  prone: 'arrow-down',
  restrained: 'chain',
  stunned: 'dizzy',
  unconscious: 'moon'
};

const conditions = (condRaw.items || condRaw.conditions || uiIndex.conditions || []).map((c) => {
  const enrich = condEnrich[c.slug] || {};
  return {
    slug: c.slug,
    nameRu: capFirst(c.name_ru),
    iconKey: COND_ICON_KEYS[c.slug] || 'alert',
    description: cleanText(c.description),
    mods: enrich.mods || {}
  };
});

// 13 Canonical Damage Types (Vector icon keys, zero emojis)
const damageTypes = [
  { id: 'bludgeoning', nameRu: 'Дробящий', shortRu: 'Дроб.' },
  { id: 'piercing', nameRu: 'Колющий', shortRu: 'Кол.' },
  { id: 'slashing', nameRu: 'Рубящий', shortRu: 'Руб.' },
  { id: 'acid', nameRu: 'Кислота', shortRu: 'Кисл.' },
  { id: 'cold', nameRu: 'Холод', shortRu: 'Хол.' },
  { id: 'fire', nameRu: 'Огонь', shortRu: 'Огн.' },
  { id: 'force', nameRu: 'Силовое поле', shortRu: 'Сил. поле' },
  { id: 'lightning', nameRu: 'Электричество', shortRu: 'Электр.' },
  { id: 'necrotic', nameRu: 'Некротический', shortRu: 'Некр.' },
  { id: 'poison', nameRu: 'Яд', shortRu: 'Яд' },
  { id: 'psychic', nameRu: 'Психический', shortRu: 'Псих.' },
  { id: 'radiant', nameRu: 'Излучение', shortRu: 'Излуч.' },
  { id: 'thunder', nameRu: 'Звук', shortRu: 'Звук' }
];

// Feats (105 merged with feats_engine)
const feats = (uiIndex.feats || []).map((f) => {
  const detailPath = path.join(NORM, 'feats', `${f.slug}.json`);
  const d = fs.existsSync(detailPath) ? readJson(detailPath) : {};
  const eng = featsEngine[f.slug] || {};
  return {
    slug: f.slug,
    nameRu: f.name?.ru || eng.name_ru || f.slug,
    nameEn: f.name?.en || eng.name_en || '',
    source: f.source?.code || d.source?.code || 'PHB',
    prerequisite: cleanText(f.prerequisite || d.prerequisite || ''),
    summary: cleanText(eng.summary || (Array.isArray(d.description) ? d.description[0] : d.description) || ''),
    effects: eng.effects || []
  };
});

// Compile Spells (all 524 full spells!)
const CLASS_RU_TO_SLUG = {
  'бард': 'bard',
  'варвар': 'barbarian',
  'воин': 'fighter',
  'волшебник': 'wizard',
  'друид': 'druid',
  'жрец': 'cleric',
  'изобретатель': 'artificer',
  'колдун': 'warlock',
  'монах': 'monk',
  'паладин': 'paladin',
  'плут': 'rogue',
  'следопыт': 'ranger',
  'чародей': 'sorcerer'
};

const spellIndexRaw = readJson(path.join(NORM, 'spell_index.json'));
const spellIndexArr = Array.isArray(spellIndexRaw) ? spellIndexRaw : (spellIndexRaw.spells || []);

const compiledSpells = spellIndexArr.map((sp) => {
  const detailPath = path.join(NORM, 'spells', `${sp.slug}.json`);
  const d = fs.existsSync(detailPath) ? readJson(detailPath) : {};
  const timeStr = cleanText(d.casting?.time || '1 действие');
  const tl = timeStr.toLowerCase();
  let actionType = 'action';
  if (tl.includes('бонус')) actionType = 'bonus';
  else if (tl.includes('реакц')) actionType = 'reaction';
  else if (tl.includes('минут') || tl.includes('час')) actionType = 'ritual_long';

  const descText = Array.isArray(d.description) ? d.description.map(cleanText).join('\n\n') : cleanText(d.description || '');
  const diceMatch = descText.match(/\b(\d+d\d+(?:\s*[+-]\s*\d+)?)\b/i);
  let saveAbility = null;
  const saveMatch = descText.match(/спасбросок\s+(Силы|Ловкости|Телосложения|Интеллекта|Мудрости|Харизмы)/i);
  if (saveMatch) {
    const map = { 'силы': 'СИЛ', 'ловкости': 'ЛОВ', 'телосложения': 'ТЕЛ', 'интеллекта': 'ИНТ', 'мудрости': 'МДР', 'харизмы': 'ХАР' };
    saveAbility = map[saveMatch[1].toLowerCase()] || null;
  }

  const classSlugs = (sp.classes || d.classes || [])
    .map((ru) => CLASS_RU_TO_SLUG[String(ru).toLowerCase().trim()])
    .filter(Boolean);

  return {
    slug: sp.slug,
    nameRu: sp.name?.ru || d.name?.ru || sp.slug,
    nameEn: sp.name?.en || d.name?.en || '',
    level: Number(sp.level ?? d.level ?? 0),
    schoolRu: sp.school?.ru || d.school?.ru || 'Универсальная',
    schoolEn: sp.school?.en || d.school?.en || 'evocation',
    classes: classSlugs,
    castingTime: timeStr,
    actionType,
    range: cleanText(d.casting?.range || ''),
    components: sp.components || d.casting?.components || [],
    materials: cleanText(d.casting?.materials || ''),
    duration: cleanText(d.duration || ''),
    concentration: Boolean(sp.concentration || String(d.duration || '').toLowerCase().includes('концентрация')),
    ritual: Boolean(sp.ritual),
    damageFormula: diceMatch ? diceMatch[1] : null,
    saveAbility,
    source: typeof sp.source === 'string' ? sp.source : (d.source?.code || 'PHB'),
    description: descText
  };
});

const effects = effectsRaw.map((e) => ({
  slug: e.slug,
  nameRu: capFirst(e.name_ru),
  nameEn: e.name_en || '',
  category: e.category || 'buff', // 'buff' | 'debuff'
  durationRu: cleanText(e.duration_ru || ''),
  concentration: Boolean(e.concentration),
  hint: cleanText(e.hint || ''),
  mods: e.mods || {},
  source: e.source?.code || 'PHB'
}));

// Interactive Class Feature Pools (Invocations, Maneuvers, Infusions, Fighting Styles, Ranger Enemy/Terrain, Metamagic, Pact Boons)
const invocationsRaw = readJson(path.join(RAW, 'eldritch_invocations.json'));
const maneuversRaw = readJson(path.join(RAW, 'maneuvers.json'));
const infusionsRaw = readJson(path.join(RAW, 'infusions.json'));

const featurePools = {
  invocations: (invocationsRaw.invocations || []).map((inv) => ({
    slug: inv.slug,
    nameRu: cleanText(inv.name_ru),
    prerequisiteRu: cleanText(inv.prerequisite_ru || ''),
    summary: cleanText(inv.body_ru || ''),
    grantsSpell: inv.grants_spell
      ? {
          slug: inv.grants_spell.slug,
          nameRu: cleanText(inv.grants_spell.name_ru),
          level: inv.grants_spell.level,
          mode: inv.grants_spell.mode
        }
      : null
  })),
  maneuvers: (maneuversRaw.maneuvers || []).map((m) => ({
    slug: m.slug,
    nameRu: cleanText(m.name_ru),
    summary: cleanText(m.description_ru || '')
  })),
  infusions: (infusionsRaw.infusions || []).map((inf) => ({
    slug: inf.slug,
    nameRu: cleanText(inf.name_ru),
    minLevel: Number(inf.min_level || 2),
    itemRu: cleanText(inf.item_ru || ''),
    attunement: Boolean(inf.attunement),
    summary: cleanText((inf.body_ru || '').split('\n')[0])
  })),
  fightingStyles: [
    {
      slug: 'archery',
      nameRu: 'Стрельба',
      classes: ['fighter', 'ranger'],
      summary: '+2 к броскам атаки дальнобойным оружием.'
    },
    {
      slug: 'defense',
      nameRu: 'Оборона',
      classes: ['fighter', 'paladin', 'ranger'],
      summary: '+1 к Классу Доспеха (КД), пока вы носите доспех.'
    },
    {
      slug: 'dueling',
      nameRu: 'Дуэлянт',
      classes: ['fighter', 'paladin', 'ranger'],
      summary: '+2 к броскам урона одноручным рукопашным оружием, если в другой руке нет оружия.'
    },
    {
      slug: 'great-weapon',
      nameRu: 'Сражение большим оружием',
      classes: ['fighter', 'paladin'],
      summary: 'Перебрасывайте 1 и 2 на костях урона двуручным или полуторным оружием в двух руках.'
    },
    {
      slug: 'protection',
      nameRu: 'Защита',
      classes: ['fighter', 'paladin'],
      summary: 'Со щитом в руке реакцией накладываете помеху на атаку по союзнику в пределах 5 футов.'
    },
    {
      slug: 'two-weapon',
      nameRu: 'Сражение двумя оружиями',
      classes: ['fighter', 'ranger'],
      summary: 'Добавляйте модификатор характеристики к урону атаки вторым оружием.'
    },
    {
      slug: 'blind-fighting',
      nameRu: 'Слепой бой (TCE)',
      classes: ['fighter', 'paladin', 'ranger'],
      summary: 'Слепое зрение в радиусе 10 футов (видите невидимых и в темноте).'
    }
  ],
  favoredEnemies: [
    { slug: 'aberrations', nameRu: 'Аберрации', suggestedLang: 'Глубинная речь' },
    { slug: 'beasts', nameRu: 'Звери', suggestedLang: '' },
    { slug: 'celestials', nameRu: 'Небожители', suggestedLang: 'Небесный' },
    { slug: 'constructs', nameRu: 'Конструкты', suggestedLang: '' },
    { slug: 'dragons', nameRu: 'Драконы', suggestedLang: 'Драконий' },
    { slug: 'elementals', nameRu: 'Элементали', suggestedLang: 'Первичный' },
    { slug: 'fey', nameRu: 'Феи', suggestedLang: 'Сильван' },
    { slug: 'fiends', nameRu: 'Исчадия', suggestedLang: 'Инфернальный' },
    { slug: 'giants', nameRu: 'Великаны', suggestedLang: 'Великаний' },
    { slug: 'monstrosities', nameRu: 'Чудовища', suggestedLang: '' },
    { slug: 'oozes', nameRu: 'Слизи', suggestedLang: '' },
    { slug: 'plants', nameRu: 'Растения', suggestedLang: '' },
    { slug: 'undead', nameRu: 'Нежить', suggestedLang: '' },
    { slug: 'humanoids', nameRu: 'Гуманоиды (2 расы, напр. гоблиноиды и орки)', suggestedLang: 'Гоблинский' }
  ],
  favoredTerrains: [
    { slug: 'arctic', nameRu: 'Арктика' },
    { slug: 'coast', nameRu: 'Побережье' },
    { slug: 'desert', nameRu: 'Пустыня' },
    { slug: 'forest', nameRu: 'Лес' },
    { slug: 'grassland', nameRu: 'Луга' },
    { slug: 'mountain', nameRu: 'Горы' },
    { slug: 'swamp', nameRu: 'Болото' },
    { slug: 'underdark', nameRu: 'Подземье' }
  ],
  metamagic: [
    { slug: 'careful', nameRu: 'Осторожное заклинание', summary: '1 ЕЧ: выбранные союзники автоматически преуспевают в спасброске.' },
    { slug: 'distant', nameRu: 'Дальнобойное заклинание', summary: '1 ЕЧ: удваивает дистанцию заклинания (касание → 30 фт.).' },
    { slug: 'empowered', nameRu: 'Усиленное заклинание', summary: '1 ЕЧ: переброс до мод. Харизмы костей урона.' },
    { slug: 'extended', nameRu: 'Продлённое заклинание', summary: '1 ЕЧ: удваивает длительность заклинания (до 24 часов).' },
    { slug: 'heightened', nameRu: 'Возвышенное заклинание', summary: '3 ЕЧ: одна цель совершает первый спасбросок с помехой.' },
    { slug: 'quickened', nameRu: 'Ускоренное заклинание', summary: '2 ЕЧ: накладываете заклинание за 1 действие бонусным действием.' },
    { slug: 'subtle', nameRu: 'Неуловимое заклинание', summary: '1 ЕЧ: накладываете заклинание без вербальных и соматических компонентов.' },
    { slug: 'twinned', nameRu: 'Сдвоенное заклинание', summary: 'ЕЧ = круг (1 для заговора): заклинание с одной целью поражает вторую цель.' }
  ],
  pactBoons: [
    { slug: 'blade', nameRu: 'Договор клинка', summary: 'Призываете магическое оружие договора в пустую руку (владеете им).' },
    { slug: 'chain', nameRu: 'Договор цепи', summary: 'Ритуал «Поиск фамильяра» с особыми формами (бес, квазит, псевдодракон, спрайт).' },
    { slug: 'tome', nameRu: 'Договор гримуара', summary: 'Книга теней: выберите 3 любых заговора из списков любых классов.' },
    { slug: 'talisman', nameRu: 'Договор талисмана (TCE)', summary: 'Амулет даёт +1d4 к проваленной проверке характеристики.' }
  ],
  huntersPrey: [
    { slug: 'colossus', nameRu: 'Убийца колоссов', summary: 'Раз в ход +1d8 урона цели, у которой хиты ниже максимума.' },
    { slug: 'giant', nameRu: 'Убийца великанов', summary: 'Реакцией атакуете Большое или крупнее существо в 5 фт., промахнувшееся по вам.' },
    { slug: 'horde', nameRu: 'Сокрушитель орд', summary: 'Раз в ход дополнительная атака по другому существу в 5 фт. от первой цели.' }
  ]
};

const compendium = {
  schemaVersion: '1.2.0',
  edition: '5e-2014',
  sources: sourcesRaw,
  packs: PACKS,
  classes: compiledClasses,
  subclasses: compiledSubclasses,
  races: compiledRaces,
  backgrounds: compiledBackgrounds,
  weapons,
  armor,
  tools,
  equipment,
  featurePools,
  pools: {
    gaming_sets: (poolsRaw.gaming_sets || []).map((x) => capFirst(x.name_ru)),
    musical_instruments: (poolsRaw.musical_instruments || []).map((x) => capFirst(x.name_ru)),
    artisan_tools: (poolsRaw.artisan_tools || []).map((x) => capFirst(x.name_ru)),
    other_tools: (poolsRaw.other_tools || []).map((x) => capFirst(x.name_ru))
  },
  languages,
  conditions,
  effects,
  damageTypes,
  feats
};

fs.writeFileSync(path.join(OUT, 'compendium.json'), JSON.stringify(compendium), 'utf8');
fs.writeFileSync(path.join(OUT, 'spells-full.json'), JSON.stringify(compiledSpells), 'utf8');

console.log('=== Compiled Grimoire Database ===');
console.log('compendium.json:', (fs.statSync(path.join(OUT, 'compendium.json')).size / 1024).toFixed(1), 'KB');
console.log('spells-full.json:', (fs.statSync(path.join(OUT, 'spells-full.json')).size / 1024).toFixed(1), 'KB');
console.log({
  classes: compiledClasses.length,
  subclasses: compiledSubclasses.length,
  races: compiledRaces.length,
  backgrounds: compiledBackgrounds.length,
  weapons: weapons.length,
  armor: armor.length,
  tools: tools.length,
  packs: Object.keys(PACKS).length,
  feats: feats.length,
  conditions: conditions.length,
  spells: compiledSpells.length
});
