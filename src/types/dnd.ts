export type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

export type SkillKey =
  | 'acrobatics'
  | 'animal_handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight_of_hand'
  | 'stealth'
  | 'survival';

export type DamageTypeId =
  | 'bludgeoning'
  | 'piercing'
  | 'slashing'
  | 'acid'
  | 'cold'
  | 'fire'
  | 'force'
  | 'lightning'
  | 'necrotic'
  | 'poison'
  | 'psychic'
  | 'radiant'
  | 'thunder';

export type AbilityScores = Record<AbilityKey, number>;

export interface LoadoutOption {
  id: string;
  label: string;
  weapons?: { slug: string; qty: number }[];
  armor?: string[];
  shield?: boolean;
  pack?: string;
  items?: { nameRu: string; qty: number; weightLb: number }[];
  slotPool?: 'martial_any' | 'martial_melee' | 'simple_any' | 'simple_melee' | 'musical_instruments' | 'artisan_tools' | 'gaming_sets';
  slotDefault?: string;
}

export interface LoadoutChoiceGroup {
  id: string;
  label: string;
  options: LoadoutOption[];
}

export interface ClassLevelFeature {
  level: number;
  nameRu: string;
  body: string;
}

export interface CompendiumClass {
  slug: string;
  nameRu: string;
  nameEn: string;
  source: string;
  roleLabel?: string;
  primaryLabel?: string;
  description: string;
  features?: ClassLevelFeature[];
  tceOptionalSpells?: string[];
  hitDie: number;
  primaryAbilities: AbilityKey[];
  savingThrows: AbilityKey[];
  armorCategories: string[];
  weaponCategories: string[];
  weaponSlugs: string[];
  toolFixed: string[];
  toolChoice: { count: number; pool: string } | null;
  skillChoices: { count: number; pool: SkillKey[] };
  spellcasting: {
    ability: AbilityKey | null;
    progression: 'full' | 'half' | 'artificer' | 'pact' | 'none';
    mode: 'prepared' | 'known' | 'spellbook' | 'pact' | 'none';
    cantripsAt1: number;
    spellsAt1: number;
    ritual: boolean;
  };
  subclassLevel: number;
  resources: {
    id: string;
    nameRu: string;
    maxAt1?: number;
    maxFormula?: string;
    reset: 'short' | 'long';
  }[];
  loadoutChoices: LoadoutChoiceGroup[];
  fixedLoadout: {
    pack: string | null;
    weapons: { slug: string; qty: number }[];
    armor: string[];
    shield: boolean;
    items: { nameRu: string; qty: number; weightLb: number }[];
  };
}

export interface CompendiumSubclass {
  slug: string;
  classSlug: string;
  nameRu: string;
  nameEn: string;
  source: string;
  description?: string;
  subclassSpells?: { slotLevel: number; spells: string[] }[];
  features?: ClassLevelFeature[];
}

export interface RaceTrait {
  nameRu: string;
  body: string;
}

export interface CompendiumSubrace {
  code: string;
  nameRu: string;
  description?: string;
  abilityScores: Record<string, any>;
  asiReplacesRace: boolean;
  speed: number | null;
  darkvision: number | null;
  resistances: string[];
  traits: RaceTrait[];
}

export interface CompendiumRace {
  slug: string;
  nameRu: string;
  nameEn: string;
  source: string;
  description: string;
  size: string;
  speed: number;
  speedFly: number;
  speedSwim?: number;
  darkvision: number;
  draconicAncestry?: { nameRu: string; damageType: string; resistance: string; breath: string }[];
  abilityScores: Record<string, any>;
  languages: string[];
  skillProficiencies: string[];
  weaponProficiencies: string[];
  armorProficiencies: string[];
  toolProficiencies: string[];
  resistances: string[];
  traits: RaceTrait[];
  hasSubrace: boolean;
  subraceOptional?: boolean;
  subraces: CompendiumSubrace[];
}

export interface BackgroundPersonalization {
  sourceLabel: string;
  isFallback: boolean;
  traits: string[];
  ideals: string[];
  bonds: string[];
  flaws: string[];
}

export interface CompendiumBackground {
  slug: string;
  nameRu: string;
  nameEn: string;
  source: string;
  skills: SkillKey[];
  toolFixed: string[];
  toolChoicePool: 'gaming_sets' | 'musical_instruments' | 'artisan_tools' | null;
  languageChoices: number;
  startingGold: number;
  equipmentItems: string[];
  equipmentChoicePool: 'gaming_sets' | 'musical_instruments' | 'artisan_tools' | null;
  rawEquipmentText?: string;
  description: string;
  feature: { title: string; body: string } | null;
  personalization?: BackgroundPersonalization;
}

export interface CompendiumWeapon {
  slug: string;
  nameRu: string;
  cost: string;
  damage: string;
  damageType: string;
  weightLb: number;
  properties: string[];
  category: 'simple' | 'martial';
  subcategory: 'melee' | 'ranged';
}

