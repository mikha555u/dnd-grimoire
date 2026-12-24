import React from 'react';

export type IconName =
  | 'shield'
  | 'sword'
  | 'spark'
  | 'eye'
  | 'eye-off'
  | 'focus'
  | 'pack'
  | 'book'
  | 'dice'
  | 'camp'
  | 'flame'
  | 'heart'
  | 'plus'
  | 'minus'
  | 'check'
  | 'close'
  | 'upload'
  | 'download'
  | 'sun'
  | 'moon'
  | 'users'
  | 'user-plus'
  | 'chevron-right'
  | 'chevron-left'
  | 'trash'
  | 'search'
  | 'alert'
  | 'flask'
  | 'bolt'
  | 'chain'
  | 'printer'
  | 'boot'
  | 'star'
  | 'crown'
  | 'ammo'
  | 'd6'
  | 'hero-stance';

export const Icon: React.FC<{ name: IconName; className?: string }> = ({ name, className = 'w-4 h-4' }) => {
  switch (name) {
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <path d="M12 2.8L4.8 5.8V11.4C4.8 16.1 7.9 19.6 12 21C16.1 19.6 19.2 16.1 19.2 11.4V5.8L12 2.8Z" strokeLinejoin="round" />
        </svg>
      );
    case 'sword':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M14.8 3.2L16.8 5.2L7.6 14.4L4.8 15.2L5.6 12.4L14.8 3.2Z" strokeLinejoin="round" />
          <path d="M3.2 16.8L5.4 14.6M5 10.8L9.2 15" strokeLinecap="round" />
        </svg>
      );
    case 'spark':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M10 2.4L11.9 8.1L17.6 10L11.9 11.9L10 17.6L8.1 11.9L2.4 10L8.1 8.1L10 2.4Z" strokeLinejoin="round" />
        </svg>
      );
    case 'eye':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <path d="M2.8 12C4.8 7.6 8 5.6 12 5.6C16 5.6 19.2 7.6 21.2 12C19.2 16.4 16 18.4 12 18.4C8 18.4 4.8 16.4 2.8 12Z" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      );
    case 'eye-off':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M3 3L17 17M8.2 4.8C8.8 4.6 9.4 4.5 10 4.5C13.3 4.5 16.2 6.3 17.8 10C17.1 11.6 16.1 12.9 14.9 13.8M5.2 6.2C3.9 7.1 2.9 8.4 2.2 10C3.8 13.7 6.7 15.5 10 15.5C11.1 15.5 12.2 15.3 13.1 14.8" strokeLinecap="round" />
        </svg>
      );
    case 'focus':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="6.3" />
          <circle cx="10" cy="10" r="2.3" />
          <path d="M10 1.6V3.6M10 16.4V18.4M1.6 10H3.6M16.4 10H18.4" strokeLinecap="round" />
        </svg>
      );
    case 'pack':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <rect x="4.2" y="5.5" width="11.6" height="11.5" rx="2.2" />
          <path d="M7.5 5.5V4.2C7.5 3.3 8.2 2.6 9.1 2.6H10.9C11.8 2.6 12.5 3.3 12.5 4.2V5.5M4.2 10.2H15.8M8.5 10.2V12.2H11.5V10.2" strokeLinecap="round" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M3.5 4.2C3.5 3.4 4.2 2.8 5 2.8H15.5V15.8H5C4.2 15.8 3.5 16.4 3.5 17.2V4.2Z" strokeLinejoin="round" />
          <path d="M3.5 15.8C3.5 15 4.2 14.4 5 14.4H15.5M7 6.5H12.5M7 9.5H11" strokeLinecap="round" />
        </svg>
      );
    case 'dice':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M10 2.2L16.8 6.1V13.9L10 17.8L3.2 13.9V6.1L10 2.2Z" strokeLinejoin="round" />
          <path d="M10 2.2V9.8M16.8 6.1L10 9.8L3.2 6.1M10 9.8L16.8 13.9M10 9.8L3.2 13.9" strokeLinejoin="round" />
        </svg>
      );
    case 'd6':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="3.2" strokeLinejoin="round" />
          <circle cx="8.5" cy="8.5" r="1.35" fill="currentColor" stroke="none" />
          <circle cx="15.5" cy="8.5" r="1.35" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none" />
          <circle cx="8.5" cy="15.5" r="1.35" fill="currentColor" stroke="none" />
          <circle cx="15.5" cy="15.5" r="1.35" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'hero-stance':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <circle cx="12" cy="5.2" r="2.6" />
          <path
            d="M8.6 10.2C9.6 9.5 10.8 9.2 12 9.2C13.2 9.2 14.4 9.5 15.4 10.2L19.1 13.4L15.6 17.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.6 10.2L4.9 13.4L8.4 17.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.9 12.2L8.4 20.2H15.6L15.1 12.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'camp':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M2.5 16.5H17.5M4.5 16.5L10 5.5L15.5 16.5M8 16.5L10 12.2L12 16.5M8.5 3.5L10 5.5L11.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'flame':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M10.5 2.5C10.5 6 7 6.8 7 10.5C7 12.6 8.5 14 10.3 14C12 14 13.2 12.8 13.2 11C13.2 9.8 12.7 8.8 12.3 8C14.3 9 15.5 11 15.5 13.2C15.5 15.9 13.1 17.8 10 17.8C6.9 17.8 4.5 15.6 4.5 12.4C4.5 8.5 8 6.4 10.5 2.5Z" strokeLinejoin="round" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <path d="M12 19.8C12 19.8 4 14.6 4 8.8C4 6.2 6 4.4 8.4 4.4C10 4.4 11.2 5.2 12 6.4C12.8 5.2 14 4.4 15.6 4.4C18 4.4 20 6.2 20 8.8C20 14.6 12 19.8 12 19.8Z" strokeLinejoin="round" />
        </svg>
      );
    case 'plus':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M10 4.2V15.8M4.2 10H15.8" strokeLinecap="round" />
        </svg>
      );
    case 'minus':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M4.5 10H15.5" strokeLinecap="round" />
        </svg>
      );
    case 'check':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
          <path d="M4.2 10.4L8.1 14.3L15.8 6.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'close':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M5.2 5.2L14.8 14.8M14.8 5.2L5.2 14.8" strokeLinecap="round" />
        </svg>
      );
    case 'upload':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M10 13.5V3.8M10 3.8L6.3 7.5M10 3.8L13.7 7.5M3.8 13.8V15.5C3.8 16.2 4.4 16.8 5.1 16.8H14.9C15.6 16.8 16.2 16.2 16.2 15.5V13.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'download':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M10 3.5V13.2M10 13.2L6.3 9.5M10 13.2L13.7 9.5M3.8 13.8V15.5C3.8 16.2 4.4 16.8 5.1 16.8H14.9C15.6 16.8 16.2 16.2 16.2 15.5V13.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="3.6" />
          <path d="M10 2.2V4M10 16V17.8M2.2 10H4M16 10H17.8M4.5 4.5L5.8 5.8M14.2 14.2L15.5 15.5M15.5 4.5L14.2 5.8M5.8 14.2L4.5 15.5" strokeLinecap="round" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M15.8 12.6C14.8 13.1 13.7 13.4 12.5 13.4C8.6 13.4 5.5 10.3 5.5 6.4C5.5 5.2 5.8 4.1 6.3 3.1C4.1 4.2 2.6 6.5 2.6 9.2C2.6 13 5.7 16.1 9.5 16.1C12.2 16.1 14.6 14.7 15.8 12.6Z" strokeLinejoin="round" />
        </svg>
      );
    case 'users':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <circle cx="7.5" cy="7" r="2.6" />
          <path d="M2.8 15.8C2.8 13.4 4.9 11.6 7.5 11.6C10.1 11.6 12.2 13.4 12.2 15.8" strokeLinecap="round" />
          <circle cx="13.5" cy="7.5" r="2.1" />
          <path d="M13.8 11.8C15.8 12.1 17.2 13.6 17.2 15.6" strokeLinecap="round" />
        </svg>
      );
    case 'user-plus':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <circle cx="8" cy="6.8" r="2.8" />
          <path d="M3 16.2C3 13.5 5.2 11.6 8 11.6C10.8 11.6 13 13.5 13 16.2M15.5 6.5V11.5M13 9H18" strokeLinecap="round" />
        </svg>
      );
    case 'chevron-right':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M7.5 4.8L12.7 10L7.5 15.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'chevron-left':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
          <path d="M12.5 4.8L7.3 10L12.5 15.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'trash':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M4.2 5.8H15.8M7.5 5.8V4.2C7.5 3.6 8 3.2 8.5 3.2H11.5C12 3.2 12.5 3.6 12.5 4.2V5.8M5.6 5.8L6.3 15.6C6.4 16.3 6.9 16.8 7.6 16.8H12.4C13.1 16.8 13.6 16.3 13.7 15.6L14.4 5.8" strokeLinecap="round" />
        </svg>
      );
    case 'search':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <circle cx="9" cy="9" r="5.2" />
          <path d="M13 13L16.8 16.8" strokeLinecap="round" />
        </svg>
      );
    case 'flask':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M8 3.2H12M8.8 3.2V7.6L4.6 14.5C4.1 15.4 4.7 16.6 5.8 16.6H14.2C15.3 16.6 15.9 15.4 15.4 14.5L11.2 7.6V3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <path d="M13.5 2.8L5.8 13H12L10.5 21.2L18.2 11H12L13.5 2.8Z" strokeLinejoin="round" />
        </svg>
      );
    case 'chain':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M8.4 11.6L11.6 8.4M6.8 13.8L5.4 15.2C4.2 16.4 2.4 14.6 3.6 13.4L5 12M13.2 6.2L14.6 4.8C15.8 3.6 17.6 5.4 16.4 6.6L15 8" strokeLinecap="round" />
        </svg>
      );
    case 'printer':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <path d="M6 6.2V3.2H14V6.2M6 13.8H4.2C3.5 13.8 3 13.2 3 12.5V8C3 7.2 3.6 6.5 4.4 6.5H15.6C16.4 6.5 17 7.2 17 8V12.5C17 13.2 16.5 13.8 15.8 13.8H14M6 11.2H14V16.8H6V11.2Z" strokeLinejoin="round" />
        </svg>
      );
    case 'boot':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <path d="M13.2 4.2L19.8 6.6L18.2 10.4L13.6 8.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16.4 9.7C15.3 12.5 16.3 15.2 19.6 17.2C20.5 17.8 20.4 19.1 19.3 19.5C16.2 20.4 12.8 18.6 10.4 15.3L8.8 13.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.2 7.8L9.6 11.4" strokeLinecap="round" />
          <path d="M3.2 6.2H10.2M2.4 11H7.2M4 15.8H8.8" strokeLinecap="round" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <path d="M12 3L14.6 8.5L20.6 9.3L16.2 13.5L17.3 19.5L12 16.6L6.7 19.5L7.8 13.5L3.4 9.3L9.4 8.5L12 3Z" strokeLinejoin="round" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <path d="M4 17L6 8L10.2 12L12 6L13.8 12L18 8L20 17H4Z" strokeLinejoin="round" />
          <path d="M5.2 19.8H18.8" strokeLinecap="round" />
        </svg>
      );
    case 'ammo':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
          <path d="M4.2 15.8L15.8 4.2M15.8 4.2L11.2 4.8M15.8 4.2L15.2 8.8M3.4 12.8L6.2 13.8L7.2 16.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="M10 6.5V10.5M10 13.5H10.01" strokeLinecap="round" />
        </svg>
      );
  }
};

