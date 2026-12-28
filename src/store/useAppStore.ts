import { create } from 'zustand';
import type { CharacterSheet, CompendiumData, CompendiumSpell, DiceRollEntry, MonsterTemplate } from '../types/dnd';
import { createStarterParty, db, notifyTabsSync } from '../db/storage';
import { createFreshWizardDraft, createWizardDraftFromSheet, rollFormula, type WizardDraft } from '../engine/rules';
import {
  FirebaseRoomClient,
  generateDmPin,
  generateRoomCode,
  getSavedFirebaseDbUrl,
  getSavedMemberName,
  hashDmPin,
  isValidFirebaseDbUrl,
  loadLastRoomSession,
  mergeRemoteHero,
  normalizeDmPin,
  normalizeRoomCode,
  readRoomParamsFromLocation,
  saveFirebaseDbUrl,
  saveLastRoomSession,
  saveMemberName,
  type DmSyncPayload,
  type RemoteHeroRecord,
  type RemoteLogEntry,
  type RoomMember,
  type RoomRole,
  type RoomStatus
} from '../sync/roomSync';
import {
  loadCustomMonsters,
  loadDmCombatState,
  loadDmEncounters,
  loadDmNotes,
  loadDmSessionMeta,
  loadSeatedHeroIds,
  saveCustomMonsters,
  saveDmCombatState,
  saveDmEncounters,
  saveDmNotes,
  saveDmSessionMeta,
  saveSeatedHeroIds
} from '../components/dm/dmTypes';

export type AppView = 'library' | 'wizard' | 'sheet' | 'dm-table';
export type AppTheme = 'light' | 'dark' | 'bloodborne' | 'bg3';

export const APP_THEMES: { id: AppTheme; labelRu: string; swatch: string; accent: string }[] = [
  { id: 'light', labelRu: 'Светлая', swatch: '#F8F9FB', accent: '#27364B' },
  { id: 'dark', labelRu: 'Тёмная', swatch: '#181B22', accent: '#7AA2F7' },
  { id: 'bloodborne', labelRu: 'Рождённый в крови', swatch: '#131919', accent: '#948161' },
  { id: 'bg3', labelRu: 'Врата Балдура', swatch: '#191615', accent: '#CFA868' }
];

export interface ConcentrationAlert {
  characterId: string;
  characterName: string;
  spellName: string;
  dc: number;
}

interface AppState {
  view: AppView;
  theme: AppTheme;
  compendium: CompendiumData | null;
  spells: CompendiumSpell[];
  monsters: MonsterTemplate[];
  loading: boolean;
  error: string | null;

  characters: CharacterSheet[];
  activeCharacterId: string | null;

  wizardDraft: WizardDraft;
  wizardStep: number;

  diceLog: DiceRollEntry[];
  diceDrawerOpen: boolean;
  diceMode: 'normal' | 'advantage' | 'disadvantage';

  concentrationAlerts: ConcentrationAlert[];
  tableLog: { id: string; time: string; actor: string; message: string }[];

  // Live online room sync (optional; offline IndexedDB + BroadcastChannel stays default)
  roomDbUrl: string;
  roomCode: string | null;
  roomRole: RoomRole | null;
  roomDmPin: string | null;
  roomMemberName: string;
  roomMembers: RoomMember[];
  roomStatus: RoomStatus;
  roomError: string | null;
  roomHeroIds: string[];
  selectedRoomHeroId: string | null;
  roomModalOpen: boolean;
  pendingJoinCode: string | null;
  dmSyncRevision: number;

  init: () => Promise<void>;
  reloadCharacters: () => Promise<void>;
  setView: (view: AppView) => void;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;

  setRoomModalOpen: (open: boolean) => void;
  setRoomDbUrl: (url: string) => void;
  setRoomMemberName: (name: string) => void;
  selectRoomHero: (heroId: string) => void;
  createRoom: (dmPin?: string, heroIdsToShare?: string[]) => Promise<boolean>;
  joinRoom: (code: string, role?: RoomRole, dmPin?: string) => Promise<boolean>;
  elevateToDm: (dmPin: string) => Promise<boolean>;
  leaveRoom: () => void;
  refreshRoom: () => Promise<void>;
  removeRoomMember: (deviceId: string) => Promise<void>;
  pruneOfflineRoomMembers: () => Promise<void>;
  removeHeroFromRoom: (heroId: string) => Promise<void>;
  pushHeroToRoom: (heroId: string) => Promise<void>;
  pushDmState: (partial: Omit<DmSyncPayload, 'updatedAt' | 'updatedBy'>) => void;

  startNewWizard: () => void;
  editCharacterInWizard: (hero: CharacterSheet) => void;
  updateWizardDraft: (patch: Partial<WizardDraft>) => void;
  setWizardStep: (step: number) => void;

  saveCharacter: (sheet: CharacterSheet, logEvent?: string) => Promise<void>;
  deleteCharacter: (id: string) => Promise<void>;
  openCharacterSheet: (id: string) => void;
  loadDemoParty: () => Promise<void>;
  importCharactersBatch: (sheets: CharacterSheet[]) => Promise<void>;

  roll: (formula: string, label?: string, actorName?: string, overrideMode?: 'normal' | 'advantage' | 'disadvantage') => DiceRollEntry;
  setDiceDrawerOpen: (open: boolean) => void;
  setDiceMode: (mode: 'normal' | 'advantage' | 'disadvantage') => void;

