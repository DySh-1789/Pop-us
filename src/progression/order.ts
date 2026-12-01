export type BossStage = 'pre-hm' | 'hm' | 'post-ml';

export type BossId =
  | 'desert-scourge'
  | 'eye-of-cthulhu'
  | 'skeletron'
  | 'wall-of-flesh'
  | 'destroyer'
  | 'twins'
  | 'skeletron-prime'
  | 'calamitas-clone'
  | 'lunatic-cultist'
  | 'moon-lord'
  | 'providence'
  | 'devourer-of-gods'
  | 'yharon'
  | 'exo-mechs'
  | 'supreme-calamitas';

export interface BossMeta {
  id: BossId;
  name: string;
  title: { ru: string; en: string };
  stage: BossStage;
  tier: number;
  requires: BossId[];
  /** If true, defeating ANY ONE of `requires` unlocks; otherwise ALL required. */
  requireAny?: boolean;
  maxHp: number;
  color: number;
  accentHex: string;
  bpm: number;
  rootMidi: number;
  rewards: {
    weapons: string[];
    accessories: string[];
  };
  archetype: { ru: string; en: string };
}

export const BOSS_ORDER: BossMeta[] = [
  {
    id: 'desert-scourge',
    name: 'Desert Scourge',
    title: { ru: 'Высохший Пожиратель', en: 'The Dried-Out Serpent' },
    stage: 'pre-hm',
    tier: 1,
    requires: [],
    maxHp: 4600,
    color: 0xe6b450,
    accentHex: '#e6b450',
    bpm: 132,
    rootMidi: 43,
    rewards: { weapons: ['scourge-fang'], accessories: ['vitale-core', 'desert-fang-charm'] },
    archetype: { ru: 'Червь · Песчаная буря', en: 'Worm · Sandstorm' },
  },
  {
    id: 'eye-of-cthulhu',
    name: 'Eye of Cthulhu',
    title: { ru: 'Багровое Око', en: 'The Crimson Gaze' },
    stage: 'pre-hm',
    tier: 2,
    requires: ['desert-scourge'],
    maxHp: 5800,
    color: 0xf43f5e,
    accentHex: '#f43f5e',
    bpm: 140,
    rootMidi: 45,
    rewards: { weapons: ['crimson-gaze'], accessories: ['crimson-aegis'] },
    archetype: { ru: 'Рывки · Слуги', en: 'Dashes · Servants' },
  },
  {
    id: 'skeletron',
    name: 'Skeletron',
    title: { ru: 'Проклятый Страж Темницы', en: 'Cursed Dungeon Warden' },
    stage: 'pre-hm',
    tier: 3,
    requires: ['eye-of-cthulhu'],
    maxHp: 8200,
    color: 0xcbd5e1,
    accentHex: '#cbd5e1',
    bpm: 138,
    rootMidi: 40,
    rewards: { weapons: ['ossuary-staff'], accessories: ['phantom-wings', 'alchemist-band'] },
    archetype: { ru: 'Составной · Теневое пламя', en: 'Multi-Part · Shadowflame' },
  },
  {
    id: 'wall-of-flesh',
    name: 'Wall of Flesh',
    title: { ru: 'Хранитель Преисподней', en: 'Guardian of the Underworld' },
    stage: 'pre-hm',
    tier: 4,
    requires: ['skeletron'],
    maxHp: 12000,
    color: 0xf97316,
    accentHex: '#f97316',
    bpm: 146,
    rootMidi: 38,
    rewards: { weapons: ['underworld-ripper'], accessories: ['obsidian-bulwark', 'hellfire-emblem'] },
    archetype: { ru: 'Движущаяся стена · Лучи', en: 'Moving Wall · Firebeams' },
  },
  {
    id: 'destroyer',
    name: 'The Destroyer',
    title: { ru: 'Механический Червь', en: 'Mechanical Serpent' },
    stage: 'hm',
    tier: 5,
    requires: ['wall-of-flesh'],
    maxHp: 19500,
    color: 0xef4444,
    accentHex: '#ef4444',
    bpm: 148,
    rootMidi: 41,
    rewards: { weapons: ['voltaic-lance'], accessories: ['lightning-greaves'] },
    archetype: { ru: 'Червь · Лазерные стены', en: 'Worm · Laser Walls' },
  },
  {
    id: 'twins',
    name: 'The Twins',
    title: { ru: 'Retinazer & Spazmatism', en: 'Retinazer & Spazmatism' },
    stage: 'hm',
    tier: 6,
    requires: ['wall-of-flesh'],
    maxHp: 18500,
    color: 0x4ade80,
    accentHex: '#4ade80',
    bpm: 152,
    rootMidi: 43,
    rewards: { weapons: ['optic-prism'], accessories: ['mech-thrusters'] },
    archetype: { ru: 'Синхронная пара', en: 'Synchronized Duo' },
  },
  {
    id: 'skeletron-prime',
    name: 'Skeletron Prime',
    title: { ru: 'Штурмовой Мех-Череп', en: 'Assault Mech-Skull' },
    stage: 'hm',
    tier: 7,
    requires: ['wall-of-flesh'],
    maxHp: 21000,
    color: 0x38bdf8,
    accentHex: '#38bdf8',
    bpm: 150,
    rootMidi: 42,
    rewards: { weapons: [], accessories: ['mech-stabilizer'] },
    archetype: { ru: 'Составной · 4 руки + Тесла', en: 'Multi-Part · 4 Arms + Tesla' },
  },
  {
    id: 'calamitas-clone',
    name: 'Calamitas Clone',
    title: { ru: 'Тень Бедствия', en: 'Shadow of Calamitas' },
    stage: 'hm',
    tier: 8,
    requires: ['destroyer', 'twins', 'skeletron-prime'],
    maxHp: 26000,
    color: 0xdc2626,
    accentHex: '#dc2626',
    bpm: 156,
    rootMidi: 40,
    rewards: { weapons: ['brimstone-covenant'], accessories: ['brimstone-sigil', 'adrenaline-capacitor'] },
    archetype: { ru: 'Bullet-Hell · Братья', en: 'Bullet-Hell · Brothers' },
  },
  {
    id: 'lunatic-cultist',
    name: 'Lunatic Cultist',
    title: { ru: 'Пророк Лунного Ритуала', en: 'Prophet of the Lunar Ritual' },
    stage: 'hm',
    tier: 9,
    requires: ['calamitas-clone'],
    maxHp: 32000,
    color: 0x60a5fa,
    accentHex: '#60a5fa',
    bpm: 154,
    rootMidi: 45,
    rewards: { weapons: [], accessories: ['lunar-focus'] },
    archetype: { ru: 'Кастер · Клоны · Ритуал', en: 'Caster · Clones · Ritual' },
  },
  {
    id: 'moon-lord',
    name: 'Moon Lord',
    title: { ru: 'Повелитель Бездны Космоса', en: 'Lord of the Phantasmal Void' },
    stage: 'hm',
    tier: 10,
    requires: ['lunatic-cultist'],
    maxHp: 44000,
    color: 0x2dd4bf,
    accentHex: '#2dd4bf',
    bpm: 148,
    rootMidi: 38,
    rewards: { weapons: ['lunar-cataclysm'], accessories: ['celestial-tracers'] },
    archetype: { ru: 'Составной · Phantasmal Лучи', en: 'Multi-Part · Phantasmal Beams' },
  },
  {
    id: 'providence',
    name: 'Providence',
    title: { ru: 'Нечестивая Богиня', en: 'The Profaned Goddess' },
    stage: 'post-ml',
    tier: 11,
    requires: ['moon-lord'],
    maxHp: 68000,
    color: 0xfbbf24,
    accentHex: '#fbbf24',
    bpm: 144,
    rootMidi: 46,
    rewards: { weapons: ['profaned-edge'], accessories: ['elysian-aegis-crest'] },
    archetype: { ru: '3 формы · Ритм-синхронизация', en: '3 Forms · Beat-Synced' },
  },
  {
    id: 'devourer-of-gods',
    name: 'Devourer of Gods',
    title: { ru: 'Пожиратель Богов', en: 'Cosmic Executioner' },
    stage: 'post-ml',
    tier: 12,
    requires: ['providence'],
    maxHp: 96000,
    color: 0xd946ef,
    accentHex: '#d946ef',
    bpm: 162,
    rootMidi: 43,
    rewards: { weapons: ['cosmic-rend'], accessories: ['dimensional-tread', 'cosmic-striders'] },
    archetype: { ru: 'Гигантский червь · Порталы · Лазерные сетки', en: 'Colossal Worm · Portals · Laser Grids' },
  },
  {
    id: 'yharon',
    name: 'Yharon',
    title: { ru: 'Дракон Джунглей', en: 'Dragon of Rebirth' },
    stage: 'post-ml',
    tier: 13,
    requires: ['devourer-of-gods'],
    maxHp: 125000,
    color: 0xfb923c,
    accentHex: '#fb923c',
    bpm: 168,
    rootMidi: 45,
    rewards: { weapons: ['auric-tempest'], accessories: ['auric-wings', 'auric-soul'] },
    archetype: { ru: '2 фазы · Возрождение · Огненные стены', en: '2 Phases · Rebirth · Fire Walls' },
  },
  {
    id: 'exo-mechs',
    name: 'Exo Mechs',
    title: { ru: 'Творения Дрейдона: Ares, Thanatos, Artemis & Apollo', en: 'Draedon Creations: Ares, Thanatos, Artemis & Apollo' },
    stage: 'post-ml',
    tier: 14,
    requires: ['yharon'],
    maxHp: 165000,
    color: 0x22d3ee,
    accentHex: '#22d3ee',
    bpm: 164,
    rootMidi: 40,
    rewards: { weapons: ['exo-oblivion'], accessories: ['draedon-heart'] },
    archetype: { ru: 'Выбор меха · Комбо-атаки', en: 'Mech Selection · Combo Attacks' },
  },
  {
    id: 'supreme-calamitas',
    name: 'Supreme Calamitas',
    title: { ru: 'Верховная Ведьма Серы', en: 'Supreme Witch, Calamitas' },
    stage: 'post-ml',
    tier: 15,
    requires: ['yharon'],
    maxHp: 175000,
    color: 0xf43f5e,
    accentHex: '#f43f5e',
    bpm: 158,
    rootMidi: 38,
    rewards: { weapons: ['cataclysm-grimoire'], accessories: ['calamity-heart'] },
    archetype: { ru: 'Коробка-арена · Sepulcher · Братья · Desperation', en: 'Box Arena · Sepulcher · Brothers · Desperation' },
  },
];

export const BOSS_MAP: Record<BossId, BossMeta> = Object.fromEntries(
  BOSS_ORDER.map((b) => [b.id, b]),
) as Record<BossId, BossMeta>;

export function isBossUnlocked(
  id: BossId,
  defeated: readonly BossId[],
  unlockAll = false,
): boolean {
  if (unlockAll) return true;
  const meta = BOSS_MAP[id];
  if (!meta) return false;
  if (meta.requires.length === 0) return true;
  if (meta.requireAny) {
    return meta.requires.some((req) => defeated.includes(req));
  }
  return meta.requires.every((req) => defeated.includes(req));
}
