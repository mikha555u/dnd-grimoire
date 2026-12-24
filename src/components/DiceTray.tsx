import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Icon } from './Icons';
import { formatSigned } from '../engine/rules';

const QUICK_DICE = ['1d20', '1d12', '1d10', '1d8', '1d6', '1d4', '1d100'];

export const DiceTray: React.FC = () => {
  const { diceLog, diceDrawerOpen, setDiceDrawerOpen, diceMode, setDiceMode, roll, characters, activeCharacterId, view } =
    useAppStore();
  const [customFormula, setCustomFormula] = useState('1d20+4');

  const activeHero = characters.find((c) => c.id === activeCharacterId);
  const actorName = view === 'dm-table' ? 'Мастер' : activeHero?.name || 'Игрок';

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFormula.trim()) return;
    roll(customFormula.trim(), `Формула ${customFormula.trim()}`, actorName);
  };

  return (
    <div className="fixed bottom-4 right-4 z-30 no-print flex flex-col items-end">
      {diceDrawerOpen && (
        <aside
          aria-label="Лоток бросков кубов"
          className="mb-3 w-[min(92vw,360px)] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl p-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <Icon name="dice" className="w-4 h-4 text-[var(--accent-bronze)]" />
              <span className="text-sm font-semibold text-[var(--fg-primary)]">Броски кубов</span>
            </div>
            <button
              type="button"
              onClick={() => setDiceDrawerOpen(false)}
              aria-label="Свернуть лоток кубов"
              className="p-1 rounded-md text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
            >
              <Icon name="close" className="w-4 h-4" />
            </button>
          </div>

          {/* Roll Mode Switcher */}
          <div className="mt-3 grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs">
            {(['normal', 'advantage', 'disadvantage'] as const).map((m) => {
              const labels = { normal: 'Обычный', advantage: 'Преимущ.', disadvantage: 'Помеха' };
              const active = diceMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDiceMode(m)}
                  className={`py-1.5 px-2 rounded-md font-medium ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--accent-bronze)] border border-[var(--border-strong)]'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  {labels[m]}
                </button>
              );
            })}
          </div>

          {/* Quick Dice Strip (All 7 dice cleanly laid out) */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {QUICK_DICE.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => roll(d, d.replace('1', ''), actorName)}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-medium tabular text-[var(--fg-primary)]"
              >
                {d.replace('1d', 'd')}
              </button>
            ))}
          </div>

          {/* Editable Formula Input (Fixes donor's read-only formula bar!) */}
          <form onSubmit={handleCustomSubmit} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={customFormula}
              onChange={(e) => setCustomFormula(e.target.value)}
              placeholder="Напр. 2d6+3 или 8d6"
              aria-label="Формула броска"
              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--border-strong)] focus:outline-none text-xs tabular text-[var(--fg-primary)]"
            />
            <button
              type="submit"
              className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
            >
              Бросить
            </button>
          </form>

          {/* Roll Breakdown Log (Shows exact dice + modifier!) */}
          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] max-h-52 overflow-y-auto space-y-2">
            {diceLog.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)] py-2">
                Нажми на любой навык, оружие, урон заклинания или кубик выше.
              </p>
            ) : (
              diceLog.slice(0, 8).map((entry) => (
                <div
                  key={entry.id}
                  className="py-2 px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-[var(--fg-primary)] truncate">{entry.label}</span>
                      {entry.mode !== 'normal' && (
                        <span className="text-xs text-[var(--accent-bronze)]">
                          ({entry.mode === 'advantage' ? 'Преим.' : 'Помеха'})
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--fg-muted)] tabular mt-0.5">
                      {entry.actorName} · кубы [{entry.rolls.join(', ')}]
                      {entry.modifier !== 0 ? ` ${formatSigned(entry.modifier)}` : ''}
                    </div>
                  </div>
                  <div
                    className={`text-lg font-bold tabular shrink-0 ${
                      entry.isCrit
                        ? 'text-[var(--status-hp)]'
                        : entry.isFumble
                          ? 'text-[var(--status-danger)]'
                          : 'text-[var(--accent-bronze)]'
                    }`}
                  >
                    {entry.total}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      )}

      <button
        type="button"
        onClick={() => setDiceDrawerOpen(!diceDrawerOpen)}
        aria-label="Открыть дайс-роллер"
        className="btn-chamfer btn-chamfer-primary shadow-xl text-xs"
      >
        <Icon name="dice" className="w-4 h-4 text-[var(--accent-bronze)]" />
        <span>Кубы</span>
        {diceLog[0] && (
          <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[var(--accent-bronze-soft)] text-[var(--accent-bronze)] tabular">
            {diceLog[0].total}
          </span>
        )}
      </button>
    </div>
  );
};
