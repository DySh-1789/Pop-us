import type { ExoStartChoice } from '../bosses/ExoMechs';
import type { InputManager } from '../core/input';
import { loc, setLang, t } from '../i18n';
import {
  ACCESSORIES,
  type AccessoryCategory,
  MAX_ACCESSORY_SLOTS,
} from '../items/accessories';
import { WEAPONS } from '../items/weapons';
import { BOSS_MAP, BOSS_ORDER, type BossId, type BossStage, isBossUnlocked } from '../progression/order';
import { persistSave, resetSave, type SaveData } from '../progression/save';
import type { FightWorld } from '../world/FightWorld';
import { TouchControls } from './TouchControls';

export interface UICallbacks {
  onStartBoss: (bossId: BossId, exoStart?: ExoStartChoice) => void;
  onRetry: () => void;
  onReturnHub: () => void;
  onTogglePause: () => void;
  onSettingsChanged: () => void;
  onJumpPhase: (phaseIdx: number) => void;
}

export function formatTicks(ticks: number): string {
  const sec = Math.floor(ticks / 60);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  const ds = Math.floor(((ticks % 60) / 60) * 10);
  return `${m}:${String(s).padStart(2, '0')}.${ds}`;
}

export class GameUI {
  private modal: 'none' | 'loadout' | 'settings' | 'exo-select' = 'none';
  private hudRefs: {
    hpFill: HTMLElement;
    hpText: HTMLElement;
    adrFill: HTMLElement;
    adrText: HTMLElement;
    rageFill: HTMLElement;
    rageText: HTMLElement;
    wingFill: HTMLElement;
    wingText: HTMLElement;
    bossFill: HTMLElement;
    bossText: HTMLElement;
    bossPhase: HTMLElement;
    banner: HTMLElement;
    debugPanel: HTMLElement;
    debugText: HTMLElement;
    touchLayer?: HTMLElement;
  } | null = null;

  constructor(
    private readonly root: HTMLElement,
    private save: SaveData,
    private readonly input: InputManager,
    private readonly cb: UICallbacks,
  ) {}

  setSave(save: SaveData): void {
    this.save = save;
  }

