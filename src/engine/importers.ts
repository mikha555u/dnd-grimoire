import type {
  AbilityKey,
  AbilityScores,
  CharacterAttack,
  CharacterSheet,
  ClassResourceState,
  CompendiumData,
  CompendiumSpell,
  InventoryItem,
  SkillKey,
  SpellSlotLevel
} from '../types/dnd';
import {
  abilityMod,
  computeArmorClass,
  computeSheetResourcesForLevels,
  computeSheetSpellSlots,
  computeSpellSlots,
  SKILLS
} from './rules';

const CLASS_NAME_MAP: Record<string, string> = {
  'варвар': 'barbarian',
  'barbarian': 'barbarian',
  'бард': 'bard',
  'bard': 'bard',
  'жрец': 'cleric',
  'cleric': 'cleric',
  'друид': 'druid',
  'druid': 'druid',
  'воин': 'fighter',
  'fighter': 'fighter',
  'монах': 'monk',
  'monk': 'monk',
  'паладин': 'paladin',
  'paladin': 'paladin',
  'следопыт': 'ranger',
  'ranger': 'ranger',
  'плут': 'rogue',
  'разбойник': 'rogue',
  'rogue': 'rogue',
  'чародей': 'sorcerer',
  'sorcerer': 'sorcerer',
  'колдун': 'warlock',
  'warlock': 'warlock',
  'волшебник': 'wizard',
  'маг': 'wizard',
  'wizard': 'wizard',
  'изобретатель': 'artificer',
  'artificer': 'artificer'
};

const LSS_SKILL_ALIAS: Record<string, SkillKey> = {
  'acrobatics': 'acrobatics',
  'акробатика': 'acrobatics',
  'investigation': 'investigation',
  'анализ': 'investigation',
  'расследование': 'investigation',
  'athletics': 'athletics',
  'атлетика': 'athletics',
  'perception': 'perception',
  'внимательность': 'perception',
  'восприятие': 'perception',
  'survival': 'survival',
  'выживание': 'survival',
  'performance': 'performance',
  'выступление': 'performance',
  'intimidation': 'intimidation',
  'запугивание': 'intimidation',
  'history': 'history',
  'история': 'history',
  'sleight of hand': 'sleight_of_hand',
  'sleight_of_hand': 'sleight_of_hand',
  'ловкость рук': 'sleight_of_hand',
  'arcana': 'arcana',
  'магия': 'arcana',
  'medicine': 'medicine',
  'медицина': 'medicine',
  'deception': 'deception',
  'обман': 'deception',
  'nature': 'nature',
  'природа': 'nature',
  'insight': 'insight',
  'проницательность': 'insight',
  'religion': 'religion',
  'религия': 'religion',
  'stealth': 'stealth',
  'скрытность': 'stealth',
  'persuasion': 'persuasion',
  'убеждение': 'persuasion',
  'animal handling': 'animal_handling',
  'animal_handling': 'animal_handling',
  'уход за животными': 'animal_handling'
};

function normalizeLookup(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchSlugByName(
  list: { slug: string; nameRu: string; nameEn?: string }[],
  raw: string | undefined,
  fallback: string
): string {
  if (!raw) return fallback;
  const low = normalizeLookup(raw);
  if (CLASS_NAME_MAP[low]) return CLASS_NAME_MAP[low];

  const exact = list.find(
    (x) =>
      x.slug === low ||
      normalizeLookup(x.nameRu) === low ||
      (x.nameEn && normalizeLookup(x.nameEn) === low)
  );
  if (exact) return exact.slug;

  const partial = list.find(
    (x) =>
      low.includes(normalizeLookup(x.nameRu)) ||
      normalizeLookup(x.nameRu).includes(low) ||
      (x.nameEn && (low.includes(normalizeLookup(x.nameEn)) || normalizeLookup(x.nameEn).includes(low)))
  );
  return partial ? partial.slug : fallback;
}

function matchAlignmentCode(raw: string | undefined): string {
  if (!raw) return 'NG';
  const low = normalizeLookup(raw);
  const direct = ['lg', 'ng', 'cg', 'ln', 'n', 'cn', 'le', 'ne', 'ce'];
  if (direct.includes(low)) return low.toUpperCase();

  const ruShort: Record<string, string> = {
    'зд': 'LG',
    'нд': 'NG',
    'хд': 'CG',
    'зн': 'LN',
    'н': 'N',
    'ин': 'N',
    'хн': 'CN',
    'зз': 'LE',
    'нз': 'NE',
    'хз': 'CE'
  };
  if (ruShort[low]) return ruShort[low];

  const isLawful = low.includes('закон') || low.includes('lawful');
  const isChaotic = low.includes('хаот') || low.includes('chaotic');
  const isGood = low.includes('добр') || low.includes('good');
  const isEvil = low.includes('зл') || low.includes('evil');

  if (isLawful && isGood) return 'LG';
  if (isLawful && isEvil) return 'LE';
  if (isLawful) return 'LN';
  if (isChaotic && isGood) return 'CG';
  if (isChaotic && isEvil) return 'CE';
  if (isChaotic) return 'CN';
  if (isGood) return 'NG';
  if (isEvil) return 'NE';
  return 'N';
}

// Flattens LSS text fields: handles plain strings, { value: string }, and TipTap/ProseMirror AST ({ value: { data: { type: 'doc', content: [...] } } })
function extractProseText(node: any): string {
  if (node == null) return '';
  if (typeof node === 'string') return node.trim();
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) {
    return node.map(extractProseText).filter(Boolean).join('\n');
  }
  if (typeof node === 'object') {
    if (typeof node.text === 'string') return node.text;
    if (node.type === 'hardBreak') return '\n';
    if (node.data && typeof node.data === 'object') return extractProseText(node.data);
    if (node.value !== undefined) return extractProseText(node.value);
    if (Array.isArray(node.content)) {
      const isBlock = ['doc', 'bulletList', 'orderedList', 'listItem', 'blockquote'].includes(node.type);
      const isPara = ['paragraph', 'heading'].includes(node.type);
      if (isPara) {
        return node.content.map(extractProseText).join('').trim();
      }
      if (isBlock) {
        return node.content.map(extractProseText).filter(Boolean).join('\n');
      }
      return node.content.map(extractProseText).join('');
    }
  }
  return '';
}

