import type { CharacterSheet, MonsterTemplate } from '../types/dnd';
import type { DmCombatState, DmEncounterPreset, DmNotePage, DmSessionMeta } from '../components/dm/dmTypes';

export type RoomRole = 'dm' | 'player';
export type RoomStatus = 'offline' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface DmSyncPayload {
  notePages?: DmNotePage[];
  encounters?: DmEncounterPreset[];
  customMonsters?: MonsterTemplate[];
  combat?: DmCombatState;
  sessionMeta?: DmSessionMeta;
  seatedIds?: string[] | null;
  updatedAt: number;
  updatedBy: string;
}

export interface RemoteLogEntry {
  id: string;
  time: string;
  actor: string;
  message: string;
  ts: number;
  by: string;
}

export interface RoomMember {
  deviceId: string;
  name: string;
  role: RoomRole;
  heroName?: string | null;
  lastSeen: number;
}

export interface RemoteHeroRecord {
  sheet: CharacterSheet;
  updatedAt: number;
  updatedBy: string;
  fieldTs?: Record<string, number>;
}

export interface RoomSnapshot {
  meta?: {
    code: string;
    createdAt: number;
    hostId: string;
    updatedAt: number;
    dmPinHash?: string;
  };
  members?: Record<string, RoomMember>;
  heroes?: Record<string, RemoteHeroRecord>;
  portraits?: Record<string, string>;
  logs?: Record<string, RemoteLogEntry>;
}

const DB_URL_STORAGE_KEY = 'grimoire-firebase-db-url-v1';
const DEVICE_ID_STORAGE_KEY = 'grimoire-device-id-v1';
const LAST_ROOM_STORAGE_KEY = 'grimoire-last-room-v1';
const MEMBER_NAME_STORAGE_KEY = 'grimoire-member-name-v1';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Fields synced live between DM Table and Player Sheets; heavy portraitDataUrl is kept local
const EXCLUDED_SYNC_KEYS = new Set<string>(['portraitDataUrl']);

export function getLocalDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing) return existing;
    const next = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, next);
    return next;
  } catch {
    return `dev_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getSavedMemberName(): string {
  try {
    return (localStorage.getItem(MEMBER_NAME_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveMemberName(name: string): string {
  const clean = name.trim().slice(0, 32);
  try {
    if (clean) localStorage.setItem(MEMBER_NAME_STORAGE_KEY, clean);
    else localStorage.removeItem(MEMBER_NAME_STORAGE_KEY);
  } catch {
    // ignore
  }
  return clean;
}

export function normalizeFirebaseDbUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function isValidFirebaseDbUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.firebasedatabase.app') ||
        parsed.hostname.endsWith('.firebaseio.com'))
    );
  } catch {
    return false;
  }
}

export function getSavedFirebaseDbUrl(): string {
  try {
    const saved = localStorage.getItem(DB_URL_STORAGE_KEY);
    if (saved && saved.trim()) return normalizeFirebaseDbUrl(saved);
  } catch {
    // ignore in restricted sandboxes
  }
  const envUrl = (import.meta.env.VITE_FIREBASE_DB_URL as string | undefined) || '';
  return normalizeFirebaseDbUrl(envUrl);
}

export function saveFirebaseDbUrl(url: string): string {
  const normalized = normalizeFirebaseDbUrl(url);
  try {
    if (normalized) {
      localStorage.setItem(DB_URL_STORAGE_KEY, normalized);
    } else {
      localStorage.removeItem(DB_URL_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
  return normalized;
}

export function saveLastRoomSession(session: { code: string; role: RoomRole; dmPin?: string } | null): void {
  try {
    if (session) {
      localStorage.setItem(LAST_ROOM_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(LAST_ROOM_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function loadLastRoomSession(): { code: string; role: RoomRole; dmPin?: string } | null {
  try {
    const raw = localStorage.getItem(LAST_ROOM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.code === 'string' && (parsed?.role === 'dm' || parsed?.role === 'player')) {
      return {
        code: normalizeRoomCode(parsed.code),
        role: parsed.role,
        dmPin: typeof parsed?.dmPin === 'string' ? parsed.dmPin : undefined
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeDmPin(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

export function generateDmPin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function hashDmPin(roomCode: string, pin: string): Promise<string> {
  const input = `grimoire-dm:${normalizeRoomCode(roomCode)}:${normalizeDmPin(pin)}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .slice(0, 24);
    }
  } catch {
    // fallback below for non-secure contexts
  }
  // Deterministic 64-bit FNV-1a hex fallback
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

export function generateRoomCode(length = 5): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return out;
}