  renderHub(): void {
    this.hudRefs = null;
    this.root.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'hub-shell';

    // Header
    const header = document.createElement('header');
    header.className = 'hub-header';

    const brand = document.createElement('div');
    brand.className = 'hub-brand';
    const h1 = document.createElement('h1');
    h1.className = 'hub-title';
    h1.textContent = t('gameTitle');
    const sub = document.createElement('p');
    sub.className = 'hub-subtitle';
    sub.textContent = t('gameSubtitle');
    brand.append(h1, sub);

    const toolbar = document.createElement('div');
    toolbar.className = 'hub-toolbar';

    const diffTag = document.createElement('span');
    diffTag.className = 'infernum-tag';
    diffTag.textContent = t('infernumOnly');

    const langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.id = 'btn-lang-toggle';
    langBtn.textContent = this.save.settings.lang === 'ru' ? 'EN' : 'RU';
    langBtn.addEventListener('click', () => {
      const next = this.save.settings.lang === 'ru' ? 'en' : 'ru';
      this.save.settings.lang = next;
      setLang(next);
      persistSave(this.save);
      this.cb.onSettingsChanged();
      this.renderHub();
    });

    const loadoutBtn = document.createElement('button');
    loadoutBtn.type = 'button';
    loadoutBtn.id = 'btn-open-loadout';
    loadoutBtn.className = 'btn-gold';
    loadoutBtn.textContent = t('loadout');
    loadoutBtn.addEventListener('click', () => {
      this.modal = 'loadout';
      this.renderHub();
    });

    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.id = 'btn-open-settings';
    settingsBtn.textContent = t('settings');
    settingsBtn.addEventListener('click', () => {
      this.modal = 'settings';
      this.renderHub();
    });

    toolbar.append(diffTag, langBtn, loadoutBtn, settingsBtn);
    header.append(brand, toolbar);

    // Boss Progression Sections
    const main = document.createElement('main');
    main.className = 'hub-main';

    const stages: { key: BossStage; label: string }[] = [
      { key: 'pre-hm', label: t('stagePreHM') },
      { key: 'hm', label: t('stageHM') },
      { key: 'post-ml', label: t('stagePostML') },
    ];

    for (const st of stages) {
      const sec = document.createElement('section');
      sec.className = 'stage-section';
      const h2 = document.createElement('h2');
      h2.className = 'stage-heading';
      h2.textContent = st.label;
      sec.appendChild(h2);

      const grid = document.createElement('div');
      grid.className = 'boss-grid';

      for (const meta of BOSS_ORDER.filter((b) => b.stage === st.key)) {
        const unlocked = isBossUnlocked(meta.id, this.save.defeated, this.save.settings.unlockAll);
        const defeated = this.save.defeated.includes(meta.id);
        const stat = this.save.stats[meta.id];

        const card = document.createElement('article');
        card.className = `boss-card${unlocked ? '' : ' is-locked'}`;

        const top = document.createElement('div');
        top.className = 'boss-card-top';

        const nameWrap = document.createElement('div');
        nameWrap.className = 'boss-name-wrap';
        const swatch = document.createElement('span');
        swatch.className = 'boss-swatch';
        swatch.style.background = meta.accentHex;
        swatch.setAttribute('aria-hidden', 'true');

        const titleCol = document.createElement('div');
        const h3 = document.createElement('h3');
        h3.className = 'boss-name';
        h3.textContent = meta.name;
        const lore = document.createElement('div');
        lore.className = 'boss-lore';
        lore.textContent = loc(meta.title);
        titleCol.append(h3, lore);
        nameWrap.append(swatch, titleCol);

        const badges = document.createElement('div');
        badges.className = 'boss-badges';
        if (defeated) {
          const b1 = document.createElement('span');
          b1.className = 'badge badge-defeated';
          b1.textContent = t('defeated');
          badges.appendChild(b1);
        }
        if (stat?.noHit) {
          const b2 = document.createElement('span');
          b2.className = 'badge badge-nohit';
          b2.textContent = t('noHitBadge');
          badges.appendChild(b2);
        }
        top.append(nameWrap, badges);

        const metaRow = document.createElement('div');
        metaRow.className = 'boss-meta-row';
        const arch = document.createElement('span');
        arch.textContent = loc(meta.archetype);
        const hpLabel = document.createElement('span');
        hpLabel.textContent = `${meta.maxHp.toLocaleString()} HP`;
        metaRow.append(arch, hpLabel);

        const actions = document.createElement('div');
        actions.className = 'boss-card-actions';

        const statsStr = document.createElement('span');
        statsStr.className = 'boss-meta-row';
        if (stat && stat.attempts > 0) {
          const best = stat.bestTimeTicks !== null ? ` · ${formatTicks(stat.bestTimeTicks)}` : '';
          statsStr.textContent = `${t('attempts')}: ${stat.attempts}${best}`;
        }

        const fightBtn = document.createElement('button');
        fightBtn.type = 'button';
        fightBtn.id = `btn-fight-${meta.id}`;
        fightBtn.className = unlocked ? 'btn-primary' : '';
        fightBtn.disabled = !unlocked;
        fightBtn.textContent = unlocked ? t('fight') : t('locked');
        fightBtn.addEventListener('click', () => {
          if (meta.id === 'exo-mechs') {
            this.modal = 'exo-select';
            this.renderHub();
          } else {
            this.cb.onStartBoss(meta.id);
          }
        });

        actions.append(statsStr, fightBtn);
        card.append(top, metaRow, actions);
        grid.appendChild(card);
      }

      sec.appendChild(grid);
      main.appendChild(sec);
    }

    // Footer with controls & fan disclaimer
    const footer = document.createElement('footer');
    footer.className = 'hub-footer';
    const ctrl = document.createElement('div');
    ctrl.className = 'controls-line';
    ctrl.textContent = t('controlsHint');
    const disc = document.createElement('p');
    disc.style.margin = '0';
    disc.textContent = t('disclaimer');
    footer.append(ctrl, disc);

    shell.append(header, main, footer);
    this.root.appendChild(shell);

    if (this.modal === 'loadout') this.renderLoadoutModal();
    else if (this.modal === 'settings') this.renderSettingsModal();
    else if (this.modal === 'exo-select') this.renderExoSelectModal();
  }