function parseLssClassAndSubclass(
  rawClassStr: string,
  rawSubclassStr: string,
  fallbackLevel: number,
  compendium: CompendiumData
): {
  classSlug: string;
  level: number;
  classLevels: Record<string, number>;
  subclassSlug: string | null;
  subclassesByClass: Record<string, string>;
} {
  const classLevels: Record<string, number> = {};
  const subclassesByClass: Record<string, string> = {};

  // Split potential multiclass strings like "Воин 3 / Волшебник 2" or "Жрец (Домен бури)"
  const parts = String(rawClassStr || '')
    .split(/[\/;|]/)
    .map((p) => p.trim())
    .filter(Boolean);

  let primaryClassSlug = '';
  let inlineSubHint = rawSubclassStr || '';

  for (const part of parts) {
    const parenMatch = part.match(/\(([^)]+)\)/);
    if (parenMatch && !inlineSubHint) {
      inlineSubHint = parenMatch[1].trim();
    }
    const withoutParen = part.replace(/\([^)]*\)/g, ' ').trim();
    const lvlMatch = withoutParen.match(/(\d{1,2})/);
    const classNameOnly = withoutParen.replace(/\d+/g, '').replace(/ур\.?/gi, '').trim();
    const matchedClass = matchSlugByName(compendium.classes, classNameOnly, '');
    if (matchedClass) {
      if (!primaryClassSlug) primaryClassSlug = matchedClass;
      const partLvl = lvlMatch ? Math.max(1, Math.min(20, Number(lvlMatch[1]))) : 0;
      classLevels[matchedClass] = (classLevels[matchedClass] || 0) + (partLvl || 0);
    }
  }

  if (!primaryClassSlug) {
    primaryClassSlug = matchSlugByName(compendium.classes, rawClassStr, 'fighter');
  }

  const totalParsedLevels = Object.values(classLevels).reduce((s, n) => s + n, 0);
  const safeLevel = Math.max(1, Math.min(20, fallbackLevel || totalParsedLevels || 1));

  if (Object.keys(classLevels).length <= 1 || totalParsedLevels === 0) {
    for (const k of Object.keys(classLevels)) delete classLevels[k];
    classLevels[primaryClassSlug] = safeLevel;
  }

  // Match Subclass against compendium.subclasses for the hero's classes
  let primarySubSlug: string | null = null;
  const subSearchText = normalizeLookup(`${inlineSubHint} ${rawClassStr}`);
  if (subSearchText) {
    for (const cSlug of Object.keys(classLevels)) {
      const candidates = compendium.subclasses.filter((s) => s.classSlug === cSlug);
      const foundSub = candidates.find((s) => {
        const ru = normalizeLookup(s.nameRu);
        const en = normalizeLookup(s.nameEn || '');
        const shortRu = ru.replace(/^(домен|школа|путь|круг|клятва|коллегия|традиция|архетип|покровитель|происхождение)\s+/i, '');
        return (
          (ru && subSearchText.includes(ru)) ||
          (shortRu.length >= 4 && subSearchText.includes(shortRu)) ||
          (en.length >= 4 && subSearchText.includes(en))
        );
      });
      if (foundSub) {
        subclassesByClass[cSlug] = foundSub.slug;
        if (cSlug === primaryClassSlug) primarySubSlug = foundSub.slug;
      }
    }
  }

  const finalTotalLevel = Math.max(
    1,
    Math.min(20, Object.values(classLevels).reduce((s, n) => s + n, 0) || safeLevel)
  );

  return {
    classSlug: primaryClassSlug,
    level: finalTotalLevel,
    classLevels,
    subclassSlug: primarySubSlug,
    subclassesByClass
  };
}

