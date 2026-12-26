import type {
  AbilityKey,
  AbilityScores,
  CharacterAppearance,
  CharacterAttack,
  CharacterSheet,
  ClassResourceState,
  CompendiumBackground,
  CompendiumClass,
  CompendiumData,
  CompendiumRace,
  CompendiumWeapon,
  DamageTypeId,
  DiceRollEntry,
  InventoryItem,
  LevelHistoryEntry,
  LevelHistorySnapshot,
  SkillKey,
  SpellSlotLevel,
  WizardAsiChoice
} from '../types/dnd';

export const ABILITIES: { key: AbilityKey; shortRu: string; nameRu: string }[] = [
  { key: 'str', shortRu: 'СИЛ', nameRu: 'Сила' },
  { key: 'dex', shortRu: 'ЛОВ', nameRu: 'Ловкость' },
  { key: 'con', shortRu: 'ТЕЛ', nameRu: 'Телосложение' },
  { key: 'int', shortRu: 'ИНТ', nameRu: 'Интеллект' },
  { key: 'wis', shortRu: 'МДР', nameRu: 'Мудрость' },
  { key: 'cha', shortRu: 'ХАР', nameRu: 'Харизма' }
];

export const SKILLS: { key: SkillKey; nameRu: string; ability: AbilityKey }[] = [
  { key: 'acrobatics', nameRu: 'Акробатика', ability: 'dex' },
  { key: 'investigation', nameRu: 'Анализ (Расследование)', ability: 'int' },
  { key: 'athletics', nameRu: 'Атлетика', ability: 'str' },
  { key: 'perception', nameRu: 'Внимательность', ability: 'wis' },
  { key: 'survival', nameRu: 'Выживание', ability: 'wis' },
  { key: 'performance', nameRu: 'Выступление', ability: 'cha' },
  { key: 'intimidation', nameRu: 'Запугивание', ability: 'cha' },
  { key: 'history', nameRu: 'История', ability: 'int' },
  { key: 'sleight_of_hand', nameRu: 'Ловкость рук', ability: 'dex' },
  { key: 'arcana', nameRu: 'Магия', ability: 'int' },
  { key: 'medicine', nameRu: 'Медицина', ability: 'wis' },
  { key: 'deception', nameRu: 'Обман', ability: 'cha' },
  { key: 'nature', nameRu: 'Природа', ability: 'int' },
  { key: 'insight', nameRu: 'Проницательность', ability: 'wis' },
  { key: 'religion', nameRu: 'Религия', ability: 'int' },
  { key: 'stealth', nameRu: 'Скрытность', ability: 'dex' },
  { key: 'persuasion', nameRu: 'Убеждение', ability: 'cha' },
  { key: 'animal_handling', nameRu: 'Уход за животными', ability: 'wis' }
];

// Canonical 3x3 Alignment Matrix (Law/Neutral/Chaos x Good/Neutral/Evil) with practical roleplay explanations
export const ALIGNMENTS_3X3: { code: string; nameRu: string; shortRu: string; axisRu: string; descRu: string }[] = [
  {
    code: 'LG',
    nameRu: 'Законно-добрый',
    shortRu: 'ЗД',
    axisRu: 'Честь и защита слабых',
    descRu: 'Держит данное слово, уважает справедливый порядок и использует силу ради защиты людей.'
  },
  {
    code: 'NG',
    nameRu: 'Нейтрально-добрый',
    shortRu: 'НД',
    axisRu: 'Помощь по совести',
    descRu: 'Помогает другим просто потому, что так правильно — с оглядкой на законы или в обход них, если закон мешает спасти жизнь.'
  },
  {
    code: 'CG',
    nameRu: 'Хаотично-добрый',
    shortRu: 'ХД',
    axisRu: 'Свобода и доброе сердце',
    descRu: 'Не терпит тиранов, бюрократии и оков; поступает по велению совести, защищая чужую свободу.'
  },
  {
    code: 'LN',
    nameRu: 'Законно-нейтральный',
    shortRu: 'ЗН',
    axisRu: 'Кодекс, устав и порядок',
    descRu: 'Руководствуется уставом, традицией или личным кодексом превыше симпатий и эмоций.'
  },
  {
    code: 'TN',
    nameRu: 'Истинно нейтральный',
    shortRu: 'Н',
    axisRu: 'Равновесие и здравый смысл',
    descRu: 'Избегает фанатизма и крайностей; действует прагматично или охраняет естественный баланс мира.'
  },
  {
    code: 'CN',
    nameRu: 'Хаотично-нейтральный',
    shortRu: 'ХН',
    axisRu: 'Вольная птица',
    descRu: 'Живёт собственным умом и дорожит личной независимостью больше любых чужих правил и ожиданий.'
  },
  {
    code: 'LE',
    nameRu: 'Законно-злой',
    shortRu: 'ЗЗ',
    axisRu: 'Расчётливая власть',
    descRu: 'Использует иерархию, договоры и строгую дисциплину для достижения личного могущества без жалости.'
  },
  {
    code: 'NE',
    nameRu: 'Нейтрально-злой',
    shortRu: 'НЗ',
    axisRu: 'Холодная выгода',
    descRu: 'Делает всё, что приносит пользу ему самому, не обременяя себя ни кодексами чести, ни лишним хаосом.'
  },
  {
    code: 'CE',
    nameRu: 'Хаотично-злой',
    shortRu: 'ХЗ',
    axisRu: 'Разрушительная воля',
    descRu: 'Подчиняется только вспышкам жадности, гнева или жажды разрушения, отвергая любые ограничения.'
  }
];

export function formatRaceAsiLabel(abilityScores: Record<string, any> | undefined): string {
  if (!abilityScores) return 'На выбор';
  if (abilityScores.flexible) {
    if (abilityScores.mode === 'custom_lineage') return '+2 к 1 на выбор';
    return 'На выбор (+1×3)';
  }
  const map: Record<string, string> = { str: 'Сил', dex: 'Лов', con: 'Тел', int: 'Инт', wis: 'Мдр', cha: 'Хар', all: 'Все' };
  const parts: string[] = [];
  for (const [k, v] of Object.entries(abilityScores)) {
    if (k === 'choice' || k === 'mode') continue;
    if (typeof v === 'number') parts.push(`${map[k] || k} +${v}`);
  }
  if (abilityScores.choice && typeof abilityScores.choice === 'object') {
    const cnt = abilityScores.choice.count || 1;
    const amt = abilityScores.choice.amount || 1;
    parts.push(`+${amt} на выбор${cnt > 1 ? ` ×${cnt}` : ''}`);
  }
  return parts.length > 0 ? parts.join(', ') : 'На выбор (+1×3)';
}

