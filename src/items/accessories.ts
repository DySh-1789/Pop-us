export interface AccessoryDef {
  id: string;
  name: { ru: string; en: string };
  desc: { ru: string; en: string };
  tier: number;
  maxHpBonus?: number;
  damageMult?: number;
  wingTicksBonus?: number;
  moveSpeedMult?: number;
  dashCooldownMult?: number;
  dashIframesBonus?: number;
  regenPerSec?: number;
  damageReduction?: number; // 0..0.3
}

export const ACCESSORIES: Record<string, AccessoryDef> = {
  'sandstorm-boots': {
    id: 'sandstorm-boots',
    name: { ru: 'Сапоги Песчаной Бури', en: 'Sandstorm Greaves' },
    desc: { ru: '+15% скорости, +40 к запасу полёта.', en: '+15% speed, +40 flight ticks.' },
    tier: 0,
    moveSpeedMult: 0.15,
    wingTicksBonus: 40,
  },
  'scarf-of-evasion': {
    id: 'scarf-of-evasion',
    name: { ru: 'Шарф Уклонения', en: 'Evasion Scarf' },
    desc: { ru: '−25% откат рывка, +6 кадров неуязвимости в рывке.', en: '-25% dash cooldown, +6 dash i-frames.' },
    tier: 0,
    dashCooldownMult: -0.25,
    dashIframesBonus: 6,
  },
  'vitale-core': {
    id: 'vitale-core',
    name: { ru: 'Ядро Жизни', en: 'Vital Core' },
    desc: { ru: '+100 HP и +3 HP/с регенерации.', en: '+100 Max HP and +3 HP/s regeneration.' },
    tier: 1,
    maxHpBonus: 100,
    regenPerSec: 3,
  },
  'phantom-wings': {
    id: 'phantom-wings',
    name: { ru: 'Призрачные Крылья', en: 'Phantom Pinions' },
    desc: { ru: '+90 к запасу полёта, +12% скорости.', en: '+90 flight ticks, +12% speed.' },
    tier: 3,
    wingTicksBonus: 90,
    moveSpeedMult: 0.12,
  },
  'hellfire-emblem': {
    id: 'hellfire-emblem',
    name: { ru: 'Эмблема Преисподней', en: 'Hellfire Emblem' },
    desc: { ru: '+22% урона всех классов.', en: '+22% damage across all classes.' },
    tier: 4,
    damageMult: 0.22,
  },
  'mech-stabilizer': {
    id: 'mech-stabilizer',
    name: { ru: 'Мех-Стабилизатор', en: 'Mech Stabilizer' },
    desc: { ru: '+150 HP, −10% получаемого урона.', en: '+150 Max HP, 10% damage reduction.' },
    tier: 5,
    maxHpBonus: 150,
    damageReduction: 0.1,
  },
  'brimstone-sigil': {
    id: 'brimstone-sigil',
    name: { ru: 'Печать Серы', en: 'Brimstone Sigil' },
    desc: { ru: '+28% урона, +8 кадров неуязвимости рывка.', en: '+28% damage, +8 dash i-frames.' },
    tier: 8,
    damageMult: 0.28,
    dashIframesBonus: 8,
  },
  'celestial-tracers': {
    id: 'celestial-tracers',
    name: { ru: 'Звёздные Ускорители', en: 'Celestial Tracers' },
    desc: { ru: '+160 к полёту, +22% скорости, −20% откат рывка.', en: '+160 flight, +22% speed, -20% dash CD.' },
    tier: 10,
    wingTicksBonus: 160,
    moveSpeedMult: 0.22,
    dashCooldownMult: -0.2,
  },
  'elysian-aegis-crest': {
    id: 'elysian-aegis-crest',
    name: { ru: 'Элизийский Щит', en: 'Elysian Crest' },
    desc: { ru: '+220 HP, −15% урона, +6 HP/с реген.', en: '+220 HP, 15% DR, +6 HP/s regen.' },
    tier: 11,
    maxHpBonus: 220,
    damageReduction: 0.15,
    regenPerSec: 6,
  },
  'dimensional-tread': {
    id: 'dimensional-tread',
    name: { ru: 'Шаг Измерений', en: 'Dimensional Tread' },
    desc: { ru: '−35% откат рывка, +12 кадров неуязвимости (ключ против DoG).', en: '-35% dash CD, +12 dash i-frames (key vs DoG).' },
    tier: 12,
    dashCooldownMult: -0.35,
    dashIframesBonus: 12,
    moveSpeedMult: 0.18,
  },
  'auric-soul': {
    id: 'auric-soul',
    name: { ru: 'Душа Аурита', en: 'Auric Soul' },
    desc: { ru: '+300 HP, +35% урона, +200 к полёту.', en: '+300 HP, +35% damage, +200 flight.' },
    tier: 13,
    maxHpBonus: 300,
    damageMult: 0.35,
    wingTicksBonus: 200,
  },
  'draedon-heart': {
    id: 'draedon-heart',
    name: { ru: 'Сердце Реактора', en: 'Reactor Heart' },
    desc: { ru: '+18% снижения урона, +12 HP/с реген.', en: '18% damage reduction, +12 HP/s regen.' },
    tier: 14,
    damageReduction: 0.18,
    regenPerSec: 12,
  },
};

export const STARTER_ACCESSORY_IDS = ['sandstorm-boots', 'scarf-of-evasion'];
