import React, { useMemo, useState } from 'react';
import { ModalDialog } from './ModalDialog';
import { Icon, resolveConditionStyle } from './Icons';
import type { CharacterSheet, CompendiumData, CustomActiveEffect } from '../types/dnd';
import { computeActiveEffectMods, formatSigned } from '../engine/rules';

interface ActiveEffectsModalProps {
  open: boolean;
  onClose: () => void;
  hero: CharacterSheet;
  compendium: CompendiumData;
  onSave: (next: CharacterSheet, logMsg?: string) => Promise<void>;
}

const EXHAUSTION_RULES = [
  'Нет истощения',
  '1 ур. — Помеха всем проверкам характеристик',
  '2 ур. — Скорость уменьшена вдвое',
  '3 ур. — Помеха броскам атаки и спасброскам',
  '4 ур. — Максимум хитов уменьшен вдвое',
  '5 ур. — Скорость падает до 0',
  '6 ур. — Смерть'
];

export const ActiveEffectsModal: React.FC<ActiveEffectsModalProps> = ({
  open,
  onClose,
  hero,
  compendium,
  onSave
}) => {
  const [tab, setTab] = useState<'buffs' | 'conditions' | 'custom'>('buffs');
  const [search, setSearch] = useState('');

  const [customName, setCustomName] = useState('');
  const [customAc, setCustomAc] = useState('0');
  const [customAtk, setCustomAtk] = useState('0');
  const [customSave, setCustomSave] = useState('0');
  const [customSpd, setCustomSpd] = useState('0');

  const activeEffects = hero.activeEffects || [];
  const customEffects = hero.customEffects || [];
  const mods = useMemo(() => computeActiveEffectMods(hero, compendium), [hero, compendium]);

  const summaryChips: string[] = [];
  if (mods.acBonus !== 0) summaryChips.push(`КД ${formatSigned(mods.acBonus)}`);
  if (mods.acFloor > 0) summaryChips.push(`КД не ниже ${mods.acFloor}`);
  if (mods.mageArmorEffect) summaryChips.push('Доспехи мага (13 + ЛОВ)');
  if (mods.attackDiceSuffix || mods.attackFlatBonus)
    summaryChips.push(`Атака ${mods.attackFlatBonus ? formatSigned(mods.attackFlatBonus) : ''}${mods.attackDiceSuffix}`);
  if (mods.weaponDamageDiceSuffix || mods.meleeDamageFlatBonus)
    summaryChips.push(
      `Урон оружия ${mods.meleeDamageFlatBonus ? formatSigned(mods.meleeDamageFlatBonus) : ''}${mods.weaponDamageDiceSuffix}`
    );
  if (mods.saveDiceSuffix || mods.saveFlatBonus)
    summaryChips.push(`Спасы ${mods.saveFlatBonus ? formatSigned(mods.saveFlatBonus) : ''}${mods.saveDiceSuffix}`);
  if (mods.checkDiceSuffix) summaryChips.push(`Проверки ${mods.checkDiceSuffix}`);
  if (mods.speedMultiplier !== 1) summaryChips.push(`Скорость ×${mods.speedMultiplier}`);
  if (mods.speedBonus !== 0) summaryChips.push(`Скорость ${formatSigned(mods.speedBonus)} фт`);
  if (mods.maxHpBonus !== 0) summaryChips.push(`Макс. ХП ${formatSigned(mods.maxHpBonus)}`);
  if (mods.extraResistances.length > 0) summaryChips.push('Сопр. физ. урону');
  if (mods.attackModeHint === 'advantage') summaryChips.push('Преимущество на атаки');
  if (mods.attackModeHint === 'disadvantage') summaryChips.push('Помеха на атаки');

  const toggleEffect = async (slug: string) => {
    const eff = (compendium.effects || []).find((e) => e.slug === slug);
    const exists = activeEffects.includes(slug);
    const nextEffects = exists ? activeEffects.filter((s) => s !== slug) : [...activeEffects, slug];
    let nextConc = hero.concentrationSpell;
    if (!exists && eff?.concentration && !nextConc) {
      nextConc = eff.nameRu;
    } else if (exists && eff?.concentration && nextConc === eff.nameRu) {
      nextConc = null;
    }
    await onSave(
      { ...hero, activeEffects: nextEffects, concentrationSpell: nextConc },
      exists ? `снимает эффект «${eff?.nameRu || slug}»` : `активирует эффект «${eff?.nameRu || slug}»`
    );
  };

  const toggleCondition = async (slug: string) => {
    const cond = compendium.conditions.find((c) => c.slug === slug);
    const exists = hero.conditions.includes(slug);
    const nextConds = exists ? hero.conditions.filter((s) => s !== slug) : [...hero.conditions, slug];
    await onSave(
      { ...hero, conditions: nextConds },
      exists ? `снимает состояние «${cond?.nameRu || slug}»` : `получает состояние «${cond?.nameRu || slug}»`
    );
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const item: CustomActiveEffect = {
      id: `ce_${Date.now()}`,
      nameRu: customName.trim(),
      acBonus: Number(customAc) || 0,
      attackBonus: Number(customAtk) || 0,
      saveBonus: Number(customSave) || 0,
      speedBonus: Number(customSpd) || 0
    };
    await onSave(
      { ...hero, customEffects: [...customEffects, item] },
      `добавляет эффект «${item.nameRu}»`
    );
    setCustomName('');
    setCustomAc('0');
    setCustomAtk('0');
    setCustomSave('0');
    setCustomSpd('0');
  };

  const clearAll = async () => {
    await onSave(
      { ...hero, activeEffects: [], customEffects: [], conditions: [], exhaustion: 0 },
      'сбрасывает все временные эффекты и состояния'
    );
  };

  const filteredEffects = (compendium.effects || []).filter(
    (e) => !search || e.nameRu.toLowerCase().includes(search.toLowerCase()) || e.hint.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Что на мне сейчас"
      subtitle="Активные заклинания, баффы, состояния и истощение автоматически пересчитывают статы и броски на листе"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4 text-xs">
        {/* Live Aggregated Modifiers Banner */}
        <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-semibold text-[var(--fg-primary)]">
              Суммарное влияние на лист ({activeEffects.length + hero.conditions.length + customEffects.length + (hero.exhaustion > 0 ? 1 : 0)})
            </span>
            {(activeEffects.length > 0 || hero.conditions.length > 0 || customEffects.length > 0 || hero.exhaustion > 0) && (
              <button
                type="button"
                onClick={clearAll}
                className="text-[var(--status-danger)] hover:underline font-medium"
              >
                Снять всё
              </button>
            )}
          </div>
          {summaryChips.length === 0 ? (
            <p className="text-[var(--fg-muted)]">Сейчас нет активных модификаторов.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {summaryChips.map((chip, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-medium text-[var(--fg-primary)] tabular"
                >
                  {chip}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            {(
              [
                ['buffs', `Баффы и заклинания (${activeEffects.length})`],
                ['conditions', `Состояния и истощение (${hero.conditions.length + (hero.exhaustion > 0 ? 1 : 0)})`],
                ['custom', `Свой эффект (${customEffects.length})`]
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-lg font-medium ${
                  tab === id
                    ? 'bg-[var(--bg-surface)] text-[var(--fg-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'buffs' && (
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Напр. Благословение, Ярость..."
              className="px-3 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--fg-primary)] focus:outline-none"
            />
          )}
        </div>

        {/* TAB 1: 25 SPELL BUFFS & DEBUFFS */}
        {tab === 'buffs' && (
          <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] pr-1">
            {filteredEffects.map((eff) => {
              const active = activeEffects.includes(eff.slug);
              const isDebuff = eff.category === 'debuff';
              return (
                <div key={eff.slug} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[var(--fg-primary)] text-sm">{eff.nameRu}</span>
                      {eff.concentration && (
                        <span className="px-1.5 py-0.5 rounded bg-[var(--status-warn-soft)] text-[var(--status-warn)] font-medium">
                          Конц.
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 rounded font-medium ${
                          isDebuff
                            ? 'bg-[var(--status-blight-soft)] text-[var(--status-blight)]'
                            : 'bg-[var(--status-hp-soft)] text-[var(--status-hp)]'
                        }`}
                      >
                        {isDebuff ? 'Дебафф' : 'Бафф'}
                      </span>
                      {eff.durationRu && <span className="text-[var(--fg-muted)]">· {eff.durationRu}</span>}
                    </div>
                    <p className="text-[var(--fg-secondary)] mt-0.5 leading-relaxed">{eff.hint}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleEffect(eff.slug)}
                    className={`px-3 py-1.5 rounded-lg border font-semibold shrink-0 ${
                      active
                        ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                        : 'bg-[var(--bg-surface)] text-[var(--fg-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {active ? 'Активно ✓' : 'Включить'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: 15 CONDITIONS & EXHAUSTION TRACKER */}
        {tab === 'conditions' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="font-semibold text-[var(--fg-primary)]">Уровень истощения: {hero.exhaustion} / 6</span>
                <div className="inline-flex gap-1 tabular">
                  {[0, 1, 2, 3, 4, 5, 6].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onSave({ ...hero, exhaustion: lvl }, `уровень истощения → ${lvl}`)}
                      className={`w-7 h-7 rounded-lg border font-semibold ${
                        hero.exhaustion === lvl
                          ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)] border-[var(--accent-bronze)]'
                          : 'bg-[var(--bg-surface)] text-[var(--fg-secondary)] border-[var(--border-subtle)]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[var(--fg-secondary)]">{EXHAUSTION_RULES[hero.exhaustion]}</p>
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] pr-1">
              {compendium.conditions
                .filter((c) => c.slug !== 'exhaustion')
                .map((c) => {
                  const active = hero.conditions.includes(c.slug);
                  return (
                    <div key={c.slug} className="py-2.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--fg-primary)] text-sm">{c.nameRu}</div>
                        <p className="text-[var(--fg-secondary)] mt-0.5 line-clamp-2">{c.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCondition(c.slug)}
                        style={active ? resolveConditionStyle(c.slug) : undefined}
                        className={`px-3 py-1.5 rounded-lg border font-semibold shrink-0 ${
                          active
                            ? 'cond-tint-pill'
                            : 'bg-[var(--bg-surface)] text-[var(--fg-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        {active ? 'Висит ×' : 'Повесить'}
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* TAB 3: CUSTOM MODIFIERS / MAGIC ITEMS */}
        {tab === 'custom' && (
          <div className="space-y-4">
            <form onSubmit={handleAddCustom} className="p-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-3">
              <div>
                <label className="block font-medium text-[var(--fg-secondary)] mb-1">
                  Название предмета или эффекта (напр. Плащ защиты, Аура паладина)
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Аура защиты (+3 к спасам)"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--fg-primary)]"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular">
                <label className="block">
                  <span className="text-[var(--fg-muted)]">Бонус КД</span>
                  <input
                    type="number"
                    value={customAc}
                    onChange={(e) => setCustomAc(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[var(--fg-muted)]">Бонус атаки</span>
                  <input
                    type="number"
                    value={customAtk}
                    onChange={(e) => setCustomAtk(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[var(--fg-muted)]">Бонус спасов</span>
                  <input
                    type="number"
                    value={customSave}
                    onChange={(e) => setCustomSave(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[var(--fg-muted)]">Скорость (фт)</span>
                  <input
                    type="number"
                    value={customSpd}
                    onChange={(e) => setCustomSpd(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[var(--accent-bronze)] text-[var(--accent-ink)] font-semibold"
              >
                + Добавить эффект
              </button>
            </form>

            {customEffects.length > 0 && (
              <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {customEffects.map((ce) => (
                  <div key={ce.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-semibold text-[var(--fg-primary)]">{ce.nameRu}</span>
                      <span className="ml-2 text-[var(--fg-secondary)] tabular">
                        {[
                          ce.acBonus ? `КД ${formatSigned(ce.acBonus)}` : '',
                          ce.attackBonus ? `Атака ${formatSigned(ce.attackBonus)}` : '',
                          ce.saveBonus ? `Спасы ${formatSigned(ce.saveBonus)}` : '',
                          ce.speedBonus ? `Скорость ${formatSigned(ce.speedBonus)}` : ''
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSave({
                          ...hero,
                          customEffects: customEffects.filter((x) => x.id !== ce.id)
                        })
                      }
                      className="p-1 text-[var(--fg-muted)] hover:text-[var(--status-danger)]"
                    >
                      <Icon name="trash" className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