export interface DamageVisualMeta {
  key:
    | 'fire'
    | 'cold'
    | 'lightning'
    | 'thunder'
    | 'necrotic'
    | 'poison'
    | 'acid'
    | 'radiant'
    | 'psychic'
    | 'force'
    | 'slashing'
    | 'piercing'
    | 'bludgeoning';
  hue: number;
  cL: number;
  cD: number;
}

export function resolveDamageVisual(raw?: string | null): DamageVisualMeta | null {
  if (!raw) return null;
  const s = raw.toLowerCase();
  if (/(?:fire|огн|пламен)/.test(s)) return { key: 'fire', hue: 32, cL: 0.165, cD: 0.155 };
  if (/(?:cold|холод|мороз|ледян)/.test(s)) return { key: 'cold', hue: 222, cL: 0.135, cD: 0.13 };
  if (/(?:lightning|электр|молни)/.test(s)) return { key: 'lightning', hue: 256, cL: 0.16, cD: 0.15 };
  if (/(?:thunder|звук|гром)/.test(s)) return { key: 'thunder', hue: 235, cL: 0.095, cD: 0.095 };
  if (/(?:necrotic|некрот)/.test(s)) return { key: 'necrotic', hue: 158, cL: 0.145, cD: 0.145 };
  if (/(?:poison|ядовит|\bяд(?:ом|а|у)?\b)/.test(s)) return { key: 'poison', hue: 132, cL: 0.14, cD: 0.135 };
  if (/(?:acid|кислот)/.test(s)) return { key: 'acid', hue: 112, cL: 0.145, cD: 0.14 };
  if (/(?:radiant|излуч)/.test(s)) return { key: 'radiant', hue: 82, cL: 0.145, cD: 0.135 };
  if (/(?:psychic|психич)/.test(s)) return { key: 'psychic', hue: 340, cL: 0.145, cD: 0.14 };
  if (/(?:force|силов)/.test(s)) return { key: 'force', hue: 288, cL: 0.145, cD: 0.14 };
  if (/(?:slashing|рубящ)/.test(s)) return { key: 'slashing', hue: 72, cL: 0.036, cD: 0.034 };
  if (/(?:piercing|колющ)/.test(s)) return { key: 'piercing', hue: 72, cL: 0.036, cD: 0.034 };
  if (/(?:bludgeoning|дробящ)/.test(s)) return { key: 'bludgeoning', hue: 72, cL: 0.036, cD: 0.034 };
  return null;
}

