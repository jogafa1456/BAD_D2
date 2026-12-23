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
    ['d2-shinra-mode-btn', 'd2-shinra-anchor-btn', 'd2-shinra-tensei-btn', 'd2-shinra-cfg-bar'].forEach(id => D.getElementById(id)?.remove());

    const skip = new Set([
      'window', 'document', 'self', 'top', 'parent', 'frames', 'location', 'navigator',
      'localStorage', 'sessionStorage', 'indexedDB', 'caches', 'crypto', 'performance',
      'history', 'screen', 'console', 'styleMedia', 'visualViewport', 'speechSynthesis', 'cookieStore'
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

    let lastChState = Boolean(W.__D2_CHALLENGE?.active);
    const G = () => {
      try {
        if (W.d2Game && typeof W.d2Game.redPortals === 'function' && W.d2Game.world) {
          W.__g = W.d2Game;
          return W.d2Game;
        }
        const curCh = Boolean(W.__D2_CHALLENGE?.active);
        if (curCh === lastChState && W.__g && typeof W.__g.redPortals === 'function' && W.__g.world) {
          return W.__g;
        }
        lastChState = curCh;
        const f = findGame(W);
        if (f) W.__g = f;
        return f;
      } catch (e) { return null; }
    };

    if (!W.__acWmHooked) {
      W.__acWmHooked = true;
      const origWmGet = WeakMap.prototype.get;
      WeakMap.prototype.get = function (key) {
        const res = origWmGet.call(this, key);
        try {
          if (key && typeof key === 'object' && Array.isArray(key.pickups) && key.player && typeof key.player.x === 'number') {
            W.__acLiveWorld = key;
            W.__acLiveWorldAt = Date.now();
          }
        } catch (e) {}
        return res;
      };
    }

    const getBlockedMode = () => {
      if (W.__D2_PVP?.active) return '1v1 競技場進行中，已暫停小幫手';
      return '';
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
      belt: { label: '腰帶 (黃)', t: 'belt', r: 'rare' },
      quiver: { label: '箭袋 / 弩箭 (黃)', t: 'quiver', r: 'rare' }
    };

    const CFG_KEY = 'ac_cfg_v10';
    let saved = null;
    try {
      saved = JSON.parse(
        localStorage.getItem(CFG_KEY) ||
        localStorage.getItem('ac_cfg_v9') ||
        localStorage.getItem('ac_cfg_v8') ||
        localStorage.getItem('ac_cfg_v7_1') ||
        localStorage.getItem('ac_cfg_v7') ||
        localStorage.getItem('ac_cfg_v6') ||
        localStorage.getItem('ac_cfg_v5') ||
        localStorage.getItem('ac_cfg_v2') ||
        'null'
      );
    } catch (e) {}

    const savedCraft = (saved && saved.craft && typeof saved.craft === 'object') ? saved.craft : {};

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
        rules,
        maxMods: Math.max(0, parseInt(grp.maxMods, 10) || 0),
        pureOnly: Boolean(grp.pureOnly)
      };
    };

    let initGroups = Array.isArray(saved?.filterGroups)
      ? saved.filterGroups.map(normGroup).filter(Boolean).slice(0, 20)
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
          rules: legacyRules,
          maxMods: 0,
          pureOnly: false
        }];
      }
    }

    const rawFabPos = (saved?.fabPos && typeof saved.fabPos.left === 'number' && typeof saved.fabPos.top === 'number')
      ? saved.fabPos
      : (saved?.pos && typeof saved.pos.left === 'number' && typeof saved.pos.top === 'number')
        ? saved.pos
        : { left: 12, top: 12 };

    let legacyShinraAuto = false;
    let legacyShinraMode = 'anchor';
    let legacyShinraDist = 200;
    let legacyShinraAngleDeg = 45;
    let legacyShinraFollow = false;
    try {
      legacyShinraAuto = localStorage.getItem('d2ed:神羅天征Auto') === '1';
      const lm = localStorage.getItem('d2ed:神羅天征Mode');
      if (lm === 'anchor' || lm === 'ring' || lm === 'wave') legacyShinraMode = lm;
      const ld = Number(localStorage.getItem('d2ed:神羅天征Dist'));
      if (Number.isFinite(ld) && ld >= 0) legacyShinraDist = Math.round(ld);
      const la = Number(localStorage.getItem('d2ed:神羅天征AngleDeg'));
      if (Number.isFinite(la) && la >= 0 && la <= 180) legacyShinraAngleDeg = Math.round(la);
      legacyShinraFollow = localStorage.getItem('d2ed:神羅天征Follow') === '1';
    } catch (e) {}

    const rawScale = Number(saved?.scale);
    const initScale = Number.isFinite(rawScale) ? Math.max(0.75, Math.min(1.35, +rawScale.toFixed(2))) : 1;

    const defCfg = {
      running: false,
      lowPower: true,
      antiPause: true,
      autoChest: true,
      pickKeysOrgans: true,
      pickCodex: true,
      keepEthereal: false,
      balanceKeys: true,
      autoOrgan: false,
      autoTristram: false,
      stopOnFullInv: false,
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
      shinraMode: 'anchor',
      shinraAnchorDist: 200,
      shinraAngleDeg: 45,
      shinraFollow: false,
      shinraRingRadius: 200,
      shinraWaveBatch: 15
    };

    const cfg = {
      ...defCfg,
      ...(saved && typeof saved === 'object' ? saved : {}),
      running: false,
      lowPower: saved?.lowPower !== undefined ? Boolean(saved.lowPower) : true,
      antiPause: saved?.antiPause !== undefined ? Boolean(saved.antiPause) : true,
      autoChest: saved?.autoChest !== undefined ? Boolean(saved.autoChest) : true,
      pickKeysOrgans: saved?.pickKeysOrgans !== undefined ? Boolean(saved.pickKeysOrgans) : true,
      pickCodex: saved?.pickCodex !== undefined ? Boolean(saved.pickCodex) : true,
      keepEthereal: Boolean(saved?.keepEthereal),
      balanceKeys: saved?.balanceKeys !== undefined ? Boolean(saved.balanceKeys) : true,
      autoOrgan: saved?.autoOrgan !== undefined ? Boolean(saved.autoOrgan) : Boolean(saved?.autoUber),
      autoTristram: Boolean(saved?.autoTristram),
      stopOnFullInv: Boolean(saved?.stopOnFullInv),
      mode: saved?.mode === 'replay' ? 'replay' : 'highest',
      replayFloor: Math.max(1, parseInt(saved?.replayFloor, 10) || 4),
      scale: initScale,
      dim: Boolean(saved?.dim),
      fabPos: { left: Number(rawFabPos.left) || 12, top: Number(rawFabPos.top) || 12 },
      lootOn: saved?.lootOn !== undefined ? Boolean(saved.lootOn) : true,
      gearMode: ['all', 'usr', 'filter'].includes(saved?.gearMode) ? saved.gearMode : 'all',
      nameKws: Array.isArray(saved?.nameKws) ? saved.nameKws.slice(0, 20).map(s => String(s).trim()).filter(Boolean) : [],
      filterGroups: initGroups,
      shinraAuto: typeof saved?.shinraAuto === 'boolean' ? saved.shinraAuto : legacyShinraAuto,
      shinraMode: ['anchor', 'ring', 'wave'].includes(saved?.shinraMode) ? saved.shinraMode : legacyShinraMode,
      shinraAnchorDist: Math.max(0, Math.round(Number(saved?.shinraAnchorDist ?? legacyShinraDist) || 0)),
      shinraAngleDeg: Math.min(180, Math.max(0, Math.round(Number(saved?.shinraAngleDeg ?? legacyShinraAngleDeg) || 45))),
      shinraFollow: typeof saved?.shinraFollow === 'boolean' ? saved.shinraFollow : legacyShinraFollow,
      shinraRingRadius: Math.max(50, Math.round((Number(saved?.shinraRingRadius ?? 200) || 200))),
      shinraWaveBatch: Math.max(5, Math.round((Number(saved?.shinraWaveBatch ?? 15) || 15) / 5) * 5),
      craft: {
        cls: String(savedCraft.cls || g?.kit?.id || g?.world?.player?.cls || 'paladin'),
        slot: String(savedCraft.slot || 'body'),
        bases: Array.isArray(savedCraft.bases) ? savedCraft.bases.slice(0, 40) : [],
        wanted: (savedCraft.wanted && typeof savedCraft.wanted === 'object') ? savedCraft.wanted : {},
        mode: savedCraft.mode === 'craft' ? 'craft' : 'farm',
        useReroll: savedCraft.useReroll !== undefined ? Boolean(savedCraft.useReroll) : true,
        useRaise: savedCraft.useRaise !== undefined ? Boolean(savedCraft.useRaise) : Boolean(savedCraft.autoRaise),
        reserveHatred: Math.max(0, savedCraft.reserveHatred === undefined ? 20 : (parseInt(savedCraft.reserveHatred, 10) || 0)),
        reserveDestruct: Math.max(0, savedCraft.reserveDestruct === undefined ? 20 : (parseInt(savedCraft.reserveDestruct, 10) || 0)),
        stopOnHit: savedCraft.stopOnHit !== undefined ? Boolean(savedCraft.stopOnHit) : true,
        sellEmptyCraft: Boolean(savedCraft.sellEmptyCraft)
      }
    };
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
          pickKeysOrgans: cfg.pickKeysOrgans,
          pickCodex: cfg.pickCodex,
          keepEthereal: cfg.keepEthereal,
          balanceKeys: cfg.balanceKeys,
          autoOrgan: cfg.autoOrgan,
          autoTristram: cfg.autoTristram,
          stopOnFullInv: cfg.stopOnFullInv,
          mode: cfg.mode,
          replayFloor: cfg.replayFloor,
          scale: cfg.scale,
          dim: cfg.dim,
          fabPos: cfg.fabPos,
          lootOn: cfg.lootOn,
          gearMode: cfg.gearMode,
          nameKws: cfg.nameKws.slice(0, 20),
          filterGroups: cfg.filterGroups.slice(0, 20),
          builder: { slot: B.slot, cls: B.cls, match: B.match },
          shinraAuto: cfg.shinraAuto,
          shinraMode: cfg.shinraMode,
          shinraAnchorDist: cfg.shinraAnchorDist,
          shinraAngleDeg: cfg.shinraAngleDeg,
          shinraFollow: cfg.shinraFollow,
          shinraRingRadius: cfg.shinraRingRadius,
          shinraWaveBatch: cfg.shinraWaveBatch,
          craft: cfg.craft
        }));
        localStorage.setItem('d2ed:神羅天征Auto', cfg.shinraAuto ? '1' : '0');
        localStorage.setItem('d2ed:神羅天征Mode', cfg.shinraMode);
        localStorage.setItem('d2ed:神羅天征Dist', String(cfg.shinraAnchorDist));
        localStorage.setItem('d2ed:神羅天征AngleDeg', String(cfg.shinraAngleDeg));
        localStorage.setItem('d2ed:神羅天征Follow', cfg.shinraFollow ? '1' : '0');
      } catch (e) {}
    };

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
      const on = Boolean(cfg.running && cfg.lowPower && cur?.state === 'playing' && !getBlockedMode(cur));
      try {
        const tk = cur?.app?.ticker;
        if (tk) {
          if (tk.__acOrigMax === undefined) tk.__acOrigMax = tk.maxFPS === 5 ? 0 : (tk.maxFPS || 0);
          if (tk.__acOrigMin === undefined) tk.__acOrigMin = tk.minFPS === 5 ? 10 : (tk.minFPS || 10);
          if (on) {
            if (tk.maxFPS !== 5) tk.maxFPS = 5;
            if (tk.minFPS !== 5) tk.minFPS = 5;
          } else if (tk.maxFPS !== tk.__acOrigMax || tk.minFPS !== tk.__acOrigMin) {
            tk.maxFPS = Math.max(tk.__acOrigMax || 0, tk.__acOrigMin || 10, 60);
            tk.minFPS = tk.__acOrigMin;
            tk.maxFPS = tk.__acOrigMax;
          }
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

    const clsKeys = ['amazon', 'sorceress', 'necromancer', 'paladin', 'barbarian', 'druid', 'assassin', 'warlock'];
    const clsNames = ['亞馬遜', '法師', '死靈法師', '聖騎士', '野蠻人', '德魯伊', '刺客', '術士'];
    const tabNames = [
      '亞馬-弓箭', '亞馬-被動', '亞馬-標槍',
      '法師-火焰', '法師-閃電', '法師-冰冷',
      '死靈-詛咒', '死靈-毒骨', '死靈-召喚',
      '聖騎-作戰', '聖騎-攻擊靈氣', '聖騎-防禦靈氣',
      '野蠻-戰鬥技能', '野蠻-戰鬥專家', '野蠻-吶喊',
      '德魯-元素', '德魯-變形', '德魯-召喚',
      '刺客-陷阱', '刺客-影子', '刺客-武學',
      '術士-惡魔', '術士-邪異', '術士-混沌'
    ];
    const mkMap = s => Object.fromEntries(s.split(',').map(x => x.split(':')));

    const r3Map = mkMap(
      'item_allskills:allSkills,maxhp:life,item_hp_perlevel:lifePerLevel,maxmana:mana,item_mana_perlevel:manaPerLevel,hpregen:replenishLife,' +
      'item_fastercastrate:fcr,item_fasterattackrate:attackSpeed,item_fastermovevelocity:frw,' +
      'item_fastergethitrate:fhr,item_fasterblockrate:fasterBlock,item_magicbonus:magicFind,' +
      'item_goldbonus:goldFind,item_armor_percent:enhancedDefense,damageresist:damageReduction,' +
      'normal_damage_reduction:damageReduced,magic_damage_reduction:magicReduced,fireresist:fireResist,coldresist:coldResist,' +
      'lightresist:lightningResist,poisonresist:poisonResist,maxfireresist:maxFireResist,' +
      'maxcoldresist:maxColdResist,maxlightresist:maxLightningResist,maxpoisonresist:maxPoisonResist,' +
      'lifedrainmindam:lifeLeech,lifeSteal:lifeLeech,manadrainmindam:manaLeech,manaSteal:manaLeech,' +
      'item_crushingblow:crushingBlow,item_deadlystrike:deadlyStrike,item_deadlystrike_perlevel:deadlyPerLevel,item_openwounds:openWounds,item_pierce:pierce,' +
      'item_healafterkill:lifeAfterKill,item_healafterdemonkill:lifeAfterDemonKill,item_manaafterkill:manaAfterKill,item_cannotbefrozen:cannotBeFrozen,' +
      'item_halffreezeduration:halfFreeze,item_poisonlengthresist:poisonLength,tohit:attackRatingPoints,item_tohit_percent:attackRating,attackRatingPercent:attackRating,' +
      'item_maxdamage_percent:enhancedDamage,mindamage:minDamage,maxdamage:maxDamage,' +
      'firemindam:fireMinDamage,firemaxdam:fireMaxDamage,lightmindam:lightningMinDamage,' +
      'lightmaxdam:lightningMaxDamage,coldmindam:coldMinDamage,coldmaxdam:coldMaxDamage,' +
      'poisonmindam:poisonMinDamage,poisonmaxdam:poisonMaxDamage,passive_fire_mastery:fireMastery,' +
      'passive_cold_mastery:coldMastery,passive_ltng_mastery:lightningMastery,passive_pois_mastery:poisonMastery,' +
      'passive_fire_pierce:firePierce,passive_cold_pierce:coldPierce,passive_ltng_pierce:lightningPierce,' +
      'passive_pois_pierce:poisonPierce,passive_phys_pierce:physicalPierce,item_reducedprices:reducedPrices,item_absorbfire_percent:absorbFirePercent,' +
      'item_absorbcold_percent:absorbColdPercent,item_absorblight_percent:absorbLightningPercent,' +
      'item_absorbfire:absorbFire,item_absorbcold:absorbCold,item_absorblight:absorbLightning,item_numsockets:sockets,' +
      'item_maxhp_percent:lifePercent,item_addexperience:addExperience,item_knockback:knockback,item_preventheal:preventHeal,' +
      'item_slow:slowTarget,item_freeze:freezeTarget,item_stupidity:blindTarget,item_charge_noconsume:chargeKeep,' +
      'item_undeaddamage_percent:undeadDamage,item_demondamage_percent:demonDamage,item_attackertakesdamage:thorns,' +
      'item_attackertakeslightdamage:lightningThorns,item_lightradius:lightRadius,maxstamina:stamina,item_stamina_perlevel:staminaPerLevel,' +
      'staminarecoverybonus:healStamina,item_regenstamina_perlevel:healStaminaPerLevel,item_ignoretargetac:ignoreDefense'
    );

    const zh = mkMap(
      'coldResist:冰抗,fireResist:火抗,lightningResist:電抗,poisonResist:毒抗,allResist:全抗,' +
      'maxColdResist:冰抗上限,maxFireResist:火抗上限,maxLightningResist:電抗上限,maxPoisonResist:毒抗上限,' +
      'frw:高速跑步,fhr:打擊恢復,fcr:快速施法,attackSpeed:攻擊速度,fasterBlock:快速格擋,block:格擋機率,' +
      'lifeSteal:生命偷取,lifeLeech:生命偷取,manaSteal:法力偷取,manaLeech:法力偷取,enhancedDamage:增強傷害,' +
      'damage:基礎傷害,attackDamage:攻擊傷害,minDamage:最小傷害,maxDamage:最大傷害,' +
      'coldMinDamage:最小冰傷,coldMaxDamage:最大冰傷,fireMinDamage:最小火傷,fireMaxDamage:最大火傷,' +
      'lightningMinDamage:最小電傷,lightningMaxDamage:最大電傷,poisonMinDamage:最小毒傷,poisonMaxDamage:最大毒傷,' +
      'fireMastery:火焰支配,coldMastery:冰冷支配,lightningMastery:閃電支配,poisonMastery:毒素支配,' +
      'firePierce:降敵火抗,coldPierce:降敵冰抗,lightningPierce:降敵電抗,poisonPierce:降敵毒抗,physicalPierce:物理穿透,' +
      'allSkills:全技能,fireSkills:火焰技能,lightningSkills:閃電技能,coldSkills:冰寒技能,' +
      'amazonSkills:亞馬遜技能,sorceressSkills:法師技能,necromancerSkills:死靈法師技能,' +
      'paladinSkills:聖騎士技能,barbarianSkills:野蠻人技能,druidSkills:德魯伊技能,assassinSkills:刺客技能,warlockSkills:術士技能,' +
      'strength:力量,dexterity:敏捷,vitality:體力,energy:精力,allAttributes:全屬性,life:生命,mana:法力,lifePercent:最大生命加成,' +
      'lifePerLevel:每級生命,manaPerLevel:每級法力,defense:防禦,enhancedDefense:增強防禦,defensePerLevel:每級防禦,' +
      'attackRatingPoints:準確率,attackRating:準確率加成,attackRatingPercent:準確率加成,ignoreDefense:無視目標防禦,' +
      'magicFind:尋寶率,goldFind:金幣獲取,addExperience:經驗值加成,pickup:拾取半徑,lightRadius:照亮範圍,sockets:凹槽數量,' +
      'damageReduction:物理減傷,damageReduced:物理減傷,replenishLife:生命回復,manaRegen:法力恢復,' +
      'manaAfterKill:殺敵回魔,lifeAfterKill:殺敵回血,lifeAfterDemonKill:殺惡魔回血,poisonLength:中毒時間縮短,halfFreeze:冰凍時間減半,cannotBeFrozen:無法冰凍,' +
      'maxDamagePerLevel:每級最大傷,magicMastery:魔法支配,attackRatingPerLevel:每級準確率,attackRatingPercentPerLevel:每級準確率加成,magicReduced:法術減傷,' +
      'thorns:反彈傷害,lightningThorns:電擊反傷,stamina:最大耐力,healStamina:耐力回復,staminaPerLevel:每級耐力,healStaminaPerLevel:每級回耐,' +
      'crushingBlow:壓碎性打擊,deadlyStrike:致命攻擊,deadlyPerLevel:每級致命,openWounds:撕裂傷口,pierce:穿刺攻擊,reducedPrices:商人降價,' +
      'knockback:擊退,preventHeal:防止治療,slowTarget:減緩目標,freezeTarget:凍結目標,blindTarget:致盲目標,chargeKeep:聚氣不消耗,' +
      'undeadDamage:對不死傷害,demonDamage:對惡魔傷害,absorbFire:火焰吸收,absorbCold:冰寒吸收,absorbLightning:閃電吸收'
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
      const mCi = k.match(/^classskills([0-7])$/i);
      if (mCi) return clsNames[Number(mCi[1])] + '技能';
      return k;
    };

    const mapStat = k => {
      const m = String(k || '').match(/^classskills([0-7])$/i);
      return m ? (clsKeys[Number(m[1])] + 'Skills') : (r3Map[k] || k);
    };

    const builtInNames = [
      ['Harlequin Crest', '諧角之冠 (軍帽)'], ['Griffon\'s Eye', '格里芬之眼'],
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
      ['Horazon\'s Countenance', '赫拉森的面容'], ['Horazon\'s Dominion', '赫拉森的統治'],
      ['Horazon\'s Hold', '赫拉森的掌控'], ['Horazon\'s Legacy', '赫拉森的傳承'],
      ['Horazon\'s Secrets', '赫拉森的秘密'], ['Horazon\'s Splendor', '赫拉森的輝煌'],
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
      ['Authority', '權威'], ['Void', '虛無'], ['Coven', '巫師會'], ['Vigilance', '戒慎'], ['Ritual', '儀式'],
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
      ['Dreadfang', 'Dreadfang (術士劍)'], ['Bloodpact Shard', 'Bloodpact Shard (術士匕首)'],
      ['Ars Dul\'Mephistos', '杜墨菲斯托斯學術'], ['Measured Wrath', '審慎之怒'],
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
      ['Opalvein', 'Opalvein (戒指)'], ['Entropy Locket', 'Entropy Locket (項鍊)'],
      ['Mara\'s Kaleidoscope', '馬拉的萬花筒'], ['Highlord\'s Wrath', '大君之怒'],
      ['Metalgrid', '金屬網格'], ['Seraph\'s Hymn', '熾天使之韻'], ['The Cat\'s Eye', '貓眼'],
      ['Atma\'s Scarab', '亞特瑪的聖甲蟲'], ['The Rising Sun', '旭日東升'],
      ['Saracen\'s Chance', '撒拉森的機會'], ['Crescent Moon Amulet', '新月項鍊'],
      ['Annihilus', '毀滅'], ['Hellfire Torch', '地獄火炬'], ['Gheed\'s Fortune', '基德的運氣'],
      ['Rainbow Facet', '彩虹刻面'], ['Cold Rupture', '冰霜裂痕'], ['Flame Rift', '烈焰裂痕'],
      ['Crack of the Heavens', '天堂裂隙'], ['Rotting Fissure', '腐朽裂縫'],
      ['Bone Break', '碎骨'], ['Black Cleft', '漆黑裂隙'],
      ['Horadric Codex', '赫拉迪姆法典'], ['Standard of Heroes', '英雄旗幟'],
      ['Larzuk\'s Essence', '拉蘇克的精華'], ['Burning Essence of Terror', '燃燒的恐懼精華'],
      ['Charged Essence of Hatred', '充盈的憎恨精華'], ['Festering Essence of Destruction', '潰爛的毀滅精華']
    ];

    const normQuote = s => String(s || '').replace(/[\u2018\u2019\u02bc]/g, "'").trim().toLowerCase();

    const lookupZhByName = (name, allowSub = false) => {
      const q = normQuote(name);
      if (!q) return '';
      const hit = builtInNames.find(([en]) => normQuote(en) === q);
      if (hit) return hit[1];
      if (!allowSub) return '';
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
        const rr = String(it.rarity || it.r || '').toLowerCase();
        const allowSub = rr === 'u' || rr === 'unique' || rr === 's' || rr === 'set' || rr === 'rw' || rr === 'runeword';
        zhTxt = lookupZhByName(it.name || ttName, allowSub);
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
        const artKeys = Object.keys(W.D2_ITEM_ART || {});
        for (let i = 0; i < artKeys.length; i += 2) {
          const k1 = artKeys[i], k2 = artKeys[i + 1];
          if (k1 && k2 && W.D2_ITEM_ART[k1] === W.D2_ITEM_ART[k2]) {
            const k1Zh = /[\u4e00-\u9fff]/.test(k1);
            const k2Zh = /[\u4e00-\u9fff]/.test(k2);
            if (!k1Zh && k2Zh) addPair(k1, k2);
            else if (k1Zh && !k2Zh) addPair(k2, k1);
          }
        }
      } catch (e) {}

      try {
        const tools = W.D2_ITEM_TOOLS;
        if (tools && typeof tools === 'object') {
          Object.values(tools).forEach(v => {
            if (Array.isArray(v)) {
              for (let i = 0; i < Math.min(v.length, 600); i++) {
                const x = v[i];
                if (typeof x === 'string') addPair(x, lookupZhByName(x, true));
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
              if (typeof u === 'string') addPair(u, lookupZhByName(u, true));
              else if (u && typeof u === 'object') addPair(u.name || u.id, getItemZhName(u));
            });
          } else if (typeof sv.uniques === 'object') {
            Object.entries(sv.uniques).forEach(([k, v]) => {
              if (typeof v === 'string') addPair(v, lookupZhByName(v, true));
              else if (v && typeof v === 'object') addPair(v.name || v.id || k, getItemZhName(v));
              else if (k && !/^[0-9]+$/.test(k)) addPair(k, lookupZhByName(k, true));
            });
          }
        }

        const scanItem = it => {
          if (it && typeof it === 'object' && it.name) addPair(it.name, getItemZhName(it));
        };
        const scanNode = (node, depth = 0) => {
          if (!node || typeof node !== 'object' || depth > 3) return;
          if (node.name && (node.id || node.type || node.rarity)) { scanItem(node); return; }
          const vals = Array.isArray(node) ? node : Object.values(node);
          for (let i = 0; i < vals.length; i++) scanNode(vals[i], depth + 1);
        };

        [sv.equippedByClass, sv.charmsByClass, sv.inventoryByClass, sv.gambleByClass, sv.stockByClass, sv.weaponSets].forEach(grp => {
          if (grp && typeof grp === 'object') scanNode(grp, 0);
        });

        if (sv.mercs && typeof sv.mercs === 'object') {
          const mList = Array.isArray(sv.mercs) ? sv.mercs : Object.values(sv.mercs);
          const scanMerc = mc => {
            if (!mc || typeof mc !== 'object') return;
            [mc.gear, mc.equipped, mc.worn, mc.items].forEach(slotObj => {
              if (slotObj && typeof slotObj === 'object') scanNode(slotObj, 0);
            });
          };
          mList.forEach(mc => {
            if (!mc || typeof mc !== 'object') return;
            scanMerc(mc);
            if (mc.hired && typeof mc.hired === 'object') {
              const hList = Array.isArray(mc.hired) ? mc.hired : Object.values(mc.hired);
              hList.forEach(scanMerc);
            }
          });
        }

        if (sv.stashTabs) {
          const tabs = Array.isArray(sv.stashTabs) ? sv.stashTabs : Object.values(sv.stashTabs || {});
          tabs.forEach(tab => {
            if (Array.isArray(tab)) scanNode(tab, 0);
            else if (tab && Array.isArray(tab.items)) scanNode(tab.items, 0);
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

    const elemSkMap = { 1: 'fireSkills', 2: 'lightningSkills', 4: 'coldSkills' };
    const resolveSpecialStat = (rk, prm) => {
      if (rk === 'item_addskill_tab' && prm !== undefined) return 'skilltab' + prm;
      if (rk === 'item_addclassskills' && prm !== undefined) return (clsKeys[Number(prm)] || ('class' + prm)) + 'Skills';
      if (rk === 'item_elemskill' && elemSkMap[prm]) return elemSkMap[prm];
      return mapStat(rk);
    };

    const getRawV = (it, ...ks) => {
      let sum = 0;
      const arrSrc = Array.isArray(it?.m) ? it.m : (Array.isArray(it?.mods) ? it.mods : null);
      if (arrSrc && arrSrc.length > 0) {
        for (let i = 0; i < arrSrc.length; i++) {
          const x = arrSrc[i];
          if (Array.isArray(x)) {
            const isTab = x[0] === 'item_addskill_tab';
            const st = isTab ? ('skilltab' + x[1]) : mapStat(x[0]);
            if (ks.includes(x[0]) || ks.includes(st)) sum += Number(isTab ? (x[2] ?? 1) : x[1]) || 0;
          } else if (x && typeof x === 'object') {
            const rk = x.stat || x.key || x.code || x.name;
            const rv = x.value ?? x.val ?? x.amount ?? 0;
            const prm = x.param ?? x.tab;
            const st = resolveSpecialStat(rk, prm);
            if (ks.includes(rk) || ks.includes(st)) sum += Number(rv) || 0;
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
            const st = resolveSpecialStat(rk, x.param ?? x.tab);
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
    const gearRe = /^(weapon|shield|offhand|quiver|arrows|bolts|grim|head|helm|helmet|circ|circlet|pelt|body|armor|torso|gloves|belt|boots|amulet|ring|charm|jewel|sword|axe|mace|scepter|wand|staff|orb|bow|crossbow|spear|polearm|javelin|dagger|claw|throwing)$/i;
    const miscRe = /^(essence|key|mat|material|quest|scroll|book|tome|token|shard|dust|chest|consumable|currency|misc)$/i;
    const runeRe = /^(rune|runes)$/i;
    const gemRe = /^(gem|gems)$/i;
    const equipRarityRe = /^(n|normal|m|magic|r|rare|u|unique|s|set|rw|runeword|c|crafted)$/i;
    const normTp = t => (t === 'helm' || t === 'helmet' || t === 'circ' || t === 'circlet') ? 'head'
      : (t === 'armor' || t === 'torso') ? 'body'
      : (t === 'arrows' || t === 'bolts') ? 'quiver' : t;

    const classifyPickup = o => {
      const d = o?.item || o?.gear || o;
      if (!d || typeof d !== 'object') return { isGear: false, misc: 'mat' };
      const tp = String(d.t || d.type || d.slot || '').toLowerCase();
      const ok = String(o.kind || d.kind || '').toLowerCase();
      const rr = String(d.r || d.rarity || '').toLowerCase();
      const nm = String(d.n || d.name || o.name || o.label || d.label || '');
      const bs = String(d.b || d.base || d.id || o.id || '');
      const codeStr = String(d.code || o.code || d.key || o.key || bs);
      const isEquipR = equipRarityRe.test(rr);

      if (tp === 'chest' || ok === 'chest') return { isGear: false, misc: 'chest', d };
      if (tp === 'xp' || tp === 'exp' || ok === 'xp' || ok === 'exp') return { isGear: false, misc: 'xp', d };
      if (tp === 'gold' || ok === 'gold') return { isGear: false, misc: 'gold', d };
      if (tp === 'potion' || ok === 'potion') return { isGear: false, misc: 'potion', d };

      const isCodex = /^hcx$/i.test(codeStr) || /Horadric Codex|赫拉迪姆法典/i.test(nm);
      if (isCodex) return { isGear: false, misc: 'codex', d };

      const isEss = tp === 'essence' || (!gearRe.test(tp) && (!isEquipR || miscRe.test(tp) || !tp) && /essence|精華/i.test(tp + ' ' + ok + ' ' + rr + ' ' + nm + ' ' + codeStr));
      const isKey = !gearRe.test(tp) && !/^bkd$/i.test(codeStr) && !/cairn/i.test(nm) && (tp === 'key' || ok === 'key' || rr === 'key' || /^(pk1|pk2|pk3)$/i.test(codeStr) || /Key of (Terror|Hate|Destruction)|恐懼之鑰|憎恨之鑰|毀滅之鑰/i.test(nm));
      const isOrgan = !gearRe.test(tp) && (/^(mbr|dhn|bey)$/i.test(codeStr) || /Mephisto'?s Brain|Diablo'?s Horn|Baal'?s Eye|墨菲斯托之腦|墨菲斯托的大腦|迪亞布羅之角|巴爾之眼/i.test(nm));
      const isRune = !gearRe.test(tp) && rr !== 'runeword' && rr !== 'rw' && (
        runeRe.test(tp) || runeRe.test(ok) || rr === 'rune' ||
        ((miscRe.test(tp) || !tp) && !isEquipR && /rune|符文/i.test(nm + ' ' + codeStr))
      );

      if (isEss) return { isGear: false, misc: 'essence', d };
      if (isKey) return { isGear: false, misc: 'key', d };
      if (isOrgan) return { isGear: false, misc: 'organ', d };
      if (isRune) return { isGear: false, misc: 'rune', d };
      if (gemRe.test(tp) || gemRe.test(ok) || rr === 'gem') return { isGear: false, misc: 'gem', d };
      if (miscRe.test(tp) || miscRe.test(ok) || ok === 'terror') return { isGear: false, misc: 'mat', d };

      const looksLikeGear = Boolean(
        (ok === 'item' && o.item) ||
        o.gear ||
        d.gear ||
        gearRe.test(tp) ||
        isEquipR ||
        (d.base && (d.mods || d.m || d.stats || d.s))
      );
      if (looksLikeGear) {
        let normR = 'normal';
        if (rr === 'u' || rr === 'unique') normR = 'unique';
        else if (rr === 's' || rr === 'set') normR = 'set';
        else if (rr === 'rw' || rr === 'runeword') normR = 'runeword';
        else if (rr === 'r' || rr === 'rare' || rr === 'crafted') normR = 'rare';
        else if (rr === 'm' || rr === 'magic') normR = 'magic';
        return { isGear: true, d, tp, rr: normR, bs, nm, eth: Boolean(d.ethereal || d.e === 1) };
      }

      if (/^(xp|exp|經驗)/i.test(nm)) return { isGear: false, misc: 'xp', d };
      if (/gold|金幣/i.test(nm)) return { isGear: false, misc: 'gold', d };
      if (/potion|藥水|rejuv/i.test(nm)) return { isGear: false, misc: 'potion', d };
      if (/gem|寶石/i.test(nm + ' ' + codeStr)) return { isGear: false, misc: 'gem', d };
      if (/quest|tome|scroll|shard|任務/i.test(nm)) return { isGear: false, misc: 'mat', d };
      return { isGear: false, misc: 'mat', d };
    };

    const elemPairs = [
      ['fireMinDamage', 'fireMaxDamage'],
      ['coldMinDamage', 'coldMaxDamage'],
      ['lightningMinDamage', 'lightningMaxDamage'],
      ['poisonMinDamage', 'poisonMaxDamage']
    ];
    const alsoPairs = [
      ['attackRatingPoints', 'enhancedDamage', 'enhancedDamage'],
      ['maxDamagePerLevel', 'attackRatingPerLevel', 'maxDamagePerLevel'],
      ['block', 'fasterBlock', 'block'],
      ['lightRadius', 'attackRatingPoints', 'attackRatingPoints'],
      ['lightRadius', 'attackRating', 'attackRating'],
      ['lifePerLevel', 'manaPerLevel', 'lifePerLevel'],
      ['attackRatingPoints', 'maxDamage', 'maxDamage']
    ];

    const extractRandomAffixTokens = d => {
      const arrSrc = Array.isArray(d?.mods) ? d.mods : (Array.isArray(d?.m) ? d.m : null);
      if (!arrSrc) return null;
      const raw = [];
      for (let i = 0; i < arrSrc.length; i++) {
        const x = arrSrc[i];
        if (Array.isArray(x)) {
          const st = x[0] === 'item_addskill_tab' ? ('skilltab' + x[1]) : mapStat(x[0]);
          const val = Number(x[0] === 'item_addskill_tab' ? (x[2] ?? 1) : x[1]) || 0;
          raw.push({ stat: st, value: val, used: false });
        } else if (x && typeof x === 'object') {
          if (x.implicit || x.auto || x.staff) continue;
          const rk = x.stat || x.key || x.code || x.name;
          if (!rk) continue;
          const prm = x.param ?? x.tab;
          const st = rk === 'item_addskill_tab' ? ('skilltab' + prm) : resolveSpecialStat(rk, prm);
          const val = Number(x.value ?? x.val ?? x.amount ?? 0) || 0;
          raw.push({ stat: st, value: val, used: false });
        }
      }
      const tokens = [];
      const fIdx = raw.findIndex(m => !m.used && m.stat === 'fireResist' && m.value > 0);
      const cIdx = raw.findIndex(m => !m.used && m.stat === 'coldResist' && m.value > 0);
      const lIdx = raw.findIndex(m => !m.used && m.stat === 'lightningResist' && m.value > 0);
      const pIdx = raw.findIndex(m => !m.used && m.stat === 'poisonResist' && m.value > 0);
      if (fIdx >= 0 && cIdx >= 0 && lIdx >= 0 && pIdx >= 0) {
        const minRes = Math.min(raw[fIdx].value, raw[cIdx].value, raw[lIdx].value, raw[pIdx].value);
        tokens.push({ stat: 'allResist', value: minRes });
        [fIdx, cIdx, lIdx, pIdx].forEach(idx => {
          raw[idx].value -= minRes;
          if (raw[idx].value <= 0) raw[idx].used = true;
        });
      }
      for (let p = 0; p < elemPairs.length; p++) {
        const [minK, maxK] = elemPairs[p];
        while (true) {
          const a = raw.find(m => !m.used && m.stat === minK);
          const b = raw.find(m => !m.used && m.stat === maxK);
          if (!a || !b) break;
          a.used = true; b.used = true;
          tokens.push({ stat: maxK, alts: [minK, maxK] });
        }
      }
      for (let i = 0; i < raw.length - 1; i++) {
        if (raw[i].used || raw[i + 1].used) continue;
        const hit = alsoPairs.find(([s1, s2]) =>
          (raw[i].stat === s1 && raw[i + 1].stat === s2) ||
          (raw[i].stat === s2 && raw[i + 1].stat === s1)
        );
        if (hit) {
          raw[i].used = true;
          raw[i + 1].used = true;
          tokens.push({ stat: hit[2], alts: [hit[0], hit[1]] });
        }
      }
      for (let i = 0; i < raw.length; i++) {
        if (!raw[i].used) tokens.push({ stat: raw[i].stat });
      }
      return tokens;
    };

    const matchesGroup = (c, grp) => {
      const meta = slotMeta[grp.slot];
      if (!meta || !grp.rules.length) return false;
      const tp = normTp(c.tp);
      if (tp !== meta.t) return false;
      if (meta.re && !meta.re.test(c.bs + ' ' + c.nm)) return false;
      if (meta.r && c.rr !== meta.r) return false;
      const hit = grp.rules.filter(r => getV(c.d, r.stat) >= r.min).length;
      if (grp.match === 'any') { if (hit < 1) return false; }
      else if (grp.match === '2' || grp.match === '3') { if (hit < Number(grp.match)) return false; }
      else { if (hit !== grp.rules.length) return false; }
      if (grp.maxMods > 0 || grp.pureOnly) {
        const tokens = extractRandomAffixTokens(c.d);
        if (!tokens) return false;
        if (grp.maxMods > 0 && tokens.length > grp.maxMods) return false;
        if (grp.pureOnly) {
          const allowed = new Set(grp.rules.map(r => r.stat));
          for (let i = 0; i < tokens.length; i++) {
            const tk = tokens[i];
            if (!allowed.has(tk.stat) && !(tk.alts && tk.alts.some(a => allowed.has(a)))) return false;
          }
        }
      }
      return true;
    };

    const matchesGearFilter = it => {
      const c = classifyPickup(it);
      if (!c.isGear) return false;
      const d = c.d;

      if (cfg.keepEthereal && c.eth && (c.rr === 'unique' || c.rr === 'set' || c.rr === 'runeword')) {
        return true;
      }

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

    const fullInvState = { detectedAt: 0, reason: '' };

    const checkInventoryFull = cur => {
      if (!cur) return '';
      if (fullInvState.detectedAt > 0 && Date.now() - fullInvState.detectedAt < 2500) {
        return fullInvState.reason || '物品欄已滿';
      }
      try {
        const clsId = cur.kit?.id || cur.world?.player?.cls || B.cls;
        const inv = cur.save?.inventoryByClass?.[clsId];
        if (Array.isArray(inv) && inv.length >= 40) return '背包格子已滿 (' + inv.length + '/40)';
        if (inv && typeof inv === 'object' && !Array.isArray(inv)) {
          const used = Array.isArray(inv.items) ? inv.items.length : Object.keys(inv.slots || inv).length;
          if (typeof inv.max === 'number' && inv.max > 0 && used >= inv.max) return '背包格子已滿 (' + used + '/' + inv.max + ')';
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

    // ==================== 神羅天征 V10 核心引擎 (整合 V5 三點定點/層波・變速同步) ====================
    const SHINRA_BASE_ANGLE = 0;
    const RING_MIN_STEP = 14;
    const WAVE_TIERS = [500, 300, 100];
    const BASE_INTERVAL_MS = 1000;
    const MIN_INTERVAL_MS = 150;

    const shinraState = {
      world: null,
      anchors: [], // [{ x, y }, { x, y }, { x, y }]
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
      const ctrl = W.__D2_SPEED_CTRL__;
      if (ctrl && typeof ctrl.getSpeed === 'function') {
        const spd = Number(ctrl.getSpeed());
        if (Number.isFinite(spd) && spd > 0) return { linked: true, speed: spd };
      }
      const globalSpd = Number(W.__D2_CURRENT_SPEED__);
      if (Number.isFinite(globalSpd) && globalSpd > 0) {
        return { linked: true, speed: globalSpd };
      }
      const domVal = D.getElementById('d2-spd-val')?.textContent;
      if (domVal) {
        const parsed = parseFloat(domVal.replace(/[^\d.]/g, ''));
        if (Number.isFinite(parsed) && parsed > 0) {
          return { linked: true, speed: parsed };
        }
      }
      return { linked: false, speed: 1.0 };
    };

    const getPullIntervalMs = () => {
      const { linked, speed } = getSpeedInfo();
      const intervalMs = Math.max(MIN_INTERVAL_MS, Math.round(BASE_INTERVAL_MS / speed));
      return { linked, speed, intervalMs };
    };

    const computeThreeAnchors = (cx, cy, dist = cfg.shinraAnchorDist, angleDeg = cfg.shinraAngleDeg) => {
      const radOffset = (angleDeg * Math.PI) / 180;
      const angles = [SHINRA_BASE_ANGLE + radOffset, SHINRA_BASE_ANGLE, SHINRA_BASE_ANGLE - radOffset];
      return angles.map(ang => ({
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist
      }));
    };

    const setShinraAnchor = (dist = cfg.shinraAnchorDist, angleDeg = cfg.shinraAngleDeg) => {
      const w = getShinraWorld();
      if (!w?.player) return null;
      shinraState.anchors = computeThreeAnchors(w.player.x, w.player.y, dist, angleDeg);
      if (typeof W.__D2ED?.syncLinkedState === 'function') W.__D2ED.syncLinkedState();
      return shinraState.anchors;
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
        return { pulled: 0, ready: false, lockedNow: false, anchors: shinraState.anchors };
      }
      const alive = getAliveEnemies(w);
      if (!alive.length) {
        return { pulled: 0, ready: true, lockedNow: false, anchors: shinraState.anchors };
      }
      const cx = w.player.x, cy = w.player.y;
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
      return { pulled: alive.length, ready: true, lockedNow: false, anchors: [{ x: cx, y: cy }] };
    };

    const pullWaveInward = (w, batchSize = cfg.shinraWaveBatch, tiers = WAVE_TIERS) => {
      if (!w?.player || typeof w.player.x !== 'number' || typeof w.player.y !== 'number') {
        return { pulled: 0, ready: false, lockedNow: false, anchors: shinraState.anchors };
      }
      const cx = w.player.x, cy = w.player.y;
      const outerRadius = tiers[0] ?? 500;
      const minRadius = tiers[tiers.length - 1] ?? 100;
      const trackedSet = new Set();
      const survivingGroups = [];

      for (const grp of shinraState.waveGroups) {
        const aliveMembers = grp.members.filter(isAliveEnemy);
        if (!aliveMembers.length) continue;
        const nextTierIdx = Math.min(grp.tierIdx + 1, tiers.length - 1);
        const targetRadius = grp.tierIdx + 1 < tiers.length ? tiers[nextTierIdx] : Math.max(minRadius, grp.radius - 60);
        grp.members = aliveMembers;
        grp.tierIdx = nextTierIdx;
        grp.radius = targetRadius;
        placeGroupOnCircle(cx, cy, aliveMembers, targetRadius, grp.phase);
        for (const m of aliveMembers) trackedSet.add(m);
        survivingGroups.push(grp);
      }

      const candidates = [];
      for (const e of w.enemies) {
        if (isAliveEnemy(e) && !trackedSet.has(e)) candidates.push(e);
      }
      const picked = candidates.slice(0, batchSize);
      if (picked.length > 0) {
        const phase = shinraState.waveCursor * 0.45;
        shinraState.waveCursor = (shinraState.waveCursor + 1) % 9999;
        placeGroupOnCircle(cx, cy, picked, outerRadius, phase);
        for (const m of picked) trackedSet.add(m);
        survivingGroups.push({ members: picked, tierIdx: 0, radius: outerRadius, phase });
      }
      shinraState.waveGroups = survivingGroups;
      return { pulled: trackedSet.size, ready: true, lockedNow: false, anchors: [{ x: cx, y: cy }] };
    };

    const pullEnemies = (dist = cfg.shinraAnchorDist, angleDeg = cfg.shinraAngleDeg, forceNewAnchor = false) => {
      const w = getShinraWorld();
      if (!w) return { pulled: 0, ready: false, lockedNow: false, anchors: shinraState.anchors };
      if (cfg.shinraMode === 'ring') return pullRingAroundPlayer(w, cfg.shinraRingRadius);
      if (cfg.shinraMode === 'wave') return pullWaveInward(w, cfg.shinraWaveBatch, WAVE_TIERS);

      let lockedNow = false;
      let pts = shinraState.anchors;
      if (cfg.shinraFollow || forceNewAnchor || !pts || pts.length === 0) {
        pts = setShinraAnchor(dist, angleDeg);
        lockedNow = !!(pts && pts.length);
      }
      if (!pts || !pts.length) return { pulled: 0, ready: false, lockedNow: false, anchors: [] };

      let pulled = 0;
      const count = pts.length;
      for (const e of w.enemies) {
        if (!isAliveEnemy(e)) continue;
        const target = pts[pulled % count];
        e.x = target.x;
        e.y = target.y;
        pulled++;
      }
      return { pulled, ready: true, lockedNow, anchors: pts };
    };

    // ==================== 建立 UI 面板 ====================
    const wrap = D.createElement('div');
    wrap.id = 'ac-wrap';
    ['mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'pointerdown', 'pointerup', 'wheel'].forEach(ev => {
      wrap.addEventListener(ev, e => e.stopPropagation(), false);
    });

    const stTag = D.createElement('style');
    stTag.textContent =
      '#ac-wrap{position:fixed;top:12px;left:12px;z-index:2147483647;pointer-events:auto;font:13.5px/1.45 system-ui,-apple-system,sans-serif;user-select:none;-webkit-user-select:none;transform-origin:top left;color-scheme:dark;accent-color:#e5b869;}' +
      '#ac-wrap input[type="text"],#ac-wrap input[type="number"],#ac-wrap select{user-select:text;-webkit-user-select:text;background:#222;color:#fff;border:1px solid #666;border-radius:4px;box-sizing:border-box;touch-action:manipulation;font-size:13.5px;min-height:30px;padding:3px 6px;}' +
      '#ac-wrap input[type="checkbox"],#ac-wrap input[type="radio"]{width:16px;height:16px;flex-shrink:0;margin:0;cursor:pointer;}' +
      '#ac-wrap label{cursor:pointer;}' +
      '#ac-wrap button{cursor:pointer;border-radius:5px;touch-action:manipulation;font-size:13px;white-space:nowrap;flex-shrink:0;box-sizing:border-box;}' +
      '.ac-chk{display:flex;align-items:center;gap:7px;line-height:1.35;}' +
      '.ac-inl{display:inline-flex;align-items:center;gap:6px;line-height:1.35;}' +
      '#ac-fab{display:none;width:auto;min-width:74px;height:38px;padding:0 12px;border-radius:19px;background:rgba(18,18,22,0.95);color:#e5b869;border:2px solid #8c6d3f;align-items:center;justify-content:center;font-weight:bold;font-size:13.5px;white-space:nowrap;cursor:move;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:0 3px 10px rgba(0,0,0,0.65);}' +
      '#ac-panel{background:rgba(16,16,20,0.96);color:#f2e9d8;border:1px solid #8c6d3f;border-radius:8px;padding:9px 10px;width:clamp(312px,92vw,520px);max-width:calc(100vw - 12px);box-sizing:border-box;max-height:82vh;max-height:82dvh;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-shadow:0 6px 20px rgba(0,0,0,0.8);transition:opacity 0.15s;}' +
      '#ac-drag{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:7px;font-weight:bold;font-size:14.5px;color:#e5b869;cursor:move;touch-action:none;padding-bottom:6px;border-bottom:1px solid #3a3020;}' +
      '.ac-tb{cursor:pointer;color:#ddd;padding:2px 8px;min-height:24px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #666;border-radius:4px;font-size:12px;white-space:nowrap;flex-shrink:0;touch-action:manipulation;}' +
      '.ac-tab{flex:1 1 0;min-width:0;padding:7px 4px;background:#1e1e1e;color:#ddd;border:1px solid #4a4a4a;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.ac-tab.on{background:#3a2e19;color:#ffd700;border-color:#8c6d3f;font-weight:bold;}' +
      '.ac-box{border:1px solid #382e1e;background:#121216;border-radius:6px;padding:7px 8px;margin-bottom:7px;}' +
      '.ac-w{width:100%;}' +
      '.ac-row{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 0;border-bottom:1px solid #222;}' +
      '.ac-row label{flex:1;min-width:0;display:flex;align-items:center;gap:6px;font-size:13px;}' +
      '.ac-kw-tag{display:inline-flex;align-items:center;gap:5px;background:#2b2315;border:1px solid #755b32;color:#ffd700;padding:3px 8px;border-radius:12px;font-size:12.5px;max-width:100%;}' +
      '.ac-grp-tag{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#172721;border:1px solid #356b53;color:#b2f5d6;padding:5px 8px;border-radius:6px;font-size:12.5px;line-height:1.35;}' +
      '.ac-kw-del{cursor:pointer;color:#f88;font-weight:bold;padding:0 4px;font-size:15px;line-height:1;flex-shrink:0;}' +
      '#ac-kw-drop{display:none;max-height:170px;overflow-y:auto;border:1px solid #5a4929;background:#19191d;border-radius:4px;margin-top:5px;}' +
      '.ac-kw-opt{padding:7px 8px;font-size:12.5px;cursor:pointer;border-bottom:1px solid #26262b;display:flex;justify-content:space-between;gap:8px;}' +
      '.ac-kw-opt:hover{background:#2d2518;color:#ffd700;}' +
      '#d2-affix-box{max-height:min(300px,32dvh);overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;border:1px solid #332b1c;padding:6px 8px;margin-bottom:6px;background:#111;border-radius:4px;}' +
      '#ac-cr-affixes{max-height:min(240px,28dvh);overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;border:1px solid #332b1c;padding:5px 8px;background:#111;border-radius:4px;}' +
      '#ac-cr-bases{max-height:min(130px,18dvh);overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;border:1px solid #332b1c;padding:6px 7px;background:#111;border-radius:4px;display:none;flex-wrap:wrap;gap:6px 10px;margin-top:6px;}' +
      '.ac-fold{width:100%;text-align:left;background:#1b1a17;color:#e5b869;border:1px solid #4a3d26;padding:6px 9px;display:flex;justify-content:space-between;align-items:center;}' +
      '.ac-fg-log{font-size:12px;font-family:monospace;background:#0d0e11;border:1px solid #2e2618;border-radius:5px;padding:6px 8px;color:#ccc;max-height:110px;overflow-y:auto;line-height:1.45;margin-top:7px;word-break:break-word;}' +
      '.ac-sr-ctrl{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 0;border-bottom:1px solid #232018;flex-wrap:wrap;}' +
      '.ac-sr-ctrl:last-child{border-bottom:none;}' +
      '.ac-step-btn{min-width:42px;height:28px;padding:0 7px;background:#26221b;color:#ffd700;border:1px solid #6e5a35;font-weight:bold;font-size:12px;}' +
      '.ac-step-btn:active{background:#3d3527;}' +
      '.ac-sr-mode{flex:1 1 0;min-width:0;padding:7px 5px;background:#1d1d22;color:#ccc;border:1px solid #4a4a52;font-weight:bold;font-size:12.5px;}' +
      '.ac-sr-mode.on{background:#1b382c;color:#7fd8be;border-color:#3d8c5a;}';
    wrap.appendChild(stTag);

    const fab = D.createElement('div');
    fab.id = 'ac-fab';
    fab.textContent = 'V10助手';

    const craftSlotOpts = [
      ['body', '身體護甲'], ['weapon', '武器'], ['shield', '盾牌 / 副手'], ['quiver', '箭袋 / 弩箭'],
      ['head', '頭盔 / 頭環'], ['gloves', '手套'], ['belt', '腰帶'], ['boots', '鞋子'],
      ['ring', '戒指'], ['amulet', '項鍊'], ['all', '全部部位']
    ];

    const box = D.createElement('div');
    box.id = 'ac-panel';
    box.innerHTML =
      '<div id="ac-drag"><span>:: V10爬塔助手</span>' +
      '<span style="display:flex;gap:4px;flex-shrink:0;">' +
      '<span id="ac-zm-out" class="ac-tb" data-nodrag="1">A-</span>' +
      '<span id="ac-zm-in" class="ac-tb" data-nodrag="1">A+</span>' +
      '<span id="ac-op" class="ac-tb" data-nodrag="1" style="color:#9fd3ff;">透</span>' +
      '<span id="ac-min" class="ac-tb" data-nodrag="1" style="color:#ffd700;">－</span></span></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px;color:#bbb;margin-bottom:6px;font-family:monospace;flex-wrap:wrap;">' +
      '<span id="ac-debug">連線:' + (g ? '正常' : '尋找中') + ' | 狀態:' + (g ? g.state : '-') + '</span>' +
      '<span id="ac-state" style="color:#7fd8be;font-weight:bold;">待命</span></div>' +
      '<div style="display:flex;gap:4px;margin-bottom:7px;">' +
      '<button id="ac-mtab-bot" class="ac-tab on">自動爬層</button>' +
      '<button id="ac-mtab-loot" class="ac-tab">詞綴過濾</button>' +
      '<button id="ac-mtab-shinra" class="ac-tab">神羅天征</button>' +
      '<button id="ac-mtab-craft" class="ac-tab">洽西打造</button></div>' +

      // === 分頁 1：自動爬層 ===
      '<div id="ac-mpane-bot">' +
      '<div style="margin-bottom:6px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;">' +
      '<label class="ac-inl"><input type="radio" name="ac-mode" value="highest" ' + (cfg.mode === 'highest' ? 'checked' : '') + '> 衝最高層</label>' +
      '<label class="ac-inl"><input type="radio" name="ac-mode" value="replay" ' + (cfg.mode === 'replay' ? 'checked' : '') + '> 重玩第 <input id="ac-floor" type="number" inputmode="numeric" value="' + cfg.replayFloor + '" min="1" style="width:52px;"> 層</label></div>' +
      '<label class="ac-chk" style="margin-bottom:4px;color:#ffd700;"><input type="checkbox" id="ac-bkey" ' + (cfg.balanceKeys ? 'checked' : '') + '> 依鑰匙缺口補平衡 (恐懼/憎恨/毀滅)</label>' +
      '<label class="ac-chk" style="margin-bottom:4px;color:#ffb86c;"><input type="checkbox" id="ac-auto-organ" ' + (cfg.autoOrgan ? 'checked' : '') + '> 鑰匙齊全自動打器官 (回村開紅門)</label>' +
      '<label class="ac-chk" style="margin-bottom:4px;color:#ff7b7b;"><input type="checkbox" id="ac-auto-tristram" ' + (cfg.autoTristram ? 'checked' : '') + '> 器官齊全自動打三王 (回村開門)</label>' +
      '<label class="ac-chk" style="margin-bottom:4px;color:#ffb48a;"><input type="checkbox" id="ac-stop-full" ' + (cfg.stopOnFullInv ? 'checked' : '') + '> 偵測到物品欄已滿時停止掛機</label>' +
      '<div id="ac-key-info" style="font-size:12px;color:#ccc;margin-bottom:7px;padding-left:23px;font-family:monospace;">鑰匙：讀取中...</div>' +

      '<div class="ac-box">' +
      '<label class="ac-chk" style="color:#ffd700;font-weight:bold;margin-bottom:2px;"><input type="checkbox" id="ac-loot-on" ' + (cfg.lootOn ? 'checked' : '') + '> 啟用自動吸取與過濾</label>' +
      '<div style="font-size:12px;color:#bbb;margin-bottom:6px;padding-left:23px;">兩種方式不開掛機都能生效</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px;">' +
      '<label class="ac-chk" style="color:#9fd3ff;"><input type="radio" name="ac-gmode" value="all" ' + (cfg.gearMode === 'all' ? 'checked' : '') + '> 裝備全吸 (依玩家遊戲設定)</label>' +
      '<label class="ac-chk" style="color:#a8f0cf;"><input type="radio" name="ac-gmode" value="usr" ' + (cfg.gearMode === 'usr' ? 'checked' : '') + '> 只撿暗金 / 套裝 / 符文</label>' +
      '<label class="ac-chk" style="color:#ffd700;"><input type="radio" name="ac-gmode" value="filter" ' + (cfg.gearMode === 'filter' ? 'checked' : '') + '> 詞綴 / 特定裝過濾 (達標進包，未達標全賣)</label>' +
      '</div><div id="ac-filter-tip" style="color:#9f9;font-size:12px;margin-top:6px;word-break:break-all;"></div></div>' +

      '<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px;">' +
      '<label class="ac-chk" style="color:#ffb86c;"><input type="checkbox" id="ac-pick-ko" ' + (cfg.pickKeysOrgans ? 'checked' : '') + '> 自動撿取鑰匙與器官</label>' +
      '<label class="ac-chk" style="color:#f472b6;"><input type="checkbox" id="ac-pick-codex" ' + (cfg.pickCodex ? 'checked' : '') + '> 自動撿取赫拉迪姆法典 (技能變體)</label>' +
      '<label class="ac-chk" style="color:#c084fc;"><input type="checkbox" id="ac-keep-eth" ' + (cfg.keepEthereal ? 'checked' : '') + '> 詞綴過濾時保留無形 (暗金/套裝/符文之語)</label>' +
      '<label class="ac-chk" style="color:#e5b869;"><input type="checkbox" id="ac-chest" ' + (cfg.autoChest ? 'checked' : '') + '> 自動開寶箱</label>' +
      '<label class="ac-chk" style="color:#7fd8be;"><input type="checkbox" id="ac-low" ' + (cfg.lowPower ? 'checked' : '') + '> 戰鬥省電模式</label>' +
      '<label class="ac-chk" style="color:#9fd3ff;"><input type="checkbox" id="ac-ap" ' + (cfg.antiPause ? 'checked' : '') + '> 防切窗暫停與自動繼續</label>' +
      '</div>' +
      '<button id="ac-btn" class="ac-w" style="padding:9px 8px;background:#8c2d19;color:#fff;border:1px solid #c94a30;font-weight:bold;font-size:14.5px;">啟動自動掛機</button></div>' +

      // === 分頁 2：詞綴過濾 ===
      '<div id="ac-mpane-loot" style="display:none;">' +
      '<div class="ac-box">' +
      '<div style="color:#ffd700;font-weight:bold;margin-bottom:5px;">特定裝關鍵字 (最多 20 個，不比對底材)</div>' +
      '<div style="display:flex;gap:6px;align-items:center;">' +
      '<input id="ac-kw-inp" type="text" placeholder="輸入中/英文名聯想候補..." style="flex:1;min-width:0;">' +
      '<button id="ac-kw-add" style="padding:4px 11px;min-height:30px;background:#2d2518;color:#ffd700;border:1px solid #755b32;">加入</button></div>' +
      '<div id="ac-kw-drop"></div>' +
      '<div id="ac-kw-tags" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;"></div></div>' +
      '<div class="ac-box">' +
      '<div style="color:#7fd8be;font-weight:bold;margin-bottom:5px;">詞綴條件組 (最多 20 組，任一組命中即撿)</div>' +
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
      '<button id="d2-add-grp" style="flex:1.4;min-width:0;padding:7px 8px;background:#243b30;color:#9ff0c8;border:1px solid #418566;font-weight:bold;font-size:12.5px;">+ 新增篩選組 (0/20)</button>' +
      '<button id="d2-clear-b" style="padding:7px 10px;background:#2b1a1a;color:#f99;border:1px solid #6e3535;font-size:12.5px;">清空勾選</button></div>' +
      '<div id="d2-grp-tags" style="display:flex;flex-direction:column;gap:5px;"></div></div>' +
      '<button id="d2-apply-b" class="ac-w" style="padding:9px 8px;background:#163322;color:#7f9;border:1px solid #3d8c5a;font-weight:bold;font-size:14.5px;">套用查詢過濾</button>' +
      '<div id="d2-st" style="font-size:12px;color:#8f8;margin-top:6px;padding-top:5px;border-top:1px solid #2e2618;word-break:break-all;"></div></div>' +

      // === 分頁 3：神羅天征 (V10 整合 V5 三點定點 / 層波 / 變速同步) ===
      '<div id="ac-mpane-shinra" style="display:none;">' +
      '<div class="ac-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">' +
      '<span style="color:#ffd700;font-weight:bold;">神羅天征（V10 三點定點 / 變速同步）</span>' +
      '<span id="sr-link-badge" style="font-size:12px;color:#9fd3ff;font-family:monospace;">1000ms</span></div>' +
      '<div id="sr-status-desc" style="font-size:12px;color:#bbb;margin-bottom:8px;line-height:1.45;word-break:break-all;">狀態讀取中...</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:8px;">' +
      '<button id="sr-toggle-btn" style="flex:1.2;min-width:0;padding:8px 8px;background:#8c2d19;color:#fff;border:1px solid #c94a30;font-weight:bold;font-size:12.5px;">開啟神羅天征</button>' +
      '<button id="sr-anchor-btn" style="padding:8px 10px;background:#2d2518;color:#ffd700;border:1px solid #8c6d3f;font-weight:bold;font-size:12.5px;">三點定點並吸怪</button></div>' +
      '<div style="display:flex;gap:5px;">' +
      '<button class="ac-sr-mode" data-m="anchor">三點定點</button>' +
      '<button class="ac-sr-mode" data-m="ring">環繞模式</button>' +
      '<button class="ac-sr-mode" data-m="wave">層波模式</button></div>' +
      '</div>' +

      '<div class="ac-box">' +
      '<div style="color:#7fd8be;font-weight:bold;margin-bottom:4px;">模式參數自訂</div>' +
      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">定點距離 (步進 50)</span>' +
      '<span style="display:inline-flex;align-items:center;gap:5px;">' +
      '<button id="sr-dist-dec" class="ac-step-btn">-50</button>' +
      '<span id="sr-dist-val" style="min-width:42px;text-align:center;color:#ffd700;font-weight:bold;font-family:monospace;">200</span>' +
      '<button id="sr-dist-inc" class="ac-step-btn">+50</button></span></div>' +

      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">三點角度 ±° (步進 5)</span>' +
      '<span style="display:inline-flex;align-items:center;gap:5px;">' +
      '<button id="sr-ang-dec" class="ac-step-btn">-5°</button>' +
      '<span id="sr-ang-val" style="min-width:42px;text-align:center;color:#ffd700;font-weight:bold;font-family:monospace;">45°</span>' +
      '<button id="sr-ang-inc" class="ac-step-btn">+5°</button></span></div>' +

      '<div class="ac-sr-ctrl">' +
      '<label class="ac-chk" style="color:#9fd3ff;width:100%;"><input type="checkbox" id="sr-follow-chk" ' + (cfg.shinraFollow ? 'checked' : '') + '> 座標跟隨人物 (關閉則固定原地三點)</label>' +
      '</div>' +

      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">環繞距離 (步進 50)</span>' +
      '<span style="display:inline-flex;align-items:center;gap:5px;">' +
      '<button id="sr-ring-dec" class="ac-step-btn">-50</button>' +
      '<span id="sr-ring-val" style="min-width:42px;text-align:center;color:#ffd700;font-weight:bold;font-family:monospace;">200</span>' +
      '<button id="sr-ring-inc" class="ac-step-btn">+50</button></span></div>' +

      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">層波吸怪數 (步進 5)</span>' +
      '<span style="display:inline-flex;align-items:center;gap:5px;">' +
      '<button id="sr-wave-dec" class="ac-step-btn">-5</button>' +
      '<span id="sr-wave-val" style="min-width:42px;text-align:center;color:#ffd700;font-weight:bold;font-family:monospace;">15</span>' +
      '<button id="sr-wave-inc" class="ac-step-btn">+5</button></span></div>' +
      '</div>' +
      '<div id="sr-feedback" style="font-size:12px;color:#9f9;min-height:18px;"></div>' +
      '</div>' +

      // === 分頁 4：洽西打造 ===
      '<div id="ac-mpane-craft" style="display:none;">' +
      '<div class="ac-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">' +
      '<span style="color:#e5b869;font-weight:bold;">1. 選擇職業與部位</span>' +
      '<span style="display:flex;align-items:center;gap:6px;">' +
      '<span id="ac-cr-ess" style="color:#9fd3ff;font-size:12px;font-family:monospace;">憎恨:- | 毀滅:-</span>' +
      '<button id="ac-cr-reload" style="padding:2px 9px;background:#2d2518;color:#ffd700;border:1px solid #755b32;font-size:12px;">重載</button></span></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:7px;">' +
      '<select id="ac-cr-cls" style="width:98px;flex-shrink:0;color:#9fd3ff;">' +
      clsKeys.map((k, i) => '<option value="' + k + '" ' + (cfg.craft.cls === k ? 'selected' : '') + '>' + clsNames[i] + '</option>').join('') +
      '</select><select id="ac-cr-slot" style="flex:1;min-width:0;color:#ffd700;border-color:#6e5a35;">' +
      craftSlotOpts.map(([k, n]) => '<option value="' + k + '" ' + (cfg.craft.slot === k ? 'selected' : '') + '>' + n + '</option>').join('') +
      '</select></div>' +
      '<button id="ac-cr-base-toggle" class="ac-fold">' +
      '<span id="ac-cr-base-lbl">▶ 指定特定底材（預設全接受）</span>' +
      '<span id="ac-cr-base-cnt" style="color:#999;font-size:12px;">未指定</span></button>' +
      '<div id="ac-cr-bases"><span style="color:#888;font-size:12px;">載入中...</span></div></div>' +

      '<div class="ac-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;gap:6px;">' +
      '<span style="color:#7fd8be;font-weight:bold;">2. 勾選想要的詞綴</span>' +
      '<span style="display:flex;align-items:center;gap:8px;">' +
      '<span id="ac-cr-want-cnt" style="color:#ffd700;font-size:12px;">已選: 0</span>' +
      '<button id="ac-cr-clear" style="padding:2px 9px;background:#2b1a1a;color:#f99;border:1px solid #6e3535;font-size:12px;">清空</button></span></div>' +
      '<div id="ac-cr-affixes"><div style="color:#888;font-size:12px;">切換至此頁自動讀取可用詞綴</div></div></div>' +

      '<div class="ac-box" style="display:flex;flex-direction:column;gap:7px;">' +
      '<span style="color:#e5b869;font-weight:bold;">3. 打造方式</span>' +
      '<div style="display:flex;flex-direction:column;gap:6px;font-size:13px;">' +
      '<label class="ac-chk" style="color:#9fd3ff;"><input type="radio" name="ac-cr-mode" value="farm" ' + (cfg.craft.mode === 'farm' ? 'checked' : '') + '> 只打鐵匠 存底材（不花任何精華）</label>' +
      '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;">' +
      '<label class="ac-inl" style="color:#ffd700;"><input type="radio" name="ac-cr-mode" value="craft" ' + (cfg.craft.mode === 'craft' ? 'checked' : '') + '> 篩詞做裝（不足打鐵匠）：</label>' +
      '<span id="ac-cr-ess-opts" style="display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px 10px;opacity:' + (cfg.craft.mode === 'craft' ? '1' : '0.5') + ';">' +
      '<span class="ac-inl" style="color:#a8f0cf;font-size:12px;"><label class="ac-inl"><input type="checkbox" id="ac-cr-reroll" ' + (cfg.craft.useReroll ? 'checked' : '') + '> 重抽&lt;</label><input id="ac-cr-rh" type="number" inputmode="numeric" min="0" value="' + cfg.craft.reserveHatred + '" style="width:48px;"></span>' +
      '<span class="ac-inl" style="color:#ffd700;font-size:12px;"><label class="ac-inl"><input type="checkbox" id="ac-cr-raise" ' + (cfg.craft.useRaise ? 'checked' : '') + '> 強化&lt;</label><input id="ac-cr-rd" type="number" inputmode="numeric" min="0" value="' + cfg.craft.reserveDestruct + '" style="width:48px;"></span>' +
      '</span></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:5px;padding-top:5px;border-top:1px solid #26221a;">' +
      '<label class="ac-chk" style="color:#a8f0cf;font-size:13px;"><input type="checkbox" id="ac-cr-stophit" ' + (cfg.craft.stopOnHit ? 'checked' : '') + '> 打到目標就停止 <span style="color:#999;font-size:12px;">(未打到自動連刷)</span></label>' +
      '<label class="ac-chk" style="color:#9fd3ff;font-size:13px;"><input type="checkbox" id="ac-cr-sellempty" ' + (cfg.craft.sellEmptyCraft ? 'checked' : '') + '> 自動賣出背包空詞綴打造裝 <span style="color:#999;font-size:12px;">(省空間)</span></label></div></div>' +

      '<button id="ac-cr-btn" class="ac-w" style="padding:10px;background:#7c3a10;color:#fff;border:1px solid #d97706;font-weight:bold;font-size:14.5px;">開始自動恰西打造</button>' +
      '<div id="ac-cr-log" class="ac-fg-log">就緒：請選擇職業與部位，於營地啟動。</div></div>';

    wrap.appendChild(fab);
    wrap.appendChild(box);
    const mountRoot = getMount();
    if (!mountRoot) { alert('網頁尚未載入完成'); return; }
    mountRoot.appendChild(wrap);

    const stEl = D.getElementById('ac-state');
    const dbgEl = D.getElementById('ac-debug');
    const keyInfoEl = D.getElementById('ac-key-info');
    const btnEl = D.getElementById('ac-btn');
    const bkeyEl = D.getElementById('ac-bkey');
    const autoOrganEl = D.getElementById('ac-auto-organ');
    const autoTristramEl = D.getElementById('ac-auto-tristram');
    const stopFullEl = D.getElementById('ac-stop-full');
    const pickKoEl = D.getElementById('ac-pick-ko');
    const pickCodexEl = D.getElementById('ac-pick-codex');
    const keepEthEl = D.getElementById('ac-keep-eth');
    const chestEl = D.getElementById('ac-chest');
    const lowEl = D.getElementById('ac-low');
    const apEl = D.getElementById('ac-ap');
    const setStatus = t => { stEl.textContent = t; stEl.title = t; };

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
    const mTabCraft = D.getElementById('ac-mtab-craft');
    const mPaneBot = D.getElementById('ac-mpane-bot');
    const mPaneLoot = D.getElementById('ac-mpane-loot');
    const mPaneShinra = D.getElementById('ac-mpane-shinra');
    const mPaneCraft = D.getElementById('ac-mpane-craft');

    let refreshCraftPanel = () => {};
    let renderShinraUI = () => {};

    const switchTab = tabName => {
      mPaneBot.style.display = tabName === 'bot' ? 'block' : 'none';
      mPaneLoot.style.display = tabName === 'loot' ? 'block' : 'none';
      mPaneShinra.style.display = tabName === 'shinra' ? 'block' : 'none';
      mPaneCraft.style.display = tabName === 'craft' ? 'block' : 'none';
      mTabBot.classList.toggle('on', tabName === 'bot');
      mTabLoot.classList.toggle('on', tabName === 'loot');
      mTabShinra.classList.toggle('on', tabName === 'shinra');
      mTabCraft.classList.toggle('on', tabName === 'craft');
      if (tabName === 'shinra') renderShinraUI();
      if (tabName === 'craft') refreshCraftPanel();
      centerPanel();
    };
    mTabBot.onclick = () => switchTab('bot');
    mTabLoot.onclick = () => switchTab('loot');
    mTabShinra.onclick = () => switchTab('shinra');
    mTabCraft.onclick = () => switchTab('craft');

    let craftRunning = false;
    let toggleAutoBot = () => {};

    const bindDrag = (el, isFab, onClick, onLongPress) => {
      let dragged = false, longPressed = false, sx = 0, sy = 0, ox = 0, oy = 0, pid = null, active = false, lpTimer = null;
      const isND = t => Boolean(t && t.closest && t.closest('[data-nodrag]'));
      const clearLp = () => { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } };
      const start = (cx, cy, e) => {
        if (isND(e.target)) return false;
        dragged = false; longPressed = false; active = true; sx = cx; sy = cy;
        const r = wrap.getBoundingClientRect();
        ox = r.left; oy = r.top;
        clearLp();
        if (onLongPress) {
          lpTimer = setTimeout(() => {
            lpTimer = null;
            if (!active || dragged) return;
            longPressed = true;
            try { navigator.vibrate?.(30); } catch (x) {}
            onLongPress();
          }, 550);
        }
        return true;
      };
      const move = (cx, cy) => {
        if (!active) return;
        if (Math.abs(cx - sx) > 8 || Math.abs(cy - sy) > 8) {
          dragged = true;
          clearLp();
          wrap.style.left = (ox + cx - sx) + 'px';
          wrap.style.top = (oy + cy - sy) + 'px';
          clampActiveRect(isFab);
        }
      };
      const end = () => {
        clearLp();
        if (!active) return;
        active = false;
        try { if (pid !== null) el.releasePointerCapture?.(pid); } catch (x) {}
        pid = null;
        if (dragged) { clampActiveRect(isFab); if (isFab) saveCfg(); }
        if (!dragged && !longPressed && onClick) onClick();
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
        el.addEventListener('pointercancel', () => { clearLp(); active = false; pid = null; });
      } else {
        el.addEventListener('touchstart', e => { const t = e.touches && e.touches[0]; if (t && start(t.clientX, t.clientY, e)) e.preventDefault(); }, { passive: false });
        W.addEventListener('touchmove', e => { const t = e.touches && e.touches[0]; if (active && t) { e.preventDefault(); move(t.clientX, t.clientY); } }, { passive: false });
        W.addEventListener('touchend', () => end());
        W.addEventListener('touchcancel', () => { clearLp(); active = false; });
        el.addEventListener('mousedown', e => {
          if (e.button !== 0 || !start(e.clientX, e.clientY, e)) return;
          const mm = ev => move(ev.clientX, ev.clientY);
          const mu = () => { W.removeEventListener('mousemove', mm); W.removeEventListener('mouseup', mu); end(); };
          W.addEventListener('mousemove', mm);
          W.addEventListener('mouseup', mu);
        });
      }
    };
    bindDrag(D.getElementById('ac-drag'), false, null, null);
    bindDrag(
      fab,
      true,
      () => { fab.style.display = 'none'; box.style.display = 'block'; applyUiStyle(); },
      () => { toggleAutoBot(); }
    );
    D.getElementById('ac-min').onclick = () => { box.style.display = 'none'; fab.style.display = 'flex'; applyFabPos(); };

    // ==================== 神羅天征分頁 UI 與控制 ====================
    const srToggleBtn = D.getElementById('sr-toggle-btn');
    const srAnchorBtn = D.getElementById('sr-anchor-btn');
    const srStatusDesc = D.getElementById('sr-status-desc');
    const srLinkBadge = D.getElementById('sr-link-badge');
    const srDistVal = D.getElementById('sr-dist-val');
    const srAngVal = D.getElementById('sr-ang-val');
    const srFollowChk = D.getElementById('sr-follow-chk');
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

    const getModeLabel = m => (m === 'ring' ? '環繞模式' : m === 'wave' ? '層波模式' : '三點定點');

    renderShinraUI = () => {
      const { linked, speed, intervalMs } = getPullIntervalMs();
      const linkText = linked ? `🔗${speed.toFixed(2)}x` : '1.00x';
      const actualText = shinraState.lastActualGapMs != null ? ` / 實測 ${shinraState.lastActualGapMs}ms` : '';
      if (srLinkBadge) srLinkBadge.textContent = `${linkText}・${intervalMs}ms${actualText}`;
      if (srToggleBtn) {
        srToggleBtn.textContent = cfg.shinraAuto ? '關閉神羅天征 (運行中)' : '開啟神羅天征';
        srToggleBtn.style.background = cfg.shinraAuto ? '#2e6b3e' : '#8c2d19';
        srToggleBtn.style.borderColor = cfg.shinraAuto ? '#47a360' : '#c94a30';
      }
      if (srAnchorBtn) {
        srAnchorBtn.textContent = cfg.shinraMode === 'anchor' ? '三點定點並吸怪' : (cfg.shinraMode === 'ring' ? '立即環繞吸怪' : '重整層波群組');
      }
      srModeBtns.forEach(b => { b.classList.toggle('on', b.dataset.m === cfg.shinraMode); });
      if (srDistVal) srDistVal.textContent = String(cfg.shinraAnchorDist);
      if (srAngVal) srAngVal.textContent = `${cfg.shinraAngleDeg}°`;
      if (srFollowChk) srFollowChk.checked = Boolean(cfg.shinraFollow);
      if (srRingVal) srRingVal.textContent = String(cfg.shinraRingRadius);
      if (srWaveVal) srWaveVal.textContent = String(cfg.shinraWaveBatch);
      if (srStatusDesc) {
        if (cfg.shinraMode === 'anchor') {
          const followStr = cfg.shinraFollow ? '跟隨人物' : '固定原地';
          const coordStr = shinraState.anchors.length
            ? shinraState.anchors.map((p, i) => `P${i + 1}(${p.x.toFixed(0)},${p.y.toFixed(0)})`).join(' ')
            : '尚未鎖定座標';
          srStatusDesc.textContent = `【三點定點｜${followStr}】距離 ${cfg.shinraAnchorDist}、角度 +${cfg.shinraAngleDeg}°/0°/-${cfg.shinraAngleDeg}°（輪流取餘數分配）。座標：${coordStr}`;
        } else if (cfg.shinraMode === 'ring') {
          srStatusDesc.textContent = `【環繞模式】以角色為中心圍成圓圈（半徑距離 ${cfg.shinraRingRadius}，隨角色移動）`;
        } else {
          srStatusDesc.textContent = `【層波模式】每次抓取 ${cfg.shinraWaveBatch} 隻至外圈 500，既有群組依序往內推進（500→300→100）`;
        }
      }
    };

    let shinraTimer = null;
    const scheduleNextPull = (immediate = false) => {
      if (shinraTimer) { clearTimeout(shinraTimer); shinraTimer = null; }
      const { intervalMs } = getPullIntervalMs();
      const delay = immediate ? 0 : intervalMs;
      shinraTimer = setTimeout(() => {
        if (cfg.shinraAuto && inRunShinra()) {
          const now = performance.now();
          if (shinraState.lastPullTs > 0) shinraState.lastActualGapMs = Math.round(now - shinraState.lastPullTs);
          shinraState.lastPullTs = now;
          pullEnemies(cfg.shinraAnchorDist, cfg.shinraAngleDeg, false);
        } else {
          shinraState.lastPullTs = 0;
          shinraState.lastActualGapMs = null;
        }
        if (mPaneShinra.style.display !== 'none') renderShinraUI();
        scheduleNextPull(false);
      }, delay);
    };

    if (W.__acShinraTimer) clearTimeout(W.__acShinraTimer);
    const wrapSchedule = (imm = false) => { scheduleNextPull(imm); W.__acShinraTimer = shinraTimer; };

    if (!W.__acShinraSpeedHooked) {
      W.__acShinraSpeedHooked = true;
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
      const res = pullEnemies(cfg.shinraAnchorDist, cfg.shinraAngleDeg, true);
      renderShinraUI();
      setSrFeedback(res.ready ? `已更新三點定點（距離 ${cfg.shinraAnchorDist} / ±${cfg.shinraAngleDeg}°）並吸取 ${res.pulled} 隻怪` : '尚未進入戰鬥或未抓到角色資料', res.ready ? '#ffd700' : '#f88');
    };

    srModeBtns.forEach(btnM => {
      btnM.onclick = () => {
        const next = btnM.dataset.m;
        if (!['anchor', 'ring', 'wave'].includes(next)) return;
        cfg.shinraMode = next;
        if (next === 'wave') resetWaveState();
        saveCfg();
        if (cfg.shinraAuto && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, cfg.shinraAngleDeg, false);
        renderShinraUI();
        setSrFeedback(`已切換為【${getModeLabel(next)}】`);
      };
    });

    const setShinraDist = val => {
      cfg.shinraAnchorDist = Math.min(2000, Math.max(0, Math.round(Number(val) || 0)));
      saveCfg();
      if ((cfg.shinraFollow || shinraState.anchors.length) && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, cfg.shinraAngleDeg, true);
      renderShinraUI();
    };
    const setShinraAngleDeg = val => {
      cfg.shinraAngleDeg = Math.min(180, Math.max(0, Math.round(Number(val) || 0)));
      saveCfg();
      if ((cfg.shinraFollow || shinraState.anchors.length) && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, cfg.shinraAngleDeg, true);
      renderShinraUI();
    };
    const setShinraFollow = checked => {
      cfg.shinraFollow = Boolean(checked);
      saveCfg();
      if (typeof W.__D2ED?.syncLinkedState === 'function') W.__D2ED.syncLinkedState();
      renderShinraUI();
      setSrFeedback(cfg.shinraFollow ? '座標跟隨人物：已開啟' : '座標跟隨人物：已關閉（固定原地）');
    };

    D.getElementById('sr-dist-dec').onclick = () => setShinraDist(cfg.shinraAnchorDist - 50);
    D.getElementById('sr-dist-inc').onclick = () => setShinraDist(cfg.shinraAnchorDist + 50);
    D.getElementById('sr-ang-dec').onclick = () => setShinraAngleDeg(cfg.shinraAngleDeg - 5);
    D.getElementById('sr-ang-inc').onclick = () => setShinraAngleDeg(cfg.shinraAngleDeg + 5);
    if (srFollowChk) srFollowChk.onchange = () => setShinraFollow(srFollowChk.checked);
    D.getElementById('sr-ring-dec').onclick = () => { cfg.shinraRingRadius = Math.max(50, cfg.shinraRingRadius - 50); saveCfg(); if (cfg.shinraMode === 'ring' && cfg.shinraAuto && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, cfg.shinraAngleDeg, false); renderShinraUI(); };
    D.getElementById('sr-ring-inc').onclick = () => { cfg.shinraRingRadius = Math.min(2000, cfg.shinraRingRadius + 50); saveCfg(); if (cfg.shinraMode === 'ring' && cfg.shinraAuto && inRunShinra()) pullEnemies(cfg.shinraAnchorDist, cfg.shinraAngleDeg, false); renderShinraUI(); };
    D.getElementById('sr-wave-dec').onclick = () => { cfg.shinraWaveBatch = Math.max(5, cfg.shinraWaveBatch - 5); saveCfg(); renderShinraUI(); };
    D.getElementById('sr-wave-inc').onclick = () => { cfg.shinraWaveBatch = Math.min(200, cfg.shinraWaveBatch + 5); saveCfg(); renderShinraUI(); };

    W.__D2MOD_SHINRA_LOADED = true;
    W.__D2MOD_SHINRA = {
      version: 'V10',
      defaultDist: 200,
      defaultAngleDeg: 45,
      waveTiers: WAVE_TIERS,
      setAnchor: setShinraAnchor,
      setMode: next => {
        if (!['anchor', 'ring', 'wave'].includes(next)) return cfg.shinraMode;
        cfg.shinraMode = next;
        if (next === 'wave') resetWaveState();
        saveCfg();
        renderShinraUI();
        return cfg.shinraMode;
      },
      setDist: setShinraDist,
      setAngleDeg: setShinraAngleDeg,
      setFollow: setShinraFollow,
      pullEnemies,
      resetWaveState,
      getPullIntervalMs,
      state: shinraState
    };

    renderShinraUI();
    wrapSchedule(false);

    // ==================== 詞綴過濾 UI ====================
    const formatGroupText = grp => {
      const slotName = slotMeta[grp.slot]?.label || grp.slot;
      const mTag = grp.match === 'any' ? '任一:' : (grp.match === '2' || grp.match === '3') ? ('中' + grp.match + '條:') : '';
      const rTxt = grp.rules.map(r => zhOf(r.stat) + '>=' + r.min).join(' + ');
      return slotName + ' [' + mTag + rTxt + ']';
    };

    const updSt = () => {
      const st = D.getElementById('d2-st');
      const fTip = D.getElementById('ac-filter-tip');
      const ethTxt = cfg.keepEthereal ? '無形暗金/套裝/符文語' : '';
      const kwTxt = cfg.nameKws.length ? ('關鍵字(' + cfg.nameKws.join('/') + ')') : '';
      const grpTxt = cfg.filterGroups.length ? cfg.filterGroups.map(formatGroupText).join(' OR ') : '';
      const condTxt = [ethTxt, kwTxt, grpTxt].filter(Boolean).join(' OR ');

      if (fTip) {
        if (!cfg.lootOn) { fTip.style.color = '#aaa'; fTip.textContent = '拾取過濾：已暫停'; }
        else if (cfg.gearMode === 'all') { fTip.style.color = '#9fd3ff'; fTip.textContent = '目前：裝備全吸（依玩家遊戲設定）'; }
        else if (cfg.gearMode === 'usr') { fTip.style.color = '#a8f0cf'; fTip.textContent = '目前：只撿暗金 / 套裝 / 符文'; }
        else if (condTxt) { fTip.style.color = '#9f9'; fTip.textContent = '達標進包：' + condTxt + '（未達標全賣，火炬保留）'; }
        else { fTip.style.color = '#f88'; fTip.textContent = '尚未設定條件，裝備將全部賣出（火炬保留）'; }
      }
      if (!st) return;
      if (!cfg.lootOn) { st.textContent = '拾取過濾：已暫停'; return; }
      if (cfg.gearMode === 'all') st.textContent = '裝備模式：裝備全吸 (依玩家遊戲設定)';
      else if (cfg.gearMode === 'usr') st.textContent = '裝備模式：只撿暗金 / 套裝 / 符文';
      else st.textContent = '裝備過濾：' + (condTxt || '無條件 (未達標全賣)');
    };

    const kwInp = D.getElementById('ac-kw-inp');
    const kwDrop = D.getElementById('ac-kw-drop');
    const kwTags = D.getElementById('ac-kw-tags');

    const renderKwTags = () => {
      kwTags.innerHTML = cfg.nameKws.length
        ? cfg.nameKws.map((k, i) => '<span class="ac-kw-tag"><span>' + esc(k) + '</span><span class="ac-kw-del" data-i="' + i + '">×</span></span>').join('')
        : '<span style="color:#999;font-size:12px;">尚未新增特定裝關鍵字</span>';
      kwTags.querySelectorAll('.ac-kw-del').forEach(el => {
        el.onclick = () => { cfg.nameKws.splice(Number(el.dataset.i), 1); renderKwTags(); updSt(); saveCfg(); };
      });
    };

    const addKw = val => {
      const k = String(val || '').trim();
      if (!k) return;
      if (cfg.nameKws.some(x => x.toLowerCase() === k.toLowerCase())) { kwInp.value = ''; kwDrop.style.display = 'none'; return; }
      if (cfg.nameKws.length >= 20) { setStatus('特定裝關鍵字最多 20 個'); return; }
      cfg.nameKws.push(k);
      kwInp.value = '';
      kwDrop.style.display = 'none';
      renderKwTags(); updSt(); saveCfg();
    };

    const renderKwSuggest = qRaw => {
      const q = String(qRaw || '').trim().toLowerCase();
      if (!q) { kwDrop.style.display = 'none'; return; }
      const terms = q.split(/\s+/).filter(Boolean);
      const pool = collectSuggestPool();
      const hits = pool.filter(p => terms.every(t => (p.en + ' ' + p.zh).toLowerCase().includes(t))).slice(0, 20);
      if (!hits.length) { kwDrop.style.display = 'none'; return; }
      kwDrop.innerHTML = hits.map(p =>
        '<div class="ac-kw-opt" data-v="' + esc(p.zh || p.en) + '"><span>' + esc(p.zh || p.en) + '</span><span style="color:#aaa;">' + esc(p.zh && p.en ? p.en : '') + '</span></div>'
      ).join('');
      kwDrop.style.display = 'block';
      kwDrop.querySelectorAll('.ac-kw-opt').forEach(el => { el.onclick = () => addKw(el.dataset.v); });
    };

    D.getElementById('ac-kw-add').onclick = () => addKw(kwInp.value);
    kwInp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addKw(kwInp.value); } });
    kwInp.oninput = () => renderKwSuggest(kwInp.value);
    renderKwTags();

    const grpTagsEl = D.getElementById('d2-grp-tags');
    const addGrpBtn = D.getElementById('d2-add-grp');

    const renderFilterGroups = () => {
      if (addGrpBtn) addGrpBtn.textContent = '+ 新增篩選組 (' + cfg.filterGroups.length + '/20)';
      if (!grpTagsEl) return;
      grpTagsEl.innerHTML = cfg.filterGroups.length
        ? cfg.filterGroups.map((grp, i) =>
            '<div class="ac-grp-tag"><span style="word-break:break-all;">' + esc(formatGroupText(grp)) + '</span>' +
            '<span class="ac-kw-del ac-grp-del" data-i="' + i + '">×</span></div>'
          ).join('')
        : '<span style="color:#999;font-size:12px;">尚未新增詞綴篩選組（勾選詞綴後按「新增篩選組」）</span>';
      grpTagsEl.querySelectorAll('.ac-grp-del').forEach(el => {
        el.onclick = () => { cfg.filterGroups.splice(Number(el.dataset.i), 1); renderFilterGroups(); updSt(); saveCfg(); };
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
          p: [['allResist', 5], ...R(11), ['mana', 17], ['attackRatingPoints', 36], ['maxDamage', 3], ['minDamage', 1], ['defense', 30], ['lightningMaxDamage', 71], ['fireMaxDamage', 29], ['coldMaxDamage', 20], ['poisonMaxDamage', 299], ['stamina', 16]],
          s: [['life', 20], ['frw', 3], ['fhr', 5], ['magicFind', 7], ['goldFind', 10], ['strength', 2], ['dexterity', 2], ['maxDamage', 1]]
        },
        gc: {
          p: [...T(1), ['allResist', 15], ...R(30), ['mana', 59], ['attackRatingPoints', 132], ['maxDamage', 10], ['minDamage', 3], ['magicFind', 12], ['defense', 100], ['lightningMaxDamage', 79], ['fireMaxDamage', 36], ['coldMaxDamage', 25], ['poisonMaxDamage', 171], ['stamina', 50]],
          s: [['life', 50], ['fhr', 12], ['frw', 7], ['strength', 6], ['dexterity', 6], ['goldFind', 40], ['maxDamage', 4]]
        },
        jewel_m: {
          p: [['enhancedDamage', 40], ['allResist', 15], ...R(30), ['maxDamage', 15], ['minDamage', 8], ['mana', 20], ['attackRatingPoints', 100], ['defense', 64], ['magicFind', 7], ['firePierce', 8], ['coldPierce', 8], ['lightningPierce', 8], ['poisonPierce', 8], ['lightRadius', 1], ['stamina', 25], ['healStamina', 15]],
          s: [['attackSpeed', 15], ['fireMastery', 50], ['coldMastery', 50], ['lightningMastery', 50], ['poisonMastery', 50], ['magicMastery', 50], ['life', 20], ['strength', 9], ['dexterity', 9], ['energy', 9], ['fhr', 7], ['minDamage', 10], ['maxDamage', 15], ['magicFind', 10], ['goldFind', 30], ['replenishLife', 4], ['thorns', 5], ['coldMaxDamage', 15], ['fireMaxDamage', 50], ['lightningMaxDamage', 100], ['poisonMaxDamage', 103]]
        },
        jewel: {
          p: [['enhancedDamage', 30], ['allResist', 10], ...R(30), ['maxDamage', 9], ['minDamage', 8], ['mana', 15], ['attackRatingPoints', 60], ['defense', 40], ['magicFind', 7], ['firePierce', 4], ['coldPierce', 4], ['lightningPierce', 4], ['poisonPierce', 4], ['lightRadius', 1], ['stamina', 25], ['healStamina', 15]],
          s: [['fireMastery', 25], ['coldMastery', 25], ['lightningMastery', 25], ['poisonMastery', 25], ['magicMastery', 25], ['strength', 9], ['dexterity', 9], ['energy', 9], ['life', 8], ['fhr', 7], ['minDamage', 10], ['maxDamage', 9], ['magicFind', 10], ['goldFind', 30], ['replenishLife', 4], ['thorns', 5], ['coldMaxDamage', 10], ['fireMaxDamage', 50], ['lightningMaxDamage', 100], ['poisonMaxDamage', 103]]
        },
        helm: {
          p: [[csk, 2], ...T(3), ['allResist', 20], ...R(40), ['mana', 90], ['enhancedDefense', 200], ['manaPerLevel', 6], ['attackRatingPoints', 120], ['attackRatingPercentPerLevel', 2], ['enhancedDamage', 30], ['magicFind', 10], ['fireMaxDamage', 60], ['lightningMaxDamage', 120], ['coldMaxDamage', 30], ['poisonMaxDamage', 31], ['lightRadius', 2]],
          s: [['fcr', 20], ['frw', 30], ['life', 60], ['strength', 30], ['dexterity', 20], ['energy', 20], ['lifeLeech', 8], ['manaLeech', 8], ['magicFind', 25], ['goldFind', 80], ['damageReduced', 7], ['magicReduced', 3], ['replenishLife', 10], ['poisonLength', 75], ['thorns', 9], ['maxDamage', 8], ['minDamage', 9], ['poisonMaxDamage', 103], ['pickup', 30], ['attackRatingPoints', 30], ['attackRating', 5], ['lightRadius', 5]]
        },
        amulet: {
          p: [[csk, 2], ...T(3), ['allResist', 20], ...R(40), ['mana', 90], ['magicFind', 10], ['attackRatingPoints', 20], ['lightRadius', 2]],
          s: [['fcr', 10], ['life', 60], ['strength', 30], ['dexterity', 20], ['energy', 20], ['lifeLeech', 6], ['manaLeech', 8], ['magicFind', 25], ['goldFind', 80], ['damageReduced', 4], ['magicReduced', 3], ['replenishLife', 10], ['poisonLength', 75], ['minDamage', 9], ['maxDamage', 4], ['coldMaxDamage', 6], ['fireMaxDamage', 6], ['lightningMaxDamage', 23], ['poisonMaxDamage', 171], ['pickup', 30], ['attackRatingPoints', 30], ['attackRating', 5], ['lightRadius', 5]]
        },
        ring: {
          p: [['allResist', 11], ...R(30), ['mana', 90], ['attackRatingPoints', 120], ['magicFind', 10], ['lightRadius', 2]],
          s: [['fcr', 10], ['life', 40], ['strength', 20], ['dexterity', 15], ['energy', 15], ['lifeLeech', 8], ['manaLeech', 6], ['magicFind', 15], ['goldFind', 40], ['damageReduced', 2], ['magicReduced', 2], ['replenishLife', 9], ['poisonLength', 25], ['minDamage', 9], ['maxDamage', 4], ['fireMaxDamage', 6], ['lightningMaxDamage', 23], ['poisonMaxDamage', 171], ['pickup', 30], ['attackRatingPoints', 30], ['attackRating', 5], ['lightRadius', 5]]
        },
        boots: {
          p: [...R(40), ['mana', 40], ['enhancedDefense', 200], ['defensePerLevel', 4], ['lightRadius', 2]],
          s: [['frw', 30], ['lightningMaxDamage', 23], ['dexterity', 9], ['magicFind', 25], ['goldFind', 80], ['replenishLife', 5], ['poisonLength', 25], ['attackRatingPoints', 15], ['lightRadius', 1]]
        },
        gloves: {
          p: [...T(3), ...R(30), ['mana', 40], ['enhancedDefense', 200], ['defensePerLevel', 4], ['attackRatingPoints', 20], ['lightRadius', 2]],
          s: [['attackSpeed', 20], ['strength', 15], ['dexterity', 15], ['lifeLeech', 3], ['manaLeech', 3], ['magicFind', 25], ['goldFind', 80], ['replenishLife', 5], ['poisonLength', 25], ['fireMaxDamage', 6], ['attackRatingPoints', 15], ['attackRating', 5], ['lightRadius', 5]]
        },
        belt: {
          p: [...R(30), ['mana', 20], ['enhancedDefense', 200], ['defensePerLevel', 4], ['lightRadius', 2]],
          s: [['life', 60], ['strength', 30], ['replenishLife', 9], ['goldFind', 80], ['thorns', 6], ['poisonLength', 25], ['coldMaxDamage', 6], ['attackRatingPoints', 15], ['lightRadius', 1]]
        },
        quiver: {
          p: [[csk, 2], ...T(3), ['enhancedDamage', 300], ['allResist', 20], ...R(40), ['mana', 90], ['attackRatingPoints', 150], ['magicFind', 15]],
          s: [['attackSpeed', 20], ['frw', 30], ['life', 60], ['dexterity', 20], ['strength', 20], ['lifeLeech', 8], ['manaLeech', 8], ['crushingBlow', 15], ['deadlyStrike', 20], ['pierce', 33], ['fireMaxDamage', 120], ['coldMaxDamage', 140], ['lightningMaxDamage', 160], ['poisonMaxDamage', 299], ['maxDamage', 20], ['minDamage', 15], ['magicFind', 25], ['goldFind', 80]]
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
        const syncVal = () => {
          const s = inp.dataset.s, grp = inp.dataset.g;
          const store = grp === 'pre' ? B.pre : B.suf;
          if (store[s] !== undefined) store[s] = Math.max(1, Number(inp.value) || 1);
        };
        inp.oninput = syncVal;
        inp.onchange = syncVal;
      });
    };

    const addFilterGroup = () => {
      if (cfg.filterGroups.length >= 20) { setStatus('詞綴篩選組最多 20 組'); return false; }
      const rules = allRules().map(([stat, min]) => ({ stat, min: Math.max(1, Number(min) || 1) }));
      if (!rules.length) { setStatus('請先勾選至少 1 個詞綴條件'); return false; }
      cfg.filterGroups.push({ slot: B.slot, cls: B.cls, match: B.match, rules, maxMods: 0, pureOnly: false });
      B.pre = {}; B.suf = {};
      renderAffixes(); renderFilterGroups(); updSt(); saveCfg();
      setStatus('已新增篩選組 (' + cfg.filterGroups.length + '/20)');
      return true;
    };

    loadAffixTable();
    renderAffixes();
    renderFilterGroups();

    D.getElementById('d2-slot').onchange = e => { B.slot = e.target.value; B.pre = {}; B.suf = {}; loadAffixTable(); renderAffixes(); saveCfg(); };
    D.getElementById('d2-cls').onchange = e => { B.cls = e.target.value; B.pre = {}; B.suf = {}; loadAffixTable(); renderAffixes(); saveCfg(); };
    D.getElementById('d2-search').oninput = e => { B.search = e.target.value; renderAffixes(); };
    D.getElementById('d2-match').onchange = e => { B.match = e.target.value; renderAffixes(); saveCfg(); };

    const syncGModeRadio = () => { box.querySelectorAll('input[name="ac-gmode"]').forEach(el => { el.checked = el.value === cfg.gearMode; }); };

    addGrpBtn.onclick = () => addFilterGroup();
    D.getElementById('d2-clear-b').onclick = () => { B.pre = {}; B.suf = {}; renderAffixes(); };
    D.getElementById('d2-apply-b').onclick = () => {
      if (allRules().length > 0 && cfg.filterGroups.length < 20) addFilterGroup();
      cfg.lootOn = true;
      D.getElementById('ac-loot-on').checked = true;
      cfg.gearMode = 'filter';
      syncGModeRadio();
      updSt(); saveCfg();
      switchTab('bot');
    };
    D.getElementById('ac-loot-on').onchange = e => { cfg.lootOn = e.target.checked; updSt(); saveCfg(); };
    box.querySelectorAll('input[name="ac-gmode"]').forEach(el => { el.onchange = () => { if (el.checked) { cfg.gearMode = el.value; updSt(); saveCfg(); } }; });
    box.querySelectorAll('input[name="ac-mode"]').forEach(el => { el.onchange = () => { if (el.checked) { cfg.mode = el.value; saveCfg(); } }; });
    D.getElementById('ac-floor').onchange = e => { cfg.replayFloor = Math.max(1, parseInt(e.target.value, 10) || 1); saveCfg(); };
    bkeyEl.onchange = () => { cfg.balanceKeys = bkeyEl.checked; saveCfg(); };
    autoOrganEl.onchange = () => { cfg.autoOrgan = autoOrganEl.checked; saveCfg(); };
    autoTristramEl.onchange = () => { cfg.autoTristram = autoTristramEl.checked; saveCfg(); };
    stopFullEl.onchange = () => { cfg.stopOnFullInv = stopFullEl.checked; saveCfg(); };
    pickKoEl.onchange = () => { cfg.pickKeysOrgans = pickKoEl.checked; saveCfg(); };
    pickCodexEl.onchange = () => { cfg.pickCodex = pickCodexEl.checked; saveCfg(); };
    keepEthEl.onchange = () => { cfg.keepEthereal = keepEthEl.checked; updSt(); saveCfg(); };
    chestEl.onchange = () => { cfg.autoChest = chestEl.checked; saveCfg(); };
    lowEl.onchange = () => { cfg.lowPower = lowEl.checked; applyLowPower(); saveCfg(); };
    apEl.onchange = () => { cfg.antiPause = apEl.checked; saveCfg(); };

    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const isVis = el => Boolean(el && el.offsetParent !== null && !el.closest('#ac-wrap'));

    // ==================== 洽西自動打造模組 ====================
    const crEssEl = D.getElementById('ac-cr-ess');
    const crReloadEl = D.getElementById('ac-cr-reload');
    const crClsEl = D.getElementById('ac-cr-cls');
    const crSlotEl = D.getElementById('ac-cr-slot');
    const crBaseToggleEl = D.getElementById('ac-cr-base-toggle');
    const crBaseLblEl = D.getElementById('ac-cr-base-lbl');
    const crBaseCntEl = D.getElementById('ac-cr-base-cnt');
    const crBasesEl = D.getElementById('ac-cr-bases');
    const crWantCntEl = D.getElementById('ac-cr-want-cnt');
    const crClearEl = D.getElementById('ac-cr-clear');
    const crAffixesEl = D.getElementById('ac-cr-affixes');
    const crEssOptsEl = D.getElementById('ac-cr-ess-opts');
    const crRerollEl = D.getElementById('ac-cr-reroll');
    const crRhEl = D.getElementById('ac-cr-rh');
    const crRaiseEl = D.getElementById('ac-cr-raise');
    const crRdEl = D.getElementById('ac-cr-rd');
    const crStopHitEl = D.getElementById('ac-cr-stophit');
    const crSellEmptyEl = D.getElementById('ac-cr-sellempty');
    const crBtnEl = D.getElementById('ac-cr-btn');
    const crLogEl = D.getElementById('ac-cr-log');

    const craftLogs = [];
    const pushCraftLog = (msg, color = '#ccc') => {
      const tm = new Date().toTimeString().slice(0, 8);
      craftLogs.unshift('<div style="color:' + color + ';">[' + tm + '] ' + esc(msg) + '</div>');
      if (craftLogs.length > 8) craftLogs.length = 8;
      if (crLogEl) crLogEl.innerHTML = craftLogs.join('');
    };

    const syncCraftBtnUi = on => {
      craftRunning = Boolean(on);
      if (crBtnEl) {
        crBtnEl.textContent = craftRunning ? '停止恰西自動打造 (運行中)' : '開始自動恰西打造';
        crBtnEl.style.background = craftRunning ? '#2e6b3e' : '#7c3a10';
        crBtnEl.style.borderColor = craftRunning ? '#4db86a' : '#d97706';
      }
    };
    W.__acCraftStop = () => syncCraftBtnUi(false);

    const waitCraft = async ms => {
      for (let t = 0; t < ms && craftRunning; t += 200) await sleep(Math.min(200, ms - t));
    };

    crBaseToggleEl.onclick = () => {
      const open = crBasesEl.style.display === 'none' || !crBasesEl.style.display;
      crBasesEl.style.display = open ? 'flex' : 'none';
      crBaseLblEl.textContent = (open ? '▼ ' : '▶ ') + '指定特定底材（預設全接受）';
      centerPanel();
    };

    const getCraftEssences = cur => {
      let hatred = 0, destruction = 0;
      const list = cur?.save?.essences;
      if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
          const x = list[i];
          if (!x) continue;
          const cnt = Number(x.count) || 1;
          if (x.base === 'Charged Essence of Hatred') hatred += cnt;
          else if (x.base === 'Festering Essence of Destruction') destruction += cnt;
        }
      }
      return { hatred, destruction };
    };

    let cachedItemArt = null;
    const loadItemArtMod = async () => {
      if (cachedItemArt) return cachedItemArt;
      let uArt = '';
      try {
        const res = performance.getEntriesByType('resource');
        for (let i = 0; i < res.length; i++) {
          if (res[i].name && /\/itemArt-[^/?]+\.js/.test(res[i].name)) { uArt = res[i].name; break; }
        }
      } catch (e) {}
      if (!uArt) {
        try {
          D.querySelectorAll('script[src]').forEach(s => { if (s.src && /\/itemArt-[^/?]+\.js/.test(s.src)) uArt = s.src; });
        } catch (e) {}
      }
      if (!uArt) return null;
      try { cachedItemArt = await import(uArt); return cachedItemArt; } catch (e) { return null; }
    };

    let cachedZhDict = null;
    const loadZhDictMod = async () => {
      if (cachedZhDict) return cachedZhDict;
      let uZh = '';
      try {
        const res = performance.getEntriesByType('resource');
        for (let i = 0; i < res.length; i++) {
          if (res[i].name && /\/zh-TW-[^/?]+\.js/.test(res[i].name)) { uZh = res[i].name; break; }
        }
      } catch (e) {}
      if (!uZh) {
        try {
          D.querySelectorAll('script[src]').forEach(s => { if (s.src && /\/zh-TW-[^/?]+\.js/.test(s.src)) uZh = s.src; });
        } catch (e) {}
      }
      if (!uZh) return null;
      try {
        const m = await import(uZh);
        cachedZhDict = (m && m.default && typeof m.default === 'object') ? m.default : null;
        return cachedZhDict;
      } catch (e) { return null; }
    };

    const normCraftSlot = tp => {
      const s = String(tp || '').toLowerCase();
      if (s === 'helm' || s === 'circ' || s === 'circlet' || s === 'pelt') return 'head';
      if (s === 'armor' || s === 'torso') return 'body';
      if (s === 'arrows' || s === 'bolts' || s === 'quiver') return 'quiver';
      if (s === 'grim') return 'shield';
      if (['weapon', 'shield', 'head', 'body', 'gloves', 'belt', 'boots', 'ring', 'amulet'].includes(s)) return s;
      return 'weapon';
    };

    const baseZhCache = new Map();
    const getBaseZh = (bs, tp) => {
      if (cachedZhDict && cachedZhDict[bs]) return cachedZhDict[bs];
      if (baseZhCache.has(bs)) return baseZhCache.get(bs);
      let res = bs;
      try {
        const html = W.D2_ITEM_TOOLS?.renderItemTooltipHtml?.({ base: bs, name: bs, type: tp || 'weapon', rarity: 'normal', level: 1, mods: [], stats: [] });
        if (html) {
          const m = String(html).match(/class=["'][^"']*d2-tt-base[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
          if (m) {
            const z = m[1].replace(/<[^>]+>/g, '').trim();
            if (z && /[\u4e00-\u9fff]/.test(z) && !/^(武器|防具|護甲|護甲 \/ 衣服)$/.test(z)) res = z;
          }
        }
      } catch (e) {}
      if (res === bs) {
        const lu = lookupZhByName(bs, false);
        if (lu) res = lu;
      }
      baseZhCache.set(bs, res);
      return res;
    };

    const craftAffixLabel = (aMod, aff, tp) => {
      if (aff.kind === 'socket') return '凹槽打孔 (依階級給孔)';
      let txt = '';
      try {
        const stats = aMod.Ci?.(aff, 3) || aff.stats?.map(s => ({ stat: s.stat, value: s.max, ...(s.param !== undefined ? { param: s.param } : {}) })) || [];
        const mods = aMod.Dn ? aMod.Dn(stats) : [];
        if (mods.length && W.D2_ITEM_TOOLS?.renderItemTooltipHtml) {
          const html = W.D2_ITEM_TOOLS.renderItemTooltipHtml({ base: 'Ring', name: 'T', type: tp || 'ring', rarity: 'rare', level: 99, mods, stats: [] });
          const dv = D.createElement('div');
          dv.innerHTML = html || '';
          const modEl = dv.querySelector('.d2-tt-mods');
          if (modEl) {
            const parts = Array.from(modEl.children).map(c => c.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
            if (parts.length) txt = parts.join(' / ');
          }
        }
        if (!txt && mods.length) txt = mods.map(m => zhOf(m.stat) + ' ' + m.value).join(' / ');
      } catch (e) {}
      if (!txt && Array.isArray(aff.stats)) {
        txt = aff.stats.map(s => zhOf(resolveSpecialStat(s.stat, s.param)) + ' ' + (s.max ?? '')).join(' / ');
      }
      return txt || aff.key;
    };

    const craftCatalogCache = new Map();
    let currentCraftAffixes = [];

    const renderCraftAffixList = () => {
      const wanted = cfg.craft.wanted || {};
      const wantCnt = Object.keys(wanted).filter(k => wanted[k]).length;
      crWantCntEl.textContent = '已選: ' + wantCnt;
      if (!currentCraftAffixes.length) { crAffixesEl.innerHTML = '<div style="color:#888;font-size:12px;">此部位暫無可用詞綴</div>'; return; }
      const rows = [];
      for (let i = 0; i < currentCraftAffixes.length; i++) {
        const it = currentCraftAffixes[i];
        const chk = Boolean(wanted[it.key]);
        const tagCol = it.kind === 'unique' ? '#ffd700' : it.kind === 'socket' ? '#c084fc' : it.kind === 'recipe' ? '#fb7185' : '#7fd8be';
        const tagTxt = it.kind === 'unique' ? '[暗金]' : it.kind === 'socket' ? '[打孔]' : it.kind === 'recipe' ? '[配方]' : '[一般]';
        rows.push(
          '<div class="ac-row"><label><input type="checkbox" class="ac-cr-achk" data-k="' + esc(it.key) + '" ' + (chk ? 'checked' : '') + '> ' +
          '<span style="color:' + tagCol + ';font-size:11px;flex-shrink:0;">' + tagTxt + '</span>' +
          '<span style="overflow:hidden;text-overflow:ellipsis;" title="' + esc(it.fromTxt) + '">' + esc(it.label) +
          (it.fromTxt ? (' <span style="color:#999;font-size:11px;">(' + esc(it.fromTxt) + ')</span>') : '') + '</span></label></div>'
        );
      }
      crAffixesEl.innerHTML = rows.join('');
      crAffixesEl.querySelectorAll('.ac-cr-achk').forEach(el => {
        el.onchange = () => {
          const k = el.dataset.k;
          if (el.checked) cfg.craft.wanted[k] = 1;
          else delete cfg.craft.wanted[k];
          crWantCntEl.textContent = '已選: ' + Object.keys(cfg.craft.wanted).filter(x => cfg.craft.wanted[x]).length;
          saveCfg();
        };
      });
    };

    refreshCraftPanel = async () => {
      const cur = G();
      const ess = getCraftEssences(cur);
      crEssEl.textContent = '憎恨:' + ess.hatred + ' | 毀滅:' + ess.destruction;
      const [aMod, zhDict] = await Promise.all([loadItemArtMod(), loadZhDictMod()]);
      if (!aMod || typeof aMod.di !== 'function' || typeof aMod.pi !== 'function') {
        crBasesEl.innerHTML = '<span style="color:#f88;font-size:12px;">無法載入遊戲詞綴模組</span>';
        return;
      }
      const cls = cfg.craft.cls || 'paladin';
      const slot = cfg.craft.slot || 'body';
      const allBases = aMod.di(cls) || [];
      const slotBases = [];
      for (let i = 0; i < allBases.length; i++) {
        const bs = allBases[i];
        const bInfo = aMod.b?.(bs);
        const sl = normCraftSlot(bInfo?.type);
        if (slot === 'all' || sl === slot) slotBases.push({ bs, itype: bInfo?.itype || sl, type: bInfo?.type || sl, label: getBaseZh(bs, bInfo?.type) });
      }
      const selBases = new Set(cfg.craft.bases || []);
      const selCnt = slotBases.filter(x => selBases.has(x.bs)).length;
      crBaseCntEl.textContent = selCnt > 0 ? ('已指定 ' + selCnt + ' 種') : '未指定';
      crBaseCntEl.style.color = selCnt > 0 ? '#ffd700' : '#999';
      crBasesEl.innerHTML = slotBases.length
        ? slotBases.map(x => '<label class="ac-inl" style="font-size:12px;"><input type="checkbox" class="ac-cr-bchk" data-b="' + esc(x.bs) + '" ' + (selBases.has(x.bs) ? 'checked' : '') + '> ' + esc(x.label) + '</label>').join('')
        : '<span style="color:#888;font-size:12px;">此部位無可用底材</span>';
      crBasesEl.querySelectorAll('.ac-cr-bchk').forEach(el => {
        el.onchange = () => {
          const s = new Set(cfg.craft.bases || []);
          if (el.checked) s.add(el.dataset.b);
          else s.delete(el.dataset.b);
          cfg.craft.bases = Array.from(s);
          saveCfg(); refreshCraftPanel();
        };
      });
      const chosenInSlot = slotBases.filter(x => selBases.has(x.bs));
      const poolSrc = chosenInSlot.length ? chosenInSlot : slotBases;
      const sampleBases = [];
      const seenItype = new Set();
      for (let i = 0; i < poolSrc.length; i++) {
        const x = poolSrc[i];
        if (!seenItype.has(x.itype) || chosenInSlot.length > 0) {
          seenItype.add(x.itype);
          sampleBases.push(x);
          if (sampleBases.length >= 16) break;
        }
      }
      const cKey = cls + '|' + slot + '|' + sampleBases.map(x => x.bs).join(',');
      if (craftCatalogCache.has(cKey)) { currentCraftAffixes = craftCatalogCache.get(cKey); renderCraftAffixList(); return; }
      const affMap = new Map();
      for (let i = 0; i < sampleBases.length; i++) {
        const sb = sampleBases[i];
        const list = aMod.pi(sb.bs, cls, false, 1) || [];
        for (let j = 0; j < list.length; j++) {
          const aff = list[j];
          if (!aff || !aff.key || affMap.has(aff.key)) continue;
          const fromTxt = Array.isArray(aff.from) && aff.from.length
            ? aff.from.slice(0, 2).map(fn => (zhDict && zhDict[fn]) || lookupZhByName(fn, true) || fn).join('/') : '';
          affMap.set(aff.key, { key: aff.key, kind: aff.kind || 'affix', label: craftAffixLabel(aMod, aff, sb.type), fromTxt });
        }
      }
      const order = { unique: 0, socket: 1, recipe: 2, affix: 3 };
      currentCraftAffixes = Array.from(affMap.values()).sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9));
      craftCatalogCache.set(cKey, currentCraftAffixes);
      renderCraftAffixList();
    };

    crReloadEl.onclick = () => { craftCatalogCache.clear(); refreshCraftPanel(); centerPanel(); };
    crClsEl.onchange = () => { cfg.craft.cls = crClsEl.value; cfg.craft.bases = []; saveCfg(); refreshCraftPanel(); };
    crSlotEl.onchange = () => { cfg.craft.slot = crSlotEl.value; cfg.craft.bases = []; saveCfg(); refreshCraftPanel(); };
    crClearEl.onclick = () => { cfg.craft.wanted = {}; saveCfg(); renderCraftAffixList(); };
    mPaneCraft.querySelectorAll('input[name="ac-cr-mode"]').forEach(r => {
      r.onchange = () => { if (!r.checked) return; cfg.craft.mode = r.value === 'craft' ? 'craft' : 'farm'; crEssOptsEl.style.opacity = cfg.craft.mode === 'craft' ? '1' : '0.5'; saveCfg(); };
    });
    crRerollEl.onchange = () => { cfg.craft.useReroll = crRerollEl.checked; saveCfg(); };
    crRhEl.onchange = () => { cfg.craft.reserveHatred = Math.max(0, parseInt(crRhEl.value, 10) || 0); crRhEl.value = cfg.craft.reserveHatred; saveCfg(); };
    crRaiseEl.onchange = () => { cfg.craft.useRaise = crRaiseEl.checked; saveCfg(); };
    crRdEl.onchange = () => { cfg.craft.reserveDestruct = Math.max(0, parseInt(crRdEl.value, 10) || 0); crRdEl.value = cfg.craft.reserveDestruct; saveCfg(); };
    crStopHitEl.onchange = () => { cfg.craft.stopOnHit = crStopHitEl.checked; saveCfg(); };
    crSellEmptyEl.onchange = () => { cfg.craft.sellEmptyCraft = crSellEmptyEl.checked; saveCfg(); };

    const isEmptyCraftItem = it => {
      if (!it || typeof it !== 'object' || it.rarity !== 'crafted') return false;
      if (Array.isArray(it.craft?.lines)) return it.craft.lines.length === 0;
      const noStats = !Array.isArray(it.stats) || it.stats.length === 0;
      const noMods = !Array.isArray(it.mods) || it.mods.every(m => m && m.implicit);
      return noStats && noMods;
    };

    const hasUnclaimedCraft = (cur, clsId) => {
      if (!cur || !cur.craftWaitingNote?.()) return false;
      const cState = cur.save?.crafts?.[clsId];
      if (!cState) return true;
      if (cState.claimed) return false;
      return Boolean(cState.won || (Array.isArray(cState.steps) && cState.steps.length > 0));
    };

    const cleanEmptyCraftItems = async (cur, clsId, skipIds) => {
      if (!cfg.craft.sellEmptyCraft || !cur || typeof cur.act !== 'function') return 0;
      let soldCnt = 0;
      for (let guard = 0; guard < 30 && craftRunning; guard++) {
        const inv = cur.save?.inventoryByClass?.[clsId];
        if (!Array.isArray(inv)) break;
        const target = inv.find(it => isEmptyCraftItem(it) && it.id && !skipIds.has(it.id));
        if (!target) break;
        let done = false;
        const res = cur.act({ kind: 'sell', cls: clsId, item: target.id }, () => { done = true; });
        if (res?.ok) {
          soldCnt++;
          try { if (res.done) cur.sold?.(target, res.done.price, res.done.soj, clsId); } catch (e) {}
          await waitCraft(120);
        } else if (res?.error === 'pending') {
          for (let w = 0; w < 20 && craftRunning && !done; w++) await waitCraft(150);
          const stillInBag = (cur.save?.inventoryByClass?.[clsId] || []).some(x => x && x.id === target.id);
          if (!stillInBag) soldCnt++;
          else skipIds.add(target.id);
        } else {
          skipIds.add(target.id);
        }
      }
      if (soldCnt > 0) pushCraftLog('已自動賣出 ' + soldCnt + ' 件空詞綴打造裝', '#9fd3ff');
      return soldCnt;
    };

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
        if (cur.state === 'paused' && typeof cur.frontend?.actions?.resume === 'function') cur.frontend.actions.resume();
      } catch (e) {}
      if (cur.state === 'paused' || cur.stateNow === 'paused') {
        try { cur.paused = false; if (cur.world) cur.world.paused = false; } catch (e) {}
      }
      return true;
    };

    const runAutoCraft = async () => {
      let runsDone = 0, runBaseOk = false, runAffixHits = 0, isRefillRun = false, abortRunBySmith = false, stopAtCamp = false, claimRetry = 0;
      const sellSkipIds = new Set();
      const [aMod] = await Promise.all([loadItemArtMod(), loadZhDictMod()]);
      if (!currentCraftAffixes.length) await refreshCraftPanel();
      const kindMap = new Map(currentCraftAffixes.map(x => [x.key, x.kind]));
      const getGoalFlags = () => {
        const hasAffix = Object.keys(cfg.craft.wanted || {}).some(k => cfg.craft.wanted[k]);
        const hasBase = (cfg.craft.bases || []).length > 0;
        return { hasAffix, hasBase, baseOnlyRush: Boolean(cfg.craft.mode === 'craft' && hasBase && !hasAffix) };
      };
      const checkEssLow = ess => {
        const gf = getGoalFlags();
        return Boolean(
          (cfg.craft.useReroll && (gf.hasAffix || gf.hasBase) && ess.hatred < cfg.craft.reserveHatred) ||
          (cfg.craft.useRaise && gf.hasAffix && ess.destruction < cfg.craft.reserveDestruct)
        );
      };
      try {
        while (craftRunning) {
          const cur = G();
          if (!cur) { pushCraftLog('找不到遊戲實例，已停止', '#f88'); break; }
          const blockedMsg = getBlockedMode(cur);
          if (blockedMsg) { pushCraftLog(blockedMsg, '#ff9e7d'); break; }
          if (cfg.running) { pushCraftLog('自動掛機運行中，已停止打造', '#f88'); break; }
          if (autoResume(cur)) { await waitCraft(300); continue; }

          if (cur.state === 'town' || cur.state === 'camp') {
            const clsId = cur.kit?.id || cur.world?.player?.cls || cfg.craft.cls || 'barbarian';
            await cleanEmptyCraftItems(cur, clsId, sellSkipIds);
            if (!craftRunning) break;
            if (cur.craftCollecting) { await waitCraft(400); continue; }
            if (cur.craftCollect && hasUnclaimedCraft(cur, clsId)) {
              try {
                const claimed = cur.craftCollect();
                if (claimed) {
                  claimRetry = 0;
                  pushCraftLog('已領取完成品！', '#7f9');
                  await cleanEmptyCraftItems(cur, clsId, sellSkipIds);
                  if (!craftRunning) break;
                } else if (cur.craftCollecting) { await waitCraft(450); continue; }
              } catch (e) {}
            }
            if (stopAtCamp && !cur.craftCollecting) {
              if (hasUnclaimedCraft(cur, clsId)) {
                if (claimRetry < 3) { claimRetry++; await waitCraft(700); continue; }
                pushCraftLog('已打到目標！請清出背包空間後手動領取裝備', '#ffd700');
              } else { pushCraftLog('已打到目標並領取裝備，停止打造！', '#7f9'); }
              break;
            }
            if (hasUnclaimedCraft(cur, clsId) && !cur.craftCollecting) {
              if (claimRetry < 3) { claimRetry++; await waitCraft(700); continue; }
              pushCraftLog('尚有未領取裝備（可能背包已滿或待同步），已停止打造', '#ff7b7b');
              break;
            }
            claimRetry = 0;
            const ess = getCraftEssences(cur);
            const gf = getGoalFlags();
            isRefillRun = cfg.craft.mode === 'farm' || checkEssLow(ess);
            abortRunBySmith = false; runBaseOk = false; runAffixHits = 0; stopAtCamp = false;
            setStatus(cfg.craft.mode === 'farm' ? '只打鐵匠 存底材' : '恰西打造中');
            cur.startAt?.(cur.kit, { kind: 'craft' });
            for (let w = 0; w < 15 && craftRunning && (cur.state === 'town' || cur.state === 'camp'); w++) await waitCraft(250);
            continue;
          }

          if (cur.state === 'levelUp') {
            const pickDom = D.getElementById('craft-pick');
            const view = cur.craftPickView?.();
            const st = cur.world?.craft?.state;
            const cards = pickDom ? Array.from(pickDom.querySelectorAll('.craft-card')) : [];
            if (!pickDom || !view || !st || !Array.isArray(st.offer) || !cards.length) { await waitCraft(300); continue; }
            await waitCraft(750);
            if (!craftRunning || cur.state !== 'levelUp') continue;
            const gf = getGoalFlags();
            const isBasePhase = !st.picks || st.picks.length === 0;
            if (isBasePhase) {
              const wantedBases = new Set(cfg.craft.bases || []);
              const wantSlot = cfg.craft.slot || 'body';
              let bestIdx = 0, bestScore = -1, hitTarget = false;
              for (let i = 0; i < st.offer.length; i++) {
                const bName = st.offer[i].line;
                const bSl = aMod?.b ? normCraftSlot(aMod.b(bName)?.type) : '';
                let sc = 0;
                if (wantedBases.size > 0 && wantedBases.has(bName)) { sc = 1000; hitTarget = true; }
                else if (wantSlot === 'all' || bSl === wantSlot) { sc = wantedBases.size === 0 ? 500 : 100; if (wantedBases.size === 0) hitTarget = true; }
                if (sc > bestScore) { bestScore = sc; bestIdx = i; }
              }
              const rerollBtn = pickDom.querySelector('.craft-reroll');
              if (!isRefillRun && !hitTarget && cfg.craft.mode === 'craft' && cfg.craft.useReroll && (view.hatred || 0) >= cfg.craft.reserveHatred && rerollBtn && !rerollBtn.disabled) {
                rerollBtn.click(); await waitCraft(600); continue;
              }
              if (!hitTarget && !isRefillRun) abortRunBySmith = true;
              if (cards[bestIdx]) {
                const chosenBase = st.offer[bestIdx].line;
                const chosenSl = aMod?.b ? normCraftSlot(aMod.b(chosenBase)?.type) : '';
                if (wantedBases.size > 0 ? wantedBases.has(chosenBase) : (wantSlot === 'all' || chosenSl === wantSlot)) runBaseOk = true;
                cards[bestIdx].click(); await waitCraft(550);
              }
              continue;
            }
            const leaveBtn = pickDom.querySelector('.craft-leave');
            if ((isRefillRun || abortRunBySmith || gf.baseOnlyRush) && leaveBtn && !leaveBtn.disabled) {
              leaveBtn.click(); await waitCraft(600); continue;
            }
            const wanted = cfg.craft.wanted || {};
            let bestIdx = 0, bestScore = -1, hasGoodHit = false;
            for (let i = 0; i < st.offer.length; i++) {
              const o = st.offer[i];
              if (wanted[o.line]) hasGoodHit = true;
              const knd = kindMap.get(o.line) || (o.line === 's' ? 'socket' : '');
              const kSc = knd === 'unique' ? 400 : knd === 'socket' ? 300 : knd === 'recipe' ? 200 : 100;
              const sc = (wanted[o.line] ? 10000 : 0) + kSc + (o.tier || 0) * 20;
              if (sc > bestScore) { bestScore = sc; bestIdx = i; }
            }
            const rerollBtn = pickDom.querySelector('.craft-reroll');
            if (!isRefillRun && !abortRunBySmith && cfg.craft.mode === 'craft' && cfg.craft.useReroll && gf.hasAffix && !hasGoodHit && (view.hatred || 0) >= cfg.craft.reserveHatred && rerollBtn && !rerollBtn.disabled) {
              rerollBtn.click(); await waitCraft(600); continue;
            }
            const chosen = st.offer[bestIdx];
            const cardView = view.cards?.[bestIdx];
            const raiseBtn = pickDom.querySelector('.craft-raise');
            if (!isRefillRun && !abortRunBySmith && cfg.craft.mode === 'craft' && cfg.craft.useRaise && wanted[chosen.line] && (chosen.tier || 0) < 3 && cardView?.raise && raiseBtn && !raiseBtn.disabled) {
              const cost = Number(cardView.cost || 1);
              const dest = Number(view.destruction || 0);
              if (dest >= cfg.craft.reserveDestruct && dest >= cost) {
                if (!pickDom.classList.contains('raising')) raiseBtn.click();
                await waitCraft(250);
                if (cards[bestIdx] && !cards[bestIdx].disabled) {
                  cards[bestIdx].click(); runAffixHits++; await waitCraft(500); continue;
                }
              }
            }
            if (pickDom.classList.contains('raising') && raiseBtn) { raiseBtn.click(); await waitCraft(200); }
            if (cards[bestIdx]) {
              if (wanted[chosen.line]) runAffixHits++;
              cards[bestIdx].click(); await waitCraft(550);
            }
            continue;
          }

          if (cur.state === 'playing') {
            const gf = getGoalFlags();
            if (cur.world?.craft?.won && cur.clearing?.exits && Array.isArray(cur.clearing?.ways)) {
              const clsId = cur.kit?.id || cur.world?.player?.cls || cfg.craft.cls || 'barbarian';
              await cleanEmptyCraftItems(cur, clsId, sellSkipIds);
              if (!craftRunning) break;
              runsDone++;
              const isGoalMet = cfg.craft.mode === 'farm'
                ? (gf.hasBase && runBaseOk)
                : (!isRefillRun && !abortRunBySmith && runBaseOk && (gf.hasAffix ? runAffixHits > 0 : gf.hasBase));
              if (cfg.craft.stopOnHit && isGoalMet) {
                stopAtCamp = true;
                cur.command?.('exitPortal', 0); await waitCraft(1200); continue;
              }
              const essNow = getCraftEssences(cur);
              if (isRefillRun || abortRunBySmith || cfg.craft.mode === 'farm' || checkEssLow(essNow)) {
                cur.command?.('exitPortal', 0); await waitCraft(1200); continue;
              }
              let agIdx = cur.clearing.ways.indexOf('again');
              if (agIdx < 0) { await waitCraft(700); agIdx = cur.clearing.ways.indexOf('again'); }
              runBaseOk = false; runAffixHits = 0; abortRunBySmith = false;
              cur.command?.('exitPortal', agIdx >= 0 ? agIdx : 0); await waitCraft(1200); continue;
            }
            setStatus('恰西打造戰鬥中 (波次 ' + ((cur.world?.craft?.wave || 0) + 1) + '/7)');
            await waitCraft(400); continue;
          }

          if (cur.state === 'dead') {
            if (!cur.world?.craft?.won) cur.toMenu?.();
            await waitCraft(1000); continue;
          }
          await waitCraft(400);
        }
      } catch (e) {
        pushCraftLog('執行異常：' + (e && e.message ? e.message : e), '#f88');
      } finally {
        syncCraftBtnUi(false);
        const cur = G();
        if (cur) setStatus(cur.state === 'town' || cur.state === 'camp' ? '村莊待命' : '待命');
      }
    };

    crBtnEl.onclick = () => {
      if (craftRunning) { syncCraftBtnUi(false); pushCraftLog('已手動停止恰西打造', '#ffd700'); return; }
      if (cfg.running) { pushCraftLog('請先停止「自動掛機」再啟動恰西打造', '#f88'); return; }
      const cur = G();
      const blockedMsg = getBlockedMode(cur);
      if (blockedMsg) { pushCraftLog(blockedMsg, '#ff9e7d'); return; }
      if (!cur || (cur.state !== 'town' && cur.state !== 'camp')) { pushCraftLog('請先回到營地再啟動恰西打造', '#f88'); return; }
      syncCraftBtnUi(true);
      pushCraftLog('啟動恰西自動打造...', '#ffa500');
      runAutoCraft();
    };

    W.__acTryResume = () => { try { const cur = G(); if (cur) autoResume(cur); } catch (e) {} };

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

    toggleAutoBot = () => {
      if (cfg.running) { stopBotLoop('已停止'); return; }
      const blockedMsg = getBlockedMode(G());
      if (blockedMsg) { setStatus(blockedMsg); return; }
      if (craftRunning) W.__acCraftStop?.();
      cfg.balanceKeys = bkeyEl.checked;
      cfg.autoOrgan = autoOrganEl.checked;
      cfg.autoTristram = autoTristramEl.checked;
      cfg.stopOnFullInv = stopFullEl.checked;
      cfg.pickKeysOrgans = pickKoEl.checked;
      cfg.pickCodex = pickCodexEl.checked;
      cfg.keepEthereal = keepEthEl.checked;
      cfg.autoChest = chestEl.checked;
      cfg.lowPower = lowEl.checked;
      cfg.antiPause = apEl.checked;
      cfg.mode = box.querySelector('input[name="ac-mode"]:checked').value;
      cfg.replayFloor = Math.max(1, parseInt(D.getElementById('ac-floor').value, 10) || 1);
      saveCfg();
      fullInvState.detectedAt = 0; fullInvState.reason = '';
      cfg.running = true;
      btnEl.textContent = '停止掛機 (運行中)';
      btnEl.style.background = '#2e6b3e';
      fab.style.borderColor = '#3d8c5a';
      fab.style.color = '#7fd8be';
      setStatus('運行中');
      applyLowPower();
      W.__acTryResume?.();
    };
    btnEl.onclick = () => toggleAutoBot();

    // ==================== 喝勝大神爬塔 / 鑰匙 / 特殊關卡邏輯 ====================
    const getKeyCounts = (cur, rows) => {
      const res = { pk1: 0, pk2: 0, pk3: 0, mbr: 0, dhn: 0, bey: 0 };
      const sv = cur?.save;
      if (sv) {
        const clsId = cur?.kit?.id || cur?.world?.player?.cls || B.cls || 'barbarian';
        const addByItem = it => {
          if (!it || typeof it !== 'object') return;
          const cnt = Number(it.count) || 1;
          const bs = String(it.base || '');
          const nm = String(it.name || '');
          if (bs === 'pk1' || /Key of Terror/i.test(nm)) res.pk1 += cnt;
          else if (bs === 'pk2' || /Key of Hate/i.test(nm)) res.pk2 += cnt;
          else if (bs === 'pk3' || /Key of Destruction/i.test(nm)) res.pk3 += cnt;
          else if (bs === 'mbr' || /Mephisto'?s Brain/i.test(nm)) res.mbr += cnt;
          else if (bs === 'dhn' || /Diablo'?s Horn/i.test(nm)) res.dhn += cnt;
          else if (bs === 'bey' || /Baal'?s Eye/i.test(nm)) res.bey += cnt;
        };
        const inv = sv.inventoryByClass?.[clsId];
        if (Array.isArray(inv)) inv.forEach(addByItem);
        if (sv.stashTabs && typeof sv.stashTabs === 'object') {
          Object.entries(sv.stashTabs).forEach(([tabK, tabV]) => {
            if (tabK !== clsId && !/^shared/i.test(tabK) && clsKeys.includes(tabK)) return;
            const list = Array.isArray(tabV) ? tabV : tabV?.items;
            if (Array.isArray(list)) list.forEach(addByItem);
          });
        }
        const pd = sv.pandemonium;
        if (pd && typeof pd === 'object') {
          if (Array.isArray(pd.pk1)) res.pk1 += pd.pk1.length;
          if (Array.isArray(pd.pk2)) res.pk2 += pd.pk2.length;
          if (Array.isArray(pd.pk3)) res.pk3 += pd.pk3.length;
          if (Array.isArray(pd.mbr)) res.mbr += pd.mbr.length;
          if (Array.isArray(pd.dhn)) res.dhn += pd.dhn.length;
          if (Array.isArray(pd.bey)) res.bey += pd.bey.length;
        }
      }
      if (Array.isArray(rows) && rows.length) {
        const txt = rows.flatMap(r => Array.isArray(r?.hover) ? r.hover : []).join('\n');
        const m1 = txt.match(/Key of Terror:\s*([0-9]+)/i);
        const m2 = txt.match(/Key of Hate:\s*([0-9]+)/i);
        const m3 = txt.match(/Key of Destruction:\s*([0-9]+)/i);
        if (m1) res.pk1 = parseInt(m1[1], 10) || 0;
        if (m2) res.pk2 = parseInt(m2[1], 10) || 0;
        if (m3) res.pk3 = parseInt(m3[1], 10) || 0;
      }
      return res;
    };

    const renderKeyInfoText = counts => {
      if (!keyInfoEl) return;
      const baseTxt = '鑰匙：恐懼 ' + counts.pk1 + ' | 憎恨 ' + counts.pk2 + ' | 毀滅 ' + counts.pk3;
      const hasOrg = counts.mbr > 0 || counts.dhn > 0 || counts.bey > 0;
      keyInfoEl.textContent = baseTxt + (hasOrg ? (' | 器官：腦' + counts.mbr + '/角' + counts.dhn + '/眼' + counts.bey) : '');
    };

    const keyShortByAct = { 0: '恐懼', 1: '憎恨', 4: '毀滅' };
    const pickTargetKeyAct = counts => {
      const list = [
        { act: 0, cnt: counts.pk1, name: '恐懼' },
        { act: 1, cnt: counts.pk2, name: '憎恨' },
        { act: 4, cnt: counts.pk3, name: '毀滅' }
      ];
      list.sort((a, b) => (a.cnt - b.cnt) || (a.act - b.act));
      return list[0];
    };

    const installReplayActHook = (targetAct, tState) => {
      let used = false;
      const origRand = Math.random;
      const hooked = function () {
        if (!used && (!tState || tState.playing === undefined)) {
          used = true;
          if (Math.random === hooked) Math.random = origRand;
          return (targetAct + 0.5) / 5;
        }
        return origRand();
      };
      const restore = () => { if (Math.random === hooked) Math.random = origRand; };
      Math.random = hooked;
      setTimeout(restore, 3500);
      return restore;
    };

    const getTierFromRow = (r, vOff, fallbackTier) => {
      const direct = Number(r?.start?.tier ?? r?.tier ?? vOff?.tier ?? 0);
      if (direct > 0) return direct;
      const pool = [r?.label || '', ...(Array.isArray(r?.hover) ? r.hover : []), ...(Array.isArray(vOff?.hover) ? vOff.hover : [])].join(' ');
      const m = pool.match(/Terror(?: +tier)? *([0-9]+)/i);
      if (m) return parseInt(m[1], 10);
      return Number(fallbackTier || 0);
    };

    const classifyTerrorRow = (r, vOff, rOff) => {
      const lbl = String(r?.label || '');
      const hv = [...(Array.isArray(r?.hover) ? r.hover : []), ...(Array.isArray(vOff?.hover) ? vOff.hover : [])].map(x => String(x || ''));
      const isCow = Boolean(vOff?.cow || rOff?.cow || /cow|乳牛|牛關/i.test(lbl));
      const isFinale = Boolean(vOff?.finale || rOff?.finale || /uber\s*tristram/i.test(lbl) || hv.some(h => /Takes Mephisto'?s Brain/i.test(h)));
      const isOrgan = !isFinale && Boolean(vOff?.uber || rOff?.uber || /forgotten\s*sands|matron'?s?\s*den|furnace\s*of\s*pain/i.test(lbl) || hv.some(h => /Takes a Key of Terror/i.test(h)));
      const hasTakes = Boolean(vOff?.cost || hv.some(h => /^Takes\b/i.test(h)));
      return { isCow, isFinale, isOrgan, isSpecial: isCow || isFinale || isOrgan || hasTakes, lbl };
    };

    let currentRunKind = 'normal';

    const isTristramZone = cur => {
      if (currentRunKind === 'tristram') return true;
      const w = cur?.world;
      if (!w) return false;
      if (w.finale || w.isFinale || cur.finale) return true;
      const z = String(w.zoneName || w.zone || w.area || w.mapName || w.name || cur.zone || '');
      return /uber\s*tristram/i.test(z);
    };

    const isExitPortal = p => {
      if (!p || typeof p !== 'object') return false;
      if (p.exit || p.toTown || p.toCamp || p.town || p.camp) return true;
      const d = String(p.dest || p.to || p.kind || p.type || p.label || p.name || '');
      return /^(town|camp|exit|return|leave)$/i.test(d) || /回村|離開|return|exit/i.test(d);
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
      if (Array.isArray(view?.tabs)) {
        view.tabs.forEach((t, ti) => {
          const tabAct = typeof t?.act === 'number' ? t.act : ti;
          const rows = Array.isArray(t?.rows) ? t.rows : [];
          rows.forEach(r => allEntries.push({ row: r, tabAct }));
        });
      } else if (Array.isArray(view?.rows)) {
        view.rows.forEach(r => allEntries.push({ row: r, tabAct: 0 }));
      }
      const allRows = allEntries.map(x => x.row);
      const counts = getKeyCounts(cur, allRows);
      renderKeyInfoText(counts);

      const findOfferPair = idx => {
        if (!Number.isInteger(idx)) return { vOff: null, rOff: null };
        const vOff = viewOffers.find(o => o && o.row === idx) || viewOffers[idx] || null;
        const rOff = rawOffers[idx] || null;
        return { vOff, rOff };
      };

      const tristramCands = allEntries
        .filter(({ row: r }) => r.open && r.start?.kind === 'terror')
        .map(({ row: r }) => {
          const { vOff, rOff } = findOfferPair(Number(r.start?.offer));
          const info = classifyTerrorRow(r, vOff, rOff);
          if (info.isCow || !info.isFinale) return null;
          return { row: r, label: info.lbl };
        }).filter(Boolean);

      const organCands = allEntries
        .filter(({ row: r }) => r.open && r.start?.kind === 'terror')
        .map(({ row: r }) => {
          const { vOff, rOff } = findOfferPair(Number(r.start?.offer));
          const info = classifyTerrorRow(r, vOff, rOff);
          if (info.isCow || !info.isOrgan) return null;
          return { row: r, label: info.lbl };
        }).filter(Boolean);

      if (cfg.autoTristram && tristramCands.length > 0) {
        currentRunKind = 'tristram';
        setStatus('自動打三王：進 Uber Tristram...');
        cur.startAt(cur.kit, tristramCands[0].row.start);
        return;
      }

      if (cfg.autoOrgan && organCands.length > 0) {
        const shortName = organCands[0].label.split('·')[0].trim() || '器官紅門';
        currentRunKind = 'organ';
        setStatus('自動打器官：進 ' + shortName + '...');
        cur.startAt(cur.kit, organCands[0].row.start);
        return;
      }

      currentRunKind = 'normal';

      if (cfg.mode === 'replay') {
        const repRow = allRows.find(r => r.open && (r.start?.kind === 'replays' || r.start?.kind === 'replay'));
        if (!repRow) { setStatus('無可用重玩層數'); return; }
        const maxT = Math.max(1, Number(repRow?.replay?.max || repRow?.start?.replay?.max || repRow?.max || 1));
        const targetT = Math.max(1, Math.min(maxT, cfg.replayFloor));
        const tState = cur.save?.terror?.[clsId];
        const hasRedraft = Boolean(cur.save?.heroes?.[clsId]?.kept?.run?.redraft);
        if (cfg.balanceKeys && !hasRedraft) {
          const target = pickTargetKeyAct(counts);
          setStatus('重玩第 ' + targetT + ' 層 (補' + target.name + ')...');
          const restore = installReplayActHook(target.act, tState);
          try { cur.startAt(cur.kit, { kind: 'replay', tier: targetT }); } finally { restore(); }
        } else {
          setStatus('重玩第 ' + targetT + ' 層...');
          cur.startAt(cur.kit, { kind: 'replay', tier: targetT });
        }
        return;
      }

      const keyByAct = { 0: counts.pk1, 1: counts.pk2, 4: counts.pk3 };
      const cands = allEntries
        .filter(({ row: r }) => r.open && r.start?.kind === 'terror')
        .map(({ row: r, tabAct }) => {
          const { vOff, rOff } = findOfferPair(Number(r.start?.offer));
          if (classifyTerrorRow(r, vOff, rOff).isSpecial) return null;
          const act = typeof vOff?.act === 'number' ? vOff.act : (typeof rOff?.act === 'number' ? rOff.act : tabAct);
          const tier = getTierFromRow(r, vOff, view?.terror?.tier);
          const hasKey = act === 0 || act === 1 || act === 4;
          const keyCnt = hasKey ? keyByAct[act] : 999999;
          return { row: r, tier, act, hasKey, keyCnt };
        })
        .filter(Boolean)
        .sort((a, b) => {
          if (b.tier !== a.tier) return b.tier - a.tier;
          if (cfg.balanceKeys) {
            if (a.hasKey !== b.hasKey) return a.hasKey ? -1 : 1;
            if (a.keyCnt !== b.keyCnt) return a.keyCnt - b.keyCnt;
            if (a.act !== b.act) return a.act - b.act;
          }
          return 0;
        });

      if (!cands.length) { setStatus('無可用普通恐懼關卡'); return; }
      const pick = cands[0];
      const tag = pick.hasKey ? (' (補' + keyShortByAct[pick.act] + ')') : '';
      setStatus('進 T' + pick.tier + tag + '...');
      cur.startAt(cur.kit, pick.row.start);
    };

    ['__acKiteTimer', '__acMagTimer', '__d2safeLoop', '__acLootLoop', '__acTimer', '__acVerPoller'].forEach(k => {
      if (W[k]) { clearInterval(W[k]); W[k] = null; }
    });

    let busy = false;
    let lastPortalAt = 0;

    const safeNat = (ol, it) => {
      if (typeof ol !== 'function' || !it) return 'pick';
      try { return ol(it) || 'pick'; } catch (e) { return 'pick'; }
    };

    const getLootWorld = cur => {
      const liveW = (W.__acLiveWorld && Date.now() - (W.__acLiveWorldAt || 0) < 2500 && Array.isArray(W.__acLiveWorld.pickups) && W.__acLiveWorld.player)
        ? W.__acLiveWorld : null;
      return liveW || cur?.world || W.__foundWorld || null;
    };

    W.__acLootLoop = setInterval(() => {
      try {
        const cur = G();
        const w = getLootWorld(cur);
        if (!w) return;
        if (w.__acOC && typeof w.carry === 'function' && w.carry.__acCarryHooked) w.carry = w.__acOC;

        if (typeof w.loot === 'function' && w.loot.__acVer !== 13) {
          const ol = w.__acOL || w.loot.bind(w);
          w.__acOL = ol;
          const hl = function (it) {
            const nat = safeNat(ol, it);
            const cCfg = W.__acCfg;
            if (!it || !cCfg) return nat;
            const c = W.__acClassify ? W.__acClassify(it) : { isGear: false };
            if (c.misc === 'key' || c.misc === 'organ') {
              if (cCfg.pickKeysOrgans) return 'pick';
              return (nat === 'sell' || nat === 'hidesell' || nat === 'hide') ? nat : 'hide';
            }
            if (c.misc === 'codex') return cCfg.pickCodex ? 'pick' : nat;
            if (!cCfg.lootOn) return nat;
            if (c.misc === 'essence') return 'pick';
            if (!c.isGear) return nat;
            if (cCfg.gearMode === 'all' || cCfg.gearMode === 'usr') return nat;
            if (c.d && /Hellfire Torch|地獄火炬/i.test(String(c.d.name || c.d.n || '') + ' ' + (W.__acGetItemZh ? W.__acGetItemZh(c.d) : ''))) return 'pick';
            if (W.__acMatchesFilter && W.__acMatchesFilter(it)) return 'pick';
            return 'sell';
          };
          hl.__acVer = 13; hl.__acLootHooked = true;
          w.loot = hl;
        }

        if (cfg.autoChest && cur && cur.state === 'playing' && !cur.runOver && Array.isArray(cur.pendingChests) && cur.pendingChests.length > 0 && typeof cur.openChest === 'function') {
          for (let k = 0; k < 3 && cur.pendingChests.length > 0; k++) cur.openChest();
        }

        if (!cfg.lootOn && !cfg.autoChest && !cfg.pickKeysOrgans && !cfg.pickCodex) return;
        const me = w.player;
        if (!me || typeof me.x !== 'number' || typeof me.y !== 'number' || !Array.isArray(w.pickups)) return;
        const isHiddenNat = nat => nat === 'hide' || nat === 'hidesell';

        for (let i = w.pickups.length - 1; i >= 0; i--) {
          const o = w.pickups[i];
          if (!o || o.dead) continue;
          const c = classifyPickup(o);
          if (c.misc === 'chest') {
            if (cfg.autoChest) { o.x = me.x + (Math.random() - 0.5) * 20; o.y = me.y + (Math.random() - 0.5) * 20; o.magnet = true; }
            continue;
          }
          if (c.misc === 'key' || c.misc === 'organ') {
            if (cfg.pickKeysOrgans) { o.x = me.x + (Math.random() - 0.5) * 16; o.y = me.y + (Math.random() - 0.5) * 16; o.magnet = true; }
            continue;
          }
          if (c.misc === 'codex') {
            if (cfg.pickCodex) { o.x = me.x + (Math.random() - 0.5) * 16; o.y = me.y + (Math.random() - 0.5) * 16; o.magnet = true; }
            continue;
          }
          if (!cfg.lootOn) continue;
          if (cfg.gearMode === 'all') {
            if (o.kind === 'item' || c.isGear || c.misc === 'essence' || c.misc === 'rune' || c.misc === 'gem') {
              o.x = me.x + (Math.random() - 0.5) * 16; o.y = me.y + (Math.random() - 0.5) * 16; o.magnet = true;
            }
            continue;
          }
          if (cfg.gearMode === 'usr') {
            const isTarget = (c.misc === 'rune') || (c.isGear && (c.rr === 'unique' || c.rr === 'set'));
            if (!isTarget) continue;
            const nat = (o.item || o.gear) ? safeNat(w.__acOL, c.d) : 'pick';
            if (!isHiddenNat(nat)) { o.x = me.x; o.y = me.y; o.magnet = true; }
            continue;
          }
          if (c.misc === 'essence') { o.x = me.x; o.y = me.y; o.magnet = true; continue; }
          if (c.misc === 'rune') {
            const nat = (o.item || o.gear) ? safeNat(w.__acOL, c.d) : 'pick';
            if (!isHiddenNat(nat)) { o.x = me.x; o.y = me.y; o.magnet = true; }
            continue;
          }
          if (!c.isGear) continue;
          o.x = me.x; o.y = me.y; o.magnet = true;
        }
      } catch (e) {}
    }, 200);

    const hasPendingImportantDrop = cur => {
      const ps = getLootWorld(cur)?.pickups;
      if (!Array.isArray(ps) || !ps.length) return false;
      for (let i = 0; i < ps.length; i++) {
        const o = ps[i];
        if (!o || o.dead) continue;
        const c = classifyPickup(o);
        if (c.misc === 'essence' || c.misc === 'rune') return true;
        if (cfg.pickKeysOrgans && (c.misc === 'key' || c.misc === 'organ')) return true;
        if (cfg.pickCodex && c.misc === 'codex') return true;
        if (c.isGear && c.d) {
          if (/Hellfire Torch|地獄火炬/i.test(String(c.d.name || c.d.n || '') + ' ' + getItemZhName(c.d))) return true;
          if (cfg.gearMode === 'filter' && matchesGearFilter(o)) return true;
        }
      }
      return false;
    };

    const getHomePortalIndex = cur => {
      const ways = cur?.clearing?.ways;
      if (!Array.isArray(ways) || !ways.length) return 0;
      const homeIdx = ways.indexOf('home');
      return homeIdx >= 0 ? homeIdx : 0;
    };

    W.__acTimer = setInterval(async () => {
      try {
        const cur = G();
        const blockedMsg = getBlockedMode(cur);
        if (blockedMsg) {
          if (cfg.running) stopBotLoop(blockedMsg);
          if (craftRunning) W.__acCraftStop?.();
          setStatus(blockedMsg);
          return;
        }
        applyLowPower();
        dbgEl.textContent = '連線:' + (cur ? '正常' : '尋找中') + ' | 狀態:' + (cur ? cur.state : '-') + ' | 結束:' + (cur && cur.runOver ? '是' : '否');
        if (cur && keyInfoEl) renderKeyInfoText(getKeyCounts(cur));
        if (cur && mPaneCraft.style.display !== 'none' && !craftRunning) {
          const ess = getCraftEssences(cur);
          crEssEl.textContent = '憎恨:' + ess.hatred + ' | 毀滅:' + ess.destruction;
        }
        if (!cfg.running || craftRunning) return;
        if (!cur) return setStatus('尋找遊戲實例...');
        if (autoResume(cur)) return;

        if (cfg.stopOnFullInv) {
          const fullReason = checkInventoryFull(cur);
          if (fullReason) { busy = false; stopBotLoop('物品欄已滿，已停止掛機'); return; }
        }

        if (cur.state === 'town' || cur.state === 'camp') {
          if (busy) return;
          busy = true;
          await sleep(950);
          if (cfg.stopOnFullInv) {
            const fullReason = checkInventoryFull(cur);
            if (fullReason) { busy = false; stopBotLoop('物品欄已滿，已停止掛機'); return; }
          }
          if (!cfg.running) { busy = false; return; }
          await handleCamp(cur);
          for (let w = 0; w < 10 && cfg.running && (cur.state === 'town' || cur.state === 'camp'); w++) await sleep(200);
          busy = false;
          return;
        }

        if (cur.state === 'dead' || (cur.runOver && cur.state === 'playing')) {
          if (busy) return;
          busy = true;
          setStatus('結算中，確認拾取後回村...');
          await sleep(900);
          if (cur.state === 'playing') {
            for (let w = 0; w < 8 && cfg.running && hasPendingImportantDrop(cur); w++) await sleep(200);
          }
          if (!cfg.running) { busy = false; return; }
          currentRunKind = 'normal';
          if (typeof cur.frontend?.actions?.camp === 'function') cur.frontend.actions.camp();
          await sleep(1200);
          busy = false;
          return;
        }

        if (cur.state === 'playing') {
          if (cur.clearing?.exits && Array.isArray(cur.clearing?.ways) && cur.clearing.ways.length > 0 && !cur.world?.craft) {
            const now = Date.now();
            if (now - lastPortalAt >= 1800) {
              if (hasPendingImportantDrop(cur)) { setStatus('等待吸取地上重要掉落...'); return; }
              lastPortalAt = now;
              const doorIdx = getHomePortalIndex(cur);
              currentRunKind = 'normal';
              setStatus('本場結束，回村莊再進...');
              cur.command?.('exitPortal', doorIdx);
            }
            return;
          }
          if (isTristramZone(cur)) { setStatus('三王關卡戰鬥中...'); return; }
          const rawPortals = cur.redPortals ? cur.redPortals() : [];
          const portals = Array.isArray(rawPortals) ? rawPortals.filter(p => p && !isExitPortal(p)) : [];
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
            setStatus('原地站樁輸出中...');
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
