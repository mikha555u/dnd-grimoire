import React, { useState } from 'react';
import type { CompendiumData } from '../../types/dnd';
import { Icon, resolveConditionStyle } from '../Icons';
import {
  DM_COMBAT_ACTIONS,
  DM_CONDITION_SHORT,
  DM_COVER_TABLE,
  DM_DC_TABLE,
  DM_EXHAUSTION_LEVELS,
  DM_LIGHT_AND_TRAVEL
} from './dmTypes';

type ScreenTab = 'conditions' | 'dc' | 'actions' | 'exhaustion';

interface DmReferenceScreenProps {
  compendium: CompendiumData;
}

export const DmReferenceScreen: React.FC<DmReferenceScreenProps> = ({ compendium }) => {
  const [tab, setTab] = useState<ScreenTab>('conditions');
  const [query, setQuery] = useState('');

  const filteredConditions = compendium.conditions.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const shortDesc = (DM_CONDITION_SHORT[c.slug] || c.description || '').toLowerCase();
    return c.nameRu.toLowerCase().includes(q) || shortDesc.includes(q);
  });

  return (
    <div className="space-y-3">
      {/* Compact Sub-Tabs */}
      <div className="grid grid-cols-4 gap-1 p-0.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px]">
        {(
          [
            ['conditions', 'Статусы'],
            ['dc', 'Сл / Свет'],
            ['actions', 'Бой'],
            ['exhaustion', 'Усталость']
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`py-1 px-1.5 rounded-lg font-semibold truncate cursor-pointer ${
              tab === key
                ? 'bg-[var(--bg-elevated)] text-[var(--accent-bronze)] border border-[var(--border-strong)]'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. Conditions (15 color-coded pills) */}
      {tab === 'conditions' && (
        <div className="space-y-2.5">
          <div className="relative">
            <Icon name="search" className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Фильтр состояний..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
            />
          </div>

          <div className="divide-y divide-[var(--border-subtle)] max-h-[500px] overflow-y-auto pr-0.5">
            {filteredConditions.map((c) => (
              <div key={c.slug} className="py-2.5">
                <span
                  style={resolveConditionStyle(c.slug)}
                  className="status-pennant status-pennant-cond font-bold"
                >
                  {c.nameRu}
                </span>
                <p className="mt-1.5 text-xs text-[var(--fg-secondary)] leading-relaxed">
                  {DM_CONDITION_SHORT[c.slug] || c.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. DCs, Cover & Light/Travel */}
      {tab === 'dc' && (
        <div className="space-y-4 max-h-[520px] overflow-y-auto pr-0.5 text-xs">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
              Шкала сложности (Сл)
            </h3>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {DM_DC_TABLE.map((row) => (
                <div key={row.dc} className="py-1.5 flex items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--fg-primary)]">{row.label}</span>
                    <span className="block text-[11px] text-[var(--fg-muted)]">{row.example}</span>
                  </div>
                  <span className="font-extrabold text-sm text-[var(--accent-bronze)] tabular shrink-0">
                    {row.dc}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
              Укрытия
            </h3>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {DM_COVER_TABLE.map((row) => (
                <div key={row.cover} className="py-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-[var(--fg-primary)]">{row.cover}</span>
                    <span className="font-bold text-[11px] text-[var(--accent-bronze)] tabular">{row.bonus}</span>
                  </div>
                  <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">{row.rule}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
              Свет, падение и движение
            </h3>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {DM_LIGHT_AND_TRAVEL.map((item) => (
                <div key={item.title} className="py-1.5">
                  <span className="font-semibold text-[var(--fg-primary)]">{item.title}: </span>
                  <span className="text-[11px] text-[var(--fg-secondary)]">{item.rule}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. Combat Actions */}
      {tab === 'actions' && (
        <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] max-h-[520px] overflow-y-auto pr-0.5 text-xs">
          {DM_COMBAT_ACTIONS.map((act) => (
            <div key={act.name} className="py-2.5">
              <div className="text-[13px] font-bold text-[var(--fg-primary)]">{act.name}</div>
              <p className="mt-1 text-xs text-[var(--fg-secondary)] leading-relaxed">{act.summary}</p>
            </div>
          ))}
        </div>
      )}

      {/* 4. Exhaustion & Rest */}
      {tab === 'exhaustion' && (
        <div className="space-y-4 max-h-[520px] overflow-y-auto pr-0.5 text-xs">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
              Ступени истощения (накопительные)
            </h3>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {DM_EXHAUSTION_LEVELS.map((ex) => (
                <div key={ex.level} className="py-1.5 flex items-baseline gap-2.5">
                  <span
                    className={`w-5 font-extrabold tabular shrink-0 ${
                      ex.level >= 5 ? 'text-[var(--status-danger)]' : 'text-[var(--status-warn)]'
                    }`}
                  >
                    {ex.level}
                  </span>
                  <span className="text-[11px] text-[var(--fg-secondary)]">{ex.effect}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-[11px] text-[var(--fg-secondary)] leading-relaxed">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Отдых и концентрация
            </h3>
            <p>
              <strong className="text-[var(--fg-primary)]">Короткий отдых (1 ч):</strong> трата костей хитов (+мод. ТЕЛ), восстановление коротких ресурсов и ячеек Колдуна.
            </p>
            <p>
              <strong className="text-[var(--fg-primary)]">Длинный отдых (8 ч):</strong> полные ХП, все ячейки, половина макс. костей хитов (мин. 1), −1 ступень истощения.
            </p>
            <p>
              <strong className="text-[var(--fg-primary)]">Спасбросок Концентрации:</strong> ТЕЛ Сл 10 или ½ полученного урона (что больше). При 0 ХП или Недееспособности срывается автоматически.
            </p>
          </div>
        </div>
      )}

      {/* Quiet link to full online DM Screen */}
      <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
        <span>Офлайн-шпаргалка 5e</span>
        <a
          href="https://5e14.ttg.club/screens"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--accent-bronze)] hover:underline underline-offset-4 font-semibold"
        >
          Полная ширма (ttg.club) ↗
        </a>
      </div>
    </div>
  );
};