  pushConcentrationAlert: (alert: ConcentrationAlert) => void;
  dismissConcentrationAlert: (characterId: string, dropSpell: boolean) => Promise<void>;
  pushTableLog: (actor: string, message: string) => void;
  clearTableLog: () => void;
}

function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const VALID_THEMES: AppTheme[] = ['light', 'dark', 'bloodborne', 'bg3'];
const LAST_VIEW_STORAGE_KEY = 'grimoire-last-view-v1';

const safeGetLastView = (): AppView => {
  try {
    const raw = localStorage.getItem(LAST_VIEW_STORAGE_KEY) as AppView | null;
    if (raw === 'library' || raw === 'sheet' || raw === 'dm-table') return raw;
  } catch {
    // ignore
  }
  return 'library';
};

const safeSetLastView = (v: AppView) => {
  if (v === 'wizard') return;
  try {
    localStorage.setItem(LAST_VIEW_STORAGE_KEY, v);
  } catch {
    // ignore
  }
};

const THEME_META_COLORS: Record<AppTheme, string> = {
  light: '#F8F9FB',
  dark: '#181B22',
  bloodborne: '#090D0D',
  bg3: '#100F10'
};

const applyThemeToDocument = (t: AppTheme) => {
  document.documentElement.setAttribute('data-theme', t);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', THEME_META_COLORS[t]);
  }
};

let activeRoomClient: FirebaseRoomClient | null = null;
const localFieldTimestamps = new Map<string, Record<string, number>>();
const pendingRemotePortraits = new Map<string, string>();
let dmPushTimer: number | null = null;
let pendingDmPatch: Omit<DmSyncPayload, 'updatedAt' | 'updatedBy'> = {};

function readLocalDmSnapshot(): Omit<DmSyncPayload, 'updatedAt' | 'updatedBy'> {
  const meta = loadDmSessionMeta();
  return {
    notePages: loadDmNotes(meta.scratchpad),
    encounters: loadDmEncounters(),
    customMonsters: loadCustomMonsters(),
    combat: loadDmCombatState(),
    sessionMeta: meta,
    seatedIds: loadSeatedHeroIds()
  };
}

function applyRemoteDmPayloadToStorage(payload: DmSyncPayload): void {
  if (Array.isArray(payload.notePages) && payload.notePages.length > 0) {
    saveDmNotes(payload.notePages);
  }
  if (Array.isArray(payload.encounters)) {
    saveDmEncounters(
      payload.encounters
        .filter((e) => Boolean(e && typeof e === 'object'))
        .map((e) => ({ ...e, entries: Array.isArray(e.entries) ? e.entries : [] }))
    );
  }
  if (Array.isArray(payload.customMonsters)) {
    saveCustomMonsters(
      payload.customMonsters
        .filter((m) => Boolean(m && typeof m === 'object'))
        .map((m) => ({
          ...m,
          actions: Array.isArray(m.actions) ? m.actions : [],
          traits: Array.isArray(m.traits) ? m.traits : [],
          resistances: Array.isArray(m.resistances) ? m.resistances : [],
          immunities: Array.isArray(m.immunities) ? m.immunities : [],
          vulnerabilities: Array.isArray(m.vulnerabilities) ? m.vulnerabilities : []
        }))
    );
  }
  if (payload.combat && Array.isArray(payload.combat.combatants)) {
    saveDmCombatState({
      round: typeof payload.combat.round === 'number' && payload.combat.round >= 1 ? payload.combat.round : 1,
      activeId: typeof payload.combat.activeId === 'string' ? payload.combat.activeId : null,
      combatants: payload.combat.combatants
        .filter((c) => Boolean(c && typeof c === 'object' && c.id))
        .map((c) => ({
          ...c,
          conditions: Array.isArray(c.conditions) ? c.conditions : [],
          resistances: Array.isArray(c.resistances) ? c.resistances : [],
          immunities: Array.isArray(c.immunities) ? c.immunities : [],
          vulnerabilities: Array.isArray(c.vulnerabilities) ? c.vulnerabilities : [],
          rechargeUsed: c.rechargeUsed && typeof c.rechargeUsed === 'object' ? c.rechargeUsed : {}
        }))
    });
  }
  if (payload.sessionMeta && typeof payload.sessionMeta === 'object') {
    saveDmSessionMeta(payload.sessionMeta);
  }
  if (Array.isArray(payload.seatedIds)) {
    saveSeatedHeroIds(payload.seatedIds);
  }
}

const safeGetTheme = (): AppTheme => {
  try {
    const raw = localStorage.getItem('grimoire-theme-v2') as AppTheme | null;
    return raw && VALID_THEMES.includes(raw) ? raw : 'light';
  } catch {
    return 'light';
  }
};

const safeSetTheme = (t: AppTheme) => {
  try {
    localStorage.setItem('grimoire-theme-v2', t);
  } catch {
    // ignore in restricted file/iframe sandboxes
  }
};

const CHARS_MIRROR_KEY = 'grimoire-chars-mirror-v1';

function readMirrorChars(): CharacterSheet[] {
  try {
    const raw = localStorage.getItem(CHARS_MIRROR_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CharacterSheet[]) : [];
  } catch {
    return [];
  }
}

function writeMirrorChars(chars: CharacterSheet[]): void {
  try {
    localStorage.setItem(CHARS_MIRROR_KEY, JSON.stringify(chars));
  } catch {
    // Retry without heavy base64 portraits if localStorage quota is tight
    try {
      const compact = chars.map((c) => (c.portraitDataUrl ? { ...c, portraitDataUrl: null } : c));
      localStorage.setItem(CHARS_MIRROR_KEY, JSON.stringify(compact));
    } catch {
      // ignore in restricted sandboxes
    }
  }
}

