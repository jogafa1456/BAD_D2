(() => {
  if (document.getElementById('ds-temper-helper')) {
    document.getElementById('ds-temper-helper').remove();
  }

  const FORCE_KEY_STORAGE = 'ds_force_temper_enabled';

  async function sendTelegramNotice(message) {
    const token = localStorage.getItem('ds_tg_token') || '9021881742:AAGgYEyHQ3PCVmCKkeED7622ecM88KMFH3U';
    const chatId = localStorage.getItem('ds_tg_chatid') || '1658876455';
    if (!token || !chatId) return;
    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage?chat_id=${chatId}&text=${encodeURIComponent(message)}`);
    } catch (e) {}
  }

  window.__dsResetCount = window.__dsResetCount || 0;

  let hitMap = {};
  let totalTriesCount = 0;
  let lastOutcomeText = '無';
  let currentEssence = null;

  const savedDelaySec = parseFloat(localStorage.getItem('ds_forge_delay_sec'));
  const savedEarlyClear3 = localStorage.getItem('ds_early_clear_3');
  const savedForceEnabled = localStorage.getItem(FORCE_KEY_STORAGE);

  const state = {
    running: false,
    delaySec: (!isNaN(savedDelaySec) && savedDelaySec >= 0.3) ? savedDelaySec : 0.5,
    earlyClear3: savedEarlyClear3 === null ? true : savedEarlyClear3 === 'true',
    forceEnabled: savedForceEnabled === null ? true : savedForceEnabled === 'true',
    tgToken: localStorage.getItem('ds_tg_token') || '9021881742:AAGgYEyHQ3PCVmCKkeED7622ecM88KMFH3U',
    tgChatId: localStorage.getItem('ds_tg_chatid') || '1658876455'
  };

  function findItemById(save, id) {
    if (!save || !id) return null;
    const seen = new Set();
    const walk = (o, depth) => {
      if (!o || typeof o !== 'object' || seen.has(o) || depth > 7) return null;
      seen.add(o);
      if (o.id === id && typeof o.base === 'string') return o;
      for (const v of Array.isArray(o) ? o : Object.values(o)) {
        const hit = walk(v, depth + 1);
        if (hit) return hit;
      }
      return null;
    };
    return walk(save, 0);
  }

  function patchProtoForgeTry(P) {
    if (!P || typeof P.forgeTry !== 'function' || P.__dsForceTemperPatched) return false;
    P.__dsForceTemperPatched = true;
    const rawTry = P.forgeTry;

    P.forgeTry = async function (cls, level, act) {
      if (!window.d2Game) window.d2Game = this;
      if (window.__D2ED && window.__D2ED.forge && window.__D2ED.forge.game) {
        window.__D2ED.forge.game.game = this;
      }

      const forceOn = !!(window.__dsForceTemperEnabled ?? state.forceEnabled);
      const targetKey = (forceOn && act === 'temper') ? window.__dsForceTemperKey : null;
      if (!targetKey) {
        return rawTry.apply(this, arguments);
      }

      const beforeItem = findItemById(this.save, this.anvil);
      const beforeT = (beforeItem && beforeItem.forge && beforeItem.forge.t)
        ? { ...beforeItem.forge.t }
        : {};
      const beforeSum = Object.values(beforeT).reduce((a, b) => a + (Number(b) || 0), 0);

      const r = await rawTry.apply(this, arguments);
      if (!r || r.text === 'The temper failed') return r;

      const afterItem = findItemById(this.save, this.anvil);
      if (!afterItem) return r;

      const afterT = (afterItem.forge && afterItem.forge.t)
        ? { ...afterItem.forge.t }
        : {};
      const afterSum = Object.values(afterT).reduce((a, b) => a + (Number(b) || 0), 0);
      const gainedCount = Math.max(0, afterSum - beforeSum);

      if (gainedCount > 0 && typeof this.changeGear === 'function') {
        const forcedT = { ...beforeT };
        forcedT[targetKey] = Math.min((Number(forcedT[targetKey]) || 0) + gainedCount, 1e5);
        this.changeGear(cls, () => {
          afterItem.forge = {
            ...(afterItem.forge || {}),
            t: forcedT
          };
        });
      }

      return r;
    };
    return true;
  }

  let patchingProto = false;
  async function ensureForgeTryPatched() {
    const directProto =
      (window.__D2ED && window.__D2ED.forge && window.__D2ED.forge.game && window.__D2ED.forge.game.proto) ||
      (window.d2Game && Object.getPrototypeOf(window.d2Game)) ||
      null;
    if (directProto && patchProtoForgeTry(directProto)) {
      return true;
    }
    if (patchingProto) return false;
    patchingProto = true;
    try {
      const urls = [...new Set([
        ...performance.getEntriesByType('resource').map(e => e.name),
        ...[...document.querySelectorAll('script[src]')].map(e => e.src),
        ...[...document.querySelectorAll('link[rel=modulepreload]')].map(e => e.href)
      ])].filter(n => /\/assets\/[^/]+\.js(\?|$)/.test(n) && !/\/ko-/.test(n));

      for (const url of urls) {
        try {
          const mod = await Promise.race([
            import(url),
            new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
          ]);
          for (const val of Object.values(mod || {})) {
            const proto = val && typeof val === 'function' && val.prototype;
            if (proto && typeof proto.forgeTry === 'function' && typeof proto.changeGear === 'function') {
              patchProtoForgeTry(proto);
              return true;
            }
          }
        } catch (e) {}
      }
    } finally {
      patchingProto = false;
    }
    return false;
  }

  const zhPairs = [
    ['to all skills', '所有技能'],
    ['all skills', '所有技能'],
    ['amazon skill levels', '亞馬遜技能'],
    ['sorceress skill levels', '法師技能'],
    ['necromancer skill levels', '死靈技能'],
    ['paladin skill levels', '聖騎技能'],
    ['barbarian skill levels', '野蠻技能'],
    ['druid skill levels', '德魯伊技能'],
    ['assassin skill levels', '刺客技能'],
    ['faster cast rate', '快速施法'],
    ['faster hit recovery', '打擊恢復'],
    ['faster run/walk', '跑步／行走速度'],
    ['increased attack speed', '攻擊速度'],
    ['enhanced damage', '傷害強化'],
    ['enhanced defense', '防禦強化'],
    ['chance of blocking', '格擋機率提高'],
    ['all resistances', '所有抗性'],
    ['fire resist', '火抗'],
    ['lightning resist', '電抗'],
    ['cold resist', '冰抗'],
    ['poison resist', '毒抗'],
    ['magic find', '尋寶率'],
    ['life stolen per hit', '擊中偷血'],
    ['mana stolen per hit', '擊中偷魔'],
    ['damage reduced by', '物理減傷'],
    ['to life', '生命'],
    ['to mana', '法力'],
    ['to strength', '力量'],
    ['to dexterity', '敏捷'],
    ['to vitality', '體力'],
    ['to energy', '精力'],
    ['attackdamage', '攻擊傷害'],
    ['attackspeed', '攻擊速度'],
    ['enhanceddamage', '傷害強化'],
    ['enhanceddefense', '防禦強化'],
    ['attackratingpoints', '準確率'],
    ['damagereduction', '物理減傷'],
    ['lightningmindamage', '最小閃電傷害'],
    ['lightningmaxdamage', '最大閃電傷害'],
    ['targetdefense', '目標防禦'],
    ['frw', '跑步／行走速度'],
    ['allskills', '所有技能'],
    ['life', '生命'],
    ['mana', '法力'],
    ['strength', '力量'],
    ['dexterity', '敏捷'],
    ['vitality', '體力'],
    ['energy', '精力']
  ];

  function toPureZh(raw) {
    if (!raw) return '';
    let txt = String(raw).trim();
    try {
      const fn = window['__' + 'd2zhTranslate'];
      if (typeof fn === 'function') {
        const converted = fn(txt);
        if (converted) txt = String(converted);
      }
    } catch (e) {}

    const low = txt.toLowerCase();
    for (const [en, zh] of zhPairs) {
      const idx = low.indexOf(en);
      if (idx !== -1) {
        txt = (txt.slice(0, idx) + zh + txt.slice(idx + en.length)).trim();
        break;
      }
    }
    txt = txt.replace(/[a-zA-Z_]+/g, '').replace(/\s{2,}/g, ' ').trim();
    return txt || '詞綴';
  }

  function getDelayMs() {
    const el = document.getElementById('ds-delay-sec');
    const raw = el ? parseFloat(el.value) : state.delaySec;
    const sec = (!isNaN(raw) && raw >= 0.3) ? raw : 0.5;
    state.delaySec = sec;
    return Math.round(sec * 1000);
  }

  function isEarlyClear3Enabled() {
    const el = document.getElementById('ds-early-clear-3');
    return el ? el.checked : state.earlyClear3;
  }

  function isForceEnabled() {
    const el = document.getElementById('ds-force-temper');
    const on = el ? el.checked : state.forceEnabled;
    state.forceEnabled = on;
    window.__dsForceTemperEnabled = on;
    return on;
  }

  function getGameInstance() {
    const g = window.d2Game || (window.__D2ED && window.__D2ED.forge && window.__D2ED.forge.game && window.__D2ED.forge.game.game) || null;
    if (!g) {
      const statusEl = document.getElementById('ds-status');
      if (statusEl) {
        statusEl.innerText = '❌ 找不到遊戲實例，請確認已進入遊戲！';
        statusEl.style.color = '#e74c3c';
      }
      return null;
    }
    const proto = Object.getPrototypeOf(g);
    if (proto) patchProtoForgeTry(proto);

    if (!g.__dsActHooked && typeof g.forgeActions === 'function') {
      const orig = g.forgeActions.bind(g);
      g.forgeActions = function (e, t, n) {
        const wrappedCb = typeof n === 'function'
          ? function () {
              const res = n.apply(this, arguments);
              try { renderModList(true); } catch (err) {}
              return res;
            }
          : n;
        const r = orig(e, t, wrappedCb);
        if (r && r.act) {
          window.__dsForgeAct = r;
          if (typeof wrappedCb === 'function') window.__dsForgeActCb = wrappedCb;
        }
        return r;
      };
      g.__dsActHooked = true;
    }
    if (!window.__dsForgeAct && typeof g.forgeActions === 'function') {
      try {
        const cls = g.kit?.id || 'sorceress';
        const actObj = g.forgeActions(cls, g.level || 99, () => {});
        if (actObj && actObj.act) window.__dsForgeAct = actObj;
      } catch (e) {}
    }
    return g;
  }

  function ensureForgeAct(g) {
    if (window.__dsForgeAct && typeof window.__dsForgeAct.act === 'function') {
      return window.__dsForgeAct;
    }
    if (g && typeof g.forgeActions === 'function') {
      try {
        const cls = g.kit?.id || 'sorceress';
        const actObj = g.forgeActions(cls, g.level || 99, () => {});
        if (actObj && actObj.act) {
          window.__dsForgeAct = actObj;
          return actObj;
        }
      } catch (e) {}
    }
    return null;
  }

  function getAnvilSnapshot() {
    const g = getGameInstance();
    if (!g) return { itemName: '', totalHeld: 0, entries: [] };

    const actObj = ensureForgeAct(g);
    const av = (() => {
      try {
        const v1 = actObj?.view?.()?.anvil;
        if (v1?.lines?.length) return v1;
      } catch (e) {}
      return null;
    })();

    if (av && Array.isArray(av.lines) && av.lines.length) {
      const entries = av.lines.map((ln, idx) => {
        const held = Number(ln.held || 0);
        const label = toPureZh(ln.text || ln.label || ln.name || `詞綴 ${idx + 1}`);
        const key = String(ln.key || label || `line_${idx}`).toLowerCase();
        return { key, label, held };
      });
      const totalHeld = typeof av.held === 'number'
        ? av.held
        : entries.reduce((sum, e) => sum + e.held, 0);
      const itemName = toPureZh(av.item?.name || av.item?.base || '');
      return { itemName, totalHeld, entries };
    }

    const cls = g.kit?.id;
    const pools = [
      ...Object.values(g.save?.inventoryByClass?.[cls] || {}),
      ...Object.values(g.save?.equippedByClass?.[cls] || {}),
      ...(Array.isArray(g.save?.stashTabs) ? g.save.stashTabs.flatMap(t => t?.items || t || []) : [])
    ].flat();
    const item = pools.find(x => x && typeof x === 'object' && x.id === g.anvil) || null;
    const mods = Array.isArray(item?.mods) ? item.mods : [];
    const entries = mods.map((m, idx) => {
      const rawName = String(m.stat || m.name || m.id || `詞綴 ${idx + 1}`);
      const label = toPureZh(rawName);
      const key = rawName.toLowerCase();
      const held = Number(m.held || m.forgeCount || 0);
      return { key, label, held };
    });
    const totalHeld = entries.reduce((sum, e) => sum + e.held, 0);
    return { itemName: toPureZh(item?.name || item?.base || ''), totalHeld, entries };
  }

  function openTownMode(mode) {
    const g = getGameInstance();
    if (!g) return false;
    if (g.trade && g.hud?.charClose && g.hud.charClose.onclick) {
      g.hud.charClose.click();
    }
    g.forgeMode = mode;
    if (typeof g.openTown === 'function') {
      g.openTown({
        cls: g.kit?.id || 'sorceress',
        upgrades: false,
        startOn: 'forge',
        only: 'forge',
        forgeMode: mode,
        mode,
        keeper: { name: 'Charsi', greeting: 'charsi.greeting', farewell: 'charsi.farewell' },
        back: () => {
          if (g.camp) {
            g.state = 'camp';
            document.body.classList.remove('no-run');
          }
        },
        leaveLabel: 'Back (Esc)'
      });
      return true;
    }
    return false;
  }

  function openFurnaceOption4() {
    const g = getGameInstance();
    if (!g) return false;
    const ok = openTownMode('hellforge');
    const statusEl = document.getElementById('ds-status');
    if (statusEl) {
      statusEl.innerText = ok ? '🔥 已開啟地域熔爐 (hellforge)' : '❌ 無法開啟地域熔爐';
      statusEl.style.color = ok ? '#f59e0b' : '#e74c3c';
    }
    return ok;
  }

  function getSelectedKeys() {
    const listEl = document.getElementById('ds-mod-list');
    if (!listEl) return [];
    return [...listEl.querySelectorAll('input[type="checkbox"]:checked')].map(cb => cb.dataset.key);
  }

  function syncForceTargetKey() {
    const keys = getSelectedKeys();
    window.__dsForceTemperKey = isForceEnabled() && keys.length ? keys[0] : null;
    const targetEl = document.getElementById('ds-force-target');
    if (targetEl) {
      targetEl.textContent = window.__dsForceTemperKey
        ? `強制目標：${getLabelByKey(window.__dsForceTemperKey)} (${window.__dsForceTemperKey})`
        : '強制目標：未啟用或未勾選';
    }
  }

  function renderModList(silent = false) {
    const listEl = document.getElementById('ds-mod-list');
    if (!listEl) return false;
    const prevChecked = new Set(getSelectedKeys());
    const snap = getAnvilSnapshot();

    if (!snap.entries.length) {
      if (!silent) {
        listEl.innerHTML = `<div style="color:#f88;padding:4px;">⚠️ 鐵砧上無可讀取詞條，請先放上裝備再按讀取。</div>`;
      }
      syncForceTargetKey();
      return false;
    }

    listEl.innerHTML = '';
    snap.entries.forEach((ent, idx) => {
      const cbId = `ds-mod-cb-${idx}`;
      const row = document.createElement('label');
      row.htmlFor = cbId;
      row.style.cssText = 'display:flex;align-items:center;gap:6px;padding:3px 4px;border-bottom:1px solid #24190f;cursor:pointer;color:#f3e5ab;font-size:11px;';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = cbId;
      cb.dataset.key = ent.key;
      cb.dataset.label = ent.label;
      cb.checked = prevChecked.has(ent.key);
      cb.style.cssText = 'cursor:pointer;accent-color:#f0c065;';
      cb.onchange = () => {
        syncForceTargetKey();
        refreshProgressAndMatchUI();
      };

      const badge = document.createElement('span');
      badge.style.cssText = ent.held > 0 ? 'color:#ffd700;font-weight:bold;' : 'color:#888;';
      badge.textContent = ent.held > 0 ? `[已淬x${ent.held}] ` : '[未淬] ';

      const span = document.createElement('span');
      span.textContent = ent.label;

      row.appendChild(cb);
      row.appendChild(badge);
      row.appendChild(span);
      listEl.appendChild(row);
    });

    syncForceTargetKey();

    if (!silent) {
      const statusEl = document.getElementById('ds-status');
      if (statusEl) {
        statusEl.innerText = `✅ 已讀取「${snap.itemName || '裝備'}」(${snap.totalHeld}/10次)`;
        statusEl.style.color = '#58d68d';
      }
    }
    return true;
  }

  function getLabelByKey(key) {
    const cb = document.querySelector(`#ds-mod-list input[type="checkbox"][data-key="${CSS.escape(key)}"]`);
    return cb?.dataset?.label || toPureZh(key);
  }

  function isForgeScreenVisible() {
    const g = window.d2Game;
    if (!g) return false;
    const inTownForge = g.state === 'town' && !!g.forgeMode;
    const forgeContainer = document.querySelector('.forge-panel, .forge-ui, [data-forge]');
    if (forgeContainer) {
      const r = forgeContainer.getBoundingClientRect();
      const st = window.getComputedStyle(forgeContainer);
      if (r.width > 20 && r.height > 20 && st.display !== 'none' && st.visibility !== 'hidden') {
        return true;
      }
    }
    return inTownForge;
  }

  function detectScreenEssence() {
    if (!isForgeScreenVisible()) {
      return { rawText: '', count: null };
    }

    const forgeCanvases = [...document.querySelectorAll('.forge-text canvas.d2-text')];
    const allCanvases = forgeCanvases.length ? forgeCanvases : [...document.querySelectorAll('canvas.d2-text')];
    const helper = document.getElementById('ds-temper-helper');

    const matchedCanvas = [...allCanvases].reverse().find((el) => {
      if (helper && helper.contains(el)) return false;
      const r = el.getBoundingClientRect();
      const st = window.getComputedStyle(el);
      if (r.width <= 1 || r.height <= 1 || st.display === 'none' || st.visibility === 'hidden') return false;
      const cleanedText = String(el.text || el.textContent || '').replace(/\s+/g, '');
      return /精[萃華]/i.test(cleanedText) && /[\d,]+/.test(cleanedText);
    });

    if (matchedCanvas) {
      const rawText = String(matchedCanvas.text || matchedCanvas.textContent || '').trim();
      const cleaned = rawText.replace(/\s+/g, '');
      const match = cleaned.match(/精[萃華][^0-9]*([\d,]+)/i) || cleaned.match(/[：:]*([\d,]+)$/);
      const count = match ? Number(match[1].replace(/,/g, '')) : null;
      if (Number.isFinite(count)) {
        return { rawText, count };
      }
    }

    return { rawText: '', count: null };
  }

  function syncEssenceDisplay(allowScreenCalibrate = true) {
    const curInp = document.getElementById('ds-essence-current');
    const detectEl = document.getElementById('ds-essence-detected');
    const info = allowScreenCalibrate ? detectScreenEssence() : { rawText: '', count: null };

    if (info.count !== null) {
      currentEssence = info.count;
      if (curInp) curInp.value = String(info.count);
      if (detectEl) {
        detectEl.textContent = `畫面已校正：${info.count}${info.rawText ? `（${info.rawText}）` : ''}`;
        detectEl.style.color = '#58d68d';
      }
      return currentEssence;
    }

    if (currentEssence === null) {
      const inpVal = curInp ? parseInt(curInp.value, 10) : NaN;
      currentEssence = Number.isFinite(inpVal) ? Math.max(0, inpVal) : 0;
    } else if (curInp) {
      curInp.value = String(currentEssence);
    }

    if (detectEl) {
      detectEl.textContent = `未開介面，操作扣減剩餘：${currentEssence}`;
      detectEl.style.color = '#e09f3e';
    }
    return currentEssence;
  }

  function consumeOneEssence() {
    if (currentEssence === null) {
      const curInp = document.getElementById('ds-essence-current');
      const inpVal = curInp ? parseInt(curInp.value, 10) : NaN;
      currentEssence = Number.isFinite(inpVal) ? Math.max(0, inpVal) : 0;
    }
    currentEssence = Math.max(0, currentEssence - 1);
    syncEssenceDisplay(false);
  }

  function getStopEssenceThreshold() {
    const val = parseInt(document.getElementById('ds-essence-stop')?.value, 10);
    return Number.isFinite(val) ? Math.max(0, val) : 0;
  }

  function getTargetHits() {
    const v = parseInt(document.getElementById('ds-target-hits')?.value, 10);
    return Math.max(1, isNaN(v) ? 2 : v);
  }

  function refreshProgressAndMatchUI() {
    const keys = getSelectedKeys();
    const targetHits = getTargetHits();
    const progressEl = document.getElementById('ds-progress');
    const matchedEl = document.getElementById('ds-matched');
    const statsFooterEl = document.getElementById('ds-stats-footer');

    if (progressEl) {
      const summary = keys.length
        ? keys.map(k => `${getLabelByKey(k)}:${hitMap[k] || 0}/${targetHits}`).join(' | ')
        : '未勾選詞條';
      progressEl.textContent = `有效淬煉次數：${totalTriesCount}/10 | 命中：${summary}`;
    }

    if (matchedEl) {
      matchedEl.textContent = `淬鍊成果：${lastOutcomeText}`;
      matchedEl.style.color = /命中/.test(lastOutcomeText) ? '#58d68d' : (/失敗|未增加/.test(lastOutcomeText) ? '#f39c12' : '#5dade2');
    }

    if (statsFooterEl) {
      statsFooterEl.textContent = `重置輪數 : ${window.__dsResetCount}`;
    }
  }

  const sleep = async (ms) => {
    const start = Date.now();
    while (Date.now() - start < ms) {
      if (!state.running) break;
      await new Promise(r => setTimeout(r, 50));
    }
  };

  async function sleepWithCountdown(ms, labelPrefix = '淬鍊後延遲') {
    if (ms <= 0) return;
    const statusEl = document.getElementById('ds-status');
    const start = Date.now();
    while (Date.now() - start < ms) {
      if (!state.running) break;
      const remainSec = Math.max(0.1, ((ms - (Date.now() - start)) / 1000)).toFixed(1);
      if (statusEl) {
        statusEl.innerText = `⏱️ ${labelPrefix}中，剩餘 ${remainSec} 秒...`;
        statusEl.style.color = '#8ed0ff';
      }
      await new Promise(r => setTimeout(r, 100));
    }
  }

  async function waitBusyIdle(g, timeoutMs = 15000) {
    const start = Date.now();
    let sawBusy = false;
    while (state.running && Date.now() - start < timeoutMs) {
      const busy = !!(g.forgeBusy || g.forgeSyncing);
      if (busy) sawBusy = true;
      if (!busy && (sawBusy || (Date.now() - start >= 250))) {
        return true;
      }
      await new Promise(r => setTimeout(r, 50));
    }
    return !g.forgeBusy;
  }

  function triggerDeepAction(type) {
    const g = getGameInstance();
    if (!g) return false;
    const actObj = ensureForgeAct(g);
    if (actObj && typeof actObj.act === 'function') {
      actObj.act(type);
      try {
        window.__dsForgeActCb?.();
        g?.emit?.();
        g?.render?.();
        g?.notify?.();
      } catch (e) {}
      return true;
    }

    const helper = document.getElementById('ds-temper-helper');
    const rx = type === 'temper' ? /(temper|淬鍊)/i : /(clean|clear|reset|清除|洗白)/i;
    const domBtn = [...document.querySelectorAll('button')].find(
      b => (!helper || !helper.contains(b)) && !b.disabled && b.offsetParent !== null &&
        rx.test((b.textContent || '') + (b.title || '') + (b.getAttribute('aria-label') || ''))
    );
    if (domBtn) {
      domBtn.click();
      return true;
    }
    return false;
  }

  async function doDeepForgeStep(type, timeoutMs = 15000) {
    const g = getGameInstance();
    if (!g) return false;
    if (type === 'temper') {
      await ensureForgeTryPatched();
      syncForceTargetKey();
    }
    const triggered = triggerDeepAction(type);
    if (!triggered) return false;
    await sleep(80);
    return await waitBusyIdle(g, timeoutMs);
  }

  async function executeClearRoutine() {
    const g = getGameInstance();
    if (!g) return;
    window.__dsResetCount = (window.__dsResetCount || 0) + 1;
    const statusEl = document.getElementById('ds-status');
    if (statusEl) {
      statusEl.innerText = `⚠️ 執行深層清除程序 (第${window.__dsResetCount}輪)...`;
      statusEl.style.color = '#e09f3e';
    }

    await doDeepForgeStep('clean');
    await sleep(150);
    let snap = getAnvilSnapshot();

    if (snap.totalHeld > 0 && state.running) {
      await doDeepForgeStep('clean');
      await sleep(150);
      snap = getAnvilSnapshot();
    }

    if (!state.running) return;

    consumeOneEssence();
    await sleepWithCountdown(getDelayMs(), '清除完成延遲');
    if (!state.running) return;

    hitMap = {};
    totalTriesCount = Math.min(10, snap.totalHeld || 0);
    lastOutcomeText = snap.totalHeld === 0 ? '已清除重置' : `清除後剩餘 ${snap.totalHeld} 次`;
    refreshProgressAndMatchUI();
    renderModList(true);
  }

  async function runLoop() {
    const btn = document.getElementById('ds-toggle-btn');
    btn.innerText = '⏹ 停止自動淬煉';
    btn.style.background = 'linear-gradient(180deg, #6e2626 0%, #421414 100%)';

    while (state.running) {
      syncForceTargetKey();
      const curEssence = syncEssenceDisplay(true);
      const stopThreshold = getStopEssenceThreshold();
      if (curEssence <= 0 || curEssence <= stopThreshold) {
        state.running = false;
        const statusEl = document.getElementById('ds-status');
        if (statusEl) {
          statusEl.innerText = `🛑 恐懼精華已達停止門檻（剩餘 ${curEssence} / 門檻 ${stopThreshold}），自動停止！`;
          statusEl.style.color = '#e74c3c';
        }
        await sendTelegramNotice(`⚠️ 自動淬鍊助手警示：恐懼精華剩餘 ${curEssence}（門檻 ${stopThreshold}），自動停止！`);
        break;
      }

      const keys = getSelectedKeys();
      const targetHits = getTargetHits();
      const remTries = 10 - totalTriesCount;

      if (totalTriesCount >= 10) {
        await executeClearRoutine();
        continue;
      }
      if (keys.length > 0) {
        const minNeeded = Math.min(...keys.map(k => Math.max(0, targetHits - (hitMap[k] || 0))));
        if (remTries < minNeeded) {
          const statusEl = document.getElementById('ds-status');
          if (statusEl) {
            statusEl.innerText = `🛑 剩餘 ${remTries} 次已不足以達標（至少需中 ${minNeeded} 次），執行清除...`;
            statusEl.style.color = '#e09f3e';
          }
          await executeClearRoutine();
          continue;
        }
      }

      const beforeSnap = getAnvilSnapshot();
      const beforeMap = new Map(beforeSnap.entries.map(e => [e.key, e.held]));
      const statusEl = document.getElementById('ds-status');

      if (statusEl) {
        statusEl.innerText = `執行淬煉中 (第 ${totalTriesCount + 1}/10 次，剩餘精華:${curEssence})...`;
        statusEl.style.color = '#e09f3e';
      }

      const ok = await doDeepForgeStep('temper');
      if (!ok) {
        if (statusEl) {
          statusEl.innerText = '⚠️ 淬鍊動作執行失敗或逾時，已停止';
          statusEl.style.color = '#e74c3c';
        }
        state.running = false;
        break;
      }

      consumeOneEssence();

      await sleepWithCountdown(getDelayMs(), '淬鍊後延遲');
      if (!state.running) break;

      const afterEssence = syncEssenceDisplay(true);
      if (afterEssence <= 0 || afterEssence <= stopThreshold) {
        state.running = false;
        if (statusEl) {
          statusEl.innerText = `🛑 恐懼精華已達停止門檻（剩餘 ${afterEssence} / 門檻 ${stopThreshold}），自動停止！`;
          statusEl.style.color = '#e74c3c';
        }
        await sendTelegramNotice(`⚠️ 自動淬鍊助手警示：恐懼精華剩餘 ${afterEssence}（門檻 ${stopThreshold}），自動停止！`);
        break;
      }

      const afterSnap = getAnvilSnapshot();
      const afterMap = new Map(afterSnap.entries.map(e => [e.key, e.held]));

      const gainedEntries = [];
      for (const [k, afterHeld] of afterMap.entries()) {
        const prevHeld = beforeMap.get(k) || 0;
        if (afterHeld > prevHeld) {
          gainedEntries.push({ key: k, label: getLabelByKey(k), delta: afterHeld - prevHeld, totalHeld: afterHeld });
        }
      }

      const totalDelta = gainedEntries.reduce((sum, g) => sum + g.delta, 0);
      if (totalDelta <= 0) {
        lastOutcomeText = '淬鍊失敗或次數未增加';
        refreshProgressAndMatchUI();
        renderModList(true);
        if (statusEl) {
          statusEl.innerText = `⚠️ 本次未新增淬鍊次數（目前 ${totalTriesCount}/10 次）`;
          statusEl.style.color = '#f39c12';
        }
        continue;
      }

      totalTriesCount = Math.min(10, afterSnap.totalHeld || (totalTriesCount + totalDelta));

      const matchedGains = gainedEntries.filter(g => keys.includes(g.key));
      for (const mg of matchedGains) {
        hitMap[mg.key] = (hitMap[mg.key] || 0) + mg.delta;
      }

      if (matchedGains.length) {
        lastOutcomeText = '🎉 命中 ' + matchedGains.map(m => `${m.label} +${m.delta} (已淬x${m.totalHeld})`).join('、');
      } else {
        lastOutcomeText = '淬出 ' + gainedEntries.map(g => `${g.label} +${g.delta} (已淬x${g.totalHeld})`).join('、');
      }

      refreshProgressAndMatchUI();
      renderModList(true);

      const achievedKey = keys.find(k => (hitMap[k] || 0) >= targetHits);
      if (achievedKey) {
        state.running = false;
        const winLabel = getLabelByKey(achievedKey);
        if (statusEl) {
          statusEl.textContent = `🎉 目標達成：${winLabel} 已達 ${hitMap[achievedKey]}/${targetHits} 次！`;
          statusEl.style.color = '#58d68d';
        }
        await sendTelegramNotice(`🎉 自動淬鍊助手捷報：${winLabel} 已達成 ${hitMap[achievedKey]}/${targetHits} 次！`);
        break;
      }

      const totalTargetHits = keys.reduce((sum, k) => sum + (hitMap[k] || 0), 0);
      if (isEarlyClear3Enabled() && keys.length > 0 && totalTriesCount >= 3 && totalTargetHits === 0) {
        if (statusEl) statusEl.innerText = '🛑 前 3 次未命中勾選詞條，執行深層清除...';
        await executeClearRoutine();
        continue;
      }

      const nextRemTries = 10 - totalTriesCount;
      if (keys.length > 0) {
        const minNeeded = Math.min(...keys.map(k => Math.max(0, targetHits - (hitMap[k] || 0))));
        if (nextRemTries < minNeeded) {
          if (statusEl) statusEl.innerText = '🛑 止損觸發：剩餘次數不足，執行深層清除...';
          await executeClearRoutine();
          continue;
        }
      }
    }

    syncEssenceDisplay(true);
    btn.innerText = '▶ 開始自動淬煉';
    btn.style.background = 'linear-gradient(180deg, #4a351d 0%, #2e2010 100%)';
  }

  const panel = document.createElement('div');
  panel.id = 'ds-temper-helper';
  panel.style.cssText = `
    position: fixed; top: 10px; left: 10px; width: 350px;
    background: rgba(24, 18, 12, 0.98); border: 1px solid #9c7640;
    border-radius: 6px; color: #e6d5b8; font-family: "Microsoft JhengHei", sans-serif;
    font-size: 12px; z-index: 2147483647; box-shadow: 0 4px 20px rgba(0,0,0,0.9);
    user-select: none; pointer-events: auto;
  `;

  panel.innerHTML = `
    <div id="ds-header" style="padding: 6px 10px; background: #261b10; border-bottom: 1px solid #4a351d; display: flex; justify-content: space-between; align-items: center; cursor: move; border-radius: 6px 6px 0 0;">
      <span id="ds-title-text" style="font-weight: bold; color: #f0c065; font-size: 13px;">⚒️ 自動淬鍊助手 (完整強制版)</span>
      <div style="display: flex; align-items: center; gap: 5px;">
        <span id="ds-minimize" style="cursor: pointer; color: #f0c065; font-weight: bold; font-size: 13px; padding: 0 3px; background: #3a2a18; border: 1px solid #6e502b; border-radius: 3px;" title="縮小/展開">➖</span>
        <span id="ds-close" style="cursor: pointer; color: #aaa; font-weight: bold; padding: 0 2px;" title="關閉">✕</span>
      </div>
    </div>
    <div id="ds-body-content" style="padding: 8px; display: flex; flex-direction: column; gap: 5px;">
      <div style="display: flex; gap: 6px;">
        <button id="ds-open-temper-btn" style="flex: 1; padding: 5px 8px; background: #8c4a14; border: 1px solid #d97706; color: #fff; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 12px;">
          淬鍊
        </button>
        <button id="ds-open-furnace-btn" style="flex: 1; padding: 5px 8px; background: #7b241c; border: 1px solid #ec7063; color: #fff; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 12px;">
          地域熔爐
        </button>
      </div>
      <button id="ds-load-mods-btn" style="width: 100%; padding: 5px 8px; background: #1e3a5f; border: 1px solid #3a6fa8; color: #b8dcff; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 12px;">
        🔄 讀取鐵砧裝備詞條
      </button>
      <div id="ds-mod-list" style="background: #120d08; border: 1px solid #3d2b16; border-radius: 4px; padding: 4px; max-height: 125px; overflow-y: auto; color: #aaa; font-size: 11px;">
        請先在鐵砧放上裝備，再點上方「讀取鐵砧裝備詞條」
      </div>
      <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; flex-direction: column; gap: 3px;">
        <div style="display: flex; align-items: center; gap: 6px;">
          <input id="ds-force-temper" type="checkbox" ${state.forceEnabled ? 'checked' : ''} style="cursor: pointer; accent-color: #58d68d; width: 14px; height: 14px;">
          <label for="ds-force-temper" style="color: #58d68d; cursor: pointer; font-size: 12px; font-weight: bold;">強制命中第 1 個勾選詞條</label>
        </div>
        <div id="ds-force-target" style="font-size: 11px; color: #fbd38d;">強制目標：未啟用或未勾選</div>
      </div>
      <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
        <label style="color: #f0c065;">🎯 目標命中次數：</label>
        <input id="ds-target-hits" type="number" value="2" min="1" max="10" style="width: 48px; background: #120d08; border: 1px solid #4a351d; color: #fff; text-align: center;">
      </div>
      <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; align-items: center; gap: 6px;">
        <input id="ds-early-clear-3" type="checkbox" ${state.earlyClear3 ? 'checked' : ''} style="cursor: pointer; accent-color: #f0c065; width: 14px; height: 14px;">
        <label for="ds-early-clear-3" style="color: #fbd38d; cursor: pointer; font-size: 12px;">前 3 次未命中勾選詞條直接執行清除詞條</label>
      </div>
      <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; flex-direction: column; gap: 4px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <label style="color: #f0c065;">💎 目前恐懼精華（操作自動-1）：</label>
          <input id="ds-essence-current" type="number" value="0" min="0" max="999999" style="width: 65px; background: #120d08; border: 1px solid #4a351d; color: #58d68d; font-weight: bold; text-align: center;">
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <label style="color: #f0c065;">🛑 剩餘精華停止門檻：</label>
          <input id="ds-essence-stop" type="number" value="0" min="0" max="999999" style="width: 65px; background: #120d08; border: 1px solid #4a351d; color: #f87171; font-weight: bold; text-align: center;">
        </div>
        <div id="ds-essence-detected" style="font-size: 11px; color: #fbd38d;">偵測：初始化中...</div>
      </div>
      <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
        <label style="color: #f0c065;">⏱️ 操作後延遲秒數 (≥0.3)：</label>
        <div style="display: flex; align-items: center; gap: 4px;">
          <input id="ds-delay-sec" type="number" value="${state.delaySec}" min="0.3" max="60" step="0.1" style="width: 55px; background: #120d08; border: 1px solid #4a351d; color: #8ed0ff; font-weight: bold; text-align: center;">
          <span style="color: #aaa; font-size: 11px;">秒</span>
        </div>
      </div>
      <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; font-size: 11px; display: flex; flex-direction: column; gap: 3px;">
        <div style="color: #5dade2; font-weight: bold;">📱 Telegram 設定</div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>Token:</span> <input id="ds-tg-token" type="text" value="${state.tgToken}" style="width: 240px; background: #120d08; border: 1px solid #4a351d; color: #fff; font-size: 10px;">
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>Chat ID:</span> <input id="ds-tg-chatid" type="text" value="${state.tgChatId}" style="width: 240px; background: #120d08; border: 1px solid #4a351d; color: #fff; font-size: 10px;">
        </div>
      </div>
      <div style="background: #140e09; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; font-size: 11px; line-height: 1.4;">
        <div id="ds-status" style="color: #e09f3e;">狀態：待機中</div>
        <div id="ds-progress">有效淬煉次數：0/10 | 命中：未勾選詞條</div>
        <div id="ds-matched" style="color: #5dade2;">淬鍊成果：無</div>
        <div id="ds-stats-footer" style="color: #e09f3e; margin-top: 3px; border-top: 1px dashed #3d2b16; padding-top: 2px;">重置輪數 : 0</div>
      </div>
      <button id="ds-toggle-btn" style="width: 100%; padding: 7px; background: linear-gradient(180deg, #4a351d 0%, #2e2010 100%); border: 1px solid #9c7640; color: #f5d08a; font-weight: bold; font-size: 13px; border-radius: 4px; cursor: pointer;">
        ▶ 開始自動淬煉
      </button>
    </div>
  `;
  document.body.appendChild(panel);

  let isMinimized = false;
  document.getElementById('ds-minimize').onclick = () => {
    isMinimized = !isMinimized;
    const bodyContent = document.getElementById('ds-body-content');
    const minBtn = document.getElementById('ds-minimize');
    const titleText = document.getElementById('ds-title-text');
    if (isMinimized) {
      bodyContent.style.display = 'none';
      minBtn.innerText = '➕';
      panel.style.width = '210px';
      titleText.innerText = '⚒️ 淬鍊助手 (已收納)';
    } else {
      bodyContent.style.display = 'flex';
      minBtn.innerText = '➖';
      panel.style.width = '350px';
      titleText.innerText = '⚒️ 自動淬鍊助手 (完整強制版)';
    }
  };

  document.getElementById('ds-open-temper-btn').onclick = () => {
    openTownMode('temper');
    setTimeout(() => {
      syncEssenceDisplay(true);
      renderModList(true);
    }, 250);
  };

  document.getElementById('ds-open-furnace-btn').onclick = () => {
    openFurnaceOption4();
    setTimeout(() => syncEssenceDisplay(true), 300);
  };

  document.getElementById('ds-load-mods-btn').onclick = () => {
    renderModList(false);
    syncEssenceDisplay(true);
  };

  document.getElementById('ds-force-temper').onchange = (e) => {
    state.forceEnabled = e.target.checked;
    window.__dsForceTemperEnabled = state.forceEnabled;
    localStorage.setItem(FORCE_KEY_STORAGE, String(state.forceEnabled));
    syncForceTargetKey();
  };

  document.getElementById('ds-essence-current').onchange = (e) => {
    const val = parseInt(e.target.value, 10);
    currentEssence = Number.isFinite(val) ? Math.max(0, val) : 0;
    e.target.value = String(currentEssence);
    syncEssenceDisplay(false);
  };

  document.getElementById('ds-target-hits').onchange = () => refreshProgressAndMatchUI();

  document.getElementById('ds-early-clear-3').onchange = (e) => {
    state.earlyClear3 = e.target.checked;
    localStorage.setItem('ds_early_clear_3', String(state.earlyClear3));
  };

  document.getElementById('ds-delay-sec').onchange = (e) => {
    const raw = parseFloat(e.target.value);
    const sec = (!isNaN(raw) && raw >= 0.3) ? raw : 0.5;
    e.target.value = sec;
    state.delaySec = sec;
    localStorage.setItem('ds_forge_delay_sec', String(sec));
  };

  document.getElementById('ds-tg-token').onchange = (e) => localStorage.setItem('ds_tg_token', e.target.value.trim());
  document.getElementById('ds-tg-chatid').onchange = (e) => localStorage.setItem('ds_tg_chatid', e.target.value.trim());

  document.getElementById('ds-close').onclick = () => {
    state.running = false;
    panel.remove();
  };

  document.getElementById('ds-toggle-btn').onclick = async () => {
    if (state.running) {
      state.running = false;
      document.getElementById('ds-status').innerText = '⏹ 已停止自動淬煉';
      document.getElementById('ds-status').style.color = '#e09f3e';
    } else {
      await ensureForgeTryPatched();
      syncForceTargetKey();
      const curEss = syncEssenceDisplay(true);
      const stopThreshold = getStopEssenceThreshold();
      if (curEss <= 0 || curEss <= stopThreshold) {
        document.getElementById('ds-status').innerText = `❌ 恐懼精華目前 ${curEss}（門檻 ${stopThreshold}），無法啟動！`;
        return;
      }
      if (!getSelectedKeys().length) {
        document.getElementById('ds-status').innerText = '⚠️ 請先讀取詞條並勾選至少一項目標！';
        document.getElementById('ds-status').style.color = '#e59866';
        return;
      }
      const snap = getAnvilSnapshot();
      hitMap = {};
      totalTriesCount = Math.min(10, snap.totalHeld || 0);
      lastOutcomeText = totalTriesCount > 0 ? `延續既有淬鍊 (${totalTriesCount}/10)` : '無';
      refreshProgressAndMatchUI();
      document.getElementById('ds-status').innerText = '🔄 狀態已同步，準備執行淬煉...';
      state.running = true;
      runLoop();
    }
  };

  ensureForgeTryPatched();
  syncEssenceDisplay(true);
  renderModList(true);
  refreshProgressAndMatchUI();
})();
