import React, { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ModalDialog } from './ModalDialog';
import { Icon } from './Icons';
import { QrCodeSvg } from './QrCodeSvg';
import {
  buildRoomInviteUrl,
  generateDmPin,
  getLocalDeviceId,
  isValidFirebaseDbUrl,
  loadLastRoomSession,
  normalizeDmPin,
  normalizeRoomCode
} from '../sync/roomSync';

export const RoomSyncModal: React.FC = () => {
  const {
    roomModalOpen,
    setRoomModalOpen,
    roomDbUrl,
    setRoomDbUrl,
    roomCode,
    roomRole,
    roomDmPin,
    roomMemberName,
    roomMembers,
    roomStatus,
    roomError,
    roomHeroIds,
    selectedRoomHeroId,
    pendingJoinCode,
    setRoomMemberName,
    selectRoomHero,
    createRoom,
    joinRoom,
    elevateToDm,
    leaveRoom,
    refreshRoom,
    removeRoomMember,
    pruneOfflineRoomMembers,
    removeHeroFromRoom,
    pushHeroToRoom,
    characters,
    openCharacterSheet,
    setView
  } = useAppStore();

  const [tab, setTab] = useState<'join' | 'host'>('host');
  const [codeInput, setCodeInput] = useState('');
  const [nameDraft, setNameDraft] = useState(roomMemberName);
  const [hostPinInput, setHostPinInput] = useState(() => generateDmPin());
  const [joinAsDm, setJoinAsDm] = useState(false);
  const [joinPinInput, setJoinPinInput] = useState('');
  const [elevateOpen, setElevateOpen] = useState(false);
  const [elevatePinInput, setElevatePinInput] = useState('');
  const [dbUrlDraft, setDbUrlDraft] = useState(roomDbUrl);
  const [dbConfigOpen, setDbConfigOpen] = useState(!isValidFirebaseDbUrl(roomDbUrl));
  const [copiedKey, setCopiedKey] = useState<'link' | 'code' | 'pin' | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const localDeviceId = useMemo(() => getLocalDeviceId(), []);

  useEffect(() => {
    setNameDraft(roomMemberName);
  }, [roomMemberName]);

  const lastSession = useMemo(() => loadLastRoomSession(), [roomModalOpen, roomCode]);

  useEffect(() => {
    setDbUrlDraft(roomDbUrl);
    if (!isValidFirebaseDbUrl(roomDbUrl)) {
      setDbConfigOpen(true);
    }
  }, [roomDbUrl]);

  useEffect(() => {
    if (pendingJoinCode) {
      setTab('join');
      setCodeInput(pendingJoinCode);
    }
  }, [pendingJoinCode]);

  useEffect(() => {
    if (!copiedKey) return;
    const t = window.setTimeout(() => setCopiedKey(null), 2000);
    return () => window.clearTimeout(t);
  }, [copiedKey]);

  const dbValid = isValidFirebaseDbUrl(roomDbUrl);
  const nameValid = nameDraft.trim().length >= 2;
  const inviteUrl = roomCode ? buildRoomInviteUrl(roomCode, roomDbUrl) : '';
  const syncedHeroes = useMemo(
    () => characters.filter((c) => roomHeroIds.includes(c.id)),
    [characters, roomHeroIds]
  );
  const unsyncedHeroes = useMemo(
    () => characters.filter((c) => !roomHeroIds.includes(c.id)),
    [characters, roomHeroIds]
  );

  const handleSaveDbUrl = () => {
    setRoomDbUrl(dbUrlDraft);
    if (isValidFirebaseDbUrl(dbUrlDraft.trim())) {
      setDbConfigOpen(false);
    }
  };

  const handleCreateRoom = async () => {
    if (nameDraft.trim() !== roomMemberName) {
      setRoomMemberName(nameDraft);
    }
    setBusy(true);
    try {
      await createRoom(hostPinInput);
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (nameDraft.trim() !== roomMemberName) {
      setRoomMemberName(nameDraft);
    }
    setBusy(true);
    try {
      await joinRoom(codeInput, joinAsDm ? 'dm' : 'player', joinAsDm ? joinPinInput : undefined);
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshRoom();
    } finally {
      setRefreshing(false);
    }
  };

  const handleElevateToDm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const ok = await elevateToDm(elevatePinInput);
      if (ok) {
        setElevateOpen(false);
        setElevatePinInput('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (text: string, key: 'link' | 'code' | 'pin') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopiedKey(key);
      } catch {
        // ignore
      }
      document.body.removeChild(ta);
    }
  };

  const statusMeta =
    roomStatus === 'connected'
      ? { label: 'Подключено', dotClass: 'bg-[var(--status-hp)]' }
      : roomStatus === 'connecting' || roomStatus === 'reconnecting'
        ? { label: roomStatus === 'connecting' ? 'Подключение…' : 'Переподключение…', dotClass: 'bg-[var(--status-warn)]' }
        : roomStatus === 'error'
          ? { label: 'Ошибка связи', dotClass: 'bg-[var(--status-danger)]' }
          : { label: 'Офлайн (IndexedDB)', dotClass: 'bg-[var(--fg-muted)]' };

  return (
    <ModalDialog
      open={roomModalOpen}
      onClose={() => setRoomModalOpen(false)}
      title="Онлайн-комната стола"
      subtitle="Живая синхронизация Стола Мастера (ПК / планшет) и листов игроков на телефонах"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-6">
        {/* Connection Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)] text-xs">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dotClass}`} />
            <span className="font-semibold text-[var(--fg-primary)]">{statusMeta.label}</span>
            {roomCode && roomRole && (
              <span className="text-[var(--fg-muted)]">
                · {roomRole === 'dm' ? 'Мастер' : 'Игрок'}
              </span>
            )}
          </div>
          {roomCode ? (
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="text-[11px] font-semibold text-[var(--accent-bronze)] hover:underline cursor-pointer disabled:opacity-50"
            >
              {refreshing ? 'Обновление…' : 'Обновить'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setDbConfigOpen((v) => !v)}
              className="text-[11px] text-[var(--fg-muted)] hover:text-[var(--accent-bronze)] underline underline-offset-4 cursor-pointer"
            >
              {dbConfigOpen ? 'Скрыть настройки Firebase' : dbValid ? 'Сервер Firebase настроен' : 'Настроить Firebase'}
            </button>
          )}
        </div>

        {/* Error banner */}
        {roomError && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[var(--status-danger-soft)] border border-[var(--status-danger)]/35 text-xs text-[var(--status-danger)]">
            {roomError}
          </div>
        )}

        {/* CONNECTED VIEW */}
        {roomCode ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {inviteUrl && <QrCodeSvg value={inviteUrl} size={160} className="shrink-0" />}
              <div className="flex-1 min-w-0 w-full space-y-3 text-center sm:text-left">
                <div className="flex flex-wrap items-end justify-center sm:justify-start gap-x-6 gap-y-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                      Код комнаты
                    </div>
                    <div className="mt-1 font-mono text-3xl font-bold tracking-[0.2em] text-[var(--fg-primary)] tabular">
                      {roomCode}
                    </div>
                  </div>
                  {roomRole === 'dm' && roomDmPin && (
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-bronze)]">
                        ПИН Мастера
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(roomDmPin, 'pin')}
                        title="Скопировать ПИН Мастера для входа с планшета"
                        className="mt-1 font-mono text-2xl font-bold tracking-[0.18em] text-[var(--fg-primary)] hover:text-[var(--accent-bronze)] tabular cursor-pointer"
                      >
                        {copiedKey === 'pin' ? 'Скопир.' : roomDmPin}
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                  {roomRole === 'dm'
                    ? 'Игроки по QR/ссылке видят только свои листы (Стол Мастера скрыт). Чтобы открыть свой Стол Мастера на планшете (с заметками, сценами, боссами и боем), введи ПИН Мастера.'
                    : 'Ты подключён как Игрок. Изменения ХП, ячеек, концентрации, состояний, монет и рюкзака синхронизируются со Столом Мастера.'}
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(inviteUrl, 'link')}
                    className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
                  >
                    <Icon name={copiedKey === 'link' ? 'check' : 'chain'} className="w-3.5 h-3.5" />
                    {copiedKey === 'link' ? 'Ссылка скопирована' : 'Копировать ссылку'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(roomCode, 'code')}
                    className="btn-chamfer btn-chamfer-sm text-xs"
                  >
                    {copiedKey === 'code' ? 'Код скопирован' : 'Копировать код'}
                  </button>
                </div>
              </div>
            </div>

            {/* Online Members & Name Bar */}
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    Кто в комнате ({roomMembers.length})
                  </h3>
                  {roomRole === 'dm' &&
                    (() => {
                      const offlineCount = roomMembers.filter(
                        (m) => m.deviceId !== localDeviceId && Date.now() - (m.lastSeen || 0) >= 90_000
                      ).length;
                      return offlineCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => pruneOfflineRoomMembers()}
                          className="text-[11px] font-semibold text-[var(--status-danger)] hover:underline cursor-pointer"
                        >
                          Убрать офлайн ({offlineCount})
                        </button>
                      ) : null;
                    })()}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setRoomMemberName(nameDraft);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onBlur={() => {
                      if (nameDraft.trim() !== roomMemberName) setRoomMemberName(nameDraft);
                    }}
                    placeholder={roomRole === 'dm' ? 'Твоё имя (Мастер)' : 'Как тебя зовут?'}
                    maxLength={32}
                    className="w-36 sm:w-44 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)]"
                  />
                  {nameDraft.trim() !== roomMemberName && (
                    <button
                      type="submit"
                      className="btn-chamfer btn-chamfer-sm text-[11px]"
                    >
                      Ок
                    </button>
                  )}
                </form>
              </div>

              {roomMembers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {roomMembers.map((m) => {
                    const isOnline = Date.now() - (m.lastSeen || 0) < 90_000;
                    const isMe = m.deviceId === localDeviceId;
                    return (
                      <span
                        key={m.deviceId}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
                      >
                        <span
                          aria-hidden="true"
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isOnline ? 'bg-[var(--status-hp)]' : 'bg-[var(--fg-muted)]/50'
                          }`}
                        />
                        <span className="font-semibold">{m.name}</span>
                        <span className="text-[11px] text-[var(--fg-muted)]">
                          {m.role === 'dm' ? 'Мастер' : m.heroName ? `· ${m.heroName}` : 'Игрок'}
                          {isMe ? ' (вы)' : ''}
                        </span>
                        {roomRole === 'dm' && !isMe && (
                          <button
                            type="button"
                            onClick={() => removeRoomMember(m.deviceId)}
                            aria-label={`Удалить ${m.name} из списка`}
                            title="Убрать из списка комнаты"
                            className="ml-0.5 px-1 rounded text-[var(--fg-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)] cursor-pointer leading-none"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Prominent push-my-hero banner if user has local heroes not yet in the room */}
            {unsyncedHeroes.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[var(--accent-bronze-soft)] border border-[var(--border-strong)] space-y-2.5">
                <div className="text-xs font-semibold text-[var(--fg-primary)]">
                  Посадить своего героя за стол (чтобы Мастер видел его лист):
                </div>
                <div className="flex flex-wrap gap-2">
                  {unsyncedHeroes.map((hero) => (
                    <button
                      key={hero.id}
                      type="button"
                      onClick={() => pushHeroToRoom(hero.id)}
                      className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
                    >
                      <Icon name="plus" className="w-3.5 h-3.5" />
                      Отправить: {hero.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Player -> DM Elevation (for DM opening invite link on a Tablet!) */}
            {roomRole === 'player' && (
              <div className="pt-4 border-t border-[var(--border-subtle)]">
                {!elevateOpen ? (
                  <button
                    type="button"
                    onClick={() => setElevateOpen(true)}
                    className="text-xs font-semibold text-[var(--fg-secondary)] hover:text-[var(--accent-bronze)] underline underline-offset-4 cursor-pointer"
                  >
                    Я Мастер — войти на этом устройстве по ПИН-коду
                  </button>
                ) : (
                  <form onSubmit={handleElevateToDm} className="space-y-2.5">
                    <div className="text-xs font-semibold text-[var(--fg-primary)]">
                      Вход Мастера (откроет Стол Мастера, заметки, сцены и трекер боя)
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        inputMode="numeric"
                        value={elevatePinInput}
                        onChange={(e) => setElevatePinInput(normalizeDmPin(e.target.value))}
                        placeholder="ПИН-код (4–6 цифр)"
                        maxLength={6}
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] font-mono text-sm tracking-[0.2em] text-[var(--fg-primary)]"
                      />
                      <button
                        type="submit"
                        disabled={busy || elevatePinInput.length < 4}
                        className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs shrink-0 disabled:opacity-50"
                      >
                        Войти
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setElevateOpen(false);
                          setElevatePinInput('');
                        }}
                        className="btn-chamfer btn-chamfer-sm text-xs shrink-0"
                      >
                        Отмена
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Synced Heroes in Room */}
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Герои в комнате ({syncedHeroes.length})
                </h3>
                {roomRole === 'dm' && (
                  <button
                    type="button"
                    onClick={() => {
                      setView('dm-table');
                      setRoomModalOpen(false);
                    }}
                    className="text-xs font-semibold text-[var(--accent-bronze)] hover:underline cursor-pointer"
                  >
                    Открыть Стол Мастера →
                  </button>
                )}
              </div>

              {syncedHeroes.length === 0 ? (
                <p className="text-xs text-[var(--fg-muted)]">
                  Пока нет героев в комнате. Отправьте персонажа ниже или создайте его в Конструкторе.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                  {syncedHeroes.map((hero) => {
                    const isSelected = selectedRoomHeroId === hero.id;
                    return (
                      <div key={hero.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[var(--fg-primary)] truncate">
                            {hero.name}
                          </div>
                          {roomRole === 'dm' ? (
                            <div className="text-[11px] text-[var(--fg-muted)] tabular">
                              ХП {hero.currentHp}/{hero.maxHp}
                              {hero.tempHp > 0 ? ` (+${hero.tempHp})` : ''} · {hero.level} ур.
                              {hero.playerName ? ` · ${hero.playerName}` : ''}
                            </div>
                          ) : (
                            <div className="text-[11px] text-[var(--fg-muted)] truncate">
                              {hero.playerName ? `Игрок: ${hero.playerName}` : 'Персонаж комнаты'}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (roomRole === 'player') {
                                selectRoomHero(hero.id);
                              } else {
                                openCharacterSheet(hero.id);
                              }
                              setRoomModalOpen(false);
                            }}
                            className={`btn-chamfer btn-chamfer-sm text-xs ${
                              roomRole === 'player' && isSelected ? 'btn-chamfer-primary' : ''
                            }`}
                          >
                            {roomRole === 'player' ? (isSelected ? 'Открыть лист' : 'Выбрать') : 'Открыть лист'}
                          </button>
                          {roomRole === 'dm' && (
                            <button
                              type="button"
                              onClick={() => removeHeroFromRoom(hero.id)}
                              aria-label={`Убрать ${hero.name} из комнаты`}
                              title="Убрать героя из комнаты (чтобы больше не появлялся)"
                              className="p-1.5 rounded-lg border border-[var(--border-subtle)] text-[var(--fg-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)] cursor-pointer"
                            >
                              <Icon name="trash" className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Disconnect */}
            <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <span className="text-[11px] text-[var(--fg-muted)]">
                Все герои сохранены локально в IndexedDB.
              </span>
              <button
                type="button"
                onClick={leaveRoom}
                className="px-3 py-1.5 rounded-lg border border-[var(--status-danger)]/40 text-xs font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)] cursor-pointer"
              >
                Отключиться
              </button>
            </div>
          </div>
        ) : (
          /* OFFLINE / CONNECT VIEW */
          <div className="space-y-6">
            {/* Firebase URL setup block */}
            {dbConfigOpen && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
                <div className="text-xs font-semibold text-[var(--fg-primary)]">
                  Адрес Firebase Realtime Database
                </div>
                <p className="text-[11px] text-[var(--fg-secondary)] leading-relaxed">
                  Мастер один раз указывает URL своей бесплатной базы Firebase (инструкция в файле DEPLOY.md). Игрокам вводить адрес не нужно — он автоматически вшивается в QR-код и ссылку.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={dbUrlDraft}
                    onChange={(e) => setDbUrlDraft(e.target.value)}
                    placeholder="https://my-grimoire-default-rtdb.europe-west1.firebasedatabase.app"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveDbUrl}
                    className="btn-chamfer btn-chamfer-sm text-xs shrink-0"
                  >
                    Сохранить
                  </button>
                </div>
              </div>
            )}

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTab('host')}
                className={`px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  tab === 'host'
                    ? 'bg-[var(--accent-bronze-soft)] border-[var(--border-strong)] text-[var(--fg-primary)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                }`}
              >
                Создать стол (Мастер)
              </button>
              <button
                type="button"
                onClick={() => setTab('join')}
                className={`px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  tab === 'join'
                    ? 'bg-[var(--accent-bronze-soft)] border-[var(--border-strong)] text-[var(--fg-primary)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                }`}
              >
                Войти по коду
              </button>
            </div>

            {/* Display Name (required before creating/joining room) */}
            <div>
              <label
                htmlFor="room-member-name"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5"
              >
                Твоё имя в комнате <span className="text-[var(--status-danger)]">*</span>
              </label>
              <input
                id="room-member-name"
                type="text"
                required
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={() => {
                  if (nameDraft.trim() !== roomMemberName) setRoomMemberName(nameDraft);
                }}
                placeholder={tab === 'host' ? 'Например, Миша (Мастер)' : 'Введи своё имя (например, Аня или Дима)'}
                maxLength={32}
                className={`w-full px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] ${
                  !nameValid ? 'border-[var(--status-warn)]' : 'border-[var(--border-strong)]'
                }`}
              />
              {!nameValid && (
                <p className="mt-1 text-[11px] text-[var(--status-warn)]">
                  Укажи имя (минимум 2 буквы) — без него войти в комнату нельзя.
                </p>
              )}
            </div>

            {tab === 'host' ? (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="dm-pin-create"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5"
                  >
                    ПИН-код Мастера (4–6 цифр, для входа с планшета)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="dm-pin-create"
                      type="text"
                      inputMode="numeric"
                      value={hostPinInput}
                      onChange={(e) => setHostPinInput(normalizeDmPin(e.target.value))}
                      maxLength={6}
                      placeholder="4829"
                      className="w-40 px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] font-mono text-base font-bold tracking-[0.2em] text-[var(--fg-primary)] tabular"
                    />
                    <button
                      type="button"
                      onClick={() => setHostPinInput(generateDmPin())}
                      className="text-xs text-[var(--fg-muted)] hover:text-[var(--accent-bronze)] underline underline-offset-4 cursor-pointer"
                    >
                      Другой ПИН
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                  Игроки по QR-коду войдут только к своим листам (Стол Мастера у них скрыт). По этому ПИН-коду ты сможешь открыть свой Стол Мастера на планшете с живой синхронизацией заметок, сцен, боссов и трекера боя.
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={busy || !dbValid || !nameValid || hostPinInput.length < 4}
                    onClick={handleCreateRoom}
                    className="btn-chamfer btn-chamfer-primary text-xs disabled:opacity-50"
                  >
                    <Icon name="users" className="w-4 h-4" />
                    {busy ? 'Создание…' : 'Создать онлайн-комнату'}
                  </button>
                  {lastSession && dbValid && nameValid && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => joinRoom(lastSession.code, lastSession.role, lastSession.dmPin)}
                      className="btn-chamfer text-xs disabled:opacity-50"
                    >
                      Вернуться в {lastSession.code} ({lastSession.role === 'dm' ? 'Мастер' : 'Игрок'})
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleJoinRoom} className="space-y-4">
                <div>
                  <label
                    htmlFor="room-code-input"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5"
                  >
                    Код комнаты от Мастера
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="room-code-input"
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(normalizeRoomCode(e.target.value))}
                      placeholder="Например, K7M2P"
                      maxLength={8}
                      autoComplete="off"
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] font-mono text-base font-bold tracking-[0.18em] uppercase text-[var(--fg-primary)] placeholder:font-sans placeholder:tracking-normal placeholder:font-normal placeholder:text-xs placeholder:text-[var(--fg-muted)]"
                    />
                    <button
                      type="submit"
                      disabled={busy || !dbValid || !nameValid || codeInput.length < 4 || (joinAsDm && joinPinInput.length < 4)}
                      className="btn-chamfer btn-chamfer-primary text-xs shrink-0 disabled:opacity-50"
                    >
                      {busy ? 'Вход…' : 'Войти'}
                    </button>
                  </div>
                </div>

                {/* Role toggle for DM joining from Tablet */}
                <div className="space-y-2.5">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--fg-secondary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={joinAsDm}
                      onChange={(e) => setJoinAsDm(e.target.checked)}
                      className="rounded border-[var(--border-strong)]"
                    />
                    <span>Войти как Мастер (для планшета / второго экрана)</span>
                  </label>

                  {joinAsDm && (
                    <div>
                      <input
                        type="password"
                        inputMode="numeric"
                        value={joinPinInput}
                        onChange={(e) => setJoinPinInput(normalizeDmPin(e.target.value))}
                        placeholder="ПИН-код Мастера (4–6 цифр)"
                        maxLength={6}
                        className="w-56 px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] font-mono text-sm font-bold tracking-[0.2em] text-[var(--fg-primary)]"
                      />
                    </div>
                  )}
                </div>

                <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                  {joinAsDm
                    ? 'После ввода ПИН-кода откроется Стол Мастера и подтянутся заметки, сцены, созданные боссы и трекер боя.'
                    : 'После входа вы сможете открыть своего героя из комнаты Мастера или отправить в комнату персонажа с этого устройства.'}
                </p>
              </form>
            )}

            {/* Offline assurance */}
            <div className="pt-3 border-t border-[var(--border-subtle)] text-[11px] text-[var(--fg-muted)] leading-relaxed">
              Без подключения к комнате «Гримуар» полностью работает офлайн: все герои хранятся в локальной базе IndexedDB, а вкладки одного браузера синхронизируются через BroadcastChannel.
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
