import React, { useRef, useState } from 'react';
import { Icon } from '../Icons';
import {
  generateRandomNpcCard,
  NPC_NAME_STYLES,
  type DmNotePage,
  type NpcNameStyle
} from './dmTypes';

interface DmNotesDrawerProps {
  open: boolean;
  onClose: () => void;
  pages: DmNotePage[];
  onChangePages: (next: DmNotePage[]) => void;
}

export const DmNotesDrawer: React.FC<DmNotesDrawerProps> = ({
  open,
  onClose,
  pages,
  onChangePages
}) => {
  const [activeId, setActiveId] = useState<string>(() => pages[0]?.id || '');
  const [fullscreen, setFullscreen] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');
  const [npcGenOpen, setNpcGenOpen] = useState<boolean>(false);
  const [npcStyle, setNpcStyle] = useState<NpcNameStyle>('human');
  const [generatedNpc, setGeneratedNpc] = useState(() => generateRandomNpcCard('human'));
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const activePage = pages.find((p) => p.id === activeId) || pages[0] || null;
  const filteredPages = pages.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q);
  });

  const handleAddPage = () => {
    const created: DmNotePage = {
      id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title: `Локация #${pages.length + 1}`,
      body: '',
      updatedAt: Date.now()
    };
    onChangePages([created, ...pages]);
    setActiveId(created.id);
  };

  const handleUpdateActive = (patch: Partial<DmNotePage>) => {
    if (!activePage) return;
    onChangePages(
      pages.map((p) => (p.id === activePage.id ? { ...p, ...patch, updatedAt: Date.now() } : p))
    );
  };

  const handleDeletePage = (id: string) => {
    if (pages.length <= 1) return;
    const next = pages.filter((p) => p.id !== id);
    onChangePages(next);
    if (activeId === id) setActiveId(next[0]?.id || '');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(pages, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grimoire-dm-notes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const [importError, setImportError] = useState<string | null>(null);

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed) || parsed.length === 0) {
        setImportError('Файл не содержит списка глав заметок.');
        return;
      }
      const now = Date.now();
      const sanitized: DmNotePage[] = parsed
        .filter((item) => item && typeof item === 'object')
        .map((item, idx) => ({
          id: typeof item.id === 'string' && item.id.trim() ? item.id : `note_imp_${now}_${idx}`,
          title: typeof item.title === 'string' && item.title.trim() ? item.title : `Глава ${idx + 1}`,
          body: typeof item.body === 'string' ? item.body : '',
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : now
        }));
      if (sanitized.length === 0) {
        setImportError('Не удалось распознать главы в файле JSON.');
        return;
      }
      setImportError(null);
      onChangePages(sanitized);
      setActiveId(sanitized[0].id);
    } catch {
      setImportError('Ошибка чтения JSON: проверьте формат файла.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <aside
      aria-label="Заметки Мастера"
      className={`fixed z-40 bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl flex flex-col transition-all ${
        fullscreen
          ? 'inset-3 sm:inset-6 top-[64px] rounded-2xl'
          : 'top-[56px] right-0 bottom-0 w-full sm:w-[460px] border-r-0 border-b-0'
      }`}
    >
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportJson}
        className="hidden"
      />

      {importError && (
        <div className="px-4 py-2 bg-[var(--status-danger-soft)] border-b border-[var(--status-danger)]/30 flex items-center justify-between gap-2 text-[11px] text-[var(--status-danger)]">
          <span>{importError}</span>
          <button
            type="button"
            onClick={() => setImportError(null)}
            className="font-semibold underline cursor-pointer"
          >
            Скрыть
          </button>
        </div>
      )}

      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Icon name="book" className="w-4 h-4 text-[var(--accent-bronze)] shrink-0" />
          <h2 className="font-display text-base font-bold text-[var(--fg-primary)] truncate">
            Заметки Мастера
          </h2>
          <span className="text-xs text-[var(--fg-muted)] tabular">({pages.length})</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleExportJson}
            title="Сохранить все заметки в .json файл"
            className="p-1.5 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--fg-secondary)] cursor-pointer"
          >
            <Icon name="download" className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Загрузить заметки из .json"
            className="p-1.5 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--fg-secondary)] cursor-pointer"
          >
            <Icon name="upload" className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            title={fullscreen ? 'Свернуть в боковую шторку' : 'Развернуть на весь экран'}
            className="px-2 py-1 rounded-lg bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--fg-primary)] cursor-pointer"
          >
            {fullscreen ? 'Шторка' : 'На весь экран'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть заметки"
            className="p-1.5 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
          >
            <Icon name="close" className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body: 2-Column in Fullscreen, Compact Stacked Tabs in Drawer */}
      <div className={`flex-1 min-h-0 flex ${fullscreen ? 'flex-col md:flex-row' : 'flex-col'}`}>
        {/* Pages List / Tabs */}
        <div
          className={`shrink-0 border-b border-[var(--border-subtle)] ${
            fullscreen ? 'md:w-72 md:border-b-0 md:border-r p-3 space-y-2.5 overflow-y-auto' : 'p-3 space-y-2'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Icon name="search" className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск по заметкам..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setGeneratedNpc(generateRandomNpcCard(npcStyle));
                setNpcGenOpen((v) => !v);
              }}
              title="Сгенерировать случайного NPC с чертой характера"
              className={`btn-chamfer btn-chamfer-sm text-xs shrink-0 ${npcGenOpen ? 'btn-chamfer-primary' : ''}`}
            >
              <Icon name="spark" className="w-3.5 h-3.5" />
              NPC
            </button>
            <button
              type="button"
              onClick={handleAddPage}
              className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs shrink-0"
            >
              <Icon name="plus" className="w-3.5 h-3.5" />
              Глава
            </button>
          </div>

          {npcGenOpen && (
            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--accent-bronze)]/40 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <select
                  value={npcStyle}
                  onChange={(e) => {
                    const st = e.target.value as NpcNameStyle;
                    setNpcStyle(st);
                    setGeneratedNpc(generateRandomNpcCard(st));
                  }}
                  aria-label="Раса случайного NPC"
                  className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px] font-semibold"
                >
                  {NPC_NAME_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.labelRu}
                    </option>
                  ))}
                </select>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGeneratedNpc(generateRandomNpcCard(npcStyle))}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[11px] font-semibold cursor-pointer"
                  >
                    Другой
                  </button>
                  {activePage && (
                    <button
                      type="button"
                      onClick={() => {
                        const line = `• ${generatedNpc.name} (${generatedNpc.styleRu}, ${generatedNpc.roleRu}) — ${generatedNpc.traitRu}`;
                        handleUpdateActive({
                          body: activePage.body ? `${activePage.body}\n${line}` : line
                        });
                      }}
                      className="px-2 py-0.5 rounded-md bg-[var(--accent-bronze-soft)] border border-[var(--accent-bronze)]/50 text-[11px] font-bold text-[var(--accent-bronze)] cursor-pointer"
                    >
                      В заметку
                    </button>
                  )}
                </div>
              </div>
              <div className="leading-snug">
                <span className="font-bold text-[var(--fg-primary)]">{generatedNpc.name}</span>
                <span className="text-[var(--fg-muted)]"> · {generatedNpc.roleRu}</span>
                <div className="text-[11px] text-[var(--fg-secondary)] mt-0.5">{generatedNpc.traitRu}</div>
              </div>
            </div>
          )}

          <div
            className={
              fullscreen
                ? 'space-y-1'
                : 'flex items-center gap-1.5 overflow-x-auto pb-0.5'
            }
          >
            {filteredPages.map((p) => {
              const isAct = activePage?.id === p.id;
              return (
                <div
                  key={p.id}
                  className={`inline-flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shrink-0 ${
                    fullscreen ? 'w-full' : ''
                  } ${
                    isAct
                      ? 'bg-[var(--accent-bronze-soft)] border-[var(--accent-bronze)] text-[var(--accent-bronze)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(p.id)}
                    className="truncate text-left flex-1 cursor-pointer"
                  >
                    {p.title || 'Без названия'}
                  </button>
                  {pages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeletePage(p.id)}
                      aria-label={`Удалить главу ${p.title}`}
                      className="opacity-50 hover:opacity-100 hover:text-[var(--status-danger)] cursor-pointer shrink-0"
                    >
                      <Icon name="close" className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Page Editor */}
        {activePage && (
          <div className="flex-1 min-h-0 flex flex-col p-4 gap-3">
            <input
              type="text"
              value={activePage.title}
              onChange={(e) => handleUpdateActive({ title: e.target.value })}
              placeholder="Название локации или сцены (напр. Пещера Крэгмоу)..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-display text-base font-bold text-[var(--fg-primary)]"
            />
            <textarea
              value={activePage.body}
              onChange={(e) => handleUpdateActive({ body: e.target.value })}
              placeholder="Заготовки описаний, реплики NPC, тайники, ловушки, Сл проверок, лут по комнатам..."
              className="flex-1 w-full min-h-[240px] px-3 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] leading-relaxed resize-none"
            />
            <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
              <span>Сохраняется автоматически · клавиша Z открывает/закрывает шторку</span>
              <span className="tabular">{activePage.body.length} симв.</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
