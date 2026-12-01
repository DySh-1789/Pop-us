import type { BossId } from '../progression/order';
import { CalamitasCloneBoss } from './CalamitasClone';
import { DesertScourgeBoss } from './DesertScourge';
import { DestroyerBoss } from './Destroyer';
import { DevourerOfGodsBoss } from './DevourerOfGods';
import { ExoMechsBoss, type ExoStartChoice } from './ExoMechs';
import { EyeOfCthulhuBoss } from './EyeOfCthulhu';
import type { Boss } from './framework/Boss';
import { LunaticCultistBoss } from './LunaticCultist';
import { MoonLordBoss } from './MoonLord';
import { ProvidenceBoss } from './Providence';
import { SkeletronBoss } from './Skeletron';
import { SkeletronPrimeBoss } from './SkeletronPrime';
import { SupremeCalamitasBoss } from './SupremeCalamitas';
import { TwinsBoss } from './Twins';
import { WallOfFleshBoss } from './WallOfFlesh';
import { YharonBoss } from './Yharon';

export interface CreateBossOptions {
  exoStart?: ExoStartChoice;
}

export function createBoss(id: BossId, opts?: CreateBossOptions): Boss {
  switch (id) {
    case 'desert-scourge':
      return new DesertScourgeBoss();
    case 'eye-of-cthulhu':
      return new EyeOfCthulhuBoss();
    case 'skeletron':
      return new SkeletronBoss();
    case 'wall-of-flesh':
      return new WallOfFleshBoss();
    case 'destroyer':
      return new DestroyerBoss();
    case 'twins':
      return new TwinsBoss();
    case 'skeletron-prime':
      return new SkeletronPrimeBoss();
    case 'calamitas-clone':
      return new CalamitasCloneBoss();
    case 'lunatic-cultist':
      return new LunaticCultistBoss();
    case 'moon-lord':
      return new MoonLordBoss();
    case 'providence':
      return new ProvidenceBoss();
    case 'devourer-of-gods':
      return new DevourerOfGodsBoss();
    case 'yharon':
      return new YharonBoss();
    case 'exo-mechs':
      return new ExoMechsBoss(opts?.exoStart ?? 'ares');
    case 'supreme-calamitas':
      return new SupremeCalamitasBoss();
  }
}
