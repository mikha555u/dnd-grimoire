import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  DamageRuneBadge,
  DamageTypeIcon,
  Icon,
  PortraitCrest,
  PotionGlyph,
  resolveConditionStyle,
  resolveDamageVisual,
  resolveElementRowStyle,
  resolveSpellDamageType
} from '../components/Icons';
import { ModalDialog } from '../components/ModalDialog';
import { DmPartyCard } from '../components/dm/DmPartyCard';
import { DmCombatTracker } from '../components/dm/DmCombatTracker';
import { DmReferenceScreen } from '../components/dm/DmReferenceScreen';
import { DmMonsterStatblockModal } from '../components/dm/DmMonsterStatblockModal';
import { DmBestiaryModal } from '../components/dm/DmBestiaryModal';
import { DmEncounterModal } from '../components/dm/DmEncounterModal';
import { DmCustomMonsterModal } from '../components/dm/DmCustomMonsterModal';
import { DmRewardModal } from '../components/dm/DmRewardModal';
import { DmNotesDrawer } from '../components/dm/DmNotesDrawer';
import {
  applyCombatantDamage,
  detectPotionKind,
  formatGameTime,
  loadCustomMonsters,
  loadDmCombatState,
  loadDmEncounters,
  loadDmNotes,
  loadDmSessionMeta,
  loadSeatedHeroIds,
  MARKER_COLORS,
  saveCustomMonsters,
  saveDmCombatState,
  saveDmEncounters,
  saveDmNotes,
  saveDmSessionMeta,
  saveSeatedHeroIds,
  type AoeTargetMode,
  type CombatantEntry,
  type DmCombatState,
  type DmEncounterPreset,
  type DmNotePage,
  type DmPartyViewMode,
  type DmSessionMeta
} from '../components/dm/dmTypes';
import type { AbilityKey, CharacterSheet, CompendiumSpell, DamageTypeId, MonsterTemplate, SkillKey } from '../types/dnd';
import {
  ABILITIES,
  abilityMod,
  ALIGNMENTS_3X3,
  applyDamageOrHeal,
  computeArmorClass,
  formatSigned,
  performRest,
  proficiencyBonus
} from '../engine/rules';
import { parseImportedCharacters } from '../engine/importers';

