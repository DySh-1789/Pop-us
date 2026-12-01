export type AccessoryCategory = 'shield' | 'wings' | 'boots' | 'offense' | 'defense' | 'utility';

export interface AccessoryDef {
  id: string;
  category: AccessoryCategory;
  name: { ru: string; en: string };
  desc: { ru: string; en: string };
  tier: number;
  /** Grants dash capability (shields). */
  enablesDash?: boolean;
  /** Base dash cooldown in ticks (lower = faster; best equipped shield applies). */
  dashCooldownTicks?: number;
  /** Multiplicative modifier to dash cooldown (e.g. -0.15 = 15% faster). */
  dashCooldownMult?: number;
  /** Extra invulnerability frames during dash. */
  dashIframesBonus?: number;
  /** Grants wing flight capability (wings). */
  enablesFlight?: boolean;
  /** Flight time in ticks provided by these wings (best equipped wings apply). */
  wingTicks?: number;
  /** Bonus flight ticks on top of equipped wings. */
  wingTicksBonus?: number;
  maxHpBonus?: number;
  damageMult?: number;
  fireRateMult?: number;
  moveSpeedMult?: number;
  jumpMult?: number;
  regenPerSec?: number;
  damageReduction?: number; // 0..0.45
  adrenalineRateMult?: number;
  rageRateMult?: number;
  healCooldownMult?: number;
  hitIframesBonus?: number;
}

export const MAX_ACCESSORY_SLOTS = 6;

