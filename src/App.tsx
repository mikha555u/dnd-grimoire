import React, { useEffect, useRef, useState } from 'react';
import { APP_THEMES, useAppStore } from './store/useAppStore';
import { onTabsSync } from './db/storage';
import { Icon } from './components/Icons';
import { DiceTray } from './components/DiceTray';
import { RoomSyncModal } from './components/RoomSyncModal';
import { LibraryView } from './views/LibraryView';
import { CharacterWizardView } from './views/CharacterWizardView';
import { CharacterSheetView } from './views/CharacterSheetView';
import { DmTableView } from './views/DmTableView';

const ENABLE_VIRTUAL_DICE = false;

export const App: React.FC = () => {
  const {
    view,
    setView,
    theme,
    setTheme,
    loading,
    error,
    init,
    reloadCharacters,
    characters,
    activeCharacterId,
    startNewWizard,
    roomCode,
    roomRole,
    roomStatus,
    roomHeroIds,
    selectedRoomHeroId,
    setRoomModalOpen
  } = useAppStore();

  const isPlayerLocked = Boolean(roomCode && roomRole === 'player');
  const visibleCharacters = isPlayerLocked
    ? characters.filter((c) => !roomHeroIds.includes(c.id) || c.id === selectedRoomHeroId)
    : characters;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading) {
      setSlowLoading(false);
      return;
    }
    const t = window.setTimeout(() => setSlowLoading(true), 6000);
    return () => window.clearTimeout(t);
  }, [loading]);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThemeMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [themeMenuOpen]);

  const activeThemeMeta = APP_THEMES.find((t) => t.id === theme) || APP_THEMES[0];

  useEffect(() => {
    init();
    return onTabsSync(() => {
      reloadCharacters();
    });
  }, [init, reloadCharacters]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [view]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const activeHero = visibleCharacters.find((c) => c.id === activeCharacterId) || visibleCharacters[0] || null;

  const currentSectionLabel =
    view === 'library'
      ? `Герои (${visibleCharacters.length})`
      : view === 'wizard'
        ? 'Конструктор'
        : view === 'sheet'
          ? 'Лист игрока'
          : 'Стол Мастера';

  const handleOpenSheet = () => {
    if ((!activeCharacterId || !visibleCharacters.some((c) => c.id === activeCharacterId)) && visibleCharacters[0]) {
      useAppStore.getState().openCharacterSheet(visibleCharacters[0].id);
    } else {
      setView('sheet');
    }
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col text-[var(--fg-primary)]">
      <header className="sticky top-0 z-30 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] no-print">
        <div
          className={`${
            view === 'wizard' ? 'w-full px-3 sm:px-5 lg:px-6' : 'max-w-7xl mx-auto px-3 sm:px-6 lg:px-8'
          } h-14 flex items-center justify-between gap-3`}
        >
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setView('library');
            }}
            className="flex items-center gap-2.5 shrink-0 text-left cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--accent-bronze)]">
              <Icon name="book" className="w-4 h-4" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight text-[var(--fg-primary)]">
              Гримуар
            </span>
          </button>

          <nav aria-label="Основная навигация" className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setView('library')}
              className={`btn-chamfer btn-chamfer-sm text-xs whitespace-nowrap ${
                view === 'library' ? 'btn-chamfer-primary' : ''
              }`}
            >
              Герои ({visibleCharacters.length})
            </button>

            <button
              type="button"
              onClick={startNewWizard}
              className={`btn-chamfer btn-chamfer-sm text-xs whitespace-nowrap ${
                view === 'wizard' ? 'btn-chamfer-primary' : ''
              }`}
            >
              Конструктор
            </button>

            {visibleCharacters.length > 0 && (
              <button
                type="button"
                onClick={handleOpenSheet}
                className={`btn-chamfer btn-chamfer-sm text-xs whitespace-nowrap ${
                  view === 'sheet' ? 'btn-chamfer-primary' : ''
                }`}
              >
                Лист игрока
              </button>
            )}

            {!isPlayerLocked && (
              <button
                type="button"
                onClick={() => setView('dm-table')}
                className={`btn-chamfer btn-chamfer-sm text-xs whitespace-nowrap ${
                  view === 'dm-table' ? 'btn-chamfer-primary' : ''
                }`}
              >
                <Icon name="users" className="w-3.5 h-3.5" />
                Стол Мастера
              </button>
            )}
          </nav>

          {/* RIGHT CONTROLS: Mobile Active Section + Burger Trigger (< md) & Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <button
                type="button"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label="Открыть меню разделов"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className={`btn-chamfer btn-chamfer-sm text-xs whitespace-nowrap ${
                  mobileMenuOpen ? 'btn-chamfer-primary' : ''
                }`}
              >
                <span className="font-bold">{currentSectionLabel}</span>
                {mobileMenuOpen ? (
                  <Icon name="close" className="w-3.5 h-3.5 ml-0.5" />
                ) : (
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    className="w-3.5 h-3.5 ml-0.5"
                    aria-hidden="true"
                  >
                    <path d="M3.2 5.5H16.8M3.2 10H16.8M3.2 14.5H16.8" strokeLinecap="round" />
                  </svg>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setRoomModalOpen(true)}
              aria-label={roomCode ? `Онлайн-комната ${roomCode}` : 'Открыть синхронизацию комнаты'}
              title={roomCode ? `Комната ${roomCode}` : 'Онлайн-комната и QR-код'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer shrink-0 ${
                roomCode
                  ? 'bg-[var(--accent-bronze-soft)] border-[var(--border-strong)] text-[var(--fg-primary)]'
                  : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-2 h-2 rounded-full shrink-0 ${
                  roomStatus === 'connected'
                    ? 'bg-[var(--status-hp)]'
                    : roomStatus === 'connecting' || roomStatus === 'reconnecting'
                      ? 'bg-[var(--status-warn)]'
                      : roomStatus === 'error'
                        ? 'bg-[var(--status-danger)]'
                        : 'bg-[var(--fg-muted)]/60'
                }`}
              />
              {!roomCode && <Icon name="chain" className="w-3.5 h-3.5 opacity-80 lg:hidden" />}
              <span className={roomCode ? 'font-mono font-bold tracking-wider tabular' : 'hidden lg:inline'}>
                {roomCode || 'Комната'}
              </span>
            </button>

            <div ref={themeMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setThemeMenuOpen((v) => !v)}
                aria-label={`Сменить тему оформления (сейчас: ${activeThemeMeta.labelRu})`}
                aria-expanded={themeMenuOpen}
                title={`Тема: ${activeThemeMeta.labelRu}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] cursor-pointer"
              >
                <span className="inline-flex items-center" aria-hidden="true">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/25"
                    style={{ backgroundColor: activeThemeMeta.swatch }}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full -ml-1 border border-black/25"
                    style={{ backgroundColor: activeThemeMeta.accent }}
                  />
                </span>
                <span className="hidden lg:inline">{activeThemeMeta.labelRu}</span>
              </button>

              {themeMenuOpen && (
                <div
                  role="menu"
                  aria-label="Выбор темы оформления"
                  className="absolute right-0 mt-1.5 w-52 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-1.5 shadow-lg z-50 space-y-0.5"
                >
                  {APP_THEMES.map((t) => {
                    const active = t.id === theme;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          setTheme(t.id);
                          setThemeMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left cursor-pointer ${
                          active
                            ? 'bg-[var(--accent-bronze-soft)] text-[var(--fg-primary)] border border-[var(--border-strong)]'
                            : 'text-[var(--fg-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--fg-primary)] border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex items-center shrink-0" aria-hidden="true">
                            <span
                              className="w-3 h-3 rounded-full border border-white/25"
                              style={{ backgroundColor: t.swatch }}
                            />
                            <span
                              className="w-3 h-3 rounded-full -ml-1 border border-white/25"
                              style={{ backgroundColor: t.accent }}
                            />
                          </span>
                          <span className="truncate">{t.labelRu}</span>
                        </span>
                        {active && <Icon name="check" className="w-3.5 h-3.5 text-[var(--accent-bronze)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <>
            <div
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden fixed inset-0 top-14 z-20 bg-black/25"
            />
            <nav
              id="mobile-nav-drawer"
              aria-label="Мобильная навигация по разделам"
              className="md:hidden absolute left-0 right-0 top-full z-30 bg-[var(--bg-surface)] border-b border-[var(--border-strong)] shadow-lg px-3 py-3 space-y-1.5"
            >
              <button
                type="button"
                onClick={() => {
                  setView('library');
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 text-xs cursor-pointer ${
                  view === 'library'
                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] font-bold'
                    : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] font-semibold'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon name="book" className="w-4 h-4 shrink-0 opacity-80" />
                  <span>Герои</span>
                </span>
                <span className="tabular text-[11px] opacity-80">{visibleCharacters.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  startNewWizard();
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 text-xs cursor-pointer ${
                  view === 'wizard'
                    ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] font-bold'
                    : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] font-semibold'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon name="user-plus" className="w-4 h-4 shrink-0 opacity-80" />
                  <span>Конструктор</span>
                </span>
                <span className="text-[11px] opacity-75">Новый герой</span>
              </button>

              {visibleCharacters.length > 0 && (
                <button
                  type="button"
                  onClick={handleOpenSheet}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 text-xs cursor-pointer ${
                    view === 'sheet'
                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] font-bold'
                      : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] font-semibold'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon name="shield" className="w-4 h-4 shrink-0 opacity-80" />
                    <span>Лист игрока</span>
                  </span>
                  {activeHero && (
                    <span className="text-[11px] opacity-75 truncate max-w-[140px]">{activeHero.name}</span>
                  )}
                </button>
              )}

              {!isPlayerLocked && (
                <button
                  type="button"
                  onClick={() => {
                    setView('dm-table');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 text-xs cursor-pointer ${
                    view === 'dm-table'
                      ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)] font-bold'
                      : 'bg-[var(--bg-canvas)] text-[var(--fg-primary)] border-[var(--border-subtle)] font-semibold'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon name="users" className="w-4 h-4 shrink-0 opacity-80" />
                    <span>Стол Мастера</span>
                  </span>
                  <span className="text-[11px] opacity-75">Группа</span>
                </button>
              )}
            </nav>
          </>
        )}
      </header>

      {/* Single Semantic <main> Landmark */}
      <main className="flex-1">
        {loading ? (
          <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
            <div>
              <p className="font-display text-2xl text-[var(--fg-primary)]">Открываем Гримуар...</p>
              <p className="text-xs text-[var(--fg-muted)] mt-2">Загрузка 58 книг, 524 заклинаний и справочников снаряжения</p>
            </div>
            {slowLoading && (
              <div className="pt-2 space-y-2">
                <p className="text-xs text-[var(--fg-secondary)]">
                  Загрузка идёт дольше обычного (возможен нестабильный интернет или VPN).
                </p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="btn-chamfer btn-chamfer-sm text-xs"
                >
                  Перезагрузить страницу
                </button>
              </div>
            )}
          </div>
        ) : error ? (
          <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
            <p className="text-sm text-[var(--status-danger)]">{error}</p>
            <button
              type="button"
              onClick={() => {
                useAppStore.setState({ loading: true, error: null });
                init();
              }}
              className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
            >
              Повторить загрузку
            </button>
          </div>
        ) : (
          <>
            {view === 'library' && <LibraryView />}
            {view === 'wizard' && <CharacterWizardView />}
            {view === 'sheet' && <CharacterSheetView />}
            {view === 'dm-table' && !isPlayerLocked && <DmTableView />}
          </>
        )}
      </main>

      {ENABLE_VIRTUAL_DICE && view !== 'wizard' && <DiceTray />}
      <RoomSyncModal />
    </div>
  );
};