export const DmTableView: React.FC = () => {
  const {
    compendium,
    spells,
    monsters,
    characters,
    saveCharacter,
    openCharacterSheet,
    loadDemoParty,
    importCharactersBatch,
    startNewWizard,
    concentrationAlerts,
    pushConcentrationAlert,
    dismissConcentrationAlert,
    tableLog,
    pushTableLog,
    clearTableLog,
    roomCode,
    roomRole,
    roomStatus,
    roomHeroIds,
    roomMembers,
    setRoomModalOpen,
    dmSyncRevision,
    pushDmState
  } = useAppStore();

  // Synchronized view across all party cards simultaneously
  const [partyViewMode, setPartyViewMode] = useState<DmPartyViewMode>('overview');
  const [gridColsPref, setGridColsPref] = useState<'auto' | 2 | 3 | 4>(() => {
    try {
      const saved = localStorage.getItem('grimoire-dm-cols-v1');
      if (saved === '2' || saved === '3' || saved === '4') return Number(saved) as 2 | 3 | 4;
    } catch {
      // ignore
    }
    return 'auto';
  });
  const handleSetGridCols = (next: 'auto' | 2 | 3 | 4) => {
    setGridColsPref(next);
    try {
      localStorage.setItem('grimoire-dm-cols-v1', String(next));
    } catch {
      // ignore
    }
  };
  const partyGridClass =
    gridColsPref === 2
      ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'
      : gridColsPref === 3
        ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5'
        : gridColsPref === 4
          ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5'
          : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5';

  // On-demand modals for DM Screen & Session (Time / Torch / Scratchpad / Log)
  const [screenModalOpen, setScreenModalOpen] = useState<boolean>(false);
  const [sessionModalOpen, setSessionModalOpen] = useState<boolean>(false);

  // Persistent Encounter / Initiative Tracker (auto-hidden when no combat is active!)
  const [combat, setCombat] = useState<DmCombatState>(() => loadDmCombatState());
  const [combatRibbonOpen, setCombatRibbonOpen] = useState<boolean>(
    () => loadDmCombatState().combatants.length > 0
  );
  const prevCombatCountRef = useRef<number>(combat.combatants.length);

  useEffect(() => {
    const prev = prevCombatCountRef.current;
    const curr = combat.combatants.length;
    if (prev === 0 && curr > 0) setCombatRibbonOpen(true);
    if (prev > 0 && curr === 0) setCombatRibbonOpen(false);
    prevCombatCountRef.current = curr;
  }, [combat.combatants.length]);

  // Persistent Seated Party Roster (choose which library heroes sit at this DM Table!)
  const [seatedIds, setSeatedIds] = useState<string[] | null>(() => loadSeatedHeroIds());
  const [rosterModalOpen, setRosterModalOpen] = useState<boolean>(false);

  // Encounters, Custom Homebrew Monsters, Notes Drawer & Session Time
  const [encounters, setEncounters] = useState<DmEncounterPreset[]>(() => loadDmEncounters());
  const [customMonsters, setCustomMonsters] = useState<MonsterTemplate[]>(() => loadCustomMonsters());
  const [sessionMeta, setSessionMeta] = useState<DmSessionMeta>(() => loadDmSessionMeta());
  const [notePages, setNotePages] = useState<DmNotePage[]>(() => loadDmNotes(loadDmSessionMeta().scratchpad));
  const [notesDrawerOpen, setNotesDrawerOpen] = useState<boolean>(false);
  const [bestiaryModalOpen, setBestiaryModalOpen] = useState<boolean>(false);
  const [encounterModalOpen, setEncounterModalOpen] = useState<boolean>(false);
  const [customMonsterModalOpen, setCustomMonsterModalOpen] = useState<boolean>(false);
  const [customMonsterDraft, setCustomMonsterDraft] = useState<{
    monster: MonsterTemplate | null;
    mode: 'create' | 'clone' | 'edit';
  }>({ monster: null, mode: 'create' });
  const [rewardModalOpen, setRewardModalOpen] = useState<boolean>(false);
  const [rewardInitialTab, setRewardInitialTab] = useState<'xp' | 'treasure'>('xp');

  // Tactical checks: Collapsible so default view is calm & uncluttered!
  const [passiveOpen, setPassiveOpen] = useState<boolean>(false);
  const [passiveSkill, setPassiveSkill] = useState<'none' | SkillKey>('none');
  const [passiveDc, setPassiveDc] = useState<number>(15);
  const [savesOpen, setSavesOpen] = useState<boolean>(false);
  const [checkSaveAbility, setCheckSaveAbility] = useState<'none' | AbilityKey>('none');

  // Header "More" menu (Rest / Import / Panel toggle)
  const [moreMenuOpen, setMoreMenuOpen] = useState<boolean>(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  // Smart Targeted AoE / Mass Heal
  const [aoeOpen, setAoeOpen] = useState<boolean>(false);
  const [aoeKind, setAoeKind] = useState<'damage' | 'heal'>('damage');
  const [aoeAmount, setAoeAmount] = useState<string>('18');
  const [aoeType, setAoeType] = useState<DamageTypeId>('fire');
  const [aoeTargets, setAoeTargets] = useState<Record<string, AoeTargetMode>>({});

  // Safe 2-step rest confirmation
  const [pendingRest, setPendingRest] = useState<'short' | 'long' | null>(null);

  // Quick DM note in Log
  const [dmNote, setDmNote] = useState<string>('');

  // Modals
  const [inspectedHeroId, setInspectedHeroId] = useState<string | null>(null);
  const [inspectedSpell, setInspectedSpell] = useState<CompendiumSpell | null>(null);
  const [inspectedMonsterCombatantId, setInspectedMonsterCombatantId] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const applyingRemoteDmRef = useRef<boolean>(false);

  // Reload local DM state whenever another DM device (e.g. PC <-> Tablet) syncs updates
  useEffect(() => {
    if (dmSyncRevision === 0) return;
    applyingRemoteDmRef.current = true;
    const nextMeta = loadDmSessionMeta();
    setSessionMeta(nextMeta);
    setNotePages(loadDmNotes(nextMeta.scratchpad));
    setEncounters(loadDmEncounters());
    setCustomMonsters(loadCustomMonsters());
    setCombat(loadDmCombatState());
    setSeatedIds(loadSeatedHeroIds());
    const t = window.setTimeout(() => {
      applyingRemoteDmRef.current = false;
    }, 50);
    return () => window.clearTimeout(t);
  }, [dmSyncRevision]);

  // Auto-seat heroes that join the active DM room from player phones
  useEffect(() => {
    if (!roomCode || roomRole !== 'dm' || roomHeroIds.length === 0) return;
    setSeatedIds((prev) => {
      if (prev === null) {
        saveSeatedHeroIds(roomHeroIds);
        return roomHeroIds;
      }
      const missing = roomHeroIds.filter((id) => !prev.includes(id));
      if (missing.length === 0) return prev;
      const next = [...prev, ...missing];
      saveSeatedHeroIds(next);
      return next;
    });
  }, [roomCode, roomRole, roomHeroIds]);

  useEffect(() => {
    saveDmCombatState(combat);
    if (!applyingRemoteDmRef.current) {
      pushDmState({ combat });
    }
  }, [combat, pushDmState]);

  useEffect(() => {
    saveDmSessionMeta(sessionMeta);
    if (!applyingRemoteDmRef.current) {
      pushDmState({ sessionMeta });
    }
  }, [sessionMeta, pushDmState]);

  const handleChangeNotes = (next: DmNotePage[]) => {
    setNotePages(next);
    saveDmNotes(next);
    pushDmState({ notePages: next });
  };

  const allMonsters = useMemo(() => [...customMonsters, ...monsters], [customMonsters, monsters]);

  const handleSaveEncounters = (next: DmEncounterPreset[]) => {
    setEncounters(next);
    saveDmEncounters(next);
    pushDmState({ encounters: next });
  };

  const handleNextTurn = () => {
    setCombat((prev) => {
      if (prev.combatants.length === 0) return prev;
      const idx = prev.combatants.findIndex((c) => c.id === prev.activeId);
      if (idx === -1) {
        return { ...prev, activeId: prev.combatants[0].id };
      }
      const nextIdx = (idx + 1) % prev.combatants.length;
      const wrapped = nextIdx === 0;
      const nextRound = wrapped ? prev.round + 1 : prev.round;

      let nextCombatants = prev.combatants;
      if (wrapped) {
        const expiredMsgs: string[] = [];
        nextCombatants = prev.combatants.map((c) => {
          if (!c.conditionTimers || Object.keys(c.conditionTimers).length === 0) return c;
          const nextTimers: Record<string, number> = {};
          for (const [slug, rem] of Object.entries(c.conditionTimers)) {
            const dec = Math.max(0, rem - 1);
            nextTimers[slug] = dec;
            if (dec === 0 && rem > 0) {
              const cName = compendium?.conditions.find((x) => x.slug === slug)?.nameRu || slug;
              expiredMsgs.push(`${c.name}: «${cName}» истекло`);
            }
          }
          return { ...c, conditionTimers: nextTimers };
        });
        pushTableLog('Бой', `начался Раунд ${nextRound}${expiredMsgs.length > 0 ? ` · ${expiredMsgs.join('; ')}` : ''}`);
      }

      return {
        ...prev,
        round: nextRound,
        activeId: nextCombatants[nextIdx].id,
        combatants: nextCombatants
      };
    });
  };

  // Desktop Keyboard Shortcuts (using e.code so both RU & EN layouts work seamlessly!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('dialog[open]')) return;

      if (e.code === 'Digit1') {
        setPartyViewMode('overview');
      } else if (e.code === 'Digit2') {
        setPartyViewMode('stats');
      } else if (e.code === 'Digit3') {
        setPartyViewMode('inventory');
      } else if (e.code === 'Digit4') {
        setPartyViewMode('lore');
      } else if (e.code === 'Digit5') {
        setPartyViewMode('spells');
      } else if (e.code === 'KeyN') {
        e.preventDefault();
        handleNextTurn();
      } else if (e.code === 'KeyA') {
        e.preventDefault();
        setAoeOpen((v) => !v);
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        setEncounterModalOpen(true);
      } else if (e.code === 'KeyB') {
        e.preventDefault();
        setBestiaryModalOpen(true);
      } else if (e.code === 'KeyZ') {
        e.preventDefault();
        setNotesDrawerOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // First-time smart default: seat up to 4 heroes so DM Table doesn't dump 7+ test characters at once
  useEffect(() => {
    if (seatedIds === null && characters.length > 0) {
      const initial = characters.slice(0, 4).map((c) => c.id);
      setSeatedIds(initial);
      saveSeatedHeroIds(initial);
    }
  }, [seatedIds, characters]);

  const seatedCharacters = useMemo(() => {
    if (seatedIds === null) return characters.slice(0, 4);
    const byId = new Map(characters.map((c) => [c.id, c]));
    return seatedIds
      .map((id) => byId.get(id))
      .filter((c): c is CharacterSheet => Boolean(c));
  }, [characters, seatedIds]);

  const updateSeatedIds = (next: string[]) => {
    setSeatedIds(next);
    saveSeatedHeroIds(next);
    pushDmState({ seatedIds: next });
  };

  const toggleHeroSeated = (heroId: string) => {
    const current = seatedIds ?? seatedCharacters.map((c) => c.id);
    if (current.includes(heroId)) {
      updateSeatedIds(current.filter((id) => id !== heroId));
      setCombat((prev) => ({
        ...prev,
        combatants: prev.combatants.filter((c) => c.heroId !== heroId)
      }));
    } else {
      updateSeatedIds([...current, heroId]);
    }
  };

  const handleRemoveFromTable = (hero: CharacterSheet) => {
    const current = seatedIds ?? seatedCharacters.map((c) => c.id);
    updateSeatedIds(current.filter((id) => id !== hero.id));
    setCombat((prev) => ({
      ...prev,
      combatants: prev.combatants.filter((c) => c.heroId !== hero.id)
    }));
    pushTableLog('Стол Мастера', `${hero.name} убран со стола (сохранён в библиотеке «Герои»)`);
  };

  useEffect(() => {
    if (!pendingRest) return;
    const t = window.setTimeout(() => setPendingRest(null), 5000);
    return () => window.clearTimeout(t);
  }, [pendingRest]);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreMenuOpen]);

  const activeTurnHeroId = useMemo(() => {
    if (!combat.activeId) return null;
    const active = combat.combatants.find((c) => c.id === combat.activeId);
    return active?.heroId || null;
  }, [combat.activeId, combat.combatants]);

  if (!compendium) return null;

  const inspectedHero = characters.find((c) => c.id === inspectedHeroId) || null;
  const inspectedCombatant = combat.combatants.find((c) => c.id === inspectedMonsterCombatantId) || null;
  const inspectedMonsterTpl = inspectedCombatant?.monsterSlug
    ? allMonsters.find((m) => m.slug === inspectedCombatant.monsterSlug) || null
    : null;
  const npcCombatants = combat.combatants.filter((c) => !c.heroId);

  const advanceGameTime = (minutes: number) => {
    setSessionMeta((prev) => {
      const total = prev.minutesOfDay + minutes;
      const dayDelta = Math.floor(total / 1440);
      const nextMin = ((total % 1440) + 1440) % 1440;
      let nextTorch = prev.torchMinutesLeft;
      if (nextTorch !== null) {
        nextTorch = Math.max(0, nextTorch - minutes);
      }
      return {
        ...prev,
        day: prev.day + dayDelta,
        minutesOfDay: nextMin,
        torchMinutesLeft: nextTorch
      };
    });
  };

  const handleAddMonsterFromBestiary = (tpl: MonsterTemplate, count: number, initiative: number | null) => {
    const existingSame = combat.combatants.filter((c) => c.monsterSlug === tpl.slug).length;
    const baseColorIdx = combat.combatants.filter((c) => c.kind !== 'hero').length;
    const created: CombatantEntry[] = Array.from({ length: count }, (_, idx) => {
      const seq = existingSame + idx + 1;
      return {
        id: `mob_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
        kind: 'enemy',
        monsterSlug: tpl.slug,
        markerColor: MARKER_COLORS[(baseColorIdx + idx) % MARKER_COLORS.length].id,
        name: count > 1 || existingSame > 0 ? `${tpl.nameRu} #${seq}` : tpl.nameRu,
        initiative,
        ac: tpl.ac,
        maxHp: tpl.hp,
        currentHp: tpl.hp,
        conditions: [],
        concentrating: false,
        note: '',
        resistances: tpl.resistances ? [...tpl.resistances] : [],
        immunities: tpl.immunities ? [...tpl.immunities] : [],
        vulnerabilities: tpl.vulnerabilities ? [...tpl.vulnerabilities] : [],
        legendaryResUsed: 0,
        legendaryActUsed: 0,
        rechargeUsed: {}
      };
    });

    setCombat((prev) => {
      const merged = [...prev.combatants, ...created].sort((a, b) => (b.initiative ?? -999) - (a.initiative ?? -999));
      return {
        ...prev,
        combatants: merged,
        activeId: prev.activeId || merged[0]?.id || null
      };
    });
    pushTableLog(
      'Бестиарий',
      `добавлен ${count > 1 ? `${tpl.nameRu} ×${count}` : tpl.nameRu} (ПО ${tpl.cr}, КД ${tpl.ac}, ХП ${tpl.hp})`
    );
  };

  const handleLaunchEncounter = (preset: DmEncounterPreset) => {
    const monsterMap = new Map(allMonsters.map((m) => [m.slug, m]));
    const existingHeroIds = new Set(combat.combatants.filter((c) => c.heroId).map((c) => c.heroId));
    const addedHeroes: CombatantEntry[] = [];
    for (const hero of seatedCharacters) {
      if (existingHeroIds.has(hero.id)) continue;
      addedHeroes.push({
        id: `hero_${hero.id}`,
        kind: 'hero',
        heroId: hero.id,
        name: hero.name,
        initiative: null,
        ac: computeArmorClass(hero, compendium).total,
        maxHp: hero.maxHp,
        currentHp: hero.currentHp,
        conditions: [],
        concentrating: Boolean(hero.concentrationSpell),
        note: ''
      });
    }

    const addedMobs: CombatantEntry[] = [];
    let colorIdx = combat.combatants.filter((c) => c.kind !== 'hero').length;
    for (const item of preset.entries) {
      const tpl = monsterMap.get(item.monsterSlug);
      if (!tpl) continue;
      for (let i = 0; i < item.count; i++) {
        addedMobs.push({
          id: `scene_${Date.now()}_${colorIdx}_${Math.random().toString(36).slice(2, 5)}`,
          kind: 'enemy',
          monsterSlug: tpl.slug,
          markerColor: MARKER_COLORS[colorIdx % MARKER_COLORS.length].id,
          name: item.count > 1 ? `${tpl.nameRu} #${i + 1}` : tpl.nameRu,
          initiative: null,
          ac: tpl.ac,
          maxHp: tpl.hp,
          currentHp: tpl.hp,
          conditions: [],
          concentrating: false,
          note: '',
          resistances: tpl.resistances ? [...tpl.resistances] : [],
          immunities: tpl.immunities ? [...tpl.immunities] : [],
          vulnerabilities: tpl.vulnerabilities ? [...tpl.vulnerabilities] : [],
          legendaryResUsed: 0,
          legendaryActUsed: 0,
          rechargeUsed: {}
        });
        colorIdx++;
      }
    }

    setCombat((prev) => {
      const merged = [...prev.combatants, ...addedHeroes, ...addedMobs];
      return {
        ...prev,
        combatants: merged,
        activeId: prev.activeId || merged[0]?.id || null
      };
    });
    pushTableLog('Сцена', `запущена сцена «${preset.name}» (+${addedMobs.length} врагов)`);
  };

  const handleCreateCustomMonster = (monster: MonsterTemplate, addToCombatNow: boolean) => {
    const exists = customMonsters.some((m) => m.slug === monster.slug);
    const next = exists
      ? customMonsters.map((m) => (m.slug === monster.slug ? monster : m))
      : [monster, ...customMonsters];
    setCustomMonsters(next);
    saveCustomMonsters(next);
    pushDmState({ customMonsters: next });
    pushTableLog(
      'Бестиарий',
      `${exists ? 'обновлён' : 'создан'} свой монстр «${monster.nameRu}» (ПО ${monster.cr}, КД ${monster.ac}, ХП ${monster.hp})`
    );
    if (addToCombatNow) {
      const colorIdx = combat.combatants.filter((c) => c.kind !== 'hero').length;
      const entry: CombatantEntry = {
        id: `boss_${Date.now()}`,
        kind: 'enemy',
        monsterSlug: monster.slug,
        markerColor: MARKER_COLORS[colorIdx % MARKER_COLORS.length].id,
        name: monster.nameRu,
        initiative: null,
        ac: monster.ac,
        maxHp: monster.hp,
        currentHp: monster.hp,
        conditions: [],
        concentrating: false,
        note: '',
        resistances: monster.resistances ? [...monster.resistances] : [],
        immunities: monster.immunities ? [...monster.immunities] : [],
        vulnerabilities: monster.vulnerabilities ? [...monster.vulnerabilities] : [],
        legendaryResUsed: 0,
        legendaryActUsed: 0,
        rechargeUsed: {}
      };
      setCombat((prev) => ({
        ...prev,
        combatants: [...prev.combatants, entry],
        activeId: prev.activeId || entry.id
      }));
    }
  };

  const handleDeleteCustomMonster = (slug: string) => {
    const next = customMonsters.filter((m) => m.slug !== slug);
    setCustomMonsters(next);
    saveCustomMonsters(next);
    pushDmState({ customMonsters: next });
  };

  const handleDistributeReward = async (opts: {
    xpPerHero: number;
    gpPerHero: number;
    spPerHero: number;
    cpPerHero: number;
    clearDefeated: boolean;
  }) => {
    for (const hero of seatedCharacters) {
      await saveCharacter({
        ...hero,
        xp: (hero.xp || 0) + opts.xpPerHero,
        coins: {
          ...hero.coins,
          gp: hero.coins.gp + opts.gpPerHero,
          sp: hero.coins.sp + opts.spPerHero,
          cp: hero.coins.cp + opts.cpPerHero
        }
      });
    }
    if (opts.clearDefeated) {
      setCombat((prev) => {
        const next = prev.combatants.filter((c) => !(c.kind === 'enemy' && c.currentHp === 0));
        return {
          ...prev,
          combatants: next,
          activeId: next.some((c) => c.id === prev.activeId) ? prev.activeId : next[0]?.id || null
        };
      });
    }
    const parts = [
      opts.xpPerHero > 0 ? `+${opts.xpPerHero} XP` : '',
      opts.gpPerHero > 0 ? `+${opts.gpPerHero} ЗМ` : '',
      opts.spPerHero > 0 ? `+${opts.spPerHero} СМ` : '',
      opts.cpPerHero > 0 ? `+${opts.cpPerHero} ММ` : ''
    ].filter(Boolean);
    pushTableLog('Награда', `каждому герою выдано: ${parts.join(', ')}`);
  };

  const handleGiveItemToHero = async (heroId: string, itemName: string) => {
    const hero = seatedCharacters.find((c) => c.id === heroId);
    if (!hero) return;
    const nextInv = [
      ...hero.inventory,
      { id: `loot_${Date.now()}`, nameRu: itemName, qty: 1, weightLb: 0.5 }
    ];
    await saveCharacter({ ...hero, inventory: nextInv }, `получает лут «${itemName}»`);
  };

  const aoeVisual = resolveDamageVisual(aoeType);
  const aoeElemVars = aoeVisual
    ? ({ '--dmg-h': aoeVisual.hue, '--dmg-c-l': aoeVisual.cL, '--dmg-c-d': aoeVisual.cD } as React.CSSProperties)
    : undefined;
  const aoePanelWash = aoeKind === 'damage' ? resolveElementRowStyle(aoeType) : undefined;

  const handleHeroHpDelta = async (
    hero: CharacterSheet,
    amount: number,
    mode: 'damage' | 'heal' | 'temphp',
    damageType: DamageTypeId = 'bludgeoning'
  ) => {
    const abs = Math.abs(Math.floor(amount));
    if (abs <= 0) return;
    const res = applyDamageOrHeal(hero, abs, mode, damageType);
    const dtName = compendium.damageTypes.find((d) => d.id === damageType)?.nameRu.toLowerCase() || '';
    const logMsg =
      mode === 'damage'
        ? `получает ${res.effectiveAmount} урона${dtName ? ` (${dtName})` : ''}${res.modifierLabel ? ` [${res.modifierLabel}]` : ''} → ХП ${res.nextSheet.currentHp}/${res.nextSheet.maxHp}`
        : mode === 'heal'
          ? `восстанавливает ${res.effectiveAmount} ХП → ${res.nextSheet.currentHp}/${res.nextSheet.maxHp}`
          : `получает временные ХП → +${res.nextSheet.tempHp}`;

    await saveCharacter(res.nextSheet, logMsg);

    if (res.concentrationDc && hero.concentrationSpell) {
      pushConcentrationAlert({
        characterId: hero.id,
        characterName: hero.name,
        spellName: hero.concentrationSpell,
        dc: res.concentrationDc
      });
    }
  };

  const getTargetMode = (targetId: string, defaultMode: AoeTargetMode = 'full'): AoeTargetMode =>
    aoeTargets[targetId] ?? defaultMode;

  const cycleTargetMode = (targetId: string, defaultMode: AoeTargetMode = 'full') => {
    const cur = getTargetMode(targetId, defaultMode);
    const next: AoeTargetMode =
      aoeKind === 'heal'
        ? cur === 'full'
          ? 'none'
          : 'full'
        : cur === 'full'
          ? 'half'
          : cur === 'half'
            ? 'none'
            : 'full';
    setAoeTargets((prev) => ({ ...prev, [targetId]: next }));
  };

  const selectAoePreset = (preset: 'heroes' | 'enemies' | 'none') => {
    const next: Record<string, AoeTargetMode> = {};
    for (const h of seatedCharacters) {
      next[h.id] = preset === 'heroes' ? 'full' : 'none';
    }
    for (const npc of npcCombatants) {
      next[npc.id] = preset === 'enemies' ? 'full' : 'none';
    }
    setAoeTargets(next);
  };

  const handleApplyTargetedAoe = async () => {
    const baseAmt = Math.max(0, Math.floor(Number(aoeAmount) || 0));
    if (baseAmt <= 0) return;
    const dtName = compendium.damageTypes.find((d) => d.id === aoeType)?.nameRu.toLowerCase() || '';

    const affectedNames: string[] = [];

    // 1. Apply to Seated Party Heroes
    for (const hero of seatedCharacters) {
      const tMode = getTargetMode(hero.id, 'full');
      if (tMode === 'none') continue;
      const amt = tMode === 'half' ? Math.floor(baseAmt / 2) : baseAmt;
      if (amt <= 0) continue;

      const res = applyDamageOrHeal(hero, amt, aoeKind, aoeType);
      await saveCharacter(res.nextSheet);
      affectedNames.push(`${hero.name.split(' ')[0]} (${res.effectiveAmount})`);

      if (aoeKind === 'damage' && res.concentrationDc && hero.concentrationSpell) {
        pushConcentrationAlert({
          characterId: hero.id,
          characterName: hero.name,
          spellName: hero.concentrationSpell,
          dc: res.concentrationDc
        });
      }
    }

    // 2. Apply to Monsters / NPCs in Combat Tracker (auto-respects resistances/immunities/vulnerabilities!)
    if (npcCombatants.length > 0) {
      const updatedMap = new Map<string, CombatantEntry>();
      for (const npc of npcCombatants) {
        const tMode = getTargetMode(npc.id, 'none');
        if (tMode === 'none') continue;
        const amt = tMode === 'half' ? Math.floor(baseAmt / 2) : baseAmt;
        if (amt <= 0) continue;

        const res = applyCombatantDamage(npc, amt, aoeKind, aoeType);
        updatedMap.set(npc.id, res.nextEntry);
        affectedNames.push(`${npc.name} (${res.effectiveAmount}${res.modifierLabel ? ' ' + res.modifierLabel : ''})`);
      }
      if (updatedMap.size > 0) {
        setCombat((prev) => ({
          ...prev,
          combatants: prev.combatants.map((c) => updatedMap.get(c.id) || c)
        }));
      }
    }

    if (affectedNames.length > 0) {
      pushTableLog(
        'Стол Мастера',
        aoeKind === 'damage'
          ? `AoE ${baseAmt} (${dtName}): ${affectedNames.join(', ')}`
          : `массовое лечение +${baseAmt}: ${affectedNames.join(', ')}`
      );
    }
    setAoeOpen(false);
  };

  const handleStatblockUpdate = (id: string, patch: Partial<CombatantEntry>) => {
    setCombat((prev) => ({
      ...prev,
      combatants: prev.combatants.map((c) => (c.id === id ? { ...c, ...patch } : c))
    }));
  };

  const handleStatblockDamage = (
    entry: CombatantEntry,
    amount: number,
    mode: 'damage' | 'heal',
    dmgType: DamageTypeId
  ) => {
    const res = applyCombatantDamage(entry, amount, mode, dmgType);
    handleStatblockUpdate(entry.id, res.nextEntry);
    const dtName = compendium.damageTypes.find((d) => d.id === dmgType)?.nameRu.toLowerCase() || '';
    pushTableLog(
      entry.name,
      mode === 'damage'
        ? `получает ${res.effectiveAmount} урона (${dtName})${res.modifierLabel ? ` [${res.modifierLabel}]` : ''} → ХП ${res.nextEntry.currentHp}/${res.nextEntry.maxHp}`
        : `восстанавливает ${res.effectiveAmount} ХП → ${res.nextEntry.currentHp}/${res.nextEntry.maxHp}`
    );
  };

  const handleGroupRest = async (type: 'short' | 'long') => {
    for (const hero of seatedCharacters) {
      await saveCharacter(performRest(hero, type, compendium));
    }
    pushTableLog(
      'Группа',
      type === 'long'
        ? 'завершила длинный отдых (хиты, ячейки и способности восстановлены)'
        : 'провела короткий отдых (обновлены короткие ресурсы и потрачено по кости хитов)'
    );
    setPendingRest(null);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedCharacters(text, compendium);
      await importCharactersBatch(imported);
      const current = seatedIds ?? seatedCharacters.map((c) => c.id);
      const merged = Array.from(new Set([...current, ...imported.map((h) => h.id)]));
      updateSeatedIds(merged);
    } finally {
      e.target.value = '';
    }
  };

  const handleLoadDemoAndSeat = async () => {
    await loadDemoParty();
    const demoIds = ['demo_lyra', 'demo_torgrim', 'demo_kael', 'demo_vesper'];
    updateSeatedIds(demoIds);
  };

  const handleAddDmNote = (e: React.FormEvent) => {
    e.preventDefault();
    const text = dmNote.trim();
    if (!text) return;
    pushTableLog('Мастер', text);
    setDmNote('');
  };

  const handleCopyChronicleToNotes = () => {
    if (tableLog.length === 0) return;
    const { hhmm } = formatGameTime(sessionMeta.minutesOfDay);
    const lines = tableLog
      .slice(0, 30)
      .map((entry) => `[${entry.time}] ${entry.actor}: ${entry.message}`)
      .join('\n');
    const block = `\n\n--- Хроника (День ${sessionMeta.day}, ${hhmm}) ---\n${lines}`;
    const nextPages =
      notePages.length > 0
        ? notePages.map((p, idx) =>
            idx === 0 ? { ...p, body: (p.body ? p.body + block : block.trim()), updatedAt: Date.now() } : p
          )
        : [{ id: 'note_main', title: 'Текущая сессия', body: block.trim(), updatedAt: Date.now() }];
    handleChangeNotes(nextPages);
    setSessionModalOpen(false);
    setNotesDrawerOpen(true);
  };

  const renderLogPanel = () => {
    const { hhmm, periodRu } = formatGameTime(sessionMeta.minutesOfDay);
    return (
      <div className="space-y-4">
        {/* Enlarged Game Time & Torch Tracker */}
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between gap-3 tabular">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                День {sessionMeta.day} · {periodRu}
              </div>
              <div className="text-3xl font-extrabold text-[var(--fg-primary)] leading-tight mt-0.5">
                {hhmm}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setSessionMeta((prev) => ({
                  ...prev,
                  torchMinutesLeft: prev.torchMinutesLeft === null || prev.torchMinutesLeft === 0 ? 60 : null
                }))
              }
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer tabular ${
                sessionMeta.torchMinutesLeft === null
                  ? 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-muted)]'
                  : sessionMeta.torchMinutesLeft === 0
                    ? 'bg-[var(--status-danger-soft)] border-[var(--status-danger)] text-[var(--status-danger)]'
                    : 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
              }`}
            >
              <Icon name="flame" className="w-4 h-4 inline mr-1" />
              {sessionMeta.torchMinutesLeft === null
                ? 'Зажечь факел'
                : sessionMeta.torchMinutesLeft === 0
                  ? 'Факел погас!'
                  : `Факел: ${sessionMeta.torchMinutesLeft} мин`}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 tabular">
            <button
              type="button"
              onClick={() => advanceGameTime(10)}
              className="py-1.5 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
            >
              +10 мин
            </button>
            <button
              type="button"
              onClick={() => advanceGameTime(60)}
              className="py-1.5 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
            >
              +1 час
            </button>
            <button
              type="button"
              onClick={() => advanceGameTime(480)}
              className="py-1.5 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
            >
              +8 часов
            </button>
          </div>
        </div>

        {/* Table Event Log (Chronicle) */}
        <div className="pt-1 space-y-2.5">
          <form onSubmit={handleAddDmNote} className="flex items-center gap-1.5">
            <input
              type="text"
              value={dmNote}
              onChange={(e) => setDmNote(e.target.value)}
              placeholder="Добавить веху в хронику..."
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
            />
            <button
              type="submit"
              disabled={!dmNote.trim()}
              className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs shrink-0"
            >
              +
            </button>
          </form>

          <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
            <span className="font-semibold">Хроника событий ({tableLog.length})</span>
            <div className="inline-flex items-center gap-3">
              {tableLog.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyChronicleToNotes}
                  className="text-[var(--accent-bronze)] hover:underline font-semibold cursor-pointer"
                >
                  В Заметки →
                </button>
              )}
              <button
                type="button"
                onClick={clearTableLog}
                className="hover:text-[var(--status-danger)] cursor-pointer"
              >
                Очистить
              </button>
            </div>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] max-h-[320px] overflow-y-auto pr-0.5 text-xs">
            {tableLog.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--fg-muted)]">
                Сюда автоматически пишутся урон, лечение, отдых, награды и ручные заметки.
              </div>
            ) : (
              tableLog.map((entry) => (
                <div key={entry.id} className="py-2 leading-snug">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold text-[var(--fg-primary)] truncate">{entry.actor}</span>
                    <span className="text-[11px] text-[var(--fg-muted)] tabular shrink-0">{entry.time}</span>
                  </div>
                  <p className="text-xs text-[var(--fg-secondary)] mt-0.5 break-words">{entry.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  const gameTimeDisplay = formatGameTime(sessionMeta.minutesOfDay);

  return (
    <div className="w-full max-w-[1800px] mx-auto px-2 sm:px-4 pt-5 pb-20">
      <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />

      {/* DM ROOM HEADER (Zero duplicate buttons: Bestiary & Scenes live in Combat Bar only!) */}
      <header className="pb-4 border-b border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--fg-primary)] leading-tight">
            Стол Мастера
          </h1>
          <button
            type="button"
            onClick={() => setRoomModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)] hover:text-[var(--accent-bronze)] underline underline-offset-4 cursor-pointer"
          >
            <span
              aria-hidden="true"
              className={`w-2 h-2 rounded-full ${
                roomStatus === 'connected'
                  ? 'bg-[var(--status-hp)]'
                  : roomStatus === 'reconnecting' || roomStatus === 'connecting'
                    ? 'bg-[var(--status-warn)]'
                    : 'bg-[var(--fg-muted)]/60'
              }`}
            />
            {roomCode
              ? `Комната ${roomCode} · ${Math.max(1, roomMembers.filter((m) => Date.now() - (m.lastSeen || 0) < 90_000).length)} в сети (QR и ссылка)`
              : 'Онлайн-комната и QR-код'}
          </button>
        </div>

        {/* Calm Header Actions: Roster + Notes Drawer + DM Screen + Live Session Clock + "Ещё ▾" */}
        <div className="flex flex-wrap items-center gap-2">
          {characters.length > 0 && (
            <button
              type="button"
              onClick={() => setRosterModalOpen(true)}
              className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
            >
              <Icon name="users" className="w-3.5 h-3.5" />
              Состав ({seatedCharacters.length}/{characters.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setNotesDrawerOpen((v) => !v)}
            title="Заметки и заготовки кампании (клавиша Z)"
            className={`btn-chamfer btn-chamfer-sm text-xs ${notesDrawerOpen ? 'btn-chamfer-primary' : ''}`}
          >
            <Icon name="book" className="w-3.5 h-3.5" />
            Заметки ({notePages.length})
          </button>
          <button
            type="button"
            onClick={() => setScreenModalOpen(true)}
            className="btn-chamfer btn-chamfer-sm text-xs"
          >
            Шпаргалка
          </button>
          <button
            type="button"
            onClick={() => setSessionModalOpen(true)}
            className="btn-chamfer text-sm font-extrabold tabular px-3.5"
            title="Время суток, факел и хроника стола"
          >
            <Icon name="flame" className="w-4 h-4 text-[var(--accent-bronze)]" />
            <span>{gameTimeDisplay.hhmm}</span>
            <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Д{sessionMeta.day}</span>
            {sessionMeta.torchMinutesLeft !== null && (
              <span className="text-xs font-bold text-[var(--status-warn)]">· {sessionMeta.torchMinutesLeft}м</span>
            )}
          </button>

          {/* Compact Dropdown for Rest / Import / Panel Toggle */}
          <div ref={moreMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreMenuOpen((v) => !v)}
              className="btn-chamfer btn-chamfer-sm text-xs"
            >
              Ещё ▾
            </button>

            {moreMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-1.5 z-40 shadow-lg space-y-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setEncounterModalOpen(true);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] flex items-center gap-2 text-left text-[var(--fg-primary)] cursor-pointer"
                >
                  <Icon name="sword" className="w-3.5 h-3.5 text-[var(--accent-bronze)]" />
                  <span>Подготовить сцены боя</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setBestiaryModalOpen(true);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] flex items-center gap-2 text-left text-[var(--fg-primary)] cursor-pointer"
                >
                  <Icon name="book" className="w-3.5 h-3.5 text-[var(--accent-bronze)]" />
                  <span>Бестиарий (монстры)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setRewardInitialTab('treasure');
                    setRewardModalOpen(true);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] flex items-center gap-2 text-left text-[var(--fg-primary)] cursor-pointer"
                >
                  <Icon name="spark" className="w-3.5 h-3.5 text-[var(--accent-bronze)]" />
                  <span>Калькулятор сокровищ 5e</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    fileRef.current?.click();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] flex items-center gap-2 text-left text-[var(--fg-primary)] cursor-pointer"
                >
                  <Icon name="upload" className="w-3.5 h-3.5 text-[var(--accent-bronze)]" />
                  <span>Импорт героя (.json)</span>
                </button>

                <div className="border-t border-[var(--border-subtle)] my-1" />

                {pendingRest === 'short' ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleGroupRest('short');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-bold text-left cursor-pointer"
                  >
                    ✓ Подтвердить короткий отдых
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={seatedCharacters.length === 0}
                    onClick={() => setPendingRest('short')}
                    className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] flex items-center gap-2 text-left text-[var(--fg-primary)] disabled:opacity-40 cursor-pointer"
                  >
                    <Icon name="camp" className="w-3.5 h-3.5 text-[var(--accent-bronze)]" />
                    <span>Короткий отдых группе</span>
                  </button>
                )}

                {pendingRest === 'long' ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleGroupRest('long');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--status-hp-soft)] text-[var(--status-hp)] font-bold text-left cursor-pointer"
                  >
                    ✓ Подтвердить длинный отдых
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={seatedCharacters.length === 0}
                    onClick={() => setPendingRest('long')}
                    className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] flex items-center gap-2 text-left text-[var(--fg-primary)] disabled:opacity-40 cursor-pointer"
                  >
                    <Icon name="moon" className="w-3.5 h-3.5 text-[var(--accent-bronze)]" />
                    <span>Длинный отдых группе</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* CLEAN 1-ROW TACTICAL COMMAND BAR (Tools expand only on demand!) */}
      <section className="mt-4 mb-4 py-2.5 px-4 dm-card-oct space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: 5 Synchronized Party Views */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['overview', 'Сводка', 'users'],
                ['stats', 'Статы', 'shield'],
                ['inventory', 'Рюкзак', 'pack'],
                ['lore', 'Умения', 'book'],
                ['spells', 'Бой и магия', 'spark']
              ] as const
            ).map(([mode, label, iconName]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPartyViewMode(mode)}
                className={`btn-chamfer btn-chamfer-sm text-xs ${
                  partyViewMode === mode ? 'btn-chamfer-primary' : ''
                }`}
              >
                <Icon name={iconName} className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}

            <div
              role="group"
              aria-label="Колонок в ряду"
              title="Количество карточек героев в ряду"
              className="hidden md:inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 ml-1"
            >
              {(['auto', 2, 3, 4] as const).map((colOpt) => {
                const active = gridColsPref === colOpt;
                return (
                  <button
                    key={String(colOpt)}
                    type="button"
                    onClick={() => handleSetGridCols(colOpt)}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-semibold tabular cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                    }`}
                  >
                    {colOpt === 'auto' ? 'Авто' : colOpt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: 4 Clean On-Demand Tool Toggles (including collapsible Combat Tracker) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCombatRibbonOpen((v) => !v)}
              title={combatRibbonOpen ? 'Скрыть панель трекера боя' : 'Открыть трекер боя, бестиарий и сцены'}
              className={`btn-chamfer btn-chamfer-sm text-xs ${
                combatRibbonOpen || combat.combatants.length > 0 ? 'btn-chamfer-primary' : ''
              }`}
            >
              <Icon name="sword" className="w-3.5 h-3.5" />
              {combat.combatants.length > 0 ? `Бой · Р${combat.round}` : 'Начать бой'}
            </button>

            <button
              type="button"
              onClick={() => {
                setPassiveOpen((v) => {
                  const next = !v;
                  if (next && passiveSkill === 'none') setPassiveSkill('perception');
                  if (!next) setPassiveSkill('none');
                  return next;
                });
              }}
              className={`btn-chamfer btn-chamfer-sm text-xs ${
                passiveOpen || passiveSkill !== 'none' ? 'btn-chamfer-primary' : ''
              }`}
            >
              <Icon name="eye" className="w-3.5 h-3.5" />
              Пассивные{passiveSkill !== 'none' ? ` · Сл ${passiveDc}` : ''}
            </button>

            <button
              type="button"
              onClick={() => {
                setSavesOpen((v) => {
                  const next = !v;
                  if (!next) setCheckSaveAbility('none');
                  return next;
                });
              }}
              className={`btn-chamfer btn-chamfer-sm text-xs ${
                savesOpen || checkSaveAbility !== 'none' ? 'btn-chamfer-primary' : ''
              }`}
            >
              <Icon name="shield" className="w-3.5 h-3.5" />
              Спасброски{checkSaveAbility !== 'none' ? ` · ${ABILITIES.find((a) => a.key === checkSaveAbility)?.shortRu}` : ''}
            </button>

            <button
              type="button"
              disabled={seatedCharacters.length === 0 && npcCombatants.length === 0}
              onClick={() => setAoeOpen((v) => !v)}
              style={aoeOpen && aoeKind === 'damage' ? aoeElemVars : undefined}
              className={`btn-chamfer btn-chamfer-sm text-xs ${
                aoeOpen ? (aoeKind === 'damage' ? 'btn-chamfer-elem' : 'btn-chamfer-success') : ''
              }`}
            >
              {aoeKind === 'damage' ? (
                <DamageTypeIcon type={aoeType} tinted={false} className="w-3.5 h-3.5" />
              ) : (
                <Icon name="heart" className="w-3.5 h-3.5" />
              )}
              AoE / Хил
            </button>
          </div>
        </div>

        {/* Expandable Passive Skills Bar (Only shown when toggled!) */}
        {passiveOpen && (
          <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[var(--fg-secondary)]">Пассивные навыки:</span>
            <div className="inline-flex max-w-full overflow-x-auto p-0.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs">
              {(
                [
                  ['none', 'Выкл'],
                  ['perception', 'Внимательность'],
                  ['insight', 'Проницательность'],
                  ['investigation', 'Расследование'],
                  ['stealth', 'Скрытность']
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPassiveSkill(key)}
                  className={`px-2.5 py-0.5 rounded-lg font-medium whitespace-nowrap cursor-pointer ${
                    passiveSkill === key
                      ? 'bg-[var(--bg-elevated)] text-[var(--accent-bronze)] border border-[var(--border-strong)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {passiveSkill !== 'none' && (
              <div className="inline-flex items-center gap-2 text-xs tabular">
                <span className="text-[var(--fg-muted)]">Сл</span>
                <input
                  type="range"
                  min={8}
                  max={24}
                  value={passiveDc}
                  onChange={(e) => setPassiveDc(Number(e.target.value))}
                  aria-label="Сложность пассивной проверки"
                  className="w-24"
                />
                <span className="w-5 font-extrabold text-[var(--fg-primary)]">{passiveDc}</span>
              </div>
            )}
          </div>
        )}

        {/* Expandable Group Saving Throw Bar (Only shown when toggled!) */}
        {savesOpen && (
          <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-[var(--fg-secondary)]">Подсветить спасброски отряда:</span>
            <div className="inline-flex max-w-full overflow-x-auto p-0.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs">
              <button
                type="button"
                onClick={() => setCheckSaveAbility('none')}
                className={`px-2.5 py-0.5 rounded-lg font-medium cursor-pointer ${
                  checkSaveAbility === 'none'
                    ? 'bg-[var(--bg-elevated)] text-[var(--accent-bronze)] border border-[var(--border-strong)]'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                }`}
              >
                Выкл
              </button>
              {ABILITIES.map((ab) => (
                <button
                  key={ab.key}
                  type="button"
                  onClick={() => setCheckSaveAbility(ab.key)}
                  className={`px-2.5 py-0.5 rounded-lg font-medium cursor-pointer ${
                    checkSaveAbility === ab.key
                      ? 'bg-[var(--bg-elevated)] text-[var(--accent-bronze)] border border-[var(--border-strong)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  {ab.shortRu}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Expandable Targeted AoE / Mass Heal Panel (Heroes + Monsters, Elemental Color Wash) */}
        {aoeOpen && (seatedCharacters.length > 0 || npcCombatants.length > 0) && (
          <div
            style={aoePanelWash}
            className={`pt-3 mt-1 border-t border-[var(--border-subtle)] space-y-2.5 rounded-xl px-3 pb-3 ${
              aoePanelWash ? 'elem-row-grad' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex p-0.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs">
                  <button
                    type="button"
                    onClick={() => setAoeKind('damage')}
                    style={aoeKind === 'damage' ? aoeElemVars : undefined}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                      aoeKind === 'damage'
                        ? 'elem-tint-pill border'
                        : 'text-[var(--fg-muted)]'
                    }`}
                  >
                    Урон AoE
                  </button>
                  <button
                    type="button"
                    onClick={() => setAoeKind('heal')}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                      aoeKind === 'heal'
                        ? 'bg-[var(--status-hp-soft)] text-[var(--status-hp)]'
                        : 'text-[var(--fg-muted)]'
                    }`}
                  >
                    Масс. лечение
                  </button>
                </div>

                <input
                  type="number"
                  min={1}
                  max={300}
                  value={aoeAmount}
                  onChange={(e) => setAoeAmount(e.target.value)}
                  aria-label="Значение массового воздействия"
                  className="w-16 px-2.5 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-extrabold tabular"
                />

                {aoeKind === 'damage' && (
                  <div className="inline-flex items-center gap-1.5">
                    <DamageTypeIcon type={aoeType} className="w-4 h-4" />
                    <select
                      value={aoeType}
                      onChange={(e) => setAoeType(e.target.value as DamageTypeId)}
                      aria-label="Тип массового урона"
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--fg-primary)]"
                    >
                      {compendium.damageTypes.map((dt) => (
                        <option key={dt.id} value={dt.id}>
                          {dt.nameRu}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="inline-flex items-center gap-1 text-[11px] pl-1">
                  <button
                    type="button"
                    onClick={() => selectAoePreset('heroes')}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--fg-secondary)] cursor-pointer"
                  >
                    Все герои
                  </button>
                  {npcCombatants.length > 0 && (
                    <button
                      type="button"
                      onClick={() => selectAoePreset('enemies')}
                      className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--fg-secondary)] cursor-pointer"
                    >
                      Все враги
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => selectAoePreset('none')}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--fg-muted)] cursor-pointer"
                  >
                    Снять
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleApplyTargetedAoe}
                style={aoeKind === 'damage' ? aoeElemVars : undefined}
                className={`btn-chamfer btn-chamfer-sm text-xs ${
                  aoeKind === 'damage' ? 'btn-chamfer-elem' : 'btn-chamfer-success'
                }`}
              >
                {aoeKind === 'damage' && <DamageTypeIcon type={aoeType} tinted={false} className="w-3.5 h-3.5" />}
                Применить к выбранным
              </button>
            </div>

            {/* Per-Hero Target Selector (Полный / ½ Спас / Мимо) */}
            {seatedCharacters.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Герои:</span>
                {seatedCharacters.map((hero) => {
                  const mode = getTargetMode(hero.id, 'full');
                  const modeLabel =
                    mode === 'full' ? (aoeKind === 'damage' ? 'Полный' : 'Хил') : mode === 'half' ? '½ Спас' : 'Мимо';
                  return (
                    <button
                      key={hero.id}
                      type="button"
                      onClick={() => cycleTargetMode(hero.id, 'full')}
                      style={mode === 'full' && aoeKind === 'damage' ? aoeElemVars : undefined}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                        mode === 'full'
                          ? aoeKind === 'damage'
                            ? 'elem-tint-pill'
                            : 'bg-[var(--status-hp-soft)] border-[var(--status-hp)] text-[var(--status-hp)]'
                          : mode === 'half'
                            ? 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-muted)] line-through'
                      }`}
                    >
                      <span>{hero.name.split(' ')[0]}</span>
                      <span className="text-[10px] opacity-85">· {modeLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Per-Monster / NPC Target Selector (with Color Ring Dots!) */}
            {npcCombatants.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs pt-1 border-t border-[var(--border-subtle)]/60">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)]">Враги / NPC:</span>
                {npcCombatants.map((npc) => {
                  const mode = getTargetMode(npc.id, 'none');
                  const modeLabel =
                    mode === 'full' ? (aoeKind === 'damage' ? 'Полный' : 'Хил') : mode === 'half' ? '½ Спас' : 'Мимо';
                  const marker = MARKER_COLORS.find((m) => m.id === npc.markerColor);
                  return (
                    <button
                      key={npc.id}
                      type="button"
                      onClick={() => cycleTargetMode(npc.id, 'none')}
                      style={mode === 'full' && aoeKind === 'damage' ? aoeElemVars : undefined}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                        mode === 'full'
                          ? aoeKind === 'damage'
                            ? 'elem-tint-pill'
                            : 'bg-[var(--status-hp-soft)] border-[var(--status-hp)] text-[var(--status-hp)]'
                          : mode === 'half'
                            ? 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-muted)] line-through'
                      }`}
                    >
                      {marker && (
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: marker.hex }}
                        />
                      )}
                      <span>{npc.name}</span>
                      <span className="text-[10px] opacity-85">· {modeLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ACTIVE CONCENTRATION SAVE ALERTS */}
      {concentrationAlerts.length > 0 && (
        <div className="mb-5 space-y-2">
          {concentrationAlerts.map((al) => (
            <div
              key={al.characterId}
              className="py-2.5 px-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--status-warn)] flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <Icon name="focus" className="w-4 h-4 text-[var(--status-warn)] shrink-0" />
                <span>
                  <strong>{al.characterName}</strong> концентрируется на «{al.spellName}» — нужен спасбросок ТЕЛ{' '}
                  <strong className="tabular">Сл {al.dc}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => dismissConcentrationAlert(al.characterId, true)}
                  className="btn-chamfer btn-chamfer-danger btn-chamfer-sm text-xs"
                >
                  Сбросить
                </button>
                <button
                  type="button"
                  onClick={() => dismissConcentrationAlert(al.characterId, false)}
                  className="btn-chamfer btn-chamfer-sm text-xs"
                >
                  Удержал
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* HORIZONTAL TURN-ORDER / INITIATIVE RIBBON (Only shown during combat or when toggled!) */}
      {combatRibbonOpen && (
        <section className="mb-6 py-3 px-4 dm-card-oct">
          <DmCombatTracker
            combat={combat}
            setCombat={setCombat}
            characters={seatedCharacters}
            compendium={compendium}
            monsters={allMonsters}
            onInspectMonster={setInspectedMonsterCombatantId}
            onNextTurn={handleNextTurn}
            onOpenBestiary={() => setBestiaryModalOpen(true)}
            onOpenEncounters={() => setEncounterModalOpen(true)}
            onOpenReward={() => {
              setRewardInitialTab('xp');
              setRewardModalOpen(true);
            }}
            onLog={pushTableLog}
          />
        </section>
      )}

      <div className="w-full">
        {seatedCharacters.length === 0 ? (
          <section className="dm-card-oct p-10 text-center max-w-2xl mx-auto">
            <h2 className="font-display text-2xl font-semibold text-[var(--fg-primary)]">
              {characters.length > 0 ? 'Никто не посажен за стол' : 'За столом пока пусто'}
            </h2>
            <p className="mt-2 text-sm text-[var(--fg-secondary)]">
              {characters.length > 0
                ? `В библиотеке есть героев: ${characters.length}. Нажми «Состав», чтобы выбрать нужную партию.`
                : 'Загрузи демонстрационный отряд из 4 героев 5-го уровня, чтобы проверить карточки отряда, трекер боя и Бестиарий, либо импортируй JSON своих игроков.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {characters.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setRosterModalOpen(true)}
                  className="btn-chamfer btn-chamfer-primary text-xs"
                >
                  Выбрать состав стола ({characters.length})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLoadDemoAndSeat}
                  className="btn-chamfer btn-chamfer-primary text-xs"
                >
                  Загрузить демо-отряд (4 героя)
                </button>
              )}
              <button
                type="button"
                onClick={startNewWizard}
                className="btn-chamfer text-xs"
              >
                Создать героя
              </button>
            </div>
          </section>
        ) : (
          <div className={partyGridClass}>
            {seatedCharacters.map((hero) => (
              <DmPartyCard
                key={hero.id}
                hero={hero}
                compendium={compendium}
                spells={spells}
                viewMode={partyViewMode}
                passiveSkill={passiveSkill}
                passiveDc={passiveDc}
                checkSaveAbility={checkSaveAbility}
                isActiveTurn={activeTurnHeroId === hero.id}
                onRemoveFromTable={handleRemoveFromTable}
                onHeroHpDelta={handleHeroHpDelta}
                onSaveHero={saveCharacter}
                onOpenSheet={openCharacterSheet}
                onInspectSpell={setInspectedSpell}
              />
            ))}
          </div>
        )}
      </div>

      {/* DM REFERENCE SCREEN MODAL */}
      <ModalDialog
        open={screenModalOpen}
        onClose={() => setScreenModalOpen(false)}
        title="Шпаргалка Мастера (5e 2014)"
        subtitle="Статусы, сложности (Сл), укрытия, действия в бою и истощение"
      >
        <DmReferenceScreen compendium={compendium} />
      </ModalDialog>

      {/* SESSION TIME, TORCH & CHRONICLE MODAL */}
      <ModalDialog
        open={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        title="Время, факел и хроника"
        subtitle={`День ${sessionMeta.day} · ${gameTimeDisplay.hhmm} (${gameTimeDisplay.periodRu})`}
      >
        {renderLogPanel()}
      </ModalDialog>

      {/* QUICK SPELL DESCRIPTION MODAL */}
      <ModalDialog
        open={Boolean(inspectedSpell)}
        onClose={() => setInspectedSpell(null)}
        title={inspectedSpell?.nameRu || ''}
        subtitle={
          inspectedSpell
            ? `${inspectedSpell.level === 0 ? 'Заговор' : `${inspectedSpell.level} круг`} · ${inspectedSpell.schoolRu}${inspectedSpell.concentration ? ' · Концентрация' : ''}${inspectedSpell.ritual ? ' · Ритуал' : ''}`
            : ''
        }
      >
        {inspectedSpell && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <span className="text-[var(--fg-muted)]">Время: </span>
                <strong className="text-[var(--fg-primary)]">{inspectedSpell.castingTime}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Дистанция: </span>
                <strong className="text-[var(--fg-primary)]">{inspectedSpell.range}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Длительность: </span>
                <strong className="text-[var(--fg-primary)]">{inspectedSpell.duration}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Компоненты: </span>
                <strong className="text-[var(--fg-primary)]">{inspectedSpell.components.join(', ')}</strong>
              </div>
            </div>

            {inspectedSpell.damageFormula && (
              <div className="flex items-center gap-2">
                <DamageTypeIcon type={resolveSpellDamageType(inspectedSpell)} className="w-4 h-4" />
                <span className="font-bold text-[var(--fg-primary)] tabular">{inspectedSpell.damageFormula}</span>
                {inspectedSpell.saveAbility && (
                  <span className="text-[var(--fg-muted)]">· Спасбросок: {inspectedSpell.saveAbility}</span>
                )}
              </div>
            )}

            <p className="text-[var(--fg-secondary)] leading-relaxed whitespace-pre-line">
              {inspectedSpell.description}
            </p>
          </div>
        )}
      </ModalDialog>

      {/* QUICK CHARACTER & BACKPACK INSPECTOR MODAL (Zero nested cards) */}
      <ModalDialog
        open={Boolean(inspectedHero)}
        onClose={() => setInspectedHeroId(null)}
        title={inspectedHero?.name || ''}
        subtitle={
          inspectedHero
            ? `Игрок: ${inspectedHero.playerName} · Кошель: ${inspectedHero.coins.gp} ЗМ · Скорость ${inspectedHero.speed} фт${inspectedHero.darkvision ? ` · ТЗ ${inspectedHero.darkvision} фт` : ''}`
            : ''
        }
      >
        {inspectedHero && (
          <div className="space-y-5 text-xs">
            {/* 6 Abilities & Saves */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 tabular pb-4 border-b border-[var(--border-subtle)]">
              {ABILITIES.map((a) => {
                const sc = inspectedHero.abilities[a.key];
                const mod = abilityMod(sc);
                const saveProf = inspectedHero.savingThrowProficiencies.includes(a.key);
                const saveVal = mod + (saveProf ? proficiencyBonus(inspectedHero.level) : 0);
                return (
                  <div key={a.key} className="py-1.5 px-2 rounded-lg bg-[var(--bg-elevated)]/60 text-left">
                    <div className="text-[10px] font-bold text-[var(--fg-muted)]">{a.shortRu}</div>
                    <div className="text-sm font-extrabold text-[var(--fg-primary)] mt-0.5">
                      {sc} <span className="text-xs font-semibold text-[var(--fg-secondary)]">({formatSigned(mod)})</span>
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        saveProf ? 'font-bold text-[var(--accent-bronze)]' : 'text-[var(--fg-muted)]'
                      }`}
                    >
                      Спас {formatSigned(saveVal)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Conditions + Resistances */}
            {(inspectedHero.conditions.length > 0 ||
              inspectedHero.resistances.length > 0 ||
              inspectedHero.immunities.length > 0 ||
              inspectedHero.vulnerabilities.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 pb-4 border-b border-[var(--border-subtle)]">
                {inspectedHero.conditions.map((slug) => {
                  const cDef = compendium.conditions.find((c) => c.slug === slug);
                  return (
                    <span
                      key={slug}
                      style={resolveConditionStyle(slug)}
                      className="status-pennant status-pennant-cond !text-[11px]"
                    >
                      {cDef?.nameRu || slug}
                    </span>
                  );
                })}
                {inspectedHero.resistances.map((r) => (
                  <DamageRuneBadge
                    key={`mr_${r}`}
                    type={r}
                    label={`Сопр: ${compendium.damageTypes.find((d) => d.id === r)?.nameRu || r}`}
                  />
                ))}
                {inspectedHero.immunities.map((r) => (
                  <DamageRuneBadge
                    key={`mi_${r}`}
                    type={r}
                    label={`Имм: ${compendium.damageTypes.find((d) => d.id === r)?.nameRu || r}`}
                  />
                ))}
                {inspectedHero.vulnerabilities.map((r) => (
                  <DamageRuneBadge
                    key={`mv_${r}`}
                    type={r}
                    label={`Уязв: ${compendium.damageTypes.find((d) => d.id === r)?.nameRu || r}`}
                  />
                ))}
              </div>
            )}

            {/* Attacks */}
            <div>
              <h3 className="font-semibold uppercase tracking-wider text-[11px] text-[var(--fg-muted)] mb-2">Атаки</h3>
              <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {inspectedHero.attacks.map((atk) => {
                  const mod = abilityMod(inspectedHero.abilities[atk.ability]) + atk.magicBonus;
                  const hit = mod + (atk.proficient ? proficiencyBonus(inspectedHero.level) : 0);
                  const elemStyle = resolveElementRowStyle(atk.damageType);
                  return (
                    <div
                      key={atk.id}
                      style={elemStyle}
                      className={`py-2 px-2 flex items-center justify-between gap-2 tabular ${
                        elemStyle ? 'elem-row-grad' : ''
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg-primary)]">
                        <DamageTypeIcon type={atk.damageType} className="w-3.5 h-3.5" />
                        <span>{atk.nameRu}</span>
                      </span>
                      <span className="font-bold text-[var(--accent-bronze)]">
                        {formatSigned(hit)} · {atk.damageDice}
                        {mod !== 0 ? formatSigned(mod) : ''} {atk.damageType}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Backpack */}
            <div>
              <h3 className="font-semibold uppercase tracking-wider text-[11px] text-[var(--fg-muted)] mb-2">
                Рюкзак ({inspectedHero.inventory.length})
              </h3>
              <div className="max-h-44 overflow-y-auto divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {inspectedHero.inventory.map((it) => {
                  const potionKind = detectPotionKind(it.nameRu);
                  return (
                    <div key={it.id} className="py-1.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        {potionKind && <PotionGlyph kind={potionKind} className="w-5 h-5" />}
                        <span className="truncate">{it.nameRu}</span>
                      </span>
                      <span className="tabular font-semibold text-[var(--fg-muted)] shrink-0">×{it.qty}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Background, Alignment, Speed, Vision & Personality / Backstory */}
            <div className="pb-4 border-b border-[var(--border-subtle)] space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-md bg-[var(--accent-bronze-soft)] border border-[var(--accent-bronze)]/50 text-[var(--accent-bronze)] font-bold">
                  {compendium.backgrounds.find((b) => b.slug === inspectedHero.backgroundSlug)?.nameRu ||
                    inspectedHero.backgroundSlug}
                </span>
                {ALIGNMENTS_3X3.find((a) => a.code === inspectedHero.alignment) && (
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--fg-secondary)] font-semibold">
                    {ALIGNMENTS_3X3.find((a) => a.code === inspectedHero.alignment)?.nameRu}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--fg-primary)] font-semibold tabular">
                  Скорость {inspectedHero.speed} фт
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--fg-primary)] font-semibold tabular">
                  {inspectedHero.darkvision > 0 ? `Тёмное зрение ${inspectedHero.darkvision} фт` : 'Обычное зрение'}
                </span>
              </div>

              {(inspectedHero.notes?.personality ||
                inspectedHero.notes?.ideals ||
                inspectedHero.notes?.bonds ||
                inspectedHero.notes?.flaws ||
                inspectedHero.notes?.backstory) && (
                <div className="space-y-1.5 pt-1 text-xs text-[var(--fg-secondary)] leading-relaxed">
                  {inspectedHero.notes?.personality && (
                    <p>
                      <strong className="text-[var(--fg-primary)]">Характер: </strong>
                      {inspectedHero.notes.personality}
                    </p>
                  )}
                  {inspectedHero.notes?.ideals && (
                    <p>
                      <strong className="text-[var(--fg-primary)]">Идеалы: </strong>
                      {inspectedHero.notes.ideals}
                    </p>
                  )}
                  {inspectedHero.notes?.bonds && (
                    <p>
                      <strong className="text-[var(--fg-primary)]">Привязанности: </strong>
                      {inspectedHero.notes.bonds}
                    </p>
                  )}
                  {inspectedHero.notes?.flaws && (
                    <p>
                      <strong className="text-[var(--fg-primary)]">Слабости: </strong>
                      {inspectedHero.notes.flaws}
                    </p>
                  )}
                  {inspectedHero.notes?.backstory && (
                    <p className="pt-1 whitespace-pre-line">
                      <strong className="text-[var(--fg-primary)]">Предыстория: </strong>
                      {inspectedHero.notes.backstory}
                    </p>
                  )}
                </div>
              )}

              {inspectedHero.languages.length > 0 && (
                <p className="text-[11px] text-[var(--fg-muted)]">
                  <strong className="text-[var(--fg-secondary)]">Языки: </strong>
                  {inspectedHero.languages.join(', ')}
                </p>
              )}
            </div>

            {inspectedHero.notes?.sessionNotes && (
              <div>
                <h3 className="font-semibold uppercase tracking-wider text-[11px] text-[var(--fg-muted)] mb-1">
                  Заметки сессии
                </h3>
                <p className="text-[var(--fg-secondary)] leading-relaxed">{inspectedHero.notes.sessionNotes}</p>
              </div>
            )}
          </div>
        )}
      </ModalDialog>

      {/* ROSTER PICKER MODAL (Choose which library heroes sit at this DM Table) */}
      <ModalDialog
        open={rosterModalOpen}
        onClose={() => setRosterModalOpen(false)}
        title="Состав Стола Мастера"
        subtitle={`Выбери героев из библиотеки для текущей партии (выбрано: ${seatedCharacters.length} из ${characters.length})`}
      >
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => updateSeatedIds(characters.slice(0, 4).map((c) => c.id))}
              className="btn-chamfer btn-chamfer-sm text-xs"
            >
              Первые 4
            </button>
            <button
              type="button"
              onClick={() => updateSeatedIds(characters.map((c) => c.id))}
              className="btn-chamfer btn-chamfer-sm text-xs"
            >
              Выбрать всех
            </button>
            <button
              type="button"
              onClick={() => {
                updateSeatedIds([]);
                setCombat((prev) => ({
                  ...prev,
                  combatants: prev.combatants.filter((c) => !c.heroId)
                }));
              }}
              className="btn-chamfer btn-chamfer-danger btn-chamfer-sm text-xs"
            >
              Очистить стол
            </button>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] max-h-[380px] overflow-y-auto pr-0.5">
            {characters.map((hero) => {
              const isSeated = seatedCharacters.some((s) => s.id === hero.id);
              const cls = compendium.classes.find((c) => c.slug === hero.classSlug);
              const race = compendium.races.find((r) => r.slug === hero.raceSlug);
              return (
                <label
                  key={hero.id}
                  className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[var(--bg-elevated)]/40 px-2 rounded-lg"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={isSeated}
                      onChange={() => toggleHeroSeated(hero.id)}
                      className="w-4 h-4 accent-[var(--accent-bronze)] shrink-0"
                    />
                    <PortraitCrest
                      crest={hero.portraitCrest}
                      portraitDataUrl={hero.portraitDataUrl}
                      alt={hero.name}
                      className="w-9 h-9"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--fg-primary)] truncate">{hero.name}</div>
                      <div className="text-[11px] text-[var(--fg-muted)] truncate">
                        {race?.nameRu || hero.raceSlug} · {cls?.nameRu || hero.classSlug} {hero.level} · Игрок: {hero.playerName || '—'}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                      isSeated
                        ? 'bg-[var(--status-hp-soft)] text-[var(--status-hp)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--fg-muted)]'
                    }`}
                  >
                    {isSeated ? 'За столом' : 'В запасе'}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setRosterModalOpen(false)}
              className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
            >
              Готово
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* MONSTER STATBLOCK MODAL */}
      <DmMonsterStatblockModal
        entry={inspectedCombatant}
        template={inspectedMonsterTpl}
        compendium={compendium}
        onClose={() => setInspectedMonsterCombatantId(null)}
        onUpdateCombatant={handleStatblockUpdate}
        onApplyDamage={handleStatblockDamage}
      />

      {/* STANDALONE BESTIARY CATALOG MODAL */}
      <DmBestiaryModal
        open={bestiaryModalOpen}
        onClose={() => setBestiaryModalOpen(false)}
        monsters={allMonsters}
        onAddMonsterToCombat={handleAddMonsterFromBestiary}
        onOpenCustomMonster={() => {
          setCustomMonsterDraft({ monster: null, mode: 'create' });
          setCustomMonsterModalOpen(true);
        }}
        onEditOrCloneMonster={(tpl, mode) => {
          setCustomMonsterDraft({ monster: tpl, mode });
          setCustomMonsterModalOpen(true);
        }}
        onDeleteCustomMonster={handleDeleteCustomMonster}
      />

      {/* PREPARED ENCOUNTERS & 5E DIFFICULTY BUILDER MODAL */}
      <DmEncounterModal
        open={encounterModalOpen}
        onClose={() => setEncounterModalOpen(false)}
        encounters={encounters}
        onSaveEncounters={handleSaveEncounters}
        monsters={allMonsters}
        seatedCharacters={seatedCharacters}
        onLaunchEncounter={handleLaunchEncounter}
      />

      {/* CUSTOM HOMEBREW MONSTER / BOSS CREATOR & CLONER MODAL */}
      <DmCustomMonsterModal
        open={customMonsterModalOpen}
        onClose={() => setCustomMonsterModalOpen(false)}
        compendium={compendium}
        initialMonster={customMonsterDraft.monster}
        mode={customMonsterDraft.mode}
        onCreateMonster={handleCreateCustomMonster}
      />

      {/* POST-COMBAT XP & TREASURE CALCULATOR MODAL */}
      <DmRewardModal
        open={rewardModalOpen}
        onClose={() => setRewardModalOpen(false)}
        combatants={combat.combatants}
        monsters={allMonsters}
        seatedCharacters={seatedCharacters}
        initialTab={rewardInitialTab}
        onDistributeReward={handleDistributeReward}
        onGiveItemToHero={handleGiveItemToHero}
      />

      {/* DM CAMPAIGN NOTES SLIDE-OVER DRAWER (With Fullscreen & JSON Backup) */}
      <DmNotesDrawer
        open={notesDrawerOpen}
        onClose={() => setNotesDrawerOpen(false)}
        pages={notePages}
        onChangePages={handleChangeNotes}
      />
    </div>
  );
};
