import type { CharacterSheet } from '../types/dnd';

export type RoomRole = 'dm' | 'player';
export type RoomStatus = 'offline' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface RemoteLogEntry {
  id: string;
  time: string;
  actor: string;
  message: string;
  ts: number;
  by: string;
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
  };
  heroes?: Record<string, RemoteHeroRecord>;
  logs?: Record<string, RemoteLogEntry>;
}

const DB_URL_STORAGE_KEY = 'grimoire-firebase-db-url-v1';
const DEVICE_ID_STORAGE_KEY = 'grimoire-device-id-v1';
const LAST_ROOM_STORAGE_KEY = 'grimoire-last-room-v1';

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

export function saveLastRoomSession(session: { code: string; role: RoomRole } | null): void {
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

export function loadLastRoomSession(): { code: string; role: RoomRole } | null {
  try {
    const raw = localStorage.getItem(LAST_ROOM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.code === 'string' && (parsed?.role === 'dm' || parsed?.role === 'player')) {
      return { code: normalizeRoomCode(parsed.code), role: parsed.role };
    }
    return null;
  } catch {
    return null;
  }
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
  onRemoteHeroIds: (heroIds: string[]) => void;
  onRemoteLog: (entry: RemoteLogEntry) => void;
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
  private closed = false;
  private reconnectTimer: number | null = null;
  private roomCache: RoomSnapshot = {};
  private lastPushedSheets = new Map<string, CharacterSheet>();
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

  async checkRoomExists(): Promise<RoomSnapshot | null> {
    const res = await fetch(this.roomUrl(), { method: 'GET' });
    if (!res.ok) {
      throw new Error(`Ошибка Firebase (${res.status}). Проверьте URL и правила доступа.`);
    }
    const data = (await res.json()) as RoomSnapshot | null;
    return data && typeof data === 'object' ? data : null;
  }

  async createRoom(initialHeroes: CharacterSheet[]): Promise<void> {
    const now = Date.now();
    const heroesMap: Record<string, RemoteHeroRecord> = {};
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
    }

    const payload: RoomSnapshot = {
      meta: {
        code: this.code,
        createdAt: now,
        hostId: this.deviceId,
        updatedAt: now
      },
      heroes: heroesMap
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
  }

  startStream(): void {
    if (this.closed) return;
    this.callbacks.onStatusChange('connecting', null);

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.onOnline);
    }

    this.openEventSource();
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
    this.emitAllHeroes();
    if (snap.logs) {
      const sorted = Object.values(snap.logs).sort((a, b) => (a.ts || 0) - (b.ts || 0));
      for (const entry of sorted.slice(-15)) {
        this.emitLogIfNew(entry);
      }
    }
  }

  private emitAllHeroes(): void {
    const heroes = this.roomCache.heroes || {};
    this.callbacks.onRemoteHeroIds(Object.keys(heroes));
    for (const record of Object.values(heroes)) {
      if (record && record.sheet && record.updatedBy !== this.deviceId) {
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

  async pushHeroUpdate(sheet: CharacterSheet, logMessage?: string): Promise<void> {
    if (this.closed) return;
    const clean = stripHeavyFieldsForSync(sheet);
    const prev = this.lastPushedSheets.get(sheet.id);
    const now = Date.now();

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
    this.closed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.onOnline);
    }
  }
}
