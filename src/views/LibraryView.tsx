import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Icon, PortraitCrest } from '../components/Icons';
import { computeArmorClass, computePassiveScore } from '../engine/rules';
import { downloadCharacterJson, parseImportedCharacters } from '../engine/importers';

export const LibraryView: React.FC = () => {
  const {
    characters,
    compendium,
    spells,
    startNewWizard,
    openCharacterSheet,
    deleteCharacter,
    loadDemoParty,
    importCharactersBatch,
    setView,
    roomCode,
    roomRole,
    roomHeroIds,
    selectedRoomHeroId,
    setRoomModalOpen
  } = useAppStore();

  const isPlayerInRoom = Boolean(roomCode && roomRole === 'player');
  const visibleCharacters = isPlayerInRoom
    ? characters.filter((c) => !roomHeroIds.includes(c.id) || c.id === selectedRoomHeroId)
    : characters;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const t = window.setTimeout(() => setConfirmDeleteId(null), 3500);
    return () => window.clearTimeout(t);
  }, [confirmDeleteId]);

  if (!compendium) return null;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedCharacters(text, compendium, spells);
      await importCharactersBatch(imported);
      if (imported.length === 1) {
        const h = imported[0];
        const spellCount = (h.cantrips?.length || 0) + (h.knownOrPreparedSpells?.length || 0);
        const parts = [`«${h.name}» (${h.level} ур.)`];
        if (spellCount > 0) parts.push(`заклинаний: ${spellCount}`);
        if (h.inventory.length > 0) parts.push(`предметов: ${h.inventory.length}`);
        if (h.attacks.length > 0) parts.push(`атак: ${h.attacks.length}`);
        setImportStatus(`Импортирован герой: ${parts.join(' · ')}`);
      } else {
        setImportStatus(`Импортировано героев: ${imported.length}`);
      }
    } catch (err: any) {
      setImportStatus(err?.message || 'Ошибка чтения JSON');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportAll = () => {
    const date = new Date().toISOString().slice(0, 10);
    downloadCharacterJson(`grimoire-party-${date}.json`, {
      exportedAt: new Date().toISOString(),
      edition: '5e-2014',
      characters
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportFile}
        className="hidden"
      />

      <section className="pb-10 border-b border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--accent-bronze)] mb-1.5">
            D&amp;D 5e (2014) · 58 книг в базе · Офлайн-хранилище
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--fg-primary)] leading-tight">
            Отряд и листы приключенцев
          </h1>
          <p className="mt-2.5 text-sm sm:text-[15px] text-[var(--fg-secondary)] leading-relaxed">
            Создавай героев с автоматической распаковкой снаряжения и подсказками по пересечению навыков, импортируй готовые файлы JSON из Long Story Short или выводи всю группу на Стол Мастера.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-chamfer text-xs"
          >
            <Icon name="upload" className="w-4 h-4" />
            Импорт JSON / LSS
          </button>

          {visibleCharacters.length > 0 && (
            <button
              type="button"
              onClick={handleExportAll}
              className="btn-chamfer text-xs"
            >
              <Icon name="download" className="w-4 h-4" />
              Бэкап всех ({visibleCharacters.length})
            </button>
          )}

          <button
            type="button"
            onClick={startNewWizard}
            className="btn-chamfer btn-chamfer-primary text-xs"
          >
            <Icon name="user-plus" className="w-4 h-4" />
            Создать персонажа
          </button>
        </div>
      </section>

      {importStatus && (
        <div className="mt-6 py-2.5 px-4 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-between text-xs">
          <span className="text-[var(--fg-primary)]">{importStatus}</span>
          <button
            type="button"
            onClick={() => setImportStatus(null)}
            className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
          >
            Скрыть
          </button>
        </div>
      )}

      <section className="mt-10">
        {visibleCharacters.length === 0 ? (
          isPlayerInRoom ? (
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 sm:p-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="max-w-lg">
                <h2 className="font-display text-2xl font-semibold text-[var(--fg-primary)]">
                  Выбери своего героя в комнате {roomCode}
                </h2>
                <p className="mt-2 text-sm text-[var(--fg-secondary)] leading-relaxed">
                  Чужие персонажи скрыты, чтобы не спойлерить расу, класс и характеристики отряда. Открой окно комнаты и выбери своего героя — или создай нового в Конструкторе.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setRoomModalOpen(true)}
                  className="btn-chamfer btn-chamfer-primary text-xs"
                >
                  <Icon name="users" className="w-4 h-4" />
                  Выбрать героя в комнате
                </button>
                <button
                  type="button"
                  onClick={startNewWizard}
                  className="btn-chamfer text-xs"
                >
                  Открыть конструктор
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 sm:p-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="max-w-lg">
                <h2 className="font-display text-2xl font-semibold text-[var(--fg-primary)]">
                  В локальном хранилище пока нет героев
                </h2>
                <p className="mt-2 text-sm text-[var(--fg-secondary)] leading-relaxed">
                  Собери нового героя с нуля за пару минут, загрузи свой файл JSON (поддерживаются файлы Гримуара и экспорт из Long Story Short) или разверни готовый отряд 5-го уровня для теста Стола Мастера.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={loadDemoParty}
                  className="btn-chamfer text-xs"
                >
                  <Icon name="users" className="w-4 h-4" />
                  Загрузить демо-отряд (4 героя)
                </button>
                <button
                  type="button"
                  onClick={startNewWizard}
                  className="btn-chamfer btn-chamfer-primary text-xs"
                >
                  Открыть конструктор
                </button>
              </div>
            </div>
          )
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h2 className="font-display text-2xl font-semibold text-[var(--fg-primary)]">
                {isPlayerInRoom ? `Твои персонажи (${visibleCharacters.length})` : `Сохранённые персонажи (${visibleCharacters.length})`}
              </h2>
              {!isPlayerInRoom && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={loadDemoParty}
                    className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg-primary)] underline underline-offset-4"
                  >
                    + Добавить демо-отряд 5 ур.
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('dm-table')}
                    className="btn-chamfer btn-chamfer-sm text-xs"
                  >
                    <Icon name="users" className="w-4 h-4" />
                    Открыть всех на Столе Мастера
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleCharacters.map((hero) => {
                const cls = compendium.classes.find((c) => c.slug === hero.classSlug);
                const race = compendium.races.find((r) => r.slug === hero.raceSlug);
                const ac = computeArmorClass(hero, compendium).total;
                const passivePerc = computePassiveScore(hero, 'perception');

                return (
                  <article
                    key={hero.id}
                    className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PortraitCrest crest={hero.portraitCrest} portraitDataUrl={hero.portraitDataUrl} alt={hero.name} />
                          <div className="min-w-0">
                            <h3 className="font-display text-xl font-extrabold text-[var(--fg-primary)] truncate">
                              {hero.name}
                            </h3>
                            <p className="text-sm text-[var(--fg-secondary)] truncate mt-0.5">
                              {race?.nameRu || hero.raceSlug} · {cls?.nameRu || hero.classSlug} {hero.level} ур.
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-[var(--fg-muted)] shrink-0">{hero.playerName}</span>
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-2 tabular">
                        <div>
                          <div className="text-lg font-extrabold text-[var(--fg-primary)] leading-none">
                            {hero.currentHp}
                            <span className="text-xs font-semibold text-[var(--fg-muted)]">/{hero.maxHp}</span>
                          </div>
                          <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                            <Icon name="heart" className="w-3 h-3 text-[var(--fg-secondary)]" />
                            <span>Хиты</span>
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-lg font-extrabold text-[var(--fg-primary)] leading-none">{ac}</div>
                          <div className="mt-1 inline-flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                            <Icon name="shield" className="w-3 h-3 text-[var(--fg-secondary)]" />
                            <span>КД</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-extrabold text-[var(--fg-primary)] leading-none">{passivePerc}</div>
                          <div className="mt-1 inline-flex items-center justify-end gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                            <Icon name="eye" className="w-3 h-3 text-[var(--fg-secondary)]" />
                            <span>Вним.</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openCharacterSheet(hero.id)}
                        className="btn-chamfer btn-chamfer-primary btn-chamfer-sm flex-1 text-xs"
                      >
                        Открыть лист
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadCharacterJson(
                            `${hero.name.toLowerCase().replace(/\s+/g, '-')}.json`,
                            hero
                          )
                        }
                        aria-label={`Экспортировать ${hero.name} в JSON`}
                        title="Экспорт в JSON"
                        className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-[var(--fg-secondary)]"
                      >
                        <Icon name="download" className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirmDeleteId === hero.id) {
                            setConfirmDeleteId(null);
                            deleteCharacter(hero.id);
                          } else {
                            setConfirmDeleteId(hero.id);
                          }
                        }}
                        aria-label={confirmDeleteId === hero.id ? `Подтвердить удаление ${hero.name}` : `Удалить ${hero.name}`}
                        title={confirmDeleteId === hero.id ? 'Нажмите ещё раз для удаления' : 'Удалить персонажа'}
                        className={`rounded-lg border transition-colors cursor-pointer ${
                          confirmDeleteId === hero.id
                            ? 'px-2.5 py-2 bg-[var(--status-danger)] text-white border-[var(--status-danger)] text-[11px] font-bold'
                            : 'p-2 border-[var(--border-subtle)] hover:bg-[var(--status-danger-soft)] text-[var(--fg-muted)] hover:text-[var(--status-danger)]'
                        }`}
                      >
                        {confirmDeleteId === hero.id ? 'Удалить?' : <Icon name="trash" className="w-4 h-4" />}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