function matchRaceAndSubrace(
  rawRace: string | undefined,
  compendium: CompendiumData
): { raceSlug: string; subraceCode: string | null } {
  if (!rawRace) return { raceSlug: 'human', subraceCode: null };
  const norm = normalizeLookup(rawRace);

  // First check if rawRace directly names a subrace (e.g. "Высший эльф", "Холмовой дварф", "Лесной гном")
  for (const r of compendium.races) {
    for (const sr of r.subraces || []) {
      const srNorm = normalizeLookup(sr.nameRu);
      if (srNorm.length >= 4 && (norm === srNorm || norm.includes(srNorm))) {
        return { raceSlug: r.slug, subraceCode: sr.code };
      }
    }
  }

  const raceSlug = matchSlugByName(compendium.races, rawRace, 'human');
  const raceDef = compendium.races.find((r) => r.slug === raceSlug);
  let subraceCode: string | null = null;
  if (raceDef?.subraces?.length) {
    const foundSr = raceDef.subraces.find((sr) => {
      const srNorm = normalizeLookup(sr.nameRu);
      return srNorm.length >= 3 && norm.includes(srNorm);
    });
    if (foundSr) subraceCode = foundSr.code;
  }
  return { raceSlug, subraceCode };
}

function parseLssEquipmentText(rawText: string, compendium: CompendiumData): InventoryItem[] {
  if (!rawText) return [];
  const catalog = [
    ...(compendium.equipment || []).map((e) => ({ nameRu: e.nameRu, weightLb: e.weightLb || 0 })),
    ...(compendium.tools || []).map((t) => ({ nameRu: t.nameRu, weightLb: t.weightLb || 0 })),
    ...(compendium.weapons || []).map((w) => ({ nameRu: w.nameRu, weightLb: w.weightLb || 0 })),
    ...(compendium.armor || []).map((a) => ({ nameRu: a.nameRu, weightLb: a.weightLb || 0 }))
  ];

  // Split by newlines or bullet points; if single long comma-separated line, split by comma/semicolon
  const rawLines = rawText
    .split(/\r?\n|•|▪|—(?=\s)/)
    .flatMap((line) => {
      const trimmed = line.trim();
      if (!trimmed) return [];
      if (trimmed.length > 70 && trimmed.includes(',')) {
        return trimmed.split(/[,;](?![^()]*\))/);
      }
      return [trimmed];
    })
    .map((s) => s.replace(/^[-–*·\d.)\s]+/, '').trim())
    .filter((s) => s.length >= 2 && s.length <= 120);

  const items: InventoryItem[] = [];
  const seen = new Map<string, number>();

  rawLines.forEach((line, idx) => {
    let qty = 1;
    let clean = line;

    // Match trailing quantities: "Факел (10)", "Стрелы x20", "Рационы × 5", "Свечи 10 шт."
    const trailMatch =
      clean.match(/^(.*?)\s*[x×х]\s*(\d+)\s*$/i) ||
      clean.match(/^(.*?)\s*\((\d+)\s*(?:шт\.?)?\)\s*$/i) ||
      clean.match(/^(.*?)\s+(\d+)\s*шт\.?\s*$/i);
    if (trailMatch && trailMatch[1].trim().length >= 2) {
      clean = trailMatch[1].trim();
      qty = Math.max(1, Number(trailMatch[2]) || 1);
    } else {
      // Match leading quantities: "10 факелов", "2 зелья лечения"
      const leadMatch = clean.match(/^(\d+)\s*[x×х]?\s+(.+)$/i);
      if (leadMatch && leadMatch[2].trim().length >= 2) {
        qty = Math.max(1, Number(leadMatch[1]) || 1);
        clean = leadMatch[2].trim();
      }
    }

    const normClean = normalizeLookup(clean);
    if (!normClean) return;

    const catHit = catalog.find(
      (c) =>
        normalizeLookup(c.nameRu) === normClean ||
        (normalizeLookup(c.nameRu).length >= 5 && normClean.includes(normalizeLookup(c.nameRu)))
    );

    const key = normClean;
    const existingIdx = seen.get(key);
    if (existingIdx !== undefined) {
      items[existingIdx].qty += qty;
    } else {
      seen.set(key, items.length);
      items.push({
        id: `lss_item_${Date.now()}_${idx}`,
        nameRu: clean.charAt(0).toUpperCase() + clean.slice(1),
        qty,
        weightLb: catHit ? catHit.weightLb : 0
      });
    }
  });

  return items;
}