export interface CompendiumArmor {
  slug: string;
  nameRu: string;
  cost: string;
  baseAc: number;
  addDex: boolean;
  maxDex: number;
  strRequired: number | null;
  stealthDisadvantage: boolean;
  weightLb: number;
  category: 'light' | 'medium' | 'heavy' | 'shield';
}

export interface CompendiumPack {
  id: string;
  nameRu: string;
  costGp: number;
  items: { nameRu: string; qty: number; weightLb: number }[];
}

export interface CompendiumCondition {
  slug: string;
  nameRu: string;
  iconKey: string;
  description: string;
  mods: Record<string, any>;
}

export interface CompendiumFeat {
  slug: string;
  nameRu: string;
  nameEn: string;
  source: string;
  prerequisite: string;
  summary: string;
  effects: any[];
}

export interface CompendiumSpell {
  slug: string;
  nameRu: string;
  nameEn: string;
  level: number;
  schoolRu: string;
  schoolEn: string;
  classes: string[];
  castingTime: string;
  actionType: 'action' | 'bonus' | 'reaction' | 'ritual_long';
  range: string;
  components: string[];
  materials: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  damageFormula: string | null;
  saveAbility: string | null;
  source: string;
  description: string;
}

export interface CompendiumEffect {
  slug: string;
  nameRu: string;
  nameEn: string;
  category: 'buff' | 'debuff';
  durationRu: string;
  concentration: boolean;
  hint: string;
  mods: Record<string, any>;
  source: string;
}

export interface CustomActiveEffect {
  id: string;
  nameRu: string;
  acBonus: number;
  attackBonus: number;
  saveBonus: number;
  speedBonus: number;
}

export interface CompendiumFeaturePools {
  invocations: {
    slug: string;
    nameRu: string;
    prerequisiteRu: string;
    summary: string;
    grantsSpell: { slug: string; nameRu: string; level: number; mode: string } | null;
  }[];
  maneuvers: {
    slug: string;
    nameRu: string;
    summary: string;
  }[];
  infusions: {
    slug: string;
    nameRu: string;
    minLevel: number;
    itemRu: string;
    attunement: boolean;
    summary: string;
  }[];
  fightingStyles: {
    slug: string;
    nameRu: string;
    classes: string[];
    summary: string;
  }[];
  favoredEnemies: {
    slug: string;
    nameRu: string;
    suggestedLang: string;
  }[];
  favoredTerrains: {
    slug: string;
    nameRu: string;
  }[];
  metamagic: {
    slug: string;
    nameRu: string;
    summary: string;
  }[];
  pactBoons: {
    slug: string;
    nameRu: string;
    summary: string;
  }[];
  huntersPrey: {
    slug: string;
    nameRu: string;
    summary: string;
  }[];
}

export interface WizardAsiChoice {
  level: number;
  mode: 'asi2' | 'asi1x1' | 'feat';
  stat1?: AbilityKey;
  stat2?: AbilityKey;
  featSlug?: string;
  featStat?: AbilityKey;
}

export interface LevelHistorySnapshot {
  level: number;
  maxHp: number;
  currentHp: number;
  classSlug: string;
  subclassSlug: string | null;
  classLevels: Record<string, number>;
  subclassesByClass: Record<string, string>;
  abilities: AbilityScores;
  featSlugs: string[];
  featureChoices: Record<string, string[]>;
  cantrips: string[];
  knownOrPreparedSpells: string[];
  spellSlots: SpellSlotLevel[];
  resources: ClassResourceState[];
  skillProficiencies: SkillKey[];
  skillExpertise: SkillKey[];
  languages: string[];
  armorProficiencies: string[];
  weaponProficiencies: string[];
  speed: number;
}

export interface LevelHistoryEntry {
  totalLevel: number;
  classSlug: string;
  classLevel: number;
  hpGain: number;
  hpMethod: 'avg' | 'roll' | 'max' | 'custom';
  summaryRu: string;
  prevSnapshot: LevelHistorySnapshot;
}

export interface CompendiumData {
  schemaVersion: string;
  edition: string;
  sources: Record<string, { title: string; type: string }>;
  packs: Record<string, CompendiumPack>;
  classes: CompendiumClass[];
  subclasses: CompendiumSubclass[];
  races: CompendiumRace[];
  backgrounds: CompendiumBackground[];
  weapons: CompendiumWeapon[];
  armor: CompendiumArmor[];
  tools: { slug: string; nameRu: string; cost: string; weightLb: number; category: string }[];
  equipment: { slug: string; nameRu: string; cost: string; weightLb: number; category: string }[];
  featurePools?: CompendiumFeaturePools;
  pools: Record<string, string[]>;
  languages: { slug: string; nameRu: string; category: string; script: string }[];
  conditions: CompendiumCondition[];
  effects?: CompendiumEffect[];
  damageTypes: { id: DamageTypeId; nameRu: string; shortRu: string }[];
  feats: CompendiumFeat[];
}

