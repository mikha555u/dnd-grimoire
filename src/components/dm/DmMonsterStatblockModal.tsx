import React, { useState } from 'react';
import type { CompendiumData, DamageTypeId, MonsterTemplate } from '../../types/dnd';
import { ModalDialog } from '../ModalDialog';
import {
  DamageRuneBadge,
  DamageTypeIcon,
  Icon,
  resolveElementRowStyle
} from '../Icons';
import { ABILITIES, abilityMod, formatSigned } from '../../engine/rules';
import { MARKER_COLORS, type CombatantEntry } from './dmTypes';

interface DmMonsterStatblockModalProps {
  entry: CombatantEntry | null;
  template: MonsterTemplate | null;
  compendium: CompendiumData;
  onClose: () => void;
  onUpdateCombatant: (id: string, patch: Partial<CombatantEntry>) => void;
  onApplyDamage: (entry: CombatantEntry, amount: number, mode: 'damage' | 'heal', damageType: DamageTypeId) => void;
}

export const DmMonsterStatblockModal: React.FC<DmMonsterStatblockModalProps> = ({
  entry,
  template,
  compendium,
  onClose,
  onUpdateCombatant,
  onApplyDamage
}) => {
  const [dmgAmount, setDmgAmount] = useState('10');
  const [dmgType, setDmgType] = useState<DamageTypeId>('slashing');

  if (!entry || !template) return null;

  const isDown = entry.currentHp === 0;
  const isBloodied = entry.currentHp > 0 && entry.currentHp <= Math.floor(entry.maxHp / 2);
  const marker = MARKER_COLORS.find((m) => m.id === entry.markerColor);

  const legResTotal = template.legendaryResistances || 0;
  const legResUsed = entry.legendaryResUsed || 0;
  const legActTotal = template.legendaryActions?.count || 0;
  const legActUsed = entry.legendaryActUsed || 0;
  const rechargeMap = entry.rechargeUsed || {};

  return (
    <ModalDialog
      open={Boolean(entry && template)}
      onClose={onClose}
      title={entry.name}
      subtitle={`${template.sizeRu} ${template.typeRu.toLowerCase()} · ПО ${template.cr} (${template.xp} опыта)`}
    >
      <div className="space-y-4 text-xs">
        {/* Top Combat Vitals Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)] tabular">
          <div className="flex flex-wrap items-center gap-3">
            {marker && (
              <span
                className="w-3 h-3 rounded-full ring-2 ring-[var(--border-strong)] shrink-0"
                style={{ backgroundColor: marker.hex }}
                title={`Метка: ${marker.labelRu}`}
              />
            )}
            <span className="inline-flex items-center gap-1 font-extrabold text-sm text-[var(--fg-primary)]">
              <Icon name="shield" className="w-4 h-4 text-[var(--accent-bronze)]" />
              КД {entry.ac}
              {template.acNote && <span className="text-[11px] font-normal text-[var(--fg-muted)]">({template.acNote})</span>}
            </span>
            <span className="inline-flex items-center gap-1 font-extrabold text-sm">
              <Icon name="heart" className="w-4 h-4 text-[var(--status-danger)]" />
              <span className={isDown ? 'text-[var(--status-danger)]' : 'text-[var(--fg-primary)]'}>
                {entry.currentHp}/{entry.maxHp}
              </span>
              <span className="text-[11px] font-normal text-[var(--fg-muted)]">({template.hpFormula})</span>
            </span>
            {isBloodied && (
              <span className="px-2 py-0.5 rounded-md bg-[var(--status-danger-soft)] border border-[var(--status-danger)]/50 text-[var(--status-danger)] text-[11px] font-bold">
                Окровавлен
              </span>
            )}
            {isDown && (
              <span className="px-2 py-0.5 rounded-md bg-[var(--status-danger)] text-white text-[11px] font-bold">
                Повержен
              </span>
            )}
          </div>

          <span className="text-[11px] text-[var(--fg-secondary)]">{template.speed}</span>
        </div>

        {/* Quick Typed Damage / Heal Bar right inside Statblock */}
        <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <input
            type="number"
            min={1}
            max={999}
            value={dmgAmount}
            onChange={(e) => setDmgAmount(e.target.value)}
            aria-label="Урон или лечение монстру"
            className="w-16 px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-extrabold tabular"
          />
          <select
            value={dmgType}
            onChange={(e) => setDmgType(e.target.value as DamageTypeId)}
            aria-label="Тип урона монстру"
            className="px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-secondary)]"
          >
            {compendium.damageTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.nameRu}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onApplyDamage(entry, Number(dmgAmount) || 0, 'damage', dmgType)}
            className="btn-chamfer btn-chamfer-danger btn-chamfer-sm text-xs"
          >
            − Урон
          </button>
          <button
            type="button"
            onClick={() => onApplyDamage(entry, Number(dmgAmount) || 0, 'heal', dmgType)}
            className="btn-chamfer btn-chamfer-success btn-chamfer-sm text-xs"
          >
            + Хил
          </button>
        </div>

        {/* 6 Abilities & Saves */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 tabular">
          {ABILITIES.map((a) => {
            const sc = template.abilities[a.key];
            const mod = abilityMod(sc);
            const saveBonus = template.saves?.[a.key];
            return (
              <div key={a.key} className="py-1.5 px-2 rounded-lg bg-[var(--bg-elevated)]/60 text-center">
                <div className="text-[10px] font-bold text-[var(--fg-muted)]">{a.shortRu}</div>
                <div className="text-sm font-extrabold text-[var(--fg-primary)]">
                  {sc} <span className="text-xs font-semibold text-[var(--fg-secondary)]">({formatSigned(mod)})</span>
                </div>
                {saveBonus !== undefined && (
                  <div className="text-[10px] font-bold text-[var(--accent-bronze)]">Сп {formatSigned(saveBonus)}</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Senses, Skills & Damage Resistances/Immunities */}
        <div className="space-y-1.5 text-[11px] text-[var(--fg-secondary)]">
          <div>
            <strong className="text-[var(--fg-primary)]">Чувства: </strong>
            {template.senses}
          </div>
          {template.skills && (
            <div>
              <strong className="text-[var(--fg-primary)]">Навыки: </strong>
              {template.skills}
            </div>
          )}
          {((template.vulnerabilities && template.vulnerabilities.length > 0) ||
            (template.resistances && template.resistances.length > 0) ||
            (template.immunities && template.immunities.length > 0)) && (
            <div className="flex flex-wrap gap-1 pt-1">
              {(template.vulnerabilities || []).map((r) => (
                <DamageRuneBadge
                  key={`v_${r}`}
                  type={r}
                  label={`Уязв: ${compendium.damageTypes.find((d) => d.id === r)?.shortRu || r}`}
                />
              ))}
              {(template.resistances || []).map((r) => (
                <DamageRuneBadge
                  key={`r_${r}`}
                  type={r}
                  label={`Сопр: ${compendium.damageTypes.find((d) => d.id === r)?.shortRu || r}`}
                />
              ))}
              {(template.immunities || []).map((r) => (
                <DamageRuneBadge
                  key={`i_${r}`}
                  type={r}
                  label={`Имм: ${compendium.damageTypes.find((d) => d.id === r)?.shortRu || r}`}
                />
              ))}
            </div>
          )}
          {template.conditionImmunities && template.conditionImmunities.length > 0 && (
            <div>
              <strong className="text-[var(--fg-primary)]">Иммунитет к состояниям: </strong>
              {template.conditionImmunities.join(', ')}
            </div>
          )}
        </div>

        {/* Boss Trackers: Legendary Resistances & Legendary Actions (.rune-pip) */}
        {(legResTotal > 0 || legActTotal > 0) && (
          <div className="py-2.5 border-y border-[var(--border-subtle)] flex flex-wrap items-center gap-5">
            {legResTotal > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[var(--accent-bronze)]">Легенд. сопр.:</span>
                <div className="inline-flex items-center gap-1.5">
                  {Array.from({ length: legResTotal }, (_, i) => {
                    const avail = i < legResTotal - legResUsed;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          onUpdateCombatant(entry.id, {
                            legendaryResUsed: avail ? Math.min(legResTotal, legResUsed + 1) : Math.max(0, legResUsed - 1)
                          })
                        }
                        aria-label={`Легендарное сопротивление ${i + 1}`}
                        className={`w-3 h-3 rune-pip border cursor-pointer ${
                          avail
                            ? 'bg-[var(--accent-bronze)] border-[var(--accent-bronze)]'
                            : 'bg-transparent border-[var(--fg-muted)]'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {legActTotal > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[var(--status-arcane)]">Легенд. действия:</span>
                <div className="inline-flex items-center gap-1.5">
                  {Array.from({ length: legActTotal }, (_, i) => {
                    const avail = i < legActTotal - legActUsed;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          onUpdateCombatant(entry.id, {
                            legendaryActUsed: avail ? Math.min(legActTotal, legActUsed + 1) : Math.max(0, legActUsed - 1)
                          })
                        }
                        aria-label={`Легендарное действие ${i + 1}`}
                        className={`w-3 h-3 rune-pip border cursor-pointer ${
                          avail
                            ? 'bg-[var(--status-arcane)] border-[var(--status-arcane)]'
                            : 'bg-transparent border-[var(--fg-muted)]'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Traits */}
        {template.traits && template.traits.length > 0 && (
          <div className="space-y-1.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Особенности</h3>
            <div className="space-y-1.5">
              {template.traits.map((tr) => (
                <p key={tr.name} className="text-[11px] text-[var(--fg-secondary)] leading-relaxed">
                  <strong className="text-[var(--fg-primary)]">{tr.name}. </strong>
                  {tr.body}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Actions & Attacks (with Elemental Wash & Recharge Tracker) */}
        <div className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Действия и атаки</h3>
          <div className="space-y-1.5">
            {template.actions.map((act) => {
              const elemStyle = resolveElementRowStyle(act.damageType);
              const isSpent = Boolean(rechargeMap[act.name]);
              return (
                <div
                  key={act.name}
                  style={elemStyle}
                  className={`p-2 rounded-lg border border-[var(--border-subtle)]/80 ${
                    elemStyle ? 'elem-row-grad' : 'bg-[var(--bg-canvas)]/50'
                  } ${isSpent ? 'opacity-55' : ''}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[var(--fg-primary)]">
                      {act.damageType && <DamageTypeIcon type={act.damageType} className="w-3.5 h-3.5" />}
                      <span>{act.name}</span>
                    </span>
                    <div className="inline-flex items-center gap-2 tabular">
                      {act.hitBonus !== undefined && (
                        <span className="font-bold text-[var(--accent-bronze)]">{formatSigned(act.hitBonus)}</span>
                      )}
                      {act.damage && <span className="font-semibold text-[var(--fg-primary)]">{act.damage}</span>}
                      {act.recharge && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCombatant(entry.id, {
                              rechargeUsed: { ...rechargeMap, [act.name]: !isSpent }
                            })
                          }
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                            isSpent
                              ? 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-muted)] line-through'
                              : 'bg-[var(--status-warn-soft)] border-[var(--status-warn)] text-[var(--status-warn)]'
                          }`}
                        >
                          Перезар. {act.recharge}
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--fg-secondary)] leading-relaxed">{act.body}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legendary Actions List */}
        {template.legendaryActions && (
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Легендарные действия ({template.legendaryActions.count} в раунд)
            </h3>
            <div className="space-y-1">
              {template.legendaryActions.items.map((la) => (
                <p key={la.name} className="text-[11px] text-[var(--fg-secondary)] leading-relaxed">
                  <strong className="text-[var(--fg-primary)]">{la.name}. </strong>
                  {la.body}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
