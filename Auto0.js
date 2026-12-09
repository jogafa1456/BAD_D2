(() => {
  try {
    const W = window, D = document;
    const getMount = () => D.fullscreenElement || D.body || D.documentElement;

    const old = D.getElementById('ac-wrap');
    if (old) {
      const m = getMount();
      if (m && old.parentNode !== m) m.appendChild(old);
      old.style.display = old.style.display === 'none' ? 'block' : 'none';
      if (old.style.display !== 'none') W.__acClamp?.();
      W.__acTryResume?.();
      return;
    }
    D.getElementById('d2safe-wrap')?.remove();
    D.getElementById('d2-speed-panel')?.remove();
    ['d2-shinra-mode-btn', 'd2-shinra-anchor-btn', 'd2-shinra-tensei-btn'].forEach(id => D.getElementById(id)?.remove());

    const skip = new Set([
      'window','document','self','top','parent','frames','location','navigator',
      'localStorage','sessionStorage','indexedDB','caches','crypto','performance',
      'history','screen','console','styleMedia','visualViewport','speechSynthesis','cookieStore'
    ]);

    const findGame = (o, d = 0, seen = new Set()) => {
      if (!o || typeof o !== 'object' || d > 5 || seen.has(o)) return null;
      try {
        if ((o.window === o && d > 0) || typeof o.nodeType === 'number' || o instanceof ArrayBuffer || ArrayBuffer.isView(o)) return null;
      } catch (e) { return null; }
      seen.add(o);
      try {
        if (typeof o.redPortals === 'function' && 'world' in o && 'state' in o) return o;
      } catch (e) { return null; }
      let ks;
      try { ks = Object.keys(o); } catch (e) { return null; }
      if (Array.isArray(o) && ks.length > 120) return null;
      for (let i = 0; i < ks.length; i++) {
        const k = ks[i];
        if (skip.has(k)) continue;
        try {
          const v = o[k];
          if (v && typeof v === 'object') {
            const r = findGame(v, d + 1, seen);
            if (r) return r;
          }
        } catch (e) {}
      }
      return null;
    };

    const G = () => {
      try {
        if (W.__g && typeof W.__g.redPortals === 'function' && W.__g.world) return W.__g;
        const f = findGame(W);
        if (f) W.__g = f;
        return f;
      } catch (e) { return null; }
    };

    let g = G();

    const slotMeta = {
      sc: { label: '小型護身符 (藍)', t: 'charm', re: /small|小型/i, r: 'magic' },
      gc: { label: '大型護身符 (藍)', t: 'charm', re: /grand|大型/i, r: 'magic' },
      jewel_m: { label: '魔法珠寶 (藍)', t: 'jewel', r: 'magic' },
      jewel: { label: '稀有珠寶 (黃)', t: 'jewel', r: 'rare' },
      helm: { label: '頭環 / 頭盔 (黃)', t: 'head', r: 'rare' },
      amulet: { label: '項鍊 (黃)', t: 'amulet', r: 'rare' },
      ring: { label: '戒指 (黃)', t: 'ring', r: 'rare' },
      boots: { label: '鞋子 (黃)', t: 'boots', r: 'rare' },
      gloves: { label: '手套 (黃)', t: 'gloves', r: 'rare' },
      belt: { label: '腰帶 (黃)', t: 'belt', r: 'rare' }
    };

    const CFG_KEY = 'ac_cfg_v7_1';
    const defCfg = {
      running: false,
      lowPower: true,
      antiPause: true,
      autoChest: true,
      balanceKeys: true,
      stopOnFullInv: false,
      specialState: { cow: -1, torch: 1 },
      mode: 'highest',
      replayFloor: 4,
      scale: 1,
      dim: false,
      fabPos: { left: 12, top: 12 },
      lootOn: true,
      gearMode: 'all',
      nameKws: [],
      filterGroups: [],
      shinraAuto: false,
      shinraMode: 'wave',
      shinraAnchorDist: 200,
      shinraRingRadius: 135,
      shinraWaveBatch: 15,
      overlordOn: false,
      overlordSpeed: 2.0,
      overlordPlayHours: 2,
      overlordPlayMins: 0,
      overlordRestMins: 30
    };

    let saved = null;
    try {
      saved = JSON.parse(
        localStorage.getItem(CFG_KEY) ||
        localStorage.getItem('ac_cfg_v7') ||
        localStorage.getItem('ac_cfg_v6') ||
        localStorage.getItem('ac_cfg_v5') ||
        localStorage.getItem('ac_cfg_v2') ||
        'null'
      );
    } catch (e) {}

    const normGroup = grp => {
      if (!grp || typeof grp !== 'object' || !slotMeta[grp.slot]) return null;
      const rules = Array.isArray(grp.rules)
        ? grp.rules
            .filter(r => r && r.stat)
            .map(r => ({ stat: String(r.stat), min: Math.max(1, Number(r.min) || 1) }))
        : [];
      if (!rules.length) return null;
      const match = ['all', 'any', '2', '3'].includes(grp.match) ? grp.match : 'all';
      return {
        slot: grp.slot,
        cls: String(grp.cls || 'barbarian'),
        match,
        rules
      };
    };

    let initGroups = Array.isArray(saved?.filterGroups)
      ? saved.filterGroups.map(normGroup).filter(Boolean).slice(0, 5)
      : [];

    if (!Array.isArray(saved?.filterGroups) && saved?.builder) {
      const legacyRules = [
        ...Object.entries(saved.builder.pre || {}),
        ...Object.entries(saved.builder.suf || {})
      ].map(([stat, min]) => ({ stat, min: Math.max(1, Number(min) || 1) }));
      if (legacyRules.length && slotMeta[saved.builder.slot]) {
        initGroups = [{
          slot: saved.builder.slot,
          cls: String(saved.builder.cls || 'barbarian'),
          match: ['all', 'any', '2', '3'].includes(saved.builder.match) ? saved.builder.match : 'all',
          rules: legacyRules
        }];
      }
    }

    const rawFabPos = (saved?.fabPos && typeof saved.fabPos.left === 'number' && typeof saved.fabPos.top === 'number')
      ? saved.fabPos
      : (saved?.pos && typeof saved.pos.left === 'number' && typeof saved.pos.top === 'number')
        ? saved.pos
        : defCfg.fabPos;

    let legacyShinraAuto = false;
    let legacyShinraMode = 'wave';
    try {
      legacyShinraAuto = localStorage.getItem('d2ed:神羅天征Auto') === '1';
      const lm = localStorage.getItem('d2ed:神羅天征Mode');
      if (lm === 'anchor' || lm === 'ring' || lm === 'wave') legacyShinraMode = lm;
    } catch (e) {}

    // 特殊關卡僅保留 1 (✓ 優先) 與 -1 (✗ 跳過)，若舊版為 0 則正規化為 -1
    const normSpecial = sp => {
      const base = { cow: -1, torch: 1 };
      if (!sp || typeof sp !== 'object') return base;
      const cowV = Number(sp.cow);
      if (cowV === 1 || cowV === -1) base.cow = cowV;
      else if (cowV === 0) base.cow = -1;

      if (sp.torch !== undefined) {
        const tv = Number(sp.torch);
        if (tv === 1 || tv === -1) base.torch = tv;
        else if (tv === 0) base.torch = 1;
      } else if (sp.tristram !== undefined || sp.uberBoss !== undefined) {
        const legacyVals = [sp.tristram, sp.uberBoss].map(Number).filter(v => v === -1 || v === 0 || v === 1);
        if (legacyVals.includes(1)) base.torch = 1;
        else if (legacyVals.includes(-1)) base.torch = -1;
        else base.torch = 1;
      }
      return base;
    };

    const rawScale = Number(saved?.scale);
    const initScale = Number.isFinite(rawScale) ? Math.max(0.75, Math.min(1.35, +rawScale.toFixed(2))) : 1;

    const clampSpeed = v => {
      const n = Number(v);
      if (!Number.isFinite(n)) return 1.0;
      return Math.min(3.0, Math.max(1.0, Math.round(n * 100) / 100));
    };

    const cfg = {
      ...defCfg,
      ...(saved && typeof saved === 'object' ? saved : {}),
      running: false,
      autoChest: saved?.autoChest !== false,
      balanceKeys: saved?.balanceKeys !== false,
      stopOnFullInv: Boolean(saved?.stopOnFullInv),
      specialState: normSpecial(saved?.specialState),
      scale: initScale,
      fabPos: { left: rawFabPos.left, top: rawFabPos.top },
      gearMode: ['all', 'usr', 'filter'].includes(saved?.gearMode) ? saved.gearMode : 'all',
      nameKws: Array.isArray(saved?.nameKws) ? saved.nameKws.slice(0, 5).map(s => String(s).trim()).filter(Boolean) : [],
      filterGroups: initGroups,
      shinraAuto: typeof saved?.shinraAuto === 'boolean' ? saved.shinraAuto : legacyShinraAuto,
      shinraMode: ['anchor', 'ring', 'wave'].includes(saved?.shinraMode) ? saved.shinraMode : legacyShinraMode,
      shinraAnchorDist: Math.max(0, Math.round((Number(saved?.shinraAnchorDist ?? 200) || 0) / 50) * 50),
      shinraRingRadius: Math.max(50, Math.round((Number(saved?.shinraRingRadius ?? 135) || 135))),
      shinraWaveBatch: Math.max(5, Math.round((Number(saved?.shinraWaveBatch ?? 15) || 15) / 5) * 5),
      overlordOn: Boolean(saved?.overlordOn),
      overlordSpeed: clampSpeed(saved?.overlordSpeed ?? 2.0),
      overlordPlayHours: Math.max(0, Math.min(999, parseInt(saved?.overlordPlayHours ?? 2, 10) || 0)),
      overlordPlayMins: Math.max(0, Math.min(59, parseInt(saved?.overlordPlayMins ?? 0, 10) || 0)),
      overlordRestMins: Math.max(1, Math.min(1440, parseInt(saved?.overlordRestMins ?? 30, 10) || 30))
    };
    if (cfg.overlordPlayHours === 0 && cfg.overlordPlayMins === 0) {
      cfg.overlordPlayMins = 1;
    }
    W.__acCfg = cfg;

    if (!W.__acBuilder) {
      const sb = saved?.builder;
      W.__acBuilder = {
        slot: (sb?.slot && slotMeta[sb.slot]) ? sb.slot : 'sc',
        cls: sb?.cls || g?.world?.player?.cls || 'barbarian',
        search: '',
        match: ['all', 'any', '2', '3'].includes(sb?.match) ? sb.match : 'all',
        pre: {},
        suf: {},
        cache: {}
      };
    }
    const B = W.__acBuilder;
    if (!B.pre) B.pre = {};
    if (!B.suf) B.suf = {};
    if (!B.match) B.match = 'all';

    const saveCfg = () => {
      try {
        localStorage.setItem(CFG_KEY, JSON.stringify({
          lowPower: cfg.lowPower,
          antiPause: cfg.antiPause,
          autoChest: cfg.autoChest,
          balanceKeys: cfg.balanceKeys,
          stopOnFullInv: cfg.stopOnFullInv,
          specialState: cfg.specialState,
          mode: cfg.mode,
          replayFloor: cfg.replayFloor,
          scale: cfg.scale,
          dim: cfg.dim,
          fabPos: cfg.fabPos,
          lootOn: cfg.lootOn,
          gearMode: cfg.gearMode,
          nameKws: cfg.nameKws.slice(0, 5),
          filterGroups: cfg.filterGroups.slice(0, 5),
          builder: { slot: B.slot, cls: B.cls, match: B.match },
          shinraAuto: cfg.shinraAuto,
          shinraMode: cfg.shinraMode,
          shinraAnchorDist: cfg.shinraAnchorDist,
          shinraRingRadius: cfg.shinraRingRadius,
          shinraWaveBatch: cfg.shinraWaveBatch,
          overlordOn: cfg.overlordOn,
          overlordSpeed: cfg.overlordSpeed,
          overlordPlayHours: cfg.overlordPlayHours,
          overlordPlayMins: cfg.overlordPlayMins,
          overlordRestMins: cfg.overlordRestMins
        }));
        localStorage.setItem('d2ed:神羅天征Auto', cfg.shinraAuto ? '1' : '0');
        localStorage.setItem('d2ed:神羅天征Mode', cfg.shinraMode);
      } catch (e) {}
    };

    // ==================== 內建變速控制引擎 (支援獨立手動調整 + 大主宰聯動 + 429 保護) ====================
    const speedState = {
      current: 1.0,
      savedBefore429: null,
      isProtected: false,
      protectTimer: null,
      lastRealTs: null,
      lastVirtTs: null
    };

    const realSetTimeout = W.setTimeout.bind(W);

    const broadcastSpeed = () => {
      W.__D2_CURRENT_SPEED__ = speedState.current;
      try {
        W.dispatchEvent(new CustomEvent('d2:speed-change', {
          detail: { speed: speedState.current, isProtected: speedState.isProtected }
        }));
      } catch (e) {}
      W.__acRenderSpeedUI?.();
    };

    const setGameSpeed = (newSpeed, fromProtection = false) => {
      const clamped = clampSpeed(newSpeed);
      speedState.current = clamped;

      if (speedState.current === 1.0 && speedState.lastRealTs !== null) {
        speedState.lastVirtTs = speedState.lastRealTs;
      }

      if (!fromProtection) {
        speedState.isProtected = false;
        speedState.savedBefore429 = null;
        if (speedState.protectTimer) {
          clearTimeout(speedState.protectTimer);
          speedState.protectTimer = null;
        }
      }
      broadcastSpeed();
    };

    const trigger429Protection = () => {
      if (!speedState.isProtected) {
        speedState.savedBefore429 = speedState.current > 1.0 ? speedState.current : (cfg.overlordOn ? cfg.overlordSpeed : 1.5);
      }
      speedState.isProtected = true;
      setGameSpeed(1.0, true);

      if (speedState.protectTimer) clearTimeout(speedState.protectTimer);
      speedState.protectTimer = realSetTimeout(() => {
        speedState.isProtected = false;
        const restoreTarget = speedState.savedBefore429 || (cfg.overlordOn ? cfg.overlordSpeed : 1.5);
        speedState.savedBefore429 = null;
        setGameSpeed(restoreTarget, false);
      }, 15000);
    };

    if (!W.__acSpeedHooked) {
      W.__acSpeedHooked = true;
      const realRAF = W.requestAnimationFrame.bind(W);
      const realFetch = W.fetch.bind(W);

      W.requestAnimationFrame = callback => {
        return realRAF(realTimestamp => {
          const st = W.__acSpeedState;
          if (!st) return callback(realTimestamp);
          if (st.lastRealTs === null) {
            st.lastRealTs = realTimestamp;
            st.lastVirtTs = realTimestamp;
          } else {
            const delta = realTimestamp - st.lastRealTs;
            st.lastVirtTs += delta * st.current;
            st.lastRealTs = realTimestamp;
          }
          callback(st.lastVirtTs);
        });
      };

      W.fetch = async (...args) => {
        const response = await realFetch(...args);
        const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
        if (url.includes('/api/save') && response.status === 429) {
          W.__acTrigger429?.();
        }
        return response;
      };

      const origXHROpen = XMLHttpRequest.prototype.open;
      const origXHRSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (method, url, ...rest) {
        this._reqUrl = url || '';
        return origXHROpen.apply(this, [method, url, ...rest]);
      };
      XMLHttpRequest.prototype.send = function (...args) {
        this.addEventListener('load', function () {
          if (this._reqUrl && this._reqUrl.includes('/api/save') && this.status === 429) {
            W.__acTrigger429?.();
          }
        });
        return origXHRSend.apply(this, args);
      };
    }

    W.__acSpeedState = speedState;
    W.__acTrigger429 = trigger429Protection;
    W.__D2_SPEED_CTRL__ = {
      version: 'V7.1-INTEGRATED',
      setSpeed: setGameSpeed,
      getSpeed: () => speedState.current,
      getState: () => speedState
    };
    W.__D2_CURRENT_SPEED__ = speedState.current;

    if (!W.__acVisHooked) {
      W.__acVisHooked = true;
      try { Object.defineProperty(D, 'hidden', { get: () => false, configurable: true }); } catch (e) {}
      try { Object.defineProperty(D, 'webkitHidden', { get: () => false, configurable: true }); } catch (e) {}
      try { Object.defineProperty(D, 'visibilityState', { get: () => 'visible', configurable: true }); } catch (e) {}
      try { D.hasFocus = () => true; } catch (e) {}
      ['visibilitychange', 'webkitvisibilitychange', 'mozvisibilitychange', 'blur', 'pagehide', 'freeze'].forEach(ev => {
        W.addEventListener(ev, e => { if (W.__acCfg?.antiPause) e.stopImmediatePropagation(); }, true);
        D.addEventListener(ev, e => { if (W.__acCfg?.antiPause) e.stopImmediatePropagation(); }, true);
      });
    }

    const applyLowPower = () => {
      const cur = G();
      const on = Boolean(cfg.running && cfg.lowPower && cur?.state === 'playing');
      try {
        if (cur?.app?.ticker) {
          const targetFps = on ? 5 : 0;
          if (cur.app.ticker.maxFPS !== targetFps) cur.app.ticker.maxFPS = targetFps;
        }
      } catch (e) {}
      let st = D.getElementById('ac-lowpower-css');
      if (on) {
        if (!st) {
          st = D.createElement('style');
          st.id = 'ac-lowpower-css';
          st.textContent = 'canvas{opacity:0.15!important;filter:none!important;}';
          D.head && D.head.appendChild(st);
        }
      } else if (st) {
        st.remove();
      }
    };

    const esc = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

    const clsKeys = ['amazon', 'sorceress', 'necromancer', 'paladin', 'barbarian', 'druid', 'assassin'];
    const clsNames = ['亞馬遜', '法師', '死靈法師', '聖騎士', '野蠻人', '德魯伊', '刺客'];
    const tabNames = [
      '亞馬-弓箭', '亞馬-被動', '亞馬-標槍',
      '法師-火焰', '法師-閃電', '法師-冰冷',
      '死靈-詛咒', '死靈-毒骨', '死靈-召喚',
      '聖騎-作戰', '聖騎-攻擊靈氣', '聖騎-防禦靈氣',
      '野蠻-戰鬥技能', '野蠻-戰鬥專家', '野蠻-吶喊',
      '德魯-元素', '德魯-變形', '德魯-召喚',
      '刺客-陷阱', '刺客-影子', '刺客-武學'
    ];
    const mkMap = s => Object.fromEntries(s.split(',').map(x => x.split(':')));

    const r3Map = mkMap(
      'item_allskills:allSkills,maxhp:life,item_hp_perlevel:lifePerLevel,hpregen:replenishLife,' +
      'item_fastercastrate:fcr,item_fasterattackrate:attackSpeed,item_fastermovevelocity:frw,' +
      'item_fastergethitrate:fhr,item_fasterblockrate:fasterBlock,item_magicbonus:magicFind,' +
      'item_goldbonus:goldFind,item_armor_percent:enhancedDefense,damageresist:damageReduction,' +
      'normal_damage_reduction:damageReduced,fireresist:fireResist,coldresist:coldResist,' +
      'lightresist:lightningResist,poisonresist:poisonResist,maxfireresist:maxFireResist,' +
      'maxcoldresist:maxColdResist,maxlightresist:maxLightningResist,maxpoisonresist:maxPoisonResist,' +
      'lifedrainmindam:lifeLeech,manadrainmindam:manaLeech,item_crushingblow:crushingBlow,' +
      'item_deadlystrike:deadlyStrike,item_openwounds:openWounds,item_pierce:pierce,' +
      'item_healafterkill:lifeAfterKill,item_manaafterkill:manaAfterKill,item_cannotbefrozen:cannotBeFrozen,' +
      'item_poisonlengthresist:poisonLength,tohit:attackRatingPoints,item_tohit_percent:attackRating,' +
      'item_maxdamage_percent:enhancedDamage,mindamage:minDamage,maxdamage:maxDamage,' +
      'firemindam:fireMinDamage,firemaxdam:fireMaxDamage,lightmindam:lightningMinDamage,' +
      'lightmaxdam:lightningMaxDamage,coldmindam:coldMinDamage,coldmaxdam:coldMaxDamage,' +
      'poisonmindam:poisonMinDamage,poisonmaxdam:poisonMaxDamage,passive_fire_mastery:fireMastery,' +
      'passive_cold_mastery:coldMastery,passive_ltng_mastery:lightningMastery,passive_pois_mastery:poisonMastery,' +
      'passive_fire_pierce:firePierce,passive_cold_pierce:coldPierce,passive_ltng_pierce:lightningPierce,' +
      'passive_pois_pierce:poisonPierce,item_reducedprices:reducedPrices,item_absorbfire_percent:absorbFirePercent,' +
      'item_absorbcold_percent:absorbColdPercent,item_absorblight_percent:absorbLightningPercent,' +
      'item_absorbfire:absorbFire,item_absorbcold:absorbCold,item_absorblight:absorbLightning,item_numsockets:sockets'
    );

    const zh = mkMap(
      'coldResist:冰抗,fireResist:火抗,lightningResist:電抗,poisonResist:毒抗,allResist:全抗,' +
      'maxColdResist:冰抗上限,maxFireResist:火抗上限,maxLightningResist:電抗上限,maxPoisonResist:毒抗上限,' +
      'frw:高速跑步,fhr:打擊恢復,fcr:快速施法,attackSpeed:攻擊速度,fasterBlock:快速格擋,block:格擋機率,' +
      'lifeSteal:生命偷取,lifeLeech:生命偷取,manaSteal:法力偷取,manaLeech:法力偷取,enhancedDamage:增強傷害,' +
      'damage:基礎傷害,attackDamage:攻擊傷害,minDamage:最小傷害,maxDamage:最大傷害,' +
      'coldMinDamage:最小冰傷,coldMaxDamage:最大冰傷,fireMinDamage:最小火傷,fireMaxDamage:最大火傷,' +
      'lightningMinDamage:最小電傷,lightningMaxDamage:最大電傷,poisonMinDamage:最小毒傷,poisonMaxDamage:最小毒傷,' +
      'fireMastery:火焰支配,coldMastery:冰冷支配,lightningMastery:閃電支配,poisonMastery:毒素支配,' +
      'firePierce:降敵火抗,coldPierce:降敵冰抗,lightningPierce:降敵電抗,poisonPierce:降敵毒抗,' +
      'allSkills:全技能,amazonSkills:亞馬遜技能,sorceressSkills:法師技能,necromancerSkills:死靈法師技能,' +
      'paladinSkills:聖騎士技能,barbarianSkills:野蠻人技能,druidSkills:德魯伊技能,assassinSkills:刺客技能,' +
      'strength:力量,dexterity:敏捷,vitality:體力,energy:精力,allAttributes:全屬性,life:生命,mana:法力,' +
      'lifePerLevel:每級生命,manaPerLevel:每級法力,defense:防禦,enhancedDefense:增強防禦,defensePerLevel:每級防禦,' +
      'attackRatingPoints:準確率,attackRating:準確率加成,attackRatingPercent:準確率加成,' +
      'magicFind:尋寶率,goldFind:金幣獲取,pickup:拾取半徑,lightRadius:照亮範圍,sockets:凹槽數量,' +
      'damageReduction:物理減傷,damageReduced:物理減傷,replenishLife:生命回復,manaRegen:法力恢復,' +
      'manaAfterKill:殺敵回魔,lifeAfterKill:殺敵回血,poisonLength:中毒時間縮短,cannotBeFrozen:無法冰凍,' +
      'crushingBlow:壓碎性打擊,deadlyStrike:致命攻擊,openWounds:撕裂傷口,pierce:穿刺攻擊,reducedPrices:商人降價'
    );

    const zhOf = k => {
      if (zh[k]) return zh[k];
      const mTab = k.match(/^skilltab([0-9]+)$/i);
      if (mTab) return tabNames[Number(mTab[1])] || ('頁籤技能 #' + mTab[1]);
      const mCls = k.match(/^([a-z]+)Skills$/i);
      if (mCls) {
        const i = clsKeys.indexOf(mCls[1].toLowerCase());
        if (i >= 0) return clsNames[i] + '技能';
      }
      const mCi = k.match(/^classskills([0-6])$/i);
      if (mCi) return clsNames[Number(mCi[1])] + '技能';
      return k;
    };

    const mapStat = k => {
      const m = String(k || '').match(/^classskills([0-6])$/i);
      return m ? (clsKeys[Number(m[1])] + 'Skills') : (r3Map[k] || k);
    };

    const builtInNames = [
      ['Harlequin Crest', '諧角之冠'], ['Shako', '軍帽'], ['Griffon\'s Eye', '格里芬之眼'],
      ['Nightwing\'s Veil', '夜翼面紗'], ['Andariel\'s Visage', '安達利爾的面貌'],
      ['Vampire Gaze', '吸血鬼的凝視'], ['Crown of Ages', '歲月之冠'], ['Arreat\'s Face', '亞瑞特的面容'],
      ['Jalal\'s Mane', '加爾的長髮'], ['Kira\'s Guardian', '奇拉的守護'], ['Giant Skull', '巨骷髏'],
      ['Valkyrie Wing', '女武神之翼'], ['Stealskull', '偷取骷髏'], ['Crown of Thieves', '盜賊皇冠'],
      ['Wolfhowl', '狼嚎'], ['Ravenlore', '鴉鳴'], ['Demonhorn\'s Edge', '惡魔號角的邊緣'],
      ['Tarnhelm', '泰恩頭盔'], ['Peasant Crown', '粗野之冠'], ['Rockstopper', '岩石制動器'],
      ['Guillaume\'s Face', '吉永之臉'], ['Whitstan\'s Guard', '惠斯坦的警戒'],
      ['Magnus\' Skin', '馬格努斯之皮'], ['Wilhelm\'s Pride', '威廉的自尊'],
      ['Sigon\'s Visor', '西剛的遮面'], ['Sigon\'s Shelter', '西剛的守護'],
      ['Sigon\'s Gage', '西剛的護手'], ['Sigon\'s Guard', '西剛的警衛'],
      ['Sigon\'s Sabot', '西剛的木履'], ['Sigon\'s Wrap', '西剛的包裹'],
      ['Tal Rasha\'s Horadric Crest', '塔拉夏的赫拉迪克紋章'], ['Tal Rasha\'s Guardianship', '塔拉夏的守護'],
      ['Tal Rasha\'s Lidless Eye', '塔拉夏的無蓋之眼'], ['Tal Rasha\'s Adjudication', '塔拉夏的判決'],
      ['Tal Rasha\'s Fine-Spun Cloth', '塔拉夏的織網'],
      ['Immortal King\'s Will', '不朽之王的意志'], ['Immortal King\'s Soul Cage', '不朽之王的靈魂牢籠'],
      ['Immortal King\'s Stone Crusher', '不朽之王的碎魂者'], ['Immortal King\'s Detail', '不朽之王的瑣事'],
      ['Immortal King\'s Forge', '不朽之王的熔爐'], ['Immortal King\'s Pillar', '不朽之王的支柱'],
      ['Trang-Oul\'s Guise', '塔格奧之裝扮'], ['Trang-Oul\'s Scales', '塔格奧之鱗'],
      ['Trang-Oul\'s Wing', '塔格奧之翼'], ['Trang-Oul\'s Claws', '塔格奧之爪'], ['Trang-Oul\'s Girth', '塔格奧之束帶'],
      ['Natalya\'s Totem', '娜塔亞的圖騰'], ['Natalya\'s Shadow', '娜塔亞的影子'],
      ['Natalya\'s Mark', '娜塔亞的記號'], ['Natalya\'s Soul', '娜塔亞的靈魂'],
      ['Aldur\'s Stony Gaze', '艾爾多的冷酷凝視'], ['Aldur\'s Deception', '艾爾多的欺瞞'],
      ['Aldur\'s Rhythm', '艾爾多的律動'], ['Aldur\'s Advance', '艾爾多的成長'],
      ['M\'avina\'s True Sight', '馬維娜的真實之眼'], ['M\'avina\'s Embrace', '馬維娜的擁抱'],
      ['M\'avina\'s Caster', '馬維娜的施法者'], ['M\'avina\'s Icy Clutch', '馬維娜的冰冷之握'], ['M\'avina\'s Tenet', '馬維娜的教義'],
      ['Griswold\'s Valor', '格里斯沃爾德的勇氣'], ['Griswold\'s Heart', '格里斯沃爾德之心'],
      ['Griswold\'s Redemption', '格里斯沃爾德的救贖'], ['Griswold\'s Honor', '格里斯沃爾德的榮耀'],
      ['Bul-Kathos\' Sacred Charge', '布爾凱索的神聖代價'], ['Bul-Kathos\' Tribal Guardian', '布爾凱索的部族守護'],
      ['Cow King\'s Horns', '牛魔王之角'], ['Cow King\'s Hide', '牛魔王之皮'], ['Cow King\'s Hooves', '牛魔王之蹄'],
      ['Angelic Halo', '天使光環'], ['Angelic Wings', '天使之翼'], ['Angelic Mantle', '天使的斗篷'], ['Angelic Sickle', '天使鐮刀'],
      ['Death\'s Hand', '死亡之手'], ['Death\'s Guard', '死亡守護'], ['Death\'s Touch', '死亡之觸'],
      ['Laying of Hands', '安置'], ['Dark Adherent', '黑暗信徒'], ['Rite of Passage', '必經之路'],
      ['Credendum', '信條'], ['Telling of Beads', '唸珠'],
      ['Sander\'s Paragon', '桑德的典範'], ['Sander\'s Superstition', '桑德的迷信'],
      ['Sander\'s Taboo', '桑德的禁忌'], ['Sander\'s Riprap', '桑德的碎石'],
      ['Naj\'s Circlet', '娜吉的頭環'], ['Naj\'s Light Plate', '娜吉的輕鎧甲'], ['Naj\'s Puzzler', '娜吉的解密杖'],
      ['Flickering Flame', '閃爍火焰'], ['Dream', '夢境'], ['Delirium', '迪勒瑞姆'],
      ['Lore', '知識'], ['Bulwark', '壁壘'], ['Cure', '治癒'],
      ['Skin of the Vipermagi', '海蛇皮甲'], ['Ormus\' Robes', '奧瑪斯的長袍'],
      ['Arkaine\'s Valor', '阿凱尼的榮耀'], ['Tyrael\'s Might', '泰瑞爾的力量'],
      ['Templar\'s Might', '聖堂武士的力量'], ['Leviathan', '海王利維坦'],
      ['Shaftstop', '謝夫特斯坦布'], ['Duriel\'s Shell', '都瑞爾的殼'],
      ['Skullder\'s Ire', '詩寇蒂的憤怒'], ['Guardian Angel', '守護天使'],
      ['Que-Hegan\'s Wisdom', '魁黑剛的智慧'], ['Gladiator\'s Bane', '鬥士的禍根'],
      ['Enigma', '謎團'], ['Fortitude', '剛毅'], ['Chains of Honor', '榮耀之鏈'],
      ['Treachery', '背信'], ['Stealth', '隱密'], ['Smoke', '煙霧'], ['Duress', '強制'],
      ['Stone', '石塊'], ['Prudence', '謹慎'], ['Bramble', '荊棘'], ['Wealth', '財富'],
      ['Coercion', '脅迫'], ['Dragon', '飛龍'],
      ['Infinity', '無限'], ['Insight', '眼光'], ['Grief', '悔恨'], ['Call to Arms', '戰爭召喚'],
      ['Heart of the Oak', '橡樹之心'], ['Spirit', '精神'], ['Breath of the Dying', '死亡呼吸'],
      ['Last Wish', '最後希望'], ['Beast', '野獸'], ['Doom', '末日'], ['Mosaic', '馬賽克'],
      ['Crescent Moon', '新月'], ['Oath', '誓約'], ['Death', '死神'], ['Obedience', '遵從'],
      ['Faith', '信心'], ['Ice', '冰凍'], ['Brand', '品牌'], ['Harmony', '和諧'], ['Edge', '邊緣'],
      ['Hustle', '喧囂'], ['Plague', '瘟疫'], ['Passion', '熱情'], ['Lawbringer', '執法者'],
      ['Voice of Reason', '理性之聲'], ['Rift', '裂隙'], ['Hand of Justice', '正義之手'],
      ['Pride', '驕傲'], ['Wrath', '憤怒'], ['Destruction', '毀滅之王'],
      ['Death\'s Fathom', '死亡深度'], ['Death\'s Web', '死亡之網'], ['The Oculus', '眼球'],
      ['Eschuta\'s Temper', '艾斯屈塔的脾氣'], ['Windforce', '風之力'], ['Buriza-Do Kyanon', '大炮'],
      ['Titan\'s Revenge', '泰坦的復仇'], ['Thunderstroke', '雷擊'], ['Wizardspike', '巫師之刺'],
      ['Blade of Ali Baba', '阿里巴巴之刃'], ['Gull', '海鷗'], ['Tomb Reaver', '盜墓者'],
      ['The Reaper\'s Toll', '死神的喪鐘'], ['Bonehew', '骨寸斷'], ['Doombringer', '末日毀滅者'],
      ['The Grandfather', '祖父'], ['Azurewrath', '碧藍怒火'], ['Lightsabre', '光之軍刀'],
      ['Bartuc\'s Cut-Throat', '巴特克的猛擊'], ['Ondal\'s Wisdom', '安戴爾的智慧'],
      ['Arm of King Leoric', '李奧瑞克王的武器'], ['Boneshade', '骨陰'],
      ['Stormlash', '暴風鞭'], ['Schaefer\'s Hammer', '史恰佛之錘'], ['Astreon\'s Iron Ward', '艾斯特龍的鐵護'],
      ['Heaven\'s Light', '天堂之光'], ['Lacerator', '撕裂者'], ['Warshrike', '戰鳥'],
      ['Ribcracker', '碎肋者'], ['Kuko Shakaku', '胡科恰庫'], ['Goldstrike Arch', '金擊圓弧'],
      ['Eaglehorn', '鷹號角'], ['Viperfork', '毒蛇叉'], ['Horadric Malus', '赫拉迪克馬勒斯'],
      ['Stormshield', '暴風之盾'], ['Herald of Zakarum', '撒卡蘭姆使者'], ['Homunculus', '侏儒'],
      ['Darkforce Spawn', '暗黑力量'], ['Boneflame', '骨焰'], ['Lidless Wall', '警戒之牆'],
      ['Moser\'s Blessed Circle', '摩西祝福之環'], ['Head Hunter\'s Glory', '獵頭人的榮耀'],
      ['Exile', '流亡'], ['Phoenix', '鳳凰'], ['Sanctuary', '庇護所'], ['Splendor', '燦爛'],
      ['Rhyme', '押韻'], ['Ancient\'s Pledge', '遠古誓言'],
      ['Magefist', '法師之拳'], ['Chance Guards', '運氣守護'], ['Dracul\'s Grasp', '卓古拉之握'],
      ['Steelrend', '碎鋼'], ['Frostburn', '霜燃'], ['Bloodfist', '血拳'],
      ['Soul Drainer', '吸魂者'], ['Lava Gout', '熔岩羊角'], ['Ghoulhide', '食屍鬼之皮'],
      ['Venom Grip', '劇毒之握'], ['Hellmouth', '地獄之口'], ['Gravepalm', '墓穴的撫弄'],
      ['Arachnid Mesh', '蜘蛛之網'], ['Verdungo\'s Hearty Cord', '維爾登戈的心結'],
      ['Thundergod\'s Vigor', '雷神之力'], ['Razortail', '剃刀之尾'], ['Goldwrap', '金色包袱'],
      ['String of Ears', '長串之耳'], ['Nosferatu\'s Coil', '吸血聖王之圈'], ['Snowclash', '雪之衝突'],
      ['War Traveler', '戰爭旅者'], ['Sandstorm Trek', '沙暴之旅'], ['Gore Rider', '蝕肉騎士'],
      ['Waterwalk', '水上飄'], ['Silkweave', '紗織'], ['Marrowwalk', '骨髓行走'],
      ['Shadow Dancer', '影舞者'], ['Hotspur', '熱靴刺'], ['Infernostride', '地獄闊步'],
      ['Goblin Toe', '哥布林腳趾'], ['Tearhaunch', '淚之臀'],
      ['The Stone of Jordan', '喬丹之石'], ['Bul-Kathos\' Wedding Band', '布爾凱索之婚戒'],
      ['Raven Frost', '烏鴉之霜'], ['Nagelring', '拿各的戒指'], ['Dwarf Star', '矮人之力'],
      ['Wisp Projector', '鬼火投射者'], ['Nature\'s Peace', '大自然的和平'],
      ['Carrion Wind', '腐肉之風'], ['Manald Heal', '瑪那得的治療'],
      ['Mara\'s Kaleidoscope', '馬拉的萬花筒'], ['Highlord\'s Wrath', '大君之怒'],
      ['Metalgrid', '金屬網格'], ['Seraph\'s Hymn', '熾天使之韻'], ['The Cat\'s Eye', '貓眼'],
      ['Atma\'s Scarab', '亞特瑪的聖甲蟲'], ['The Rising Sun', '旭日東升'],
      ['Saracen\'s Chance', '撒拉森的機會'], ['Crescent Moon Amulet', '新月項鍊'],
      ['Annihilus', '毀滅'], ['Hellfire Torch', '地獄火炬'], ['Gheed\'s Fortune', '基德的運氣'],
      ['Rainbow Facet', '彩虹刻面'], ['Cold Rupture', '冰霜裂痕'], ['Flame Rift', '烈焰裂痕'],
      ['Crack of the Heavens', '天堂裂隙'], ['Rotting Fissure', '腐朽裂縫'],
      ['Bone Break', '碎骨'], ['Black Cleft', '漆黑裂隙']
    ];

    const normQuote = s => String(s || '').replace(/[\u2018\u2019\u02bc]/g, "'").trim().toLowerCase();

    const lookupZhByName = name => {
      const q = normQuote(name);
      if (!q) return '';
      const hit = builtInNames.find(([en]) => normQuote(en) === q);
      if (hit) return hit[1];
      const sub = builtInNames.find(([en]) => {
        const ne = normQuote(en);
        return ne.length >= 5 && (q.includes(ne) || ne.includes(q));
      });
      return sub ? sub[1] : '';
    };

    const zhNameCache = new WeakMap();
    const getItemZhName = it => {
      if (!it || typeof it !== 'object') return '';
      if (zhNameCache.has(it)) return zhNameCache.get(it);
      let ttName = '';
      try {
        const html = W.D2_ITEM_TOOLS?.renderItemTooltipHtml?.(it);
        if (html) {
          const m = String(html).match(/class=["'][^"']*d2-tt-name[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
          if (m) ttName = m[1].replace(/<[^>]+>/g, '').trim();
        }
      } catch (e) {}
      let zhTxt = /[\u4e00-\u9fff]/.test(ttName) ? ttName : '';
      if (!zhTxt && (it.name || ttName)) {
        zhTxt = lookupZhByName(it.name || ttName);
      }
      zhNameCache.set(it, zhTxt);
      return zhTxt;
    };

    let suggestCache = null;
    let suggestCacheAt = 0;

    const collectSuggestPool = () => {
      const now = Date.now();
      if (suggestCache && now - suggestCacheAt < 5000) return suggestCache;

      const map = new Map();
      const addPair = (en, zhN) => {
        const e = String(en || '').trim();
        const z = String(zhN || '').trim();
        const key = (e || z).toLowerCase();
        if (!key) return;
        const prev = map.get(key);
        if (prev) {
          if (!prev.zh && z) prev.zh = z;
          if (!prev.en && e) prev.en = e;
        } else {
          map.set(key, { en: e, zh: z });
        }
      };

      builtInNames.forEach(([e, z]) => addPair(e, z));

      try {
        const tools = W.D2_ITEM_TOOLS;
        if (tools && typeof tools === 'object') {
          Object.values(tools).forEach(v => {
            if (Array.isArray(v)) {
              for (let i = 0; i < Math.min(v.length, 600); i++) {
                const x = v[i];
                if (typeof x === 'string') addPair(x, lookupZhByName(x));
                else if (x && typeof x === 'object' && (x.name || x.en || x.zh)) {
                  addPair(x.en || x.name, x.zh || getItemZhName(x));
                }
              }
            }
          });
        }
      } catch (e) {}

      const cur = G();
      const sv = cur?.save;
      if (sv) {
        if (sv.uniques) {
          if (Array.isArray(sv.uniques)) {
            sv.uniques.forEach(u => {
              if (typeof u === 'string') addPair(u, lookupZhByName(u));
              else if (u && typeof u === 'object') addPair(u.name || u.id, getItemZhName(u));
            });
          } else if (typeof sv.uniques === 'object') {
            Object.entries(sv.uniques).forEach(([k, v]) => {
              if (typeof v === 'string') addPair(v, lookupZhByName(v));
              else if (v && typeof v === 'object') addPair(v.name || v.id || k, getItemZhName(v));
              else if (k && !/^[0-9]+$/.test(k)) addPair(k, lookupZhByName(k));
            });
          }
        }

        const scanItem = it => {
          if (it && typeof it === 'object' && it.name) addPair(it.name, getItemZhName(it));
        };
        const scanArr = arr => {
          if (!Array.isArray(arr)) return;
          for (let i = 0; i < arr.length; i++) scanItem(arr[i]);
        };

        [sv.equippedByClass, sv.charmsByClass, sv.inventoryByClass, sv.gambleByClass, sv.stockByClass].forEach(grp => {
          if (grp && typeof grp === 'object') {
            Object.values(grp).forEach(v => {
              if (Array.isArray(v)) scanArr(v);
              else if (v && typeof v === 'object') Object.values(v).forEach(scanItem);
            });
          }
        });

        if (sv.mercs && typeof sv.mercs === 'object') {
          const mList = Array.isArray(sv.mercs) ? sv.mercs : Object.values(sv.mercs);
          mList.forEach(mc => {
            if (!mc || typeof mc !== 'object') return;
            [mc.gear, mc.equipped, mc.items].forEach(slotObj => {
              if (Array.isArray(slotObj)) scanArr(slotObj);
              else if (slotObj && typeof slotObj === 'object') Object.values(slotObj).forEach(scanItem);
            });
          });
        }

        if (sv.stashTabs) {
          const tabs = Array.isArray(sv.stashTabs) ? sv.stashTabs : Object.values(sv.stashTabs || {});
          tabs.forEach(tab => {
            if (Array.isArray(tab)) scanArr(tab);
            else if (tab && Array.isArray(tab.items)) scanArr(tab.items);
          });
        }
      }

      if (Array.isArray(cur?.world?.pickups)) {
        cur.world.pickups.forEach(p => {
          const d = p?.item || p?.gear;
          if (d && d.name) addPair(d.name, getItemZhName(d));
        });
      }

      suggestCache = Array.from(map.values());
      suggestCacheAt = now;
      return suggestCache;
    };

    const getRawV = (it, ...ks) => {
      let sum = 0;
      const arrSrc = Array.isArray(it?.m) ? it.m : (Array.isArray(it?.mods) ? it.mods : null);
      if (arrSrc) {
        for (let i = 0; i < arrSrc.length; i++) {
          const x = arrSrc[i];
          if (Array.isArray(x)) {
            const st = mapStat(x[0]);
            if (ks.includes(x[0]) || ks.includes(st)) sum += Number(x[1]) || 0;
            if (x[0] === 'item_addskill_tab' && ks.includes('skilltab' + x[1])) sum += Number(x[2]) || 1;
          } else if (x && typeof x === 'object') {
            const rk = x.stat || x.key || x.code || x.name;
            const rv = x.value ?? x.val ?? x.amount ?? 0;
            const st = mapStat(rk);
            if (ks.includes(rk) || ks.includes(st)) sum += Number(rv) || 0;
            if (rk === 'item_addskill_tab' && ks.includes('skilltab' + x.tab)) sum += Number(rv) || 1;
          }
        }
        return sum;
      }
      const stSrc = it?.s || it?.stats;
      if (Array.isArray(stSrc)) {
        for (let i = 0; i < stSrc.length; i++) {
          const x = stSrc[i];
          if (x && typeof x === 'object') {
            const rk = x.stat || x.key || x.code || x.name;
            const rv = x.value ?? x.val ?? x.amount ?? 0;
            const st = mapStat(rk);
            if (ks.includes(rk) || ks.includes(st)) sum += Number(rv) || 0;
          }
        }
      } else if (stSrc && typeof stSrc === 'object') {
        const entries = Object.entries(stSrc);
        for (let i = 0; i < entries.length; i++) {
          const [rk, rv] = entries[i];
          const st = mapStat(rk);
          if (ks.includes(rk) || ks.includes(st)) sum += Number(rv) || 0;
        }
      }
      return sum;
    };

    const getV = (it, ...ks) => {
      if (ks.includes('allResist')) {
        const direct = getRawV(it, 'allResist', 'allresist', 'all_resist', 'allRes', 'resAll');
        if (direct > 0) return direct;
        const f = getRawV(it, 'fireResist', 'fireresist');
        const c = getRawV(it, 'coldResist', 'coldresist');
        const l = getRawV(it, 'lightningResist', 'lightresist', 'lightResist');
        const p = getRawV(it, 'poisonResist', 'poisonresist');
        return (f > 0 && c > 0 && l > 0 && p > 0) ? Math.min(f, c, l, p) : 0;
      }
      return getRawV(it, ...ks);
    };

    const allRules = () => [...Object.entries(B.pre), ...Object.entries(B.suf)];
    const gearRe = /^(weapon|shield|quiver|head|helm|circ|circlet|body|armor|gloves|belt|boots|amulet|ring|charm|jewel)$/i;
    const miscRe = /^(essence|key|organ|mat|material|quest|scroll|book|tome|token|shard|dust|chest|consumable|currency|misc)$/i;
    const runeRe = /^(rune|runes)$/i;
    const gemRe = /^(gem|gems)$/i;
    const normTp = t => (t === 'helm' || t === 'circ' || t === 'circlet') ? 'head' : t === 'armor' ? 'body' : t;

    const classifyPickup = o => {
      const d = o?.item || o?.gear || o;
      if (!d || typeof d !== 'object') return { isGear: false, misc: 'mat' };
      const tp = String(d.t || d.type || d.slot || '').toLowerCase();
      const ok = String(o.kind || d.kind || '').toLowerCase();
      const rr = String(d.r || d.rarity || '').toLowerCase();
      const nm = String(d.n || d.name || o.name || o.label || d.label || '');
      const bs = String(d.b || d.base || d.id || o.id || '');
      const fullTag = tp + ' ' + ok + ' ' + rr + ' ' + nm + ' ' + bs;
      const isEss = !gearRe.test(tp) && /essence|精華/i.test(fullTag);
      const isKey = !gearRe.test(tp) && (tp === 'key' || ok === 'key' || rr === 'key' || /\bkey\b|鑰匙|之鑰/i.test(tp + ' ' + ok + ' ' + nm + ' ' + bs));
      const isOrgan = !gearRe.test(tp) && (
        tp === 'organ' || ok === 'organ' || rr === 'organ' ||
        /\borgan\b|diablo['\u2019]?s\s*horn|baal['\u2019]?s\s*eye|mephisto['\u2019]?s\s*brain|暗黑破壞神之角|巴爾之眼|墨菲斯托之腦|墨菲斯托的大腦|毀滅之角|毀滅之眼|毀滅之腦|器官/i.test(fullTag)
      );
      const isRune = !gearRe.test(tp) && rr !== 'runeword' && rr !== 'rw' && (
        runeRe.test(tp) || runeRe.test(ok) || rr === 'rune' ||
        ((miscRe.test(tp) || !tp) && /rune|符文/i.test(nm + ' ' + bs))
      );

      if (tp === 'chest' || ok === 'chest') return { isGear: false, misc: 'chest', d };
      if (tp === 'xp' || tp === 'exp' || ok === 'xp' || ok === 'exp') return { isGear: false, misc: 'xp', d };
      if (tp === 'gold' || ok === 'gold') return { isGear: false, misc: 'gold', d };
      if (tp === 'potion' || ok === 'potion') return { isGear: false, misc: 'potion', d };
      if (isEss) return { isGear: false, misc: 'essence', d };
      if (isKey) return { isGear: false, misc: 'key', d };
      if (isOrgan) return { isGear: false, misc: 'organ', d };
      if (isRune) return { isGear: false, misc: 'rune', d };
      if (gemRe.test(tp) || gemRe.test(ok) || rr === 'gem') return { isGear: false, misc: 'gem', d };
      if (miscRe.test(tp) || miscRe.test(ok) || ok === 'terror') return { isGear: false, misc: 'mat', d };

      if ((ok === 'item' && o.item) || o.gear || d.gear || gearRe.test(tp)) {
        let normR = 'normal';
        if (rr === 'u' || rr === 'unique') normR = 'unique';
        else if (rr === 's' || rr === 'set') normR = 'set';
        else if (rr === 'rw' || rr === 'runeword') normR = 'runeword';
        else if (rr === 'r' || rr === 'rare' || rr === 'crafted') normR = 'rare';
        else if (rr === 'm' || rr === 'magic') normR = 'magic';
        return { isGear: true, d, tp, rr: normR, bs, nm };
      }

      if (/^(xp|exp|經驗)/i.test(nm)) return { isGear: false, misc: 'xp', d };
      if (/gold|金幣/i.test(nm)) return { isGear: false, misc: 'gold', d };
      if (/potion|藥水|rejuv/i.test(nm)) return { isGear: false, misc: 'potion', d };
      if (/gem|寶石/i.test(nm + ' ' + bs)) return { isGear: false, misc: 'gem', d };
      if (/quest|tome|scroll|shard|任務/i.test(nm)) return { isGear: false, misc: 'mat', d };
      return { isGear: false, misc: 'mat', d };
    };

    const matchesGroup = (c, grp) => {
      const meta = slotMeta[grp.slot];
      if (!meta || !grp.rules.length) return false;
      const tp = normTp(c.tp);
      if (tp !== meta.t) return false;
      if (meta.re && !meta.re.test(c.bs + ' ' + c.nm)) return false;
      if (meta.r && c.rr !== meta.r) return false;
      const hit = grp.rules.filter(r => getV(c.d, r.stat) >= r.min).length;
      if (grp.match === 'any') return hit >= 1;
      if (grp.match === '2' || grp.match === '3') return hit >= Number(grp.match);
      return hit === grp.rules.length;
    };

    const matchesGearFilter = it => {
      const c = classifyPickup(it);
      if (!c.isGear) return false;
      const d = c.d;

      if (cfg.nameKws.length > 0) {
        const zhN = getItemZhName(d);
        const hay = normQuote(c.nm + ' ' + zhN);
        if (cfg.nameKws.some(k => hay.includes(normQuote(k)))) return true;
      }

      if (cfg.filterGroups.length > 0) {
        for (let i = 0; i < cfg.filterGroups.length; i++) {
          if (matchesGroup(c, cfg.filterGroups[i])) return true;
        }
      }

      return false;
    };

    W.__acClassify = classifyPickup;
    W.__acMatchesFilter = matchesGearFilter;
    W.__acGetItemZh = getItemZhName;

    // ==================== 物品欄已滿偵測 ====================
    const fullInvState = {
      detectedAt: 0,
      reason: ''
    };

    const checkInventoryFull = cur => {
      if (!cur) return '';
      if (fullInvState.detectedAt > 0 && Date.now() - fullInvState.detectedAt < 2500) {
        return fullInvState.reason || '物品欄已滿';
      }

      try {
        const clsId = cur.kit?.id || cur.world?.player?.cls || B.cls;
        const inv = cur.save?.inventoryByClass?.[clsId];
        if (Array.isArray(inv) && inv.length >= 40) {
          return '背包格子已滿 (' + inv.length + '/40)';
        }
        if (inv && typeof inv === 'object' && !Array.isArray(inv)) {
          const used = Array.isArray(inv.items) ? inv.items.length : Object.keys(inv.slots || inv).length;
          if (typeof inv.max === 'number' && inv.max > 0 && used >= inv.max) {
            return '背包格子已滿 (' + used + '/' + inv.max + ')';
          }
          if (used >= 40) return '背包格子已滿 (' + used + ')';
        }
      } catch (e) {}

      try {
        const nodes = D.querySelectorAll('button,div,span,p,li');
        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          if (!el || el.closest('#ac-wrap')) continue;
          const st = W.getComputedStyle?.(el);
          if (st && (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0)) continue;
          const txt = (el.textContent || '').trim();
          if (!txt || txt.length > 80) continue;
          if (/inventory\s*(is\s*)?full|no\s*room\s*in\s*(the\s*)?(inventory|charms)|物品欄已滿|背包已滿|空間不足|没有足够空间|沒有足夠空間/i.test(txt)) {
            return txt;
          }
        }
      } catch (e) {}

      return '';
    };

    // ==================== 神羅天征核心引擎 ====================
    const SHINRA_ANGLE = 0;
    const RING_MIN_STEP = 14;
    const WAVE_TIERS = [500, 300, 100];
    const BASE_INTERVAL_MS = 1000;
    const MIN_INTERVAL_MS = 150;

    const shinraState = {
      world: null,
      anchor: null,
      waveGroups: [],
      waveCursor: 0,
      lastActualGapMs: null,
      lastPullTs: 0
    };

    if (!W.__acShinraWmHooked) {
      W.__acShinraWmHooked = true;
      const rawGet = WeakMap.prototype.get;
      WeakMap.prototype.get = function (key) {
        const v = rawGet.call(this, key);
        if (key && typeof key === 'object' && Array.isArray(key.enemies) && key.player) {
          shinraState.world = key;
        }
        return v;
      };
    }

    const getShinraWorld = () => {
      const cur = G();
      const w = cur?.world || shinraState.world || W.__D2ED?.world || W.__foundWorld;
      return w && Array.isArray(w.enemies) && w.player ? w : null;
    };

    const inRunShinra = () => {
      const cur = G();
      if (cur && typeof cur.state === 'string') {
        return cur.state === 'playing' && !cur.runOver && !!cur.world?.player;
      }
      if (typeof W.__D2ED?.inRun === 'function') return W.__D2ED.inRun();
      const w = getShinraWorld();
      return !!w?.player && !D.body.classList.contains('no-run');
    };

    const getSpeedInfo = () => {
      return { linked: true, speed: speedState.current };
    };

    const getPullIntervalMs = () => {
      const { linked, speed } = getSpeedInfo();
      const intervalMs = Math.max(MIN_INTERVAL_MS, Math.round(BASE_INTERVAL_MS / speed));
      return { linked, speed, intervalMs };
    };

    const setShinraAnchor = (dist = cfg.shinraAnchorDist, angle = SHINRA_ANGLE) => {
      const w = getShinraWorld();
      if (!w?.player) return null;
      shinraState.anchor = {
        x: w.player.x + Math.cos(angle) * dist,
        y: w.player.y + Math.sin(angle) * dist
      };
      if (typeof W.__D2ED?.syncLinkedState === 'function') W.__D2ED.syncLinkedState();
      return shinraState.anchor;
    };

    const resetWaveState = () => {
      shinraState.waveGroups = [];
      shinraState.waveCursor = 0;
    };

    const isAliveEnemy = e => {
      if (!e || typeof e.x !== 'number' || typeof e.y !== 'number') return false;
      if (e.dead || (typeof e.hp === 'number' && e.hp <= 0)) return false;
      return true;
    };

    const getAliveEnemies = w => {
      const list = [];
      for (let i = 0; i < w.enemies.length; i++) {
        if (isAliveEnemy(w.enemies[i])) list.push(w.enemies[i]);
      }
      return list;
    };

    const placeGroupOnCircle = (cx, cy, enemies, radius, angleOffset = 0) => {
      const n = enemies.length;
      if (!n) return;
      for (let i = 0; i < n; i++) {
        const theta = angleOffset + (i / n) * Math.PI * 2;
        enemies[i].x = cx + Math.cos(theta) * radius;
        enemies[i].y = cy + Math.sin(theta) * radius;
      }
    };

    const pullRingAroundPlayer = (w, radius = cfg.shinraRingRadius) => {
      if (!w?.player || typeof w.player.x !== 'number' || typeof w.player.y !== 'number') {
        return { pulled: 0, ready: false, lockedNow: false, anchor: shinraState.anchor };
      }
      const alive = getAliveEnemies(w);
      if (!alive.length) {
        return { pulled: 0, ready: true, lockedNow: false, anchor: shinraState.anchor };
      }

      const cx = w.player.x;
      const cy = w.player.y;
      const circumference = 2 * Math.PI * radius;
      const maxPerRing = Math.max(8, Math.floor(circumference / RING_MIN_STEP));
      const phase = (performance.now() * 0.0012) % (Math.PI * 2);

      alive.forEach((e, idx) => {
        const ringIndex = Math.floor(idx / maxPerRing);
        const countInRing = Math.min(maxPerRing, alive.length - ringIndex * maxPerRing);
        const slot = idx % maxPerRing;
        const r = radius + ringIndex * 24;
        const theta = phase + (slot / countInRing) * Math.PI * 2 + (ringIndex % 2 ? 0.18 : 0);
        e.x = cx + Math.cos(theta) * r;
        e.y = cy + Math.sin(theta) * r;
      });

      return { pulled: alive.length, ready: true, lockedNow: false, anchor: { x: cx, y: cy } };
    };

    const pullWaveInward = (w, batchSize = cfg.shinraWaveBatch, tiers = WAVE_TIERS) => {
      if (!w?.player || typeof w.player.x !== 'number' || typeof w.player.y !== 'number') {
        return { pulled: 0, ready: false, lockedNow: false, anchor: shinraState.anchor };
      }
      const cx = w.player.x;
      const cy = w.player.y;
      const outerRadius = tiers[0] ?? 500;
      const minRadius = tiers[tiers.length - 1] ?? 100;

      const trackedSet = new Set();
      const survivingGroups = [];

      for (const grp of shinraState.waveGroups) {
        const aliveMembers = grp.members.filter(isAliveEnemy);
        if (!aliveMembers.length) continue;

        const nextTierIdx = Math.min(grp.tierIdx + 1, tiers.length - 1);
        const targetRadius = grp.tierIdx + 1 < tiers.length
          ? tiers[nextTierIdx]
          : Math.max(minRadius, grp.radius - 60);

        grp.members = aliveMembers;
        grp.tierIdx = nextTierIdx;
        grp.radius = targetRadius;
        placeGroupOnCircle(cx, cy, aliveMembers, targetRadius, grp.phase);

        for (const m of aliveMembers) trackedSet.add(m);
        survivingGroups.push(grp);
      }

      const candidates = [];
      for (const e of w.enemies) {
        if (isAliveEnemy(e) && !trackedSet.has(e)) {
          candidates.push(e);
        }
      }

      const picked = candidates.slice(0, batchSize);
      if (picked.length > 0) {
        const phase = shinraState.waveCursor * 0.45;
        shinraState.waveCursor = (shinraState.waveCursor + 1) % 9999;
        placeGroupOnCircle(cx, cy, picked, outerRadius, phase);
        for (const m of picked) trackedSet.add(m);
        survivingGroups.push({
          members: picked,
          tierIdx: 0,
          radius: outerRadius,
          phase
        });
      }

      shinraState.waveGroups = survivingGroups;

      return {
        pulled: trackedSet.size,
        ready: true,
        lockedNow: false,
        anchor: { x: cx, y: cy }
      };
    };

    const pullEnemies = (dist = cfg.shinraAnchorDist, angle = SHINRA_ANGLE, forceNewAnchor = false) => {
      const w = getShinraWorld();
      if (!w) return { pulled: 0, ready: false, lockedNow: false, anchor: shinraState.anchor };

      if (cfg.shinraMode === 'ring') {
        return pullRingAroundPlayer(w, cfg.shinraRingRadius);
      }
      if (cfg.shinraMode === 'wave') {
        return pullWaveInward(w, cfg.shinraWaveBatch, WAVE_TIERS);
      }

      let lockedNow = false;
      let cur = shinraState.anchor;
      if (forceNewAnchor || !cur) {
        cur = setShinraAnchor(dist, angle);
        lockedNow = !!cur;
      }
      if (!cur) return { pulled: 0, ready: false, lockedNow: false, anchor: null };

      let pulled = 0;
      for (const e of w.enemies) {
        if (!isAliveEnemy(e)) continue;
        e.x = cur.x;
        e.y = cur.y;
        pulled++;
      }
      return { pulled, ready: true, lockedNow, anchor: cur };
    };

    W.__D2MOD_SHINRA_LOADED = true;
    W.__D2MOD_SHINRA = {
      version: 'V7.1-INTEGRATED',
      setAnchor: setShinraAnchor,
      pullEnemies,
      resetWaveState,
      getPullIntervalMs,
      state: shinraState
    };

    // ==================== 大主宰狀態機 ====================
    const overlordState = {
      phase: 'idle',        // 'idle' | 'playing' | 'pending_exit' | 'resting'
      gamePlayMs: 0,        // 累計遊戲內遊玩毫秒數 (現實經過毫秒 * 當前倍率)
      lastTickAt: null,     // 上次輪詢時間戳
      restStartAt: null,    // 主畫面休息開始時間戳
      lastActionAt: 0       // 防止重複觸發退場/進場的冷卻時間戳
    };

    const getPlayTargetMs = () => {
      const h = Math.max(0, Number(cfg.overlordPlayHours) || 0);
      const m = Math.max(0, Number(cfg.overlordPlayMins) || 0);
      return Math.max(60000, (h * 60 + m) * 60 * 1000);
    };

    const getRestTargetMs = () => {
      const m = Math.max(1, Number(cfg.overlordRestMins) || 30);
      return m * 60 * 1000;
    };

    const fmtDuration = ms => {
      const totalSec = Math.max(0, Math.floor(ms / 1000));
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      const pad = n => String(n).padStart(2, '0');
      return h > 0 ? `${h}時${pad(m)}分${pad(s)}秒` : `${m}分${pad(s)}秒`;
    };

    // ==================== 建立 UI 面板 ====================
    const wrap = D.createElement('div');
    wrap.id = 'ac-wrap';
    ['mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'pointerdown', 'pointerup', 'wheel'].forEach(ev => {
      wrap.addEventListener(ev, e => e.stopPropagation(), false);
    });

    const stTag = D.createElement('style');
    stTag.textContent =
      '#ac-wrap{position:fixed;top:12px;left:12px;z-index:2147483647;pointer-events:auto;font:14px/1.45 system-ui,-apple-system,sans-serif;user-select:none;-webkit-user-select:none;transform-origin:top left;color-scheme:dark;accent-color:#e5b869;}' +
      '#ac-wrap input[type="text"],#ac-wrap input[type="number"],#ac-wrap select{user-select:text;-webkit-user-select:text;background:#222;color:#fff;border:1px solid #666;border-radius:4px;box-sizing:border-box;touch-action:manipulation;font-size:14px;min-height:32px;padding:4px 6px;}' +
      '#ac-wrap input[type="checkbox"],#ac-wrap input[type="radio"]{width:17px;height:17px;flex-shrink:0;margin:0;cursor:pointer;}' +
      '#ac-wrap label{cursor:pointer;}' +
      '#ac-wrap button{cursor:pointer;border-radius:5px;touch-action:manipulation;font-size:14px;}' +
      '.ac-chk{display:flex;align-items:center;gap:7px;line-height:1.35;}' +
      '.ac-inl{display:inline-flex;align-items:center;gap:6px;line-height:1.35;}' +
      '#ac-fab{display:none;width:auto;min-width:78px;height:40px;padding:0 14px;border-radius:20px;background:rgba(18,18,22,0.95);color:#e5b869;border:2px solid #8c6d3f;align-items:center;justify-content:center;font-weight:bold;font-size:14px;white-space:nowrap;cursor:move;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:0 3px 10px rgba(0,0,0,0.65);}' +
      '#ac-panel{background:rgba(16,16,20,0.96);color:#f2e9d8;border:1px solid #8c6d3f;border-radius:8px;padding:10px 12px;width:clamp(320px,92vw,580px);max-width:calc(100vw - 12px);box-sizing:border-box;max-height:82vh;max-height:82dvh;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-shadow:0 6px 20px rgba(0,0,0,0.8);transition:opacity 0.15s;}' +
      '#ac-drag{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-weight:bold;font-size:15px;color:#e5b869;cursor:move;touch-action:none;padding-bottom:7px;border-bottom:1px solid #3a3020;}' +
      '.ac-tb{cursor:pointer;color:#ddd;padding:4px 10px;min-height:26px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #666;border-radius:4px;font-size:13px;touch-action:manipulation;}' +
      '.ac-tab{flex:1;padding:8px 3px;background:#1e1e1e;color:#ddd;border:1px solid #4a4a4a;font-size:13px;white-space:nowrap;}' +
      '.ac-tab.on{background:#3a2e19;color:#ffd700;border-color:#8c6d3f;font-weight:bold;}' +
      '.ac-box{border:1px solid #382e1e;background:#121216;border-radius:6px;padding:8px 9px;margin-bottom:8px;}' +
      '.ac-w{width:100%;}' +
      '.ac-row{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 0;border-bottom:1px solid #222;}' +
      '.ac-row label{flex:1;min-width:0;display:flex;align-items:center;gap:6px;font-size:13px;}' +
      '.ac-kw-tag{display:inline-flex;align-items:center;gap:5px;background:#2b2315;border:1px solid #755b32;color:#ffd700;padding:3px 9px;border-radius:12px;font-size:13px;max-width:100%;}' +
      '.ac-grp-tag{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#172721;border:1px solid #356b53;color:#b2f5d6;padding:5px 9px;border-radius:6px;font-size:13px;line-height:1.35;}' +
      '.ac-kw-del{cursor:pointer;color:#f88;font-weight:bold;padding:0 5px;font-size:16px;line-height:1;flex-shrink:0;}' +
      '#ac-kw-drop{display:none;max-height:170px;overflow-y:auto;border:1px solid #5a4929;background:#19191d;border-radius:4px;margin-top:5px;}' +
      '.ac-kw-opt{padding:7px 8px;font-size:13px;cursor:pointer;border-bottom:1px solid #26262b;display:flex;justify-content:space-between;gap:8px;}' +
      '.ac-kw-opt:hover{background:#2d2518;color:#ffd700;}' +
      '#d2-affix-box{max-height:min(320px,34dvh);overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;border:1px solid #332b1c;padding:6px 8px;margin-bottom:7px;background:#111;border-radius:4px;}' +
      '.ac-sp-row{display:flex;align-items:center;justify-content:space-between;cursor:pointer;padding:4px 6px;border-radius:4px;background:rgba(255,255,255,0.02);border:1px solid #2a2419;}' +
      '.ac-sp-row:hover{background:rgba(255,255,255,0.06);}' +
      '.ac-sr-ctrl{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #232018;}' +
      '.ac-sr-ctrl:last-child{border-bottom:none;}' +
      '.ac-step-btn{min-width:44px;height:30px;padding:0 8px;background:#26221b;color:#ffd700;border:1px solid #6e5a35;font-weight:bold;}' +
      '.ac-step-btn:active{background:#3d3527;}' +
      '.ac-sr-mode{flex:1;padding:7px 6px;background:#1d1d22;color:#ccc;border:1px solid #4a4a52;font-weight:bold;}' +
      '.ac-sr-mode.on{background:#1b382c;color:#7fd8be;border-color:#3d8c5a;}' +
      '@media (min-width:600px) and (max-width:1024px){#ac-panel{width:clamp(460px,80vw,680px);}}' +
      '@media (pointer:coarse){' +
        '#ac-wrap{font-size:15px;}' +
        '#ac-wrap input[type="text"],#ac-wrap input[type="number"],#ac-wrap select{font-size:16px;min-height:36px;}' +
        '#ac-wrap input[type="checkbox"],#ac-wrap input[type="radio"]{width:19px;height:19px;}' +
        '.ac-tb{min-height:30px;padding:5px 12px;font-size:14px;}' +
        '.ac-tab{padding:9px 3px;font-size:14px;}' +
        '.ac-row{padding:6px 0;}' +
        '.ac-row label{font-size:14px;}' +
      '}';
    wrap.appendChild(stTag);

    const fab = D.createElement('div');
    fab.id = 'ac-fab';
    fab.textContent = 'V7.1助手';

    const box = D.createElement('div');
    box.id = 'ac-panel';
    box.innerHTML =
      '<div id="ac-drag"><span>:: V7.1爬塔助手</span>' +
      '<span style="display:flex;gap:5px;flex-shrink:0;">' +
      '<span id="ac-zm-out" class="ac-tb" data-nodrag="1">A-</span>' +
      '<span id="ac-zm-in" class="ac-tb" data-nodrag="1">A+</span>' +
      '<span id="ac-op" class="ac-tb" data-nodrag="1" style="color:#9fd3ff;">透</span>' +
      '<span id="ac-min" class="ac-tb" data-nodrag="1" style="color:#ffd700;">－</span></span></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:#bbb;margin-bottom:7px;font-family:monospace;flex-wrap:wrap;">' +
      '<span id="ac-debug">連線:' + (g ? '正常' : '尋找中') + ' | 狀態:' + (g ? g.state : '-') + '</span>' +
      '<span id="ac-state" style="color:#7fd8be;font-weight:bold;">待命</span></div>' +
      '<div style="display:flex;gap:4px;margin-bottom:8px;">' +
      '<button id="ac-mtab-bot" class="ac-tab on">自動爬層</button>' +
      '<button id="ac-mtab-loot" class="ac-tab">詞綴 / 特定裝</button>' +
      '<button id="ac-mtab-shinra" class="ac-tab">神羅天征</button>' +
      '<button id="ac-mtab-overlord" class="ac-tab">大主宰</button></div>' +

      // === 分頁 1：自動爬層 ===
      '<div id="ac-mpane-bot">' +
      '<div style="margin-bottom:6px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;">' +
      '<label class="ac-inl"><input type="radio" name="ac-mode" value="highest" ' + (cfg.mode === 'highest' ? 'checked' : '') + '> 衝最高層</label>' +
      '<label class="ac-inl"><input type="radio" name="ac-mode" value="replay" ' + (cfg.mode === 'replay' ? 'checked' : '') + '> 重玩第 <input id="ac-floor" type="number" inputmode="numeric" value="' + cfg.replayFloor + '" min="1" style="width:54px;"> 層</label></div>' +
      '<label class="ac-chk" style="margin-bottom:7px;color:#ffb48a;"><input type="checkbox" id="ac-stop-full" ' + (cfg.stopOnFullInv ? 'checked' : '') + '> 偵測到物品欄已滿時停止掛機</label>' +

      '<div class="ac-box">' +
      '<div style="color:#ff9ee2;font-size:12px;font-weight:bold;margin-bottom:5px;">特殊關卡獨立設定 (✓=優先 / ✗=跳過)</div>' +
      '<div id="ac-sp-box" style="display:flex;flex-direction:column;gap:5px;"></div>' +
      '</div>' +

      '<label class="ac-chk" style="margin-bottom:4px;color:#ffd700;"><input type="checkbox" id="ac-bkey" ' + (cfg.balanceKeys ? 'checked' : '') + '> 依鑰匙缺口補平衡 (恐懼/憎恨/毀滅)</label>' +
      '<div id="ac-key-info" style="font-size:12px;color:#ccc;margin-bottom:8px;padding-left:24px;font-family:monospace;">鑰匙：讀取中...</div>' +

      '<div class="ac-box">' +
      '<label class="ac-chk" style="color:#ffd700;font-weight:bold;margin-bottom:3px;"><input type="checkbox" id="ac-loot-on" ' + (cfg.lootOn ? 'checked' : '') + '> 啟用自動吸取與過濾</label>' +
      '<div style="font-size:12px;color:#bbb;margin-bottom:7px;padding-left:24px;">精華、鑰匙與三王器官(角/眼/腦)必撿保留</div>' +
      '<div style="display:flex;flex-direction:column;gap:7px;">' +
      '<label class="ac-chk" style="color:#9fd3ff;"><input type="radio" name="ac-gmode" value="all" ' + (cfg.gearMode === 'all' ? 'checked' : '') + '> 裝備全吸 (依篩選拾取)</label>' +
      '<label class="ac-chk" style="color:#a8f0cf;"><input type="radio" name="ac-gmode" value="usr" ' + (cfg.gearMode === 'usr' ? 'checked' : '') + '> 只撿暗金 / 套裝 / 符文 (依篩選拾取)</label>' +
      '<label class="ac-chk" style="color:#ffd700;"><input type="radio" name="ac-gmode" value="filter" ' + (cfg.gearMode === 'filter' ? 'checked' : '') + '> 詞綴 / 特定裝過濾 (達標進包，未達標全賣)</label>' +
      '</div><div id="ac-filter-tip" style="color:#9f9;font-size:12px;margin-top:7px;word-break:break-all;"></div></div>' +

      '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:9px;">' +
      '<label class="ac-chk" style="color:#e5b869;"><input type="checkbox" id="ac-chest" ' + (cfg.autoChest ? 'checked' : '') + '> 自動開寶箱</label>' +
      '<label class="ac-chk" style="color:#7fd8be;"><input type="checkbox" id="ac-low" ' + (cfg.lowPower ? 'checked' : '') + '> 戰鬥省電模式</label>' +
      '<label class="ac-chk" style="color:#9fd3ff;"><input type="checkbox" id="ac-ap" ' + (cfg.antiPause ? 'checked' : '') + '> 防切窗暫停與自動繼續</label>' +
      '</div>' +
      '<button id="ac-btn" class="ac-w" style="padding:10px;background:#8c2d19;color:#fff;border:1px solid #c94a30;font-weight:bold;font-size:15px;">啟動自動掛機</button></div>' +

      // === 分頁 2：詞綴 / 特定裝查詢 ===
      '<div id="ac-mpane-loot" style="display:none;">' +
      '<div class="ac-box">' +
      '<div style="color:#ffd700;font-weight:bold;margin-bottom:5px;">特定裝關鍵字 (最多 5 個，不比對底材)</div>' +
      '<div style="display:flex;gap:6px;">' +
      '<input id="ac-kw-inp" type="text" placeholder="輸入中/英文名聯想候補..." style="flex:1;min-width:0;">' +
      '<button id="ac-kw-add" style="padding:4px 12px;background:#2d2518;color:#ffd700;border:1px solid #755b32;flex-shrink:0;">加入</button></div>' +
      '<div id="ac-kw-drop"></div>' +
      '<div id="ac-kw-tags" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;"></div></div>' +
      '<div class="ac-box">' +
      '<div style="color:#7fd8be;font-weight:bold;margin-bottom:5px;">詞綴條件組 (最多 5 組，任一組命中即撿)</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
      '<select id="d2-slot" style="flex:1;min-width:0;color:#ffd700;border-color:#6e5a35;">' +
      Object.entries(slotMeta).map(([k, v]) => '<option value="' + k + '" ' + (B.slot === k ? 'selected' : '') + '>' + v.label + '</option>').join('') +
      '</select><select id="d2-cls" style="width:92px;flex-shrink:0;color:#9fd3ff;">' +
      clsKeys.map((k, i) => '<option value="' + k + '" ' + (B.cls === k ? 'selected' : '') + '>' + clsNames[i] + '</option>').join('') +
      '</select></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
      '<input id="d2-search" type="text" placeholder="搜尋詞綴 (例: 全抗, 生命)..." style="flex:1;min-width:0;">' +
      '<select id="d2-match" style="width:112px;flex-shrink:0;color:#ffd700;">' +
      [['all', '全部符合'], ['any', '任一(複選)'], ['2', '中2條(複選)'], ['3', '中3條(複選)']].map(([k, n]) => '<option value="' + k + '" ' + (B.match === k ? 'selected' : '') + '>' + n + '</option>').join('') +
      '</select></div><div id="d2-affix-box"></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
      '<button id="d2-add-grp" style="flex:2;padding:7px 6px;background:#243b30;color:#9ff0c8;border:1px solid #418566;font-weight:bold;">+ 新增篩選組 (0/5)</button>' +
      '<button id="d2-clear-b" style="flex:1;padding:7px 6px;background:#2b1a1a;color:#f99;border:1px solid #6e3535;">清空勾選</button></div>' +
      '<div id="d2-grp-tags" style="display:flex;flex-direction:column;gap:5px;"></div></div>' +
      '<button id="d2-apply-b" class="ac-w" style="padding:10px 6px;background:#163322;color:#7f9;border:1px solid #3d8c5a;font-weight:bold;font-size:15px;">套用查詢過濾</button>' +
      '<div id="d2-st" style="font-size:12px;color:#8f8;margin-top:7px;padding-top:6px;border-top:1px solid #2e2618;word-break:break-all;"></div></div>' +

      // === 分頁 3：神羅天征 ===
      '<div id="ac-mpane-shinra" style="display:none;">' +
      '<div class="ac-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
      '<span style="color:#ffd700;font-weight:bold;">神羅天征（自動吸怪・變速同步）</span>' +
      '<span id="sr-link-badge" style="font-size:12px;color:#9fd3ff;font-family:monospace;">1.00x / 1000ms</span></div>' +
      '<div id="sr-status-desc" style="font-size:12px;color:#bbb;margin-bottom:8px;line-height:1.45;">狀態讀取中...</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:8px;">' +
      '<button id="sr-toggle-btn" style="flex:2;padding:9px 8px;background:#8c2d19;color:#fff;border:1px solid #c94a30;font-weight:bold;">開啟神羅天征</button>' +
      '<button id="sr-anchor-btn" style="flex:1.4;padding:9px 8px;background:#2d2518;color:#ffd700;border:1px solid #8c6d3f;font-weight:bold;">更新定點座標</button></div>' +
      '<div style="display:flex;gap:6px;">' +
      '<button class="ac-sr-mode" data-m="anchor">定點模式</button>' +
      '<button class="ac-sr-mode" data-m="ring">環繞模式</button>' +
      '<button class="ac-sr-mode" data-m="wave">層波模式</button></div>' +
      '</div>' +

      '<div class="ac-box">' +
      '<div style="color:#7fd8be;font-weight:bold;margin-bottom:4px;">模式參數自訂</div>' +
      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">定點模式距離 (步進 50)</span>' +
      '<span style="display:inline-flex;align-items:center;gap:6px;">' +
      '<button id="sr-dist-dec" class="ac-step-btn">-50</button>' +
      '<span id="sr-dist-val" style="min-width:46px;text-align:center;color:#ffd700;font-weight:bold;font-family:monospace;">200</span>' +
      '<button id="sr-dist-inc" class="ac-step-btn">+50</button></span></div>' +

      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">環繞模式距離 (步進 50)</span>' +
      '<span style="display:inline-flex;align-items:center;gap:6px;">' +
      '<button id="sr-ring-dec" class="ac-step-btn">-50</button>' +
      '<span id="sr-ring-val" style="min-width:46px;text-align:center;color:#ffd700;font-weight:bold;font-family:monospace;">135</span>' +
      '<button id="sr-ring-inc" class="ac-step-btn">+50</button></span></div>' +

      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">層波一次吸怪數量 (步進 5)</span>' +
      '<span style="display:inline-flex;align-items:center;gap:6px;">' +
      '<button id="sr-wave-dec" class="ac-step-btn">-5</button>' +
      '<span id="sr-wave-val" style="min-width:46px;text-align:center;color:#ffd700;font-weight:bold;font-family:monospace;">15</span>' +
      '<button id="sr-wave-inc" class="ac-step-btn">+5</button></span></div>' +
      '</div>' +
      '<div id="sr-feedback" style="font-size:12px;color:#9f9;min-height:18px;"></div>' +
      '</div>' +

      // === 分頁 4：大主宰 ===
      '<div id="ac-mpane-overlord" style="display:none;">' +
      '<div class="ac-box">' +
      '<div style="color:#7fd8be;font-weight:bold;margin-bottom:5px;">獨立加速助手 (未啟用大主宰亦可手動調整生效)</div>' +
      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">目前生效倍率</span>' +
      '<span style="display:inline-flex;align-items:center;gap:6px;">' +
      '<button id="ol-live-dec" class="ac-step-btn">-0.25</button>' +
      '<span id="ol-live-val" style="min-width:52px;text-align:center;color:#4ade80;font-weight:bold;font-family:monospace;">1.00x</span>' +
      '<button id="ol-live-inc" class="ac-step-btn">+0.25</button>' +
      '<button id="ol-live-reset" class="ac-step-btn" style="color:#cbd5e1;">1.0x</button></span></div>' +
      '<div id="ol-spd-status" style="font-size:12px;color:#94a3b8;margin-top:4px;font-family:monospace;">存檔限流監控中 (1.00x ~ 3.00x)</div>' +
      '</div>' +

      '<div class="ac-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
      '<label class="ac-chk" style="color:#ffd700;font-weight:bold;font-size:15px;"><input type="checkbox" id="ol-enable" ' + (cfg.overlordOn ? 'checked' : '') + '> 啟用大主宰自動循環</label>' +
      '<span id="ol-spd-badge" style="font-size:12px;color:#ffd700;font-family:monospace;">目標: ' + cfg.overlordSpeed.toFixed(2) + 'x</span></div>' +
      '<div style="font-size:12px;color:#bbb;line-height:1.45;margin-bottom:6px;">勾選後依設定倍率自動加速並累計遊戲內時間；達標回羅格營地時退至主畫面休息，時間到再進營地繼續掛機循環。</div>' +
      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">大主宰啟動倍率</span>' +
      '<span style="display:inline-flex;align-items:center;gap:6px;">' +
      '<button id="ol-spd-dec" class="ac-step-btn">-0.25</button>' +
      '<span id="ol-spd-val" style="min-width:52px;text-align:center;color:#ffd700;font-weight:bold;font-family:monospace;">' + cfg.overlordSpeed.toFixed(2) + 'x</span>' +
      '<button id="ol-spd-inc" class="ac-step-btn">+0.25</button>' +
      '<button id="ol-spd-reset" class="ac-step-btn" style="color:#cbd5e1;">1.0x</button></span></div>' +
      '</div>' +

      '<div class="ac-box">' +
      '<div style="color:#ff9ee2;font-weight:bold;margin-bottom:6px;">循環時間設定</div>' +
      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">遊戲內累計遊玩時間</span>' +
      '<span style="display:inline-flex;align-items:center;gap:5px;">' +
      '<input id="ol-play-h" type="number" inputmode="numeric" min="0" max="999" value="' + cfg.overlordPlayHours + '" style="width:54px;text-align:center;color:#ffd700;">' +
      '<span style="color:#ccc;">小時</span>' +
      '<input id="ol-play-m" type="number" inputmode="numeric" min="0" max="59" value="' + cfg.overlordPlayMins + '" style="width:54px;text-align:center;color:#ffd700;">' +
      '<span style="color:#ccc;">分鐘</span>' +
      '</span></div>' +

      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">主畫面休息等待時間</span>' +
      '<span style="display:inline-flex;align-items:center;gap:5px;">' +
      '<input id="ol-rest-m" type="number" inputmode="numeric" min="1" max="1440" value="' + cfg.overlordRestMins + '" style="width:66px;text-align:center;color:#7fd8be;">' +
      '<span style="color:#ccc;">分鐘</span>' +
      '</span></div>' +
      '</div>' +

      '<div class="ac-box" style="background:#151820;border-color:#3a4a63;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">' +
      '<span style="color:#9fd3ff;font-weight:bold;">大主宰即時進度</span>' +
      '<button id="ol-reset-timer" style="padding:3px 9px;background:#2b1a1a;color:#f99;border:1px solid #6e3535;font-size:12px;">重置計時</button></div>' +
      '<div id="ol-progress-txt" style="font-size:13px;color:#f2e9d8;font-family:monospace;line-height:1.55;">狀態：尚未啟用大主宰</div>' +
      '</div>' +
      '</div>';

    wrap.appendChild(fab);
    wrap.appendChild(box);
    const mountRoot = getMount();
    if (!mountRoot) { alert('網頁尚未載入完成'); return; }
    mountRoot.appendChild(wrap);

    const stEl = D.getElementById('ac-state');
    const dbgEl = D.getElementById('ac-debug');
    const keyInfoEl = D.getElementById('ac-key-info');
    const btnEl = D.getElementById('ac-btn');
    const spBoxEl = D.getElementById('ac-sp-box');
    const bkeyEl = D.getElementById('ac-bkey');
    const stopFullEl = D.getElementById('ac-stop-full');
    const chestEl = D.getElementById('ac-chest');
    const lowEl = D.getElementById('ac-low');
    const apEl = D.getElementById('ac-ap');
    const setStatus = t => { stEl.textContent = t; stEl.title = t; };

    // ==================== 特殊關卡獨立設定 UI (僅 ✓ 優先 / ✗ 跳過) ====================
    const specialDefs = [
      { key: 'cow', name: '乳牛關' },
      { key: 'torch', name: '火炬關卡' }
    ];

    const renderSpecials = () => {
      if (!spBoxEl) return;
      spBoxEl.innerHTML = '';
      specialDefs.forEach(sp => {
        const st = cfg.specialState[sp.key] === 1 ? 1 : -1;
        cfg.specialState[sp.key] = st;
        const row = D.createElement('div');
        row.className = 'ac-sp-row';
        const mark = D.createElement('span');
        mark.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:1px solid #777;border-radius:3px;font-weight:bold;margin-right:7px;background:#222;flex-shrink:0;color:' + (st === 1 ? '#7fd8be' : '#ff6b6b') + ';';
        mark.textContent = st === 1 ? '✓' : '✗';
        const left = D.createElement('span');
        left.style.cssText = 'display:inline-flex;align-items:center;font-size:13px;color:' + (st === 1 ? '#7fd8be' : '#ff8a8a') + ';';
        left.appendChild(mark);
        left.appendChild(D.createTextNode(sp.name));
        const hint = D.createElement('span');
        hint.style.cssText = 'font-size:12px;color:#999;flex-shrink:0;';
        hint.textContent = st === 1 ? '優先' : '跳過';
        row.onclick = () => {
          cfg.specialState[sp.key] = st === 1 ? -1 : 1;
          saveCfg();
          renderSpecials();
        };
        row.appendChild(left);
        row.appendChild(hint);
        spBoxEl.appendChild(row);
      });
    };
    renderSpecials();

    // ==================== 視窗縮放、位置與分頁切換 ====================
    const getVp = () => ({
      vw: D.documentElement.clientWidth || W.innerWidth,
      vh: D.documentElement.clientHeight || W.innerHeight
    });

    const clampActiveRect = (persistFab = false) => {
      if (!wrap.isConnected || wrap.style.display === 'none') return;
      const { vw, vh } = getVp();
      const targetEl = box.style.display !== 'none' ? box : fab;
      const r = targetEl.getBoundingClientRect();
      const w = r.width || 60;
      const h = r.height || 40;
      const maxL = Math.max(4, vw - w - 4);
      const maxT = Math.max(4, vh - h - 4);
      let l = parseFloat(wrap.style.left);
      let t = parseFloat(wrap.style.top);
      if (isNaN(l)) l = 12;
      if (isNaN(t)) t = 12;
      const cl = Math.max(4, Math.min(maxL, l));
      const ct = Math.max(4, Math.min(maxT, t));
      wrap.style.left = cl + 'px';
      wrap.style.top = ct + 'px';
      if (persistFab) {
        cfg.fabPos.left = cl;
        cfg.fabPos.top = ct;
      }
    };

    const centerPanel = () => {
      if (!wrap.isConnected || wrap.style.display === 'none' || box.style.display === 'none') return;
      const { vw, vh } = getVp();
      const r = box.getBoundingClientRect();
      const left = Math.max(4, Math.round((vw - r.width) / 2));
      const top = Math.max(4, Math.round((vh - r.height) / 2));
      wrap.style.left = left + 'px';
      wrap.style.top = top + 'px';
    };

    const applyFabPos = () => {
      if (!wrap.isConnected || wrap.style.display === 'none' || fab.style.display === 'none') return;
      wrap.style.left = (cfg.fabPos.left ?? 12) + 'px';
      wrap.style.top = (cfg.fabPos.top ?? 12) + 'px';
      clampActiveRect(true);
    };

    const clampOrCenter = () => {
      if (!wrap.isConnected || wrap.style.display === 'none') return;
      if (box.style.display !== 'none') centerPanel();
      else applyFabPos();
    };
    W.__acClamp = clampOrCenter;

    if (!W.__acResHooked) {
      W.__acResHooked = true;
      W.addEventListener('resize', () => {
        if (D.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(D.activeElement.tagName)) return;
        W.__acClamp?.();
      });
      W.addEventListener('orientationchange', () => setTimeout(() => W.__acClamp?.(), 150));
    }

    const applyUiStyle = () => {
      const { vw, vh } = getVp();
      wrap.style.transform = 'scale(' + cfg.scale + ')';
      box.style.maxWidth = Math.max(240, Math.floor((vw - 12) / cfg.scale)) + 'px';
      box.style.maxHeight = Math.max(260, Math.floor((vh - 16) / cfg.scale)) + 'px';
      box.style.opacity = cfg.dim ? '0.55' : '1';
      clampOrCenter();
    };

    D.getElementById('ac-zm-out').onclick = () => {
      cfg.scale = Math.max(0.75, +(cfg.scale - 0.1).toFixed(2));
      applyUiStyle();
      saveCfg();
    };
    D.getElementById('ac-zm-in').onclick = () => {
      cfg.scale = Math.min(1.35, +(cfg.scale + 0.1).toFixed(2));
      applyUiStyle();
      saveCfg();
    };
    D.getElementById('ac-op').onclick = () => {
      cfg.dim = !cfg.dim;
      box.style.opacity = cfg.dim ? '0.55' : '1';
      saveCfg();
    };

    const mTabBot = D.getElementById('ac-mtab-bot');
    const mTabLoot = D.getElementById('ac-mtab-loot');
    const mTabShinra = D.getElementById('ac-mtab-shinra');
    const mTabOverlord = D.getElementById('ac-mtab-overlord');
    const mPaneBot = D.getElementById('ac-mpane-bot');
    const mPaneLoot = D.getElementById('ac-mpane-loot');
    const mPaneShinra = D.getElementById('ac-mpane-shinra');
    const mPaneOverlord = D.getElementById('ac-mpane-overlord');

    const switchTab = tabName => {
      mPaneBot.style.display = tabName === 'bot' ? 'block' : 'none';
      mPaneLoot.style.display = tabName === 'loot' ? 'block' : 'none';
      mPaneShinra.style.display = tabName === 'shinra' ? 'block' : 'none';
      mPaneOverlord.style.display = tabName === 'overlord' ? 'block' : 'none';
      mTabBot.classList.toggle('on', tabName === 'bot');
      mTabLoot.classList.toggle('on', tabName === 'loot');
      mTabShinra.classList.toggle('on', tabName === 'shinra');
      mTabOverlord.classList.toggle('on', tabName === 'overlord');
      if (tabName === 'shinra') renderShinraUI();
      if (tabName === 'overlord') renderOverlordUI();
      centerPanel();
    };
    mTabBot.onclick = () => switchTab('bot');
    mTabLoot.onclick = () => switchTab('loot');
    mTabShinra.onclick = () => switchTab('shinra');
    mTabOverlord.onclick = () => switchTab('overlord');

    const bindDrag = (el, isFab, onClick) => {
      let dragged = false, sx = 0, sy = 0, ox = 0, oy = 0, pid = null, active = false;
      const isND = t => Boolean(t && t.closest && t.closest('[data-nodrag]'));
      const start = (cx, cy, e) => {
        if (isND(e.target)) return false;
        dragged = false; active = true; sx = cx; sy = cy;
        const r = wrap.getBoundingClientRect();
        ox = r.left; oy = r.top;
        return true;
      };
      const move = (cx, cy) => {
        if (!active) return;
        if (Math.abs(cx - sx) > 8 || Math.abs(cy - sy) > 8) {
          dragged = true;
          wrap.style.left = (ox + cx - sx) + 'px';
          wrap.style.top = (oy + cy - sy) + 'px';
          clampActiveRect(isFab);
        }
      };
      const end = () => {
        if (!active) return;
        active = false;
        try { if (pid !== null) el.releasePointerCapture?.(pid); } catch (x) {}
        pid = null;
        if (dragged) {
          clampActiveRect(isFab);
          if (isFab) saveCfg();
        }
        if (!dragged && onClick) onClick();
      };
      if (W.PointerEvent) {
        el.addEventListener('pointerdown', e => {
          if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
          if (!start(e.clientX, e.clientY, e)) return;
          pid = e.pointerId;
          try { el.setPointerCapture?.(pid); } catch (x) {}
        });
        el.addEventListener('pointermove', e => { if (active && (pid === null || e.pointerId === pid)) move(e.clientX, e.clientY); });
        el.addEventListener('pointerup', e => { if (active && (pid === null || e.pointerId === pid)) end(); });
        el.addEventListener('pointercancel', () => { active = false; pid = null; });
      } else {
        el.addEventListener('touchstart', e => { const t = e.touches && e.touches[0]; if (t && start(t.clientX, t.clientY, e)) e.preventDefault(); }, { passive: false });
        W.addEventListener('touchmove', e => { const t = e.touches && e.touches[0]; if (active && t) { e.preventDefault(); move(t.clientX, t.clientY); } }, { passive: false });
        W.addEventListener('touchend', () => end());
        W.addEventListener('touchcancel', () => { active = false; });
        el.addEventListener('mousedown', e => {
          if (e.button !== 0 || !start(e.clientX, e.clientY, e)) return;
          const mm = ev => move(ev.clientX, ev.clientY);
          const mu = () => { W.removeEventListener('mousemove', mm); W.removeEventListener('mouseup', mu); end(); };
          W.addEventListener('mousemove', mm);
          W.addEventListener('mouseup', mu);
        });
      }
    };
    bindDrag(D.getElementById('ac-drag'), false, null);
    bindDrag(fab, true, () => { fab.style.display = 'none'; box.style.display = 'block'; applyUiStyle(); });
    D.getElementById('ac-min').onclick = () => { box.style.display = 'none'; fab.style.display = 'flex'; applyFabPos(); };

    // ==================== 大主宰與獨立變速分頁 UI 與控制 ====================
    const olEnableEl = D.getElementById('ol-enable');
    const olLiveVal = D.getElementById('ol-live-val');
    const olSpdBadge = D.getElementById('ol-spd-badge');
    const olSpdVal = D.getElementById('ol-spd-val');
    const olSpdStatus = D.getElementById('ol-spd-status');
    const olPlayHEl = D.getElementById('ol-play-h');
    const olPlayMEl = D.getElementById('ol-play-m');
    const olRestMEl = D.getElementById('ol-rest-m');
    const olProgressTxt = D.getElementById('ol-progress-txt');

    const renderSpeedUI = () => {
      if (olLiveVal) {
        olLiveVal.textContent = `${speedState.current.toFixed(2)}x`;
        olLiveVal.style.color = speedState.isProtected ? '#f87171' : (speedState.current > 1.0 ? '#4ade80' : '#e2e8f0');
      }
      if (olSpdVal) olSpdVal.textContent = `${cfg.overlordSpeed.toFixed(2)}x`;
      if (olSpdBadge) {
        olSpdBadge.textContent = `目標: ${cfg.overlordSpeed.toFixed(2)}x`;
      }
      if (olSpdStatus) {
        if (speedState.isProtected) {
          olSpdStatus.style.color = '#f87171';
          olSpdStatus.textContent = '⚠️ 偵測到存檔 429 限流，已強制降至 1.00x 保護 15 秒';
        } else {
          olSpdStatus.style.color = '#94a3b8';
          olSpdStatus.textContent = cfg.overlordOn
            ? `大主宰聯動中 | 生效倍率: ${speedState.current.toFixed(2)}x`
            : `獨立加速模式 | 目前倍率: ${speedState.current.toFixed(2)}x`;
        }
      }
    };
    W.__acRenderSpeedUI = renderSpeedUI;

    const renderOverlordUI = () => {
      renderSpeedUI();
      if (!olProgressTxt) return;
      const playTarget = getPlayTargetMs();
      const restTarget = getRestTargetMs();

      if (!cfg.overlordOn) {
        olProgressTxt.style.color = '#aaa';
        olProgressTxt.innerHTML =
          `狀態：尚未啟用大主宰（可獨立使用上方倍率加速）<br>` +
          `設定目標：遊玩 ${fmtDuration(playTarget)} ／ 主畫面休息 ${cfg.overlordRestMins} 分鐘`;
        return;
      }

      if (overlordState.phase === 'resting') {
        const elapsedRest = overlordState.restStartAt ? (Date.now() - overlordState.restStartAt) : 0;
        const remainRest = Math.max(0, restTarget - elapsedRest);
        olProgressTxt.style.color = '#7fd8be';
        olProgressTxt.innerHTML =
          `階段：<b style="color:#ffd700;">主畫面休息倒數中</b><br>` +
          `剩餘等待：${fmtDuration(remainRest)} ／ 共 ${cfg.overlordRestMins} 分鐘`;
      } else if (overlordState.phase === 'pending_exit') {
        olProgressTxt.style.color = '#ff9ee2';
        olProgressTxt.innerHTML =
          `階段：<b style="color:#ff9ee2;">已達標，等待回羅格營地退至主畫面</b><br>` +
          `累計遊戲時間：${fmtDuration(overlordState.gamePlayMs)} ／ ${fmtDuration(playTarget)}`;
      } else {
        const remainPlay = Math.max(0, playTarget - overlordState.gamePlayMs);
        olProgressTxt.style.color = '#f2e9d8';
        olProgressTxt.innerHTML =
          `階段：<b style="color:#4ade80;">累積遊戲時間中 (${speedState.current.toFixed(2)}x)</b><br>` +
          `已累計：${fmtDuration(overlordState.gamePlayMs)} ／ 目標 ${fmtDuration(playTarget)} (剩 ${fmtDuration(remainPlay)})`;
      }
    };

    // 獨立手動調整目前生效倍率（未啟用大主宰亦可直接使用）
    D.getElementById('ol-live-dec').onclick = () => {
      setGameSpeed(speedState.current - 0.25, false);
      renderOverlordUI();
    };
    D.getElementById('ol-live-inc').onclick = () => {
      setGameSpeed(speedState.current + 0.25, false);
      renderOverlordUI();
    };
    D.getElementById('ol-live-reset').onclick = () => {
      setGameSpeed(1.0, false);
      renderOverlordUI();
    };

    const syncOverlordInputs = () => {
      let h = Math.max(0, Math.min(999, parseInt(olPlayHEl.value, 10) || 0));
      let m = Math.max(0, Math.min(59, parseInt(olPlayMEl.value, 10) || 0));
      if (h === 0 && m === 0) m = 1;
      cfg.overlordPlayHours = h;
      cfg.overlordPlayMins = m;
      olPlayHEl.value = String(h);
      olPlayMEl.value = String(m);

      const rm = Math.max(1, Math.min(1440, parseInt(olRestMEl.value, 10) || 30));
      cfg.overlordRestMins = rm;
      olRestMEl.value = String(rm);
      saveCfg();
      renderOverlordUI();
    };

    olPlayHEl.onchange = syncOverlordInputs;
    olPlayMEl.onchange = syncOverlordInputs;
    olRestMEl.onchange = syncOverlordInputs;

    D.getElementById('ol-spd-dec').onclick = () => {
      cfg.overlordSpeed = clampSpeed(cfg.overlordSpeed - 0.25);
      saveCfg();
      if (cfg.overlordOn && overlordState.phase !== 'resting') {
        setGameSpeed(cfg.overlordSpeed, false);
      }
      renderOverlordUI();
    };
    D.getElementById('ol-spd-inc').onclick = () => {
      cfg.overlordSpeed = clampSpeed(cfg.overlordSpeed + 0.25);
      saveCfg();
      if (cfg.overlordOn && overlordState.phase !== 'resting') {
        setGameSpeed(cfg.overlordSpeed, false);
      }
      renderOverlordUI();
    };
    D.getElementById('ol-spd-reset').onclick = () => {
      cfg.overlordSpeed = 1.0;
      saveCfg();
      if (cfg.overlordOn) {
        setGameSpeed(1.0, false);
      }
      renderOverlordUI();
    };

    D.getElementById('ol-reset-timer').onclick = () => {
      overlordState.gamePlayMs = 0;
      overlordState.lastTickAt = Date.now();
      overlordState.restStartAt = null;
      const cur = G();
      overlordState.phase = (cfg.overlordOn && cur?.state === 'select' && !cur?.camp) ? 'resting' : (cfg.overlordOn ? 'playing' : 'idle');
      if (overlordState.phase === 'resting') {
        overlordState.restStartAt = Date.now();
        setGameSpeed(1.0, false);
      } else if (cfg.overlordOn) {
        setGameSpeed(cfg.overlordSpeed, false);
      }
      renderOverlordUI();
    };

    olEnableEl.onchange = () => {
      cfg.overlordOn = olEnableEl.checked;
      saveCfg();
      const cur = G();
      if (cfg.overlordOn) {
        overlordState.gamePlayMs = 0;
        overlordState.lastTickAt = Date.now();
        if (cur?.state === 'select' && !cur?.camp) {
          overlordState.phase = 'resting';
          overlordState.restStartAt = Date.now();
          setGameSpeed(1.0, false);
        } else {
          overlordState.phase = 'playing';
          overlordState.restStartAt = null;
          setGameSpeed(cfg.overlordSpeed, false);
        }
        if (!cfg.running) {
          btnEl.click();
        }
      } else {
        overlordState.phase = 'idle';
        overlordState.gamePlayMs = 0;
        overlordState.lastTickAt = null;
        overlordState.restStartAt = null;
        renderSpeedUI();
      }
      renderOverlordUI();
    };

    if (cfg.overlordOn) {
      overlordState.phase = (g?.state === 'select' && !g?.camp) ? 'resting' : 'playing';
      overlordState.lastTickAt = Date.now();
      if (overlordState.phase === 'resting') {
        overlordState.restStartAt = Date.now();
        setGameSpeed(1.0, false);
      } else {
        setGameSpeed(cfg.overlordSpeed, false);
      }
    }
    renderOverlordUI();

    // ==================== 神羅天征分頁 UI 與控制 ====================
    const srToggleBtn = D.getElementById('sr-toggle-btn');
    const srAnchorBtn = D.getElementById('sr-anchor-btn');
    const srStatusDesc = D.getElementById('sr-status-desc');
    const srLinkBadge = D.getElementById('sr-link-badge');
    const srDistVal = D.getElementById('sr-dist-val');
    const srRingVal = D.getElementById('sr-ring-val');
    const srWaveVal = D.getElementById('sr-wave-val');
    const srFeedback = D.getElementById('sr-feedback');
    const srModeBtns = Array.from(box.querySelectorAll('.ac-sr-mode'));

    let srFbTimer = null;
    const setSrFeedback = (msg, color = '#9f9') => {
      if (!srFeedback) return;
      srFeedback.style.color = color;
      srFeedback.textContent = msg;
      clearTimeout(srFbTimer);
      srFbTimer = setTimeout(() => { if (srFeedback) srFeedback.textContent = ''; }, 2400);
    };

    const getModeLabel = m => (m === 'ring' ? '環繞模式' : m === 'wave' ? '層波模式' : '定點模式');

    const renderShinraUI = () => {
      const { linked, speed, intervalMs } = getPullIntervalMs();
      const linkText = linked ? `${speed.toFixed(2)}x` : '1.00x(預設)';
      const actualText = shinraState.lastActualGapMs != null ? ` / 實測 ${shinraState.lastActualGapMs}ms` : '';
      if (srLinkBadge) srLinkBadge.textContent = `${linkText} ・ ${intervalMs}ms${actualText}`;

      if (srToggleBtn) {
        srToggleBtn.textContent = cfg.shinraAuto ? '關閉神羅天征 (運行中)' : '開啟神羅天征';
        srToggleBtn.style.background = cfg.shinraAuto ? '#2e6b3e' : '#8c2d19';
        srToggleBtn.style.borderColor = cfg.shinraAuto ? '#47a360' : '#c94a30';
      }

      if (srAnchorBtn) {
        srAnchorBtn.textContent = cfg.shinraMode === 'anchor' ? '更新怪物定點座標' : (cfg.shinraMode === 'ring' ? '立即環繞吸怪' : '重整層波群組');
      }

      srModeBtns.forEach(b => {
        b.classList.toggle('on', b.dataset.m === cfg.shinraMode);
      });

      if (srDistVal) srDistVal.textContent = String(cfg.shinraAnchorDist);
      if (srRingVal) srRingVal.textContent = String(cfg.shinraRingRadius);
      if (srWaveVal) srWaveVal.textContent = String(cfg.shinraWaveBatch);

      if (srStatusDesc) {
        if (cfg.shinraMode === 'anchor') {
          srStatusDesc.textContent = shinraState.anchor
            ? `【定點模式】已鎖定座標 (${shinraState.anchor.x.toFixed(0)}, ${shinraState.anchor.y.toFixed(0)})，距離角色右側 ${cfg.shinraAnchorDist}`
            : `【定點模式】尚未鎖定座標（首次吸怪或按「更新怪物定點座標」將鎖定角色右側 ${cfg.shinraAnchorDist}）`;
        } else if (cfg.shinraMode === 'ring') {
          srStatusDesc.textContent = `【環繞模式】以角色為中心圍成圓圈（半徑距離 ${cfg.shinraRingRadius}，隨角色移動）`;
        } else {
          srStatusDesc.textContent = `【層波模式】每次抓取 ${cfg.shinraWaveBatch} 隻至外圈 500，既有群組依序往內推進（500→300→100）`;
        }
      }
    };

    let shinraTimer = null;
    const scheduleNextPull = (immediate = false) => {
      if (shinraTimer) {
        clearTimeout(shinraTimer);
        shinraTimer = null;
      }
      const { intervalMs } = getPullIntervalMs();
      const delay = immediate ? 0 : intervalMs;
      shinraTimer = setTimeout(() => {
        if (cfg.shinraAuto && inRunShinra()) {
          const now = performance.now();
          if (shinraState.lastPullTs > 0) {
            shinraState.lastActualGapMs = Math.round(now - shinraState.lastPullTs);
          }
          shinraState.lastPullTs = now;
          pullEnemies(cfg.shinraAnchorDist, SHINRA_ANGLE, false);
        } else {
          shinraState.lastPullTs = 0;
          shinraState.lastActualGapMs = null;
        }
        if (mPaneShinra.style.display !== 'none') renderShinraUI();
        scheduleNextPull(false);
      }, delay);
    };

    if (W.__acShinraTimer) clearTimeout(W.__acShinraTimer);
    const wrapSchedule = (imm = false) => {
      scheduleNextPull(imm);
      W.__acShinraTimer = shinraTimer;
    };

    if (!W.__acShinraSpdHooked) {
      W.__acShinraSpdHooked = true;
      W.addEventListener('d2:speed-change', () => {
        if (mPaneShinra.style.display !== 'none') renderShinraUI();
        if (cfg.shinraAuto) wrapSchedule(false);
      });
    }

    srToggleBtn.onclick = () => {
      cfg.shinraAuto = !cfg.shinraAuto;
      shinraState.lastPullTs = 0;
      shinraState.lastActualGapMs = null;
      saveCfg();
      if (cfg.shinraAuto) wrapSchedule(true);
      renderShinraUI();
      setSrFeedback(cfg.shinraAuto ? `已開啟自動神羅天征（${getModeLabel(cfg.shinraMode)}）` : '已關閉自動神羅天征', cfg.shinraAuto ? '#7fd8be' : '#f99');
    };

    srAnchorBtn.onclick = () => {
      const w = getShinraWorld();
      if (cfg.shinraMode === 'wave') {
        resetWaveState();
        const res = pullWaveInward(w, cfg.shinraWaveBatch, WAVE_TIERS);
        renderShinraUI();
        setSrFeedback(res.ready ? `已重整層波群組（目前吸取 ${res.pulled} 隻怪）` : '尚未進入戰鬥或未抓到角色資料', res.ready ? '#ffd700' : '#f88');
        return;
      }
      if (cfg.shinraMode === 'ring') {
        const res = pullRingAroundPlayer(w, cfg.shinraRingRadius);
        renderShinraUI();
        setSrFeedback(res.ready ? `已依半徑 ${cfg.shinraRingRadius} 環繞吸取 ${res.pulled} 隻怪` : '尚未進入戰鬥或未抓到角色資料', res.ready ? '#ffd700' : '#f88');
        return;
      }
      const res = pullEnemies(cfg.shinraAnchorDist, SHINRA_ANGLE, true);
      renderShinraUI();
      setSrFeedback(res.ready ? `已更新定點座標 (${res.anchor.x.toFixed(0)}, ${res.anchor.y.toFixed(0)}) 並吸取 ${res.pulled} 隻怪` : '尚未進入戰鬥或未抓到角色資料', res.ready ? '#ffd700' : '#f88');
    };

    srModeBtns.forEach(btnM => {
      btnM.onclick = () => {
        const next = btnM.dataset.m;
        if (!['anchor', 'ring', 'wave'].includes(next)) return;
        cfg.shinraMode = next;
        if (next === 'wave') resetWaveState();
        saveCfg();
        if (cfg.shinraAuto && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, SHINRA_ANGLE, false);
        renderShinraUI();
        setSrFeedback(`已切換為【${getModeLabel(next)}】`);
      };
    });

    D.getElementById('sr-dist-dec').onclick = () => {
      cfg.shinraAnchorDist = Math.max(0, cfg.shinraAnchorDist - 50);
      saveCfg();
      if (shinraState.anchor && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, SHINRA_ANGLE, true);
      renderShinraUI();
    };
    D.getElementById('sr-dist-inc').onclick = () => {
      cfg.shinraAnchorDist = Math.min(2000, cfg.shinraAnchorDist + 50);
      saveCfg();
      if (shinraState.anchor && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, SHINRA_ANGLE, true);
      renderShinraUI();
    };

    D.getElementById('sr-ring-dec').onclick = () => {
      cfg.shinraRingRadius = Math.max(50, cfg.shinraRingRadius - 50);
      saveCfg();
      if (cfg.shinraMode === 'ring' && cfg.shinraAuto && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, SHINRA_ANGLE, false);
      renderShinraUI();
    };
    D.getElementById('sr-ring-inc').onclick = () => {
      cfg.shinraRingRadius = Math.min(2000, cfg.shinraRingRadius + 50);
      saveCfg();
      if (cfg.shinraMode === 'ring' && cfg.shinraAuto && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, SHINRA_ANGLE, false);
      renderShinraUI();
    };

    D.getElementById('sr-wave-dec').onclick = () => {
      cfg.shinraWaveBatch = Math.max(5, cfg.shinraWaveBatch - 5);
      saveCfg();
      renderShinraUI();
    };
    D.getElementById('sr-wave-inc').onclick = () => {
      cfg.shinraWaveBatch = Math.min(200, cfg.shinraWaveBatch + 5);
      saveCfg();
      renderShinraUI();
    };

    renderShinraUI();
    wrapSchedule(false);

    // ==================== 詞綴 / 特定裝過濾 UI ====================
    const formatGroupText = grp => {
      const slotName = slotMeta[grp.slot]?.label || grp.slot;
      const mTag = grp.match === 'any' ? '任一:' : (grp.match === '2' || grp.match === '3') ? ('中' + grp.match + '條:') : '';
      const rTxt = grp.rules.map(r => zhOf(r.stat) + '>=' + r.min).join(' + ');
      return slotName + ' [' + mTag + rTxt + ']';
    };

    const updSt = () => {
      const st = D.getElementById('d2-st');
      const fTip = D.getElementById('ac-filter-tip');
      const kwTxt = cfg.nameKws.length ? ('關鍵字(' + cfg.nameKws.join('/') + ')') : '';
      const grpTxt = cfg.filterGroups.length ? cfg.filterGroups.map(formatGroupText).join(' OR ') : '';
      const condTxt = [kwTxt, grpTxt].filter(Boolean).join(' OR ');

      if (fTip) {
        if (!cfg.lootOn) {
          fTip.style.color = '#aaa';
          fTip.textContent = '拾取過濾：已暫停';
        } else if (cfg.gearMode === 'all') {
          fTip.style.color = '#9fd3ff';
          fTip.textContent = '目前：裝備全吸（依篩選拾取）';
        } else if (cfg.gearMode === 'usr') {
          fTip.style.color = '#a8f0cf';
          fTip.textContent = '目前：只撿暗金 / 套裝 / 符文（依篩選拾取）';
        } else if (condTxt) {
          fTip.style.color = '#9f9';
          fTip.textContent = '達標進包：' + condTxt + '（未達標全賣）';
        } else {
          fTip.style.color = '#f88';
          fTip.textContent = '尚未設定條件，裝備將全部賣出';
        }
      }

      if (!st) return;
      if (!cfg.lootOn) { st.textContent = '拾取過濾：已暫停'; return; }
      if (cfg.gearMode === 'all') {
        st.textContent = '裝備模式：裝備全吸 (依篩選拾取)';
      } else if (cfg.gearMode === 'usr') {
        st.textContent = '裝備模式：只撿暗金 / 套裝 / 符文 (依篩選拾取)';
      } else {
        st.textContent = '裝備過濾：' + (condTxt || '無條件 (未達標全賣)');
      }
    };

    const kwInp = D.getElementById('ac-kw-inp');
    const kwDrop = D.getElementById('ac-kw-drop');
    const kwTags = D.getElementById('ac-kw-tags');

    const renderKwTags = () => {
      kwTags.innerHTML = cfg.nameKws.length
        ? cfg.nameKws.map((k, i) =>
            '<span class="ac-kw-tag"><span>' + esc(k) + '</span><span class="ac-kw-del" data-i="' + i + '">×</span></span>'
          ).join('')
        : '<span style="color:#999;font-size:12px;">尚未新增特定裝關鍵字</span>';
      kwTags.querySelectorAll('.ac-kw-del').forEach(el => {
        el.onclick = () => {
          cfg.nameKws.splice(Number(el.dataset.i), 1);
          renderKwTags();
          updSt();
          saveCfg();
        };
      });
    };

    const addKw = val => {
      const k = String(val || '').trim();
      if (!k) return;
      if (cfg.nameKws.some(x => x.toLowerCase() === k.toLowerCase())) { kwInp.value = ''; kwDrop.style.display = 'none'; return; }
      if (cfg.nameKws.length >= 5) { setStatus('特定裝關鍵字最多 5 個'); return; }
      cfg.nameKws.push(k);
      kwInp.value = '';
      kwDrop.style.display = 'none';
      renderKwTags();
      updSt();
      saveCfg();
    };

    const renderKwSuggest = qRaw => {
      const q = String(qRaw || '').trim().toLowerCase();
      if (!q) { kwDrop.style.display = 'none'; return; }
      const terms = q.split(/\s+/).filter(Boolean);
      const pool = collectSuggestPool();
      const hits = pool.filter(p => {
        const hay = (p.en + ' ' + p.zh).toLowerCase();
        return terms.every(t => hay.includes(t));
      }).slice(0, 20);
      if (!hits.length) { kwDrop.style.display = 'none'; return; }
      kwDrop.innerHTML = hits.map(p =>
        '<div class="ac-kw-opt" data-v="' + esc(p.zh || p.en) + '">' +
        '<span>' + esc(p.zh || p.en) + '</span><span style="color:#aaa;">' + esc(p.zh && p.en ? p.en : '') + '</span></div>'
      ).join('');
      kwDrop.style.display = 'block';
      kwDrop.querySelectorAll('.ac-kw-opt').forEach(el => {
        el.onclick = () => addKw(el.dataset.v);
      });
    };

    D.getElementById('ac-kw-add').onclick = () => addKw(kwInp.value);
    kwInp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addKw(kwInp.value); } });
    kwInp.oninput = () => renderKwSuggest(kwInp.value);
    renderKwTags();

    const grpTagsEl = D.getElementById('d2-grp-tags');
    const addGrpBtn = D.getElementById('d2-add-grp');

    const renderFilterGroups = () => {
      if (addGrpBtn) addGrpBtn.textContent = '+ 新增篩選組 (' + cfg.filterGroups.length + '/5)';
      if (!grpTagsEl) return;
      grpTagsEl.innerHTML = cfg.filterGroups.length
        ? cfg.filterGroups.map((grp, i) =>
            '<div class="ac-grp-tag"><span style="word-break:break-all;">' + esc(formatGroupText(grp)) + '</span>' +
            '<span class="ac-kw-del ac-grp-del" data-i="' + i + '">×</span></div>'
          ).join('')
        : '<span style="color:#999;font-size:12px;">尚未新增詞綴篩選組（勾選詞綴後按「新增篩選組」）</span>';

      grpTagsEl.querySelectorAll('.ac-grp-del').forEach(el => {
        el.onclick = () => {
          cfg.filterGroups.splice(Number(el.dataset.i), 1);
          renderFilterGroups();
          updSt();
          saveCfg();
        };
      });
    };

    const loadAffixTable = () => {
      const cls = B.cls || 'barbarian';
      const ci = Math.max(0, clsKeys.indexOf(cls));
      const csk = cls + 'Skills';
      const R = m => [['coldResist', m], ['fireResist', m], ['lightningResist', m], ['poisonResist', m]];
      const T = m => [['skilltab' + (ci * 3), m], ['skilltab' + (ci * 3 + 1), m], ['skilltab' + (ci * 3 + 2), m]];
      const fb = {
        sc: {
          p: [['allResist', 5], ...R(11), ['mana', 17], ['attackRatingPoints', 36], ['maxDamage', 3], ['lightningMaxDamage', 71], ['fireMaxDamage', 29], ['coldMaxDamage', 20], ['poisonMaxDamage', 313], ['defense', 30]],
          s: [['life', 20], ['frw', 3], ['fhr', 5], ['magicFind', 7], ['goldFind', 10], ['strength', 2], ['dexterity', 2]]
        },
        gc: {
          p: [...T(1), ['allResist', 15], ...R(30), ['mana', 59], ['attackRatingPoints', 132], ['maxDamage', 10], ['lightningMaxDamage', 45]],
          s: [['life', 45], ['fhr', 12], ['frw', 7], ['strength', 6], ['dexterity', 6], ['goldFind', 40], ['magicFind', 12]]
        },
        jewel_m: {
          p: [['enhancedDamage', 40], ['allResist', 10], ...R(30), ['maxDamage', 15], ['mana', 20], ['attackRatingPoints', 60], ['lightningMaxDamage', 100], ['fireMaxDamage', 50]],
          s: [['attackSpeed', 15], ['strength', 9], ['dexterity', 9], ['life', 20], ['fhr', 7], ['minDamage', 8], ['maxDamage', 15], ['magicFind', 10], ['goldFind', 30]]
        },
        jewel: {
          p: [['enhancedDamage', 30], ['allResist', 10], ...R(30), ['mana', 20], ['attackRatingPoints', 60], ['defense', 40]],
          s: [['strength', 9], ['dexterity', 9], ['fhr', 7], ['life', 20], ['minDamage', 8], ['maxDamage', 15], ['magicFind', 10], ['goldFind', 30]]
        },
        helm: {
          p: [[csk, 2], ...T(2), ['allResist', 20], ...R(40), ['mana', 90], ['sockets', 2], ['enhancedDefense', 100]],
          s: [['fcr', 20], ['frw', 30], ['life', 60], ['strength', 30], ['dexterity', 20], ['lifeLeech', 8], ['manaLeech', 8], ['magicFind', 25]]
        },
        amulet: {
          p: [[csk, 2], ...T(2), ['allResist', 20], ...R(40), ['mana', 90]],
          s: [['fcr', 10], ['lifeLeech', 6], ['manaLeech', 8], ['life', 60], ['strength', 30], ['dexterity', 20], ['magicFind', 25], ['goldFind', 80]]
        },
        ring: {
          p: [['allResist', 11], ...R(30), ['mana', 90], ['attackRatingPoints', 120]],
          s: [['fcr', 10], ['lifeLeech', 8], ['manaLeech', 6], ['life', 40], ['strength', 20], ['dexterity', 15], ['magicFind', 15], ['goldFind', 40]]
        },
        boots: {
          p: [...R(40), ['mana', 40], ['enhancedDefense', 100]],
          s: [['frw', 30], ['fhr', 10], ['dexterity', 9], ['magicFind', 25], ['goldFind', 80]]
        },
        gloves: {
          p: [...R(30), ['mana', 40], ['enhancedDefense', 100]],
          s: [['attackSpeed', 20], ['lifeLeech', 3], ['manaLeech', 3], ['strength', 15], ['dexterity', 15], ['magicFind', 25], ['goldFind', 80]]
        },
        belt: {
          p: [...R(30), ['mana', 30], ['enhancedDefense', 100]],
          s: [['fhr', 24], ['life', 60], ['strength', 30], ['replenishLife', 10], ['goldFind', 80]]
        }
      }[B.slot] || { p: [], s: [] };

      B.cache[B.slot] = {
        prefix: fb.p.map(([st, mx]) => ({ stat: mapStat(st), max: mx })),
        suffix: fb.s.map(([st, mx]) => ({ stat: mapStat(st), max: mx }))
      };
    };

    const renderAffixes = () => {
      const boxA = D.getElementById('d2-affix-box');
      if (!B.cache[B.slot]) loadAffixTable();
      const data = B.cache[B.slot];
      const kw = (B.search || '').trim().toLowerCase();

      const mkRow = (item, grp) => {
        const label = zhOf(item.stat);
        if (kw && !label.toLowerCase().includes(kw) && !item.stat.toLowerCase().includes(kw)) return '';
        const store = grp === 'pre' ? B.pre : B.suf;
        const chk = store[item.stat] !== undefined;
        const defV = item.max === 1 ? 1 : Math.max(1, Math.round(item.max * 0.8));
        const val = chk ? store[item.stat] : defV;
        return '<div class="ac-row">' +
          '<label><input type="checkbox" class="d2-afx-chk" data-g="' + grp + '" data-s="' + item.stat + '" ' + (chk ? 'checked' : '') + '> ' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + label + ' <span style="color:#ffd700;font-size:12px;">(頂:' + item.max + ')</span></span></label>' +
          '<span style="color:#aaa;font-size:12px;margin:0 2px;flex-shrink:0;">>=</span>' +
          '<input type="number" inputmode="numeric" class="d2-afx-val" data-g="' + grp + '" data-s="' + item.stat + '" value="' + val + '" style="width:54px;flex-shrink:0;color:#7fd;border-color:#555;"></div>';
      };

      const preHtml = data.prefix.map(x => mkRow(x, 'pre')).join('');
      const sufHtml = data.suffix.map(x => mkRow(x, 'suf')).join('');
      const hint = B.match === 'any' ? '任一勾選達標即符合'
        : (B.match === '2' || B.match === '3') ? ('至少符合 ' + B.match + ' 條即符合')
        : '勾選條件須全部達標';

      boxA.innerHTML =
        '<div style="color:#bbb;font-size:12px;margin-bottom:5px;">' + hint + '</div>' +
        '<div style="color:#ffd700;font-weight:bold;margin-bottom:3px;">[前綴] (' + data.prefix.length + '種)</div>' +
        (preHtml || '<div style="color:#888;">無符合詞綴</div>') +
        '<div style="color:#7fd;font-weight:bold;margin:8px 0 3px;border-top:1px dashed #3a3a3a;padding-top:5px;">[後綴] (' + data.suffix.length + '種)</div>' +
        (sufHtml || '<div style="color:#888;">無符合詞綴</div>');

      boxA.querySelectorAll('.d2-afx-chk').forEach(el => {
        el.onchange = () => {
          const s = el.dataset.s, grp = el.dataset.g;
          const store = grp === 'pre' ? B.pre : B.suf;
          const inp = boxA.querySelector('.d2-afx-val[data-g="' + grp + '"][data-s="' + s + '"]');
          if (el.checked) store[s] = Math.max(1, Number(inp.value) || 1);
          else delete store[s];
        };
      });
      boxA.querySelectorAll('.d2-afx-val').forEach(inp => {
        inp.onchange = () => {
          const s = inp.dataset.s, grp = inp.dataset.g;
          const store = grp === 'pre' ? B.pre : B.suf;
          if (store[s] !== undefined) store[s] = Math.max(1, Number(inp.value) || 1);
        };
      });
    };

    const addFilterGroup = () => {
      if (cfg.filterGroups.length >= 5) {
        setStatus('詞綴篩選組最多 5 組');
        return false;
      }
      const rules = allRules().map(([stat, min]) => ({ stat, min: Math.max(1, Number(min) || 1) }));
      if (!rules.length) {
        setStatus('請先勾選至少 1 個詞綴條件');
        return false;
      }
      cfg.filterGroups.push({
        slot: B.slot,
        cls: B.cls,
        match: B.match,
        rules
      });
      B.pre = {};
      B.suf = {};
      renderAffixes();
      renderFilterGroups();
      updSt();
      saveCfg();
      setStatus('已新增篩選組 (' + cfg.filterGroups.length + '/5)');
      return true;
    };

    loadAffixTable();
    renderAffixes();
    renderFilterGroups();

    D.getElementById('d2-slot').onchange = e => { B.slot = e.target.value; B.pre = {}; B.suf = {}; loadAffixTable(); renderAffixes(); saveCfg(); };
    D.getElementById('d2-cls').onchange = e => { B.cls = e.target.value; B.pre = {}; B.suf = {}; loadAffixTable(); renderAffixes(); saveCfg(); };
    D.getElementById('d2-search').oninput = e => { B.search = e.target.value; renderAffixes(); };
    D.getElementById('d2-match').onchange = e => { B.match = e.target.value; renderAffixes(); saveCfg(); };

    const syncGModeRadio = () => {
      box.querySelectorAll('input[name="ac-gmode"]').forEach(el => { el.checked = el.value === cfg.gearMode; });
    };

    addGrpBtn.onclick = () => addFilterGroup();
    D.getElementById('d2-clear-b').onclick = () => { B.pre = {}; B.suf = {}; renderAffixes(); };
    D.getElementById('d2-apply-b').onclick = () => {
      if (allRules().length > 0 && cfg.filterGroups.length < 5) {
        addFilterGroup();
      }
      cfg.lootOn = true;
      D.getElementById('ac-loot-on').checked = true;
      cfg.gearMode = 'filter';
      syncGModeRadio();
      updSt();
      saveCfg();
      switchTab('bot');
    };
    D.getElementById('ac-loot-on').onchange = e => { cfg.lootOn = e.target.checked; updSt(); saveCfg(); };
    box.querySelectorAll('input[name="ac-gmode"]').forEach(el => {
      el.onchange = () => { if (el.checked) { cfg.gearMode = el.value; updSt(); saveCfg(); } };
    });
    box.querySelectorAll('input[name="ac-mode"]').forEach(el => {
      el.onchange = () => { if (el.checked) { cfg.mode = el.value; saveCfg(); } };
    });
    D.getElementById('ac-floor').onchange = e => { cfg.replayFloor = Math.max(1, parseInt(e.target.value, 10) || 1); saveCfg(); };
    bkeyEl.onchange = () => { cfg.balanceKeys = bkeyEl.checked; saveCfg(); };
    stopFullEl.onchange = () => { cfg.stopOnFullInv = stopFullEl.checked; saveCfg(); };
    chestEl.onchange = () => { cfg.autoChest = chestEl.checked; saveCfg(); };
    lowEl.onchange = () => { cfg.lowPower = lowEl.checked; applyLowPower(); saveCfg(); };
    apEl.onchange = () => { cfg.antiPause = apEl.checked; saveCfg(); };

    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const isVis = el => Boolean(el && el.offsetParent !== null && !el.closest('#ac-wrap'));

    const autoResume = cur => {
      if (!cfg.antiPause || !cur) return false;
      if (cur.state === 'playing') {
        const btns = D.querySelectorAll('button,div,span,a,[role="button"]');
        for (let i = 0; i < btns.length; i++) {
          const el = btns[i];
          if (isVis(el) && el.children.length === 0) {
            const txt = (el.textContent || '').trim();
            if (/^(繼續|繼續遊戲|返回遊戲|继续|继续游戏|Resume|Continue)$/i.test(txt)) {
              setStatus('自動按繼續遊戲...');
              el.click();
              return true;
            }
          }
        }
      }
      const isPaused = cur.state === 'paused' || cur.stateNow === 'paused' || Boolean(cur.paused) || Boolean(cur.world?.paused);
      if (!isPaused) return false;
      setStatus('解除遊戲暫停...');
      try {
        if (typeof cur.resume === 'function') cur.resume();
        if (cur.state === 'paused' && typeof cur.frontend?.actions?.resume === 'function') {
          cur.frontend.actions.resume();
        }
      } catch (e) {}
      if (cur.state === 'paused' || cur.stateNow === 'paused') {
        try {
          cur.paused = false;
          if (cur.world) cur.world.paused = false;
        } catch (e) {}
      }
      return true;
    };

    W.__acTryResume = () => {
      try {
        const cur = G();
        if (cur) autoResume(cur);
      } catch (e) {}
    };

    const stopBotLoop = reasonMsg => {
      cfg.running = false;
      if (G()) G().walkTarget = null;
      btnEl.textContent = '啟動自動掛機';
      btnEl.style.background = '#8c2d19';
      fab.style.borderColor = '#8c6d3f';
      fab.style.color = '#e5b869';
      setStatus(reasonMsg || '已停止');
      applyLowPower();
    };

    btnEl.onclick = () => {
      cfg.balanceKeys = bkeyEl.checked;
      cfg.stopOnFullInv = stopFullEl.checked;
      cfg.autoChest = chestEl.checked;
      cfg.lowPower = lowEl.checked;
      cfg.antiPause = apEl.checked;
      cfg.mode = box.querySelector('input[name="ac-mode"]:checked').value;
      cfg.replayFloor = Math.max(1, parseInt(D.getElementById('ac-floor').value, 10) || 1);
      saveCfg();

      if (cfg.running) {
        stopBotLoop('已停止');
        return;
      }

      fullInvState.detectedAt = 0;
      fullInvState.reason = '';
      cfg.running = true;
      btnEl.textContent = '停止掛機 (運行中)';
      btnEl.style.background = '#2e6b3e';
      fab.style.borderColor = '#3d8c5a';
      fab.style.color = '#7fd8be';
      setStatus('運行中');
      applyLowPower();
      W.__acTryResume?.();
    };

    // ==================== 鑰匙與特殊關卡選關邏輯 ====================
    const getKeyCounts = (cur, rows) => {
      const pd = cur?.save?.pandemonium;
      if (cur?.save) {
        return {
          pk1: Array.isArray(pd?.pk1) ? pd.pk1.length : 0,
          pk2: Array.isArray(pd?.pk2) ? pd.pk2.length : 0,
          pk3: Array.isArray(pd?.pk3) ? pd.pk3.length : 0
        };
      }
      const res = { pk1: 0, pk2: 0, pk3: 0 };
      const txt = (rows || []).flatMap(r => Array.isArray(r?.hover) ? r.hover : []).join('\n');
      const m1 = txt.match(/Key of Terror:\s*([0-9]+)/i);
      const m2 = txt.match(/Key of Hate:\s*([0-9]+)/i);
      const m3 = txt.match(/Key of Destruction:\s*([0-9]+)/i);
      if (m1) res.pk1 = parseInt(m1[1], 10) || 0;
      if (m2) res.pk2 = parseInt(m2[1], 10) || 0;
      if (m3) res.pk3 = parseInt(m3[1], 10) || 0;
      return res;
    };

    const keyShortByAct = { 0: '恐懼', 1: '憎恨', 4: '毀滅' };

    const pickTargetKeyAct = counts => {
      const list = [
        { act: 0, cnt: counts.pk1, name: '恐懼' },
        { act: 1, cnt: counts.pk2, name: '憎恨' },
        { act: 4, cnt: counts.pk3, name: '毀滅' }
      ];
      list.sort((a, b) => (a.cnt - b.cnt) || (b.act - a.act));
      return list[0];
    };

    const getTierFromRow = (r, vOff, fallbackTier) => {
      const direct = Number(r?.start?.tier ?? r?.tier ?? vOff?.tier ?? 0);
      if (direct > 0) return direct;
      const pool = [r?.label || '', r?.line?.text || '', ...(Array.isArray(r?.hover) ? r.hover : []), ...(Array.isArray(vOff?.hover) ? vOff.hover : [])].join(' ');
      const m = pool.match(/Terror(?: +tier)? *([0-9]+)/i);
      if (m) return parseInt(m[1], 10);
      return Number(fallbackTier || 0);
    };

    const hvHasKeys = (r, vOff) => {
      const hv = [...(Array.isArray(r?.hover) ? r.hover : []), ...(Array.isArray(vOff?.hover) ? vOff.hover : [])];
      return hv.some(h => /^Takes\b|Key of Terror.*Key of Hate.*Key of Destruction/i.test(String(h || '')));
    };

    const detectSpecialKey = (r, vOff, rOff) => {
      if (vOff?.cow || rOff?.cow) return 'cow';
      const pool = [
        r?.label || '',
        r?.line?.text || '',
        ...(Array.isArray(r?.hover) ? r.hover : []),
        ...(Array.isArray(vOff?.hover) ? vOff.hover : [])
      ].join(' ').toLowerCase();
      if (/cow|乳牛|牛關/.test(pool)) return 'cow';
      if (/tristram|崔斯特姆|魔母|苦痛|遺忘|matron|furnace|forgotten\s*sands/.test(pool)) return 'torch';
      if (vOff?.uber || rOff?.uber || vOff?.finale || rOff?.finale || vOff?.cost) {
        if (hvHasKeys(r, vOff)) return 'torch';
        return 'torch';
      }
      return null;
    };

    const handleCamp = async cur => {
      if (!cur || typeof cur.waypointView !== 'function' || typeof cur.startAt !== 'function' || !cur.kit) {
        setStatus('等待遊戲大廳就緒...');
        return;
      }
      const view = cur.waypointView(cur.kit, null);
      const clsId = cur.kit?.id || cur.world?.player?.cls || B.cls || 'barbarian';
      const rawOffers = cur.save?.terror?.[clsId]?.offers || [];
      const viewOffers = view?.terror?.offers || [];
      const allEntries = [];
      (view?.tabs || []).forEach((t, ti) => {
        const tabAct = typeof t?.act === 'number' ? t.act : ti;
        const rows = Array.isArray(t?.rows) ? t.rows : [];
        rows.forEach(r => allEntries.push({ row: r, tabAct }));
      });
      const allRows = allEntries.map(x => x.row);
      const counts = getKeyCounts(cur, allRows);
      if (keyInfoEl) {
        keyInfoEl.textContent = '鑰匙：恐懼 ' + counts.pk1 + ' | 憎恨 ' + counts.pk2 + ' | 毀滅 ' + counts.pk3;
      }

      if (cfg.mode === 'replay') {
        const repRow = allRows.find(r => r.open && (r.start?.kind === 'replays' || r.start?.kind === 'replay'));
        if (!repRow) { setStatus('無可用重玩層數'); return; }
        const maxT = Math.max(1, Number(repRow?.replay?.max || repRow?.start?.replay?.max || repRow?.max || 1));
        const targetT = Math.max(1, Math.min(maxT, cfg.replayFloor));
        const tState = cur.save?.terror?.[clsId];
        const hasActiveRun = Boolean(tState && (tState.playing !== undefined || tState.replay !== undefined));
        const hasRedraft = Boolean(cur.save?.heroes?.[clsId]?.kept?.run?.redraft);

        if (cfg.balanceKeys && !hasActiveRun && !hasRedraft) {
          const target = pickTargetKeyAct(counts);
          setStatus('重玩第 ' + targetT + ' 層 (補' + target.name + ')...');
          let used = false;
          const origRand = Math.random;
          Math.random = function () {
            if (!used) {
              used = true;
              Math.random = origRand;
              return (target.act + 0.5) / 5;
            }
            return origRand();
          };
          try {
            cur.startAt(cur.kit, { kind: 'replay', tier: targetT });
          } finally {
            Math.random = origRand;
          }
        } else {
          setStatus('重玩第 ' + targetT + ' 層...');
          cur.startAt(cur.kit, { kind: 'replay', tier: targetT });
        }
        return;
      }

      const keyByAct = { 0: counts.pk1, 1: counts.pk2, 4: counts.pk3 };
      const terrorRows = allEntries
        .filter(({ row: r }) => r.open && r.start?.kind === 'terror')
        .map(({ row: r, tabAct }) => {
          const idx = Number(r.start?.offer);
          const vOff = Number.isInteger(idx) ? viewOffers[idx] : null;
          const rOff = Number.isInteger(idx) ? rawOffers[idx] : null;
          const label = String(r.label || '');
          const offer = r.start?.offer ?? 99;
          const spKey = detectSpecialKey(r, vOff, rOff);
          const spMode = spKey ? (cfg.specialState[spKey] === 1 ? 1 : -1) : -1;
          const skipped = Boolean(spKey) && spMode === -1;
          const priority = Boolean(spKey) && spMode === 1;
          const act = typeof vOff?.act === 'number' ? vOff.act : (typeof rOff?.act === 'number' ? rOff.act : tabAct);
          const tier = getTierFromRow(r, vOff, view?.terror?.tier);
          const hasKey = !spKey && (act === 0 || act === 1 || act === 4);
          const keyCnt = hasKey ? keyByAct[act] : 999999;
          return { row: r, tier, offer, label, spKey, spMode, skipped, priority, act, hasKey, keyCnt };
        });

      if (!terrorRows.length) { setStatus('無可用關卡'); return; }

      // 1. 優先進入打勾 (✓) 的特殊關卡
      const prioList = terrorRows
        .filter(c => !c.skipped && c.priority)
        .sort((a, b) => (b.tier - a.tier) || (a.offer - b.offer));
      if (prioList.length) {
        const pick = prioList[0];
        setStatus('優先特殊: ' + (pick.label || (pick.spKey === 'torch' ? '火炬關卡' : '乳牛關')));
        cur.startAt(cur.kit, pick.row.start);
        return;
      }

      // 2. 進入一般恐懼關卡（特殊關卡未勾選的皆視為跳過 ✗）
      const normalList = terrorRows
        .filter(c => !c.spKey && !c.skipped)
        .sort((a, b) => {
          if (b.tier !== a.tier) return b.tier - a.tier;
          if (cfg.balanceKeys) {
            if (a.hasKey !== b.hasKey) return a.hasKey ? -1 : 1;
            if (a.keyCnt !== b.keyCnt) return a.keyCnt - b.keyCnt;
            if (b.act !== a.act) return b.act - a.act;
          }
          return a.offer - b.offer;
        });
      if (normalList.length) {
        const pick = normalList[0];
        const tag = pick.hasKey ? (' (補' + keyShortByAct[pick.act] + ')') : '';
        setStatus('進 T' + pick.tier + tag + '...');
        cur.startAt(cur.kit, pick.row.start);
        return;
      }

      setStatus('無符合條件關卡');
    };

    // ==================== 大主宰：退回主畫面與重進羅格營地 ====================
    const exitToMainMenu = cur => {
      if (!cur) return;
      try { cur.leaveCamp?.(); } catch (e) {}
      D.body.classList.add('no-run');
      try { cur.toMainMenu?.(); } catch (e) {}
      setGameSpeed(1.0, false);
    };

    const enterCampFromMainMenu = async cur => {
      if (!cur || typeof cur.enterCamp !== 'function') return;
      D.body.classList.remove('no-run');
      try {
        await cur.enterCamp(cur.kit || null);
      } catch (e) {}
    };

    const tickOverlord = async cur => {
      const now = Date.now();
      if (!cfg.overlordOn) {
        overlordState.lastTickAt = now;
        return false;
      }

      const dt = overlordState.lastTickAt ? Math.max(0, Math.min(5000, now - overlordState.lastTickAt)) : 0;
      overlordState.lastTickAt = now;

      const isMainMenu = Boolean(cur && cur.state === 'select' && !cur.camp);
      const isInCamp = Boolean(cur && (cur.state === 'camp' || cur.state === 'town'));

      if (isMainMenu) {
        if (overlordState.phase !== 'resting') {
          overlordState.phase = 'resting';
          overlordState.gamePlayMs = 0;
          overlordState.restStartAt = now;
          setGameSpeed(1.0, false);
        }
        const restTarget = getRestTargetMs();
        const elapsed = now - (overlordState.restStartAt || now);
        const remain = Math.max(0, restTarget - elapsed);

        if (remain > 0) {
          setStatus(`大主宰休息中 (${fmtDuration(remain)})`);
          if (mPaneOverlord.style.display !== 'none') renderOverlordUI();
          return true;
        }

        if (now - overlordState.lastActionAt >= 2500) {
          overlordState.lastActionAt = now;
          setStatus('大主宰休息結束，返回羅格營地...');
          await enterCampFromMainMenu(cur);
          overlordState.phase = 'playing';
          overlordState.gamePlayMs = 0;
          overlordState.restStartAt = null;
          setGameSpeed(cfg.overlordSpeed, false);
          if (!cfg.running) {
            btnEl.click();
          }
        }
        if (mPaneOverlord.style.display !== 'none') renderOverlordUI();
        return true;
      }

      if (overlordState.phase === 'resting') {
        overlordState.phase = 'playing';
        overlordState.gamePlayMs = 0;
        overlordState.restStartAt = null;
        setGameSpeed(cfg.overlordSpeed, false);
      }

      if (cur && (cur.state === 'playing' || isInCamp)) {
        if (!speedState.isProtected && speedState.current !== cfg.overlordSpeed) {
          setGameSpeed(cfg.overlordSpeed, false);
        }
        overlordState.gamePlayMs += dt * speedState.current;
      }

      const playTarget = getPlayTargetMs();
      if (overlordState.gamePlayMs >= playTarget) {
        overlordState.phase = 'pending_exit';
        if (isInCamp && now - overlordState.lastActionAt >= 2500) {
          overlordState.lastActionAt = now;
          setStatus('大主宰時間到，退出至主畫面休息...');
          exitToMainMenu(cur);
          overlordState.phase = 'resting';
          overlordState.gamePlayMs = 0;
          overlordState.restStartAt = Date.now();
          if (mPaneOverlord.style.display !== 'none') renderOverlordUI();
          return true;
        }
      } else {
        overlordState.phase = 'playing';
      }

      if (mPaneOverlord.style.display !== 'none') renderOverlordUI();
      return false;
    };

    ['__acKiteTimer', '__acMagTimer', '__d2safeLoop', '__acLootLoop', '__acTimer'].forEach(k => {
      if (W[k]) { clearInterval(W[k]); W[k] = null; }
    });

    let busy = false;
    let lastPortalAt = 0;

    W.__acLootLoop = setInterval(() => {
      try {
        const cur = G(), w = cur?.world;
        if (!w) return;

        if (w.__acOC && typeof w.carry === 'function' && w.carry.__acCarryHooked) {
          w.carry = w.__acOC;
        }

        if (typeof w.loot === 'function' && w.loot.__acVer !== 7) {
          const ol = w.__acOL || w.loot.bind(w);
          w.__acOL = ol;
          const hl = function (it) {
            const nat = ol(it);
            const cCfg = W.__acCfg;
            if (!it || !cCfg?.lootOn) return nat;
            const c = W.__acClassify ? W.__acClassify(it) : { isGear: false };
            if (c.misc === 'essence' || c.misc === 'key' || c.misc === 'organ') return 'pick';
            if (!c.isGear) return nat;
            if (cCfg.gearMode === 'all' || cCfg.gearMode === 'usr') return nat;
            if (W.__acMatchesFilter && W.__acMatchesFilter(it)) return 'pick';
            return 'sell';
          };
          hl.__acVer = 7;
          hl.__acLootHooked = true;
          w.loot = hl;
        }

        if (cfg.autoChest && cur.state === 'playing' && !cur.runOver && Array.isArray(cur.pendingChests) && cur.pendingChests.length > 0 && typeof cur.openChest === 'function') {
          for (let k = 0; k < 3 && cur.pendingChests.length > 0; k++) {
            cur.openChest();
          }
        }

        if (!cfg.lootOn && !cfg.autoChest) return;
        const me = w.player;
        if (!me || typeof me.x !== 'number' || typeof me.y !== 'number' || !Array.isArray(w.pickups)) return;

        for (let i = w.pickups.length - 1; i >= 0; i--) {
          const o = w.pickups[i];
          if (!o || o.dead) continue;
          const c = classifyPickup(o);
          if (c.misc === 'chest') {
            if (cfg.autoChest) {
              o.x = me.x;
              o.y = me.y;
              o.magnet = true;
            }
            continue;
          }
          if (!cfg.lootOn) continue;
          if (c.misc === 'essence' || c.misc === 'key' || c.misc === 'organ') {
            o.x = me.x;
            o.y = me.y;
            o.magnet = true;
            continue;
          }
          if (cfg.gearMode === 'usr') {
            const isTarget = (c.misc === 'rune') || (c.isGear && (c.rr === 'unique' || c.rr === 'set'));
            if (!isTarget) continue;
            const nat = (typeof w.__acOL === 'function' && (o.item || o.gear)) ? w.__acOL(c.d) : 'pick';
            if (nat !== 'hide') { o.x = me.x; o.y = me.y; o.magnet = true; }
            continue;
          }
          if (!c.isGear) continue;
          if (cfg.gearMode === 'all') {
            const nat = (typeof w.__acOL === 'function' && c.d) ? w.__acOL(c.d) : 'pick';
            if (nat !== 'hide') { o.x = me.x; o.y = me.y; o.magnet = true; }
          } else {
            o.x = me.x;
            o.y = me.y;
            o.magnet = true;
          }
        }
      } catch (e) {}
    }, 200);

    W.__acTimer = setInterval(async () => {
      try {
        const cur = G();
        applyLowPower();
        dbgEl.textContent = '連線:' + (cur ? '正常' : '尋找中') + ' | 狀態:' + (cur ? cur.state : '-') + ' | 倍率:' + speedState.current.toFixed(2) + 'x';
        if (cur && keyInfoEl) {
          const kc = getKeyCounts(cur);
          keyInfoEl.textContent = '鑰匙：恐懼 ' + kc.pk1 + ' | 憎恨 ' + kc.pk2 + ' | 毀滅 ' + kc.pk3;
        }

        const handledByOverlord = await tickOverlord(cur);
        if (handledByOverlord) return;

        if (!cfg.running) return;
        if (!cur) return setStatus('尋找遊戲實例...');
        if (autoResume(cur)) return;

        if (cfg.stopOnFullInv) {
          const fullReason = checkInventoryFull(cur);
          if (fullReason) {
            busy = false;
            stopBotLoop('物品欄已滿，已停止掛機');
            return;
          }
        }

        if (cur.state === 'town' || cur.state === 'camp') {
          if (busy) return;
          busy = true;
          await sleep(950);
          if (cfg.stopOnFullInv) {
            const fullReason = checkInventoryFull(cur);
            if (fullReason) {
              busy = false;
              stopBotLoop('物品欄已滿，已停止掛機');
              return;
            }
          }
          if (cfg.overlordOn && overlordState.gamePlayMs >= getPlayTargetMs()) {
            busy = false;
            return;
          }
          await handleCamp(cur);
          await sleep(1300);
          busy = false;
          return;
        }

        if (cur.state === 'dead' || (cur.runOver && cur.state === 'playing')) {
          if (busy) return;
          busy = true;
          setStatus('結算完成，自動回村...');
          await sleep(1000);
          if (typeof cur.frontend?.actions?.camp === 'function') cur.frontend.actions.camp();
          await sleep(1200);
          busy = false;
          return;
        }

        if (cur.state === 'playing') {
          const portals = cur.redPortals ? cur.redPortals() : [];
          if (portals.length > 0 && cur.world?.player) {
            const p = portals[0];
            const now = Date.now();
            if (cur.portalGoal !== p && now - lastPortalAt >= 1800) {
              lastPortalAt = now;
              setStatus('發現紅門，進門讀條中...');
              cur.world.player.x = p.x;
              cur.world.player.y = p.y;
              if (typeof cur.callPortal === 'function') cur.callPortal(p);
            }
          } else {
            const olSuffix = cfg.overlordOn && overlordState.phase === 'pending_exit' ? ' (待回營退場)' : '';
            setStatus('原地站樁輸出中...' + olSuffix);
          }
        }
      } catch (e) { busy = false; }
    }, 650);

    applyUiStyle();
    updSt();
    setTimeout(() => W.__acTryResume?.(), 180);
  } catch (err) {
    alert('書籤錯誤: ' + (err && err.message ? err.message : err));
  }
})();