export function resolveSpellDamageType(spell: {
  nameRu?: string;
  damageFormula?: string | null;
  description?: string;
}): string | null {
  const desc = (spell.description || '').toLowerCase();
  const hasDamage = Boolean(spell.damageFormula) || /получает\s+\d+d\d+|наносит\s+\d+d\d+|урона\s+(?:огн|холод|электр|звук|некрот|яд|кислот|излуч|психич|силов)/.test(desc);
  if (!hasDamage) return null;

  // 1. Prioritize exact "<урон> <тип>" or "<тип> <урон>" phrases in the spell text
  //    (so "Леденящее прикосновение" -> "урона некротической энергией" resolves to necrotic, not cold!)
  const patterns: [RegExp, string][] = [
    [/урон[а-я]*\s+(?:от\s+)?некрот|некротич[а-я]*\s+(?:энерг[а-я]*\s+)?урон/, 'necrotic'],
    [/урон[а-я]*\s+(?:от\s+)?огн|огнен[а-я]*\s+урон/, 'fire'],
    [/урон[а-я]*\s+(?:от\s+)?холод|холод[а-я]*\s+урон/, 'cold'],
    [/урон[а-я]*\s+(?:от\s+)?электр|электр[а-я]*\s+урон/, 'lightning'],
    [/урон[а-я]*\s+(?:от\s+)?звук|звуков[а-я]*\s+урон/, 'thunder'],
    [/урон[а-я]*\s+(?:от\s+)?яд|ядовит[а-я]*\s+урон/, 'poison'],
    [/урон[а-я]*\s+(?:от\s+)?кислот|кислот[а-я]*\s+урон/, 'acid'],
    [/урон[а-я]*\s+(?:от\s+)?излуч|излуч[а-я]*\s+урон/, 'radiant'],
    [/урон[а-я]*\s+(?:от\s+)?психич|психич[а-я]*\s+урон/, 'psychic'],
    [/урон[а-я]*\s+(?:от\s+)?силов|силов[а-я]*\s+(?:пол[а-я]*\s+)?урон/, 'force'],
    [/урон[а-я]*\s+(?:от\s+)?рубящ|рубящ[а-я]*\s+урон/, 'slashing'],
    [/урон[а-я]*\s+(?:от\s+)?колющ|колющ[а-я]*\s+урон/, 'piercing'],
    [/урон[а-я]*\s+(?:от\s+)?дробящ|дробящ[а-я]*\s+урон/, 'bludgeoning']
  ];
  for (const [re, key] of patterns) {
    if (re.test(desc)) return key;
  }

  // 2. Fallback to spell name or formula when damageFormula exists
  const byName = resolveDamageVisual(`${spell.nameRu || ''} ${spell.damageFormula || ''}`);
  return byName ? byName.key : null;
}

