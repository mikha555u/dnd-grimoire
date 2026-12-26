import React, { useMemo, useState } from 'react';
import type { MonsterTemplate } from '../../types/dnd';
import { ModalDialog } from '../ModalDialog';
import { Icon } from '../Icons';

type CrFilter = 'all' | 'low' | 'mid' | 'high' | 'boss';

interface DmBestiaryModalProps {
  open: boolean;
  onClose: () => void;
  monsters: MonsterTemplate[];
  onAddMonsterToCombat: (tpl: MonsterTemplate, count: number, initiative: number | null) => void;
  onOpenCustomMonster: () => void;
  onEditOrCloneMonster: (tpl: MonsterTemplate, mode: 'clone' | 'edit') => void;
  onDeleteCustomMonster: (slug: string) => void;
}

export const DmBestiaryModal: React.FC<DmBestiaryModalProps> = ({
  open,
  onClose,
  monsters,
  onAddMonsterToCombat,
  onOpenCustomMonster,
  onEditOrCloneMonster,
  onDeleteCustomMonster
}) => {
  const [search, setSearch] = useState('');
  const [crFilter, setCrFilter] = useState<CrFilter>('all');
  const [count, setCount] = useState<number>(1);
  const [initStr, setInitStr] = useState<string>('');
  const [addedHint, setAddedHint] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monsters.filter((m) => {
      if (crFilter === 'low' && m.crNum > 1) return false;
      if (crFilter === 'mid' && (m.crNum <= 1 || m.crNum > 4)) return false;
      if (crFilter === 'high' && (m.crNum <= 4 || m.crNum > 8)) return false;
      if (crFilter === 'boss' && m.crNum <= 8) return false;
      if (!q) return true;
      return (
        m.nameRu.toLowerCase().includes(q) ||
        m.typeRu.toLowerCase().includes(q) ||
        m.cr.toLowerCase() === q
      );
    });
  }, [monsters, search, crFilter]);

  const handleAdd = (tpl: MonsterTemplate) => {
    const cnt = Math.max(1, Math.min(8, Number(count) || 1));
    const initVal = initStr.trim() === '' ? null : Number(initStr);
    onAddMonsterToCombat(tpl, cnt, initVal !== null && !Number.isNaN(initVal) ? initVal : null);
    setAddedHint(`Добавлено в бой: ${tpl.nameRu}${cnt > 1 ? ` ×${cnt}` : ''}`);
    window.setTimeout(() => setAddedHint(null), 2500);
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={`Бестиарий 5e (${monsters.length})`}
      subtitle="Выбирай существ и добавляй в текущий бой с автоучётом КД, ХП, сопротивлений и статблока"
    >
      <div className="space-y-4 text-xs">
        {/* Search + Create Boss */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Icon name="search" className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по имени, типу или ПО (Гоблин, Дракон, Нежить...)"
              autoFocus
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCustomMonster();
            }}
            className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs shrink-0"
          >
            <Icon name="plus" className="w-3.5 h-3.5" />
            Создать босса
          </button>
        </div>

        {/* CR Filter + Count & Manual Initiative */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div className="inline-flex p-0.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs">
            {(
              [
                ['all', 'Все'],
                ['low', 'ПО ≤1'],
                ['mid', 'ПО 2–4'],
                ['high', 'ПО 5–8'],
                ['boss', 'ПО 9+']
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setCrFilter(k)}
                className={`px-2 py-1 rounded-lg font-semibold cursor-pointer ${
                  crFilter === k
                    ? 'bg-[var(--bg-elevated)] text-[var(--accent-bronze)] border border-[var(--border-strong)]'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-2.5 tabular">
            <label className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)]">
              <span>Кол-во:</span>
              <input
                type="number"
                min={1}
                max={8}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                aria-label="Количество существ"
                className="w-12 px-1.5 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-extrabold text-center text-[var(--fg-primary)]"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 text-[var(--fg-secondary)]">
              <span>Иниц.:</span>
              <input
                type="number"
                min={-10}
                max={40}
                value={initStr}
                onChange={(e) => setInitStr(e.target.value)}
                placeholder="куб"
                aria-label="Инициатива существа"
                className="w-14 px-1.5 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-extrabold text-center text-[var(--fg-primary)]"
              />
            </label>
          </div>
        </div>

        {addedHint && (
          <div className="px-3 py-1.5 rounded-lg bg-[var(--status-hp-soft)] border border-[var(--status-hp)]/40 text-[var(--status-hp)] font-semibold">
            {addedHint}
          </div>
        )}

        {/* Monster Catalog List */}
        <div className="max-h-[420px] overflow-y-auto divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)] pr-0.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-[var(--fg-muted)]">Никого не найдено</div>
          ) : (
            filtered.map((m) => {
              const isCustom = m.slug.startsWith('custom_');
              return (
                <div key={m.slug} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-bold text-[var(--fg-primary)]">{m.nameRu}</span>
                      {isCustom && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--accent-bronze-soft)] border border-[var(--accent-bronze)]/40 text-[10px] font-bold text-[var(--accent-bronze)]">
                          Свой
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-[var(--accent-bronze)] tabular">
                        ПО {m.cr} ({m.xp} XP)
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--fg-muted)] tabular mt-0.5">
                      КД {m.ac} · ХП {m.hp} ({m.hpFormula}) · {m.sizeRu} {m.typeRu.toLowerCase()}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEditOrCloneMonster(m, isCustom ? 'edit' : 'clone');
                      }}
                      title={
                        isCustom
                          ? 'Редактировать этого монстра'
                          : 'Создать усиленную или изменённую копию на основе этого монстра'
                      }
                      className="px-2 py-1 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--fg-secondary)] cursor-pointer"
                    >
                      {isCustom ? 'Изм.' : 'Копия / Изм.'}
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomMonster(m.slug)}
                        title="Удалить своего монстра"
                        aria-label={`Удалить ${m.nameRu}`}
                        className="p-1 text-[var(--fg-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <Icon name="trash" className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleAdd(m)}
                      className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs shrink-0"
                    >
                      + В бой{count > 1 ? ` ×${count}` : ''}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ModalDialog>
  );
};