export const ACCESSORIES: Record<string, AccessoryDef> = {
  // ==================== SHIELDS (enable Dash) ====================
  'rusty-buckler': {
    id: 'rusty-buckler',
    category: 'shield',
    name: { ru: 'Ржавый Баклер', en: 'Rusty Buckler' },
    desc: {
      ru: 'Открывает рывок (откат 1.0с, 10 i-frames). Без щита рывок заблокирован.',
      en: 'Enables Dash (1.0s CD, 10 i-frames). Dash is locked without a shield.',
    },
    tier: 0,
    enablesDash: true,
    dashCooldownTicks: 60,
    dashIframesBonus: 10,
  },
  'crimson-aegis': {
    id: 'crimson-aegis',
    category: 'shield',
    name: { ru: 'Щит Багрового Ока', en: 'Crimson Eye Shield' },
    desc: {
      ru: 'Рывок (откат 0.77с, 14 i-frames) и +10% к скорости.',
      en: 'Enables Dash (0.77s CD, 14 i-frames) and +10% move speed.',
    },
    tier: 2,
    enablesDash: true,
    dashCooldownTicks: 46,
    dashIframesBonus: 14,
    moveSpeedMult: 0.1,
  },
  'obsidian-bulwark': {
    id: 'obsidian-bulwark',
    category: 'shield',
    name: { ru: 'Обсидиановый Бастион', en: 'Obsidian Bulwark' },
    desc: {
      ru: 'Рывок (откат 0.7с, 16 i-frames), +80 HP и −6% получаемого урона.',
      en: 'Enables Dash (0.7s CD, 16 i-frames), +80 HP, and 6% damage reduction.',
    },
    tier: 4,
    enablesDash: true,
    dashCooldownTicks: 42,
    dashIframesBonus: 16,
    maxHpBonus: 80,
    damageReduction: 0.06,
  },
  'elysian-aegis-crest': {
    id: 'elysian-aegis-crest',
    category: 'shield',
    name: { ru: 'Элизийский Щит', en: 'Elysian Aegis' },
    desc: {
      ru: 'Рывок (откат 0.57с, 20 i-frames), +220 HP, −14% урона, +6 HP/с реген.',
      en: 'Enables Dash (0.57s CD, 20 i-frames), +220 HP, 14% DR, +6 HP/s regen.',
    },
    tier: 11,
    enablesDash: true,
    dashCooldownTicks: 34,
    dashIframesBonus: 20,
    maxHpBonus: 220,
    damageReduction: 0.14,
    regenPerSec: 6,
  },
  'dimensional-tread': {
    id: 'dimensional-tread',
    category: 'shield',
    name: { ru: 'Эгида Измерений', en: 'Dimensional Aegis' },
    desc: {
      ru: 'Сверхбыстрый рывок (откат 0.4с, 26 i-frames) и +16% скорости. Ключ против DoG.',
      en: 'Rapid Dash (0.4s CD, 26 i-frames) and +16% speed. Essential vs DoG.',
    },
    tier: 12,
    enablesDash: true,
    dashCooldownTicks: 24,
    dashIframesBonus: 26,
    moveSpeedMult: 0.16,
  },

  // ==================== WINGS (enable Flight) ====================
  'fledgling-pinions': {
    id: 'fledgling-pinions',
    category: 'wings',
    name: { ru: 'Крылья Птенца', en: 'Fledgling Pinions' },
    desc: {
      ru: 'Открывают полёт (1.4с запаса). Без крыльев полёт заблокирован.',
      en: 'Enables Flight (1.4s duration). Flight is locked without wings.',
    },
    tier: 0,
    enablesFlight: true,
    wingTicks: 85,
  },
  'phantom-wings': {
    id: 'phantom-wings',
    category: 'wings',
    name: { ru: 'Призрачные Крылья', en: 'Phantom Pinions' },
    desc: {
      ru: 'Полёт 2.5с и +10% скорости движения.',
      en: 'Enables Flight (2.5s) and +10% move speed.',
    },
    tier: 3,
    enablesFlight: true,
    wingTicks: 150,
    moveSpeedMult: 0.1,
  },
  'mech-thrusters': {
    id: 'mech-thrusters',
    category: 'wings',
    name: { ru: 'Реактивные Крылья', en: 'Mech Thrusters' },
    desc: {
      ru: 'Полёт 3.4с и +16% скорости движения.',
      en: 'Enables Flight (3.4s) and +16% move speed.',
    },
    tier: 6,
    enablesFlight: true,
    wingTicks: 205,
    moveSpeedMult: 0.16,
  },
  'celestial-tracers': {
    id: 'celestial-tracers',
    category: 'wings',
    name: { ru: 'Звёздные Крылья', en: 'Celestial Wings' },
    desc: {
      ru: 'Полёт 4.5с, +22% скорости и −12% откат рывка.',
      en: 'Enables Flight (4.5s), +22% speed, and -12% dash cooldown.',
    },
    tier: 10,
    enablesFlight: true,
    wingTicks: 270,
    moveSpeedMult: 0.22,
    dashCooldownMult: -0.12,
  },
  'auric-wings': {
    id: 'auric-wings',
    category: 'wings',
    name: { ru: 'Крылья Дракона', en: 'Dragonfire Pinions' },
    desc: {
      ru: 'Полёт 6.0с, +26% скорости и +150 HP.',
      en: 'Enables Flight (6.0s), +26% speed, and +150 Max HP.',
    },
    tier: 13,
    enablesFlight: true,
    wingTicks: 360,
    moveSpeedMult: 0.26,
    maxHpBonus: 150,
  },

  // ==================== BOOTS & MOBILITY ====================
  'sandstorm-boots': {
    id: 'sandstorm-boots',
    category: 'boots',
    name: { ru: 'Сапоги Песчаной Бури', en: 'Sandstorm Greaves' },
    desc: {
      ru: '+16% скорости бега и +15% высоты прыжка.',
      en: '+16% move speed and +15% jump height.',
    },
    tier: 0,
    moveSpeedMult: 0.16,
    jumpMult: 0.15,
  },
  'lightning-greaves': {
    id: 'lightning-greaves',
    category: 'boots',
    name: { ru: 'Грозовые Поножи', en: 'Lightning Greaves' },
    desc: {
      ru: '+26% скорости, +22% прыжка и +35 тиков к полёту крыльев.',
      en: '+26% speed, +22% jump height, and +35 bonus flight ticks.',
    },
    tier: 5,
    moveSpeedMult: 0.26,
    jumpMult: 0.22,
    wingTicksBonus: 35,
  },
  'cosmic-striders': {
    id: 'cosmic-striders',
    category: 'boots',
    name: { ru: 'Космические Скороходы', en: 'Cosmic Striders' },
    desc: {
      ru: '+34% скорости, −15% откат рывка и +60 тиков к полёту.',
      en: '+34% speed, -15% dash CD, and +60 bonus flight ticks.',
    },
    tier: 12,
    moveSpeedMult: 0.34,
    dashCooldownMult: -0.15,
    wingTicksBonus: 60,
  },

  // ==================== OFFENSE ====================
  'desert-fang-charm': {
    id: 'desert-fang-charm',
    category: 'offense',
    name: { ru: 'Амулет Клыка', en: 'Fang Charm' },
    desc: {
      ru: '+12% урона и +8% скорострельности.',
      en: '+12% damage and +8% fire rate.',
    },
    tier: 1,
    damageMult: 0.12,
    fireRateMult: 0.08,
  },
  'hellfire-emblem': {
    id: 'hellfire-emblem',
    category: 'offense',
    name: { ru: 'Эмблема Преисподней', en: 'Hellfire Emblem' },
    desc: {
      ru: '+22% урона всех классов.',
      en: '+22% damage across all classes.',
    },
    tier: 4,
    damageMult: 0.22,
  },
  'brimstone-sigil': {
    id: 'brimstone-sigil',
    category: 'offense',
    name: { ru: 'Печать Серы', en: 'Brimstone Sigil' },
    desc: {
      ru: '+28% урона и +25% к скорости накопления Ярости.',
      en: '+28% damage and +25% faster Rage generation.',
    },
    tier: 8,
    damageMult: 0.28,
    rageRateMult: 0.25,
  },
  'lunar-focus': {
    id: 'lunar-focus',
    category: 'offense',
    name: { ru: 'Лунная Призма', en: 'Lunar Prism' },
    desc: {
      ru: '+20% урона и +14% скорострельности.',
      en: '+20% damage and +14% fire rate.',
    },
    tier: 9,
    damageMult: 0.2,
    fireRateMult: 0.14,
  },
  'auric-soul': {
    id: 'auric-soul',
    category: 'offense',
    name: { ru: 'Душа Аурита', en: 'Auric Soul' },
    desc: {
      ru: '+35% урона, +260 HP и +10% скорострельности.',
      en: '+35% damage, +260 Max HP, and +10% fire rate.',
    },
    tier: 13,
    maxHpBonus: 260,
    damageMult: 0.35,
    fireRateMult: 0.1,
  },
  'calamity-heart': {
    id: 'calamity-heart',
    category: 'offense',
    name: { ru: 'Сердце Бедствия', en: 'Heart of Calamity' },
    desc: {
      ru: '+45% урона, +25% скорость Адреналина и Ярости.',
      en: '+45% damage, +25% Adrenaline & Rage charge speed.',
    },
    tier: 15,
    damageMult: 0.45,
    adrenalineRateMult: 0.25,
    rageRateMult: 0.25,
  },

  // ==================== DEFENSE ====================
  'vitale-core': {
    id: 'vitale-core',
    category: 'defense',
    name: { ru: 'Ядро Жизни', en: 'Vital Core' },
    desc: {
      ru: '+100 HP и +4 HP/с регенерации.',
      en: '+100 Max HP and +4 HP/s regeneration.',
    },
    tier: 1,
    maxHpBonus: 100,
    regenPerSec: 4,
  },
  'mech-stabilizer': {
    id: 'mech-stabilizer',
    category: 'defense',
    name: { ru: 'Мех-Стабилизатор', en: 'Mech Stabilizer' },
    desc: {
      ru: '+160 HP и −10% получаемого урона.',
      en: '+160 Max HP and 10% damage reduction.',
    },
    tier: 7,
    maxHpBonus: 160,
    damageReduction: 0.1,
  },
  'draedon-heart': {
    id: 'draedon-heart',
    category: 'defense',
    name: { ru: 'Сердце Реактора', en: 'Reactor Heart' },
    desc: {
      ru: '+200 HP, −18% получаемого урона и +12 HP/с реген.',
      en: '+200 Max HP, 18% DR, and +12 HP/s regeneration.',
    },
    tier: 14,
    maxHpBonus: 200,
    damageReduction: 0.18,
    regenPerSec: 12,
  },

  // ==================== UTILITY ====================
  'alchemist-band': {
    id: 'alchemist-band',
    category: 'utility',
    name: { ru: 'Кольцо Алхимика', en: 'Alchemist Band' },
    desc: {
      ru: '−30% откат зелья лечения и +3 HP/с регенерации.',
      en: '-30% healing potion cooldown and +3 HP/s regen.',
    },
    tier: 3,
    healCooldownMult: -0.3,
    regenPerSec: 3,
  },
  'adrenaline-capacitor': {
    id: 'adrenaline-capacitor',
    category: 'utility',
    name: { ru: 'Конденсатор Адреналина', en: 'Adrenaline Capacitor' },
    desc: {
      ru: '+30% скорость накопления Адреналина и +8 кадров неуязвимости после удара.',
      en: '+30% Adrenaline charge speed and +8 post-hit i-frames.',
    },
    tier: 8,
    adrenalineRateMult: 0.3,
    hitIframesBonus: 8,
  },
};

export const STARTER_ACCESSORY_IDS = ['sandstorm-boots', 'rusty-buckler', 'fledgling-pinions'];