export const DamageTypeIcon: React.FC<{
  type?: string | null;
  className?: string;
  tinted?: boolean;
}> = ({ type, className = 'w-3.5 h-3.5', tinted = true }) => {
  const meta = resolveDamageVisual(type);
  if (!meta) return null;
  const style = tinted
    ? ({ '--dmg-h': meta.hue, '--dmg-c-l': meta.cL, '--dmg-c-d': meta.cD } as React.CSSProperties)
    : undefined;
  const cls = `${className} shrink-0 ${tinted ? 'dmg-icon-tint' : ''}`;

  switch (meta.key) {
    case 'fire':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M10.5 2.5C10.5 6 7 6.8 7 10.5C7 12.6 8.5 14 10.3 14C12 14 13.2 12.8 13.2 11C13.2 9.8 12.7 8.8 12.3 8C14.3 9 15.5 11 15.5 13.2C15.5 15.9 13.1 17.8 10 17.8C6.9 17.8 4.5 15.6 4.5 12.4C4.5 8.5 8 6.4 10.5 2.5Z" strokeLinejoin="round" />
        </svg>
      );
    case 'cold':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M10 2.5V17.5M3.5 6.2L16.5 13.8M16.5 6.2L3.5 13.8M8.2 4.4L10 6.2L11.8 4.4M8.2 15.6L10 13.8L11.8 15.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'lightning':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M11.4 2.4L4.8 10.8H10L8.6 17.6L15.2 9.2H10L11.4 2.4Z" strokeLinejoin="round" />
        </svg>
      );
    case 'thunder':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M3.2 9.6C5 6.4 7.4 4.8 10 4.8C12.6 4.8 15 6.4 16.8 9.6M5.8 12.6C7 11.1 8.4 10.3 10 10.3C11.6 10.3 13 11.1 14.2 12.6M8.2 15.4C8.8 14.9 9.4 14.6 10 14.6C10.6 14.6 11.2 14.9 11.8 15.4" strokeLinecap="round" />
        </svg>
      );
    case 'necrotic':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M5 9.8C5 6.4 7.2 4 10 4C12.8 4 15 6.4 15 9.8C15 11.7 14 13.1 12.8 13.8V16.2H7.2V13.8C6 13.1 5 11.7 5 9.8Z" strokeLinejoin="round" />
          <circle cx="8.2" cy="9.8" r="1" />
          <circle cx="11.8" cy="9.8" r="1" />
        </svg>
      );
    case 'poison':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M7.5 3.2H12.5M8.5 3.2V7.4L4.8 14.3C4.3 15.3 5 16.5 6.1 16.5H13.9C15 16.5 15.7 15.3 15.2 14.3L11.5 7.4V3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'acid':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M10 2.8C10 2.8 5 8.5 5 12.2C5 15 7.2 17.2 10 17.2C12.8 17.2 15 15 15 12.2C15 8.5 10 2.8 10 2.8Z" strokeLinejoin="round" />
          <circle cx="8.5" cy="12.6" r="1" />
        </svg>
      );
    case 'radiant':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <circle cx="10" cy="10" r="3" />
          <path d="M10 2.2V4.5M10 15.5V17.8M2.2 10H4.5M15.5 10H17.8M4.6 4.6L6.2 6.2M13.8 13.8L15.4 15.4M15.4 4.6L13.8 6.2M6.2 13.8L4.6 15.4" strokeLinecap="round" />
        </svg>
      );
    case 'psychic':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M2.4 10C4 6.5 6.8 4.8 10 4.8C13.2 4.8 16 6.5 17.6 10C16 13.5 13.2 15.2 10 15.2C6.8 15.2 4 13.5 2.4 10Z" strokeLinejoin="round" />
          <circle cx="10" cy="10" r="2.2" />
        </svg>
      );
    case 'force':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M10 2.4L12.1 7.9L17.6 10L12.1 12.1L10 17.6L7.9 12.1L2.4 10L7.9 7.9L10 2.4Z" strokeLinejoin="round" />
        </svg>
      );
    case 'piercing':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M16.2 3.8L5.2 14.8M16.2 3.8L11.2 4.6M16.2 3.8L15.4 8.8M4 16L6.8 13.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'bludgeoning':
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M12.4 4.2L15.8 7.6L12.2 11.2L8.8 7.8L12.4 4.2Z" strokeLinejoin="round" />
          <path d="M10.5 9.5L4.2 15.8" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" className={cls} style={style} aria-hidden="true">
          <path d="M14.8 3.2L16.8 5.2L7.6 14.4L4.8 15.2L5.6 12.4L14.8 3.2Z" strokeLinejoin="round" />
          <path d="M3.2 16.8L5.4 14.6M5 10.8L9.2 15" strokeLinecap="round" />
        </svg>
      );
  }
};

