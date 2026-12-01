import { ACCESSORIES, MAX_ACCESSORY_SLOTS, STARTER_ACCESSORY_IDS } from '../items/accessories';
import { STARTER_WEAPON_IDS } from '../items/weapons';
import type { Lang } from '../i18n';
import type { BossId } from './order';

export const SAVE_VERSION = 2;
const STORAGE_KEY = 'infernum_boss_rush_save_v1';

export interface BossStats {
  attempts: number;
  victories: number;
  bestTimeTicks: number | null;
  noHit: boolean;
}

export interface GameSettings {
  lang: Lang;
  sfxVolume: number;
  musicVolume: number;
  showHitbox: boolean;
  reducedFlashes: boolean;
  touchControls: 'auto' | 'on' | 'off';
  unlockAll: boolean;
}

export interface SaveData {
  version: number;
  defeated: BossId[];
  unlockedWeapons: string[];
  unlockedAccessories: string[];
  equippedWeapon: string;
  equippedAccessories: string[];
  stats: Partial<Record<BossId, BossStats>>;
  settings: GameSettings;
}

export function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    defeated: [],
    unlockedWeapons: [...STARTER_WEAPON_IDS],
    unlockedAccessories: [...STARTER_ACCESSORY_IDS],
    equippedWeapon: STARTER_WEAPON_IDS[1], // Cinder Carbine
    equippedAccessories: [...STARTER_ACCESSORY_IDS],
    stats: {},
    settings: {
      lang: 'ru',
      sfxVolume: 0.45,
      musicVolume: 0.25,
      showHitbox: true,
      reducedFlashes: false,
      touchControls: 'auto',
      unlockAll: false,
    },
  };
}

export function migrateSave(raw: unknown): SaveData {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<SaveData>;

  const unlockedWeapons = Array.from(
    new Set([...STARTER_WEAPON_IDS, ...(Array.isArray(r.unlockedWeapons) ? r.unlockedWeapons : [])]),
  );
  const unlockedAccessories = Array.from(
    new Set([
      ...STARTER_ACCESSORY_IDS,
      ...(Array.isArray(r.unlockedAccessories) ? r.unlockedAccessories : []),
    ]),
  ).filter((id) => Boolean(ACCESSORIES[id]));
  const equippedWeapon =
    typeof r.equippedWeapon === 'string' && unlockedWeapons.includes(r.equippedWeapon)
      ? r.equippedWeapon
      : def.equippedWeapon;
  const equippedAccessories = Array.isArray(r.equippedAccessories)
    ? r.equippedAccessories
        .filter((id) => unlockedAccessories.includes(id))
        .slice(0, MAX_ACCESSORY_SLOTS)
    : def.equippedAccessories;

  return {
    version: SAVE_VERSION,
    defeated: Array.isArray(r.defeated) ? (Array.from(new Set(r.defeated)) as BossId[]) : [],
    unlockedWeapons,
    unlockedAccessories,
    equippedWeapon,
    equippedAccessories,
    stats: r.stats && typeof r.stats === 'object' ? { ...r.stats } : {},
    settings: {
      ...def.settings,
      ...(r.settings && typeof r.settings === 'object' ? r.settings : {}),
    },
  };
}

export function loadSave(): SaveData {
  try {
    const str = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (!str) return createDefaultSave();
    return migrateSave(JSON.parse(str));
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    }
  } catch {
    // Ignore quota / privacy mode errors
  }
}

export function resetSave(): SaveData {
  const fresh = createDefaultSave();
  persistSave(fresh);
  return fresh;
}

export function recordAttempt(save: SaveData, bossId: BossId): void {
  const cur = save.stats[bossId] ?? { attempts: 0, victories: 0, bestTimeTicks: null, noHit: false };
  cur.attempts++;
  save.stats[bossId] = cur;
  persistSave(save);
}

export function recordVictory(
  save: SaveData,
  bossId: BossId,
  ticks: number,
  tookDamage: boolean,
  rewardWeapons: string[],
  rewardAccessories: string[],
): void {
  if (!save.defeated.includes(bossId)) {
    save.defeated.push(bossId);
  }
  for (const w of rewardWeapons) {
    if (!save.unlockedWeapons.includes(w)) save.unlockedWeapons.push(w);
  }
  for (const a of rewardAccessories) {
    if (!save.unlockedAccessories.includes(a)) save.unlockedAccessories.push(a);
  }
  const cur = save.stats[bossId] ?? { attempts: 1, victories: 0, bestTimeTicks: null, noHit: false };
  cur.victories++;
  if (cur.bestTimeTicks === null || ticks < cur.bestTimeTicks) {
    cur.bestTimeTicks = ticks;
  }
  if (!tookDamage) {
    cur.noHit = true;
  }
  save.stats[bossId] = cur;
  persistSave(save);
}
