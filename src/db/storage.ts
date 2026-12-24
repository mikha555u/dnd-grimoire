import Dexie, { type Table } from 'dexie';
import type { CharacterSheet } from '../types/dnd';

class GrimoireDatabase extends Dexie {
  characters!: Table<CharacterSheet, string>;

  constructor() {
    super('GrimoireDnd5eDB');
    this.version(1).stores({
      characters: 'id, updatedAt, name, classSlug, level'
    });
  }
}

export const db = new GrimoireDatabase();

let syncChannel: BroadcastChannel | null = null;
try {
  if (typeof BroadcastChannel !== 'undefined') {
    syncChannel = new BroadcastChannel('grimoire-party-sync');
  }
} catch {
  syncChannel = null;
}

export function notifyTabsSync() {
  syncChannel?.postMessage({ type: 'CHARACTERS_UPDATED', ts: Date.now() });
}

export function onTabsSync(cb: () => void): () => void {
  if (!syncChannel) return () => {};
  const handler = () => cb();
  syncChannel.addEventListener('message', handler);
  return () => syncChannel.removeEventListener('message', handler);
}

// Demo party of 4 level-5 characters for testing the DM Table and Character Sheet
export function createStarterParty(): CharacterSheet[] {
  const now = Date.now();
  return [
    {
      id: 'demo_lyra',
      updatedAt: now - 3000,
      edition: '5e-2014',
      name: 'Лира Вейл',
      playerName: 'Аня',
      alignment: 'NG',
      level: 5,
      xp: 6500,
      portraitCrest: 'moon',
      classSlug: 'cleric',
      subclassSlug: 'cleric-домен-сумерек',
      raceSlug: 'human',
      subraceCode: null,
      backgroundSlug: 'acolyte',
      abilities: { str: 14, dex: 10, con: 14, int: 10, wis: 18, cha: 12 },
      savingThrowProficiencies: ['wis', 'cha'],
      skillProficiencies: ['insight', 'religion', 'perception', 'medicine'],
      skillExpertise: [],
      languages: ['Общий', 'Небесный', 'Эльфийский'],
      toolProficiencies: [],
      armorProficiencies: ['light', 'medium', 'heavy', 'shield'],
      weaponProficiencies: ['simple', 'martial'],
      equippedArmorSlug: 'чешуйчатый',
      shieldEquipped: true,
      mageArmorActive: false,
      acBonus: 0,
      maxHp: 38,
      currentHp: 31,
      tempHp: 6,
      hitDiceUsed: 1,
      deathSaves: { successes: 0, failures: 0 },
      inspiration: true,
      exhaustion: 0,
      speed: 30,
      darkvision: 300,
      resistances: [],
      immunities: [],
      vulnerabilities: [],
      conditions: [],
      activeEffects: ['bless'],
      concentrationSpell: 'Благословение',
      attacks: [
        {
          id: 'atk_1',
          weaponSlug: 'боевой-молот',
          nameRu: 'Боевой молот',
          ability: 'str',
          proficient: true,
          magicBonus: 0,
          damageDice: '1d8',
          damageType: 'дробящий',
          properties: ['Универсальное (1d10)']
        }
      ],
      inventory: [
        { id: 'i1', nameRu: 'Чешуйчатый доспех', qty: 1, weightLb: 45 },
        { id: 'i2', nameRu: 'Щит с серебряным полумесяцем', qty: 1, weightLb: 6 },
        { id: 'i3', nameRu: 'Священный символ Сумерек', qty: 1, weightLb: 1 },
        { id: 'i4', nameRu: 'Зелье лечения (2d4+2)', qty: 2, weightLb: 0.5 },
        { id: 'i5', nameRu: 'Рационы (1 день)', qty: 6, weightLb: 2 },
        { id: 'i6', nameRu: 'Верёвка пеньковая (50 футов)', qty: 1, weightLb: 10 }
      ],
      coins: { cp: 14, sp: 8, ep: 0, gp: 42, pp: 0 },
      cantrips: ['sacred-flame', 'guidance', 'thaumaturgy', 'toll-the-dead'],
      knownOrPreparedSpells: ['bless', 'healing-word', 'cure-wounds', 'guiding-bolt', 'spiritual-weapon', 'lesser-restoration', 'spirit-guardians', 'revivify'],
      spellSlots: [
        { level: 1, max: 4, used: 2 },
        { level: 2, max: 3, used: 1 },
        { level: 3, max: 2, used: 0 }
      ],
      resources: [{ id: 'channel_divinity', nameRu: 'Божественный канал', current: 1, max: 1, reset: 'short' }],
      featSlugs: [],
      traitsAndFeatures: [
        { source: 'Домен Сумерек', title: 'Сумеречное святилище', body: 'Действием создаёте сферу сумерек 30 фт., дарующую союзникам 1d6+5 временных хитов или снимающую очарование/испуг.' },
        { source: 'Прислужник', title: 'Приют для верующих', body: 'Бесплатное исцеление и кров в храмах вашей веры.' }
      ],
      notes: {
        personality: 'Всегда держу наготове флягу и перевязочный набор для любого раненого путника.',
        ideals: 'Сострадание. Тьма отступает там, где люди прикрывают спины друг другу.',
        bonds: 'Старая часовня на окраине Валлаки и её прихожане.',
        flaws: 'Беру на себя чужую вину, даже когда спасти всех было невозможно.',
        backstory: '',
        sessionNotes: 'Алмаз на 300 ЗМ для «Возрождения» лежит в поясном кошеле.'
      }
    },
    {
      id: 'demo_torgrim',
      updatedAt: now - 2000,
      edition: '5e-2014',
      name: 'Торгрим Железнобород',
      playerName: 'Макс',
      alignment: 'LG',
      level: 5,
      xp: 6500,
      portraitCrest: 'axe',
      classSlug: 'fighter',
      subclassSlug: 'fighter-мастер-боевых-искусств',
      raceSlug: 'dwarf',
      subraceCode: 'mountain-dwarf',
      backgroundSlug: 'folk-hero',
      abilities: { str: 18, dex: 12, con: 16, int: 10, wis: 12, cha: 8 },
      savingThrowProficiencies: ['str', 'con'],
      skillProficiencies: ['athletics', 'survival', 'animal_handling', 'perception'],
      skillExpertise: [],
      languages: ['Общий', 'Дварфийский'],
      toolProficiencies: ['Инструменты кузнеца'],
      armorProficiencies: ['light', 'medium', 'heavy', 'shield'],
      weaponProficiencies: ['simple', 'martial'],
      equippedArmorSlug: 'латы',
      shieldEquipped: true,
      mageArmorActive: false,
      acBonus: 0,
      maxHp: 49,
      currentHp: 17,
      tempHp: 0,
      hitDiceUsed: 2,
      deathSaves: { successes: 0, failures: 0 },
      inspiration: false,
      exhaustion: 0,
      speed: 25,
      darkvision: 60,
      resistances: ['poison'],
      immunities: [],
      vulnerabilities: [],
      conditions: ['poisoned'],
      concentrationSpell: null,
      attacks: [
        {
          id: 'atk_t1',
          weaponSlug: 'боевой-топор',
          nameRu: 'Боевой топор +1',
          ability: 'str',
          proficient: true,
          magicBonus: 1,
          damageDice: '1d8',
          damageType: 'рубящий',
          properties: ['Универсальное (1d10)']
        },
        {
          id: 'atk_t2',
          weaponSlug: 'ручной-топор',
          nameRu: 'Ручной топор',
          ability: 'str',
          proficient: true,
          magicBonus: 0,
          damageDice: '1d6',
          damageType: 'рубящий',
          properties: ['Лёгкое', 'Метательное (20/60)']
        }
      ],
      inventory: [
        { id: 't1', nameRu: 'Полные латы', qty: 1, weightLb: 65 },
        { id: 't2', nameRu: 'Тяжёлый стальной щит', qty: 1, weightLb: 6 },
        { id: 't3', nameRu: 'Инструменты кузнеца', qty: 1, weightLb: 8 },
        { id: 't4', nameRu: 'Ломик и молоток', qty: 1, weightLb: 8 },
        { id: 't5', nameRu: 'Факел', qty: 8, weightLb: 1 },
        { id: 't6', nameRu: 'Большое зелье лечения', qty: 1, weightLb: 0.5 },
        { id: 't7', nameRu: 'Противоядие', qty: 1, weightLb: 0.1 }
      ],
      coins: { cp: 5, sp: 12, ep: 0, gp: 28, pp: 0 },
      cantrips: [],
      knownOrPreparedSpells: [],
      spellSlots: [],
      resources: [
        { id: 'superiority', nameRu: 'Кости превосходства (d8)', current: 2, max: 4, reset: 'short' },
        { id: 'second_wind', nameRu: 'Второе дыхание', current: 1, max: 1, reset: 'short' },
        { id: 'action_surge', nameRu: 'Всплеск действий', current: 0, max: 1, reset: 'short' }
      ],
      featSlugs: [],
      traitsAndFeatures: [
        { source: 'Воин 5', title: 'Дополнительная атака', body: 'Две атаки при совершении действия Атака в свой ход.' },
        { source: 'Дварф', title: 'Дварфийская устойчивость', body: 'Преимущество на спасброски от яда и сопротивление урону ядом.' }
      ],
      notes: {
        personality: 'Оцениваю надёжность человека по тому, в каком состоянии он держит своё оружие.',
        ideals: 'Долг. Щит воина стоит между чудовищем и теми, кто слабее.',
        bonds: 'Кузница клана Железнобородов в предгорьях Хребта Мира.',
        flaws: 'Никогда не отступаю из схватки первым, даже когда расклад безнадёжен.',
        backstory: '',
        sessionNotes: ''
      }
    },
    {
      id: 'demo_kael',
      updatedAt: now - 1000,
      edition: '5e-2014',
      name: 'Каэль Ночной Ветер',
      playerName: 'Дима',
      alignment: 'CN',
      level: 5,
      xp: 6500,
      portraitCrest: 'dagger',
      classSlug: 'rogue',
      subclassSlug: 'rogue-мистический-ловкач',
      raceSlug: 'elf',
      subraceCode: 'high-elf',
      backgroundSlug: 'criminal',
      abilities: { str: 8, dex: 18, con: 12, int: 14, wis: 12, cha: 13 },
      savingThrowProficiencies: ['dex', 'int'],
      skillProficiencies: ['stealth', 'sleight_of_hand', 'perception', 'investigation', 'deception', 'acrobatics'],
      skillExpertise: ['stealth', 'perception'],
      languages: ['Общий', 'Эльфийский', 'Воровской жаргон', 'Подземный'],
      toolProficiencies: ['Воровские инструменты', 'Игральные кости'],
      armorProficiencies: ['light'],
      weaponProficiencies: ['simple', 'Рапира', 'Короткий меч', 'Длинный меч', 'Длинный лук'],
      equippedArmorSlug: 'проклёпанный-кожаный',
      shieldEquipped: false,
      mageArmorActive: false,
      acBonus: 0,
      maxHp: 33,
      currentHp: 33,
      tempHp: 0,
      hitDiceUsed: 0,
      deathSaves: { successes: 0, failures: 0 },
      inspiration: true,
      exhaustion: 0,
      speed: 30,
      darkvision: 60,
      resistances: [],
      immunities: [],
      vulnerabilities: [],
      conditions: [],
      concentrationSpell: null,
      attacks: [
        {
          id: 'atk_k1',
          weaponSlug: 'рапира',
          nameRu: 'Рапира',
          ability: 'dex',
          proficient: true,
          magicBonus: 0,
          damageDice: '1d8',
          damageType: 'колющий',
          properties: ['Фехтовальное', 'Скрытая атака +3d6']
        },
        {
          id: 'atk_k2',
          weaponSlug: 'короткий-лук',
          nameRu: 'Короткий лук',
          ability: 'dex',
          proficient: true,
          magicBonus: 0,
          damageDice: '1d6',
          damageType: 'колющий',
          properties: ['Двуручное', 'Боеприпас (80/320)']
        }
      ],
      inventory: [
        { id: 'k1', nameRu: 'Проклёпанный кожаный доспех', qty: 1, weightLb: 13 },
        { id: 'k2', nameRu: 'Воровские инструменты', qty: 1, weightLb: 1 },
        { id: 'k3', nameRu: 'Стрелы в колчане', qty: 18, weightLb: 0.05 },
        { id: 'k4', nameRu: 'Шёлковая верёвка с крюком-кошкой', qty: 1, weightLb: 9 },
        { id: 'k5', nameRu: 'Закрытый фонарь + масло', qty: 1, weightLb: 3 }
      ],
      coins: { cp: 0, sp: 19, ep: 0, gp: 115, pp: 2 },
      cantrips: ['mage-hand', 'minor-illusion', 'booming-blade'],
      knownOrPreparedSpells: ['find-familiar', 'disguise-self', 'shield', 'silvery-barbs'],
      spellSlots: [{ level: 1, max: 3, used: 1 }],
      resources: [{ id: 'uncanny_dodge', nameRu: 'Невероятное уклонение (реакция)', current: 1, max: 1, reset: 'short' }],
      featSlugs: [],
      traitsAndFeatures: [
        { source: 'Плут 5', title: 'Скрытая атака (3d6)', body: 'Один раз в ход +3d6 урона при преимуществе или союзнике в 5 футах от врага.' },
        { source: 'Плут 5', title: 'Невероятное уклонение', body: 'Реакцией уменьшаете вдвое урон от видимого атакующего.' }
      ],
      notes: {
        personality: 'Всегда сажусь спиной к стене и заранее примечаю два выхода из любой комнаты.',
        ideals: 'Свобода. Цепи и замки созданы для того, чтобы их вскрывать.',
        bonds: 'Долг перед старым наставником гильдии в Вратах Балдура.',
        flaws: 'Не могу пройти мимо хорошо охраняемого тайника, даже если времени в обрез.',
        backstory: '',
        sessionNotes: ''
      }
    },
    {
      id: 'demo_vesper',
      updatedAt: now,
      edition: '5e-2014',
      name: 'Веспер Пепельная',
      playerName: 'Соня',
      alignment: 'LN',
      level: 5,
      xp: 6500,
      portraitCrest: 'orb',
      classSlug: 'wizard',
      subclassSlug: 'wizard-школа-прорицания',
      raceSlug: 'tiefling',
      subraceCode: null,
      backgroundSlug: 'sage',
      abilities: { str: 8, dex: 14, con: 12, int: 18, wis: 12, cha: 12 },
      savingThrowProficiencies: ['int', 'wis'],
      skillProficiencies: ['arcana', 'history', 'investigation', 'insight'],
      skillExpertise: [],
      languages: ['Общий', 'Инфернальный', 'Драконий', 'Эльфийский'],
      toolProficiencies: [],
      armorProficiencies: [],
      weaponProficiencies: ['Боевой посох', 'Кинжал', 'Дротик', 'Арбалет, лёгкий', 'Праща'],
      equippedArmorSlug: null,
      shieldEquipped: false,
      mageArmorActive: true,
      acBonus: 0,
      maxHp: 27,
      currentHp: 27,
      tempHp: 0,
      hitDiceUsed: 0,
      deathSaves: { successes: 0, failures: 0 },
      inspiration: false,
      exhaustion: 0,
      speed: 30,
      darkvision: 60,
      resistances: ['fire'],
      immunities: [],
      vulnerabilities: [],
      conditions: [],
      concentrationSpell: 'Ускорение (на Торгриме)',
      attacks: [
        {
          id: 'atk_v1',
          weaponSlug: 'боевой-посох',
          nameRu: 'Боевой посох',
          ability: 'str',
          proficient: true,
          magicBonus: 0,
          damageDice: '1d6',
          damageType: 'дробящий',
          properties: ['Универсальное (1d8)']
        },
        {
          id: 'atk_v2',
          weaponSlug: 'кинжал',
          nameRu: 'Кинжал',
          ability: 'dex',
          proficient: true,
          magicBonus: 0,
          damageDice: '1d4',
          damageType: 'колющий',
          properties: ['Фехтовальное', 'Лёгкое']
        }
      ],
      inventory: [
        { id: 'v1', nameRu: 'Книга заклинаний в латунном переплёте', qty: 1, weightLb: 3 },
        { id: 'v2', nameRu: 'Хрустальная сфера (фокусировка)', qty: 1, weightLb: 3 },
        { id: 'v3', nameRu: 'Жемчужина 100 ЗМ (для Опознания)', qty: 1, weightLb: 0.1 },
        { id: 'v4', nameRu: 'Чернила, перо и пергамент ×10', qty: 1, weightLb: 1 },
        { id: 'v5', nameRu: 'Зелье лечения', qty: 2, weightLb: 0.5 },
        { id: 'v6', nameRu: 'Эликсир силы великана', qty: 1, weightLb: 0.5 },
        { id: 'v7', nameRu: 'Масло точности', qty: 1, weightLb: 0.5 },
        { id: 'v8', nameRu: 'Алхимический огонь', qty: 2, weightLb: 1 }
      ],
      coins: { cp: 3, sp: 10, ep: 0, gp: 64, pp: 0 },
      cantrips: ['fire-bolt', 'ray-of-frost', 'mage-hand', 'prestidigitation'],
      knownOrPreparedSpells: ['shield', 'mage-armor', 'magic-missile', 'detect-magic', 'identify', 'misty-step', 'web', 'fireball', 'haste', 'counterspell'],
      spellSlots: [
        { level: 1, max: 4, used: 2 },
        { level: 2, max: 3, used: 1 },
        { level: 3, max: 2, used: 1 }
      ],
      resources: [
        { id: 'portent', nameRu: 'Знамение (кубы 18 и 4)', current: 2, max: 2, reset: 'long' },
        { id: 'arcane_recovery', nameRu: 'Магическое восстановление', current: 1, max: 1, reset: 'long' }
      ],
      featSlugs: [],
      traitsAndFeatures: [
        { source: 'Школа Прорицания', title: 'Знамение', body: 'После длинного отдыха бросаете 2d20 и можете подменить ими любой бросок видимого существа.' },
        { source: 'Тифлинг', title: 'Адское сопротивление', body: 'Сопротивление урону огнём.' }
      ],
      notes: {
        personality: 'Записываю сны и странные совпадения на полях своего гримуара.',
        ideals: 'Знание. Любое проклятие можно распутать, если найти его первоисточник.',
        bonds: 'Утерянный архив обсерватории Кэндлкипа.',
        flaws: 'Готова шагнуть в смертельную ловушку ради редкого свитка.',
        backstory: '',
        sessionNotes: ''
      }
    }
  ];
}