export function resolveElementRowStyle(raw?: string | null): React.CSSProperties | undefined {
  const meta = resolveDamageVisual(raw);
  if (!meta) return undefined;
  // Skip physical weapon damage (slashing/piercing/bludgeoning) so only elemental/magical rows get the wash
  if (meta.key === 'slashing' || meta.key === 'piercing' || meta.key === 'bludgeoning') return undefined;
  return { '--elem-h': meta.hue } as React.CSSProperties;
}

export function resolveConditionStyle(slug: string): React.CSSProperties {
  switch (slug) {
    case 'unconscious':
      // Кроваво-тёмный багрянец (критическое)
      return { '--cond-h': 18, '--cond-c-l': 0.165, '--cond-c-d': 0.165 } as React.CSSProperties;
    case 'poisoned':
      // Ядовито-зелёный
      return { '--cond-h': 132, '--cond-c-l': 0.145, '--cond-c-d': 0.140 } as React.CSSProperties;
    case 'invisible':
      // Арканно-голубой (скрытие / бафф)
      return { '--cond-h': 222, '--cond-c-l': 0.140, '--cond-c-d': 0.135 } as React.CSSProperties;
    case 'charmed':
      // Пурпурно-розовый (воздействие на разум)
      return { '--cond-h': 338, '--cond-c-l': 0.150, '--cond-c-d': 0.145 } as React.CSSProperties;
    case 'frightened':
      // Фиолетовая порча (страх / проклятие)
      return { '--cond-h': 302, '--cond-c-l': 0.155, '--cond-c-d': 0.150 } as React.CSSProperties;
    case 'paralyzed':
    case 'stunned':
    case 'incapacitated':
      // Тревожный огненно-янтарный (потеря хода / автокрит)
      return { '--cond-h': 38, '--cond-c-l': 0.160, '--cond-c-d': 0.150 } as React.CSSProperties;
    case 'petrified':
    case 'restrained':
    case 'grappled':
    case 'prone':
      // Каменно-охристый (физический контроль / сковывание)
      return { '--cond-h': 74, '--cond-c-l': 0.105, '--cond-c-d': 0.100 } as React.CSSProperties;
    case 'blinded':
    case 'deafened':
      // Сумеречный сине-стальной (потеря чувств)
      return { '--cond-h': 246, '--cond-c-l': 0.115, '--cond-c-d': 0.115 } as React.CSSProperties;
    default:
      return { '--cond-h': 302, '--cond-c-l': 0.150, '--cond-c-d': 0.145 } as React.CSSProperties;
  }
}