export function buildRoomInviteUrl(code: string, dbUrl: string): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.searchParams.set('room', normalizeRoomCode(code));
  const envUrl = normalizeFirebaseDbUrl((import.meta.env.VITE_FIREBASE_DB_URL as string | undefined) || '');
  // Attach db param only if user configured a custom runtime Firebase URL (so players connect in 1 scan)
  if (dbUrl && dbUrl !== envUrl) {
    url.searchParams.set('db', dbUrl);
  } else {
    url.searchParams.delete('db');
  }
  return url.toString();
}

export function readRoomParamsFromLocation(): { roomCode: string | null; dbUrl: string | null } {
  if (typeof window === 'undefined') return { roomCode: null, dbUrl: null };
  try {
    const params = new URLSearchParams(window.location.search);
    const rawRoom = params.get('room');
    const rawDb = params.get('db');
    const roomCode = rawRoom ? normalizeRoomCode(rawRoom) : null;
    const dbUrl = rawDb ? normalizeFirebaseDbUrl(rawDb) : null;
    return {
      roomCode: roomCode && roomCode.length >= 4 ? roomCode : null,
      dbUrl: dbUrl && isValidFirebaseDbUrl(dbUrl) ? dbUrl : null
    };
  } catch {
    return { roomCode: null, dbUrl: null };
  }
}

export function stripHeavyFieldsForSync(sheet: CharacterSheet): CharacterSheet {
  const copy: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(sheet)) {
    if (!EXCLUDED_SYNC_KEYS.has(k) && v !== undefined) {
      copy[k] = v;
    }
  }
  return copy as unknown as CharacterSheet;
}