function parseLssSpells(
  d: any,
  rootParsed: any,
  spells: CompendiumSpell[]
): { cantrips: string[]; knownOrPreparedSpells: string[]; unmatchedSpellNames: string[] } {
  if (!spells || spells.length === 0) {
    return { cantrips: [], knownOrPreparedSpells: [], unmatchedSpellNames: [] };
  }

  // Build fast lookup map by normalized Russian name, English name, and slug
  const byName = new Map<string, CompendiumSpell>();
  for (const sp of spells) {
    byName.set(normalizeLookup(sp.nameRu), sp);
    if (sp.nameEn) byName.set(normalizeLookup(sp.nameEn), sp);
    byName.set(sp.slug.toLowerCase(), sp);
  }

  const rawCandidates: string[] = [];

  // 1. Standard LSS text blocks: d.text['spells-level-0'] .. d.text['spells-level-9']
  if (d?.text && typeof d.text === 'object') {
    for (let lvl = 0; lvl <= 9; lvl++) {
      const block = d.text[`spells-level-${lvl}`];
      const txt = extractProseText(block);
      if (txt) rawCandidates.push(txt);
    }
  }

  // 2. Alternative LSS spells arrays/objects (rootParsed.spells or d.spellsInfo)
  const extraSources = [rootParsed?.spells, d?.spellsList, d?.spellsInfo?.list];
  for (const src of extraSources) {
    if (Array.isArray(src)) {
      for (const item of src) {
        if (typeof item === 'string') rawCandidates.push(item);
        else if (item?.name) rawCandidates.push(String(item.name));
        else if (item?.nameRu) rawCandidates.push(String(item.nameRu));
      }
    }
  }

  const cantripsSet = new Set<string>();
  const spellsSet = new Set<string>();
  const unmatched: string[] = [];

  const tokens = rawCandidates
    .join('\n')
    .split(/\r?\n|;|•|▪/)
    .flatMap((line) => (line.includes(',') && line.length > 35 ? line.split(',') : [line]))
    .map((line) =>
      line
        .replace(/^[-–*·●○◉\[\]\s✓✔]+/, '')
        .replace(/\s*\((?:ритуал|конц\.?|к|р|домен|архетип|всегда[^)]*)\)\s*/gi, ' ')
        .replace(/\s*\[(?:к|р|c|r)\]\s*/gi, ' ')
        .trim()
    )
    .filter((t) => t.length >= 2);

  for (const token of tokens) {
    // Check both main text and optional [English name] in brackets
    const bracketEn = token.match(/\[([^\]]+)\]/)?.[1] || '';
    const ruPart = token.replace(/\[[^\]]+\]/g, '').replace(/\([^)]+\)/g, '').trim();

    const normRu = normalizeLookup(ruPart);
    const normEn = normalizeLookup(bracketEn);

    let matched = (normRu && byName.get(normRu)) || (normEn && byName.get(normEn)) || null;
    if (!matched && normRu.length >= 4) {
      matched =
        spells.find(
          (sp) =>
            normalizeLookup(sp.nameRu) === normRu ||
            (normRu.length >= 6 && normalizeLookup(sp.nameRu).includes(normRu)) ||
            (normalizeLookup(sp.nameRu).length >= 6 && normRu.includes(normalizeLookup(sp.nameRu)))
        ) || null;
    }

    if (matched) {
      if (matched.level === 0) cantripsSet.add(matched.slug);
      else spellsSet.add(matched.slug);
    } else if (ruPart.length >= 3 && ruPart.length <= 48 && !/^\d+$/.test(ruPart)) {
      unmatched.push(ruPart);
    }
  }

  return {
    cantrips: Array.from(cantripsSet),
    knownOrPreparedSpells: Array.from(spellsSet),
    unmatchedSpellNames: Array.from(new Set(unmatched))
  };
}

function parseLssSpellSlots(
  d: any,
  classLevels: Record<string, number>,
  subclassesByClass: Record<string, string>,
  compendium: CompendiumData
): SpellSlotLevel[] {
  const computed = computeSheetSpellSlots(classLevels, subclassesByClass, compendium, []);
  if (!d?.spells || typeof d.spells !== 'object') return computed;

  const byLevel = new Map<number, SpellSlotLevel>();
  for (const s of computed) byLevel.set(s.level, { ...s });

  for (let lvl = 1; lvl <= 9; lvl++) {
    const slotObj = d.spells[`slots-${lvl}`];
    if (!slotObj) continue;
    const maxVal = Number(slotObj.value ?? slotObj.max ?? 0) || 0;
    const filledVal = Number(slotObj.filled ?? slotObj.used ?? 0) || 0;
    if (maxVal > 0) {
      byLevel.set(lvl, {
        level: lvl,
        max: maxVal,
        used: Math.max(0, Math.min(maxVal, filledVal))
      });
    }
  }

  return Array.from(byLevel.values()).sort((a, b) => a.level - b.level);
}

function parseLssProficienciesText(
  rawProfText: string,
  cls: CompendiumData['classes'][number],
  race: CompendiumData['races'][number] | undefined,
  compendium: CompendiumData
): {
  languages: string[];
  armorProficiencies: string[];
  weaponProficiencies: string[];
  toolProficiencies: string[];
} {
  const langs = new Set<string>(race?.languages?.length ? race.languages : ['Общий']);
  const armors = new Set<string>(cls.armorCategories || []);
  const weapons = new Set<string>(cls.weaponCategories || []);
  const tools = new Set<string>(cls.toolFixed || []);

  if (rawProfText) {
    const low = normalizeLookup(rawProfText);
    for (const ln of compendium.languages || []) {
      if (low.includes(normalizeLookup(ln.nameRu))) langs.add(ln.nameRu);
    }
    if (/легк[а-я]*\s+доспех/.test(low)) armors.add('light');
    if (/средн[а-я]*\s+доспех/.test(low)) armors.add('medium');
    if (/тяжел[а-я]*\s+доспех/.test(low)) armors.add('heavy');
    if (/\bщит/.test(low)) armors.add('shield');
    if (/прост[а-я]*\s+оружи/.test(low)) weapons.add('simple');
    if (/воинск[а-я]*\s+оружи/.test(low)) weapons.add('martial');
    for (const tl of compendium.tools || []) {
      const tn = normalizeLookup(tl.nameRu);
      if (tn.length >= 5 && low.includes(tn)) tools.add(tl.nameRu);
    }
  }

  return {
    languages: Array.from(langs),
    armorProficiencies: Array.from(armors),
    weaponProficiencies: Array.from(weapons),
    toolProficiencies: Array.from(tools)
  };
}