export const DamageRuneBadge: React.FC<{
  type?: string | null;
  label: string;
  className?: string;
}> = ({ type, label, className = '' }) => {
  const meta = resolveDamageVisual(type);
  const style = meta
    ? ({ '--dmg-h': meta.hue, '--dmg-c-l': meta.cL, '--dmg-c-d': meta.cD } as React.CSSProperties)
    : undefined;
  return (
    <span className={`dmg-rune-chip ${className}`} style={style}>
      {meta && <DamageTypeIcon type={type} tinted={false} className="w-3 h-3" />}
      <span>{label}</span>
    </span>
  );
};

export const PortraitCrest: React.FC<{
  crest: string;
  portraitDataUrl?: string | null;
  alt?: string;
  className?: string;
}> = ({ crest, portraitDataUrl, alt = '', className = 'w-11 h-11' }) => {
  if (portraitDataUrl) {
    return (
      <img
        src={portraitDataUrl}
        alt={alt}
        className={`${className} rounded-2xl object-cover object-top shrink-0 border border-[var(--crest-ring)] bg-[var(--bg-elevated)]`}
      />
    );
  }
  return (
    <div
      className={`${className} medallion-oct flex items-center justify-center shrink-0 text-[var(--accent-bronze)]`}
      aria-hidden="true"
    >
      {crest === 'moon' && <Icon name="moon" className="w-5 h-5" />}
      {crest === 'axe' && <Icon name="sword" className="w-5 h-5" />}
      {crest === 'dagger' && <Icon name="bolt" className="w-5 h-5" />}
      {crest === 'orb' && <Icon name="focus" className="w-5 h-5" />}
      {crest === 'shield' && <Icon name="shield" className="w-5 h-5" />}
      {crest === 'leaf' && <Icon name="camp" className="w-5 h-5" />}
      {crest === 'lute' && <Icon name="spark" className="w-5 h-5" />}
      {crest === 'skull' && <Icon name="flame" className="w-5 h-5" />}
    </div>
  );
};