export interface CharacterAttack {
  id: string;
  weaponSlug: string | null;
  nameRu: string;
  ability: AbilityKey;
  proficient: boolean;
  magicBonus: number;
  damageDice: string;
  damageType: string;
  properties: string[];
  twoHanded?: boolean;
  notes?: string;
}

export interface AttunedMagicItem {
  id: string;
  nameRu: string;
  rarityRu?: string;
  active: boolean;
  notes?: string;
}

export interface InventoryItem {
  id: string;
  nameRu: string;
  qty: number;
  weightLb: number;
  equipped?: boolean;
  notes?: string;
}

export interface SpellSlotLevel {
  level: number;
  max: number;
  used: number;
}

export interface ClassResourceState {
  id: string;
  nameRu: string;
  current: number;
  max: number;
  reset: 'short' | 'long';
}

export interface CharacterAppearance {
  age: string;
  height: string;
  weight: string;
  eyes: string;
  skin: string;
  hair: string;
}

export interface CharacterSheet {
  id: string;
  updatedAt: number;
  edition: '5e-2014';
  name: string;
  playerName: string;
  alignment: string;
  level: number;
  xp: number;
  portraitCrest: 'axe' | 'moon' | 'dagger' | 'orb' | 'shield' | 'leaf' | 'lute' | 'skull';
  portraitDataUrl?: string | null;
  appearance?: CharacterAppearance;

  classSlug: string;
  subclassSlug: string | null;
  classLevels?: Record<string, number>;
  subclassesByClass?: Record<string, string>;
  levelHistory?: LevelHistoryEntry[];
  raceSlug: string;
  subraceCode: string | null;
  backgroundSlug: string;
  backgroundNameRu?: string;

  // Base abilities BEFORE racial/feat bonuses, and final computed or overridden scores
  abilities: AbilityScores;
  savingThrowProficiencies: AbilityKey[];
  skillProficiencies: SkillKey[];
  skillExpertise: SkillKey[];

  languages: string[];
  toolProficiencies: string[];
  armorProficiencies: string[];
  weaponProficiencies: string[];

  equippedArmorSlug: string | null; // null = без доспеха
  shieldEquipped: boolean;
  mageArmorActive: boolean;
  acBonus: number; // e.g., +2 Щит веры / Ускорение / Кольцо защиты
  initiativeBonus?: number;

  maxHp: number;
  currentHp: number;
  tempHp: number;
  hitDiceUsed: number;
  hitDiceUsedByClass?: Record<string, number>;
  deathSaves: { successes: number; failures: number };
  inspiration: boolean;
  exhaustion: number;

  speed: number;
  darkvision: number;
  resistances: DamageTypeId[];
  immunities: DamageTypeId[];
  vulnerabilities: DamageTypeId[];

  conditions: string[]; // condition slugs
  activeEffects?: string[]; // buff/debuff slugs from compendium.effects
  customEffects?: CustomActiveEffect[];
  concentrationSpell: string | null;

  attacks: CharacterAttack[];
  inventory: InventoryItem[];
  trackWeight?: boolean;
  attunements?: AttunedMagicItem[];
  coins: { cp: number; sp: number; ep: number; gp: number; pp: number };

  cantrips: string[]; // spell slugs
  knownOrPreparedSpells: string[]; // spell slugs
  preparedSpells?: string[]; // prepared subset for prepared/spellbook casters
  externalSpells?: string[]; // race/feat/item spells (always prepared, don't count toward limit)
  spellSlots: SpellSlotLevel[];
  pactSlotsUsed?: number;
  resources: ClassResourceState[];
  featSlugs: string[];
  featureChoices?: Record<string, string[]>;

  traitsAndFeatures: { source: string; title: string; body: string }[];
  notes: {
    personality: string;
    ideals: string;
    bonds: string;
    flaws: string;
    personalitySource?: string;
    backstory: string;
    sessionNotes: string;
  };
}

export interface DiceRollEntry {
  id: string;
  timestamp: number;
  actorName: string;
  label: string;
  formula: string;
  mode: 'normal' | 'advantage' | 'disadvantage';
  rolls: number[];
  kept: number;
  modifier: number;
  total: number;
  isCrit: boolean;
  isFumble: boolean;
}

export interface MonsterAction {
  name: string;
  hitBonus?: number;
  damage?: string;
  damageType?: DamageTypeId;
  recharge?: string;
  body: string;
}

export interface MonsterTemplate {
  slug: string;
  nameRu: string;
  typeRu: string;
  sizeRu: string;
  cr: string;
  crNum: number;
  xp: number;
  ac: number;
  acNote?: string;
  hp: number;
  hpFormula: string;
  speed: string;
  senses: string;
  abilities: AbilityScores;
  saves?: Partial<Record<AbilityKey, number>>;
  skills?: string;
  resistances?: DamageTypeId[];
  immunities?: DamageTypeId[];
  vulnerabilities?: DamageTypeId[];
  conditionImmunities?: string[];
  traits?: { name: string; body: string }[];
  actions: MonsterAction[];
  legendaryResistances?: number;
  legendaryActions?: {
    count: number;
    items: { name: string; body: string }[];
  };
}