export async function compressPortraitForSync(dataUrl: string): Promise<string | null> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  if (dataUrl.length <= 160_000) return dataUrl;
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 280;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || maxSide) * scale));
        const h = Math.max(1, Math.round((img.height || maxSide) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        resolve(compressed.length <= 220_000 ? compressed : null);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function stableJson(val: unknown): string {
  try {
    return JSON.stringify(val);
  } catch {
    return '';
  }
}

/**
 * Merges an incoming remote hero record into a local CharacterSheet using per-field timestamps,
 * so simultaneous edits (e.g. DM applies damage while Player spends a spell slot) both survive.
 */
export function mergeRemoteHero(
  local: CharacterSheet | undefined,
  localFieldTs: Record<string, number>,
  remote: RemoteHeroRecord
): { merged: CharacterSheet; nextFieldTs: Record<string, number>; changed: boolean } {
  if (!remote || !remote.sheet || !remote.sheet.id) {
    return {
      merged: local as CharacterSheet,
      nextFieldTs: localFieldTs,
      changed: false
    };
  }

  if (!local) {
    const nextFieldTs: Record<string, number> = { ...(remote.fieldTs || {}) };
    return {
      merged: normalizeImportedArrays(remote.sheet),
      nextFieldTs,
      changed: true
    };
  }

  const remoteSheet = normalizeImportedArrays(remote.sheet);
  const remoteFieldTs = remote.fieldTs || {};
  const mergedRecord: Record<string, unknown> = { ...local };
  const nextFieldTs: Record<string, number> = { ...localFieldTs };
  let changed = false;

  for (const [key, remoteVal] of Object.entries(remoteSheet)) {
    if (EXCLUDED_SYNC_KEYS.has(key)) continue;
    const rTs = remoteFieldTs[key] ?? remote.updatedAt ?? 0;
    const lTs = localFieldTs[key] ?? local.updatedAt ?? 0;
    if (rTs >= lTs && stableJson(mergedRecord[key]) !== stableJson(remoteVal)) {
      mergedRecord[key] = remoteVal;
      nextFieldTs[key] = rTs;
      changed = true;
    }
  }

  if (changed) {
    mergedRecord.updatedAt = Math.max(local.updatedAt || 0, remote.updatedAt || Date.now());
  }

  return {
    merged: mergedRecord as unknown as CharacterSheet,
    nextFieldTs,
    changed
  };
}

/**
 * Firebase Realtime Database omits empty arrays (`[]`). Restore array fields cleanly on read.
 */
function normalizeImportedArrays(raw: CharacterSheet): CharacterSheet {
  return {
    ...raw,
    savingThrowProficiencies: Array.isArray(raw.savingThrowProficiencies) ? raw.savingThrowProficiencies : [],
    skillProficiencies: Array.isArray(raw.skillProficiencies) ? raw.skillProficiencies : [],
    skillExpertise: Array.isArray(raw.skillExpertise) ? raw.skillExpertise : [],
    languages: Array.isArray(raw.languages) ? raw.languages : [],
    toolProficiencies: Array.isArray(raw.toolProficiencies) ? raw.toolProficiencies : [],
    armorProficiencies: Array.isArray(raw.armorProficiencies) ? raw.armorProficiencies : [],
    weaponProficiencies: Array.isArray(raw.weaponProficiencies) ? raw.weaponProficiencies : [],
    resistances: Array.isArray(raw.resistances) ? raw.resistances : [],
    immunities: Array.isArray(raw.immunities) ? raw.immunities : [],
    vulnerabilities: Array.isArray(raw.vulnerabilities) ? raw.vulnerabilities : [],
    conditions: Array.isArray(raw.conditions) ? raw.conditions : [],
    activeEffects: Array.isArray(raw.activeEffects) ? raw.activeEffects : [],
    customEffects: Array.isArray(raw.customEffects) ? raw.customEffects : [],
    attacks: Array.isArray(raw.attacks) ? raw.attacks : [],
    inventory: Array.isArray(raw.inventory) ? raw.inventory : [],
    attunements: Array.isArray(raw.attunements) ? raw.attunements : [],
    cantrips: Array.isArray(raw.cantrips) ? raw.cantrips : [],
    knownOrPreparedSpells: Array.isArray(raw.knownOrPreparedSpells) ? raw.knownOrPreparedSpells : [],
    preparedSpells: Array.isArray(raw.preparedSpells) ? raw.preparedSpells : [],
    externalSpells: Array.isArray(raw.externalSpells) ? raw.externalSpells : [],
    spellSlots: Array.isArray(raw.spellSlots) ? raw.spellSlots : [],
    resources: Array.isArray(raw.resources) ? raw.resources : [],
    featSlugs: Array.isArray(raw.featSlugs) ? raw.featSlugs : [],
    traitsAndFeatures: Array.isArray(raw.traitsAndFeatures) ? raw.traitsAndFeatures : [],
    levelHistory: Array.isArray(raw.levelHistory) ? raw.levelHistory : [],
    concentrationSpell: raw.concentrationSpell ?? null
  };
}

export interface RoomSyncCallbacks {
  onStatusChange: (status: RoomStatus, error?: string | null) => void;
  onRemoteHero: (record: RemoteHeroRecord) => void;
  onRemotePortrait?: (heroId: string, portraitDataUrl: string | null) => void;
  onRemoteHeroIds: (heroIds: string[]) => void;
  onRemoteLog: (entry: RemoteLogEntry) => void;
  onMembersChange?: (members: RoomMember[]) => void;
  onRemoteDmState?: (payload: DmSyncPayload) => void;
}

/**
 * Lightweight zero-SDK Firebase Realtime Database room client using REST + EventSource (SSE).
 */
export class FirebaseRoomClient {
  private readonly dbUrl: string;
  private readonly code: string;
  private readonly deviceId: string;
  private readonly callbacks: RoomSyncCallbacks;

  private eventSource: EventSource | null = null;
  private dmEventSource: EventSource | null = null;
  private dmChannelKey: string | null = null;
  private closed = false;
  private reconnectTimer: number | null = null;
  private dmReconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private currentMember: { name: string; role: RoomRole; heroName?: string | null } | null = null;
  private roomCache: RoomSnapshot = {};
  private lastPushedSheets = new Map<string, CharacterSheet>();
  private lastPushedPortraits = new Map<string, string>();
  private seenLogIds = new Set<string>();

  private readonly onVisibilityChange = () => {
    if (document.visibilityState === 'visible' && !this.closed) {
      this.reconcileAndReconnect();
    }
  };

  private readonly onOnline = () => {
    if (!this.closed) {
      this.reconcileAndReconnect();
    }
  };

  private readonly onPageHide = () => {
    if (!this.closed && this.currentMember) {
      fetch(this.roomUrl(`members/${encodeURIComponent(this.deviceId)}`), {
        method: 'DELETE',
        keepalive: true
      }).catch(() => {});
    }
  };

  constructor(dbUrl: string, code: string, callbacks: RoomSyncCallbacks) {
    this.dbUrl = normalizeFirebaseDbUrl(dbUrl);
    this.code = normalizeRoomCode(code);
    this.deviceId = getLocalDeviceId();
    this.callbacks = callbacks;
  }

  private roomUrl(subPath = ''): string {
    const cleanSub = subPath ? `/${subPath.replace(/^\/+/, '')}` : '';
    return `${this.dbUrl}/rooms/${encodeURIComponent(this.code)}${cleanSub}.json`;
  }

  private dmStateUrl(): string | null {
    if (!this.dmChannelKey) return null;
    return `${this.dbUrl}/rooms/${encodeURIComponent(this.dmChannelKey)}/dmState.json`;
  }

  async checkRoomExists(): Promise<RoomSnapshot | null> {
    const res = await fetch(this.roomUrl(), { method: 'GET' });
    if (!res.ok) {
      throw new Error(`Ошибка Firebase (${res.status}). Проверьте URL и правила доступа.`);
    }
    const data = (await res.json()) as RoomSnapshot | null;
    return data && typeof data === 'object' ? data : null;
  }

  async createRoom(
    initialHeroes: CharacterSheet[],
    dmPinHash: string,
    initialDmState?: Omit<DmSyncPayload, 'updatedAt' | 'updatedBy'>
  ): Promise<void> {
    const now = Date.now();
    const heroesMap: Record<string, RemoteHeroRecord> = {};
    const portraitsMap: Record<string, string> = {};
    for (const hero of initialHeroes) {
      const clean = stripHeavyFieldsForSync(hero);
      const fieldTs: Record<string, number> = {};
      for (const k of Object.keys(clean)) {
        fieldTs[k] = hero.updatedAt || now;
      }
      heroesMap[hero.id] = {
        sheet: clean,
        updatedAt: hero.updatedAt || now,
        updatedBy: this.deviceId,
        fieldTs
      };
      this.lastPushedSheets.set(hero.id, clean);
      if (typeof hero.portraitDataUrl === 'string' && hero.portraitDataUrl.startsWith('data:image/') && hero.portraitDataUrl.length <= 220_000) {
        portraitsMap[hero.id] = hero.portraitDataUrl;
        this.lastPushedPortraits.set(hero.id, hero.portraitDataUrl);
      }
    }

    const payload: RoomSnapshot = {
      meta: {
        code: this.code,
        createdAt: now,
        hostId: this.deviceId,
        updatedAt: now,
        dmPinHash
      },
      heroes: heroesMap,
      ...(Object.keys(portraitsMap).length > 0 ? { portraits: portraitsMap } : {})
    };

    const res = await fetch(this.roomUrl(), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error(`Не удалось создать комнату (${res.status}). Проверьте правила записи Firebase.`);
    }
    this.roomCache = payload;
    this.callbacks.onRemoteHeroIds(Object.keys(heroesMap));

    this.dmChannelKey = `${this.code}_dm_${dmPinHash.slice(0, 12)}`;
    if (initialDmState) {
      await this.pushDmState(initialDmState);
    }
  }

  enableDmChannel(dmPinHash: string): void {
    this.dmChannelKey = `${this.code}_dm_${dmPinHash.slice(0, 12)}`;
    this.openDmEventSource();
  }

  async pushDmState(partial: Omit<DmSyncPayload, 'updatedAt' | 'updatedBy'>): Promise<void> {
    const url = this.dmStateUrl();
    if (this.closed || !url) return;
    const payload: DmSyncPayload = {
      ...partial,
      updatedAt: Date.now(),
      updatedBy: this.deviceId
    };
    await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  }

  private openDmEventSource(): void {
    const url = this.dmStateUrl();
    if (this.closed || !url) return;
    if (this.dmEventSource) {
      this.dmEventSource.close();
      this.dmEventSource = null;
    }

    try {
      const es = new EventSource(url);
      this.dmEventSource = es;

      const handleDmEvt = (evt: Event) => {
        try {
          const parsed = JSON.parse((evt as MessageEvent).data) as { path: string; data: unknown };
          if (!parsed || !parsed.data || typeof parsed.data !== 'object') return;
          const payload = parsed.data as DmSyncPayload;
          if (payload.updatedBy === this.deviceId) return;
          this.callbacks.onRemoteDmState?.(payload);
        } catch {
          // ignore malformed event
        }
      };

      es.addEventListener('put', handleDmEvt);
      es.addEventListener('patch', handleDmEvt);

      es.onerror = () => {
        if (this.closed) return;
        es.close();
        this.dmEventSource = null;
        if (this.dmReconnectTimer !== null) {
          window.clearTimeout(this.dmReconnectTimer);
        }
        this.dmReconnectTimer = window.setTimeout(() => {
          this.dmReconnectTimer = null;
          this.openDmEventSource();
        }, 3000);
      };
    } catch {
      // ignore
    }
  }

  startStream(): void {
    if (this.closed) return;
    this.callbacks.onStatusChange('connecting', null);

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.onOnline);
      window.addEventListener('pagehide', this.onPageHide);
    }

    this.openEventSource();
    if (this.dmChannelKey) {
      this.openDmEventSource();
    }
    this.startHeartbeat();
  }

  async announceMember(name: string, role: RoomRole, heroName?: string | null): Promise<void> {
    if (this.closed) return;
    const cleanName = name.trim() || (role === 'dm' ? 'Мастер' : 'Игрок');
    this.currentMember = { name: cleanName, role, heroName: heroName ?? this.currentMember?.heroName ?? null };
    const record: RoomMember = {
      deviceId: this.deviceId,
      name: cleanName,
      role,
      heroName: this.currentMember.heroName ?? null,
      lastSeen: Date.now()
    };
    if (!this.roomCache.members) this.roomCache.members = {};
    this.roomCache.members[this.deviceId] = record;
    this.emitMembers();
    try {
      await fetch(this.roomUrl(`members/${encodeURIComponent(this.deviceId)}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      });
    } catch {
      // heartbeat will retry
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer !== null) window.clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = window.setInterval(() => {
      if (this.closed || !this.currentMember) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      this.announceMember(this.currentMember.name, this.currentMember.role, this.currentMember.heroName).catch(() => {});
    }, 25000);
  }

  async refreshNow(): Promise<void> {
    await this.reconcileAndReconnect();
  }

  async removeMember(targetDeviceId: string): Promise<void> {
    if (this.closed || !targetDeviceId) return;
    if (this.roomCache.members) {
      delete this.roomCache.members[targetDeviceId];
      this.emitMembers();
    }
    await fetch(this.roomUrl(`members/${encodeURIComponent(targetDeviceId)}`), {
      method: 'DELETE'
    });
  }

  async pruneOfflineMembers(staleMs = 90_000): Promise<void> {
    if (this.closed || !this.roomCache.members) return;
    const now = Date.now();
    const toRemove = Object.values(this.roomCache.members)
      .filter((m) => m && m.deviceId !== this.deviceId && now - (m.lastSeen || 0) >= staleMs)
      .map((m) => m.deviceId);
    if (toRemove.length === 0) return;
    const patchBody: Record<string, null> = {};
    for (const id of toRemove) {
      delete this.roomCache.members[id];
      patchBody[id] = null;
    }
    this.emitMembers();
    await fetch(this.roomUrl('members'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patchBody)
    });
  }

  private openEventSource(): void {
    if (this.closed) return;
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }

    try {
      const es = new EventSource(this.roomUrl());
      this.eventSource = es;

      es.addEventListener('put', (evt) => {
        try {
          const payload = JSON.parse((evt as MessageEvent).data) as { path: string; data: unknown };
          this.callbacks.onStatusChange('connected', null);
          this.handleStreamEvent('put', payload.path, payload.data);
        } catch {
          // ignore malformed event
        }
      });

      es.addEventListener('patch', (evt) => {
        try {
          const payload = JSON.parse((evt as MessageEvent).data) as { path: string; data: unknown };
          this.callbacks.onStatusChange('connected', null);
          this.handleStreamEvent('patch', payload.path, payload.data);
        } catch {
          // ignore malformed event
        }
      });

      es.addEventListener('keep-alive', () => {
        this.callbacks.onStatusChange('connected', null);
      });

      es.addEventListener('cancel', () => {
        this.callbacks.onStatusChange('error', 'Доступ к комнате закрыт правилами Firebase.');
      });

      es.onerror = () => {
        if (this.closed) return;
        this.callbacks.onStatusChange('reconnecting', null);
        es.close();
        this.eventSource = null;
        if (this.reconnectTimer !== null) {
          window.clearTimeout(this.reconnectTimer);
        }
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          this.openEventSource();
        }, 2500);
      };
    } catch (err: unknown) {
      this.callbacks.onStatusChange(
        'error',
        err instanceof Error ? err.message : 'Не удалось открыть поток синхронизации'
      );
    }
  }

  private async reconcileAndReconnect(): Promise<void> {
    if (this.closed) return;
    try {
      const snap = await this.checkRoomExists();
      if (snap) {
        this.roomCache = snap;
        this.emitFullSnapshot(snap);
      }
    } catch {
      // EventSource reconnect will retry
    }
    if (!this.eventSource || this.eventSource.readyState === EventSource.CLOSED) {
      this.openEventSource();
    }
    if (this.dmChannelKey && (!this.dmEventSource || this.dmEventSource.readyState === EventSource.CLOSED)) {
      this.openDmEventSource();
    }
  }

  private handleStreamEvent(kind: 'put' | 'patch', path: string, data: unknown): void {
    if (path === '/') {
      if (kind === 'put') {
        this.roomCache = (data && typeof data === 'object' ? (data as RoomSnapshot) : {}) || {};
        this.emitFullSnapshot(this.roomCache);
      } else if (data && typeof data === 'object') {
        this.applyPatchAtPath(this.roomCache as Record<string, unknown>, data as Record<string, unknown>);
        this.emitFullSnapshot(this.roomCache);
      }
      return;
    }

    const segments = path.split('/').filter(Boolean);
    if (segments[0] === 'heroes') {
      const heroId = segments[1];
      if (!heroId) {
        // Whole heroes object updated
        if (kind === 'put') {
          this.roomCache.heroes = (data && typeof data === 'object' ? (data as Record<string, RemoteHeroRecord>) : {}) || {};
        } else if (data && typeof data === 'object') {
          this.roomCache.heroes = { ...(this.roomCache.heroes || {}), ...(data as Record<string, RemoteHeroRecord>) };
        }
        this.emitAllHeroes();
        return;
      }

      if (!this.roomCache.heroes) this.roomCache.heroes = {};

      if (segments.length === 2) {
        if (data === null) {
          delete this.roomCache.heroes[heroId];
          this.callbacks.onRemoteHeroIds(Object.keys(this.roomCache.heroes));
          return;
        }
        if (kind === 'put') {
          this.roomCache.heroes[heroId] = data as RemoteHeroRecord;
        } else if (data && typeof data === 'object') {
          const existing = (this.roomCache.heroes[heroId] || {}) as unknown as Record<string, unknown>;
          this.applyPatchAtPath(existing, data as Record<string, unknown>);
          this.roomCache.heroes[heroId] = existing as unknown as RemoteHeroRecord;
        }
      } else {
        // Nested path like /heroes/<id>/sheet or /heroes/<id>/fieldTs
        const existing = (this.roomCache.heroes[heroId] || { sheet: { id: heroId }, updatedAt: Date.now(), updatedBy: '' }) as unknown as Record<string, unknown>;
        this.setNestedValue(existing, segments.slice(2), kind, data);
        this.roomCache.heroes[heroId] = existing as unknown as RemoteHeroRecord;
      }

      this.callbacks.onRemoteHeroIds(Object.keys(this.roomCache.heroes));
      const record = this.roomCache.heroes[heroId];
      if (record && record.sheet && record.updatedBy !== this.deviceId) {
        this.lastPushedSheets.set(heroId, stripHeavyFieldsForSync(record.sheet));
        this.callbacks.onRemoteHero(record);
      }
      return;
    }

    if (segments[0] === 'members') {
      const devId = segments[1];
      if (!devId) {
        if (kind === 'put') {
          this.roomCache.members = (data && typeof data === 'object' ? (data as Record<string, RoomMember>) : {}) || {};
        } else if (data && typeof data === 'object') {
          this.roomCache.members = { ...(this.roomCache.members || {}), ...(data as Record<string, RoomMember>) };
        }
      } else {
        if (!this.roomCache.members) this.roomCache.members = {};
        if (data === null) {
          delete this.roomCache.members[devId];
        } else if (segments.length === 2 && kind === 'put') {
          this.roomCache.members[devId] = data as RoomMember;
        } else if (segments.length === 2 && data && typeof data === 'object') {
          this.roomCache.members[devId] = {
            ...(this.roomCache.members[devId] || { deviceId: devId, name: 'Игрок', role: 'player', lastSeen: Date.now() }),
            ...(data as Partial<RoomMember>)
          };
        } else {
          const existing = (this.roomCache.members[devId] || { deviceId: devId, name: 'Игрок', role: 'player', lastSeen: Date.now() }) as unknown as Record<string, unknown>;
          this.setNestedValue(existing, segments.slice(2), kind, data);
          this.roomCache.members[devId] = existing as unknown as RoomMember;
        }
      }
      this.emitMembers();
      return;
    }

    if (segments[0] === 'portraits') {
      const heroId = segments[1];
      if (!this.roomCache.portraits) this.roomCache.portraits = {};
      if (!heroId) {
        if (kind === 'put') {
          this.roomCache.portraits = (data && typeof data === 'object' ? (data as Record<string, string>) : {}) || {};
        } else if (data && typeof data === 'object') {
          this.roomCache.portraits = { ...(this.roomCache.portraits || {}), ...(data as Record<string, string>) };
        }
        this.emitAllPortraits();
      } else if (data === null) {
        delete this.roomCache.portraits[heroId];
        this.lastPushedPortraits.delete(heroId);
        this.callbacks.onRemotePortrait?.(heroId, null);
      } else if (typeof data === 'string') {
        this.roomCache.portraits[heroId] = data;
        this.lastPushedPortraits.set(heroId, data);
        this.callbacks.onRemotePortrait?.(heroId, data);
      }
      return;
    }

    if (segments[0] === 'logs' && data && typeof data === 'object') {
      if (segments.length === 2) {
        this.emitLogIfNew(data as RemoteLogEntry);
      } else if (segments.length === 1) {
        for (const entry of Object.values(data as Record<string, RemoteLogEntry>)) {
          this.emitLogIfNew(entry);
        }
      }
    }
  }

  private applyPatchAtPath(target: Record<string, unknown>, patchObj: Record<string, unknown>): void {
    for (const [rawKey, val] of Object.entries(patchObj)) {
      if (rawKey.includes('/')) {
        const parts = rawKey.split('/').filter(Boolean);
        this.setNestedValue(target, parts, 'put', val);
      } else if (val === null) {
        delete target[rawKey];
      } else {
        target[rawKey] = val;
      }
    }
  }

  private setNestedValue(
    root: Record<string, unknown>,
    parts: string[],
    kind: 'put' | 'patch',
    value: unknown
  ): void {
    let cursor: Record<string, unknown> = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const seg = parts[i];
      if (!cursor[seg] || typeof cursor[seg] !== 'object') {
        cursor[seg] = {};
      }
      cursor = cursor[seg] as Record<string, unknown>;
    }
    const last = parts[parts.length - 1];
    if (kind === 'patch' && value && typeof value === 'object' && !Array.isArray(value)) {
      if (!cursor[last] || typeof cursor[last] !== 'object') {
        cursor[last] = {};
      }
      this.applyPatchAtPath(cursor[last] as Record<string, unknown>, value as Record<string, unknown>);
    } else if (value === null) {
      delete cursor[last];
    } else {
      cursor[last] = value;
    }
  }

  private emitFullSnapshot(snap: RoomSnapshot): void {
    this.emitMembers();
    this.emitAllHeroes();
    this.emitAllPortraits();
    if (snap.logs) {
      const sorted = Object.values(snap.logs).sort((a, b) => (a.ts || 0) - (b.ts || 0));
      for (const entry of sorted.slice(-15)) {
        this.emitLogIfNew(entry);
      }
    }
  }

  private emitAllPortraits(): void {
    const portraits = this.roomCache.portraits || {};
    for (const [heroId, dataUrl] of Object.entries(portraits)) {
      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        this.lastPushedPortraits.set(heroId, dataUrl);
        this.callbacks.onRemotePortrait?.(heroId, dataUrl);
      }
    }
  }

  private emitMembers(): void {
    const raw = this.roomCache.members || {};
    const list = Object.values(raw)
      .filter((m): m is RoomMember => Boolean(m && typeof m.name === 'string'))
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === 'dm' ? -1 : 1;
        return (b.lastSeen || 0) - (a.lastSeen || 0);
      });
    this.callbacks.onMembersChange?.(list);
  }

  hydrateSnapshot(snap: RoomSnapshot): void {
    this.roomCache = snap;
    this.emitFullSnapshot(snap);
  }

  private emitAllHeroes(): void {
    const heroes = this.roomCache.heroes || {};
    this.callbacks.onRemoteHeroIds(Object.keys(heroes));
    for (const record of Object.values(heroes)) {
      if (record && record.sheet && record.sheet.id) {
        this.lastPushedSheets.set(record.sheet.id, stripHeavyFieldsForSync(record.sheet));
        this.callbacks.onRemoteHero(record);
      }
    }
  }

  private emitLogIfNew(entry: RemoteLogEntry): void {
    if (!entry || !entry.id || entry.by === this.deviceId || this.seenLogIds.has(entry.id)) return;
    this.seenLogIds.add(entry.id);
    this.callbacks.onRemoteLog(entry);
  }

  async removeHeroFromRoom(heroId: string): Promise<void> {
    if (this.closed || !heroId) return;
    if (this.roomCache.heroes) {
      delete this.roomCache.heroes[heroId];
    }
    if (this.roomCache.portraits) {
      delete this.roomCache.portraits[heroId];
    }
    this.lastPushedSheets.delete(heroId);
    this.lastPushedPortraits.delete(heroId);
    this.callbacks.onRemoteHeroIds(Object.keys(this.roomCache.heroes || {}));
    await Promise.all([
      fetch(this.roomUrl(`heroes/${encodeURIComponent(heroId)}`), { method: 'DELETE' }),
      fetch(this.roomUrl(`portraits/${encodeURIComponent(heroId)}`), { method: 'DELETE' }).catch(() => {})
    ]);
  }

  async syncMissingPortraits(localHeroes: CharacterSheet[]): Promise<void> {
    if (this.closed) return;
    const roomHeroes = this.roomCache.heroes || {};
    const roomPortraits = this.roomCache.portraits || {};
    for (const hero of localHeroes) {
      if (!roomHeroes[hero.id] || roomPortraits[hero.id] || !hero.portraitDataUrl) continue;
      const ready = await compressPortraitForSync(hero.portraitDataUrl);
      if (!ready || this.closed) continue;
      this.lastPushedPortraits.set(hero.id, ready);
      if (!this.roomCache.portraits) this.roomCache.portraits = {};
      this.roomCache.portraits[hero.id] = ready;
      fetch(this.roomUrl(`portraits/${encodeURIComponent(hero.id)}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ready)
      }).catch(() => {});
    }
  }

  async pushHeroUpdate(sheet: CharacterSheet, logMessage?: string): Promise<void> {
    if (this.closed) return;
    const clean = stripHeavyFieldsForSync(sheet);
    const prev = this.lastPushedSheets.get(sheet.id);
    const now = Date.now();

    // Sync portrait separately ONLY when it changes (auto-compressing large images)
    const rawPortrait = typeof sheet.portraitDataUrl === 'string' ? sheet.portraitDataUrl : '';
    const nextPortrait = rawPortrait ? (await compressPortraitForSync(rawPortrait)) || '' : '';
    const prevPortrait = this.lastPushedPortraits.get(sheet.id) || '';
    if (nextPortrait !== prevPortrait) {
      if (nextPortrait) {
        this.lastPushedPortraits.set(sheet.id, nextPortrait);
        if (!this.roomCache.portraits) this.roomCache.portraits = {};
        this.roomCache.portraits[sheet.id] = nextPortrait;
        fetch(this.roomUrl(`portraits/${encodeURIComponent(sheet.id)}`), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextPortrait)
        }).catch(() => {});
      } else if (prevPortrait) {
        this.lastPushedPortraits.delete(sheet.id);
        if (this.roomCache.portraits) delete this.roomCache.portraits[sheet.id];
        fetch(this.roomUrl(`portraits/${encodeURIComponent(sheet.id)}`), {
          method: 'DELETE'
        }).catch(() => {});
      }
    }

    if (!prev || !this.roomCache.heroes?.[sheet.id]) {
      const fieldTs: Record<string, number> = {};
      for (const k of Object.keys(clean)) {
        fieldTs[k] = now;
      }
      const record: RemoteHeroRecord = {
        sheet: clean,
        updatedAt: now,
        updatedBy: this.deviceId,
        fieldTs
      };
      this.lastPushedSheets.set(sheet.id, clean);
      if (!this.roomCache.heroes) this.roomCache.heroes = {};
      this.roomCache.heroes[sheet.id] = record;

      await fetch(this.roomUrl(`heroes/${encodeURIComponent(sheet.id)}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      });
    } else {
      // Send only changed fields via multi-location Firebase PATCH
      const patchBody: Record<string, unknown> = {};
      let hasDiff = false;
      for (const [k, v] of Object.entries(clean)) {
        if (stableJson((prev as unknown as Record<string, unknown>)[k]) !== stableJson(v)) {
          patchBody[`sheet/${k}`] = v;
          patchBody[`fieldTs/${k}`] = now;
          hasDiff = true;
        }
      }
      if (!hasDiff) return;
      patchBody.updatedAt = now;
      patchBody.updatedBy = this.deviceId;
      this.lastPushedSheets.set(sheet.id, clean);

      await fetch(this.roomUrl(`heroes/${encodeURIComponent(sheet.id)}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchBody)
      });
    }

    if (logMessage) {
      const nowDate = new Date();
      const time = `${String(nowDate.getHours()).padStart(2, '0')}:${String(nowDate.getMinutes()).padStart(2, '0')}`;
      const logId = `l_${now}_${Math.random().toString(36).slice(2, 6)}`;
      const logEntry: RemoteLogEntry = {
        id: logId,
        time,
        actor: sheet.name,
        message: logMessage,
        ts: now,
        by: this.deviceId
      };
      this.seenLogIds.add(logId);
      fetch(this.roomUrl(`logs/${encodeURIComponent(logId)}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logEntry)
      }).catch(() => {});
    }
  }

  disconnect(): void {
    if (!this.closed && this.currentMember) {
      fetch(this.roomUrl(`members/${encodeURIComponent(this.deviceId)}`), {
        method: 'DELETE',
        keepalive: true
      }).catch(() => {});
    }
    this.closed = true;
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.dmReconnectTimer !== null) {
      window.clearTimeout(this.dmReconnectTimer);
      this.dmReconnectTimer = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    if (this.dmEventSource) {
      this.dmEventSource.close();
      this.dmEventSource = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.onOnline);
      window.removeEventListener('pagehide', this.onPageHide);
    }
  }
}
