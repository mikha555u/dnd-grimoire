import React, { useEffect, useRef, useState } from 'react';
import type { CompendiumData, DamageTypeId, MonsterAction, MonsterTemplate } from '../../types/dnd';
import { Icon } from '../Icons';
import { ModalDialog } from '../ModalDialog';
import { generateRandomNpcName, NPC_NAME_STYLES, type NpcNameStyle } from './dmTypes';

interface DmCustomMonsterModalProps {
  open: boolean;
  onClose: () => void;
  compendium: CompendiumData;
  initialMonster?: MonsterTemplate | null;
  mode?: 'create' | 'clone' | 'edit';
  onCreateMonster: (monster: MonsterTemplate, addToCombatNow: boolean) => void;
}

const CR_OPTIONS: { cr: string; num: number; xp: number }[] = [
  { cr: '1/8', num: 0.125, xp: 25 },
  { cr: '1/4', num: 0.25, xp: 50 },
  { cr: '1/2', num: 0.5, xp: 100 },
  { cr: '1', num: 1, xp: 200 },
  { cr: '2', num: 2, xp: 450 },
  { cr: '3', num: 3, xp: 700 },
  { cr: '4', num: 4, xp: 1100 },
  { cr: '5', num: 5, xp: 1800 },
  { cr: '6', num: 6, xp: 2300 },
  { cr: '7', num: 7, xp: 2900 },
  { cr: '8', num: 8, xp: 3900 },
  { cr: '9', num: 9, xp: 5000 },
  { cr: '10', num: 10, xp: 5900 },
  { cr: '12', num: 12, xp: 8400 },
  { cr: '13', num: 13, xp: 10000 },
  { cr: '15', num: 15, xp: 13000 },
  { cr: '17', num: 17, xp: 18000 },
  { cr: '20', num: 20, xp: 25000 }
];

interface DraftAction {
  id: string;
  name: string;
  hitBonus: string;
  damage: string;
  damageType: DamageTypeId;
  recharge: string;
  body: string;
}

interface DraftTrait {
  id: string;
  name: string;
  body: string;
}

function makeEmptyAction(): DraftAction {
  return {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: 'Удар',
    hitBonus: '5',
    damage: '1d8+3',
    damageType: 'slashing',
    recharge: '',
    body: ''
  };
}

