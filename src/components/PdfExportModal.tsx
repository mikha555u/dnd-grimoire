import React, { useMemo, useRef, useState } from 'react';
import { ModalDialog } from './ModalDialog';
import { Icon } from './Icons';
import type { CharacterSheet, CompendiumData, CompendiumSpell } from '../types/dnd';
import {
  ABILITIES,
  abilityMod,
  ALIGNMENTS_3X3,
  computeActiveEffectMods,
  computeArmorClass,
  computeAutoGrantedSubclassSpells,
  computeEffectiveProficiencies,
  computeEffectiveSpeed,
  computeHitDicePools,
  computeInitiative,
  computePactSlotInfo,
  computePassiveScore,
  computeSkillBonus,
  computeSpellStats,
  computeWeaponStyleBonuses,
  formatClassLevelsLabelRu,
  formatSigned,
  getEffectiveClassLevels,
  getEffectiveSubclasses,
  getEffectiveWeaponDamageDice,
  isMetaBoilerplateFeature,
  proficiencyBonus,
  scaleCantripDamageFormula,
  SKILLS
} from '../engine/rules';

interface PdfExportModalProps {
  open: boolean;
  onClose: () => void;
  hero: CharacterSheet;
  compendium: CompendiumData;
  spells: CompendiumSpell[];
  cleanFeatures: { title: string; badge: string; body: string }[];
}

type PdfEdition = '2014' | '2024';

const IFRAME_DOC_BASE_CSS = `
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #14161a;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  @page {
    size: A4 portrait;
    margin: 7mm;
  }
`;