  private renderLoadoutModal(): void {
    const backdrop = this.createModalBackdrop(() => {
      this.modal = 'none';
      this.renderHub();
    });
    const card = document.createElement('div');
    card.className = 'modal-card';

    const hdr = document.createElement('div');
    hdr.className = 'modal-header';
    const h2 = document.createElement('h2');
    h2.textContent = t('loadout');
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = t('close');
    closeBtn.addEventListener('click', () => {
      this.modal = 'none';
      this.renderHub();
    });
    hdr.append(h2, closeBtn);

    const wTitle = document.createElement('h3');
    wTitle.textContent = t('weapons');
    const wGrid = document.createElement('div');
    wGrid.className = 'loadout-grid';

    for (const id of this.save.unlockedWeapons) {
      const w = WEAPONS[id];
      if (!w) continue;
      const isEq = this.save.equippedWeapon === id;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `item-card${isEq ? ' is-equipped' : ''}`;
      item.innerHTML = `
        <span class="item-name">${loc(w.name)}</span>
        <span class="item-stats">${t(
          w.weaponClass === 'melee'
            ? 'weaponClassMelee'
            : w.weaponClass === 'ranged'
              ? 'weaponClassRanged'
              : w.weaponClass === 'magic'
                ? 'weaponClassMagic'
                : 'weaponClassSummon',
        )} · ${t('damage')} ${w.damage}×${w.count}</span>
        <p class="item-desc">${loc(w.desc)}</p>
      `;
      item.addEventListener('click', () => {
        this.save.equippedWeapon = id;
        persistSave(this.save);
        this.renderHub();
      });
      wGrid.appendChild(item);
    }

    const aTitle = document.createElement('h3');
    aTitle.textContent = `${t('accessories')} (${this.save.equippedAccessories.length}/${MAX_ACCESSORY_SLOTS})`;

    const hasShield = this.save.equippedAccessories.some((id) => ACCESSORIES[id]?.enablesDash);
    const hasWings = this.save.equippedAccessories.some((id) => ACCESSORIES[id]?.enablesFlight);
    const warnings = document.createElement('div');
    warnings.className = 'loadout-warnings';
    if (!hasShield) {
      const chip = document.createElement('span');
      chip.className = 'loadout-warn-chip';
      chip.textContent = `⚠ ${t('noShieldHint')}`;
      warnings.appendChild(chip);
    }
    if (!hasWings) {
      const chip = document.createElement('span');
      chip.className = 'loadout-warn-chip';
      chip.textContent = `⚠ ${t('noWingsHint')}`;
      warnings.appendChild(chip);
    }

    const catOrder: Record<AccessoryCategory, number> = {
      shield: 0,
      wings: 1,
      boots: 2,
      offense: 3,
      defense: 4,
      utility: 5,
    };
    const catLabel = (c: AccessoryCategory): string => {
      switch (c) {
        case 'shield':
          return t('accCatShield');
        case 'wings':
          return t('accCatWings');
        case 'boots':
          return t('accCatBoots');
        case 'offense':
          return t('accCatOffense');
        case 'defense':
          return t('accCatDefense');
        case 'utility':
          return t('accCatUtility');
      }
    };

    const sortedAccs = [...this.save.unlockedAccessories]
      .filter((id) => Boolean(ACCESSORIES[id]))
      .sort((aId, bId) => {
        const a = ACCESSORIES[aId];
        const b = ACCESSORIES[bId];
        return catOrder[a.category] - catOrder[b.category] || a.tier - b.tier;
      });

    const aGrid = document.createElement('div');
    aGrid.className = 'loadout-grid';

    for (const id of sortedAccs) {
      const a = ACCESSORIES[id];
      const isEq = this.save.equippedAccessories.includes(id);
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `item-card${isEq ? ' is-equipped' : ''}`;
      const catCls =
        a.category === 'shield'
          ? 'item-cat item-cat-shield'
          : a.category === 'wings'
            ? 'item-cat item-cat-wings'
            : 'item-cat';
      item.innerHTML = `
        <span class="item-top-row">
          <span class="item-name">${loc(a.name)}</span>
          <span class="${catCls}">${catLabel(a.category)}</span>
        </span>
        <p class="item-desc">${loc(a.desc)}</p>
      `;
      item.addEventListener('click', () => {
        if (isEq) {
          this.save.equippedAccessories = this.save.equippedAccessories.filter((x) => x !== id);
        } else if (this.save.equippedAccessories.length < MAX_ACCESSORY_SLOTS) {
          this.save.equippedAccessories.push(id);
        }
        persistSave(this.save);
        this.renderHub();
      });
      aGrid.appendChild(item);
    }

    card.append(hdr, wTitle, wGrid, aTitle);
    if (warnings.childElementCount > 0) card.appendChild(warnings);
    card.appendChild(aGrid);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }

  private renderSettingsModal(): void {
    const backdrop = this.createModalBackdrop(() => {
      this.modal = 'none';
      this.renderHub();
    });
    const card = document.createElement('div');
    card.className = 'modal-card';

    const hdr = document.createElement('div');
    hdr.className = 'modal-header';
    const h2 = document.createElement('h2');
    h2.textContent = t('settings');
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = t('close');
    closeBtn.addEventListener('click', () => {
      this.modal = 'none';
      this.renderHub();
    });
    hdr.append(h2, closeBtn);
    card.appendChild(hdr);

    const addRange = (labelText: string, val: number, onChange: (v: number) => void) => {
      const row = document.createElement('div');
      row.className = 'settings-row';
      const span = document.createElement('span');
      span.textContent = labelText;
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.min = '0';
      inp.max = '1';
      inp.step = '0.05';
      inp.value = String(val);
      inp.addEventListener('input', () => {
        onChange(Number(inp.value));
        persistSave(this.save);
        this.cb.onSettingsChanged();
      });
      row.append(span, inp);
      card.appendChild(row);
    };

    const addCheck = (labelText: string, checked: boolean, onChange: (v: boolean) => void) => {
      const row = document.createElement('div');
      row.className = 'settings-row';
      const lbl = document.createElement('label');
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = checked;
      inp.addEventListener('change', () => {
        onChange(inp.checked);
        persistSave(this.save);
        this.cb.onSettingsChanged();
      });
      lbl.append(inp, document.createTextNode(labelText));
      row.appendChild(lbl);
      card.appendChild(row);
    };

    addRange(t('settingsAudio'), this.save.settings.sfxVolume, (v) => {
      this.save.settings.sfxVolume = v;
    });
    addRange(t('settingsMusic'), this.save.settings.musicVolume, (v) => {
      this.save.settings.musicVolume = v;
    });
    addCheck(t('settingsShowHitbox'), this.save.settings.showHitbox, (v) => {
      this.save.settings.showHitbox = v;
    });
    addCheck(t('settingsReducedFlashes'), this.save.settings.reducedFlashes, (v) => {
      this.save.settings.reducedFlashes = v;
    });
    addCheck(t('settingsUnlockAll'), this.save.settings.unlockAll, (v) => {
      this.save.settings.unlockAll = v;
      if (v) {
        // Also unlock all gear in sandbox mode so player can test endgame bosses fairly
        this.save.unlockedWeapons = Object.keys(WEAPONS);
        this.save.unlockedAccessories = Object.keys(ACCESSORIES);
      }
      this.renderHub();
    });

    // Touch controls mode selector
    const touchRow = document.createElement('div');
    touchRow.className = 'settings-row';
    const touchLbl = document.createElement('span');
    touchLbl.textContent = t('settingsTouchControls');
    const sel = document.createElement('select');
    for (const [val, text] of [
      ['auto', t('settingsTouchAuto')],
      ['on', t('settingsTouchOn')],
      ['off', t('settingsTouchOff')],
    ] as const) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = text;
      if (this.save.settings.touchControls === val) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener('change', () => {
      this.save.settings.touchControls = sel.value as 'auto' | 'on' | 'off';
      persistSave(this.save);
      this.cb.onSettingsChanged();
    });
    touchRow.append(touchLbl, sel);
    card.appendChild(touchRow);

    // Reset button
    const actions = document.createElement('div');
    actions.className = 'modal-actions';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.textContent = t('settingsResetSave');
    resetBtn.addEventListener('click', () => {
      if (window.confirm(t('settingsResetConfirm'))) {
        this.save = resetSave();
        setLang(this.save.settings.lang);
        this.cb.onSettingsChanged();
        this.modal = 'none';
        this.renderHub();
      }
    });
    actions.appendChild(resetBtn);
    card.appendChild(actions);

    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }

  private renderExoSelectModal(): void {
    const backdrop = this.createModalBackdrop(() => {
      this.modal = 'none';
      this.renderHub();
    });
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.innerHTML = `
      <div class="modal-header">
        <h2>${t('exoChooseTitle')}</h2>
      </div>
      <p style="margin:0;color:var(--text-muted)">${t('exoChooseDesc')}</p>
    `;
    const grid = document.createElement('div');
    grid.className = 'loadout-grid';
    const choices: { key: ExoStartChoice; label: string }[] = [
      { key: 'ares', label: t('exoAres') },
      { key: 'thanatos', label: t('exoThanatos') },
      { key: 'twins', label: t('exoTwins') },
    ];
    for (const c of choices) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-primary';
      b.textContent = c.label;
      b.addEventListener('click', () => {
        this.modal = 'none';
        this.cb.onStartBoss('exo-mechs', c.key);
      });
      grid.appendChild(b);
    }
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = t('back');
    cancel.addEventListener('click', () => {
      this.modal = 'none';
      this.renderHub();
    });
    const actions = document.createElement('div');
    actions.className = 'modal-actions';
    actions.appendChild(cancel);
    card.append(grid, actions);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }

  mountFightHUD(world: FightWorld): void {
    this.root.innerHTML = '';

    const hud = document.createElement('div');
    hud.className = 'hud-layer';

    const top = document.createElement('div');
    top.className = 'hud-top';

    // Left: player bars
    const pBars = document.createElement('div');
    pBars.className = 'player-bars';

    const mkBar = (label: string, cls: string) => {
      const row = document.createElement('div');
      row.className = 'stat-bar-row';
      const lbl = document.createElement('div');
      lbl.className = 'stat-bar-label';
      const left = document.createElement('span');
      left.textContent = label;
      const right = document.createElement('span');
      lbl.append(left, right);
      const track = document.createElement('div');
      track.className = 'bar-track';
      const fill = document.createElement('div');
      fill.className = `bar-fill ${cls}`;
      track.appendChild(fill);
      row.append(lbl, track);
      pBars.appendChild(row);
      return { fill, text: right };
    };

    const hp = mkBar(t('hp'), 'bar-hp');
    const adr = mkBar(`${t('adrenaline')} (Q)`, 'bar-adr');
    const rage = mkBar(`${t('rage')} (E)`, 'bar-rage');
    const wing = mkBar(t('wings'), 'bar-wing');

    // Center: Boss HP bar with phase thresholds
    const bossWrap = document.createElement('div');
    bossWrap.className = 'boss-bar-wrap';
    const bossHdr = document.createElement('div');
    bossHdr.className = 'boss-bar-header';
    const bossName = document.createElement('span');
    bossName.className = 'boss-bar-name';
    bossName.textContent = world.boss.name;
    const bossPhase = document.createElement('span');
    bossPhase.className = 'boss-bar-phase';
    const bossText = document.createElement('span');
    bossText.className = 'boss-bar-phase';
    bossHdr.append(bossName, bossPhase, bossText);

    const bossTrack = document.createElement('div');
    bossTrack.className = 'boss-track';
    const bossFill = document.createElement('div');
    bossFill.className = 'boss-fill';
    bossFill.style.background = `linear-gradient(90deg, ${BOSS_MAP[world.bossId].accentHex}, #f8fafc)`;
    bossTrack.appendChild(bossFill);

    // Phase threshold markers
    for (let i = 1; i < world.boss.phases.length; i++) {
      const mark = document.createElement('div');
      mark.className = 'phase-tick';
      mark.style.left = `${world.boss.phases[i].lifeRatio * 100}%`;
      bossTrack.appendChild(mark);
    }

    bossWrap.append(bossHdr, bossTrack);

    // Right: Pause & Retry buttons
    const rightBtns = document.createElement('div');
    rightBtns.className = 'hud-top-actions';
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.textContent = 'R';
    retryBtn.setAttribute('aria-label', t('restart'));
    retryBtn.addEventListener('click', () => this.cb.onRetry());

    const pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.textContent = 'II';
    pauseBtn.setAttribute('aria-label', t('paused'));
    pauseBtn.addEventListener('click', () => this.cb.onTogglePause());
    rightBtns.append(retryBtn, pauseBtn);

    top.append(pBars, bossWrap, rightBtns);
    hud.appendChild(top);

    // Dramatic center banner (boss entrance / phase quote)
    const banner = document.createElement('div');
    banner.className = 'fight-banner';
    banner.style.display = 'none';
    hud.appendChild(banner);

    // F3 Debug overlay
    const debugPanel = document.createElement('div');
    debugPanel.className = 'debug-panel';
    debugPanel.style.display = 'none';
    const debugText = document.createElement('div');
    const phaseBtns = document.createElement('div');
    phaseBtns.className = 'debug-phase-btns';
    for (let i = 0; i < world.boss.phases.length; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `P${i + 1}`;
      b.addEventListener('click', () => this.cb.onJumpPhase(i));
      phaseBtns.appendChild(b);
    }
    debugPanel.append(debugText, phaseBtns);
    hud.appendChild(debugPanel);

    this.root.appendChild(hud);

    // Touch controls overlay
    let touchLayer: HTMLElement | undefined;
    const showTouch =
      this.save.settings.touchControls === 'on' ||
      (this.save.settings.touchControls === 'auto' && this.input.state.touchMode);
    if (showTouch) {
      const tc = new TouchControls(this.input, {
        canDash: world.player.stats.canDash,
        canFly: world.player.stats.canFly,
      });
      touchLayer = tc.root;
      this.root.appendChild(touchLayer);
    }

    this.hudRefs = {
      hpFill: hp.fill,
      hpText: hp.text,
      adrFill: adr.fill,
      adrText: adr.text,
      rageFill: rage.fill,
      rageText: rage.text,
      wingFill: wing.fill,
      wingText: wing.text,
      bossFill,
      bossText,
      bossPhase,
      banner,
      debugPanel,
      debugText,
      touchLayer,
    };
  }

  updateFightHUD(world: FightWorld, fps: number, frameMs: number, debugOpen: boolean): void {
    const r = this.hudRefs;
    if (!r) return;
    const p = world.player;
    r.hpFill.style.width = `${(p.hp / p.maxHp) * 100}%`;
    r.hpText.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;

    r.adrFill.style.width = `${p.adrenaline}%`;
    r.adrFill.classList.toggle('bar-ready', p.adrenaline >= 99.5 || p.adrenalineActiveTicks > 0);
    r.adrText.textContent = p.adrenaline >= 99.5 ? t('ready') : `${Math.floor(p.adrenaline)}%`;

    r.rageFill.style.width = `${p.rage}%`;
    r.rageFill.classList.toggle('bar-ready', p.rage >= 99.5 || p.rageActiveTicks > 0);
    r.rageText.textContent = p.rage >= 99.5 ? t('ready') : `${Math.floor(p.rage)}%`;

    const wingPct = p.stats.canFly && p.wingMaxTicks > 0 ? (p.wingTicks / p.wingMaxTicks) * 100 : 0;
    r.wingFill.style.width = `${wingPct}%`;
    const potionStr =
      p.healCooldown === 0 ? `${t('healPotion')}: ${t('ready')}` : `${t('healPotion')}: ${Math.ceil(p.healCooldown / 60)}s`;
    const dashStr = !p.stats.canDash
      ? t('noShieldShort')
      : p.dashCooldown === 0
        ? `${t('dashLabel')}: ${t('ready')}`
        : `${t('dashLabel')}: ${(p.dashCooldown / 60).toFixed(1)}s`;
    r.wingText.textContent = p.stats.canFly
      ? `${dashStr} · ${potionStr}`
      : `${t('noWingsBar')} · ${dashStr}`;

    const pct = Math.max(0, Math.min(100, (world.boss.hp / world.boss.maxHp) * 100));
    r.bossFill.style.width = `${pct}%`;
    r.bossText.textContent = `${Math.ceil(world.boss.hp).toLocaleString()} (${pct.toFixed(1)}%)`;
    r.bossPhase.textContent = world.boss.inDesperation
      ? t('desperation')
      : `${t('phase')} ${world.boss.phase + 1}/${world.boss.phases.length}`;

    if (world.bannerText) {
      r.banner.style.display = 'block';
      r.banner.style.color = world.bannerColor;
      r.banner.textContent = world.bannerText;
    } else {
      r.banner.style.display = 'none';
    }

    r.debugPanel.style.display = debugOpen ? 'flex' : 'none';
    if (debugOpen) {
      r.debugText.textContent =
        `FPS:${fps} (${frameMs.toFixed(1)}ms) | Proj:${world.projs.count} | Beams:${world.telegraphs.beams.length} | Atk:${world.boss.attack} (${world.boss.timer})`;
    }
  }

  showPauseModal(): void {
    this.clearOverlayModals();
    const backdrop = this.createModalBackdrop(() => this.cb.onTogglePause());
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.style.maxInlineSize = '420px';
    card.innerHTML = `<div class="modal-header"><h2>${t('paused')}</h2></div>`;
    const actions = document.createElement('div');
    actions.className = 'modal-actions';

    const res = document.createElement('button');
    res.type = 'button';
    res.className = 'btn-primary';
    res.textContent = t('resume');
    res.addEventListener('click', () => this.cb.onTogglePause());

    const ret = document.createElement('button');
    ret.type = 'button';
    ret.textContent = t('restart');
    ret.addEventListener('click', () => this.cb.onRetry());

    const hub = document.createElement('button');
    hub.type = 'button';
    hub.textContent = t('toHub');
    hub.addEventListener('click', () => this.cb.onReturnHub());

    actions.append(hub, ret, res);
    card.appendChild(actions);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }

  showResultModal(world: FightWorld, unlockedRewardNames: string[]): void {
    this.clearOverlayModals();
    const victory = world.outcome === 'victory';
    const stat = this.save.stats[world.bossId];
    const backdrop = this.createModalBackdrop(() => {});
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.style.maxInlineSize = '520px';

    const titleColor = victory ? '#5eead4' : '#fb7185';
    const remPct = ((world.boss.hp / world.boss.maxHp) * 100).toFixed(1);

    card.innerHTML = `
      <div class="modal-header">
        <h2 style="color:${titleColor}">${victory ? t('victory') : t('defeat')} — ${world.boss.name}</h2>
      </div>
      <div class="result-stats">
        <div class="result-stat-box">
          <span class="result-stat-label">${t('attemptNum')}</span>
          <span class="result-stat-val">#${stat?.attempts ?? 1}</span>
        </div>
        <div class="result-stat-box">
          <span class="result-stat-label">${t('timeSpent')}</span>
          <span class="result-stat-val">${formatTicks(world.tickCount)}</span>
        </div>
        ${
          victory
            ? `<div class="result-stat-box">
                 <span class="result-stat-label">${t('noHitBadge')}</span>
                 <span class="result-stat-val">${world.player.tookDamage ? '—' : '★ NO-HIT'}</span>
               </div>`
            : `<div class="result-stat-box">
                 <span class="result-stat-label">${t('bossRemaining')}</span>
                 <span class="result-stat-val">${remPct}%</span>
               </div>`
        }
      </div>
    `;

    if (victory && unlockedRewardNames.length > 0) {
      const rew = document.createElement('div');
      rew.className = 'result-stat-box';
      rew.innerHTML = `
        <span class="result-stat-label">${t('rewardsUnlocked')}</span>
        <span class="result-stat-val" style="font-size:0.9rem;color:#fbbf24">${unlockedRewardNames.join(' · ')}</span>
      `;
      card.appendChild(rew);
    }

    const actions = document.createElement('div');
    actions.className = 'modal-actions';

    const hubBtn = document.createElement('button');
    hubBtn.type = 'button';
    hubBtn.className = victory ? 'btn-gold' : '';
    hubBtn.textContent = t('toHub');
    hubBtn.addEventListener('click', () => this.cb.onReturnHub());

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn-primary';
    retryBtn.textContent = t('restart');
    retryBtn.addEventListener('click', () => this.cb.onRetry());

    actions.append(hubBtn, retryBtn);
    card.appendChild(actions);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }

  clearOverlayModals(): void {
    this.root.querySelectorAll('.modal-backdrop').forEach((el) => el.remove());
  }

  private createModalBackdrop(onOutsideClick: () => void): HTMLDivElement {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) onOutsideClick();
    });
    return backdrop;
  }
}