function detectArmorAndShieldFromEquipment(
  inventory: InventoryItem[],
  rawEquipmentText: string,
  compendium: CompendiumData
): { equippedArmorSlug: string | null; shieldEquipped: boolean } {
  const haystack = normalizeLookup(
    `${rawEquipmentText} ${inventory.map((i) => i.nameRu).join(' ')}`
  );
  const shieldEquipped = /(^|[^а-я])щит([^а-я]|$)/i.test(haystack);

  // Match longest armor name first so "Кольчужная рубаха" beats "Кольчуга"
  const sortedArmor = [...(compendium.armor || [])]
    .filter((a) => a.category !== 'shield')
    .sort((a, b) => b.nameRu.length - a.nameRu.length);

  const foundArmor = sortedArmor.find((a) => haystack.includes(normalizeLookup(a.nameRu)));
  return {
    equippedArmorSlug: foundArmor ? foundArmor.slug : null,
    shieldEquipped
  };
}

function normalizeNativeSheet(raw: any, compendium: CompendiumData): CharacterSheet {
  const cls = compendium.classes.find((c) => c.slug === raw.classSlug) || compendium.classes[0];
  const level = Math.max(1, Math.min(20, Number(raw.level || 1)));
  return {
    ...raw,
    id: raw.id || `hero_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    updatedAt: Date.now(),
    edition: '5e-2014',
    classLevels: raw.classLevels || { [cls.slug]: level },
    subclassesByClass: raw.subclassesByClass || (raw.subclassSlug ? { [cls.slug]: raw.subclassSlug } : {}),
    attunements: Array.isArray(raw.attunements) ? raw.attunements : [],
    activeEffects: Array.isArray(raw.activeEffects) ? raw.activeEffects : [],
    customEffects: Array.isArray(raw.customEffects) ? raw.customEffects : [],
    externalSpells: Array.isArray(raw.externalSpells) ? raw.externalSpells : [],
    levelHistory: Array.isArray(raw.levelHistory) ? raw.levelHistory : [],
    trackWeight: raw.trackWeight ?? true,
    appearance: raw.appearance || { age: '', height: '', weight: '', eyes: '', skin: '', hair: '' },
    notes: {
      personality: raw.notes?.personality || '',
      ideals: raw.notes?.ideals || '',
      bonds: raw.notes?.bonds || '',
      flaws: raw.notes?.flaws || '',
      backstory: raw.notes?.backstory || '',
      sessionNotes: raw.notes?.sessionNotes || '',
      ...(raw.notes?.personalitySource ? { personalitySource: raw.notes.personalitySource } : {})
    }
  } as CharacterSheet;
}

// Universal JSON Importer: Native Grimoire (with auto-migration), Party Bundles, Full Long Story Short (LSS), and fallback
export function parseImportedCharacters(
  rawText: string,
  compendium: CompendiumData,
  spells: CompendiumSpell[] = []
): CharacterSheet[] {
  const parsed = JSON.parse(rawText);

  // 1. Array of sheets or Grimoire backup bundle
  if (Array.isArray(parsed)) {
    return parsed.flatMap((item) => parseImportedCharacters(JSON.stringify(item), compendium, spells));
  }
  if (parsed && Array.isArray(parsed.characters)) {
    return parsed.characters.flatMap((item: any) =>
      parseImportedCharacters(JSON.stringify(item), compendium, spells)
    );
  }

  // 2. Native Grimoire CharacterSheet (with backward-compatible field migration!)
  if (parsed && parsed.edition === '5e-2014' && parsed.abilities && parsed.classSlug) {
    return [normalizeNativeSheet(parsed, compendium)];
  }

  // 3. Long Story Short (LSS) full format ({ jsonType: "character", data: "{...}" | {...} })
  if (parsed && (parsed.jsonType === 'character' || parsed.data)) {
    const d = typeof parsed.data === 'string' ? JSON.parse(parsed.data) : parsed.data;
    const rawClass = d?.info?.charClass?.value || d?.charClass || '';
    const rawSubclass = d?.info?.charSubclass?.value || d?.info?.archetype?.value || '';
    const rawLevel = Number(d?.info?.level?.value || 0) || 0;

    const { classSlug, level, classLevels, subclassSlug, subclassesByClass } = parseLssClassAndSubclass(
      String(rawClass),
      String(rawSubclass),
      rawLevel,
      compendium
    );
    const cls = compendium.classes.find((c) => c.slug === classSlug) || compendium.classes[0];
    const { raceSlug, subraceCode } = matchRaceAndSubrace(d?.info?.race?.value, compendium);
    const raceDef = compendium.races.find((r) => r.slug === raceSlug);
    const subraceDef = subraceCode ? raceDef?.subraces.find((s) => s.code === subraceCode) : null;
    const bgSlug = matchSlugByName(compendium.backgrounds, d?.info?.background?.value, 'outlander');

    const abilities: AbilityScores = {
      str: Number(d?.stats?.str?.score ?? 10) || 10,
      dex: Number(d?.stats?.dex?.score ?? 10) || 10,
      con: Number(d?.stats?.con?.score ?? 10) || 10,
      int: Number(d?.stats?.int?.score ?? 10) || 10,
      wis: Number(d?.stats?.wis?.score ?? 10) || 10,
      cha: Number(d?.stats?.cha?.score ?? 10) || 10
    };

    // Saving throws directly from LSS (falls back to class defaults if missing)
    const savingThrowProficiencies: AbilityKey[] = [];
    if (d?.saves && typeof d.saves === 'object') {
      for (const ab of ['str', 'dex', 'con', 'int', 'wis', 'cha'] as AbilityKey[]) {
        if (d.saves[ab]?.isProf) savingThrowProficiencies.push(ab);
      }
    }
    const finalSaves = savingThrowProficiencies.length > 0 ? savingThrowProficiencies : [...cls.savingThrows];

    // Skills & Expertise from LSS
    const skillProficiencies: SkillKey[] = [];
    const skillExpertise: SkillKey[] = [];
    if (d?.skills && typeof d.skills === 'object') {
      for (const [k, val] of Object.entries<any>(d.skills)) {
        const mapped = LSS_SKILL_ALIAS[normalizeLookup(k)];
        if (!mapped) continue;
        if (val?.isProf === 2) {
          skillProficiencies.push(mapped);
          skillExpertise.push(mapped);
        } else if (val?.isProf) {
          skillProficiencies.push(mapped);
        }
      }
    }

    // Portrait from LSS avatar (jpeg / webp / png)
    let portraitDataUrl: string | null = null;
    const rawAvatar = d?.avatar?.jpeg || d?.avatar?.webp || d?.avatar?.png || null;
    if (typeof rawAvatar === 'string' && rawAvatar.length > 20) {
      portraitDataUrl = rawAvatar.startsWith('data:') || rawAvatar.startsWith('http')
        ? rawAvatar
        : `data:image/jpeg;base64,${rawAvatar}`;
    }

    // Text blocks (TipTap / ProseMirror AST or plain text)
    const equipmentText = extractProseText(d?.text?.equipment);
    const profText = extractProseText(d?.text?.prof);
    const traitsText = extractProseText(d?.text?.traits);
    const featuresText = extractProseText(d?.text?.features);
    const personalityText = extractProseText(d?.text?.personality);
    const idealsText = extractProseText(d?.text?.ideals);
    const bondsText = extractProseText(d?.text?.bonds);
    const flawsText = extractProseText(d?.text?.flaws);
    const backstoryText = extractProseText(d?.text?.background);
    const alliesText = extractProseText(d?.text?.allies);
    const questsText = extractProseText(d?.text?.quests);
    const notesText = extractProseText(d?.text?.notes);

    const inventory = parseLssEquipmentText(equipmentText, compendium);
    const { equippedArmorSlug, shieldEquipped } = detectArmorAndShieldFromEquipment(
      inventory,
      equipmentText,
      compendium
    );

    const { languages, armorProficiencies, weaponProficiencies, toolProficiencies } =
      parseLssProficienciesText(profText, cls, raceDef, compendium);

    // Attacks matched against PHB weapons
    const attacks: CharacterAttack[] = (Array.isArray(d?.weaponsList) ? d.weaponsList : []).map(
      (w: any, i: number) => {
        const rawName = String(w?.name?.value || 'Оружие').trim();
        const magicMatch = rawName.match(/\+(\d)\b/);
        const magicBonus = magicMatch ? Number(magicMatch[1]) : 0;
        const cleanWeaponName = rawName.replace(/\s*\+\d\b/, '').trim();
        const phbWeapon = (compendium.weapons || []).find(
          (cw) =>
            normalizeLookup(cw.nameRu) === normalizeLookup(cleanWeaponName) ||
            normalizeLookup(cleanWeaponName).includes(normalizeLookup(cw.nameRu))
        );
        const rawDmgStr = String(w?.dmg?.value || phbWeapon?.damage || '1d6').replace(/к/gi, 'd');
        const diceMatch = rawDmgStr.match(/\d+d\d+/i);
        const damageDice = diceMatch ? diceMatch[0] : rawDmgStr.split(/[ +\-]/)[0] || '1d6';
        const ability: AbilityKey =
          w?.ability && ['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(w.ability)
            ? w.ability
            : phbWeapon?.subcategory === 'ranged'
              ? 'dex'
              : abilities.dex > abilities.str &&
                  phbWeapon?.properties.some((p) => p.toLowerCase().includes('фехт'))
                ? 'dex'
                : 'str';

        return {
          id: `lss_atk_${Date.now()}_${i}`,
          weaponSlug: phbWeapon ? phbWeapon.slug : null,
          nameRu: cleanWeaponName || rawName,
          ability,
          proficient: Boolean(w?.isProf ?? true),
          magicBonus,
          damageDice,
          damageType: w?.dmgType?.value || phbWeapon?.damageType || 'физический',
          properties: phbWeapon ? [...phbWeapon.properties] : [],
          notes: String(w?.notes?.value || '')
        };
      }
    );

    // Spells & Slots
    const { cantrips, knownOrPreparedSpells, unmatchedSpellNames } = parseLssSpells(d, parsed, spells);
    const spellSlots = parseLssSpellSlots(d, classLevels, subclassesByClass, compendium);

    // Resources (custom LSS resources + class baseline)
    const customLssResources: ClassResourceState[] = [];
    if (d?.resources && typeof d.resources === 'object') {
      const resArr = Array.isArray(d.resources) ? d.resources : Object.values(d.resources);
      resArr.forEach((r: any, idx: number) => {
        if (!r || !r.name) return;
        const max = Math.max(1, Number(r.max ?? r.value ?? 1) || 1);
        const curr = Math.max(0, Math.min(max, Number(r.current ?? r.value ?? max)));
        customLssResources.push({
          id: `res_lss_${Date.now()}_${idx}`,
          nameRu: String(r.name),
          current: curr,
          max,
          reset: r.isShortRest ? 'short' : 'long'
        });
      });
    }
    const resources = computeSheetResourcesForLevels(
      classLevels,
      subclassesByClass,
      abilities,
      customLssResources,
      compendium
    );

    // Feats & Custom Traits from LSS text
    const featSlugs: string[] = [];
    const traitsAndFeatures: { title: string; source: string; body: string }[] = [];
    const combinedTraits = [traitsText, featuresText].filter(Boolean).join('\n');
    if (combinedTraits) {
      const normTraits = normalizeLookup(combinedTraits);
      for (const ft of compendium.feats || []) {
        const fn = normalizeLookup(ft.nameRu);
        if (fn.length >= 5 && normTraits.includes(fn)) {
          featSlugs.push(ft.slug);
        }
      }
      traitsAndFeatures.push({
        title: 'Заметки и особенности (из LSS)',
        source: 'LSS',
        body: combinedTraits.slice(0, 2400)
      });
    }

    const maxHp = Number(d?.vitality?.['hp-max']?.value ?? 12) || 12;
    const currentHp =
      d?.vitality?.['hp-current']?.value !== undefined && d?.vitality?.['hp-current']?.value !== ''
        ? Math.max(0, Number(d.vitality['hp-current'].value))
        : maxHp;
    const tempHp = Math.max(0, Number(d?.vitality?.['hp-temp']?.value ?? 0) || 0);

    const sessionNotesParts = [alliesText, questsText, notesText].filter(Boolean);
    if (unmatchedSpellNames.length > 0) {
      sessionNotesParts.push(`Нераспознанные заклинания из LSS: ${unmatchedSpellNames.join(', ')}`);
    }

    const draftSheet: CharacterSheet = {
      id: `lss_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: Date.now(),
      edition: '5e-2014',
      name: d?.name?.value || parsed?.name || 'Импортированный герой',
      playerName: d?.info?.playerName?.value || 'Игрок (LSS)',
      alignment: matchAlignmentCode(d?.info?.alignment?.value),
      level,
      xp: Number(d?.info?.experience?.value || 0) || 0,
      portraitCrest: 'shield',
      portraitDataUrl,
      classSlug,
      subclassSlug,
      classLevels,
      subclassesByClass,
      raceSlug,
      subraceCode,
      backgroundSlug: bgSlug,
      abilities,
      savingThrowProficiencies: finalSaves,
      skillProficiencies,
      skillExpertise,
      languages,
      toolProficiencies,
      armorProficiencies,
      weaponProficiencies,
      equippedArmorSlug,
      shieldEquipped,
      mageArmorActive: false,
      acBonus: 0,
      maxHp,
      currentHp,
      tempHp,
      hitDiceUsed: Math.max(
        0,
        level - (Number(d?.vitality?.['hit-dice-current']?.value ?? level) || level)
      ),
      deathSaves: {
        successes: Math.max(0, Math.min(3, Number(d?.vitality?.deathSuccesses ?? d?.vitality?.deathSavesSuccess?.value ?? 0) || 0)),
        failures: Math.max(0, Math.min(3, Number(d?.vitality?.deathFails ?? d?.vitality?.deathSavesFail?.value ?? 0) || 0))
      },
      inspiration: Boolean(d?.inspiration),
      exhaustion: Math.max(0, Math.min(6, Number(d?.vitality?.exhaustion?.value ?? 0) || 0)),
      speed: Number(String(d?.vitality?.speed?.value || subraceDef?.speed || raceDef?.speed || 30).match(/\d+/)?.[0] || 30),
      darkvision: subraceDef?.darkvision ?? raceDef?.darkvision ?? 0,
      resistances: Array.from(new Set([...(raceDef?.resistances || []), ...(subraceDef?.resistances || [])])) as any[],
      immunities: [],
      vulnerabilities: [],
      conditions: [],
      concentrationSpell: null,
      attacks,
      inventory,
      trackWeight: true,
      attunements: Array.isArray(d?.attunementsList)
        ? d.attunementsList
            .filter((a: any) => a?.value)
            .slice(0, 3)
            .map((a: any, i: number) => ({
              id: a?.id || `lss_att_${i}`,
              nameRu: String(a.value),
              active: Boolean(a?.checked ?? true)
            }))
        : [],
      coins: {
        cp: Number(d?.coins?.cp?.value || 0),
        sp: Number(d?.coins?.sp?.value || 0),
        ep: Number(d?.coins?.ep?.value || 0),
        gp: Number(d?.coins?.gp?.value || 0),
        pp: Number(d?.coins?.pp?.value || 0)
      },
      cantrips,
      knownOrPreparedSpells,
      preparedSpells: [...knownOrPreparedSpells],
      externalSpells: [],
      spellSlots,
      resources,
      featSlugs,
      traitsAndFeatures,
      activeEffects: [],
      customEffects: [],
      levelHistory: [],
      appearance: {
        age: String(d?.subInfo?.age?.value || ''),
        height: String(d?.subInfo?.height?.value || ''),
        weight: String(d?.subInfo?.weight?.value || ''),
        eyes: String(d?.subInfo?.eyes?.value || ''),
        skin: String(d?.subInfo?.skin?.value || ''),
        hair: String(d?.subInfo?.hair?.value || '')
      },
      notes: {
        personality: personalityText,
        ideals: idealsText,
        bonds: bondsText,
        flaws: flawsText,
        backstory: backstoryText,
        sessionNotes: sessionNotesParts.join('\n\n') || 'Импортировано из Long Story Short (.json)'
      }
    };

    // Calibrate acBonus so final AC matches LSS vitality.ac.value if LSS had an explicit AC
    const lssAc = Number(d?.vitality?.ac?.value || 0);
    if (lssAc > 0) {
      const autoAc = computeArmorClass(draftSheet, compendium).total;
      if (lssAc !== autoAc) {
        const diff = lssAc - autoAc;
        // Only apply reasonable positive/negative gear bonus (e.g. Ring/Cloak of Protection or unparsed armor)
        if (diff >= -3 && diff <= 10) {
          draftSheet.acBonus = diff;
        }
      }
    }

    // Also calibrate initiativeBonus if LSS stored a custom initiative bonus
    const lssInit = d?.vitality?.initiative?.value;
    if (lssInit !== undefined && lssInit !== '' && !Number.isNaN(Number(lssInit))) {
      const initDiff = Number(lssInit) - abilityMod(abilities.dex);
      if (initDiff !== 0 && Math.abs(initDiff) <= 10) {
        draftSheet.initiativeBonus = initDiff;
      }
    }

    return [draftSheet];
  }

  // 4. Fallback generic JSON format
  if (parsed && (parsed.classSlug || parsed.meta?.classSlug || parsed.abilities)) {
    const classSlug = parsed.classSlug || parsed.meta?.classSlug || 'fighter';
    const cls = compendium.classes.find((c) => c.slug === classSlug) || compendium.classes[0];
    const ab = parsed.abilities || {};
    const abilities: AbilityScores = {
      str: Number(ab.strength ?? ab.str ?? 10),
      dex: Number(ab.dexterity ?? ab.dex ?? 10),
      con: Number(ab.constitution ?? ab.con ?? 10),
      int: Number(ab.intelligence ?? ab.int ?? 10),
      wis: Number(ab.wisdom ?? ab.wis ?? 10),
      cha: Number(ab.charisma ?? ab.cha ?? 10)
    };
    const level = Number(parsed.level || 1);
    const maxHp = Number(parsed.hp?.max ?? parsed.maxHp ?? 10);
    return [
      {
        id: `import_${Date.now()}`,
        updatedAt: Date.now(),
        edition: '5e-2014',
        name: parsed.name || 'Герой',
        playerName: parsed.playerName || 'Игрок',
        alignment: matchAlignmentCode(parsed.alignment),
        level,
        xp: Number(parsed.xp || 0),
        portraitCrest: 'orb',
        classSlug,
        subclassSlug: parsed.subclassSlug || null,
        classLevels: { [classSlug]: level },
        subclassesByClass: parsed.subclassSlug ? { [classSlug]: parsed.subclassSlug } : {},
        raceSlug: parsed.raceSlug || 'human',
        subraceCode: parsed.subraceCode || null,
        backgroundSlug: parsed.backgroundSlug || 'sage',
        abilities,
        savingThrowProficiencies: [...cls.savingThrows],
        skillProficiencies: (parsed.skills || []).filter((s: string) => SKILLS.some((k) => k.key === s)),
        skillExpertise: [],
        languages: parsed.languages || ['Общий'],
        toolProficiencies: parsed.toolProficiencies || [],
        armorProficiencies: [...cls.armorCategories],
        weaponProficiencies: [...cls.weaponCategories],
        equippedArmorSlug: null,
        shieldEquipped: false,
        mageArmorActive: false,
        acBonus: 0,
        maxHp,
        currentHp: Number(parsed.hp?.current ?? maxHp),
        tempHp: Number(parsed.hp?.temp ?? 0),
        hitDiceUsed: 0,
        deathSaves: { successes: 0, failures: 0 },
        inspiration: false,
        exhaustion: 0,
        speed: 30,
        darkvision: 0,
        resistances: [],
        immunities: [],
        vulnerabilities: [],
        conditions: [],
        concentrationSpell: null,
        attacks: [],
        inventory: [],
        trackWeight: true,
        attunements: [],
        coins: { cp: 0, sp: 0, ep: 0, gp: 15, pp: 0 },
        cantrips: [],
        knownOrPreparedSpells: [],
        spellSlots: computeSpellSlots(cls, level),
        resources: [],
        featSlugs: [],
        traitsAndFeatures: [],
        notes: { personality: '', ideals: '', bonds: '', flaws: '', backstory: '', sessionNotes: '' }
      }
    ];
  }

  throw new Error('Не удалось распознать формат JSON персонажа');
}

export function downloadCharacterJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