const PRINT_SHEET_CSS = `
  .pdf-a4-page {
    width: 100%;
    max-width: 196mm;
    min-height: 278mm;
    margin: 0 auto 16px auto;
    padding: 4mm;
    background: #ffffff;
    color: #14161a;
    font-family: "Onest", system-ui, -apple-system, "Segoe UI", sans-serif;
    font-size: 10px;
    line-height: 1.32;
    border: 1px solid #d0d5dd;
    page-break-after: always;
    break-after: page;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .pdf-a4-page * { box-sizing: border-box; }
  .pdf-a4-page:last-child {
    page-break-after: auto;
    break-after: auto;
    margin-bottom: 0;
  }
  @media print {
    .pdf-a4-page {
      width: 100%;
      min-height: auto;
      margin: 0;
      padding: 0;
      border: none;
    }
  }
  .p-box {
    border: 1.25px solid #22262e;
    border-radius: 6px;
    padding: 5px 7px;
    background: #ffffff;
  }
  .p-box-soft {
    border: 1px solid #7a828e;
    border-radius: 5px;
    padding: 4px 6px;
  }
  .p-cap {
    font-size: 7.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #4b5360;
  }
  .p-title-bottom {
    margin-top: 4px;
    padding-top: 2px;
    border-top: 0.75px solid #cbd0d8;
    text-align: center;
    font-size: 7.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #3a414c;
  }
  .p-num {
    font-variant-numeric: tabular-nums;
    font-family: "JetBrains Mono", "Onest", monospace;
  }
  .p-grid-3 {
    display: grid;
    grid-template-columns: 33% 34% 1fr;
    gap: 7px;
    align-items: start;
  }
  .p-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
    align-items: start;
  }
  .p-dot {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 999px;
    border: 1.2px solid #181b20;
    flex-shrink: 0;
  }
  .p-dot-filled {
    background: #181b20;
  }
  .p-dot-exp {
    background: #181b20;
    box-shadow: 0 0 0 1.5px #ffffff, 0 0 0 2.6px #181b20;
  }
  .p-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }
  .p-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9px;
  }
  .p-table th {
    text-align: left;
    font-size: 7.5px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #4b5360;
    border-bottom: 1px solid #22262e;
    padding: 2px 3px;
  }
  .p-table td {
    border-bottom: 0.75px solid #d5dae2;
    padding: 2.5px 3px;
    vertical-align: top;
  }
`;

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  open,
  onClose,
  hero,
  compendium,
  spells,
  cleanFeatures
}) => {
  const [edition, setEdition] = useState<PdfEdition>('2014');
  const [includeWeights, setIncludeWeights] = useState<boolean>(Boolean(hero.trackWeight));
  const previewRef = useRef<HTMLDivElement>(null);

  const cls = compendium.classes.find((c) => c.slug === hero.classSlug);
  const race = compendium.races.find((r) => r.slug === hero.raceSlug);
  const subrace = hero.subraceCode ? race?.subraces.find((s) => s.code === hero.subraceCode) || null : null;
  const bg = compendium.backgrounds.find((b) => b.slug === hero.backgroundSlug);
  const alignmentRu = ALIGNMENTS_3X3.find((a) => a.code === hero.alignment)?.nameRu || hero.alignment;

  const raceFullLabel = subrace
    ? subrace.nameRu.toLowerCase().includes((race?.nameRu || '').toLowerCase())
      ? subrace.nameRu
      : `${race?.nameRu || hero.raceSlug} (${subrace.nameRu})`
    : race?.nameRu || hero.raceSlug;

  const sizeLabelRu =
    race?.size?.toLowerCase() === 'small'
      ? 'Маленький'
      : race?.size?.toLowerCase() === 'large'
        ? 'Большой'
        : 'Средний';

  const pb = proficiencyBonus(hero.level);
  const effectMods = useMemo(() => computeActiveEffectMods(hero, compendium), [hero, compendium]);
  const acInfo = useMemo(() => computeArmorClass(hero, compendium), [hero, compendium]);
  const initInfo = useMemo(() => computeInitiative(hero, compendium), [hero, compendium]);
  const effSpeed = useMemo(() => computeEffectiveSpeed(hero, compendium), [hero, compendium]);
  const hitDicePools = useMemo(() => computeHitDicePools(hero, compendium), [hero, compendium]);
  const pactSlotInfo = useMemo(() => computePactSlotInfo(hero), [hero]);
  const spellStats = useMemo(() => computeSpellStats(hero, compendium), [hero, compendium]);
  const autoSubclassSpells = useMemo(() => computeAutoGrantedSubclassSpells(hero, compendium), [hero, compendium]);

  const allHeroSpells = useMemo(() => {
    const slugs = new Set([
      ...hero.cantrips,
      ...hero.knownOrPreparedSpells,
      ...(hero.externalSpells || []),
      ...autoSubclassSpells.map((x) => x.slug)
    ]);
    return spells
      .filter((s) => slugs.has(s.slug))
      .sort((a, b) => a.level - b.level || a.nameRu.localeCompare(b.nameRu, 'ru'));
  }, [spells, hero.cantrips, hero.knownOrPreparedSpells, hero.externalSpells, autoSubclassSpells]);

  const preparedSet = useMemo(() => {
    const isPrep = cls?.spellcasting.mode === 'prepared' || cls?.spellcasting.mode === 'spellbook';
    const base = isPrep ? hero.preparedSpells ?? hero.knownOrPreparedSpells : hero.knownOrPreparedSpells;
    return new Set([
      ...hero.cantrips,
      ...base,
      ...(hero.externalSpells || []),
      ...autoSubclassSpells.map((x) => x.slug)
    ]);
  }, [cls, hero.preparedSpells, hero.knownOrPreparedSpells, hero.cantrips, hero.externalSpells, autoSubclassSpells]);

  const combatCantrips = useMemo(
    () =>
      allHeroSpells
        .filter((s) => s.level === 0 && Boolean(s.damageFormula))
        .map((sp) => ({
          nameRu: `${sp.nameRu} (заговор)`,
          hit: sp.saveAbility
            ? `Спас ${sp.saveAbility} ${spellStats?.dc || 8 + pb}`
            : formatSigned(spellStats?.attackBonus ?? pb),
          dmg: `${scaleCantripDamageFormula(sp.damageFormula, hero.level)} (${sp.schoolRu.toLowerCase()})`
        })),
    [allHeroSpells, hero.level, spellStats, pb]
  );

  const effectiveProfs = useMemo(() => computeEffectiveProficiencies(hero, compendium), [hero, compendium]);

  const armorProfsLabel =
    effectiveProfs.armor.length > 0
      ? effectiveProfs.armor
          .map((c) => (c === 'light' ? 'Лёгкие' : c === 'medium' ? 'Средние' : c === 'heavy' ? 'Тяжёлые' : c === 'shield' ? 'Щиты' : c))
          .join(', ')
      : 'Нет';

  const weaponProfsLabel =
    effectiveProfs.weapons.length > 0
      ? effectiveProfs.weapons.map((w) => (w === 'simple' ? 'Простое' : w === 'martial' ? 'Воинское' : w)).join(', ')
      : 'По классу';

  const totalWeight = hero.inventory.reduce((sum, i) => sum + i.qty * i.weightLb, 0);
  const hitDiceSummary = hitDicePools.map((p) => `${p.max - p.used}/${p.max}d${p.die}`).join(' + ');

  // Clean fallback check for subclasses & multiclass features in case cleanFeatures wasn't passed
  const printFeatures = useMemo(() => {
    if (cleanFeatures.length > 0) return cleanFeatures;
    const out: { title: string; badge: string; body: string }[] = [];
    const clMap = getEffectiveClassLevels(hero);
    const subMap = getEffectiveSubclasses(hero);
    for (const [cSlug, cLvl] of Object.entries(clMap)) {
      const cDef = compendium.classes.find((c) => c.slug === cSlug);
      const subDef = subMap[cSlug] ? compendium.subclasses.find((s) => s.slug === subMap[cSlug]) : null;
      for (const f of cDef?.features || []) {
        if (f.level <= cLvl && !isMetaBoilerplateFeature(f.nameRu, f.body, Boolean(subDef))) {
          out.push({ title: f.nameRu, badge: `${cDef?.nameRu} ${f.level}`, body: f.body });
        }
      }
    }
    return out;
  }, [cleanFeatures, hero, compendium]);

  const handlePrintPdf = () => {
    if (!previewRef.current) return;
    const htmlBody = previewRef.current.innerHTML;
    const safeTitle = `${hero.name.replace(/\s+/g, '_')}_DnD_${edition}`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }

    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle}</title>
  <style>${IFRAME_DOC_BASE_CSS}${PRINT_SHEET_CSS}</style>