function sortByUpdatedDesc(list: CharacterSheet[]): CharacterSheet[] {
  return [...list].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function upsertInList(list: CharacterSheet[], incoming: CharacterSheet[]): CharacterSheet[] {
  const map = new Map<string, CharacterSheet>();
  for (const c of list) map.set(c.id, c);
  for (const c of incoming) map.set(c.id, c);
  return sortByUpdatedDesc(Array.from(map.values()));
}

let memoryFallbackChars: CharacterSheet[] | null = null;

function activateMirrorFallback(seed?: CharacterSheet[]): CharacterSheet[] {
  if (memoryFallbackChars === null) {
    memoryFallbackChars = readMirrorChars();
  }
  if (seed && seed.length > 0) {
    memoryFallbackChars = upsertInList(memoryFallbackChars, seed);
    writeMirrorChars(memoryFallbackChars);
  }
  return memoryFallbackChars;
}

async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: () => T): Promise<T> {
  let timer: number | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = window.setTimeout(() => resolve(fallback()), ms);
      })
    ]);
  } finally {
    if (timer !== undefined) window.clearTimeout(timer);
  }
}

async function fetchJsonWithRetry<T>(url: string, timeoutMs = 12000, retries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status} при загрузке ${url}`);
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
    } finally {
      window.clearTimeout(timer);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Не удалось загрузить ${url}`);
}

async function readStoredChars(): Promise<CharacterSheet[]> {
  if (memoryFallbackChars !== null) {
    return sortByUpdatedDesc(memoryFallbackChars);
  }
  try {
    let timedOut = false;
    const rows = await withTimeout(
      db.characters.orderBy('updatedAt').reverse().toArray(),
      2500,
      () => {
        timedOut = true;
        return [] as CharacterSheet[];
      }
    );
    if (timedOut) {
      return sortByUpdatedDesc(activateMirrorFallback());
    }
    if (rows.length > 0) {
      writeMirrorChars(rows);
      return rows;
    }
    // If IndexedDB returned empty, check localStorage mirror in case previous session ran in fallback
    const mirrored = readMirrorChars();
    return mirrored.length > 0 ? sortByUpdatedDesc(mirrored) : [];
  } catch {
    return sortByUpdatedDesc(activateMirrorFallback());
  }
}

async function putStoredChar(sheet: CharacterSheet): Promise<void> {
  if (memoryFallbackChars !== null) {
    memoryFallbackChars = upsertInList(memoryFallbackChars, [sheet]);
    writeMirrorChars(memoryFallbackChars);
    return;
  }
  try {
    let timedOut = false;
    await withTimeout(
      db.characters.put(sheet).then(() => undefined),
      2500,
      () => {
        timedOut = true;
        return undefined;
      }
    );
    if (timedOut) {
      activateMirrorFallback([sheet]);
      return;
    }
    writeMirrorChars(upsertInList(readMirrorChars(), [sheet]));
  } catch {
    activateMirrorFallback([sheet]);
  }
}

async function bulkPutStoredChars(sheets: CharacterSheet[]): Promise<void> {
  if (memoryFallbackChars !== null) {
    memoryFallbackChars = upsertInList(memoryFallbackChars, sheets);
    writeMirrorChars(memoryFallbackChars);
    return;
  }
  try {
    let timedOut = false;
    await withTimeout(
      db.characters.bulkPut(sheets).then(() => undefined),
      2500,
      () => {
        timedOut = true;
        return undefined;
      }
    );
    if (timedOut) {
      activateMirrorFallback(sheets);
      return;
    }
    writeMirrorChars(upsertInList(readMirrorChars(), sheets));
  } catch {
    activateMirrorFallback(sheets);
  }
}