export const DmCustomMonsterModal: React.FC<DmCustomMonsterModalProps> = ({
  open,
  onClose,
  compendium,
  initialMonster = null,
  mode = 'create',
  onCreateMonster
}) => {
  const [nameRu, setNameRu] = useState('');
  const [nameStyle, setNameStyle] = useState<NpcNameStyle>('goblinoid');
  const [typeRu, setTypeRu] = useState('Гуманоид');
  const [sizeRu, setSizeRu] = useState('Средний');
  const [cr, setCr] = useState('2');
  const [ac, setAc] = useState('15');
  const [hp, setHp] = useState('45');
  const [speed, setSpeed] = useState('30 фт.');
  const [senses, setSenses] = useState('Тёмное зрение 60 фт., Пасс. Вним 12');

  const [str, setStr] = useState('16');
  const [dex, setDex] = useState('12');
  const [con, setCon] = useState('14');
  const [intScore, setIntScore] = useState('10');
  const [wis, setWis] = useState('11');
  const [cha, setCha] = useState('12');

  const [resistances, setResistances] = useState<DamageTypeId[]>([]);
  const [immunities, setImmunities] = useState<DamageTypeId[]>([]);
  const [vulnerabilities, setVulnerabilities] = useState<DamageTypeId[]>([]);
  const [actions, setActions] = useState<DraftAction[]>([makeEmptyAction()]);
  const [traits, setTraits] = useState<DraftTrait[]>([]);
  const [legendaryRes, setLegendaryRes] = useState<number>(0);
  const [legendaryAct, setLegendaryAct] = useState<number>(0);
  const [presetHint, setPresetHint] = useState<string | null>(null);

  const prevOpenRef = useRef<boolean>(false);

  useEffect(() => {
    const justOpened = open && !prevOpenRef.current;
    prevOpenRef.current = open;
    if (!justOpened) return;

    setPresetHint(null);

    if (initialMonster) {
      setNameRu(mode === 'clone' ? `${initialMonster.nameRu} (усиленный)` : initialMonster.nameRu);
      setTypeRu(initialMonster.typeRu || 'Монстр');
      setSizeRu(initialMonster.sizeRu || 'Средний');
      const matchedCr = CR_OPTIONS.find((c) => c.cr === initialMonster.cr) || CR_OPTIONS[3];
      setCr(matchedCr.cr);
      setAc(String(initialMonster.ac));
      setHp(String(initialMonster.hp));
      setSpeed(initialMonster.speed || '30 фт.');
      setSenses(initialMonster.senses || 'Пасс. Вним 10');
      setStr(String(initialMonster.abilities.str));
      setDex(String(initialMonster.abilities.dex));
      setCon(String(initialMonster.abilities.con));
      setIntScore(String(initialMonster.abilities.int));
      setWis(String(initialMonster.abilities.wis));
      setCha(String(initialMonster.abilities.cha));
      setResistances(initialMonster.resistances ? [...initialMonster.resistances] : []);
      setImmunities(initialMonster.immunities ? [...initialMonster.immunities] : []);
      setVulnerabilities(initialMonster.vulnerabilities ? [...initialMonster.vulnerabilities] : []);
      setActions(
        initialMonster.actions.length > 0
          ? initialMonster.actions.map((a, idx) => ({
              id: `act_${idx}_${Date.now()}`,
              name: a.name,
              hitBonus: a.hitBonus !== undefined ? String(a.hitBonus) : '',
              damage: a.damage || '',
              damageType: a.damageType || 'slashing',
              recharge: a.recharge || '',
              body: a.body || ''
            }))
          : [makeEmptyAction()]
      );
      setTraits(
        (initialMonster.traits || []).map((t, idx) => ({
          id: `tr_${idx}_${Date.now()}`,
          name: t.name,
          body: t.body
        }))
      );
      setLegendaryRes(initialMonster.legendaryResistances || 0);
      setLegendaryAct(initialMonster.legendaryActions?.count || 0);
    } else {
      setNameRu('');
      setTypeRu('Гуманоид');
      setSizeRu('Средний');
      setCr('2');
      setAc('15');
      setHp('45');
      setSpeed('30 фт.');
      setSenses('Тёмное зрение 60 фт., Пасс. Вним 12');
      setStr('16');
      setDex('12');
      setCon('14');
      setIntScore('10');
      setWis('11');
      setCha('12');
      setResistances([]);
      setImmunities([]);
      setVulnerabilities([]);
      setActions([makeEmptyAction()]);
      setTraits([]);
      setLegendaryRes(0);
      setLegendaryAct(0);
    }
  }, [open, initialMonster, mode]);

  const toggleResistance = (id: DamageTypeId) => {
    setResistances((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // 1-Click Scaling Presets (Weakened / Leader / Boss)
  const applyScalingPreset = (kind: 'weak' | 'leader' | 'boss') => {
    const baseHp = Math.max(1, Number(hp) || 20);
    const baseAc = Math.max(5, Number(ac) || 12);
    if (kind === 'weak') {
      setHp(String(Math.max(1, Math.round(baseHp * 0.75))));
      setAc(String(Math.max(5, baseAc - 1)));
      setPresetHint('Применён шаблон «Ослабленный»: −25% ХП, −1 КД');
    } else if (kind === 'leader') {
      setHp(String(Math.round(baseHp * 1.5)));
      setAc(String(Math.min(25, baseAc + 1)));
      setActions((prev) =>
        prev.map((a) =>
          a.hitBonus.trim() !== '' && !Number.isNaN(Number(a.hitBonus))
            ? { ...a, hitBonus: String(Number(a.hitBonus) + 1) }
            : a
        )
      );
      setPresetHint('Применён шаблон «Вожак»: +50% ХП, +1 КД, +1 к попаданию');
    } else {
      setHp(String(Math.round(baseHp * 2)));
      setAc(String(Math.min(25, baseAc + 2)));
      setActions((prev) =>
        prev.map((a) =>
          a.hitBonus.trim() !== '' && !Number.isNaN(Number(a.hitBonus))
            ? { ...a, hitBonus: String(Number(a.hitBonus) + 1) }
            : a
        )
      );
      setLegendaryRes((r) => Math.max(1, r + 1));
      setPresetHint('Применён шаблон «Босс»: ×2 ХП, +2 КД, +1 к попаданию, +1 лег. сопр.');
    }
  };

  const buildMonster = (): MonsterTemplate => {
    const crInfo = CR_OPTIONS.find((c) => c.cr === cr) || CR_OPTIONS[3];
    const cleanName = nameRu.trim() || 'Безымянный босс';
    const hpNum = Math.max(1, Number(hp) || 30);

    const builtActions: MonsterAction[] = actions
      .filter((a) => a.name.trim() || a.body.trim())
      .map((a) => {
        const hitNum = a.hitBonus.trim() === '' ? undefined : Number(a.hitBonus);
        return {
          name: a.name.trim() || 'Атака',
          hitBonus: hitNum !== undefined && !Number.isNaN(hitNum) ? hitNum : undefined,
          damage: a.damage.trim() || undefined,
          damageType: a.damageType,
          recharge: a.recharge.trim() || undefined,
          body:
            a.body.trim() ||
            `${a.name.trim() || 'Атака'}${hitNum !== undefined ? `: +${hitNum} к попаданию` : ''}${a.damage.trim() ? `, ${a.damage.trim()}` : ''}.`
        };
      });

    const firstAtkName = builtActions[0]?.name || 'Атака';
    const slug =
      mode === 'edit' && initialMonster?.slug.startsWith('custom_')
        ? initialMonster.slug
        : `custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;

    return {
      slug,
      nameRu: cleanName,
      typeRu: typeRu.trim() || 'Монстр',
      sizeRu,
      cr: crInfo.cr,
      crNum: crInfo.num,
      xp: crInfo.xp,
      ac: Math.max(1, Number(ac) || 13),
      hp: hpNum,
      hpFormula: mode === 'clone' && initialMonster ? `из ${initialMonster.nameRu}` : 'хоумбрю',
      speed: speed.trim() || '30 фт.',
      senses: senses.trim() || 'Пасс. Вним 10',
      abilities: {
        str: Number(str) || 10,
        dex: Number(dex) || 10,
        con: Number(con) || 10,
        int: Number(intScore) || 10,
        wis: Number(wis) || 10,
        cha: Number(cha) || 10
      },
      resistances: resistances.length > 0 ? resistances : undefined,
      immunities: immunities.length > 0 ? immunities : undefined,
      vulnerabilities: vulnerabilities.length > 0 ? vulnerabilities : undefined,
      traits: traits
        .filter((t) => t.name.trim())
        .map((t) => ({ name: t.name.trim(), body: t.body.trim() || 'Особая способность существа.' })),
      actions: builtActions.length > 0 ? builtActions : [{ name: 'Удар', hitBonus: 4, damage: '1d6+2', damageType: 'bludgeoning', body: '+4 к попаданию, 1d6+2 дробящего.' }],
      legendaryResistances: legendaryRes > 0 ? legendaryRes : undefined,
      legendaryActions:
        legendaryAct > 0
          ? {
              count: legendaryAct,
              items:
                initialMonster?.legendaryActions?.items && initialMonster.legendaryActions.items.length > 0
                  ? initialMonster.legendaryActions.items
                  : [{ name: `${firstAtkName} (1)`, body: `Совершает одну атаку «${firstAtkName}».` }]
            }
          : undefined
    };
  };

  const handleSave = (addNow: boolean) => {
    const monster = buildMonster();
    onCreateMonster(monster, addNow);
    onClose();
  };

  const modalTitle =
    mode === 'edit'
      ? `Редактировать: ${initialMonster?.nameRu || 'монстра'}`
      : mode === 'clone'
        ? `Вариант на основе: ${initialMonster?.nameRu || 'монстра'}`
        : 'Конструктор монстра / босса';

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={modalTitle}
      subtitle="Сохраняется в локальный Бестиарий (метка «Свой») и сразу доступен в трекере боя и сценах"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4 text-xs max-h-[72vh] overflow-y-auto pr-1">
        {/* 1-Click Scaling Presets */}
        <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Быстрое усиление / шаблон
            </span>
            <div className="inline-flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyScalingPreset('weak')}
                className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--fg-secondary)] cursor-pointer"
              >
                Ослабленный (−25% ХП)
              </button>
              <button
                type="button"
                onClick={() => applyScalingPreset('leader')}
                className="px-2 py-0.5 rounded-md bg-[var(--accent-bronze-soft)] hover:bg-[var(--accent-bronze)] hover:text-[var(--accent-ink)] border border-[var(--accent-bronze)]/50 text-[11px] font-bold text-[var(--accent-bronze)] cursor-pointer"
              >
                Вожак (+50% ХП, +1 КД)
              </button>
              <button
                type="button"
                onClick={() => applyScalingPreset('boss')}
                className="px-2 py-0.5 rounded-md bg-[var(--status-danger-soft)] hover:bg-[var(--status-danger)] hover:text-white border border-[var(--status-danger)]/50 text-[11px] font-bold text-[var(--status-danger)] cursor-pointer"
              >
                Босс (×2 ХП, +2 КД)
              </button>
            </div>
          </div>
          {presetHint && <div className="text-[11px] text-[var(--status-hp)] font-semibold">{presetHint}</div>}
        </div>

        {/* Core Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="block sm:col-span-2">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold text-[var(--fg-muted)]">Название / Имя монстра или босса</span>
              <div className="inline-flex items-center gap-1">
                <select
                  value={nameStyle}
                  onChange={(e) => setNameStyle(e.target.value as NpcNameStyle)}
                  aria-label="Стиль имени босса"
                  className="px-1.5 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px] text-[var(--fg-secondary)]"
                >
                  {NPC_NAME_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.labelRu}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setNameRu(generateRandomNpcName(nameStyle))}
                  className="px-2 py-0.5 rounded bg-[var(--accent-bronze-soft)] border border-[var(--accent-bronze)]/40 text-[11px] font-bold text-[var(--accent-bronze)] cursor-pointer"
                >
                  Случайное имя
                </button>
              </div>
            </div>
            <input
              type="text"
              value={nameRu}
              onChange={(e) => setNameRu(e.target.value)}
              placeholder="Напр. Клаарг (вожак багбиров)..."
              autoFocus
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--fg-primary)]"
            />
          </div>

          <label className="block">
            <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">Тип</span>
            <input
              type="text"
              value={typeRu}
              onChange={(e) => setTypeRu(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
            />
          </label>

          <label className="block">
            <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">Размер</span>
            <select
              value={sizeRu}
              onChange={(e) => setSizeRu(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--fg-primary)]"
            >
              {['Крошечный', 'Маленький', 'Средний', 'Большой', 'Огромный', 'Громадный'].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Combat Core: CR, AC, HP, Speed */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular">
          <label className="block">
            <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">ПО (CR)</span>
            <select
              value={cr}
              onChange={(e) => setCr(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold"
            >
              {CR_OPTIONS.map((c) => (
                <option key={c.cr} value={c.cr}>
                  ПО {c.cr} ({c.xp} XP)
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">КД</span>
            <input
              type="number"
              min={1}
              max={35}
              value={ac}
              onChange={(e) => setAc(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-extrabold"
            />
          </label>
          <label className="block">
            <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">Хиты (ХП)</span>
            <input
              type="number"
              min={1}
              max={2000}
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-extrabold"
            />
          </label>
          <label className="block">
            <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1">Скорость</span>
            <input
              type="text"
              value={speed}
              onChange={(e) => setSpeed(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
          </label>
        </div>

        {/* 6 Abilities */}
        <div className="grid grid-cols-6 gap-1.5 tabular">
          {(
            [
              ['СИЛ', str, setStr],
              ['ЛОВ', dex, setDex],
              ['ТЕЛ', con, setCon],
              ['ИНТ', intScore, setIntScore],
              ['МДР', wis, setWis],
              ['ХАР', cha, setCha]
            ] as const
          ).map(([lbl, val, setter]) => (
            <label key={lbl} className="block text-center">
              <span className="block text-[10px] font-bold text-[var(--fg-muted)] mb-0.5">{lbl}</span>
              <input
                type="number"
                min={1}
                max={30}
                value={val}
                onChange={(e) => setter(e.target.value)}
                className="w-full px-1 py-1 text-center rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold"
              />
            </label>
          ))}
        </div>

        {/* Resistances */}
        <div>
          <span className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1.5">Сопротивления урону</span>
          <div className="flex flex-wrap gap-1">
            {compendium.damageTypes.map((dt) => {
              const active = resistances.includes(dt.id);
              return (
                <button
                  key={dt.id}
                  type="button"
                  onClick={() => toggleResistance(dt.id)}
                  className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-bronze-soft)] border-[var(--accent-bronze)] text-[var(--accent-bronze)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  {dt.shortRu}
                </button>
              );
            })}
          </div>
        </div>

        {/* Multiple Attacks List */}
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
              Атаки и действия ({actions.length})
            </span>
            <button
              type="button"
              onClick={() => setActions((prev) => [...prev, makeEmptyAction()])}
              className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-[11px] font-semibold cursor-pointer"
            >
              + Добавить атаку
            </button>
          </div>

          <div className="space-y-2">
            {actions.map((act, idx) => (
              <div
                key={act.id}
                className="p-2.5 rounded-xl bg-[var(--bg-canvas)]/70 border border-[var(--border-subtle)] space-y-1.5"
              >
                <div className="grid grid-cols-2 sm:grid-cols-12 gap-1.5 tabular items-center">
                  <input
                    type="text"
                    value={act.name}
                    onChange={(e) =>
                      setActions((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                    }
                    placeholder="Название атаки"
                    className="sm:col-span-4 px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={act.hitBonus}
                    onChange={(e) =>
                      setActions((prev) => prev.map((x, i) => (i === idx ? { ...x, hitBonus: e.target.value } : x)))
                    }
                    placeholder="+Попад."
                    className="sm:col-span-2 px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                  />
                  <input
                    type="text"
                    value={act.damage}
                    onChange={(e) =>
                      setActions((prev) => prev.map((x, i) => (i === idx ? { ...x, damage: e.target.value } : x)))
                    }
                    placeholder="Урон (2d8+2)"
                    className="sm:col-span-2 px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                  />
                  <select
                    value={act.damageType}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, damageType: e.target.value as DamageTypeId } : x))
                      )
                    }
                    aria-label="Стихия атаки"
                    className="sm:col-span-2 px-1.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                  >
                    {compendium.damageTypes.map((dt) => (
                      <option key={dt.id} value={dt.id}>
                        {dt.nameRu}
                      </option>
                    ))}
                  </select>
                  <div className="sm:col-span-2 flex items-center gap-1">
                    <input
                      type="text"
                      value={act.recharge}
                      onChange={(e) =>
                        setActions((prev) => prev.map((x, i) => (i === idx ? { ...x, recharge: e.target.value } : x)))
                      }
                      placeholder="5–6"
                      title="Перезарядка (напр. 5–6)"
                      className="w-full px-1.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                    />
                    {actions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setActions((prev) => prev.filter((_, i) => i !== idx))}
                        title="Удалить атаку"
                        className="p-1 text-[var(--fg-muted)] hover:text-[var(--status-danger)] cursor-pointer shrink-0"
                      >
                        <Icon name="close" className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  value={act.body}
                  onChange={(e) =>
                    setActions((prev) => prev.map((x, i) => (i === idx ? { ...x, body: e.target.value } : x)))
                  }
                  placeholder="Описание эффекта (спасбросок, сбивание с ног, яд...)"
                  className="w-full px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Multiple Traits & Boss Mechanics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[var(--fg-muted)]">Особые черты ({traits.length})</span>
              <button
                type="button"
                onClick={() =>
                  setTraits((prev) => [...prev, { id: `tr_${Date.now()}`, name: '', body: '' }])
                }
                className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-semibold cursor-pointer"
              >
                + Черта
              </button>
            </div>
            {traits.length === 0 ? (
              <p className="text-[11px] text-[var(--fg-muted)]">Нет особых черт — нажми «+ Черта» при желании.</p>
            ) : (
              traits.map((tr, idx) => (
                <div key={tr.id} className="space-y-1 p-2 rounded-lg bg-[var(--bg-canvas)]/60 border border-[var(--border-subtle)]">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={tr.name}
                      onChange={(e) =>
                        setTraits((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                      }
                      placeholder="Название (напр. Жестокость)"
                      className="flex-1 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setTraits((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-[var(--fg-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <Icon name="close" className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={tr.body}
                    onChange={(e) =>
                      setTraits((prev) => prev.map((x, i) => (i === idx ? { ...x, body: e.target.value } : x)))
                    }
                    placeholder="Описание черты..."
                    className="w-full px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                  />
                </div>
              ))
            )}
          </div>

          <div className="space-y-2 tabular">
            <span className="block text-[11px] font-bold text-[var(--fg-muted)]">Механики босса и чувства</span>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--fg-secondary)]">Легенд. сопротивления</span>
              <input
                type="number"
                min={0}
                max={5}
                value={legendaryRes}
                onChange={(e) => setLegendaryRes(Number(e.target.value))}
                className="w-14 px-2 py-1 text-center rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-bold"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--fg-secondary)]">Легенд. действия / раунд</span>
              <input
                type="number"
                min={0}
                max={5}
                value={legendaryAct}
                onChange={(e) => setLegendaryAct(Number(e.target.value))}
                className="w-14 px-2 py-1 text-center rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] font-bold"
              />
            </div>
            <input
              type="text"
              value={senses}
              onChange={(e) => setSenses(e.target.value)}
              placeholder="Чувства"
              className="w-full px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-chamfer btn-chamfer-sm text-xs">
            Отмена
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="btn-chamfer btn-chamfer-sm text-xs"
          >
            И сразу в бой →
          </button>
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
          >
            {mode === 'edit' ? 'Сохранить изменения' : 'Сохранить в Бестиарий'}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
