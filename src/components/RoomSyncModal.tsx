import React, { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ModalDialog } from './ModalDialog';
import { Icon } from './Icons';
import { QrCodeSvg } from './QrCodeSvg';
import {
  buildRoomInviteUrl,
  isValidFirebaseDbUrl,
  loadLastRoomSession,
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
    roomStatus,
    roomError,
    roomHeroIds,
    pendingJoinCode,
    createRoom,
    joinRoom,
    leaveRoom,
    pushHeroToRoom,
    characters,
    openCharacterSheet,
    setView
  } = useAppStore();

  const [tab, setTab] = useState<'join' | 'host'>('host');
  const [codeInput, setCodeInput] = useState('');
  const [dbUrlDraft, setDbUrlDraft] = useState(roomDbUrl);
  const [dbConfigOpen, setDbConfigOpen] = useState(!isValidFirebaseDbUrl(roomDbUrl));
  const [copiedKey, setCopiedKey] = useState<'link' | 'code' | null>(null);
  const [busy, setBusy] = useState(false);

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
    setBusy(true);
    try {
      await createRoom();
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setBusy(true);
    try {
      await joinRoom(codeInput, 'player');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (text: string, key: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
    } catch {
      // Fallback for restricted clipboards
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
      subtitle="Живая двусторонняя синхронизация Стола Мастера и листов игроков на телефонах"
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
          {!roomCode && (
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
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                    Код комнаты
                  </div>
                  <div className="mt-1 font-mono text-3xl font-bold tracking-[0.2em] text-[var(--fg-primary)] tabular">
                    {roomCode}
                  </div>
                </div>
                <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                  Игроки сканируют QR-код камерой телефона или открывают ссылку. Изменения ХП, ячеек, концентрации, состояний, монет и рюкзака обновляются в обе стороны.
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
                  {syncedHeroes.map((hero) => (
                    <div key={hero.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--fg-primary)] truncate">
                          {hero.name}
                        </div>
                        <div className="text-[11px] text-[var(--fg-muted)] tabular">
                          ХП {hero.currentHp}/{hero.maxHp}
                          {hero.tempHp > 0 ? ` (+${hero.tempHp})` : ''} · {hero.level} ур.
                          {hero.playerName ? ` · ${hero.playerName}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          openCharacterSheet(hero.id);
                          setRoomModalOpen(false);
                        }}
                        className="btn-chamfer btn-chamfer-sm text-xs shrink-0"
                      >
                        Открыть лист
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Local heroes not yet pushed to room */}
              {unsyncedHeroes.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                    Отправить своего героя в комнату
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {unsyncedHeroes.map((hero) => (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => pushHeroToRoom(hero.id)}
                        className="btn-chamfer btn-chamfer-sm text-xs"
                      >
                        <Icon name="plus" className="w-3.5 h-3.5" />
                        {hero.name}
                      </button>
                    ))}
                  </div>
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
                Войти по коду (Игрок)
              </button>
            </div>

            {tab === 'host' ? (
              <div className="space-y-4">
                <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                  Создаёт комнату с коротким кодом и QR-кодом. Текущие герои из библиотеки ({characters.length}) станут доступны игрокам, а любые изменения ХП, ячеек, состояний, монет и рюкзака будут синхронизироваться в реальном времени.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={busy || !dbValid}
                    onClick={handleCreateRoom}
                    className="btn-chamfer btn-chamfer-primary text-xs disabled:opacity-50"
                  >
                    <Icon name="users" className="w-4 h-4" />
                    {busy ? 'Создание…' : 'Создать онлайн-комнату'}
                  </button>
                  {lastSession && dbValid && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => joinRoom(lastSession.code, lastSession.role)}
                      className="btn-chamfer text-xs disabled:opacity-50"
                    >
                      Вернуться в {lastSession.code}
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
                      disabled={busy || !dbValid || codeInput.length < 4}
                      className="btn-chamfer btn-chamfer-primary text-xs shrink-0 disabled:opacity-50"
                    >
                      {busy ? 'Вход…' : 'Войти'}
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
                  После входа вы сможете открыть своего героя из комнаты Мастера или отправить в комнату персонажа, созданного на этом телефоне.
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