export type PotionGlyphKind = 'heal' | 'greater' | 'superior' | 'elixir' | 'oil' | 'fire' | 'antidote';

/**
 * Flat vector BG3-inspired potion / elixir / oil flasks.
 * Neutral currentColor structural frame (no heavy gold chrome) + crisp flat liquid fill.
 */
export const PotionGlyph: React.FC<{ kind: PotionGlyphKind; className?: string }> = ({
  kind,
  className = 'w-7 h-7'
}) => {
  switch (kind) {
    case 'heal':
      // BG3 Potion of Healing: pyramidal bottle in simplified neutral cage + side cords
      return (
        <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M13.5 11.5L8 24.5L11.6 25.8M22.5 11.5L28 24.5L24.4 25.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" />
          <circle cx="18" cy="4.8" r="1.7" stroke="currentColor" strokeWidth="1.5" opacity="0.75" />
          <path d="M15 7.2h6l-.7 3h-4.6L15 7.2Z" fill="currentColor" opacity="0.78" />
          <path d="M14.2 10.6h7.6l2.9 17.2-6.7 2.3-6.7-2.3 2.9-17.2Z" fill="#C93842" />
          <path d="M18 10.6h3.8l2.9 17.2-6.7 2.3V10.6Z" fill="#8E1F2A" opacity="0.38" />
          <path d="M14.2 10.6h7.6l2.9 17.2-6.7 2.3-6.7-2.3 2.9-17.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" opacity="0.82" />
          <path d="M14.8 14l-1.3 10.2" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" />
        </svg>
      );
    case 'greater':
      // BG3 Greater Healing: round medallion canteen with crimson center & side loop
      return (
        <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M26.2 16.5c2.2.8 3.2 3.6 2.6 7-.5 2.2-2.4 3.2-4.2 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />
          <rect x="14.5" y="4" width="7" height="3.2" rx="1" fill="currentColor" opacity="0.78" />
          <rect x="15.6" y="7.2" width="4.8" height="2.8" fill="currentColor" opacity="0.55" />
          <circle cx="17.5" cy="20.2" r="9.8" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.82" />
          <circle cx="17.5" cy="20.2" r="6.2" fill="#D13B3B" />
          <path d="M17.5 14a6.2 6.2 0 0 1 0 12.4V14Z" fill="#8A1C24" opacity="0.35" />
          <circle cx="15.3" cy="18.2" r="1.4" fill="#fff" opacity="0.45" />
        </svg>
      );
    case 'superior':
      // BG3 Superior/Supreme Healing: pedestal decanter with finial stopper & waist band
      return (
        <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <circle cx="18" cy="4.3" r="2" fill="currentColor" opacity="0.78" />
          <rect x="15.8" y="6.3" width="4.4" height="3.5" rx="0.8" fill="currentColor" opacity="0.58" />
          <rect x="14.2" y="9.8" width="7.6" height="2" rx="0.8" fill="currentColor" opacity="0.82" />
          <path d="M15 11.8h6c3.7 1.4 5.6 4.3 5.6 7.7 0 3.6-2.1 6.6-5.1 8H14.5c-3-1.4-5.1-4.4-5.1-8 0-3.4 1.9-6.3 5.6-7.7Z" fill="#C6323C" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeOpacity="0.82" />
          <path d="M18 11.8h3c3.7 1.4 5.6 4.3 5.6 7.7 0 3.6-2.1 6.6-5.1 8H18V11.8Z" fill="#7D1722" opacity="0.38" />
          <path d="M10.5 16.4c2.4 1 5 1.4 7.5 1.4s5.1-.4 7.5-1.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" opacity="0.75" />
          <path d="M13.2 27.6h9.6l1.1 2.9H12.1l1.1-2.9Z" fill="currentColor" opacity="0.72" />
          <path d="M13 19.6c-.4 1.8-.1 3.8.8 5.2" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" />
        </svg>
      );
    case 'elixir':
      // BG3 Elixir: tall slender long-neck decanter with round stopper, bulbous belly & front label
      return (
        <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <circle cx="19.5" cy="4.6" r="2.1" fill="currentColor" opacity="0.75" />
          <path d="M17.2 7.2h4.6l-.5 2.4h-3.6l-.5-2.4Z" fill="currentColor" opacity="0.82" />
          <path d="M17.6 9.6h3.8l.4 6.2c3.2 1.2 5.2 3.8 5.2 7.1 0 3.3-2 6-5 7.2l-1.5 1.1h-5.8l-1.5-1.1c-3-1.2-5-3.9-5-7.2 0-3.3 2-5.9 5.2-7.1l.4-6.2h3.8Z" fill="#D49B35" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeOpacity="0.82" />
          <path d="M19.5 9.6h1.9l.4 6.2c3.2 1.2 5.2 3.8 5.2 7.1 0 3.3-2 6-5 7.2l-1.5 1.1h-1V9.6Z" fill="#9A6818" opacity="0.35" />
          {/* Small front parchment label */}
          <rect x="14.2" y="21.2" width="6.8" height="5.2" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
          <path d="M12.6 20.6c-.4 1.6-.2 3.4.5 4.8" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
        </svg>
      );
    case 'oil':
      // BG3 Oil / Coating / Poison: diagonal pointed teardrop-spindle phial with ornate cap & crossed ribs
      return (
        <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          {/* Top-right finial cap */}
          <path d="M27.6 6.2l2.6-2.2M24.2 8.2l3.6-2.4 2.4 2.4-2.4 3.6-3.6-3.6Z" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
          {/* Diagonal tapered spindle body pointing to bottom-left */}
          <path d="M23.5 9.2l3.3 3.3c.6 2.8-.6 6.4-3.4 9.2-3.4 3.4-9.6 7-16.2 9.4 2.4-6.6 6-12.8 9.4-16.2 2.8-2.8 6.4-4 9.2-3.4l-2.3-2.3Z" fill="#468B97" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeOpacity="0.85" />
          <path d="M26.8 12.5c.6 2.8-.6 6.4-3.4 9.2-3.4 3.4-9.6 7-16.2 9.4 4.8-3.8 10-8.6 13.6-12.2l6-6.4Z" fill="#23545E" opacity="0.42" />
          {/* Dark central band + crossed filigree lines */}
          <path d="M16.2 15.2l4.6 4.6M13.5 18.5l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.72" />
          <circle cx="17.8" cy="18.2" r="2.1" fill="currentColor" opacity="0.75" />
          <path d="M19.8 12.8c1.2-.5 2.4-.5 3.3-.1" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
        </svg>
      );
    case 'fire':
      // BG3 Alchemist's Fire / Acid: round throwable grenade-flask with fuse
      return (
        <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M18 7.6c0-2.4 1.7-3.8 4-3.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
          <circle cx="22.6" cy="3.8" r="1.5" fill="#D96B27" />
          <rect x="14.2" y="7.6" width="7.6" height="3" rx="1" fill="currentColor" opacity="0.78" />
          <circle cx="18" cy="21" r="9.4" fill="#D96B27" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.82" />
          <path d="M18 11.6a9.4 9.4 0 0 1 0 18.8V11.6Z" fill="#8F390F" opacity="0.38" />
          <path d="M9.6 18.6h16.8M9.6 23.4h16.8" stroke="currentColor" strokeWidth="1.3" opacity="0.55" />
          <circle cx="14.5" cy="17.4" r="1.4" fill="#fff" opacity="0.45" />
        </svg>
      );
    case 'antidote':
    default:
      // BG3 Antidote / Generic utility potion: emerald octagonal vial
      return (
        <svg viewBox="0 0 36 36" fill="none" className={`${className} shrink-0`} aria-hidden="true">
          <rect x="15" y="4" width="6" height="3.2" rx="0.8" fill="currentColor" opacity="0.78" />
          <rect x="13.6" y="7.5" width="8.8" height="2.2" rx="0.8" fill="currentColor" opacity="0.6" />
          <path d="M15 9.7h6v2.2l4.8 4v10.4L21.4 30h-6.8l-4.4-3.7V15.9l4.8-4V9.7Z" fill="#359B6B" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeOpacity="0.82" />
          <path d="M18 9.7h3v2.2l4.8 4v10.4L21.4 30H18V9.7Z" fill="#1B5E3E" opacity="0.38" />
          <path d="M18 17.2v5.6M15.2 20h5.6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
        </svg>
      );
  }
};