</head>
<body>${htmlBody}</body>
</html>`);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }, 180);
  };

  if (!open) return null;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Экспорт стандартного листа D&D в PDF (A4)"
      subtitle="Векторная вёрстка под формат A4: выберите официальную структуру редакции 2014 или 2024 года"
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-4 text-xs">
        {/* Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="inline-flex p-0.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)]">
            <button
              type="button"
              onClick={() => setEdition('2014')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                edition === '2014'
                  ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                  : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
              }`}
            >
              Стандартный лист D&amp;D 5e (2014)
            </button>
            <button
              type="button"
              onClick={() => setEdition('2024')}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                edition === '2024'
                  ? 'bg-[var(--accent-bronze)] text-[var(--accent-ink)]'
                  : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
              }`}
            >
              Стандартный лист D&amp;D (2024)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--fg-secondary)]">
              <input
                type="checkbox"
                checked={includeWeights}
                onChange={(e) => setIncludeWeights(e.target.checked)}
              />
              <span>Печатать вес предметов</span>
            </label>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
            >
              <Icon name="printer" className="w-3.5 h-3.5" />
              <span>Сохранить в PDF / Печать A4</span>
            </button>
          </div>
        </div>

        {/* Embedded Scoped Styles for Live On-Screen A4 Sheet Preview */}
        <div className="max-h-[70vh] overflow-y-auto rounded-xl bg-[#e8ebf0] p-3 sm:p-5 border border-[var(--border-subtle)]">
          <style>{PRINT_SHEET_CSS}</style>
          <div ref={previewRef} className="overflow-x-auto">
            {edition === '2014' ? (
              /* =============================================================
                 OFFICIAL D&D 5E (2014) 3-PAGE STANDARD CHARACTER SHEET
              ============================================================= */
              <>
                {/* PAGE 1 (2014): CORE 3-COLUMN SHEET */}
                <div className="pdf-a4-page">
                  {/* Classic 2014 Top Header: Name + 6 Fields */}
                  <div className="p-box" style={{ display: 'grid', gridTemplateColumns: '36% 1fr', gap: '10px', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '16px', fontWeight: 700, borderBottom: '1px solid #22262e', paddingBottom: '2px' }}>
                        {hero.name}
                      </div>
                      <div className="p-cap" style={{ marginTop: '2px' }}>Имя персонажа · D&amp;D 5e (2014)</div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px 8px' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{formatClassLevelsLabelRu(hero, compendium)}</div>
                        <div className="p-cap" style={{ borderTop: '0.75px solid #cbd0d8' }}>Класс и уровень</div>
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{bg?.nameRu || '—'}</div>
                        <div className="p-cap" style={{ borderTop: '0.75px solid #cbd0d8' }}>Предыстория</div>
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{hero.playerName || '—'}</div>
                        <div className="p-cap" style={{ borderTop: '0.75px solid #cbd0d8' }}>Имя игрока</div>
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{raceFullLabel}</div>
                        <div className="p-cap" style={{ borderTop: '0.75px solid #cbd0d8' }}>Раса</div>
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{alignmentRu}</div>
                        <div className="p-cap" style={{ borderTop: '0.75px solid #cbd0d8' }}>Мировоззрение</div>
                      </div>
                      <div>
                        <div className="p-num" style={{ fontWeight: 600 }}>{hero.xp}</div>
                        <div className="p-cap" style={{ borderTop: '0.75px solid #cbd0d8' }}>Опыт (XP)</div>
                      </div>
                    </div>
                  </div>

                  {/* 3 Classic Columns */}
                  <div className="p-grid-3" style={{ flex: 1 }}>
                    {/* COL 1 (2014): 6 Vertical Abilities + Inspiration/PB/Saves/18 Alphabetical Skills + Passive + Profs */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '58px 1fr', gap: '5px' }}>
                        {/* 6 Vertical Ability Plaques */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {ABILITIES.map((ab) => {
                            const sc = hero.abilities[ab.key];
                            const mod = abilityMod(sc);
                            return (
                              <div key={ab.key} className="p-box" style={{ textAlign: 'center', padding: '4px 2px' }}>
                                <div className="p-cap" style={{ fontSize: '6.8px' }}>{ab.shortRu}</div>
                                <div className="p-num" style={{ fontSize: '14px', fontWeight: 700, lineHeight: 1.15, margin: '2px 0' }}>
                                  {formatSigned(mod)}
                                </div>
                                <div
                                  className="p-num"
                                  style={{
                                    display: 'inline-block',
                                    padding: '0 6px',
                                    borderRadius: '999px',
                                    border: '1px solid #22262e',
                                    fontSize: '8.5px',
                                    fontWeight: 700
                                  }}
                                >
                                  {sc}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Inspiration + PB + Saves + 18 Skills */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div className="p-box p-row">
                            <span className="p-num" style={{ fontWeight: 700, width: '18px', textAlign: 'center', border: '1px solid #22262e', borderRadius: '3px' }}>
                              {hero.inspiration ? '✓' : ' '}
                            </span>
                            <span className="p-cap" style={{ flex: 1, marginLeft: '4px' }}>Вдохновение</span>
                          </div>
                          <div className="p-box p-row">
                            <span className="p-num" style={{ fontWeight: 700 }}>+{pb}</span>
                            <span className="p-cap" style={{ flex: 1, marginLeft: '6px' }}>Бонус мастерства</span>
                          </div>

                          <div className="p-box">
                            {ABILITIES.map((ab) => {
                              const isProf = hero.savingThrowProficiencies.includes(ab.key);
                              const val = abilityMod(hero.abilities[ab.key]) + (isProf ? pb : 0) + effectMods.saveFlatBonus;
                              return (
                                <div key={ab.key} className="p-row" style={{ padding: '1px 0', fontSize: '8.5px' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <span className={`p-dot ${isProf ? 'p-dot-filled' : ''}`} />
                                    <span>{ab.nameRu}</span>
                                  </span>
                                  <strong className="p-num">{formatSigned(val)}</strong>
                                </div>
                              );
                            })}
                            <div className="p-title-bottom">Спасброски</div>
                          </div>

                          <div className="p-box">
                            {SKILLS.map((sk) => {
                              const { total, isProf, isExpert } = computeSkillBonus(hero, sk.key);
                              const abShort = ABILITIES.find((a) => a.key === sk.ability)?.shortRu;
                              return (
                                <div key={sk.key} className="p-row" style={{ padding: '0.8px 0', fontSize: '8.2px' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <span className={`p-dot ${isExpert ? 'p-dot-exp' : isProf ? 'p-dot-filled' : ''}`} />
                                    <span>
                                      {sk.nameRu.replace(' (Расследование)', '')}{' '}
                                      <span style={{ color: '#6b7280', fontSize: '7px' }}>({abShort})</span>
                                    </span>
                                  </span>
                                  <strong className="p-num">{formatSigned(total)}</strong>
                                </div>
                              );
                            })}
                            <div className="p-title-bottom">Навыки</div>
                          </div>
                        </div>
                      </div>

                      <div className="p-box p-row">
                        <strong className="p-num" style={{ fontSize: '11px' }}>{computePassiveScore(hero, 'perception')}</strong>
                        <span className="p-cap" style={{ flex: 1, marginLeft: '6px' }}>Пассивная мудрость (Внимательность)</span>
                      </div>

                      <div className="p-box" style={{ fontSize: '8.5px' }}>
                        <div><strong>Языки:</strong> {hero.languages.join(', ') || 'Общий'}</div>
                        <div><strong>Доспехи:</strong> {armorProfsLabel}</div>
                        <div><strong>Оружие:</strong> {weaponProfsLabel}</div>
                        {hero.toolProficiencies.length > 0 && (
                          <div><strong>Инструменты:</strong> {hero.toolProficiencies.join(', ')}</div>
                        )}
                        <div className="p-title-bottom">Прочие владения и языки</div>
                      </div>
                    </div>

                    {/* COL 2 (2014): AC/Init/Speed + HP + Hit Dice/Death Saves + Attacks + Coins/Equipment */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px', textAlign: 'center' }}>
                        <div className="p-box">
                          <div className="p-cap">КД</div>
                          <div className="p-num" style={{ fontSize: '15px', fontWeight: 700 }}>{acInfo.total}</div>
                          <div style={{ fontSize: '7px', color: '#4b5360' }}>{hero.shieldEquipped ? 'со щитом' : 'защита'}</div>
                        </div>
                        <div className="p-box">
                          <div className="p-cap">Инициатива</div>
                          <div className="p-num" style={{ fontSize: '15px', fontWeight: 700 }}>{formatSigned(initInfo.total)}</div>
                          <div style={{ fontSize: '7px', color: '#4b5360' }}>d20</div>
                        </div>
                        <div className="p-box">
                          <div className="p-cap">Скорость</div>
                          <div className="p-num" style={{ fontSize: '15px', fontWeight: 700 }}>{effSpeed} фт</div>
                          <div style={{ fontSize: '7px', color: '#4b5360' }}>{hero.darkvision ? `ТЗ ${hero.darkvision} фт` : 'ход'}</div>
                        </div>
                      </div>

                      <div className="p-box">
                        <div className="p-row" style={{ fontSize: '8.5px', color: '#4b5360' }}>
                          <span>Максимум хитов: <strong className="p-num" style={{ color: '#14161a' }}>{hero.maxHp}</strong></span>
                          <span>Временные: <strong className="p-num" style={{ color: '#14161a' }}>{hero.tempHp || '—'}</strong></span>
                        </div>
                        <div className="p-num" style={{ fontSize: '16px', fontWeight: 700, margin: '3px 0' }}>
                          {hero.currentHp} / {hero.maxHp}
                        </div>
                        {hero.resistances.length > 0 && (
                          <div style={{ fontSize: '7.5px', color: '#374151' }}>
                            Сопр.: {hero.resistances.map((r) => compendium.damageTypes.find((d) => d.id === r)?.shortRu || r).join(', ')}
                          </div>
                        )}
                        <div className="p-title-bottom">Текущие хиты</div>
                      </div>

                      <div className="p-grid-2">
                        <div className="p-box">
                          <div className="p-num" style={{ fontWeight: 700, fontSize: '10px', textAlign: 'center' }}>{hitDiceSummary}</div>
                          <div className="p-title-bottom">Кости хитов</div>
                        </div>
                        <div className="p-box" style={{ fontSize: '8px' }}>
                          <div className="p-row">
                            <span>Успехи</span>
                            <span>
                              {[1, 2, 3].map((n) => (
                                <span key={n} className={`p-dot ${hero.deathSaves.successes >= n ? 'p-dot-filled' : ''}`} style={{ marginLeft: '3px' }} />
                              ))}
                            </span>
                          </div>
                          <div className="p-row" style={{ marginTop: '2px' }}>
                            <span>Провалы</span>
                            <span>
                              {[1, 2, 3].map((n) => (
                                <span key={n} className={`p-dot ${hero.deathSaves.failures >= n ? 'p-dot-filled' : ''}`} style={{ marginLeft: '3px' }} />
                              ))}
                            </span>
                          </div>
                          <div className="p-title-bottom">Спасброски смерти</div>
                        </div>
                      </div>

                      <div className="p-box">
                        <table className="p-table">
                          <thead>
                            <tr>
                              <th>Название</th>
                              <th>Попад.</th>
                              <th>Урон / Вид</th>
                            </tr>
                          </thead>
                          <tbody>
                            {hero.attacks.map((atk) => {
                              const statMod = abilityMod(hero.abilities[atk.ability]) + atk.magicBonus;
                              const styleB = computeWeaponStyleBonuses(hero, atk, compendium);
                              const toHit = statMod + (atk.proficient ? pb : 0) + effectMods.attackFlatBonus + styleB.hitBonus;
                              const dmgFlat = statMod + styleB.dmgBonus;
                              return (
                                <tr key={atk.id}>
                                  <td><strong>{atk.nameRu}</strong></td>
                                  <td className="p-num"><strong>{formatSigned(toHit)}</strong></td>
                                  <td className="p-num">
                                    {getEffectiveWeaponDamageDice(atk)}
                                    {dmgFlat !== 0 ? formatSigned(dmgFlat) : ''} {atk.damageType}
                                  </td>
                                </tr>
                              );
                            })}
                            {combatCantrips.map((cc) => (
                              <tr key={cc.nameRu}>
                                <td>{cc.nameRu}</td>
                                <td className="p-num">{cc.hit}</td>
                                <td className="p-num">{cc.dmg}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <div className="p-title-bottom">Атаки и заклинания</div>
                      </div>

                      <div className="p-box">
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '3px', textAlign: 'center', marginBottom: '5px', paddingBottom: '4px', borderBottom: '0.75px solid #cbd0d8' }}>
                          {([['cp', 'ММ'], ['sp', 'СМ'], ['ep', 'ЭМ'], ['gp', 'ЗМ'], ['pp', 'ПМ']] as const).map(([ck, lbl]) => (
                            <div key={ck} className="p-box-soft" style={{ padding: '2px' }}>
                              <div className="p-cap" style={{ fontSize: '6.5px' }}>{lbl}</div>
                              <div className="p-num" style={{ fontWeight: 700 }}>{hero.coins[ck]}</div>
                            </div>
                          ))}
                        </div>
                        <div style={{ fontSize: '8.3px', columns: 2, columnGap: '8px' }}>
                          {hero.inventory.slice(0, 24).map((it) => (
                            <div key={it.id} style={{ breakInside: 'avoid', padding: '1px 0' }}>
                              • {it.nameRu} {it.qty > 1 ? `×${it.qty}` : ''}
                              {includeWeights && it.weightLb > 0 ? ` (${(it.weightLb * it.qty).toFixed(1)} фнт)` : ''}
                            </div>
                          ))}
                        </div>
                        <div className="p-title-bottom">
                          Снаряжение {includeWeights ? `· Вес ${totalWeight.toFixed(1)} фнт` : ''}
                        </div>
                      </div>
                    </div>

                    {/* COL 3 (2014): 4 Personality Boxes + Resources + Clean Class/Race/Feat Abilities */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      {([
                        ['Черты характера', hero.notes.personality],
                        ['Идеалы', hero.notes.ideals],
                        ['Привязанности', hero.notes.bonds],
                        ['Слабости', hero.notes.flaws]
                      ] as const).map(([lbl, val]) => (
                        <div key={lbl} className="p-box" style={{ fontSize: '8.3px' }}>
                          <div style={{ minHeight: '18px' }}>{val || '—'}</div>
                          <div className="p-title-bottom">{lbl}</div>
                        </div>
                      ))}

                      <div className="p-box" style={{ fontSize: '8.2px' }}>
                        {hero.resources.length > 0 && (
                          <div style={{ marginBottom: '5px', paddingBottom: '4px', borderBottom: '0.75px solid #cbd0d8' }}>
                            {hero.resources.map((r) => (
                              <div key={r.id} className="p-row">
                                <strong>{r.nameRu}</strong>
                                <span className="p-num">{r.current}/{r.max}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {printFeatures.slice(0, 11).map((f, idx) => (
                            <div key={idx}>
                              <div>
                                <strong>{f.title}</strong>{' '}
                                <span style={{ color: '#6b7280', fontSize: '7.2px' }}>({f.badge})</span>
                              </div>
                              <div style={{ color: '#2b303a' }}>
                                {f.body.length > 190 ? `${f.body.slice(0, 188)}…` : f.body}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="p-title-bottom">Умения и особенности</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* PAGE 2 (2014): APPEARANCE, BACKSTORY, ALLIES, ATTUNEMENT & ADDITIONAL FEATURES */}
                <div className="pdf-a4-page">
                  <div className="p-box" style={{ display: 'grid', gridTemplateColumns: '32% 1fr', gap: '10px', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '15px', fontWeight: 700 }}>{hero.name}</div>
                      <div className="p-cap">Детали и история персонажа · Лист 2</div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px 8px', fontSize: '8.5px' }}>
                      <div><strong>Возраст:</strong> {hero.appearance?.age || '—'}</div>
                      <div><strong>Рост:</strong> {hero.appearance?.height || '—'}</div>
                      <div><strong>Вес:</strong> {hero.appearance?.weight || '—'}</div>
                      <div><strong>Глаза:</strong> {hero.appearance?.eyes || '—'}</div>
                      <div><strong>Кожа:</strong> {hero.appearance?.skin || '—'}</div>
                      <div><strong>Волосы:</strong> {hero.appearance?.hair || '—'}</div>
                    </div>
                  </div>

                  <div className="p-grid-2" style={{ flex: 1 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div className="p-box" style={{ minHeight: '110px' }}>
                        <div style={{ whiteSpace: 'pre-line' }}>{hero.notes.backstory || '—'}</div>
                        <div className="p-title-bottom">Предыстория и биография персонажа</div>
                      </div>
                      {printFeatures.length > 11 && (
                        <div className="p-box" style={{ fontSize: '8.3px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {printFeatures.slice(11).map((f, idx) => (
                            <div key={idx}>
                              <strong>{f.title}</strong> ({f.badge}): {f.body}
                            </div>
                          ))}
                          <div className="p-title-bottom">Дополнительные умения и особенности</div>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div className="p-box" style={{ minHeight: '90px' }}>
                        <div style={{ whiteSpace: 'pre-line' }}>{hero.notes.sessionNotes || '—'}</div>
                        <div className="p-title-bottom">Союзники, организации и заметки</div>
                      </div>
                      <div className="p-box">
                        <div className="p-cap" style={{ marginBottom: '4px' }}>Настройка на магические предметы (макс. 3)</div>
                        {[0, 1, 2].map((slotIdx) => {
                          const att = (hero.attunements || [])[slotIdx];
                          return (
                            <div key={slotIdx} className="p-row" style={{ padding: '3px 0', borderBottom: '0.75px solid #e5e7eb' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                <span className={`p-dot ${att?.active ? 'p-dot-filled' : ''}`} />
                                <span>{att?.nameRu || '____________________________'}</span>
                              </span>
                            </div>
                          );
                        })}
                        <div className="p-title-bottom">Сокровища и магические предметы</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* PAGE 3 (2014): SPELLCASTING SHEET (Whenever hero has spellcasting or spells) */}
                {(spellStats || allHeroSpells.length > 0) && (
                  <div className="pdf-a4-page">
                    <div className="p-box" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', textAlign: 'center' }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700 }}>{cls?.nameRu || 'Заклинатель'}</div>
                        <div className="p-cap">Класс заклинателя</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700 }}>
                          {spellStats ? ABILITIES.find((a) => a.key === spellStats.ability)?.nameRu : '—'}
                        </div>
                        <div className="p-cap">Базовая характеристика</div>
                      </div>
                      <div>
                        <div className="p-num" style={{ fontSize: '14px', fontWeight: 700 }}>{spellStats?.dc ?? '—'}</div>
                        <div className="p-cap">Сл спасброска</div>
                      </div>
                      <div>
                        <div className="p-num" style={{ fontSize: '14px', fontWeight: 700 }}>
                          {spellStats ? formatSigned(spellStats.attackBonus) : '—'}
                        </div>
                        <div className="p-cap">Бонус атаки заклинанием</div>
                      </div>
                    </div>

                    <div className="p-grid-3" style={{ flex: 1 }}>
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((circle) => {
                        const circleSpells = allHeroSpells.filter((s) => s.level === circle);
                        const slot = hero.spellSlots.find((s) => s.level === circle);
                        const pactMatches = pactSlotInfo && pactSlotInfo.level === circle ? pactSlotInfo : null;
                        if (circle > 3 && circleSpells.length === 0 && !slot && !pactMatches) return null;
                        return (
                          <div key={circle} className="p-box" style={{ fontSize: '8.3px' }}>
                            <div className="p-row" style={{ borderBottom: '1px solid #22262e', paddingBottom: '2px', marginBottom: '4px' }}>
                              <strong>{circle === 0 ? 'Заговоры (0 круг)' : `${circle}-й круг`}</strong>
                              {circle > 0 && (
                                <span className="p-num" style={{ fontSize: '8px' }}>
                                  {slot ? `Ячейки: ${slot.max - slot.used}/${slot.max}` : ''}
                                  {pactMatches ? ` Договор: ${pactMatches.max - pactMatches.used}/${pactMatches.max}` : ''}
                                </span>
                              )}
                            </div>
                            {circleSpells.length === 0 ? (
                              <div style={{ color: '#9ca3af' }}>—</div>
                            ) : (
                              circleSpells.map((sp) => (
                                <div key={sp.slug} className="p-row" style={{ padding: '1.5px 0', borderBottom: '0.5px solid #e5e7eb' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    {circle > 0 && (
                                      <span className={`p-dot ${preparedSet.has(sp.slug) ? 'p-dot-filled' : ''}`} />
                                    )}
                                    <span>
                                      <strong>{sp.nameRu}</strong>
                                      {sp.concentration ? ' (К)' : ''}
                                      {sp.ritual ? ' (Р)' : ''}
                                    </span>
                                  </span>
                                  <span style={{ color: '#6b7280', fontSize: '7.5px' }}>{sp.range}</span>
                                </div>
                              ))
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* =============================================================
                 OFFICIAL D&D (2024 / 5.5E) 2-PAGE STANDARD CHARACTER SHEET
                 (Skills grouped directly inside their Ability Score blocks!)
              ============================================================= */
              <>
                {/* PAGE 1 (2024): GROUPED ABILITY+SAVE+SKILLS BLOCKS, COMBAT VITALS, WEAPONS & CLASS FEATURES */}
                <div className="pdf-a4-page">
                  {/* 2024 Top Banner: Identity + Level Circle + AC Shield + HP/HitDice/DeathSaves */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 78px 92px 190px', gap: '7px', alignItems: 'stretch' }}>
                    <div className="p-box" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: '16px', fontWeight: 700 }}>{hero.name}</div>
                        <div className="p-cap">Имя персонажа · Формат листа D&amp;D 2024</div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '3px 8px', marginTop: '4px', fontSize: '8.5px' }}>
                        <div><strong>Класс:</strong> {formatClassLevelsLabelRu(hero, compendium)}</div>
                        <div><strong>Вид (Раса):</strong> {raceFullLabel}</div>
                        <div><strong>Предыстория:</strong> {bg?.nameRu || '—'}</div>
                        <div><strong>Мировоззрение:</strong> {alignmentRu}</div>
                      </div>
                    </div>

                    <div className="p-box" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <div className="p-cap">Уровень</div>
                      <div className="p-num" style={{ fontSize: '20px', fontWeight: 700 }}>{hero.level}</div>
                      <div className="p-num" style={{ fontSize: '7.5px', color: '#4b5360' }}>XP {hero.xp}</div>
                    </div>

                    <div className="p-box" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center', borderWidth: '2px' }}>
                      <div className="p-cap">Класс Доспеха</div>
                      <div className="p-num" style={{ fontSize: '20px', fontWeight: 700 }}>{acInfo.total}</div>
                      <div style={{ fontSize: '7.5px' }}>Щит: {hero.shieldEquipped ? '☑ Да' : '☐ Нет'}</div>
                    </div>

                    <div className="p-box" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontSize: '8.3px' }}>
                      <div className="p-row">
                        <span className="p-cap">Хиты</span>
                        <strong className="p-num" style={{ fontSize: '13px' }}>
                          {hero.currentHp} / {hero.maxHp} {hero.tempHp > 0 ? `(+${hero.tempHp})` : ''}
                        </strong>
                      </div>
                      <div className="p-row" style={{ borderTop: '0.75px solid #d5dae2', paddingTop: '2px' }}>
                        <span>Кости хитов:</span>
                        <strong className="p-num">{hitDiceSummary}</strong>
                      </div>
                      <div className="p-row" style={{ borderTop: '0.75px solid #d5dae2', paddingTop: '2px' }}>
                        <span>Спас. смерти:</span>
                        <span>Усп {hero.deathSaves.successes}/3 · Пров {hero.deathSaves.failures}/3</span>
                      </div>
                    </div>
                  </div>

                  {/* 2024 Quick Metrics Strip: Proficiency | Initiative | Speed | Size | Passive Perception | Heroic Inspiration */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '5px', textAlign: 'center' }}>
                    <div className="p-box-soft"><div className="p-cap">Бонус маст.</div><strong className="p-num" style={{ fontSize: '12px' }}>+{pb}</strong></div>
                    <div className="p-box-soft"><div className="p-cap">Инициатива</div><strong className="p-num" style={{ fontSize: '12px' }}>{formatSigned(initInfo.total)}</strong></div>
                    <div className="p-box-soft"><div className="p-cap">Скорость</div><strong className="p-num" style={{ fontSize: '12px' }}>{effSpeed} фт</strong></div>
                    <div className="p-box-soft"><div className="p-cap">Размер</div><strong style={{ fontSize: '11px' }}>{sizeLabelRu}</strong></div>
                    <div className="p-box-soft"><div className="p-cap">Пасс. Вним.</div><strong className="p-num" style={{ fontSize: '12px' }}>{computePassiveScore(hero, 'perception')}</strong></div>
                    <div className="p-box-soft"><div className="p-cap">Героич. вдохн.</div><strong style={{ fontSize: '11px' }}>{hero.inspiration ? '☑ Есть' : '☐ Нет'}</strong></div>
                  </div>

                  {/* 2024 Main Body: Left 2-Column Grouped Abilities (Ability + Save + Its Skills!) | Right Weapons & Class Features */}
                  <div style={{ display: 'grid', gridTemplateColumns: '46% 1fr', gap: '7px', flex: 1 }}>
                    {/* 6 Signature 2024 Ability Cards with Embedded Saving Throw & Skills */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px', alignContent: 'start' }}>
                      {ABILITIES.map((ab) => {
                        const sc = hero.abilities[ab.key];
                        const mod = abilityMod(sc);
                        const isSaveProf = hero.savingThrowProficiencies.includes(ab.key);
                        const saveVal = mod + (isSaveProf ? pb : 0) + effectMods.saveFlatBonus;
                        const abSkills = SKILLS.filter((s) => s.ability === ab.key);

                        return (
                          <div key={ab.key} className="p-box" style={{ fontSize: '8.2px' }}>
                            <div className="p-row" style={{ borderBottom: '1px solid #22262e', paddingBottom: '3px', marginBottom: '3px' }}>
                              <div>
                                <div className="p-cap" style={{ color: '#14161a', fontSize: '8px' }}>{ab.nameRu}</div>
                                <div className="p-num" style={{ fontSize: '7.5px', color: '#4b5360' }}>Значение: {sc}</div>
                              </div>
                              <div className="p-num" style={{ fontSize: '15px', fontWeight: 700 }}>
                                {formatSigned(mod)}
                              </div>
                            </div>

                            {/* Embedded Saving Throw */}
                            <div className="p-row" style={{ padding: '1.5px 0', borderBottom: abSkills.length ? '0.75px solid #cbd0d8' : 'none', marginBottom: abSkills.length ? '2px' : 0 }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                                <span className={`p-dot ${isSaveProf ? 'p-dot-filled' : ''}`} />
                                <span>Спасбросок</span>
                              </span>
                              <strong className="p-num">{formatSigned(saveVal)}</strong>
                            </div>

                            {/* Embedded Skills of this Ability */}
                            {abSkills.map((sk) => {
                              const { total, isProf, isExpert } = computeSkillBonus(hero, sk.key);
                              return (
                                <div key={sk.key} className="p-row" style={{ padding: '1px 0' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <span className={`p-dot ${isExpert ? 'p-dot-exp' : isProf ? 'p-dot-filled' : ''}`} />
                                    <span>{sk.nameRu.replace(' (Расследование)', '')}</span>
                                  </span>
                                  <strong className="p-num">{formatSigned(total)}</strong>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}

                      <div className="p-box" style={{ gridColumn: 'span 2', fontSize: '8.2px' }}>
                        <div><strong>Доспехи:</strong> {armorProfsLabel} · <strong>Оружие:</strong> {weaponProfsLabel}</div>
                        <div><strong>Инструменты:</strong> {hero.toolProficiencies.join(', ') || 'Нет'}</div>
                        <div><strong>Языки:</strong> {hero.languages.join(', ') || 'Общий'}</div>
                        <div className="p-title-bottom">Владение снаряжением и языки</div>
                      </div>
                    </div>

                    {/* Right Side (2024): Weapons & Damage Cantrips + Class Features & Feats */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div className="p-box">
                        <table className="p-table">
                          <thead>
                            <tr>
                              <th>Оружие / Заговор</th>
                              <th>Попад. / Спас</th>
                              <th>Урон и вид</th>
                              <th>Свойства / Заметки</th>
                            </tr>
                          </thead>
                          <tbody>
                            {hero.attacks.map((atk) => {
                              const statMod = abilityMod(hero.abilities[atk.ability]) + atk.magicBonus;
                              const styleB = computeWeaponStyleBonuses(hero, atk, compendium);
                              const toHit = statMod + (atk.proficient ? pb : 0) + effectMods.attackFlatBonus + styleB.hitBonus;
                              const dmgFlat = statMod + styleB.dmgBonus;
                              return (
                                <tr key={atk.id}>
                                  <td><strong>{atk.nameRu}</strong></td>
                                  <td className="p-num"><strong>{formatSigned(toHit)}</strong></td>
                                  <td className="p-num">
                                    {getEffectiveWeaponDamageDice(atk)}
                                    {dmgFlat !== 0 ? formatSigned(dmgFlat) : ''} {atk.damageType}
                                  </td>
                                  <td style={{ fontSize: '7.5px', color: '#4b5360' }}>
                                    {[...(atk.properties || []), atk.notes || ''].filter(Boolean).join(', ') || '—'}
                                  </td>
                                </tr>
                              );
                            })}
                            {combatCantrips.map((cc) => (
                              <tr key={cc.nameRu}>
                                <td>{cc.nameRu}</td>
                                <td className="p-num">{cc.hit}</td>
                                <td className="p-num">{cc.dmg}</td>
                                <td style={{ fontSize: '7.5px', color: '#4b5360' }}>Заговор</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <div className="p-title-bottom">Оружие и боевые заговоры</div>
                      </div>

                      <div className="p-box" style={{ flex: 1, fontSize: '8.2px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {printFeatures.slice(0, 13).map((f, idx) => (
                          <div key={idx}>
                            <strong>{f.title}</strong>{' '}
                            <span style={{ color: '#6b7280', fontSize: '7.2px' }}>({f.badge})</span>:{' '}
                            <span>{f.body.length > 210 ? `${f.body.slice(0, 208)}…` : f.body}</span>
                          </div>
                        ))}
                        <div className="p-title-bottom" style={{ marginTop: 'auto' }}>Умения класса, вида и черты</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* PAGE 2 (2024): SPELLCASTING TABLE, EQUIPMENT, 3 ATTUNEMENT SLOTS, COINS & PERSONALITY */}
                <div className="pdf-a4-page">
                  {/* Top Spellcasting Section */}
                  <div className="p-box">
                    <div className="p-row" style={{ borderBottom: '1px solid #22262e', paddingBottom: '4px', marginBottom: '5px' }}>
                      <strong style={{ fontSize: '11px', textTransform: 'uppercase' }}>Колдовство и подготовленные заклинания</strong>
                      {spellStats && (
                        <span className="p-num" style={{ fontSize: '9px' }}>
                          Хар-ка: <strong>{ABILITIES.find((a) => a.key === spellStats.ability)?.shortRu}</strong> · Сл спасброска: <strong>{spellStats.dc}</strong> · Бонус атаки: <strong>{formatSigned(spellStats.attackBonus)}</strong>
                        </span>
                      )}
                    </div>

                    {hero.spellSlots.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '6px', fontSize: '8.5px' }}>
                        {hero.spellSlots.map((s) => (
                          <span key={s.level} className="p-box-soft p-num">
                            <strong>{s.level} круг:</strong> {s.max - s.used} / {s.max}
                          </span>
                        ))}
                        {pactSlotInfo && pactSlotInfo.isStandaloneMulticlass && (
                          <span className="p-box-soft p-num">
                            <strong>Договор ({pactSlotInfo.level} кр.):</strong> {pactSlotInfo.max - pactSlotInfo.used} / {pactSlotInfo.max}
                          </span>
                        )}
                      </div>
                    )}

                    {allHeroSpells.length === 0 ? (
                      <div style={{ color: '#6b7280', padding: '4px 0' }}>Нет заклинаний.</div>
                    ) : (
                      <table className="p-table">
                        <thead>
                          <tr>
                            <th>Кр.</th>
                            <th>Подг.</th>
                            <th>Название заклинания</th>
                            <th>Время</th>
                            <th>Дистанция</th>
                            <th>К / Р / Комп.</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allHeroSpells.slice(0, 26).map((sp) => (
                            <tr key={sp.slug}>
                              <td className="p-num">{sp.level === 0 ? '0' : sp.level}</td>
                              <td>{sp.level === 0 ? 'Заг' : preparedSet.has(sp.slug) ? '●' : '○'}</td>
                              <td><strong>{sp.nameRu}</strong></td>
                              <td>{sp.castingTime}</td>
                              <td>{sp.range}</td>
                              <td>
                                {[sp.concentration ? 'К' : '', sp.ritual ? 'Р' : '', sp.components.join(',')].filter(Boolean).join(' · ')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Bottom Grid (2024 Page 2): Equipment + Attunement + Coins | Appearance + Personality + Backstory */}
                  <div className="p-grid-2" style={{ flex: 1 }}>
                    <div className="p-box" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px', textAlign: 'center' }}>
                        {([['cp', 'ММ'], ['sp', 'СМ'], ['ep', 'ЭМ'], ['gp', 'ЗМ'], ['pp', 'ПМ']] as const).map(([ck, lbl]) => (
                          <div key={ck} className="p-box-soft">
                            <div className="p-cap">{lbl}</div>
                            <strong className="p-num">{hero.coins[ck]}</strong>
                          </div>
                        ))}
                      </div>

                      <div className="p-box-soft">
                        <div className="p-cap" style={{ marginBottom: '3px' }}>Настройка на магические предметы (3 слота)</div>
                        {[0, 1, 2].map((idx) => {
                          const att = (hero.attunements || [])[idx];
                          return (
                            <div key={idx} style={{ fontSize: '8.5px', padding: '1.5px 0' }}>
                              {att?.active ? '☑' : '☐'} {att?.nameRu || '__________________________'}
                            </div>
                          );
                        })}
                      </div>

                      <div style={{ fontSize: '8.3px', columns: 2, columnGap: '8px' }}>
                        {hero.inventory.map((it) => (
                          <div key={it.id} style={{ breakInside: 'avoid', padding: '1px 0' }}>
                            • {it.nameRu} {it.qty > 1 ? `×${it.qty}` : ''}
                            {includeWeights && it.weightLb > 0 ? ` (${(it.weightLb * it.qty).toFixed(1)} фнт)` : ''}
                          </div>
                        ))}
                      </div>
                      <div className="p-title-bottom" style={{ marginTop: 'auto' }}>Снаряжение и монеты</div>
                    </div>

                    <div className="p-box" style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '8.4px' }}>
                      <div>
                        <strong>Внешность:</strong> Возраст {hero.appearance?.age || '—'}, Рост {hero.appearance?.height || '—'}, Вес {hero.appearance?.weight || '—'}, Глаза {hero.appearance?.eyes || '—'}, Волосы {hero.appearance?.hair || '—'}
                      </div>
                      <div><strong>Черты характера:</strong> {hero.notes.personality || '—'}</div>
                      <div><strong>Идеалы:</strong> {hero.notes.ideals || '—'}</div>
                      <div><strong>Привязанности:</strong> {hero.notes.bonds || '—'}</div>
                      <div><strong>Слабости:</strong> {hero.notes.flaws || '—'}</div>
                      <div style={{ borderTop: '0.75px solid #cbd0d8', paddingTop: '4px', whiteSpace: 'pre-line' }}>
                        <strong>Предыстория и заметки:</strong> {hero.notes.backstory || hero.notes.sessionNotes || '—'}
                      </div>
                      <div className="p-title-bottom" style={{ marginTop: 'auto' }}>Личность и история героя</div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};