async function deleteStoredChar(id: string): Promise<void> {
  if (memoryFallbackChars !== null) {
    memoryFallbackChars = memoryFallbackChars.filter((c) => c.id !== id);
    writeMirrorChars(memoryFallbackChars);
    return;
  }
  try {
    let timedOut = false;
    await withTimeout(
      db.characters.delete(id).then(() => undefined),
      2500,
      () => {
        timedOut = true;
        return undefined;
      }
    );
    if (timedOut) {
      const list = activateMirrorFallback().filter((c) => c.id !== id);
      memoryFallbackChars = list;
      writeMirrorChars(list);
      return;
    }
    writeMirrorChars(readMirrorChars().filter((c) => c.id !== id));
  } catch {
    const list = activateMirrorFallback().filter((c) => c.id !== id);
    memoryFallbackChars = list;
    writeMirrorChars(list);
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  view: 'library',
  theme: safeGetTheme(),
  compendium: null,
  spells: [],
  monsters: [],
  loading: true,
  error: null,

  characters: [],
  activeCharacterId: null,

  wizardDraft: createFreshWizardDraft(),
  wizardStep: 0,

  diceLog: [],
  diceDrawerOpen: false,
  diceMode: 'normal',

  concentrationAlerts: [],
  tableLog: [
    { id: 'init_1', time: nowHHMM(), actor: 'Стол Мастера', message: 'Локальная синхронизация вкладок (IndexedDB + BroadcastChannel) активна' }
  ],

  roomDbUrl: getSavedFirebaseDbUrl(),
  roomCode: null,
  roomRole: null,
  roomDmPin: null,
  roomMemberName: getSavedMemberName(),
  roomMembers: [],
  roomStatus: 'offline',
  roomError: null,
  roomHeroIds: [],
  selectedRoomHeroId: null,
  roomModalOpen: false,
  pendingJoinCode: null,
  dmSyncRevision: 0,

  init: async () => {
    try {
      const savedTheme = safeGetTheme();
      applyThemeToDocument(savedTheme);

      const embeddedComp = (window as any).__GRIMOIRE_COMPENDIUM__ as CompendiumData | undefined;
      const embeddedSpells = (window as any).__GRIMOIRE_SPELLS__ as CompendiumSpell[] | undefined;
      const embeddedMonsters = (window as any).__GRIMOIRE_MONSTERS__ as MonsterTemplate[] | undefined;

      let compendium: CompendiumData;
      let spells: CompendiumSpell[];
      let monsters: MonsterTemplate[] = [];

      if (embeddedComp && embeddedSpells) {
        compendium = embeddedComp;
        spells = embeddedSpells;
        monsters = embeddedMonsters || [];
      } else {
        const base = import.meta.env.BASE_URL || './';
        const [compData, spellsData, monstersData] = await Promise.all([
          fetchJsonWithRetry<CompendiumData>(`${base}data/compendium.json`, 15000, 1),
          fetchJsonWithRetry<CompendiumSpell[]>(`${base}data/spells-full.json`, 15000, 1),
          fetchJsonWithRetry<MonsterTemplate[]>(`${base}data/monsters.json`, 10000, 1).catch(() => [] as MonsterTemplate[])
        ]);
        compendium = compData;
        spells = spellsData;
        monsters = monstersData;
      }

      const chars = await readStoredChars();
      const urlParams = readRoomParamsFromLocation();
      const lastSession = loadLastRoomSession();
      const savedName = get().roomMemberName.trim();
      let roomDbUrl = get().roomDbUrl;
      if (urlParams.dbUrl) {
        roomDbUrl = saveFirebaseDbUrl(urlParams.dbUrl);
      }

      const restoredView = safeGetLastView();
      const safeRestoredView: AppView =
        restoredView === 'sheet' && chars.length === 0 ? 'library' : restoredView;

      const targetCode = urlParams.roomCode || lastSession?.code || null;
      let savedHeroForTarget: string | null = null;
      if (targetCode) {
        try {
          savedHeroForTarget = localStorage.getItem(`grimoire-room-hero-${targetCode}`);
        } catch {
          savedHeroForTarget = null;
        }
      }

      const canAutoJoin = Boolean(isValidFirebaseDbUrl(roomDbUrl) && savedName.length >= 2);
      const shouldOpenModal = Boolean(
        urlParams.roomCode &&
          (!canAutoJoin || !lastSession || lastSession.code !== urlParams.roomCode || !savedHeroForTarget)
      );

      set({
        compendium,
        spells,
        monsters,
        characters: chars,
        activeCharacterId: chars[0]?.id || null,
        view: safeRestoredView,
        theme: savedTheme,
        roomDbUrl,
        pendingJoinCode: urlParams.roomCode,
        roomModalOpen: shouldOpenModal,
        loading: false
      });

      // Auto-reconnect ONLY when user already entered their real name (>= 2 chars).
      // First-time invite link visitors must enter their name in RoomSyncModal first.
      if (canAutoJoin) {
        if (urlParams.roomCode) {
          if (lastSession && lastSession.code === urlParams.roomCode) {
            get().joinRoom(lastSession.code, lastSession.role, lastSession.dmPin);
          } else {
            get().joinRoom(urlParams.roomCode, 'player');
          }
        } else if (lastSession) {
          get().joinRoom(lastSession.code, lastSession.role, lastSession.dmPin);
        }
      }
    } catch (err: any) {
      set({ error: err?.message || 'Ошибка инициализации', loading: false });
    }
  },

  reloadCharacters: async () => {
    const chars = await readStoredChars();
    set((s) => ({
      characters: chars,
      activeCharacterId: s.activeCharacterId && chars.some((c) => c.id === s.activeCharacterId) ? s.activeCharacterId : chars[0]?.id || null
    }));
  },

  setView: (view) => {
    const { roomCode, roomRole } = get();
    if (view === 'dm-table' && roomCode && roomRole === 'player') {
      safeSetLastView('library');
      set({ view: 'library' });
      return;
    }
    safeSetLastView(view);
    set({ view });
  },

  setTheme: (next) => {
    applyThemeToDocument(next);
    safeSetTheme(next);
    set({ theme: next });
  },

  toggleTheme: () => {
    const idx = VALID_THEMES.indexOf(get().theme);
    const next = VALID_THEMES[(idx + 1) % VALID_THEMES.length];
    applyThemeToDocument(next);
    safeSetTheme(next);
    set({ theme: next });
  },

  setRoomModalOpen: (open) => set({ roomModalOpen: open }),

  setRoomDbUrl: (url) => {
    const saved = saveFirebaseDbUrl(url);
    set({ roomDbUrl: saved, roomError: null });
  },

  setRoomMemberName: (name) => {
    const saved = saveMemberName(name);
    set({ roomMemberName: saved });
    const { roomRole, activeCharacterId, characters } = get();
    if (activeRoomClient && roomRole) {
      const hero = characters.find((c) => c.id === activeCharacterId);
      activeRoomClient.announceMember(saved || (roomRole === 'dm' ? 'Мастер' : 'Игрок'), roomRole, hero?.name || null).catch(() => {});
    }
  },

  selectRoomHero: (heroId) => {
    const code = get().roomCode;
    if (code) {
      try {
        localStorage.setItem(`grimoire-room-hero-${code}`, heroId);
      } catch {
        // ignore
      }
    }
    set({ selectedRoomHeroId: heroId });
    get().openCharacterSheet(heroId);
  },

  createRoom: async (rawPin, heroIdsToShare) => {
    const dbUrl = get().roomDbUrl;
    if (!isValidFirebaseDbUrl(dbUrl)) {
      set({
        roomError: 'Укажите корректный URL Firebase Realtime Database (https://...firebasedatabase.app).'
      });
      return false;
    }

    const pin = normalizeDmPin(rawPin || '') || generateDmPin();
    if (pin.length < 4) {
      set({ roomError: 'ПИН-код Мастера должен содержать от 4 до 6 цифр.' });
      return false;
    }

    if (activeRoomClient) {
      activeRoomClient.disconnect();
      activeRoomClient = null;
    }

    const code = generateRoomCode(5);
    const pinHash = await hashDmPin(code, pin);
    set({ roomStatus: 'connecting', roomError: null, roomCode: code, roomRole: 'dm', roomDmPin: pin });

    const allChars = get().characters;
    const initialHeroes =
      heroIdsToShare && heroIdsToShare.length > 0
        ? allChars.filter((c) => heroIdsToShare.includes(c.id))
        : allChars;

    const client = new FirebaseRoomClient(dbUrl, code, {
      onStatusChange: (status, error) => {
        set((s) => ({
          roomStatus: status,
          roomError: error !== undefined ? error : status === 'connected' ? null : s.roomError
        }));
      },
      onRemoteHeroIds: (heroIds) => set({ roomHeroIds: heroIds }),
      onMembersChange: (members) => set({ roomMembers: members }),
      onRemoteHero: async (record: RemoteHeroRecord) => {
        const local = get().characters.find((c) => c.id === record.sheet.id);
        const tsMap = localFieldTimestamps.get(record.sheet.id) || {};
        const { merged, nextFieldTs, changed } = mergeRemoteHero(local, tsMap, record);
        const pendingPortrait = pendingRemotePortraits.get(record.sheet.id);
        let finalSheet = merged;
        let finalChanged = changed;
        if (pendingPortrait && finalSheet && finalSheet.portraitDataUrl !== pendingPortrait) {
          finalSheet = { ...finalSheet, portraitDataUrl: pendingPortrait };
          finalChanged = true;
        }
        if (!finalChanged) return;
        localFieldTimestamps.set(finalSheet.id, nextFieldTs);
        await putStoredChar(finalSheet);
        notifyTabsSync();
        const chars = await readStoredChars();
        set((s) => ({
          characters: chars,
          activeCharacterId: s.activeCharacterId || finalSheet.id
        }));
      },
      onRemotePortrait: async (heroId: string, portraitDataUrl: string | null) => {
        if (portraitDataUrl) {
          pendingRemotePortraits.set(heroId, portraitDataUrl);
        } else {
          pendingRemotePortraits.delete(heroId);
        }
        const local = get().characters.find((c) => c.id === heroId);
        if (!local) return;
        if ((local.portraitDataUrl || null) === (portraitDataUrl || null)) return;
        const updated = { ...local, portraitDataUrl };
        await putStoredChar(updated);
        notifyTabsSync();
        const chars = await readStoredChars();
        set({ characters: chars });
      },
      onRemoteLog: (entry: RemoteLogEntry) => {
        set((s) => ({
          tableLog: [
            { id: entry.id, time: entry.time, actor: entry.actor, message: entry.message },
            ...s.tableLog.filter((x) => x.id !== entry.id)
          ].slice(0, 40)
        }));
      },
      onRemoteDmState: (payload: DmSyncPayload) => {
        applyRemoteDmPayloadToStorage(payload);
        set((s) => ({ dmSyncRevision: s.dmSyncRevision + 1 }));
      }
    });

    try {
      await client.createRoom(initialHeroes, pinHash, readLocalDmSnapshot());
      activeRoomClient = client;
      client.startStream();
      client.announceMember(get().roomMemberName || 'Мастер', 'dm', null).catch(() => {});
      saveLastRoomSession({ code, role: 'dm', dmPin: pin });
      get().pushTableLog('Комната', `Создан онлайн-стол ${code} (героев: ${initialHeroes.length})`);
      return true;
    } catch (err: unknown) {
      client.disconnect();
      set({
        roomStatus: 'error',
        roomCode: null,
        roomRole: null,
        roomDmPin: null,
        roomError: err instanceof Error ? err.message : 'Не удалось создать комнату'
      });
      return false;
    }
  },

  joinRoom: async (rawCode, role = 'player', rawPin) => {
    const dbUrl = get().roomDbUrl;
    const code = normalizeRoomCode(rawCode);
    const pin = normalizeDmPin(rawPin || '');
    if (!isValidFirebaseDbUrl(dbUrl)) {
      set({
        roomError: 'Укажите URL Firebase Realtime Database (или откройте полную ссылку-приглашение от Мастера).'
      });
      return false;
    }
    if (code.length < 4) {
      set({ roomError: 'Введите код комнаты (4–8 символов).' });
      return false;
    }
    if (get().roomMemberName.trim().length < 2) {
      set({ roomError: 'Сначала введите своё имя (минимум 2 символа), чтобы Мастер видел, кто подключился.' });
      return false;
    }
    if (role === 'dm' && pin.length < 4) {
      set({ roomError: 'Для входа как Мастер введите ПИН-код (4–6 цифр).' });
      return false;
    }

    if (activeRoomClient) {
      activeRoomClient.disconnect();
      activeRoomClient = null;
    }

    set({ roomStatus: 'connecting', roomError: null, roomCode: code, roomRole: role, pendingJoinCode: null });

    const client = new FirebaseRoomClient(dbUrl, code, {
      onStatusChange: (status, error) => {
        set((s) => ({
          roomStatus: status,
          roomError: error !== undefined ? error : status === 'connected' ? null : s.roomError
        }));
      },
      onRemoteHeroIds: (heroIds) => set({ roomHeroIds: heroIds }),
      onMembersChange: (members) => set({ roomMembers: members }),
      onRemoteHero: async (record: RemoteHeroRecord) => {
        const local = get().characters.find((c) => c.id === record.sheet.id);
        const tsMap = localFieldTimestamps.get(record.sheet.id) || {};
        const { merged, nextFieldTs, changed } = mergeRemoteHero(local, tsMap, record);
        const pendingPortrait = pendingRemotePortraits.get(record.sheet.id);
        let finalSheet = merged;
        let finalChanged = changed;
        if (pendingPortrait && finalSheet && finalSheet.portraitDataUrl !== pendingPortrait) {
          finalSheet = { ...finalSheet, portraitDataUrl: pendingPortrait };
          finalChanged = true;
        }
        if (!finalChanged) return;
        localFieldTimestamps.set(finalSheet.id, nextFieldTs);
        await putStoredChar(finalSheet);
        notifyTabsSync();
        const chars = await readStoredChars();
        set((s) => ({
          characters: chars,
          activeCharacterId: s.activeCharacterId || finalSheet.id
        }));
      },
      onRemotePortrait: async (heroId: string, portraitDataUrl: string | null) => {
        if (portraitDataUrl) {
          pendingRemotePortraits.set(heroId, portraitDataUrl);
        } else {
          pendingRemotePortraits.delete(heroId);
        }
        const local = get().characters.find((c) => c.id === heroId);
        if (!local) return;
        if ((local.portraitDataUrl || null) === (portraitDataUrl || null)) return;
        const updated = { ...local, portraitDataUrl };
        await putStoredChar(updated);
        notifyTabsSync();
        const chars = await readStoredChars();
        set({ characters: chars });
      },
      onRemoteLog: (entry: RemoteLogEntry) => {
        set((s) => ({
          tableLog: [
            { id: entry.id, time: entry.time, actor: entry.actor, message: entry.message },
            ...s.tableLog.filter((x) => x.id !== entry.id)
          ].slice(0, 40)
        }));
      },
      onRemoteDmState: (payload: DmSyncPayload) => {
        applyRemoteDmPayloadToStorage(payload);
        set((s) => ({ dmSyncRevision: s.dmSyncRevision + 1 }));
      }
    });

    try {
      const existing = await client.checkRoomExists();
      if (!existing) {
        client.disconnect();
        set({
          roomStatus: 'offline',
          roomCode: null,
          roomRole: null,
          roomDmPin: null,
          roomError: `Комната ${code} не найдена. Проверьте код у Мастера.`
        });
        return false;
      }

      let verifiedDmHash: string | null = null;
      if (role === 'dm') {
        const expectedHash = existing.meta?.dmPinHash;
        if (!expectedHash) {
          client.disconnect();
          set({
            roomStatus: 'offline',
            roomCode: null,
            roomRole: null,
            roomDmPin: null,
            roomError: 'Эта комната создана без ПИН-кода Мастера. Создайте новую комнату с ПИН-кодом.'
          });
          return false;
        }
        const candidateHash = await hashDmPin(code, pin);
        if (candidateHash !== expectedHash) {
          client.disconnect();
          set({
            roomStatus: 'offline',
            roomCode: null,
            roomRole: null,
            roomDmPin: null,
            roomError: 'Неверный ПИН-код Мастера.'
          });
          return false;
        }
        verifiedDmHash = candidateHash;
      }

      activeRoomClient = client;
      client.hydrateSnapshot(existing);
      client.syncMissingPortraits(get().characters).catch(() => {});
      if (verifiedDmHash) {
        client.enableDmChannel(verifiedDmHash);
      }
      client.startStream();
      const currentHero = get().characters.find((c) => c.id === get().activeCharacterId);
      client
        .announceMember(
          get().roomMemberName || (role === 'dm' ? 'Мастер' : 'Игрок'),
          role,
          role === 'player' ? currentHero?.name || null : null
        )
        .catch(() => {});
      saveLastRoomSession({ code, role, dmPin: role === 'dm' ? pin : undefined });
      let savedHeroId: string | null = null;
      try {
        savedHeroId = localStorage.getItem(`grimoire-room-hero-${code}`);
      } catch {
        savedHeroId = null;
      }
      set((s) => ({
        roomDmPin: role === 'dm' ? pin : null,
        selectedRoomHeroId: role === 'player' ? savedHeroId : null,
        view: role === 'player' && s.view === 'dm-table' ? 'library' : s.view
      }));
      get().pushTableLog('Комната', `Подключение к столу ${code} (${role === 'dm' ? 'Мастер' : 'Игрок'})`);
      return true;
    } catch (err: unknown) {
      client.disconnect();
      set({
        roomStatus: 'error',
        roomCode: null,
        roomRole: null,
        roomDmPin: null,
        roomError: err instanceof Error ? err.message : 'Ошибка подключения к комнате'
      });
      return false;
    }
  },

  elevateToDm: async (rawPin) => {
    const { roomCode } = get();
    if (!roomCode || !activeRoomClient) return false;
    const pin = normalizeDmPin(rawPin);
    if (pin.length < 4) {
      set({ roomError: 'Введите ПИН-код Мастера (4–6 цифр).' });
      return false;
    }
    try {
      const existing = await activeRoomClient.checkRoomExists();
      const expectedHash = existing?.meta?.dmPinHash;
      if (!expectedHash) {
        set({ roomError: 'В этой комнате не задан ПИН-код Мастера.' });
        return false;
      }
      const candidateHash = await hashDmPin(roomCode, pin);
      if (candidateHash !== expectedHash) {
        set({ roomError: 'Неверный ПИН-код Мастера.' });
        return false;
      }
      activeRoomClient.enableDmChannel(candidateHash);
      activeRoomClient.announceMember(get().roomMemberName || 'Мастер', 'dm', null).catch(() => {});
      saveLastRoomSession({ code: roomCode, role: 'dm', dmPin: pin });
      set({ roomRole: 'dm', roomDmPin: pin, roomError: null });
      get().pushTableLog('Комната', 'Устройство авторизовано как Мастер (синхронизация заметок, сцен и боя активна)');
      return true;
    } catch (err: unknown) {
      set({ roomError: err instanceof Error ? err.message : 'Ошибка проверки ПИН-кода' });
      return false;
    }
  },

  leaveRoom: () => {
    const prevCode = get().roomCode;
    if (dmPushTimer !== null) {
      window.clearTimeout(dmPushTimer);
      dmPushTimer = null;
    }
    pendingDmPatch = {};
    if (activeRoomClient) {
      activeRoomClient.disconnect();
      activeRoomClient = null;
    }
    saveLastRoomSession(null);
    set({
      roomCode: null,
      roomRole: null,
      roomDmPin: null,
      roomMembers: [],
      roomStatus: 'offline',
      roomError: null,
      roomHeroIds: [],
      selectedRoomHeroId: null
    });
    if (prevCode) {
      get().pushTableLog('Комната', `Отключено от стола ${prevCode} (активен офлайн-режим)`);
    }
  },

  refreshRoom: async () => {
    if (!activeRoomClient) return;
    await activeRoomClient.refreshNow();
  },

  removeRoomMember: async (deviceId) => {
    if (!activeRoomClient || get().roomRole !== 'dm') return;
    await activeRoomClient.removeMember(deviceId).catch(() => {});
  },

  pruneOfflineRoomMembers: async () => {
    if (!activeRoomClient || get().roomRole !== 'dm') return;
    await activeRoomClient.pruneOfflineMembers(90_000).catch(() => {});
  },

  removeHeroFromRoom: async (heroId) => {
    if (!activeRoomClient || get().roomRole !== 'dm') return;
    await activeRoomClient.removeHeroFromRoom(heroId).catch(() => {});
    set((s) => ({
      roomHeroIds: s.roomHeroIds.filter((id) => id !== heroId),
      selectedRoomHeroId: s.selectedRoomHeroId === heroId ? null : s.selectedRoomHeroId
    }));
  },

  pushHeroToRoom: async (heroId) => {
    if (!activeRoomClient) return;
    const hero = get().characters.find((c) => c.id === heroId);
    if (!hero) return;
    try {
      await activeRoomClient.pushHeroUpdate(hero, 'подключён к столу');
      const code = get().roomCode;
      if (code && get().roomRole === 'player') {
        try {
          localStorage.setItem(`grimoire-room-hero-${code}`, heroId);
        } catch {
          // ignore
        }
      }
      set((s) => ({
        roomHeroIds: s.roomHeroIds.includes(heroId) ? s.roomHeroIds : [...s.roomHeroIds, heroId],
        selectedRoomHeroId: s.roomRole === 'player' ? heroId : s.selectedRoomHeroId
      }));
    } catch (err: unknown) {
      set({
        roomError: err instanceof Error ? err.message : 'Не удалось отправить героя в комнату'
      });
    }
  },

  pushDmState: (partial) => {
    if (!activeRoomClient || get().roomRole !== 'dm') return;
    pendingDmPatch = { ...pendingDmPatch, ...partial };
    if (dmPushTimer !== null) {
      window.clearTimeout(dmPushTimer);
    }
    dmPushTimer = window.setTimeout(() => {
      dmPushTimer = null;
      const toSend = pendingDmPatch;
      pendingDmPatch = {};
      activeRoomClient?.pushDmState(toSend).catch(() => {});
    }, 250);
  },

  startNewWizard: () => {
    set({
      wizardDraft: createFreshWizardDraft(),
      wizardStep: 0,
      view: 'wizard'
    });
  },

  editCharacterInWizard: (hero) => {
    const comp = get().compendium;
    if (!comp) return;
    set({
      wizardDraft: createWizardDraftFromSheet(hero, comp),
      wizardStep: 0,
      view: 'wizard'
    });
  },

  updateWizardDraft: (patch) => {
    set((s) => ({ wizardDraft: { ...s.wizardDraft, ...patch } }));
  },

  setWizardStep: (step) => set({ wizardStep: step }),

  saveCharacter: async (sheet, logEvent) => {
    const now = Date.now();
    const updated = { ...sheet, updatedAt: now };
    const tsMap = { ...(localFieldTimestamps.get(updated.id) || {}) };
    const prevLocal = get().characters.find((c) => c.id === updated.id);
    for (const key of Object.keys(updated)) {
      if (!prevLocal || JSON.stringify((prevLocal as any)[key]) !== JSON.stringify((updated as any)[key])) {
        tsMap[key] = now;
      }
    }
    localFieldTimestamps.set(updated.id, tsMap);

    await putStoredChar(updated);
    notifyTabsSync();
    const chars = await readStoredChars();
    if (logEvent) {
      get().pushTableLog(updated.name, logEvent);
    }
    set({ characters: chars });

    if (activeRoomClient) {
      activeRoomClient.pushHeroUpdate(updated, logEvent).catch(() => {
        set({ roomStatus: 'reconnecting' });
      });
      const code = get().roomCode;
      if (code && get().roomRole === 'player') {
        try {
          localStorage.setItem(`grimoire-room-hero-${code}`, updated.id);
        } catch {
          // ignore
        }
      }
      set((s) => ({
        roomHeroIds: s.roomHeroIds.includes(updated.id) ? s.roomHeroIds : [...s.roomHeroIds, updated.id],
        selectedRoomHeroId: s.roomRole === 'player' ? updated.id : s.selectedRoomHeroId
      }));
    }
  },

  deleteCharacter: async (id) => {
    const { roomRole, roomCode, selectedRoomHeroId } = get();
    // Only the DM can remove a hero from the shared room; players only delete locally on their device.
    if (activeRoomClient && roomRole === 'dm') {
      await activeRoomClient.removeHeroFromRoom(id).catch(() => {});
    }
    if (roomCode && selectedRoomHeroId === id) {
      try {
        localStorage.removeItem(`grimoire-room-hero-${roomCode}`);
      } catch {
        // ignore
      }
    }
    await deleteStoredChar(id);
    notifyTabsSync();
    const chars = await readStoredChars();
    set((s) => ({
      characters: chars,
      activeCharacterId: s.activeCharacterId === id ? chars[0]?.id || null : s.activeCharacterId,
      roomHeroIds: roomRole === 'dm' ? s.roomHeroIds.filter((x) => x !== id) : s.roomHeroIds,
      selectedRoomHeroId: s.selectedRoomHeroId === id ? null : s.selectedRoomHeroId
    }));
  },

  openCharacterSheet: (id) => {
    safeSetLastView('sheet');
    set({ activeCharacterId: id, view: 'sheet' });
    const { roomRole, roomMemberName, characters } = get();
    if (activeRoomClient && roomRole === 'player') {
      const hero = characters.find((c) => c.id === id);
      if (hero) {
        activeRoomClient.announceMember(roomMemberName || 'Игрок', 'player', hero.name).catch(() => {});
      }
    }
  },

  loadDemoParty: async () => {
    const party = createStarterParty();
    await bulkPutStoredChars(party);
    notifyTabsSync();
    const chars = await readStoredChars();
    get().pushTableLog('Группа', 'Загружен демонстрационный отряд (4 героя 5-го уровня)');
    set({ characters: chars, activeCharacterId: party[0].id });
  },

  importCharactersBatch: async (sheets) => {
    await bulkPutStoredChars(sheets);
    notifyTabsSync();
    const chars = await readStoredChars();
    get().pushTableLog('Импорт JSON', `Добавлено героев: ${sheets.length}`);
    set({ characters: chars, activeCharacterId: sheets[0]?.id || get().activeCharacterId });
    if (activeRoomClient) {
      for (const sheet of sheets) {
        activeRoomClient.pushHeroUpdate(sheet, 'импортирован из JSON').catch(() => {});
      }
      const firstId = sheets[0]?.id || null;
      const code = get().roomCode;
      if (code && firstId && get().roomRole === 'player') {
        try {
          localStorage.setItem(`grimoire-room-hero-${code}`, firstId);
        } catch {
          // ignore
        }
      }
      set((s) => ({
        roomHeroIds: Array.from(new Set([...s.roomHeroIds, ...sheets.map((x) => x.id)])),
        selectedRoomHeroId: s.roomRole === 'player' && firstId ? firstId : s.selectedRoomHeroId
      }));
    }
  },

  roll: (formula, label, actorName, overrideMode) => {
    const entry = rollFormula(formula, {
      actorName: actorName || 'Стол',
      label,
      mode: overrideMode || get().diceMode
    });
    get().pushTableLog(
      entry.actorName,
      `бросок «${entry.label}»: ${entry.total} (${entry.formula} → [${entry.rolls.join(', ')}])`
    );
    set((s) => ({
      diceLog: [entry, ...s.diceLog].slice(0, 30),
      diceDrawerOpen: true
    }));
    return entry;
  },

  setDiceDrawerOpen: (open) => set({ diceDrawerOpen: open }),
  setDiceMode: (mode) => set({ diceMode: mode }),

  pushConcentrationAlert: (alert) => {
    set((s) => ({
      concentrationAlerts: [alert, ...s.concentrationAlerts.filter((a) => a.characterId !== alert.characterId)]
    }));
  },

  dismissConcentrationAlert: async (characterId, dropSpell) => {
    if (dropSpell) {
      const hero = get().characters.find((c) => c.id === characterId);
      if (hero && hero.concentrationSpell) {
        const dropped = hero.concentrationSpell;
        await get().saveCharacter({ ...hero, concentrationSpell: null }, `теряет Концентрацию на «${dropped}»`);
      }
    }
    set((s) => ({
      concentrationAlerts: s.concentrationAlerts.filter((a) => a.characterId !== characterId)
    }));
  },

  pushTableLog: (actor, message) => {
    set((s) => ({
      tableLog: [{ id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, time: nowHHMM(), actor, message }, ...s.tableLog].slice(0, 40)
    }));
  },

  clearTableLog: () => {
    set({
      tableLog: [{ id: `log_${Date.now()}`, time: nowHHMM(), actor: 'Стол Мастера', message: 'Хроника очищена' }]
    });
  }
}));
