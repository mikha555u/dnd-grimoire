import React, { useState } from 'react';
import type { CompendiumData, DamageTypeId, MonsterTemplate } from '../../types/dnd';
import { ModalDialog } from '../ModalDialog';
import { generateRandomNpcName, NPC_NAME_STYLES, type NpcNameStyle } from './dmTypes';
import { DamageTypeIcon } from '../Icons';
import { CR_TO_XP } from './dmTypes';

interface DmCustomMonsterModalProps {
  open: boolean;
  onClose: () => void;
  compendium: CompendiumData;
  onCreateMonster: (monster: MonsterTemplate, addToCombatNow: boolean) => void;
}

export const DmCustomMonsterModal: React.FC<DmCustomMonsterModalProps> = ({
  open,
  onClose,
  compendium,
  onCreateMonster
}) => {
  const [nameRu, setNameRu] = useState('');
  const [nameStyle, setNameStyle] = useState<NpcNameStyle>('goblinoid');
  const [typeRu, setTypeRu] = useState('Гуманоид');
  const [sizeRu, setSizeRu] = useState('Средний');
  const [cr, setCr] = useState('3');
  const [ac, setAc] = useState('15');
  const [hp, setHp] = useState('65');
  const [speed, setSpeed] = useState('30 фт.');
  const [senses, setSenses] = useState('Тёмное зрение 60 фт., пасс. Вним 12');

  const [str, setStr] = useState('16');
  const [dex, setDex] = useState('14');
  const [con, setCon] = useState('14');
  const [int, setInt] = useState('10');
  const [wis, setWis] = useState('12');
  const [cha, setCha] = useState('12');

  const [resistances, setResistances] = useState<DamageTypeId[]>([]);
  const [legendaryRes, setLegendaryRes] = useState<number>(0);
  const [legendaryAct, setLegendaryAct] = useState<number>(0);

  const [traitName, setTraitName] = useState('');
  const [traitBody, setTraitBody] = useState('');

  const [atkName, setAtkName] = useState('Удар оружием');
  const [atkHit, setAtkHit] = useState('6');
  const [atkDmg, setAtkDmg] = useState('2d6+3');
  const [atkType, setAtkType] = useState<DamageTypeId>('slashing');
  const [atkRecharge, setAtkRecharge] = useState('');
  const [atkBody, setAtkBody] = useState('Рукопашная атака, досягаемость 5 фт.');

  const toggleRes = (id: DamageTypeId) => {
    setResistances((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const buildMonster = (): MonsterTemplate => {
    const crInfo = CR_TO_XP[cr] || { num: 1, xp: 200 };
    const cleanName = nameRu.trim() || 'Безымянный босс';
    const hpNum = Math.max(1, Number(hp) || 30);
    return {
      slug: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      nameRu: cleanName,
      typeRu: typeRu.trim() || 'Монстр',
      sizeRu,
      cr,
      crNum: crInfo.num,
      xp: crInfo.xp,
      ac: Math.max(1, Number(ac) || 13),
      hp: hpNum,
      hpFormula: 'хоумбрю',
      speed: speed.trim() || '30 фт.',
      senses: senses.trim() || 'Пасс. Вним 10',
      abilities: {
        str: Number(str) || 10,
        dex: Number(dex) || 10,
        con: Number(con) || 10,
        int: Number(int) || 10,
        wis: Number(wis) || 10,
        cha: Number(cha) || 10
      },
      resistances,
      traits: traitName.trim()
        ? [{ name: traitName.trim(), body: traitBody.trim() || 'Особая способность существа.' }]
        : [],
      actions: [
        {
          name: atkName.trim() || 'Атака',
          hitBonus: atkHit.trim() === '' ? undefined : Number(atkHit),
          damage: atkDmg.trim() || undefined,
          damageType: atkType,
          recharge: atkRecharge.trim() || undefined,
          body: atkBody.trim() || `${atkName.trim() || 'Атака'}: +${atkHit} к попаданию, ${atkDmg}.`
        }
      ],
      legendaryResistances: legendaryRes > 0 ? legendaryRes : undefined,
      legendaryActions:
        legendaryAct > 0
          ? {
              count: legendaryAct,
              items: [{ name: 'Атака (1)', body: `Совершает одну атаку «${atkName.trim() || 'Атака'}».` }]
            }
          : undefined
    };
  };

  const handleSave = (addNow: boolean) => {
    const monster = buildMonster();
    onCreateMonster(monster, addNow);
    setNameRu('');
    setTraitName('');
    setTraitBody('');
    setResistances([]);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Конструктор монстра / босса"
      subtitle="Сохраняется в локальный Бестиарий и сразу доступен в трекере боя и сценах"
    >
      <div className="space-y-4 text-xs">
        {/* Core Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="block sm:col-span-2">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold text-[var(--fg-muted)]">Название / Имя босса</span>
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
              placeholder="Напр. Барон Влад, Вождь гоблинов..."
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

        {/* Combat Vitals */}
        <div className="grid grid-cols-4 gap-2 tabular">
          <label className="block">
            <span className="block text-[10px] font-bold text-[var(--fg-muted)] mb-1">ПО (CR)</span>
            <select
              value={cr}
              onChange={(e) => setCr(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold"
            >
              {Object.keys(CR_TO_XP).map((k) => (
                <option key={k} value={k}>
                  {k} ({CR_TO_XP[k].xp} XP)
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block text-[10px] font-bold text-[var(--fg-muted)] mb-1">КД</span>
            <input
              type="number"
              min={1}
              max={35}
              value={ac}
              onChange={(e) => setAc(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold"
            />
          </label>
          <label className="block">
            <span className="block text-[10px] font-bold text-[var(--fg-muted)] mb-1">Макс. ХП</span>
            <input
              type="number"
              min={1}
              max={2000}
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold"
            />
          </label>
          <label className="block">
            <span className="block text-[10px] font-bold text-[var(--fg-muted)] mb-1">Скорость</span>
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
              ['ИНТ', int, setInt],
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
                  onClick={() => toggleRes(dt.id)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-bronze-soft)] border-[var(--accent-bronze)] text-[var(--accent-bronze)]'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--fg-muted)]'
                  }`}
                >
                  <DamageTypeIcon type={dt.id} className="w-3 h-3" />
                  <span>{dt.shortRu || dt.nameRu}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Attack */}
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Главная атака</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={atkName}
              onChange={(e) => setAtkName(e.target.value)}
              placeholder="Название атаки"
              className="col-span-2 px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-semibold"
            />
            <input
              type="number"
              value={atkHit}
              onChange={(e) => setAtkHit(e.target.value)}
              placeholder="+попад."
              aria-label="Бонус попадания"
              className="px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold tabular"
            />
            <input
              type="text"
              value={atkDmg}
              onChange={(e) => setAtkDmg(e.target.value)}
              placeholder="2d6+3"
              aria-label="Формула урона"
              className="px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold tabular"
            />
            <select
              value={atkType}
              onChange={(e) => setAtkType(e.target.value as DamageTypeId)}
              aria-label="Тип урона атаки"
              className="col-span-2 px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            >
              {compendium.damageTypes.map((dt) => (
                <option key={dt.id} value={dt.id}>
                  {dt.nameRu}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={atkRecharge}
              onChange={(e) => setAtkRecharge(e.target.value)}
              placeholder="Перезар. (5–6)"
              className="col-span-2 px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
          </div>
          <input
            type="text"
            value={atkBody}
            onChange={(e) => setAtkBody(e.target.value)}
            placeholder="Краткое описание эффекта атаки..."
            className="w-full px-2.5 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
          />
        </div>

        {/* Trait + Boss Legendary Counters */}
        <div className="pt-3 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold text-[var(--fg-muted)]">Особенность (опционально)</span>
            <input
              type="text"
              value={traitName}
              onChange={(e) => setTraitName(e.target.value)}
              placeholder="Название (напр. Аура ужаса)"
              className="w-full px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
            <input
              type="text"
              value={traitBody}
              onChange={(e) => setTraitBody(e.target.value)}
              placeholder="Описание..."
              className="w-full px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
          </div>

          <div className="space-y-2 tabular">
            <span className="block text-[11px] font-bold text-[var(--fg-muted)]">Механики босса</span>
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
              className="w-full px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px]"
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
            onClick={() => handleSave(false)}
            className="btn-chamfer btn-chamfer-sm text-xs"
          >
            В Бестиарий
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="btn-chamfer btn-chamfer-primary btn-chamfer-sm text-xs"
          >
            Сохранить и в бой
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