export function recommendAlignments(
  race: CompendiumRace | undefined,
  cls: CompendiumClass | undefined,
  bg: CompendiumBackground | undefined,
  options?: {
    subraceCode?: string | null;
    draconicAncestry?: string | null;
    subclass?: { slug: string; nameRu: string } | null;
  }
): { recommendedCodes: string[]; reasons: { source: string; text: string }[] } {
  const scores: Record<string, number> = {
    LG: 0,
    NG: 0,
    CG: 0,
    LN: 0,
    TN: 0,
    CN: 0,
    LE: 0,
    NE: 0,
    CE: 0
  };
  const addScores = (patch: Record<string, number>) => {
    for (const [k, v] of Object.entries(patch)) {
      scores[k] = (scores[k] || 0) + v;
    }
  };
  const reasons: { source: string; text: string }[] = [];

  if (race) {
    const rs = race.slug;
    const subObj = options?.subraceCode
      ? race.subraces.find((s) => s.code === options.subraceCode) || null
      : !race.subraceOptional && race.hasSubrace
        ? race.subraces[0] || null
        : null;
    const subKey = `${subObj?.code || ''} ${subObj?.nameRu || ''}`.toLowerCase();
    const ancestryLow = (options?.draconicAncestry || '').toLowerCase();
    const raceTitle = subObj ? `Подраса (${subObj.nameRu})` : `Раса (${race.nameRu})`;

    // 1. Subrace-specific overrides FIRST (Drow, Duergar, Shadar-kai, Fallen Aasimar, Gith, Chromatic/Metallic, etc.)
    if (subKey.includes('drow') || subKey.includes('дроу')) {
      addScores({ CN: 4, NE: 4, TN: 2, LE: 2, CE: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Суровое воспитание Подземья и интриги домов Лолс формируют безжалостный расчёт или мятежный индивидуализм изгнанника — добродушие поверхностных эльфов здесь редкость.'
      });
    } else if (subKey.includes('шадар-кай') || subKey.includes('shadar')) {
      addScores({ LN: 4, TN: 4, CN: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Обитатели Царства Теней и служители Королевы Воронов смотрят на мир с холодным фатализмом, сдержанностью и верностью долгу.'
      });
    } else if (subKey.includes('гругач')) {
      addScores({ CN: 4, TN: 3 });
      reasons.push({
        source: raceTitle,
        text: 'Замкнутые дикие кланы гругачей превыше всего ставят неприкосновенность своих лесов и настороженно относятся к чужакам.'
      });
    } else if (subKey.includes('high-elf') || subKey.includes('высший эльф')) {
      addScores({ CG: 3, NG: 2, TN: 2, LN: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Высшие эльфы сочетают эльфийское свободолюбие с уважением к древнему магическому этикету и многовековой традиции.'
      });
    } else if (subKey.includes('дуэргар') || subKey.includes('duergar')) {
      addScores({ LE: 4, LN: 4, NE: 3, TN: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Серые дварфы Подземья закалены рабством и вечной угрозой глубин — они ценят железную дисциплину, угрюмый прагматизм и силу, а не милосердие.'
      });
    } else if (subKey.includes('deep-gnome') || subKey.includes('глубинный гном') || subKey.includes('свирфнеблин')) {
      addScores({ TN: 4, LN: 2, NG: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Жизнь в опасных пещерах Подземья приучает свирфнеблинов к осторожному нейтралитету, скрытности и тихой взаимовыручке внутри общины.'
      });
    } else if (subKey.includes('падший') || subKey.includes('fallen')) {
      addScores({ NE: 3, LE: 3, CN: 3, TN: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Падший аасимар отверг небесный путь или коснулся тьмы — им движут мрачная решимость, гордыня или болезненный внутренний раскол.'
      });
    } else if (subKey.includes('каратель') || subKey.includes('scourge')) {
      addScores({ LN: 3, LG: 3, CN: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Неистовый свет карателя требует выжигать зло без компромиссов и полумер, порой на грани фанатизма.'
      });
    } else if (subKey.includes('гитъянки') || subKey.includes('githyanki')) {
      addScores({ LE: 4, LN: 3, CN: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Воинственная астральная культура гитъянки строится на праве завоевателя и строгой воинской иерархии.'
      });
    } else if (subKey.includes('гитцераи') || subKey.includes('githzerai')) {
      addScores({ LN: 5, TN: 3 });
      reasons.push({
        source: raceTitle,
        text: 'Монастыри гитцераи посреди бурлящего Лимбо воспитывают абсолютную власть разума и дисциплины над хаосом.'
      });
    } else if (subKey.includes('тифлинг-бездны') || subKey.includes('бездн')) {
      addScores({ CN: 4, CE: 2, CG: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Отголоски Бездны в крови толкают к непредсказуемым порывам, бунту против любых рамок и стихийной воле.'
      });
    } else if (
      rs === 'tiefling' &&
      subObj &&
      (subKey.includes('асмодей') ||
        subKey.includes('диспатер') ||
        subKey.includes('маммон') ||
        subKey.includes('гласия') ||
        subKey.includes('зариэль') ||
        subKey.includes('левистус') ||
        subKey.includes('мефистофель') ||
        subKey.includes('вельзевул') ||
        subKey.includes('фьёрна'))
    ) {
      addScores({ CN: 3, LE: 3, TN: 2, CG: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Кровная связь с архидьяволами Девяти Преисподних ставит героя перед выбором: использовать холодный расчёт и амбиции наследия или демонстративно порвать с ним.'
      });
    } else if (
      rs.includes('dragonborn') &&
      (subKey.includes('цветные') ||
        ancestryLow.includes('красн') ||
        ancestryLow.includes('чёрн') ||
        ancestryLow.includes('черн') ||
        ancestryLow.includes('син') ||
        ancestryLow.includes('зелён') ||
        ancestryLow.includes('зелен') ||
        ancestryLow.includes('бел'))
    ) {
      const ancLabel = options?.draconicAncestry ? ` (${options.draconicAncestry})` : '';
      addScores({ LE: 3, CN: 3, LN: 2, CE: 2, TN: 2 });
      reasons.push({
        source: `${raceTitle}${ancLabel}`,
        text: 'Наследие цветных драконов несёт горделивый, властный нрав — уважение к силе и личному превосходству здесь заметно сильнее альтруизма.'
      });
    } else if (
      rs.includes('dragonborn') &&
      (subKey.includes('самоцветн') ||
        ancestryLow.includes('аметист') ||
        ancestryLow.includes('кристал') ||
        ancestryLow.includes('изумруд') ||
        ancestryLow.includes('сапфир') ||
        ancestryLow.includes('топаз'))
    ) {
      addScores({ TN: 4, LN: 2, CN: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Самоцветная родословная склоняет к отстранённому созерцанию, любознательности и взвешенному нейтралитету.'
      });
    } else if (rs.includes('dragonborn') && subKey.includes('равенит')) {
      addScores({ CG: 4, CN: 3, NG: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Память о свергнутом рабстве делает равенитов яростными защитниками личной свободы и врагами любой тирании.'
      });
    } else if (rs === 'genasi' && subObj) {
      if (subKey.includes('воздух')) {
        addScores({ CN: 4, CG: 3, TN: 2 });
        reasons.push({ source: raceTitle, text: 'Переменчивая стихия ветра не терпит привязи и строгих уставов.' });
      } else if (subKey.includes('земл')) {
        addScores({ LN: 4, TN: 3, LG: 2 });
        reasons.push({ source: raceTitle, text: 'Незыблемость камня проявляется в терпении, основательности и верности порядку.' });
      } else if (subKey.includes('огн')) {
        addScores({ CN: 4, CG: 2, NE: 2 });
        reasons.push({ source: raceTitle, text: 'Пламенный темперамент склоняет к гордости, страстным порывам и нетерпимости к диктату.' });
      } else {
        addScores({ TN: 4, NG: 2, CN: 2 });
        reasons.push({ source: raceTitle, text: 'Текучая природа воды располагает к спокойной независимости и адаптивности.' });
      }
    }
    // 2. Base Race archetypes
    else if (rs.includes('yuan-ti')) {
      addScores({ NE: 4, LE: 3, TN: 3 });
      reasons.push({
        source: raceTitle,
        text: 'Холодный, лишённый сентиментальности расчёт юань-ти ставит выживание и личную выгоду выше моральных догм.'
      });
    } else if (rs.includes('hobgoblin') || rs.includes('grung')) {
      addScores({ LE: 4, LN: 4 });
      reasons.push({
        source: raceTitle,
        text: 'Строгая кастовая или воинская субординация ставит дисциплину, иерархию и авторитет силы на первое место.'
      });
    } else if (rs.includes('kobold')) {
      addScores({ LE: 3, LN: 3, CN: 2, NE: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Выживание племени за счёт хитроумных ловушек и подчинения сильнейшему воспитывает расчётливость и прагматизм.'
      });
    } else if (rs === 'orc' || rs.includes('bugbear') || rs.includes('goblin')) {
      addScores({ CN: 4, NE: 3, CE: 2, TN: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Суровый закон добычи и выживания приучает полагаться на силу, хитрость и личную выгоду, не оглядываясь на чужие правила.'
      });
    } else if (rs.includes('half-orc')) {
      addScores({ CN: 3, CG: 2, TN: 2, LN: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Горячая кровь и жизнь между двумя культурами чаще ведут к прямолинейной воле и действиям по личному убеждению, а не по букве закона.'
      });
    } else if (rs.includes('dhampir') || rs.includes('hexblood') || rs.includes('reborn')) {
      addScores({ TN: 3, CN: 3, NE: 2, LN: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Тёмное перерождение и борьба с внутренним голодом или проклятием оставляют героя на грани между сдержанным самоконтролем и хищным началом.'
      });
    } else if (rs.includes('lizardfolk') || rs.includes('thri-kreen') || rs.includes('plasmoid')) {
      addScores({ TN: 5, LN: 1, CN: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Чуждое человеческим страстям природное мышление оценивает мир чисто практически: полезно, опасно или безразлично.'
      });
    } else if (rs.includes('kenku') || rs.includes('changeling')) {
      addScores({ CN: 4, TN: 3, CG: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Жизнь под чужими личинами и на обочине общества воспитывает гибкость, скрытность и недоверие к жёстким порядкам.'
      });
    } else if (rs.includes('vedalken') || rs.includes('warforged') || rs.includes('autognome')) {
      addScores({ LN: 4, TN: 3, LG: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Стремление к системному совершенству, логике и чёткому назначению естественно тяготеет к Закону и порядку.'
      });
    } else if (rs.includes('goliath') || rs.includes('leonin') || rs.includes('minotaur') || rs.includes('centaur')) {
      addScores({ LN: 3, CN: 3, TN: 3 });
      reasons.push({
        source: raceTitle,
        text: 'Племенной кодекс честного состязания и уважение к личной доблести сочетают верность обычаю со свободой воина.'
      });
    } else if (rs.includes('dwarf') || rs.includes('triton') || rs.includes('loxodon') || rs.includes('giff')) {
      addScores({ LG: 4, LN: 3, NG: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Традиции клана, честь стража и верность данному слову крепко связывают героя с Законом и защитой своих.'
      });
    } else if (
      rs.includes('elf') ||
      rs.includes('fairy') ||
      rs.includes('satyr') ||
      rs.includes('tabaxi') ||
      rs.includes('harengon') ||
      rs.includes('kender') ||
      rs.includes('aarakocra') ||
      rs.includes('owlin') ||
      rs.includes('hadozee')
    ) {
      addScores({ CG: 4, CN: 3, NG: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Любовь к личной свободе, странствиям и живому миру естественно склоняет к Хаотично-доброму или вольному пути.'
      });
    } else if (rs.includes('tiefling')) {
      addScores({ CN: 4, CG: 2, TN: 2, LE: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Жизнь вопреки чужим предрассудкам формирует независимый, недоверчивый к властям характер.'
      });
    } else if (rs.includes('halfling') || rs.includes('gnome') || rs.includes('aasimar') || rs.includes('firbolg') || rs.includes('kalashtar') || rs.includes('tortle')) {
      addScores({ NG: 4, LG: 2, CG: 2, TN: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Добросердечность, эмпатия и забота об общине чаще всего ведут к созидательному, Доброму мировоззрению.'
      });
    } else if (rs.includes('dragonborn')) {
      addScores({ LG: 3, LN: 2, NG: 2 });
      reasons.push({
        source: raceTitle,
        text: 'Гордость драконьего рода и стремление к мастерству требуют твёрдых жизненных принципов.'
      });
    } else {
      addScores({ TN: 2, NG: 2, CN: 1, LN: 1 });
      reasons.push({
        source: raceTitle,
        text: 'Гибкий народ без врождённых догм — моральный вектор задают выбранный класс и прошлое героя.'
      });
    }
  }

  if (cls) {
    const cs = cls.slug;
    const subSlug = (options?.subclass?.slug || '').toLowerCase();
    const subName = options?.subclass?.nameRu || '';
    const clsLabel = subName ? `Класс (${cls.nameRu} — ${subName})` : `Класс (${cls.nameRu})`;

    // Subclass-aware 1st-level overrides (Cleric Domains, Warlock Patrons, Sorcerer Origins)
    if (cs === 'cleric' && subSlug.includes('смерт')) {
      addScores({ NE: 4, LE: 3, LN: 2 });
      reasons.push({ source: clsLabel, text: 'Домен смерти обращён к тёмным божествам некромантии и увядания, отвергая привычное милосердие.' });
    } else if (cs === 'cleric' && subSlug.includes('обман')) {
      addScores({ CN: 4, NE: 2, CG: 2 });
      reasons.push({ source: clsLabel, text: 'Домен обмана покровительствует интригам, иллюзиям и насмешке над косными порядками.' });
    } else if (cs === 'cleric' && (subSlug.includes('порядк') || subSlug.includes('кузн'))) {
      addScores({ LN: 4, LG: 3, LE: 1 });
      reasons.push({ source: clsLabel, text: 'Служение закону и созидательному труду ставит иерархию, устав и мастерство во главу угла.' });
    } else if (cs === 'cleric' && (subSlug.includes('бур') || subSlug.includes('войн'))) {
      addScores({ LN: 3, CN: 3, LG: 2, CG: 1 });
      reasons.push({ source: clsLabel, text: 'Вера закаляется в битве и буре — здесь ценятся решительность, отвага и сила духа.' });
    } else if (cs === 'cleric' && (subSlug.includes('упокоен') || subSlug.includes('знан') || subSlug.includes('маги') || subSlug.includes('природ'))) {
      addScores({ TN: 4, LN: 2, NG: 2 });
      reasons.push({ source: clsLabel, text: 'Хранение равновесия между жизнью, знанием и неизбежным концом располагает к мудрому нейтралитету.' });
    } else if (cs === 'warlock' && subSlug.includes('небожител')) {
      addScores({ NG: 4, LG: 3, CG: 2 });
      reasons.push({ source: clsLabel, text: 'Договор с существом Высших Планов направляет тайную мощь колдуна на исцеление и борьбу с тьмой.' });
    } else if (cs === 'warlock' && (subSlug.includes('исчад') || subSlug.includes('нежит') || subSlug.includes('бессмертн'))) {
      addScores({ NE: 3, LE: 3, CN: 3, TN: 1 });
      reasons.push({ source: clsLabel, text: 'Сделка с тёмными силами Преисподней или нежитью требует холодной амбиции или отчаянной готовности платить любую цену.' });
    } else if (cs === 'warlock' && subSlug.includes('архифе')) {
      addScores({ CN: 4, CG: 3, TN: 1 });
      reasons.push({ source: clsLabel, text: 'Капризное покровительство Владык Фей уводит героя далеко от прямолинейных людских законов.' });
    } else if (cs === 'sorcerer' && subSlug.includes('заводн')) {
      addScores({ LN: 5, LG: 2, TN: 2 });
      reasons.push({ source: clsLabel, text: 'Искра Механуса упорядочивает магию и мышление в сторону гармонии, логики и вселенского Закона.' });
    } else if (cs === 'sorcerer' && subSlug.includes('дик')) {
      addScores({ CN: 5, CG: 3 });
      reasons.push({ source: clsLabel, text: 'Первозданный хаос Дикой магии органично сочетается со спонтанным, не признающим оков характером.' });
    } else if (cs === 'sorcerer' && subSlug.includes('божествен')) {
      addScores({ NG: 3, LG: 3, CG: 2, LN: 1 });
      reasons.push({ source: clsLabel, text: 'Небесная искра в крови наделяет чародея обострённым чувством предназначения и долга.' });
    } else if (cs === 'sorcerer' && (subSlug.includes('тенев') || subSlug.includes('аберрант'))) {
      addScores({ TN: 3, CN: 3, NE: 2 });
      reasons.push({ source: clsLabel, text: 'Иномирная или теневая природа дара отдаляет героя от привычных моральных условностей.' });
    } else {
      const classNotes: Record<string, { add: Record<string, number>; text: string }> = {
        paladin: { add: { LG: 4, NG: 2, LN: 3 }, text: 'Священная клятва опирается на кодекс чести, дисциплину и защиту слабых.' },
        monk: { add: { LN: 4, LG: 3, TN: 2 }, text: 'Монастырская практика требует строгой самодисциплины и внутреннего порядка.' },
        cleric: { add: { LG: 3, NG: 3, LN: 2 }, text: 'Служение вере и общине связывает героя с моральным долгом.' },
        druid: { add: { TN: 4, NG: 2, CN: 2 }, text: 'Равновесие живой природы для друида важнее городских законов и политики.' },
        ranger: { add: { CG: 3, TN: 3, NG: 2, CN: 2 }, text: 'Охрана диких рубежей учит полагаться на собственное чутьё и совесть, а не на приказы.' },
        bard: { add: { CG: 3, CN: 3, NG: 2 }, text: 'Свобода дороги, музыки и живого чувства редко уживается со строгой муштрой.' },
        rogue: { add: { CN: 4, TN: 2, NE: 2, CG: 2 }, text: 'Ремесло плута строится на смекалке, личной выгоде и обходе чужих запретов.' },
        barbarian: { add: { CN: 4, CG: 2, TN: 2 }, text: 'Вольный дух и боевая ярость ставят личную отвагу выше писаных законов.' },
        wizard: { add: { TN: 3, LN: 3, NG: 1 }, text: 'Методичное исследование тайных искусств поощряет системность и трезвый расчёт.' },
        artificer: { add: { TN: 3, LN: 2, NG: 2 }, text: 'Изобретательство требует структурного ума и практической пользы.' },
        fighter: { add: { LN: 3, TN: 2, LG: 2, CN: 1 }, text: 'Воинская выучка приучает к выдержке, а моральная цель зависит от того, кому служит ваш клинок.' },
        warlock: { add: { CN: 3, TN: 2, LE: 2, NE: 2 }, text: 'Тайный договор с могущественным покровителем ставит личную цель выше общепринятых норм.' },
        sorcerer: { add: { CN: 3, CG: 3, TN: 1 }, text: 'Врождённый дар магии тяготеет к свободе воли и самовыражения.' }
      };
      const info = classNotes[cs];
      if (info) {
        addScores(info.add);
        reasons.push({ source: clsLabel, text: info.text });
      }
    }
  }

  if (bg) {
    const bs = bg.slug;
    if (bs.includes('rakdos')) {
      addScores({ CE: 4, CN: 4 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Карнавальный культ Ракдосов отвергает любые тормоза ради зрелища, хаоса и опасного удовольствия.' });
    } else if (bs.includes('volstrucker') || bs.includes('dimir') || bs.includes('orzhov')) {
      addScores({ LE: 4, NE: 3, LN: 2 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Тайные операции, шантаж или долговые узы воспитывают хладнокровный расчёт внутри жёсткой структуры.' });
    } else if (bs.includes('criminal') || bs.includes('smuggler') || bs.includes('bounty-hunter')) {
      addScores({ CN: 3, NE: 2, TN: 2, LE: 1 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Подпольный промысел учит цинизму, осторожности и жизни по собственным понятиям в обход закона.' });
    } else if (bs.includes('charlatan') || bs.includes('pirate') || bs.includes('urchin') || bs.includes('gambler') || bs.includes('gruul')) {
      addScores({ CN: 4, CG: 2, NE: 1 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Жизнь по ту сторону правил учит доверять дерзости и случаю, а не властям.' });
    } else if (
      bs.includes('soldier') ||
      bs.includes('knight') ||
      bs.includes('city-watch') ||
      bs.includes('azorius') ||
      bs.includes('boros') ||
      bs.includes('marine')
    ) {
      addScores({ LN: 3, LG: 3, LE: 1 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Опыт воинской присяги, караула и устава укрепляет верность порядку и дисциплине.' });
    } else if (bs.includes('noble') || bs.includes('courtier') || bs.includes('house-agent') || bs.includes('plaintiff')) {
      addScores({ LN: 3, LE: 2, LG: 2 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Привилегии статуса и придворная политика приучают использовать закон, этикет и влияние в своих интересах.' });
    } else if (bs.includes('acolyte') || bs.includes('selesnya')) {
      addScores({ LG: 3, NG: 3, LN: 2 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Храмовое воспитание и служение общине прививают уважение к вере и высшему долгу.' });
    } else if (bs.includes('folk-hero') || bs.includes('grinner') || bs.includes('witchlight')) {
      addScores({ CG: 4, NG: 3 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Заступничество за простых людей против произвола — классический путь доброго героя.' });
    } else if (bs.includes('sage') || bs.includes('hermit') || bs.includes('outlander') || bs.includes('archaeologist') || bs.includes('anthropologist') || bs.includes('scholar') || bs.includes('planar')) {
      addScores({ TN: 3, CN: 2, LN: 1 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Отстранённый поиск знаний или выживание в диких землях вдали от политики склоняют к независимости и трезвому взгляду.' });
    } else if (bs.includes('haunted') || bs.includes('ruined')) {
      addScores({ TN: 2, CN: 2, NG: 2, NE: 1 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Пережитая трагедия заставляет героя либо отчаянно защищать других от зла, либо ожесточиться.' });
    } else {
      addScores({ TN: 2, NG: 1, LN: 1, CN: 1 });
      reasons.push({ source: `Предыстория (${bg.nameRu})`, text: 'Ваше ремесло и прошлое одинаково хорошо сочетаются и с честным трудом, и с прагматичной выгодой.' });
    }
  }

  const sorted = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([code]) => code);

  return { recommendedCodes: sorted, reasons };
}

export function generateRaceNameAndAppearance(raceSlug: string): { name: string; appearance: CharacterAppearance } {
  const presets: Record<string, { names: string[]; age: string; height: string; weight: string; eyes: string; skin: string; hair: string }> = {
    dwarf: {
      names: ['Торгрим Камнещит', 'Брунхильда Рудокоп', 'Балин Железнобород', 'Дагна Стальная Наковальня'],
      age: '85 лет',
      height: '138 см',
      weight: '74 кг',
      eyes: 'Тёмно-янтарные',
      skin: 'Загорелая землистая',
      hair: 'Рыже-бурая коса'
    },
    elf: {
      names: ['Аэлар ЛунныйШелест', 'Лиатрис Звёздная Роса', 'Каэль Ночной Ветер', 'Сильвана Серебряный Лист'],
      age: '140 лет',
      height: '178 см',
      weight: '62 кг',
      eyes: 'Изумрудно-зелёные',
      skin: 'Светлый фарфор',
      hair: 'Серебристо-пепельные'
    },
    'half-elf': {
      names: ['Лира Вейл', 'Ренар Соколиный Взор', 'Эвелин Таласса', 'Дориан Вереск'],
      age: '29 лет',
      height: '174 см',
      weight: '67 кг',
      eyes: 'Серо-зелёные',
      skin: 'Светло-оливковая',
      hair: 'Тёмно-каштановые'
    },
    tiefling: {
      names: ['Веспер Пепельная', 'Каллиста Закат', 'Мордай Искра', 'Азазель Шёпот'],
      age: '24 года',
      height: '172 см',
      weight: '64 кг',
      eyes: 'Расплавленное золото',
      skin: 'Багряно-пепельная',
      hair: 'Иссиня-чёрные'
    },
    dragonborn: {
      names: ['Архан Пламенный Клык', 'Сوراкс Бронзовый Щит', 'Нала Грозовой Гребень'],
      age: '22 года',
      height: '196 см',
      weight: '112 кг',
      eyes: 'Вертикальные золотые',
      skin: 'Бронзовая чешуя',
      hair: 'Роговой гребень'
    },
    halfling: {
      names: ['Майло Чайный Лист', 'Рози Быстрая Ножка', 'Финн Тёплый Очаг'],
      age: '31 год',
      height: '94 см',
      weight: '19 кг',
      eyes: 'Ореховые',
      skin: 'Румяная',
      hair: 'Кудрявые русые'
    }
  };

  const p = presets[raceSlug] || {
    names: ['Аларик Северный Ветер', 'Мирабель Вороново Крыло', 'Гаррет Серый Плащ', 'Селена Рассветная'],
    age: '26 лет',
    height: '176 см',
    weight: '72 кг',
    eyes: 'Серые',
    skin: 'Светлая со шрамом',
    hair: 'Тёмно-русые'
  };

  const name = p.names[Math.floor(Math.random() * p.names.length)];
  return {
    name,
    appearance: {
      age: p.age,
      height: p.height,
      weight: p.weight,
      eyes: p.eyes,
      skin: p.skin,
      hair: p.hair
    }
  };
}

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export const POINT_BUY_COST: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9
};

export function abilityMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatSigned(n: number): string {
  return n >= 0 ? `+${n}` : `−${Math.abs(n)}`;
}

export function proficiencyBonus(level: number): number {
  return Math.ceil(Math.max(1, level) / 4) + 1;
}

export function computePointBuySpent(scores: AbilityScores): number {
  return ABILITIES.reduce((sum, a) => sum + (POINT_BUY_COST[scores[a.key]] ?? 0), 0);
}

export function roll4d6DropLowest(): number {
  const rolls = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6) + 1).sort((a, b) => a - b);
  return rolls[1] + rolls[2] + rolls[3];
}

// Resolve Racial Ability Bonuses (fixed + flexible choices)
export function getRaceAbilitySpec(race: CompendiumRace | undefined, subraceCode: string | null) {
  const fixed: Partial<Record<AbilityKey, number>> = {};
  let flexCount = 0;
  let flexAmount = 1;
  let flexExclude: AbilityKey[] = [];

  if (!race) return { fixed, flexCount, flexAmount, flexExclude };

  const sub = subraceCode
    ? race.subraces.find((s) => s.code === subraceCode) || (!race.subraceOptional ? race.subraces[0] || null : null)
    : !race.subraceOptional && race.hasSubrace
      ? race.subraces[0] || null
      : null;
  const applyObj = (obj: Record<string, any> | undefined) => {
    if (!obj) return;
    for (const a of ABILITIES) {
      if (typeof obj[a.key] === 'number') {
        fixed[a.key] = (fixed[a.key] || 0) + obj[a.key];
      }
    }
    if (obj.all && typeof obj.all === 'number') {
      for (const a of ABILITIES) fixed[a.key] = (fixed[a.key] || 0) + obj.all;
    }
    if (obj.choice && typeof obj.choice === 'object') {
      flexCount = Number(obj.choice.count || 0);
      flexAmount = Number(obj.choice.amount || 1);
      flexExclude = (obj.choice.exclude || []) as AbilityKey[];
    }
  };

  if (sub && sub.asiReplacesRace) {
    applyObj(sub.abilityScores);
  } else {
    applyObj(race.abilityScores);
    if (sub) applyObj(sub.abilityScores);
  }

  // Accurate PHB Variant Human (+1 to 2 stats), TCoE Custom Lineage (+2 to 1 stat), and post-TCoE flexible lineages (+1 to 3 stats)
  if (Object.keys(fixed).length === 0 && flexCount === 0) {
    if (sub?.code === 'variant-human') {
      flexCount = 2;
      flexAmount = 1;
    } else if (race.slug === 'custom-lineage' || race.abilityScores?.mode === 'custom_lineage') {
      flexCount = 1;
      flexAmount = 2;
    } else {
      flexCount = 3;
      flexAmount = 1;
    }
  }

  return { fixed, flexCount, flexAmount, flexExclude };
}

const FULL_CASTER_SLOTS: number[][] = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1]
];

export function computeSpellSlots(
  cls: CompendiumClass | undefined,
  level: number,
  prevSlots: SpellSlotLevel[] = [],
  subclassSlug?: string | null
): SpellSlotLevel[] {
  if (!cls) return [];
  const isThirdCaster =
    subclassSlug === 'fighter-мистический-рыцарь' || subclassSlug === 'rogue-мистический-ловкач';

  if (cls.spellcasting.progression === 'none' && !isThirdCaster) return [];
  const prog = isThirdCaster ? 'third' : cls.spellcasting.progression;

  if (prog === 'pact') {
    const pactLevel = Math.min(5, Math.ceil(level / 2));
    const pactMax = level >= 17 ? 4 : level >= 11 ? 3 : level >= 2 ? 2 : 1;
    const prev = prevSlots.find((s) => s.level === pactLevel);
    return [{ level: pactLevel, max: pactMax, used: Math.min(pactMax, prev?.used ?? 0) }];
  }

  let effectiveLevel = level;
  if (prog === 'third') {
    if (level < 3) return [];
    effectiveLevel = Math.ceil(level / 3);
  } else if (prog === 'half') {
    if (level < 2) return [];
    effectiveLevel = Math.ceil(level / 2);
  } else if (prog === 'artificer') {
    effectiveLevel = Math.ceil(level / 2);
  }

  const row = FULL_CASTER_SLOTS[Math.max(0, Math.min(19, effectiveLevel - 1))] || [];
  return row.map((max, idx) => {
    const lvl = idx + 1;
    const prev = prevSlots.find((s) => s.level === lvl);
    return { level: lvl, max, used: Math.min(max, prev?.used ?? 0) };
  });
}

export function computeSpellLimitsForLevel(
  cls: CompendiumClass | undefined,
  subclassSlug: string | null | undefined,
  level: number,
  abilities: AbilityScores
): {
  canCast: boolean;
  spellListClass: string;
  ability: AbilityKey | null;
  maxSpellLevel: number;
  cantripLimit: number;
  spellLimit: number;
  modeLabelRu: string;
} {
  if (!cls) {
    return { canCast: false, spellListClass: 'wizard', ability: null, maxSpellLevel: 0, cantripLimit: 0, spellLimit: 0, modeLabelRu: '' };
  }
  const lvl = Math.max(1, Math.min(20, level));

  if (subclassSlug === 'fighter-мистический-рыцарь' || subclassSlug === 'rogue-мистический-ловкач') {
    if (lvl < 3) {
      return { canCast: false, spellListClass: 'wizard', ability: 'int', maxSpellLevel: 0, cantripLimit: 0, spellLimit: 0, modeLabelRu: 'Откроется на 3-м уровне' };
    }
    const isAT = subclassSlug === 'rogue-мистический-ловкач';
    const knownTable = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
    return {
      canCast: true,
      spellListClass: 'wizard',
      ability: 'int',
      maxSpellLevel: lvl >= 19 ? 4 : lvl >= 13 ? 3 : lvl >= 7 ? 2 : 1,
      cantripLimit: isAT ? (lvl >= 10 ? 4 : 3) : lvl >= 10 ? 3 : 2,
      spellLimit: knownTable[lvl - 1] || 3,
      modeLabelRu: 'Известные чары (список волшебника)'
    };
  }

  const prog = cls.spellcasting.progression;
  const ab = cls.spellcasting.ability;
  if (prog === 'none' || !ab) {
    return { canCast: false, spellListClass: cls.slug, ability: null, maxSpellLevel: 0, cantripLimit: 0, spellLimit: 0, modeLabelRu: '' };
  }

  if (prog === 'half' && lvl < 2) {
    return { canCast: false, spellListClass: cls.slug, ability: ab, maxSpellLevel: 0, cantripLimit: 0, spellLimit: 0, modeLabelRu: 'Заклинания с 2-го уровня' };
  }

  const slots = computeSpellSlots(cls, lvl, [], subclassSlug);
  const maxSpellLevel = slots.reduce((m, s) => Math.max(m, s.level), 1);
  const mod = abilityMod(abilities[ab]);

  if (prog === 'pact') {
    const warlockKnown = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15];
    return {
      canCast: true,
      spellListClass: cls.slug,
      ability: ab,
      maxSpellLevel,
      cantripLimit: lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2,
      spellLimit: warlockKnown[lvl - 1] || 2,
      modeLabelRu: 'Магия договора (известно)'
    };
  }

  if (prog === 'artificer') {
    return {
      canCast: true,
      spellListClass: cls.slug,
      ability: ab,
      maxSpellLevel,
      cantripLimit: lvl >= 14 ? 4 : lvl >= 10 ? 3 : 2,
      spellLimit: Math.max(1, Math.floor(lvl / 2) + mod),
      modeLabelRu: 'Подготавливаемые заклинания'
    };
  }

  if (prog === 'half') {
    if (cls.slug === 'ranger') {
      const rangerKnown = [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11];
      return {
        canCast: true,
        spellListClass: cls.slug,
        ability: ab,
        maxSpellLevel,
        cantripLimit: 0,
        spellLimit: rangerKnown[lvl - 1] || 2,
        modeLabelRu: 'Известные заклинания'
      };
    }
    return {
      canCast: true,
      spellListClass: cls.slug,
      ability: ab,
      maxSpellLevel,
      cantripLimit: 0,
      spellLimit: Math.max(1, Math.floor(lvl / 2) + mod),
      modeLabelRu: 'Подготавливаемые заклинания'
    };
  }

  // Full casters
  let cantripLimit = cls.spellcasting.cantripsAt1;
  if (cls.slug === 'sorcerer') cantripLimit = lvl >= 10 ? 6 : lvl >= 4 ? 5 : 4;
  else if (cls.slug === 'bard' || cls.slug === 'druid') cantripLimit = lvl >= 10 ? 4 : lvl >= 4 ? 3 : 2;
  else cantripLimit = lvl >= 10 ? 5 : lvl >= 4 ? 4 : 3;

  if (cls.spellcasting.mode === 'spellbook') {
    return {
      canCast: true,
      spellListClass: cls.slug,
      ability: ab,
      maxSpellLevel,
      cantripLimit,
      spellLimit: 6 + (lvl - 1) * 2,
      modeLabelRu: 'Книга заклинаний'
    };
  }
  if (cls.slug === 'sorcerer') {
    const sorcKnown = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15];
    return {
      canCast: true,
      spellListClass: cls.slug,
      ability: ab,
      maxSpellLevel,
      cantripLimit,
      spellLimit: sorcKnown[lvl - 1] || 2,
      modeLabelRu: 'Известные заклинания'
    };
  }
  if (cls.slug === 'bard') {
    const bardKnown = [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22];
    return {
      canCast: true,
      spellListClass: cls.slug,
      ability: ab,
      maxSpellLevel,
      cantripLimit,
      spellLimit: bardKnown[lvl - 1] || 4,
      modeLabelRu: 'Известные заклинания'
    };
  }

  return {
    canCast: true,
    spellListClass: cls.slug,
    ability: ab,
    maxSpellLevel,
    cantripLimit,
    spellLimit: Math.max(1, lvl + mod),
    modeLabelRu: 'Подготавливаемые заклинания'
  };
}

export interface ComputedEffectModifiers {
  acBonus: number;
  acFloor: number;
  mageArmorEffect: boolean;
  speedBonus: number;
  speedMultiplier: number;
  maxHpBonus: number;
  attackFlatBonus: number;
  saveFlatBonus: number;
  meleeDamageFlatBonus: number;
  attackDiceSuffix: string; // e.g. "+1d4" or "-1d4"
  saveDiceSuffix: string;
  checkDiceSuffix: string;
  weaponDamageDiceSuffix: string; // e.g. "+1d6"
  extraResistances: DamageTypeId[];
  attackModeHint: 'normal' | 'advantage' | 'disadvantage';
}

export function computeActiveEffectMods(sheet: CharacterSheet, compendium: CompendiumData): ComputedEffectModifiers {
  const res: ComputedEffectModifiers = {
    acBonus: 0,
    acFloor: 0,
    mageArmorEffect: false,
    speedBonus: 0,
    speedMultiplier: 1,
    maxHpBonus: 0,
    attackFlatBonus: 0,
    saveFlatBonus: 0,
    meleeDamageFlatBonus: 0,
    attackDiceSuffix: '',
    saveDiceSuffix: '',
    checkDiceSuffix: '',
    weaponDamageDiceSuffix: '',
    extraResistances: [],
    attackModeHint: 'normal'
  };

  let adv = false;
  let disadv = false;

  const activeSlugs = sheet.activeEffects || [];
  for (const slug of activeSlugs) {
    const eff = (compendium.effects || []).find((e) => e.slug === slug);
    if (!eff) continue;
    const m = eff.mods || {};
    if (typeof m.ac_bonus === 'number') res.acBonus += m.ac_bonus;
    if (typeof m.ac_floor === 'number') res.acFloor = Math.max(res.acFloor, m.ac_floor);
    if (m.ac_override?.base === 13) res.mageArmorEffect = true;
    if (typeof m.speed_bonus === 'number') res.speedBonus += m.speed_bonus;
    if (typeof m.speed_multiplier === 'number') res.speedMultiplier *= m.speed_multiplier;
    if (typeof m.hp_max_bonus === 'number') res.maxHpBonus += m.hp_max_bonus;
    if (m.attack_bonus_dice) res.attackDiceSuffix += `+${m.attack_bonus_dice}`;
    if (m.attack_penalty_dice) res.attackDiceSuffix += `-${m.attack_penalty_dice}`;
    if (m.save_bonus_dice) res.saveDiceSuffix += `+${m.save_bonus_dice}`;
    if (m.save_penalty_dice) res.saveDiceSuffix += `-${m.save_penalty_dice}`;
    if (m.check_bonus_dice) res.checkDiceSuffix += `+${m.check_bonus_dice}`;
    if (m.weapon_damage_bonus_dice) res.weaponDamageDiceSuffix += `+${m.weapon_damage_bonus_dice}`;
    if (m.melee_damage_bonus_by_barbarian_level) {
      res.meleeDamageFlatBonus += sheet.level >= 16 ? 4 : sheet.level >= 9 ? 3 : 2;
    }
    if (Array.isArray(m.resistance)) {
      for (const dt of m.resistance) {
        if (!res.extraResistances.includes(dt)) res.extraResistances.push(dt);
      }
    }
    if (m.advantage_attacks) adv = true;
  }

  for (const ce of sheet.customEffects || []) {
    res.acBonus += ce.acBonus || 0;
    res.attackFlatBonus += ce.attackBonus || 0;
    res.saveFlatBonus += ce.saveBonus || 0;
    res.speedBonus += ce.speedBonus || 0;
  }

  // Condition & Exhaustion mechanical impacts
  const conds = sheet.conditions || [];
  if (
    conds.includes('poisoned') ||
    conds.includes('blinded') ||
    conds.includes('frightened') ||
    conds.includes('prone') ||
    conds.includes('restrained') ||
    sheet.exhaustion >= 3
  ) {
    disadv = true;
  }
  if (conds.includes('invisible')) {
    adv = true;
  }
  if (
    conds.includes('grappled') ||
    conds.includes('restrained') ||
    conds.includes('paralyzed') ||
    conds.includes('petrified') ||
    conds.includes('stunned') ||
    conds.includes('unconscious') ||
    sheet.exhaustion >= 5
  ) {
    res.speedMultiplier = 0;
  } else if (sheet.exhaustion >= 2) {
    res.speedMultiplier *= 0.5;
  }

  res.attackModeHint = adv && !disadv ? 'advantage' : disadv && !adv ? 'disadvantage' : 'normal';
  return res;
}

export function computeEffectiveSpeed(sheet: CharacterSheet, compendium: CompendiumData): number {
  const mods = computeActiveEffectMods(sheet, compendium);
  if (mods.speedMultiplier === 0) return 0;
  return Math.floor((sheet.speed + mods.speedBonus) * mods.speedMultiplier);
}

export function isAsiLevel(classSlug: string, level: number): boolean {
  if (classSlug === 'fighter') return [4, 6, 8, 12, 14, 16, 19].includes(level);
  if (classSlug === 'rogue') return [4, 8, 10, 12, 16, 19].includes(level);
  return [4, 8, 12, 16, 19].includes(level);
}

export function getAsiLevelsUpTo(classSlug: string, level: number): number[] {
  const out: number[] = [];
  for (let l = 1; l <= Math.min(20, level); l++) {
    if (isAsiLevel(classSlug, l)) out.push(l);
  }
  return out;
}

export const CLASS_STARTING_GOLD: Record<
  string,
  { diceCount: number; diceSides: number; mult: number; formulaRu: string; avgGp: number }
> = {
  barbarian: { diceCount: 2, diceSides: 4, mult: 10, formulaRu: '2d4 × 10 ЗМ', avgGp: 50 },
  bard: { diceCount: 5, diceSides: 4, mult: 10, formulaRu: '5d4 × 10 ЗМ', avgGp: 125 },
  cleric: { diceCount: 5, diceSides: 4, mult: 10, formulaRu: '5d4 × 10 ЗМ', avgGp: 125 },
  druid: { diceCount: 2, diceSides: 4, mult: 10, formulaRu: '2d4 × 10 ЗМ', avgGp: 50 },
  fighter: { diceCount: 5, diceSides: 4, mult: 10, formulaRu: '5d4 × 10 ЗМ', avgGp: 125 },
  monk: { diceCount: 5, diceSides: 4, mult: 1, formulaRu: '5d4 ЗМ', avgGp: 13 },
  paladin: { diceCount: 5, diceSides: 4, mult: 10, formulaRu: '5d4 × 10 ЗМ', avgGp: 125 },
  ranger: { diceCount: 5, diceSides: 4, mult: 10, formulaRu: '5d4 × 10 ЗМ', avgGp: 125 },
  rogue: { diceCount: 4, diceSides: 4, mult: 10, formulaRu: '4d4 × 10 ЗМ', avgGp: 100 },
  sorcerer: { diceCount: 3, diceSides: 4, mult: 10, formulaRu: '3d4 × 10 ЗМ', avgGp: 75 },
  warlock: { diceCount: 4, diceSides: 4, mult: 10, formulaRu: '4d4 × 10 ЗМ', avgGp: 100 },
  wizard: { diceCount: 4, diceSides: 4, mult: 10, formulaRu: '4d4 × 10 ЗМ', avgGp: 100 },
  artificer: { diceCount: 5, diceSides: 4, mult: 10, formulaRu: '5d4 × 10 ЗМ', avgGp: 125 }
};

export function rollStartingGoldGp(classSlug: string): { totalGp: number; rolls: number[]; formulaRu: string } {
  const spec = CLASS_STARTING_GOLD[classSlug] || CLASS_STARTING_GOLD.fighter;
  const rolls = Array.from({ length: spec.diceCount }, () => Math.floor(Math.random() * spec.diceSides) + 1);
  const sum = rolls.reduce((a, b) => a + b, 0);
  return { totalGp: sum * spec.mult, rolls, formulaRu: spec.formulaRu };
}

export function parseCostToCp(costStr: string | undefined | null): number {
  if (!costStr) return 0;
  const normalized = String(costStr)
    .replace(/(\d)\s+(\d)/g, '$1$2')
    .replace(',', '.')
    .toLowerCase();
  const m = normalized.match(/(\d+(?:\.\d+)?)\s*(пм|зм|эм|см|мм)/);
  if (!m) return 0;
  const val = Number(m[1]);
  const unit = m[2];
  const mult = unit === 'пм' ? 1000 : unit === 'зм' ? 100 : unit === 'эм' ? 50 : unit === 'см' ? 10 : 1;
  return Math.round(val * mult);
}

export function splitCpToCoins(totalCp: number): { gp: number; sp: number; cp: number } {
  const clamped = Math.max(0, Math.round(totalCp));
  const gp = Math.floor(clamped / 100);
  const sp = Math.floor((clamped % 100) / 10);
  const cp = clamped % 10;
  return { gp, sp, cp };
}

export function formatCpRu(totalCp: number): string {
  const sign = totalCp < 0 ? '−' : '';
  const { gp, sp, cp } = splitCpToCoins(Math.abs(totalCp));
  const parts: string[] = [];
  if (gp > 0 || (sp === 0 && cp === 0)) parts.push(`${gp} ЗМ`);
  if (sp > 0) parts.push(`${sp} СМ`);
  if (cp > 0) parts.push(`${cp} ММ`);
  return sign + parts.join(' ');
}

// Accurate Armor Class Calculation (including Fighting Style: Defense, Armor of Shadows, Draconic Resilience, active buffs)
export function computeArmorClass(sheet: CharacterSheet, compendium: CompendiumData): { total: number; breakdown: string } {
  const dexMod = abilityMod(sheet.abilities.dex);
  const conMod = abilityMod(sheet.abilities.con);
  const wisMod = abilityMod(sheet.abilities.wis);
  const effMods = computeActiveEffectMods(sheet, compendium);
  const styles = sheet.featureChoices?.fighting_style || [];
  const invocations = sheet.featureChoices?.invocations || [];

  let base = 10 + dexMod;
  let label = `Без доспеха (10 + ЛОВ ${formatSigned(dexMod)})`;

  if (sheet.equippedArmorSlug) {
    const arm = compendium.armor.find((a) => a.slug === sheet.equippedArmorSlug);
    if (arm) {
      const dexPart = arm.addDex ? Math.min(arm.maxDex, dexMod) : 0;
      base = arm.baseAc + dexPart;
      label = `${arm.nameRu} (${arm.baseAc}${arm.addDex ? ` + ЛОВ ${formatSigned(dexPart)}` : ''})`;
    }
  } else if (sheet.mageArmorActive || effMods.mageArmorEffect || invocations.includes('armor-of-shadows')) {
    base = 13 + dexMod;
    label = invocations.includes('armor-of-shadows')
      ? `Доспехи теней (13 + ЛОВ ${formatSigned(dexMod)})`
      : `Доспехи мага (13 + ЛОВ ${formatSigned(dexMod)})`;
  } else if (sheet.classSlug === 'sorcerer' && sheet.subclassSlug?.includes('дракон')) {
    base = 13 + dexMod;
    label = `Драконья устойчивость (13 + ЛОВ ${formatSigned(dexMod)})`;
  } else if (sheet.classSlug === 'barbarian') {
    base = 10 + dexMod + conMod;
    label = `Защита без доспехов (10 + ЛОВ + ТЕЛ)`;
  } else if (sheet.classSlug === 'monk' && !sheet.shieldEquipped) {
    base = 10 + dexMod + wisMod;
    label = `Защита без доспехов (10 + ЛОВ + МДР)`;
  }

  const defenseBonus = sheet.equippedArmorSlug && styles.includes('defense') ? 1 : 0;
  const shieldPart = sheet.shieldEquipped ? 2 : 0;
  const totalBonus = (sheet.acBonus || 0) + effMods.acBonus;
  const rawTotal = base + defenseBonus + shieldPart + totalBonus;
  const total = Math.max(effMods.acFloor, rawTotal);

  const parts = [label];
  if (defenseBonus) parts.push('Оборона +1');
  if (shieldPart) parts.push('Щит +2');
  if (totalBonus !== 0) parts.push(`Эффекты ${formatSigned(totalBonus)}`);
  if (effMods.acFloor > rawTotal) parts.push(`Мин. ${effMods.acFloor}`);

  return { total, breakdown: parts.join(' · ') };
}

export function computeWeaponStyleBonuses(
  sheet: CharacterSheet,
  atk: CharacterAttack,
  compendium: CompendiumData
): { hitBonus: number; dmgBonus: number; styleTag: string | null } {
  const styles = sheet.featureChoices?.fighting_style || [];
  if (styles.length === 0) return { hitBonus: 0, dmgBonus: 0, styleTag: null };

  const wDef = atk.weaponSlug ? compendium.weapons.find((w) => w.slug === atk.weaponSlug) : undefined;
  const propsLower = (atk.properties || []).map((p) => p.toLowerCase());
  const isRanged =
    wDef?.subcategory === 'ranged' ||
    propsLower.some((p) => p.includes('боеприпас') || p.includes('дис.'));
  const isTwoHanded =
    Boolean(atk.twoHanded) || propsLower.some((p) => p.includes('двуруч'));

  let hitBonus = 0;
  let dmgBonus = 0;
  const tags: string[] = [];

  if (isRanged && styles.includes('archery')) {
    hitBonus += 2;
    tags.push('Стрельба +2');
  }
  if (!isRanged && !isTwoHanded && styles.includes('dueling')) {
    dmgBonus += 2;
    tags.push('Дуэлянт +2 ур.');
  }
  return { hitBonus, dmgBonus, styleTag: tags.length > 0 ? tags.join(', ') : null };
}

export function computeEffectiveProficiencies(
  sheet: CharacterSheet,
  compendium: CompendiumData
): { armor: string[]; weapons: string[] } {
  const armorSet = new Set<string>(sheet.armorProficiencies || []);
  const weaponSet = new Set<string>(sheet.weaponProficiencies || []);

  const clMap = getEffectiveClassLevels(sheet);
  const subMap = getEffectiveSubclasses(sheet);

  for (const [cSlug, cLvl] of Object.entries(clMap)) {
    if (cLvl <= 0) continue;
    const subSlug = subMap[cSlug];
    if (!subSlug) continue;
    const subDef = compendium.subclasses.find((s) => s.slug === subSlug);
    const subLow = `${subSlug} ${subDef?.nameRu || ''}`.toLowerCase();

    // Explicit canonical subclass grants (XGE / PHB / TCE)
    if (cSlug === 'warlock' && (subLow.includes('ведьмовск') || subLow.includes('hexblade'))) {
      armorSet.add('medium');
      armorSet.add('shield');
      weaponSet.add('martial');
    }
    if (cSlug === 'bard' && subLvlAtLeast(cLvl, 3) && (subLow.includes('доблест') || subLow.includes('valor'))) {
      armorSet.add('medium');
      armorSet.add('shield');
      weaponSet.add('martial');
    }
    if (cSlug === 'bard' && subLvlAtLeast(cLvl, 3) && (subLow.includes('меч') || subLow.includes('sword'))) {
      armorSet.add('medium');
    }
    if (cSlug === 'artificer' && subLvlAtLeast(cLvl, 3) && (subLow.includes('бронник') || subLow.includes('armorer'))) {
      armorSet.add('heavy');
    }
    if (cSlug === 'artificer' && subLvlAtLeast(cLvl, 3) && (subLow.includes('боевой кузнец') || subLow.includes('battle smith'))) {
      weaponSet.add('martial');
    }

    // Dynamic scan of all unlocked subclass feature texts (covers Cleric Domains: Life/Tempest/War/Forge/Twilight/Nature/Order, etc.)
    for (const sf of subDef?.features || []) {
      if (sf.level > cLvl) continue;
      const txt = `${sf.nameRu} ${sf.body}`.toLowerCase();
      if (!txt.includes('владен') && !txt.includes('получаете') && !txt.includes('доспех')) continue;
      if (/л[её]гк[а-я]*\s+доспех/.test(txt)) armorSet.add('light');
      if (/средн[а-я]*\s+доспех/.test(txt)) armorSet.add('medium');
      if (/тяж[её]л[а-я]*\s+доспех/.test(txt)) armorSet.add('heavy');
      if (/владен[а-я]*[^.\n]{0,60}щит/.test(txt) || /доспех[а-я]*[^.\n]{0,25}щит/.test(txt)) {
        armorSet.add('shield');
      }
      if (/воинск[а-я]*\s+оружи/.test(txt)) weaponSet.add('martial');
      if (/прост[а-я]*\s+оружи/.test(txt)) weaponSet.add('simple');
    }
  }

  // Armor proficiency feats
  for (const fSlug of sheet.featSlugs || []) {
    const fLow = fSlug.toLowerCase();
    if (fLow.includes('lightly-armored') || fLow.includes('легко-брон') || fLow.includes('лёгк')) {
      armorSet.add('light');
    }
    if (fLow.includes('moderately-armored') || fLow.includes('умеренно-брон') || fLow.includes('средн')) {
      armorSet.add('medium');
      armorSet.add('shield');
    }
    if (fLow.includes('heavily-armored') || fLow.includes('тяжело-брон') || fLow.includes('тяжёл')) {
      armorSet.add('heavy');
    }
  }

  return { armor: Array.from(armorSet), weapons: Array.from(weaponSet) };
}

function subLvlAtLeast(lvl: number, min: number): boolean {
  return lvl >= min;
}

export function computeArmorWarnings(sheet: CharacterSheet, compendium: CompendiumData): string[] {
  const warnings: string[] = [];
  const effProfs = computeEffectiveProficiencies(sheet, compendium);
  if (sheet.equippedArmorSlug) {
    const arm = compendium.armor.find((a) => a.slug === sheet.equippedArmorSlug);
    if (arm) {
      if (effProfs.armor.length > 0 && !effProfs.armor.includes(arm.category)) {
        warnings.push(`Нет владения (${arm.nameRu}): помеха проверкам/атакам/спасам СИЛ и ЛОВ, нельзя творить заклинания`);
      }
      if (arm.strRequired && sheet.abilities.str < arm.strRequired && !sheet.raceSlug.includes('dwarf')) {
        warnings.push(`СИЛ ниже ${arm.strRequired}: скорость снижена на 10 фт`);
      }
      if (arm.stealthDisadvantage) {
        warnings.push('Помеха Скрытности');
      }
    }
  }
  if (sheet.shieldEquipped && effProfs.armor.length > 0 && !effProfs.armor.includes('shield')) {
    warnings.push('Нет владения щитом: помеха СИЛ/ЛОВ и блокировка заклинаний');
  }
  return warnings;
}

export function computeInitiative(
  sheet: CharacterSheet,
  compendium?: CompendiumData
): { total: number; breakdown: string } {
  const dexMod = abilityMod(sheet.abilities.dex);
  const pb = proficiencyBonus(sheet.level);
  const clMap = getEffectiveClassLevels(sheet);
  const subMap = getEffectiveSubclasses(sheet);
  const parts: string[] = [`ЛОВ ${formatSigned(dexMod)}`];
  let total = dexMod;

  if (sheet.featSlugs.some((f) => f === 'бдительный' || f === 'alert')) {
    total += 5;
    parts.push('Бдительный +5');
  }
  if ((clMap.bard || 0) >= 2) {
    const joat = Math.floor(pb / 2);
    total += joat;
    parts.push(`Мастер на все руки +${joat}`);
  }
  const wizSub = (subMap.wizard || '').toLowerCase();
  if ((clMap.wizard || 0) >= 2 && (wizSub.includes('военн') || wizSub.includes('хронург'))) {
    const intM = abilityMod(sheet.abilities.int);
    if (intM !== 0) {
      total += intM;
      parts.push(`ИНТ ${formatSigned(intM)}`);
    }
  }
  const rngSub = (subMap.ranger || '').toLowerCase();
  if ((clMap.ranger || 0) >= 3 && rngSub.includes('сумрачн')) {
    const wisM = abilityMod(sheet.abilities.wis);
    if (wisM !== 0) {
      total += wisM;
      parts.push(`МДР ${formatSigned(wisM)}`);
    }
  }
  const rogSub = (subMap.rogue || '').toLowerCase();
  if ((clMap.rogue || 0) >= 3 && (rogSub.includes('дуэлянт') || rogSub.includes('авантюрист'))) {
    const chaM = abilityMod(sheet.abilities.cha);
    if (chaM !== 0) {
      total += chaM;
      parts.push(`ХАР ${formatSigned(chaM)}`);
    }
  }
  if (sheet.initiativeBonus) {
    total += sheet.initiativeBonus;
    parts.push(`Бонус ${formatSigned(sheet.initiativeBonus)}`);
  }
  void compendium;
  return { total, breakdown: parts.join(' · ') };
}

export function computeAttacksPerAction(sheet: CharacterSheet): number {
  const clMap = getEffectiveClassLevels(sheet);
  const subMap = getEffectiveSubclasses(sheet);
  let attacks = 1;

  const fLvl = clMap.fighter || 0;
  if (fLvl >= 20) attacks = Math.max(attacks, 4);
  else if (fLvl >= 11) attacks = Math.max(attacks, 3);
  else if (fLvl >= 5) attacks = Math.max(attacks, 2);

  if ((clMap.barbarian || 0) >= 5 || (clMap.paladin || 0) >= 5 || (clMap.ranger || 0) >= 5 || (clMap.monk || 0) >= 5) {
    attacks = Math.max(attacks, 2);
  }
  const bardSub = (subMap.bard || '').toLowerCase();
  if ((clMap.bard || 0) >= 6 && (bardSub.includes('доблест') || bardSub.includes('меч'))) {
    attacks = Math.max(attacks, 2);
  }
  const wizSub = (subMap.wizard || '').toLowerCase();
  if ((clMap.wizard || 0) >= 6 && wizSub.includes('клинк')) {
    attacks = Math.max(attacks, 2);
  }
  const artSub = (subMap.artificer || '').toLowerCase();
  if ((clMap.artificer || 0) >= 5 && (artSub.includes('кузнец') || artSub.includes('бронник'))) {
    attacks = Math.max(attacks, 2);
  }
  if ((clMap.warlock || 0) >= 5 && (sheet.featureChoices?.invocations || []).includes('thirsting-blade')) {
    attacks = Math.max(attacks, 2);
  }
  return attacks;
}

export function isVersatileWeapon(atk: CharacterAttack): boolean {
  return (atk.properties || []).some((p) => p.toLowerCase().includes('универсальн'));
}

export function getEffectiveWeaponDamageDice(atk: CharacterAttack): string {
  if (!atk.twoHanded || !isVersatileWeapon(atk)) return atk.damageDice;
  const versProp = (atk.properties || []).find((p) => p.toLowerCase().includes('универсальн'));
  const m = versProp?.match(/(\d+[dк]\d+)/i);
  if (m) return m[1].toLowerCase().replace('к', 'd');
  if (atk.damageDice === '1d8') return '1d10';
  if (atk.damageDice === '1d6') return '1d8';
  return atk.damageDice;
}

export function scaleCantripDamageFormula(
  baseFormula: string | null,
  totalLevel: number,
  options?: { isEldritchBlast?: boolean; agonizingChaMod?: number }
): string | null {
  if (!baseFormula) return null;
  const tier = totalLevel >= 17 ? 4 : totalLevel >= 11 ? 3 : totalLevel >= 5 ? 2 : 1;
  if (options?.isEldritchBlast) {
    const bonus = options.agonizingChaMod && options.agonizingChaMod !== 0 ? formatSigned(options.agonizingChaMod) : '';
    return tier > 1 ? `${tier}×(1d10${bonus})` : `1d10${bonus}`;
  }
  const m = baseFormula.match(/^(\d+)d(\d+)(.*)$/i);
  if (!m) return baseFormula;
  const baseCount = Number(m[1]) || 1;
  const sides = m[2];
  const rest = m[3] || '';
  return `${baseCount * tier}d${sides}${rest}`;
}

export const WEAPON_PROPERTY_HINTS_RU: { match: string; title: string; rule: string }[] = [
  {
    match: 'фехт',
    title: 'Фехтовальное',
    rule: 'При атаке этим оружием вы можете использовать модификатор Силы или Ловкости на свой выбор (для попадания и для урона).'
  },
  {
    match: 'универсальн',
    title: 'Универсальное',
    rule: 'Оружие можно держать одной или двумя руками. При хвате двумя руками используется увеличенная кость урона (например, 1d10 вместо 1d8), но щит в это время держать нельзя.'
  },
  {
    match: 'лёгк',
    title: 'Лёгкое',
    rule: 'Удобно для боя двумя оружиями: если вы атакуете лёгким рукопашным оружием в одной руке, можете бонусным действием ударить лёгким оружием в другой (без модификатора характеристики к урону, если нет соответствующего Боевого стиля).'
  },
  {
    match: 'тяжёл',
    title: 'Тяжёлое',
    rule: 'Существа Маленького (и Крошечного) размера совершают броски атаки тяжёлым оружием с помехой.'
  },
  {
    match: 'двуруч',
    title: 'Двуручное',
    rule: 'Для совершения атаки этим оружием требуются обе руки (держать его просто в одной руке вне удара можно).'
  },
  {
    match: 'досягаем',
    title: 'Досягаемость',
    rule: 'Добавляет 5 футов к вашей досягаемости при атаке этим оружием (итого 10 фт), а также при определении зоны для провоцированных атак.'
  },
  {
    match: 'метательн',
    title: 'Метательное',
    rule: 'Оружие можно метнуть для дальнобойной атаки, используя тот же модификатор характеристики, что и в ближнем бою. В скобках указана нормальная / максимальная дистанция (за нормальной — с помехой).'
  },
  {
    match: 'боеприпас',
    title: 'Боеприпасы',
    rule: 'Для каждой атаки тратится 1 боеприпас (стрела/болт). Доставание боеприпаса является частью атаки; после боя можно вернуть половину потраченных. На дальней дистанции атака идёт с помехой.'
  },
  {
    match: 'перезаряд',
    title: 'Перезарядка',
    rule: 'Из-за времени перезарядки вы можете выстрелить из этого оружия только один раз за действие, бонусное действие или реакцию, независимо от числа ваших атак (если нет черты «Эксперт в арбалетах»).'
  },
  {
    match: 'особ',
    title: 'Особое',
    rule: 'Оружие подчиняется специальным правилам из Книги игрока (например, Длинное копьё имеет помеху в пределах 5 фт, а Сеть опутывает цель вместо урона).'
  }
];

export function lookupWeaponPropertyHint(propRaw: string): { title: string; rule: string } {
  const low = propRaw.toLowerCase();
  const found = WEAPON_PROPERTY_HINTS_RU.find((x) => low.includes(x.match));
  if (found) return { title: propRaw, rule: found.rule };
  return { title: propRaw, rule: 'Свойство оружия по правилам Книги игрока D&D 5e (2014).' };
}

export function computeHitDicePools(
  sheet: CharacterSheet,
  compendium: CompendiumData
): { die: number; labelRu: string; max: number; used: number }[] {
  const clMap = getEffectiveClassLevels(sheet);
  const byDie = new Map<number, { max: number; classNames: string[] }>();

  for (const [cSlug, lvl] of Object.entries(clMap)) {
    if (lvl <= 0) continue;
    const cDef = compendium.classes.find((c) => c.slug === cSlug);
    const die = cDef?.hitDie || 8;
    const curr = byDie.get(die) || { max: 0, classNames: [] };
    curr.max += lvl;
    if (cDef?.nameRu) curr.classNames.push(cDef.nameRu);
    byDie.set(die, curr);
  }

  const pools = Array.from(byDie.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([die, info]) => ({
      die,
      labelRu: `${info.max}d${die}`,
      max: info.max,
      used: 0
    }));

  // Distribute total sheet.hitDiceUsed across pools (or per-die map stored in hitDiceUsedByClass)
  const storedByDie = sheet.hitDiceUsedByClass || {};
  const hasExplicit = pools.some((p) => typeof storedByDie[`d${p.die}`] === 'number');
  if (hasExplicit) {
    for (const p of pools) {
      p.used = Math.max(0, Math.min(p.max, storedByDie[`d${p.die}`] || 0));
    }
  } else {
    let remUsed = Math.max(0, sheet.hitDiceUsed || 0);
    for (const p of pools) {
      const take = Math.min(p.max, remUsed);
      p.used = take;
      remUsed -= take;
    }
  }
  return pools;
}

export function computePactSlotInfo(
  sheet: CharacterSheet
): { level: number; max: number; used: number; isStandaloneMulticlass: boolean } | null {
  const clMap = getEffectiveClassLevels(sheet);
  const warlockLvl = clMap.warlock || 0;
  if (warlockLvl <= 0) return null;
  const pactLvl = Math.min(5, Math.ceil(warlockLvl / 2));
  const pactMax = warlockLvl >= 17 ? 4 : warlockLvl >= 11 ? 3 : warlockLvl >= 2 ? 2 : 1;
  const otherClasses = Object.entries(clMap).filter(([k, l]) => k !== 'warlock' && l > 0);
  const isStandaloneMulticlass = otherClasses.length > 0 && sheet.spellSlots.some((s) => s.level !== pactLvl || s.max !== pactMax);

  if (!isStandaloneMulticlass && sheet.spellSlots.length === 1 && sheet.spellSlots[0].level === pactLvl) {
    return {
      level: pactLvl,
      max: pactMax,
      used: Math.max(0, Math.min(pactMax, sheet.spellSlots[0].used)),
      isStandaloneMulticlass: false
    };
  }
  return {
    level: pactLvl,
    max: pactMax,
    used: Math.max(0, Math.min(pactMax, sheet.pactSlotsUsed || 0)),
    isStandaloneMulticlass: true
  };
}

// Accurate Weapon Proficiency & Best Ability Check (Fixes donor's broken Wizard staff/crossbow!)
export function isWeaponProficient(weapon: CompendiumWeapon, cls: CompendiumClass | undefined, race: CompendiumRace | undefined): boolean {
  if (cls) {
    if (cls.weaponCategories.includes(weapon.category)) return true;
    if (cls.weaponSlugs.includes(weapon.slug)) return true;
  }
  if (race && Array.isArray(race.weaponProficiencies)) {
    const wLow = weapon.nameRu.toLowerCase();
    for (const rp of race.weaponProficiencies) {
      const rLow = String(rp).toLowerCase();
      if (rLow === weapon.slug || wLow.includes(rLow) || rLow.includes(wLow)) return true;
    }
  }
  return false;
}

export function bestWeaponAbility(weapon: CompendiumWeapon, scores: AbilityScores): AbilityKey {
  if (weapon.subcategory === 'ranged') return 'dex';
  const isFinesse = weapon.properties.some((p) => p.toLowerCase().includes('фехт'));
  if (isFinesse) {
    return scores.dex >= scores.str ? 'dex' : 'str';
  }
  return 'str';
}

export function computeSkillBonus(sheet: CharacterSheet, skillKey: SkillKey): { total: number; isProf: boolean; isExpert: boolean } {
  const def = SKILLS.find((s) => s.key === skillKey)!;
  const mod = abilityMod(sheet.abilities[def.ability]);
  const pb = proficiencyBonus(sheet.level);
  const isExpert = sheet.skillExpertise.includes(skillKey);
  const isProf = isExpert || sheet.skillProficiencies.includes(skillKey);
  const total = mod + (isExpert ? pb * 2 : isProf ? pb : 0);
  return { total, isProf, isExpert };
}

export function computePassiveScore(sheet: CharacterSheet, skillKey: SkillKey): number {
  return 10 + computeSkillBonus(sheet, skillKey).total;
}

export function computeSpellStats(sheet: CharacterSheet, compendium: CompendiumData): { ability: AbilityKey; dc: number; attackBonus: number; maxPrepared: number } | null {
  const cls = compendium.classes.find((c) => c.slug === sheet.classSlug);
  const isThirdCaster =
    sheet.subclassSlug === 'fighter-мистический-рыцарь' || sheet.subclassSlug === 'rogue-мистический-ловкач';
  const ab: AbilityKey | null = isThirdCaster && sheet.level >= 3 ? 'int' : cls?.spellcasting.ability || null;
  if (!cls || !ab) return null;
  const pb = proficiencyBonus(sheet.level);
  const mod = abilityMod(sheet.abilities[ab]);
  const lim = computeSpellLimitsForLevel(cls, sheet.subclassSlug, sheet.level, sheet.abilities);
  return {
    ability: ab,
    dc: 8 + pb + mod,
    attackBonus: pb + mod,
    maxPrepared: lim.spellLimit || Math.max(1, mod + sheet.level)
  };
}

// Smart Background Synergy & Duplicate Skill Evaluator for Wizard
export function evaluateBackgroundSynergy(
  bgSkills: SkillKey[],
  cls: CompendiumClass | undefined,
  racialFixedSkills: SkillKey[]
): { score: number; overlapsClassPool: number; overlapsRacial: number; badge: 'optimal' | 'good' | 'overlap' } {
  if (!cls) return { score: 0, overlapsClassPool: 0, overlapsRacial: 0, badge: 'good' };

  const overlapsRacial = bgSkills.filter((s) => racialFixedSkills.includes(s)).length;
  const overlapsClassPool = bgSkills.filter((s) => cls.skillChoices.pool.includes(s)).length;

  // Reward backgrounds that cover primary ability skills without forcing collisions
  const primarySkillBonus = bgSkills.reduce((acc, sk) => {
    const def = SKILLS.find((x) => x.key === sk);
    return acc + (def && cls.primaryAbilities.includes(def.ability) ? 2 : 0);
  }, 0);

  if (overlapsRacial > 0) {
    return { score: -5 + primarySkillBonus, overlapsClassPool, overlapsRacial, badge: 'overlap' };
  }
  if (overlapsClassPool === 0 && primarySkillBonus >= 2) {
    return { score: 10 + primarySkillBonus, overlapsClassPool, overlapsRacial, badge: 'optimal' };
  }
  return { score: 5 + primarySkillBonus - overlapsClassPool, overlapsClassPool, overlapsRacial, badge: overlapsClassPool === 0 ? 'optimal' : 'good' };
}

// True 5e Damage / Heal / Temp HP / Resistance & Concentration Check Calculator
export function applyDamageOrHeal(
  sheet: CharacterSheet,
  amount: number,
  mode: 'damage' | 'heal' | 'temphp',
  damageType: DamageTypeId = 'bludgeoning'
): {
  nextSheet: CharacterSheet;
  effectiveAmount: number;
  modifierLabel: string | null;
  concentrationDc: number | null;
} {
  const abs = Math.max(0, Math.floor(amount));
  if (abs === 0) return { nextSheet: sheet, effectiveAmount: 0, modifierLabel: null, concentrationDc: null };

  if (mode === 'temphp') {
    const nextTemp = Math.max(sheet.tempHp, abs);
    return {
      nextSheet: { ...sheet, tempHp: nextTemp, updatedAt: Date.now() },
      effectiveAmount: nextTemp,
      modifierLabel: null,
      concentrationDc: null
    };
  }

  if (mode === 'heal') {
    const nextHp = Math.min(sheet.maxHp, sheet.currentHp + abs);
    const resetDeath = sheet.currentHp === 0 && nextHp > 0 ? { successes: 0, failures: 0 } : sheet.deathSaves;
    return {
      nextSheet: { ...sheet, currentHp: nextHp, deathSaves: resetDeath, updatedAt: Date.now() },
      effectiveAmount: nextHp - sheet.currentHp,
      modifierLabel: null,
      concentrationDc: null
    };
  }

  // Damage mode with 5e resistance/immunity/vulnerability rules (including active effects like Rage/Stoneskin!)
  const allResistances = new Set<DamageTypeId>(sheet.resistances);
  if ((sheet.activeEffects || []).includes('rage') || (sheet.activeEffects || []).includes('stoneskin')) {
    allResistances.add('bludgeoning');
    allResistances.add('piercing');
    allResistances.add('slashing');
  }

  let eff = abs;
  let modifierLabel: string | null = null;
  if (sheet.immunities.includes(damageType)) {
    eff = 0;
    modifierLabel = 'Иммунитет (0 урона)';
  } else if (allResistances.has(damageType)) {
    eff = Math.floor(abs / 2);
    modifierLabel = `Сопротивление (½ = ${eff})`;
  } else if (sheet.vulnerabilities.includes(damageType)) {
    eff = abs * 2;
    modifierLabel = `Уязвимость (×2 = ${eff})`;
  }

  const absorbed = Math.min(sheet.tempHp, eff);
  const rem = eff - absorbed;
  const nextTemp = sheet.tempHp - absorbed;
  const nextHp = Math.max(0, sheet.currentHp - rem);

  let concentrationDc: number | null = null;
  let nextConc = sheet.concentrationSpell;
  if (sheet.concentrationSpell && eff > 0) {
    if (nextHp === 0) {
      nextConc = null; // Unconscious drops concentration automatically
    } else {
      concentrationDc = Math.max(10, Math.floor(eff / 2));
    }
  }

  return {
    nextSheet: {
      ...sheet,
      currentHp: nextHp,
      tempHp: nextTemp,
      concentrationSpell: nextConc,
      updatedAt: Date.now()
    },
    effectiveAmount: eff,
    modifierLabel,
    concentrationDc
  };
}

// Rest Mechanics
export function performRest(sheet: CharacterSheet, type: 'short' | 'long', compendium: CompendiumData): CharacterSheet {
  const cls = compendium.classes.find((c) => c.slug === sheet.classSlug);
  const conMod = abilityMod(sheet.abilities.con);
  const hitDieAvg = cls ? Math.floor(cls.hitDie / 2) + 1 : 5;

  if (type === 'short') {
    const needsHeal = sheet.currentHp < sheet.maxHp;
    const canSpend = needsHeal && sheet.hitDiceUsed < sheet.level;
    const heal = canSpend ? Math.max(1, hitDieAvg + conMod) : 0;
    const clMap = getEffectiveClassLevels(sheet);
    const isPureWarlock = Object.keys(clMap).filter((k) => clMap[k] > 0).length === 1 && (clMap.warlock || 0) > 0;
    return {
      ...sheet,
      currentHp: Math.min(sheet.maxHp, sheet.currentHp + heal),
      hitDiceUsed: canSpend ? sheet.hitDiceUsed + 1 : sheet.hitDiceUsed,
      pactSlotsUsed: 0,
      spellSlots:
        isPureWarlock || cls?.spellcasting.progression === 'pact'
          ? sheet.spellSlots.map((s) => ({ ...s, used: 0 }))
          : sheet.spellSlots,
      resources: sheet.resources.map((r) => (r.reset === 'short' ? { ...r, current: r.max } : r)),
      updatedAt: Date.now()
    };
  }

  // Long rest
  const recoveredHd = Math.max(1, Math.floor(sheet.level / 2));
  const nextUsedTotal = Math.max(0, sheet.hitDiceUsed - recoveredHd);
  let nextByDie: Record<string, number> | undefined = undefined;
  if (sheet.hitDiceUsedByClass) {
    let toRecover = recoveredHd;
    nextByDie = { ...sheet.hitDiceUsedByClass };
    for (const k of Object.keys(nextByDie).sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)))) {
      const cur = nextByDie[k] || 0;
      const rec = Math.min(cur, toRecover);
      nextByDie[k] = cur - rec;
      toRecover -= rec;
    }
  }
  return {
    ...sheet,
    currentHp: sheet.maxHp,
    tempHp: 0,
    hitDiceUsed: nextUsedTotal,
    hitDiceUsedByClass: nextByDie,
    deathSaves: { successes: 0, failures: 0 },
    exhaustion: Math.max(0, sheet.exhaustion - 1),
    pactSlotsUsed: 0,
    spellSlots: sheet.spellSlots.map((s) => ({ ...s, used: 0 })),
    resources: sheet.resources.map((r) => ({ ...r, current: r.max })),
    updatedAt: Date.now()
  };
}

// Multi-term Dice Formula Parser & Roller (Supports "1d20+5+1d4", "1d8+4+1d6", "8d6", advantage/disadvantage)
export function rollFormula(
  formulaInput: string,
  options: { actorName?: string; label?: string; mode?: 'normal' | 'advantage' | 'disadvantage' } = {}
): DiceRollEntry {
  const clean = formulaInput.replace(/\s+/g, '').replace(/−/g, '-');
  const tokenRegex = /([+-]?)(\d*d\d+|\d+)/gi;
  const mode = options.mode || 'normal';

  const allRolls: number[] = [];
  let diceTotal = 0;
  let flatMod = 0;
  let primaryD20Kept: number | null = null;
  let m: RegExpExecArray | null;

  while ((m = tokenRegex.exec(clean)) !== null) {
    const sign = m[1] === '-' ? -1 : 1;
    const body = m[2].toLowerCase();
    if (body.includes('d')) {
      const [cStr, sStr] = body.split('d');
      const count = Math.max(1, Math.min(40, Number(cStr || 1)));
      const sides = Math.max(2, Number(sStr || 20));
      if (primaryD20Kept === null && count === 1 && sides === 20 && sign === 1 && mode !== 'normal') {
        const r1 = Math.floor(Math.random() * 20) + 1;
        const r2 = Math.floor(Math.random() * 20) + 1;
        allRolls.push(r1, r2);
        const kept = mode === 'advantage' ? Math.max(r1, r2) : Math.min(r1, r2);
        primaryD20Kept = kept;
        diceTotal += kept;
      } else {
        const sub = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
        for (const r of sub) allRolls.push(r * sign);
        const sum = sub.reduce((a, b) => a + b, 0) * sign;
        if (primaryD20Kept === null && count === 1 && sides === 20 && sign === 1) {
          primaryD20Kept = sub[0];
        }
        diceTotal += sum;
      }
    } else {
      flatMod += sign * Number(body);
    }
  }

  if (allRolls.length === 0 && flatMod === 0) {
    const r = Math.floor(Math.random() * 20) + 1;
    allRolls.push(r);
    diceTotal = r;
    primaryD20Kept = r;
  }

  const total = diceTotal + flatMod;

  return {
    id: `roll_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    actorName: options.actorName || 'Игрок',
    label: options.label || clean,
    formula: clean,
    mode,
    rolls: allRolls,
    kept: diceTotal,
    modifier: flatMod,
    total,
    isCrit: primaryD20Kept === 20,
    isFumble: primaryD20Kept === 1
  };
}

export const CUSTOM_BG_SLUG = 'custom-background';

export interface CustomBackgroundConfig {
  nameRu: string;
  skills: SkillKey[];
  profMode: '2-lang' | '1-lang-1-tool' | '2-tool';
  tools: string[];
  featureSourceSlug: string;
  customFeatureTitle: string;
  customFeatureBody: string;
  equipmentSourceSlug: string;
  startingGold: number;
}

export function createDefaultCustomBackground(compendium?: CompendiumData | null): CustomBackgroundConfig {
  const defaultPhb =
    compendium?.backgrounds.find((b) => b.source === 'PHB' && b.feature) ||
    compendium?.backgrounds[0];
  const defSlug = defaultPhb?.slug || 'народный-герой';
  return {
    nameRu: 'Своя предыстория',
    skills: [],
    profMode: '1-lang-1-tool',
    tools: ['Инструменты кузнеца'],
    featureSourceSlug: defSlug,
    customFeatureTitle: '',
    customFeatureBody: '',
    equipmentSourceSlug: defSlug,
    startingGold: 15
  };
}

export function resolveCustomBackground(
  custom: CustomBackgroundConfig | undefined,
  compendium: CompendiumData
): CompendiumBackground {
  const cfg = custom || createDefaultCustomBackground(compendium);
  const cleanName = cfg.nameRu.trim() || 'Своя предыстория';
  const languageChoices = cfg.profMode === '2-lang' ? 2 : cfg.profMode === '1-lang-1-tool' ? 1 : 0;
  const maxTools = cfg.profMode === '2-tool' ? 2 : cfg.profMode === '1-lang-1-tool' ? 1 : 0;
  const toolFixed = (cfg.tools || []).filter(Boolean).slice(0, maxTools);

  const featDonor =
    cfg.featureSourceSlug && cfg.featureSourceSlug !== 'custom'
      ? compendium.backgrounds.find((b) => b.slug === cfg.featureSourceSlug) || null
      : null;

  const feature =
    cfg.featureSourceSlug === 'custom'
      ? cfg.customFeatureTitle.trim() || cfg.customFeatureBody.trim()
        ? {
            title: cfg.customFeatureTitle.trim() || 'Особое умение предыстории',
            body: cfg.customFeatureBody.trim() || 'Согласуйте детали умения с Мастером.'
          }
        : null
      : featDonor?.feature || null;

  const equipDonor =
    cfg.equipmentSourceSlug && cfg.equipmentSourceSlug !== 'gold-only'
      ? compendium.backgrounds.find((b) => b.slug === cfg.equipmentSourceSlug) || null
      : null;

  const equipmentItems = equipDonor ? [...equipDonor.equipmentItems] : [];
  const equipmentChoicePool = equipDonor ? equipDonor.equipmentChoicePool : null;
  const startingGold = equipDonor ? equipDonor.startingGold : Math.max(0, Math.round(cfg.startingGold || 15));

  const persDonor = featDonor || equipDonor;

  return {
    slug: CUSTOM_BG_SLUG,
    nameRu: cleanName,
    nameEn: 'Custom Background',
    source: 'PHB',
    skills: (cfg.skills || []).slice(0, 2),
    toolFixed,
    toolChoicePool: null,
    languageChoices,
    startingGold,
    equipmentItems,
    equipmentChoicePool,
    description: `Своя предыстория по правилам Книги Игрока (PHB, стр. 125): 2 навыка, 2 владения языками/инструментами, умение и стартовое снаряжение.`,
    feature,
    personalization: persDonor?.personalization
      ? {
          ...persDonor.personalization,
          sourceLabel: `Своя предыстория «${cleanName}» (идеи от «${persDonor.nameRu}»)`
        }
      : undefined
  };
}

export function resolveDraftBackground(
  draft: Pick<WizardDraft, 'backgroundSlug' | 'customBackground'>,
  compendium: CompendiumData
): CompendiumBackground | null {
  if (!draft.backgroundSlug) return null;
  if (draft.backgroundSlug === CUSTOM_BG_SLUG) {
    return resolveCustomBackground(draft.customBackground, compendium);
  }
  return compendium.backgrounds.find((b) => b.slug === draft.backgroundSlug) || null;
}

// Compile a clean, isolated CharacterSheet from the BG3 Wizard Draft (Zero state leakage!)
export interface WizardDraft {
  editingHeroId?: string | null;
  startingLevel: number;
  maxReachedStep: number;
  name: string;
  playerName: string;
  alignment: string;
  portraitCrest: CharacterSheet['portraitCrest'];
  portraitDataUrl: string | null;
  appearance: CharacterAppearance;
  classSlug: string;
  subclassSlug: string | null;
  raceSlug: string;
  subraceCode: string | null;
  draconicAncestry: string | null;
  backgroundSlug: string;
  customBackground?: CustomBackgroundConfig;
  abilityMethod: 'standard' | 'pointbuy' | 'roll' | 'manual';
  baseAbilities: AbilityScores;
  rollPool: number[];
  racialFlexPicks: AbilityKey[];
  tashaOriginEnabled?: boolean;
  tashaOriginMode?: '2-1' | '1-1-1';
  tashaOriginPicks?: AbilityKey[];
  variantFeatSlug: string | null;
  variantFeatStat?: AbilityKey;
  asiChoices: Record<number, WizardAsiChoice>;
  featureChoices: Record<string, string[]>;
  classSkills: SkillKey[];
  racialSkills: SkillKey[];
  duplicateReplacementSkills: SkillKey[];
  chosenLanguages: string[];
  chosenClassTools: string[];
  chosenBgTool: string;
  chosenBgEquipItem: string;
  gearMode: 'packs' | 'gold';
  goldBudgetGp: number;
  shopCart: Record<string, number>;
  loadoutOptionIds: Record<string, string>;
  loadoutSlotValues: Record<string, string>;
  selectedCantrips: string[];
  selectedSpells: string[];
  personality: string;
  ideals: string;
  bonds: string;
  flaws: string;
  personalitySource: string;
  backstory: string;
}

export function createFreshWizardDraft(): WizardDraft {
  return {
    editingHeroId: null,
    startingLevel: 1,
    maxReachedStep: 0,
    name: '',
    playerName: '',
    alignment: '',
    portraitCrest: 'orb',
    portraitDataUrl: null,
    appearance: { age: '', height: '', weight: '', eyes: '', skin: '', hair: '' },
    classSlug: '',
    subclassSlug: null,
    raceSlug: '',
    subraceCode: null,
    draconicAncestry: null,
    backgroundSlug: '',
    abilityMethod: 'pointbuy',
    baseAbilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    rollPool: [],
    racialFlexPicks: [],
    variantFeatSlug: null,
    variantFeatStat: undefined,
    asiChoices: {},
    featureChoices: {},
    classSkills: [],
    racialSkills: [],
    duplicateReplacementSkills: [],
    chosenLanguages: [],
    chosenClassTools: [],
    chosenBgTool: '',
    chosenBgEquipItem: '',
    gearMode: 'packs',
    goldBudgetGp: 100,
    shopCart: {},
    loadoutOptionIds: {},
    loadoutSlotValues: {},
    selectedCantrips: [],
    selectedSpells: [],
    personality: '',
    ideals: '',
    bonds: '',
    flaws: '',
    personalitySource: '',
    backstory: ''
  };
}

export function createWizardDraftFromSheet(hero: CharacterSheet, compendium: CompendiumData): WizardDraft {
  const fresh = createFreshWizardDraft();
  const cls = compendium.classes.find((c) => c.slug === hero.classSlug) || compendium.classes[0];
  const race = compendium.races.find((r) => r.slug === hero.raceSlug) || compendium.races[0];
  const bg = compendium.backgrounds.find((b) => b.slug === hero.backgroundSlug) || null;

  // Back-calculate baseAbilities by subtracting fixed racial bonuses so final scores stay identical
  const raceSpec = race ? getRaceAbilitySpec(race, hero.subraceCode || null) : { fixed: {}, flexCount: 0, flexAmount: 0 };
  const baseAbilities: AbilityScores = { ...hero.abilities };
  for (const ab of ['str', 'dex', 'con', 'int', 'wis', 'cha'] as AbilityKey[]) {
    const fixedBonus = Number((raceSpec.fixed as Record<string, number>)?.[ab] || 0);
    if (fixedBonus) {
      baseAbilities[ab] = Math.max(3, Math.min(20, baseAbilities[ab] - fixedBonus));
    }
  }

  // Extract class skills (those in class pool, excluding background fixed skills)
  const bgSkillsSet = new Set<SkillKey>(bg?.skills || []);
  const classPoolSet = new Set<SkillKey>(cls?.skillChoices?.pool || []);
  const classSkills = (hero.skillProficiencies || [])
    .filter((sk) => classPoolSet.has(sk) && !bgSkillsSet.has(sk))
    .slice(0, cls?.skillChoices?.count || 2);

  // Extract extra chosen languages (beyond fixed race languages)
  const raceLangSet = new Set((race?.languages || []).map((l) => l.toLowerCase()));
  const chosenLanguages = (hero.languages || []).filter((l) => !raceLangSet.has(l.toLowerCase()));

  // Pre-fill default loadout options so Gear step is immediately valid
  const loadoutOptionIds: Record<string, string> = {};
  for (const grp of cls?.loadoutChoices || []) {
    if (grp.options[0]) loadoutOptionIds[grp.id] = grp.options[0].id;
  }

  return {
    ...fresh,
    editingHeroId: hero.id,
    startingLevel: Math.max(1, Math.min(20, hero.level || 1)),
    maxReachedStep: 9,
    name: hero.name,
    playerName: hero.playerName,
    alignment: hero.alignment || 'NG',
    portraitCrest: hero.portraitCrest,
    portraitDataUrl: hero.portraitDataUrl ?? null,
    appearance: hero.appearance || { age: '', height: '', weight: '', eyes: '', skin: '', hair: '' },
    classSlug: hero.classSlug,
    subclassSlug: hero.subclassSlug || null,
    raceSlug: hero.raceSlug,
    subraceCode: hero.subraceCode || null,
    backgroundSlug: hero.backgroundSlug,
    abilityMethod: 'manual',
    baseAbilities,
    featureChoices: JSON.parse(JSON.stringify(hero.featureChoices || {})),
    classSkills,
    chosenLanguages,
    loadoutOptionIds,
    selectedCantrips: [...(hero.cantrips || [])],
    selectedSpells: [...(hero.knownOrPreparedSpells || [])],
    personality: hero.notes?.personality || '',
    ideals: hero.notes?.ideals || '',
    bonds: hero.notes?.bonds || '',
    flaws: hero.notes?.flaws || '',
    personalitySource: hero.notes?.personalitySource || '',
    backstory: hero.notes?.backstory || ''
  };
}

export function computeDraftRacialBonuses(
  draft: Pick<WizardDraft, 'racialFlexPicks' | 'tashaOriginEnabled' | 'tashaOriginMode' | 'tashaOriginPicks'>,
  raceSpec: ReturnType<typeof getRaceAbilitySpec>
): Record<AbilityKey, number> {
  const bonuses: Record<AbilityKey, number> = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 };
  if (draft.tashaOriginEnabled) {
    const mode = draft.tashaOriginMode || '2-1';
    const picks = Array.from(new Set(draft.tashaOriginPicks || []));
    if (mode === '2-1') {
      if (picks[0]) bonuses[picks[0]] += 2;
      if (picks[1]) bonuses[picks[1]] += 1;
    } else {
      for (const k of picks.slice(0, 3)) {
        bonuses[k] += 1;
      }
    }
    return bonuses;
  }
  for (const a of ABILITIES) {
    bonuses[a.key] += raceSpec.fixed[a.key] || 0;
  }
  for (const pick of draft.racialFlexPicks.slice(0, raceSpec.flexCount)) {
    bonuses[pick] += raceSpec.flexAmount;
  }
  return bonuses;
}

export function computeDraftFinalAbilities(draft: WizardDraft, compendium: CompendiumData): {
  abilities: AbilityScores;
  featSlugs: string[];
} {
  const cls = draft.classSlug ? compendium.classes.find((c) => c.slug === draft.classSlug) : undefined;
  const race = draft.raceSlug ? compendium.races.find((r) => r.slug === draft.raceSlug) : undefined;
  const level = Math.max(1, Math.min(20, Math.round(draft.startingLevel || 1)));

  const raceSpec = getRaceAbilitySpec(race, draft.subraceCode);
  const racialBonuses = computeDraftRacialBonuses(draft, raceSpec);
  const abilities: AbilityScores = { ...draft.baseAbilities };
  for (const a of ABILITIES) {
    abilities[a.key] += racialBonuses[a.key] || 0;
  }

  const featSlugs: string[] = [];
  if (draft.variantFeatSlug) {
    featSlugs.push(draft.variantFeatSlug);
    if (draft.variantFeatStat) {
      abilities[draft.variantFeatStat] = Math.min(20, abilities[draft.variantFeatStat] + 1);
    }
  }

  if (cls) {
    const asiLevels = getAsiLevelsUpTo(cls.slug, level);
    for (const asiLvl of asiLevels) {
      const ch = (draft.asiChoices || {})[asiLvl];
      if (!ch) continue;
      if (ch.mode === 'asi2' && ch.stat1) {
        abilities[ch.stat1] = Math.min(20, abilities[ch.stat1] + 2);
      } else if (ch.mode === 'asi1x1') {
        if (ch.stat1) abilities[ch.stat1] = Math.min(20, abilities[ch.stat1] + 1);
        if (ch.stat2) abilities[ch.stat2] = Math.min(20, abilities[ch.stat2] + 1);
      } else if (ch.mode === 'feat' && ch.featSlug) {
        if (!featSlugs.includes(ch.featSlug)) featSlugs.push(ch.featSlug);
        if (ch.featStat) {
          abilities[ch.featStat] = Math.min(20, abilities[ch.featStat] + 1);
        }
      }
    }
  }

  return { abilities, featSlugs };
}

export function computeShopSpentCp(shopCart: Record<string, number>, compendium: CompendiumData): number {
  let spentCp = 0;
  for (const [key, qty] of Object.entries(shopCart || {})) {
    if (!qty || qty <= 0) continue;
    const [kind, slug] = key.split(':');
    if (kind === 'weapon') {
      const w = compendium.weapons.find((x) => x.slug === slug);
      if (w) spentCp += qty * parseCostToCp(w.cost);
    } else if (kind === 'armor') {
      const a = compendium.armor.find((x) => x.slug === slug);
      if (a) spentCp += qty * parseCostToCp(a.cost);
    } else if (kind === 'pack') {
      const p = compendium.packs[slug];
      if (p) spentCp += qty * Math.round((p.costGp || 0) * 100);
    } else if (kind === 'tool') {
      const t = compendium.tools.find((x) => x.slug === slug);
      if (t) spentCp += qty * parseCostToCp(t.cost);
    } else if (kind === 'equip') {
      const e = compendium.equipment.find((x) => x.slug === slug);
      if (e) spentCp += qty * parseCostToCp(e.cost);
    }
  }
  return spentCp;
}

// Apply interactive class feature choices cleanly onto an existing CharacterSheet (works both during compile & live on Sheet!)
export function applyFeatureChoicesToSheet(
  sheet: CharacterSheet,
  nextChoices: Record<string, string[]>,
  compendium: CompendiumData
): CharacterSheet {
  const prevChoices = sheet.featureChoices || {};

  // 1. Sync extra languages granted by Ranger Favored Enemy / Deft Explorer
  const prevFeatureLangs = new Set<string>([
    ...(prevChoices.ranger_favored_langs || []),
    ...(prevChoices.ranger_deft_langs || [])
  ]);
  const nextFeatureLangs = [
    ...(nextChoices.ranger_favored_langs || []),
    ...(nextChoices.ranger_deft_langs || [])
  ].filter(Boolean);
  const baseLangs = sheet.languages.filter((l) => !prevFeatureLangs.has(l));
  const languages = Array.from(new Set([...baseLangs, ...nextFeatureLangs]));

  // 2. Sync Skill Proficiencies from Warlock Beguiling Influence
  const prevBeguiling = (prevChoices.invocations || []).includes('beguiling-influence');
  const nextBeguiling = (nextChoices.invocations || []).includes('beguiling-influence');
  const skillProfs = new Set<SkillKey>(sheet.skillProficiencies);
  if (nextBeguiling) {
    skillProfs.add('deception');
    skillProfs.add('persuasion');
  } else if (prevBeguiling && !nextBeguiling) {
    // keep if user had them, or leave safe; removing only if not in expertise
  }

  // 3. Sync Skill Expertise (Rogue/Bard Expertise + Ranger Deft Explorer Canny)
  const prevFeatureExp = new Set<SkillKey>([
    ...((prevChoices.expertise || []) as SkillKey[]),
    ...(((prevChoices.ranger_explorer_track || [])[0] === 'deft' ? prevChoices.ranger_deft_skill || [] : []) as SkillKey[])
  ]);
  const nextDeftActive = (nextChoices.ranger_explorer_track || [])[0] === 'deft';
  const nextFeatureExp = [
    ...((nextChoices.expertise || []) as SkillKey[]),
    ...((nextDeftActive ? nextChoices.ranger_deft_skill || [] : []) as SkillKey[])
  ].filter((s): s is SkillKey => SKILLS.some((k) => k.key === s));

  const preservedExp = sheet.skillExpertise.filter((s) => !prevFeatureExp.has(s));
  const skillExpertise = Array.from(new Set([...preservedExp, ...nextFeatureExp]));
  for (const sk of skillExpertise) skillProfs.add(sk);

  // 4. Sync Ranger Deft Explorer Roving (+5 ft speed at level >= 6)
  const race = compendium.races.find((r) => r.slug === sheet.raceSlug);
  const subrace = sheet.subraceCode ? race?.subraces.find((s) => s.code === sheet.subraceCode) : null;
  const baseRaceSpeed = subrace?.speed || race?.speed || 30;
  const rovingBonus = sheet.classSlug === 'ranger' && nextDeftActive && sheet.level >= 6 ? 5 : 0;
  const speed = Math.max(sheet.speed - ((prevChoices.ranger_explorer_track || [])[0] === 'deft' && sheet.level >= 6 ? 5 : 0), baseRaceSpeed) + rovingBonus;

  // 5. Sync spells granted at-will / known by Warlock invocations if applicable
  const knownSpells = new Set<string>(sheet.knownOrPreparedSpells);
  if (compendium.featurePools?.invocations) {
    for (const invSlug of nextChoices.invocations || []) {
      const inv = compendium.featurePools.invocations.find((x) => x.slug === invSlug);
      if (inv?.grantsSpell?.slug) {
        knownSpells.add(inv.grantsSpell.slug);
      }
    }
  }

  return {
    ...sheet,
    featureChoices: nextChoices,
    languages,
    skillProficiencies: Array.from(skillProfs),
    skillExpertise,
    speed,
    knownOrPreparedSpells: Array.from(knownSpells),
    updatedAt: Date.now()
  };
}

export function compileCharacterFromDraft(draft: WizardDraft, compendium: CompendiumData): CharacterSheet {
  const level = Math.max(1, Math.min(20, Math.round(draft.startingLevel || 1)));
  const hasCls = Boolean(draft.classSlug);
  const hasRace = Boolean(draft.raceSlug);
  const hasBg = Boolean(draft.backgroundSlug);

  const cls = compendium.classes.find((c) => c.slug === draft.classSlug) || compendium.classes[0];
  const activeSubclassSlug = hasCls && level >= cls.subclassLevel ? draft.subclassSlug : null;
  const subcls = activeSubclassSlug
    ? compendium.subclasses.find((s) => s.slug === activeSubclassSlug && s.classSlug === cls.slug) || null
    : null;
  const race = compendium.races.find((r) => r.slug === draft.raceSlug) || compendium.races[0];
  const subrace = !hasRace
    ? null
    : draft.subraceCode
      ? race.subraces.find((s) => s.code === draft.subraceCode) || (!race.subraceOptional ? race.subraces[0] || null : null)
      : !race.subraceOptional && race.hasSubrace
        ? race.subraces[0] || null
        : null;
  const bg = resolveDraftBackground(draft, compendium) || compendium.backgrounds[0];

  // 1. Final Ability Scores & Feats (including Racial + Variant Feat + Multi-level ASIs)
  const { abilities, featSlugs } = computeDraftFinalAbilities(draft, compendium);

  // 2. Skills (deduplicated union of Background + Class + Racial + PHB Duplicate Replacements)
  const fixedRaceSkills = hasRace
    ? (race.skillProficiencies || []).filter((s): s is SkillKey => SKILLS.some((k) => k.key === s))
    : [];
  const skillSet = new Set<SkillKey>([
    ...(hasBg ? bg.skills : []),
    ...fixedRaceSkills,
    ...(hasCls ? draft.classSkills.slice(0, cls.skillChoices.count) : []),
    ...draft.racialSkills,
    ...draft.duplicateReplacementSkills
  ]);

  // 3. Unpack Starting Equipment, Weapons, Armor & Shield (Preset Packs OR Starting Gold Shop!)
  const weaponCounts = new Map<string, number>();
  const armorList: string[] = [];
  let shieldEquipped = false;
  const inventory: InventoryItem[] = [];
  let itemSeq = 1;
  const pushItem = (nameRu: string, qty: number, weightLb: number) => {
    const existing = inventory.find((i) => i.nameRu.toLowerCase() === nameRu.toLowerCase());
    if (existing) {
      existing.qty += qty;
    } else {
      inventory.push({ id: `item_${itemSeq++}`, nameRu, qty, weightLb });
    }
  };

  let coins = { cp: 0, sp: 0, ep: 0, gp: hasBg ? bg.startingGold || 10 : 0, pp: 0 };

  if (draft.gearMode === 'gold') {
    for (const [key, qty] of Object.entries(draft.shopCart || {})) {
      if (!qty || qty <= 0) continue;
      const [kind, slug] = key.split(':');
      if (kind === 'weapon') {
        weaponCounts.set(slug, (weaponCounts.get(slug) || 0) + qty);
      } else if (kind === 'armor') {
        if (slug === 'щит') {
          shieldEquipped = true;
          if (qty > 1) pushItem('Щит (запасной)', qty - 1, 6);
        } else {
          for (let i = 0; i < qty; i++) armorList.push(slug);
        }
      } else if (kind === 'pack') {
        const pack = compendium.packs[slug];
        if (pack) {
          for (const pi of pack.items) pushItem(pi.nameRu, pi.qty * qty, pi.weightLb);
        }
      } else if (kind === 'tool') {
        const t = compendium.tools.find((x) => x.slug === slug);
        if (t) pushItem(t.nameRu, qty, t.weightLb);
      } else if (kind === 'equip') {
        const e = compendium.equipment.find((x) => x.slug === slug);
        if (e) pushItem(e.nameRu, qty, e.weightLb);
      }
    }
    // Sort bought armors so best AC armor is equipped automatically
    armorList.sort((a, b) => {
      const aDef = compendium.armor.find((x) => x.slug === a);
      const bDef = compendium.armor.find((x) => x.slug === b);
      return (bDef?.baseAc || 0) - (aDef?.baseAc || 0);
    });
    const budgetCp = Math.max(0, Math.round((draft.goldBudgetGp || 0) * 100));
    const spentCp = computeShopSpentCp(draft.shopCart || {}, compendium);
    const rem = splitCpToCoins(Math.max(0, budgetCp - spentCp));
    coins = { cp: rem.cp, sp: rem.sp, ep: 0, gp: rem.gp, pp: 0 };
  } else if (hasCls || hasBg) {
    if (hasCls) {
      armorList.push(...cls.fixedLoadout.armor);
      shieldEquipped = cls.fixedLoadout.shield;

      for (const fw of cls.fixedLoadout.weapons) {
        weaponCounts.set(fw.slug, (weaponCounts.get(fw.slug) || 0) + fw.qty);
      }
      for (const fi of cls.fixedLoadout.items) {
        pushItem(fi.nameRu, fi.qty, fi.weightLb);
      }
      if (cls.fixedLoadout.pack && compendium.packs[cls.fixedLoadout.pack]) {
        for (const pi of compendium.packs[cls.fixedLoadout.pack].items) {
          pushItem(pi.nameRu, pi.qty, pi.weightLb);
        }
      }

      // Resolve chosen Loadout Options & Sub-slots
      for (const group of cls.loadoutChoices) {
        const chosenOptId = draft.loadoutOptionIds[group.id] || group.options[0]?.id;
        const opt = group.options.find((o) => o.id === chosenOptId) || group.options[0];
        if (!opt) continue;

        if (opt.shield) shieldEquipped = true;
        if (opt.armor) armorList.push(...opt.armor);
        if (opt.weapons) {
          for (const w of opt.weapons) {
            weaponCounts.set(w.slug, (weaponCounts.get(w.slug) || 0) + w.qty);
          }
        }
        if (opt.items) {
          for (const it of opt.items) pushItem(it.nameRu, it.qty, it.weightLb);
        }
        if (opt.pack && compendium.packs[opt.pack]) {
          for (const pi of compendium.packs[opt.pack].items) {
            pushItem(pi.nameRu, pi.qty, pi.weightLb);
          }
        }
        if (opt.slotPool) {
          const slotVal = draft.loadoutSlotValues[`${group.id}:${opt.id}`] || opt.slotDefault || '';
          if (opt.slotPool.startsWith('martial') || opt.slotPool.startsWith('simple')) {
            if (slotVal) weaponCounts.set(slotVal, (weaponCounts.get(slotVal) || 0) + 1);
          } else if (slotVal) {
            pushItem(slotVal, 1, 2);
          }
        }
      }
    }

    // Background Equipment + Chosen Background Instrument/Tool (Zero raw placeholders!)
    if (hasBg) {
      for (const bgItem of bg.equipmentItems) {
        pushItem(bgItem, 1, 1);
      }
      if (bg.equipmentChoicePool) {
        const poolArr = compendium.pools[bg.equipmentChoicePool] || [];
        const chosen = draft.chosenBgEquipItem || draft.chosenBgTool || poolArr[0];
        if (chosen) pushItem(chosen, 1, 2);
      }
    }
  }

  // Build Attacks from Weapons + add Weapons to Inventory
  const attacks: CharacterAttack[] = [];
  let atkSeq = 1;
  for (const [wSlug, qty] of weaponCounts.entries()) {
    const wDef = compendium.weapons.find((w) => w.slug === wSlug);
    if (!wDef) continue;
    pushItem(wDef.nameRu, qty, wDef.weightLb);
    attacks.push({
      id: `atk_${atkSeq++}`,
      weaponSlug: wDef.slug,
      nameRu: wDef.nameRu,
      ability: bestWeaponAbility(wDef, abilities),
      proficient: isWeaponProficient(wDef, cls, race),
      magicBonus: 0,
      damageDice: wDef.damage,
      damageType: wDef.damageType,
      properties: wDef.properties
    });
  }

  const equippedArmorSlug = armorList[0] || null;
  for (const aSlug of armorList) {
    const aDef = compendium.armor.find((a) => a.slug === aSlug);
    if (aDef) pushItem(aDef.nameRu.toLowerCase().includes('доспех') ? aDef.nameRu : `${aDef.nameRu} доспех`, 1, aDef.weightLb);
  }
  if (shieldEquipped) {
    pushItem('Щит', 1, 6);
  }

  // 4. Hit Points (Multi-level = HitDie + (level-1)*avgHitDie + level*(CON + Hill Dwarf + Tough + Draconic) + Abyssal Tiefling)
  const conMod = abilityMod(abilities.con);
  const hillDwarfBonus = subrace?.code?.includes('hill') || subrace?.nameRu?.toLowerCase().includes('холмов') ? 1 : 0;
  const abyssalTieflingBonus =
    subrace?.code?.includes('бездн') ||
    subrace?.code?.includes('abyss') ||
    subrace?.nameRu?.toLowerCase().includes('бездн')
      ? Math.max(1, Math.floor(level / 2))
      : 0;
  const toughBonus = featSlugs.some((f) => f === 'крепкий' || f === 'tough') ? 2 : 0;
  const draconicBonus = cls.slug === 'sorcerer' && activeSubclassSlug?.includes('дракон') ? 1 : 0;
  const perLvlBonus = conMod + hillDwarfBonus + toughBonus + draconicBonus;
  const avgHitDie = Math.floor(cls.hitDie / 2) + 1;
  const lvl1Hp = Math.max(1, cls.hitDie + perLvlBonus);
  const higherHp = (level - 1) * Math.max(1, avgHitDie + perLvlBonus);
  const maxHp = Math.max(level, lvl1Hp + higherHp + abyssalTieflingBonus);

  // 5. Languages & Tools
  const LANG_CODE_RU: Record<string, string> = {
    common: 'Общий',
    elvish: 'Эльфийский',
    dwarvish: 'Дварфийский',
    giant: 'Великаний',
    gnomish: 'Гномий',
    goblin: 'Гоблинский',
    halfling: 'Полуросликов',
    orc: 'Орочий',
    draconic: 'Драконий',
    infernal: 'Инфернальный',
    celestial: 'Небесный',
    sylvan: 'Сильван',
    undercommon: 'Подземный',
    primordial: 'Первичный',
    abyssal: 'Бездны',
    deep_speech: 'Глубинная речь'
  };
  const fixedLangs = (race.languages || [])
    .filter((l) => l !== 'choice')
    .map((l) => LANG_CODE_RU[l] || l);
  const languages = Array.from(new Set(['Общий', ...fixedLangs, ...draft.chosenLanguages.filter(Boolean)]));

  const toolSet = new Set<string>([
    ...cls.toolFixed,
    ...(race.toolProficiencies || []),
    ...bg.toolFixed,
    ...draft.chosenClassTools.filter(Boolean)
  ]);
  if (bg.toolChoicePool) {
    const fallback = compendium.pools[bg.toolChoicePool]?.[0];
    if (draft.chosenBgTool || fallback) toolSet.add(draft.chosenBgTool || fallback);
  }

  // 6. Multi-level Class Resources
  const resources: ClassResourceState[] = cls.resources
    .map((r) => {
      let max = r.maxAt1 ?? 0;
      let reset = r.reset;
      if (r.maxFormula === 'chaModMin1') max = Math.max(1, abilityMod(abilities.cha));
      if (r.maxFormula === 'intModMin1') max = Math.max(1, abilityMod(abilities.int));
      if (cls.slug === 'barbarian' && r.id === 'rage') {
        max = level >= 20 ? 99 : level >= 17 ? 6 : level >= 12 ? 5 : level >= 6 ? 4 : level >= 3 ? 3 : 2;
      } else if (cls.slug === 'monk' && (r.id === 'ki' || r.nameRu.toLowerCase().includes('ци'))) {
        max = level >= 2 ? level : 0;
      } else if (cls.slug === 'sorcerer' && (r.id === 'sorcery_points' || r.nameRu.toLowerCase().includes('чародейств'))) {
        max = level >= 2 ? level : 0;
      } else if (cls.slug === 'paladin' && (r.id === 'lay_on_hands' || r.nameRu.toLowerCase().includes('наложение'))) {
        max = level * 5;
      } else if (cls.slug === 'fighter' && r.id === 'action_surge') {
        max = level >= 17 ? 2 : level >= 2 ? 1 : 0;
      } else if (cls.slug === 'bard' && r.id === 'bardic_inspiration' && level >= 5) {
        reset = 'short';
      } else if (cls.slug === 'druid' && r.id === 'wild_shape') {
        max = level >= 2 ? 2 : 0;
      } else if (cls.slug === 'cleric' && r.id === 'channel_divinity') {
        max = level >= 18 ? 3 : level >= 6 ? 2 : level >= 2 ? 1 : 0;
      }
      return { id: r.id, nameRu: r.nameRu, current: max, max, reset };
    })
    .filter((r) => r.max > 0);

  if (cls.slug === 'monk' && level >= 2 && !resources.some((r) => r.id === 'ki')) {
    resources.push({ id: 'ki', nameRu: 'Очки Ци', current: level, max: level, reset: 'short' });
  }
  if (cls.slug === 'sorcerer' && level >= 2 && !resources.some((r) => r.id === 'sorcery_points')) {
    resources.push({ id: 'sorcery_points', nameRu: 'Единицы чародейства', current: level, max: level, reset: 'long' });
  }
  if (cls.slug === 'fighter' && level >= 2 && !resources.some((r) => r.id === 'action_surge')) {
    const surges = level >= 17 ? 2 : 1;
    resources.push({ id: 'action_surge', nameRu: 'Всплеск действий', current: surges, max: surges, reset: 'short' });
  }
  if (activeSubclassSlug === 'fighter-мастер-боевых-искусств' && level >= 3) {
    const diceMax = level >= 15 ? 6 : level >= 7 ? 5 : 4;
    const dieFace = level >= 18 ? 'к12' : level >= 10 ? 'к10' : 'к8';
    resources.push({
      id: 'superiority_dice',
      nameRu: `Кости превосходства (${dieFace})`,
      current: diceMax,
      max: diceMax,
      reset: 'short'
    });
  }

  // 7. Traits & Features (Race + Subrace + Background + Unlocked Class & Subclass Features up to startingLevel!)
  const traitsAndFeatures: CharacterSheet['traitsAndFeatures'] = [];
  for (const t of race.traits) {
    traitsAndFeatures.push({ source: race.nameRu, title: t.nameRu, body: t.body });
  }
  if (subrace) {
    for (const t of subrace.traits) {
      traitsAndFeatures.push({ source: subrace.nameRu, title: t.nameRu, body: t.body });
    }
  }
  if (bg.feature) {
    traitsAndFeatures.push({ source: bg.nameRu, title: bg.feature.title, body: bg.feature.body });
  }

  for (const cf of (cls.features || []).filter((f) => f.level <= level)) {
    traitsAndFeatures.push({
      source: `${cls.nameRu} · ${cf.level} ур.`,
      title: cf.nameRu,
      body: cf.body
    });
  }
  if (subcls) {
    for (const sf of (subcls.features || []).filter((f) => f.level <= level)) {
      traitsAndFeatures.push({
        source: `${subcls.nameRu} · ${sf.level} ур.`,
        title: sf.nameRu,
        body: sf.body
      });
    }
  }

  // Draconic Ancestry resistance & breath weapon
  const draconicObj =
    draft.draconicAncestry && race.draconicAncestry
      ? race.draconicAncestry.find((d) => d.nameRu === draft.draconicAncestry)
      : null;
  if (draconicObj) {
    traitsAndFeatures.push({
      source: `${race.nameRu} (${draconicObj.nameRu})`,
      title: 'Оружие дыхания',
      body: `${draconicObj.breath}, урон 2d6 (${draconicObj.damageType}), спасбросок Сл 8 + ТЕЛ + мастерство.`
    });
  }

  const resistances = Array.from(
    new Set([
      ...(race.resistances || []),
      ...(subrace?.resistances || []),
      ...(draconicObj?.resistance ? [draconicObj.resistance] : [])
    ])
  ) as DamageTypeId[];

  const persTable = bg.personalization;
  const finalPersonality = draft.personality.trim();
  const finalIdeals = draft.ideals.trim();
  const finalBonds = draft.bonds.trim();
  const finalFlaws = draft.flaws.trim();
  const finalPersSource = draft.personalitySource || (hasBg ? persTable?.sourceLabel || `Предыстория «${bg.nameRu}» (${bg.source})` : '');

  const spellLim = computeSpellLimitsForLevel(cls, activeSubclassSlug, level, abilities);

  const baseSheet: CharacterSheet = {
    id: `hero_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    updatedAt: Date.now(),
    edition: '5e-2014',
    name: draft.name.trim() || `${race.nameRu} ${cls.nameRu}`,
    playerName: draft.playerName.trim() || 'Игрок',
    alignment: draft.alignment || 'NG',
    level,
    xp: 0,
    portraitCrest: draft.portraitCrest,
    portraitDataUrl: draft.portraitDataUrl,
    appearance: draft.appearance,
    classSlug: cls.slug,
    subclassSlug: activeSubclassSlug,
    classLevels: { [cls.slug]: level },
    subclassesByClass: activeSubclassSlug ? { [cls.slug]: activeSubclassSlug } : {},
    levelHistory: [],
    raceSlug: race.slug,
    subraceCode: draft.subraceCode,
    backgroundSlug: bg.slug,
    backgroundNameRu: bg.nameRu,
    abilities,
    savingThrowProficiencies: [...cls.savingThrows],
    skillProficiencies: Array.from(skillSet),
    skillExpertise: [],
    languages,
    toolProficiencies: Array.from(toolSet),
    armorProficiencies: cls.armorCategories,
    weaponProficiencies: [...cls.weaponCategories, ...cls.weaponSlugs.map((s) => compendium.weapons.find((w) => w.slug === s)?.nameRu || s)],
    equippedArmorSlug,
    shieldEquipped,
    mageArmorActive: false,
    acBonus: 0,
    maxHp,
    currentHp: maxHp,
    tempHp: 0,
    hitDiceUsed: 0,
    deathSaves: { successes: 0, failures: 0 },
    inspiration: false,
    exhaustion: 0,
    speed: subrace?.speed || race.speed || 30,
    darkvision: subrace?.darkvision || race.darkvision || 0,
    resistances,
    immunities: [],
    vulnerabilities: [],
    conditions: [],
    activeEffects: [],
    customEffects: [],
    concentrationSpell: null,
    attacks,
    inventory,
    coins,
    cantrips: spellLim.cantripLimit > 0 ? draft.selectedCantrips : [],
    knownOrPreparedSpells: spellLim.canCast ? draft.selectedSpells : [],
    spellSlots: computeSpellSlots(cls, level, [], activeSubclassSlug),
    resources,
    featSlugs,
    featureChoices: {},
    traitsAndFeatures,
    notes: {
      personality: finalPersonality,
      ideals: finalIdeals,
      bonds: finalBonds,
      flaws: finalFlaws,
      personalitySource: finalPersSource,
      backstory: draft.backstory.trim(),
      sessionNotes: draft.backstory.trim()
    }
  };

  return applyFeatureChoicesToSheet(baseSheet, draft.featureChoices || {}, compendium);
}

// ============================================================================
// STEP-BY-STEP LEVEL-UP, MULTICLASSING & ATOMIC ROLLBACK ENGINE
// ============================================================================

export function getEffectiveClassLevels(sheet: CharacterSheet): Record<string, number> {
  if (sheet.classLevels && Object.keys(sheet.classLevels).length > 0) {
    return { ...sheet.classLevels };
  }
  return { [sheet.classSlug]: Math.max(1, sheet.level || 1) };
}

export function getEffectiveSubclasses(sheet: CharacterSheet): Record<string, string> {
  const map: Record<string, string> = { ...(sheet.subclassesByClass || {}) };
  if (sheet.subclassSlug && !map[sheet.classSlug]) {
    map[sheet.classSlug] = sheet.subclassSlug;
  }
  return map;
}

export function formatClassLevelsLabelRu(sheet: CharacterSheet, compendium: CompendiumData): string {
  const clMap = getEffectiveClassLevels(sheet);
  const subMap = getEffectiveSubclasses(sheet);
  const entries = Object.entries(clMap).filter(([, l]) => l > 0);
  if (entries.length <= 1) {
    const [cSlug, lvl] = entries[0] || [sheet.classSlug, sheet.level];
    const cls = compendium.classes.find((c) => c.slug === cSlug);
    const subSlug = subMap[cSlug] || sheet.subclassSlug;
    const sub = subSlug ? compendium.subclasses.find((s) => s.slug === subSlug) : null;
    return `${cls?.nameRu || cSlug} ${lvl}${sub ? ` · ${sub.nameRu}` : ''}`;
  }
  return entries
    .map(([cSlug, lvl]) => {
      const cls = compendium.classes.find((c) => c.slug === cSlug);
      const subSlug = subMap[cSlug];
      const sub = subSlug ? compendium.subclasses.find((s) => s.slug === subSlug) : null;
      return `${cls?.nameRu || cSlug} ${lvl}${sub ? ` (${sub.nameRu})` : ''}`;
    })
    .join(' / ');
}

export function checkMulticlassPrereq(
  abilities: AbilityScores,
  classSlug: string
): { ok: boolean; reqRu: string } {
  const rules: Record<string, { reqRu: string; test: (a: AbilityScores) => boolean }> = {
    barbarian: { reqRu: 'СИЛ 13', test: (a) => a.str >= 13 },
    bard: { reqRu: 'ХАР 13', test: (a) => a.cha >= 13 },
    cleric: { reqRu: 'МДР 13', test: (a) => a.wis >= 13 },
    druid: { reqRu: 'МДР 13', test: (a) => a.wis >= 13 },
    fighter: { reqRu: 'СИЛ 13 или ЛОВ 13', test: (a) => a.str >= 13 || a.dex >= 13 },
    monk: { reqRu: 'ЛОВ 13 и МДР 13', test: (a) => a.dex >= 13 && a.wis >= 13 },
    paladin: { reqRu: 'СИЛ 13 и ХАР 13', test: (a) => a.str >= 13 && a.cha >= 13 },
    ranger: { reqRu: 'ЛОВ 13 и МДР 13', test: (a) => a.dex >= 13 && a.wis >= 13 },
    rogue: { reqRu: 'ЛОВ 13', test: (a) => a.dex >= 13 },
    sorcerer: { reqRu: 'ХАР 13', test: (a) => a.cha >= 13 },
    warlock: { reqRu: 'ХАР 13', test: (a) => a.cha >= 13 },
    wizard: { reqRu: 'ИНТ 13', test: (a) => a.int >= 13 },
    artificer: { reqRu: 'ИНТ 13', test: (a) => a.int >= 13 }
  };
  const r = rules[classSlug];
  if (!r) return { ok: true, reqRu: 'Нет' };
  return { ok: r.test(abilities), reqRu: r.reqRu };
}

export function computeSheetSpellSlots(
  classLevels: Record<string, number>,
  subclassesByClass: Record<string, string>,
  compendium: CompendiumData,
  prevSlots: SpellSlotLevel[] = []
): SpellSlotLevel[] {
  const entries = Object.entries(classLevels).filter(([, l]) => l > 0);
  if (entries.length === 1) {
    const [cSlug, lvl] = entries[0];
    const cls = compendium.classes.find((c) => c.slug === cSlug);
    return computeSpellSlots(cls, lvl, prevSlots, subclassesByClass[cSlug]);
  }

  // PHB 5e Multiclass Spellcaster Slot Calculation (+ Warlock Pact Magic)
  let effectiveCasterLevel = 0;
  let warlockLevel = 0;
  for (const [cSlug, lvl] of entries) {
    const cls = compendium.classes.find((c) => c.slug === cSlug);
    if (!cls) continue;
    const subSlug = subclassesByClass[cSlug];
    if (cls.spellcasting.progression === 'pact') {
      warlockLevel = lvl;
    } else if (cls.spellcasting.progression === 'full') {
      effectiveCasterLevel += lvl;
    } else if (cls.spellcasting.progression === 'half') {
      effectiveCasterLevel += Math.floor(lvl / 2);
    } else if (cls.spellcasting.progression === 'artificer') {
      effectiveCasterLevel += Math.ceil(lvl / 2);
    } else if (subSlug === 'fighter-мистический-рыцарь' || subSlug === 'rogue-мистический-ловкач') {
      effectiveCasterLevel += Math.floor(lvl / 3);
    }
  }

  const slotMap = new Map<number, number>();
  if (effectiveCasterLevel > 0) {
    const row = FULL_CASTER_SLOTS[Math.max(0, Math.min(19, effectiveCasterLevel - 1))] || [];
    row.forEach((max, idx) => {
      slotMap.set(idx + 1, (slotMap.get(idx + 1) || 0) + max);
    });
  }
  if (warlockLevel > 0 && effectiveCasterLevel === 0) {
    // Multiclass Warlock + non-caster (e.g. Fighter 2 / Warlock 3): keep Pact slots in spellSlots
    const pactLvl = Math.min(5, Math.ceil(warlockLevel / 2));
    const pactMax = warlockLevel >= 17 ? 4 : warlockLevel >= 11 ? 3 : warlockLevel >= 2 ? 2 : 1;
    slotMap.set(pactLvl, pactMax);
  }
  // Note: When BOTH effectiveCasterLevel > 0 AND warlockLevel > 0, Pact Magic slots are tracked
  // separately via computePactSlotInfo(sheet) & pactSlotsUsed so Short Rest only restores Pact slots!

  return Array.from(slotMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([lvl, max]) => {
      const prev = prevSlots.find((s) => s.level === lvl);
      return { level: lvl, max, used: Math.min(max, prev?.used ?? 0) };
    });
}

export function computeSheetResourcesForLevels(
  classLevels: Record<string, number>,
  subclassesByClass: Record<string, string>,
  abilities: AbilityScores,
  prevResources: ClassResourceState[],
  compendium: CompendiumData
): ClassResourceState[] {
  const generated: ClassResourceState[] = [];
  const pushOrMerge = (id: string, nameRu: string, max: number, reset: 'short' | 'long') => {
    if (max <= 0) return;
    const prev = prevResources.find((r) => r.id === id);
    const usedBefore = prev ? Math.max(0, prev.max - prev.current) : 0;
    const current = Math.max(0, Math.min(max, max - usedBefore));
    if (!generated.some((g) => g.id === id)) {
      generated.push({ id, nameRu, current, max, reset });
    }
  };

  for (const [cSlug, lvl] of Object.entries(classLevels)) {
    if (lvl <= 0) continue;
    const cls = compendium.classes.find((c) => c.slug === cSlug);
    if (!cls) continue;
    const subSlug = subclassesByClass[cSlug];

    for (const r of cls.resources) {
      let max = r.maxAt1 ?? 0;
      let reset = r.reset;
      if (r.maxFormula === 'chaModMin1') max = Math.max(1, abilityMod(abilities.cha));
      if (r.maxFormula === 'intModMin1') max = Math.max(1, abilityMod(abilities.int));
      if (cSlug === 'barbarian' && r.id === 'rage') {
        max = lvl >= 20 ? 99 : lvl >= 17 ? 6 : lvl >= 12 ? 5 : lvl >= 6 ? 4 : lvl >= 3 ? 3 : 2;
      } else if (cSlug === 'monk' && (r.id === 'ki' || r.nameRu.toLowerCase().includes('ци'))) {
        max = lvl >= 2 ? lvl : 0;
      } else if (cSlug === 'sorcerer' && (r.id === 'sorcery_points' || r.nameRu.toLowerCase().includes('чародейств'))) {
        max = lvl >= 2 ? lvl : 0;
      } else if (cSlug === 'paladin' && (r.id === 'lay_on_hands' || r.nameRu.toLowerCase().includes('наложение'))) {
        max = lvl * 5;
      } else if (cSlug === 'fighter' && r.id === 'action_surge') {
        max = lvl >= 17 ? 2 : lvl >= 2 ? 1 : 0;
      } else if (cSlug === 'bard' && r.id === 'bardic_inspiration' && lvl >= 5) {
        reset = 'short';
      } else if (cSlug === 'druid' && r.id === 'wild_shape') {
        max = lvl >= 2 ? 2 : 0;
      } else if (cSlug === 'cleric' && r.id === 'channel_divinity') {
        max = lvl >= 18 ? 3 : lvl >= 6 ? 2 : lvl >= 2 ? 1 : 0;
      }
      pushOrMerge(r.id, r.nameRu, max, reset);
    }

    if (cSlug === 'monk' && lvl >= 2) pushOrMerge('ki', 'Очки Ци', lvl, 'short');
    if (cSlug === 'sorcerer' && lvl >= 2) pushOrMerge('sorcery_points', 'Единицы чародейства', lvl, 'long');
    if (cSlug === 'fighter' && lvl >= 2) pushOrMerge('action_surge', 'Всплеск действий', lvl >= 17 ? 2 : 1, 'short');
    if (cSlug === 'fighter' && lvl >= 9) {
      pushOrMerge('indomitable', 'Неукротимость', lvl >= 17 ? 3 : lvl >= 13 ? 2 : 1, 'long');
    }
    if (cSlug === 'paladin' && lvl >= 3) pushOrMerge('paladin_channel_div', 'Божественный канал', 1, 'short');
    if (cSlug === 'wizard') pushOrMerge('arcane_recovery', `Возвращение магии (до ${Math.ceil(lvl / 2)} ур.)`, 1, 'long');
    if (cSlug === 'artificer' && lvl >= 7) {
      pushOrMerge('flash_genius', 'Вспышка гениальности', Math.max(1, abilityMod(abilities.int)), 'long');
    }

    const subLow = (subSlug || '').toLowerCase();
    const totalLvl = Object.values(classLevels).reduce((s, n) => s + (n > 0 ? n : 0), 0) || lvl;
    const pb = proficiencyBonus(totalLvl);

    if (subSlug === 'fighter-мастер-боевых-искусств' && lvl >= 3) {
      const diceMax = lvl >= 15 ? 6 : lvl >= 7 ? 5 : 4;
      const dieFace = lvl >= 18 ? 'd12' : lvl >= 10 ? 'd10' : 'd8';
      pushOrMerge('superiority_dice', `Кости превосходства (${dieFace})`, diceMax, 'short');
    }
    if (cSlug === 'fighter' && subLow.includes('самурай') && lvl >= 3) {
      pushOrMerge('fighting_spirit', 'Боевой дух', 3, 'long');
    }
    if (cSlug === 'fighter' && subLow.includes('рунн') && lvl >= 3) {
      pushOrMerge('giants_might', 'Мощь великана', pb, 'long');
    }
    if (cSlug === 'fighter' && subLow.includes('эха') && lvl >= 3) {
      pushOrMerge('unleash_incarnation', 'Раскрыть воплощение', Math.max(1, abilityMod(abilities.con)), 'long');
    }
    if (cSlug === 'wizard' && subLow.includes('прорицан') && lvl >= 2) {
      pushOrMerge('portent', 'Предзнаменование (d20)', lvl >= 14 ? 3 : 2, 'long');
    }
    if (cSlug === 'wizard' && subLow.includes('клинк') && lvl >= 2) {
      pushOrMerge('bladesong', 'Песнь клинка', pb, 'long');
    }
    if (cSlug === 'warlock' && (subLow.includes('ведьмовск') || subLow.includes('hexblade'))) {
      pushOrMerge('hexblade_curse', 'Проклятие Ведьмовского клинка', 1, 'short');
    }
    if (cSlug === 'warlock' && subLow.includes('небожител')) {
      pushOrMerge('healing_light', 'Целительный свет (d6)', 1 + Math.max(1, abilityMod(abilities.cha)), 'long');
    }
    if (cSlug === 'cleric' && subLow.includes('свет')) {
      pushOrMerge('warding_flare', 'Защитная вспышка', Math.max(1, abilityMod(abilities.wis)), 'long');
    }
    if (cSlug === 'cleric' && subLow.includes('войн')) {
      pushOrMerge('war_priest', 'Военный жрец (доп. атака)', Math.max(1, abilityMod(abilities.wis)), 'long');
    }
  }

  // Preserve custom user-created resources (ids starting with "res_" or "race_")
  for (const prev of prevResources) {
    if ((prev.id.startsWith('res_') || prev.id.startsWith('race_')) && !generated.some((g) => g.id === prev.id)) {
      generated.push(prev);
    }
  }

  return generated;
}

export function computeInnateRacialResources(sheet: CharacterSheet): ClassResourceState[] {
  const rs = (sheet.raceSlug || '').toLowerCase();
  const pb = proficiencyBonus(sheet.level);
  const out: ClassResourceState[] = [];
  if (rs.includes('dragonborn')) {
    out.push({ id: 'race_breath', nameRu: 'Оружие дыхания', current: 1, max: 1, reset: 'short' });
  } else if (rs.includes('half-orc')) {
    out.push({ id: 'race_relentless', nameRu: 'Непреклонность (0 → 1 ХП)', current: 1, max: 1, reset: 'long' });
  } else if (rs.includes('goliath')) {
    out.push({ id: 'race_stone', nameRu: 'Каменная стойкость (1d12+ТЕЛ)', current: 1, max: 1, reset: 'short' });
  } else if (rs.includes('aasimar')) {
    out.push({ id: 'race_healing_hands', nameRu: 'Целительные руки', current: 1, max: 1, reset: 'long' });
  } else if (rs.includes('firbolg')) {
    out.push({ id: 'race_hidden_step', nameRu: 'Скрытый шаг', current: 1, max: 1, reset: 'short' });
  } else if (rs.includes('leonin')) {
    out.push({ id: 'race_roar', nameRu: 'Устрашающий рык', current: 1, max: 1, reset: 'short' });
  } else if (rs.includes('lizardfolk')) {
    out.push({ id: 'race_jaws', nameRu: 'Голодные челюсти', current: 1, max: 1, reset: 'short' });
  } else if (rs.includes('goblin') && !rs.includes('hobgoblin')) {
    out.push({ id: 'race_fury_small', nameRu: 'Ярость маленького', current: 1, max: 1, reset: 'short' });
  } else if (rs.includes('hobgoblin')) {
    out.push({ id: 'race_saving_face', nameRu: 'Сохранение лица', current: 1, max: 1, reset: 'short' });
  } else if (rs.includes('dhampir')) {
    out.push({ id: 'race_bite', nameRu: 'Вампирский укус', current: pb, max: pb, reset: 'long' });
  } else if (rs.includes('reborn')) {
    out.push({ id: 'race_past_life', nameRu: 'Знания прошлой жизни (+1d6)', current: pb, max: pb, reset: 'long' });
  }
  return out;
}

// ============================================================================
// CLEAN ABILITY FILTERING & CONDITIONAL SPELL UNLOCKS (Domain / Patron / TCE)
// ============================================================================

const SUBCLASS_STUB_TITLES = new Set([
  'божественный домен',
  'коллегия бардов',
  'путь дикости',
  'воинский архетип',
  'монастырская традиция',
  'священная клятва',
  'архетип плута',
  'архетип следопыта',
  'происхождение чародея',
  'потусторонний покровитель',
  'магические традиции',
  'круг друидов',
  'специальность изобретателя'
]);

export function isMetaBoilerplateFeature(
  titleRaw: string,
  bodyRaw: string,
  hasChosenSubclass = false
): boolean {
  const t = (titleRaw || '').trim().toLowerCase().replace(/\.$/, '');
  if (!t) return true;

  // 1. Chapter spellcasting rules & lore meta-sections (already handled by Spellbook UI)
  if (
    t === 'использование заклинаний' ||
    t === 'магия договора' ||
    t === 'ваша книга заклинаний' ||
    t === 'магия изобретений' ||
    t === 'священные растения' ||
    t === 'ваш предмет договора' ||
    t.startsWith('ограничение:')
  ) {
    return true;
  }

  // 2. TCE optional class spell list dumps & subclass spell-table prose (handled as conditional / granted spells!)
  if (
    t.startsWith('дополнительные заклинания ') ||
    t.startsWith('заклинания домена') ||
    t.startsWith('заклинания клятвы') ||
    t.startsWith('заклинания круга') ||
    t === 'заклинания алхимиков' ||
    t === 'заклинания артиллериста' ||
    t === 'заклинания боевого кузнеца' ||
    t === 'заклинания бронника' ||
    t === 'расширенный список заклинаний'
  ) {
    return true;
  }

  // 3. Level-Up / ASI progression rules (handled by LevelUpModal)
  if (
    t === 'увеличение характеристик' ||
    t === 'многогранность барда' ||
    t === 'универсальность воина' ||
    t === 'универсальность заговоров' ||
    t === 'универсальность чародея' ||
    t === 'мистическая универсальность' ||
    t === 'формулы заговоров'
  ) {
    return true;
  }

  // 4. Generic "Choose an archetype" placeholder headers
  if (SUBCLASS_STUB_TITLES.has(t)) {
    if (hasChosenSubclass) return true;
    const b = (bodyRaw || '').toLowerCase();
    if (b.includes('выбираете') || b.includes('выбран на') || b.includes('описаны ниже')) return true;
  }

  return false;
}

export function getUnlockedSubclassSpellsForClass(
  classSlug: string,
  sub: { nameRu: string; subclassSpells?: { slotLevel: number; spells: string[] }[] } | null | undefined,
  classLevel: number
): { slug: string; mode: 'always_prepared' | 'expanded_list'; sourceRu: string }[] {
  if (!sub?.subclassSpells || sub.subclassSpells.length === 0) return [];
  const isSpellCircleIndexed = classSlug === 'warlock' || classSlug === 'sorcerer';
  const mode: 'always_prepared' | 'expanded_list' =
    classSlug === 'warlock' ? 'expanded_list' : 'always_prepared';

  const out: { slug: string; mode: 'always_prepared' | 'expanded_list'; sourceRu: string }[] = [];
  const seen = new Set<string>();

  for (const row of sub.subclassSpells) {
    const reqClassLvl = isSpellCircleIndexed
      ? row.slotLevel <= 1
        ? 1
        : row.slotLevel * 2 - 1
      : row.slotLevel;
    if (classLevel >= reqClassLvl) {
      for (const spSlug of row.spells) {
        if (!seen.has(spSlug)) {
          seen.add(spSlug);
          out.push({ slug: spSlug, mode, sourceRu: sub.nameRu });
        }
      }
    }
  }
  return out;
}

export function computeAutoGrantedSubclassSpells(
  sheet: CharacterSheet,
  compendium: CompendiumData
): { slug: string; sourceRu: string }[] {
  const clMap = getEffectiveClassLevels(sheet);
  const subMap = getEffectiveSubclasses(sheet);
  const out: { slug: string; sourceRu: string }[] = [];
  const seen = new Set<string>();

  for (const [cSlug, cLvl] of Object.entries(clMap)) {
    if (cLvl <= 0) continue;
    const subSlug = subMap[cSlug];
    if (!subSlug) continue;
    const subDef = compendium.subclasses.find((s) => s.slug === subSlug);
    for (const item of getUnlockedSubclassSpellsForClass(cSlug, subDef, cLvl)) {
      if (item.mode === 'always_prepared' && !seen.has(item.slug)) {
        seen.add(item.slug);
        out.push({ slug: item.slug, sourceRu: item.sourceRu });
      }
    }
  }
  return out;
}

export function getSpellConditionalAvailability(
  spellSlug: string,
  spellClasses: string[],
  cls: CompendiumClass | undefined,
  sub: { nameRu: string; subclassSpells?: { slotLevel: number; spells: string[] }[] } | null | undefined,
  classLevel: number,
  spellListClassSlug?: string
): { allowed: boolean; conditionBadgeRu: string | null } {
  const targetListSlug = spellListClassSlug || cls?.slug || '';
  const inBaseClassList = spellClasses.includes(targetListSlug);
  const tceSet = new Set(cls?.tceOptionalSpells || []);
  const isTceExpanded = cls ? tceSet.has(spellSlug) : false;

  if (cls) {
    const unlockedSub = getUnlockedSubclassSpellsForClass(cls.slug, sub, classLevel);
    const subMatch = unlockedSub.find((x) => x.slug === spellSlug);
    if (subMatch) {
      return {
        allowed: true,
        conditionBadgeRu:
          subMatch.mode === 'expanded_list'
            ? `Покровитель: ${subMatch.sourceRu}`
            : `Архетип: ${subMatch.sourceRu}`
      };
    }
  }

  if (isTceExpanded) {
    return { allowed: true, conditionBadgeRu: 'Доп. список класса (TCE)' };
  }
  if (inBaseClassList) {
    return { allowed: true, conditionBadgeRu: null };
  }
  return { allowed: false, conditionBadgeRu: null };
}

export function createLevelSnapshot(sheet: CharacterSheet): LevelHistorySnapshot {
  return {
    level: sheet.level,
    maxHp: sheet.maxHp,
    currentHp: sheet.currentHp,
    classSlug: sheet.classSlug,
    subclassSlug: sheet.subclassSlug,
    classLevels: getEffectiveClassLevels(sheet),
    subclassesByClass: getEffectiveSubclasses(sheet),
    abilities: { ...sheet.abilities },
    featSlugs: [...sheet.featSlugs],
    featureChoices: JSON.parse(JSON.stringify(sheet.featureChoices || {})),
    cantrips: [...sheet.cantrips],
    knownOrPreparedSpells: [...sheet.knownOrPreparedSpells],
    spellSlots: sheet.spellSlots.map((s) => ({ ...s })),
    resources: sheet.resources.map((r) => ({ ...r })),
    skillProficiencies: [...sheet.skillProficiencies],
    skillExpertise: [...sheet.skillExpertise],
    languages: [...sheet.languages],
    armorProficiencies: [...sheet.armorProficiencies],
    weaponProficiencies: [...sheet.weaponProficiencies],
    speed: sheet.speed
  };
}

export function rollbackSheetToLevel(
  sheet: CharacterSheet,
  targetLevel: number,
  compendium: CompendiumData
): CharacterSheet {
  const safeTarget = Math.max(1, Math.min(sheet.level - 1, Math.round(targetLevel)));
  if (safeTarget >= sheet.level) return sheet;

  const history: LevelHistoryEntry[] = sheet.levelHistory || [];
  // Find the history entry that jumped from safeTarget -> safeTarget + 1
  const revertEntry = history.find((e) => e.totalLevel === safeTarget + 1);

  if (revertEntry?.prevSnapshot) {
    const snap = revertEntry.prevSnapshot;
    return {
      ...sheet,
      level: snap.level,
      maxHp: snap.maxHp,
      currentHp: Math.min(sheet.currentHp, snap.maxHp),
      hitDiceUsed: Math.min(sheet.hitDiceUsed, snap.level),
      classSlug: snap.classSlug,
      subclassSlug: snap.subclassSlug,
      classLevels: { ...snap.classLevels },
      subclassesByClass: { ...snap.subclassesByClass },
      abilities: { ...snap.abilities },
      featSlugs: [...snap.featSlugs],
      featureChoices: JSON.parse(JSON.stringify(snap.featureChoices)),
      cantrips: [...snap.cantrips],
      knownOrPreparedSpells: [...snap.knownOrPreparedSpells],
      spellSlots: snap.spellSlots.map((s) => ({ ...s })),
      resources: snap.resources.map((r) => ({ ...r })),
      skillProficiencies: [...snap.skillProficiencies],
      skillExpertise: [...snap.skillExpertise],
      languages: [...snap.languages],
      armorProficiencies: [...snap.armorProficiencies],
      weaponProficiencies: [...snap.weaponProficiencies],
      speed: snap.speed,
      levelHistory: history.filter((e) => e.totalLevel <= safeTarget),
      updatedAt: Date.now()
    };
  }

  // Fallback for legacy / demo characters without levelHistory
  const cls = compendium.classes.find((c) => c.slug === sheet.classSlug);
  const hitDieAvg = cls ? Math.floor(cls.hitDie / 2) + 1 : 5;
  const conMod = abilityMod(sheet.abilities.con);
  const levelsDropped = sheet.level - safeTarget;
  const hpLoss = levelsDropped * Math.max(1, hitDieAvg + conMod);
  const nextMaxHp = Math.max(safeTarget, sheet.maxHp - hpLoss);
  const nextSub = cls && safeTarget < cls.subclassLevel ? null : sheet.subclassSlug;
  const nextClassLevels = { [sheet.classSlug]: safeTarget };
  const nextSubsMap = nextSub ? { [sheet.classSlug]: nextSub } : {};

  return {
    ...sheet,
    level: safeTarget,
    subclassSlug: nextSub,
    classLevels: nextClassLevels,
    subclassesByClass: nextSubsMap,
    maxHp: nextMaxHp,
    currentHp: Math.min(sheet.currentHp, nextMaxHp),
    hitDiceUsed: Math.min(sheet.hitDiceUsed, safeTarget),
    spellSlots: computeSheetSpellSlots(nextClassLevels, nextSubsMap, compendium, sheet.spellSlots),
    resources: computeSheetResourcesForLevels(nextClassLevels, nextSubsMap, sheet.abilities, sheet.resources, compendium),
    levelHistory: history.filter((e) => e.totalLevel <= safeTarget),
    updatedAt: Date.now()
  };
}
