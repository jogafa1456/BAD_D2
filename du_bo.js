(() => {
  const UI_ID = 'd2s-gamble-helper-v4';
  if (document.getElementById(UI_ID)) {
    document.getElementById(UI_ID).remove();
  }

  // 強力隱藏「正在向基德下注中...」或同步遮罩，不讓它出現在畫面上
  function killBetMasks() {
    const helper = document.getElementById(UI_ID);
    const els = document.querySelectorAll('div');
    for (const el of els) {
      if (helper && (helper === el || helper.contains(el))) continue;
      const text = (el.innerText || '').trim();
      if (!text || text.length > 220) continue;
      if (/正在向基德下注中|命運之輪正在轉動|雲端存檔同步中/.test(text)) {
        el.style.setProperty('display', 'none', 'important');
        el.style.setProperty('visibility', 'hidden', 'important');
        el.style.setProperty('opacity', '0', 'important');
        el.style.setProperty('pointer-events', 'none', 'important');
      }
    }
  }

  const maskObserver = new MutationObserver(() => killBetMasks());
  maskObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  const maskInterval = setInterval(killBetMasks, 60);

  const panel = document.createElement('div');
  panel.id = UI_ID;
  panel.style.cssText = `
    position: fixed; top: 80px; right: 20px; width: 344px;
    background: rgba(18, 16, 14, 0.96); color: #e6d5b8;
    border: 2px solid #8c6d46; border-radius: 6px; padding: 12px;
    z-index: 2147483647; font-family: "Microsoft JhengHei", sans-serif; font-size: 13px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.85); user-select: none;
  `;

  panel.innerHTML = `
    <div id="gh-header" style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #5c472c;padding-bottom:6px;margin-bottom:10px;cursor:move;">
      <strong style="color:#f0c060;font-size:14px;">🎲 賭博助手 v4.9 (座標點擊＋全技能/抗性)</strong>
      <button id="gh-close" style="background:#7a1c1c;color:#fff;border:1px solid #a33;border-radius:3px;cursor:pointer;padding:1px 7px;">✕</button>
    </div>

    <div style="margin-bottom:8px;">
      <button id="gh-open-gamble" style="width:100%;background:#5a3b18;color:#ffd88a;border:1px solid #a67c37;padding:6px;border-radius:4px;cursor:pointer;font-weight:bold;font-size:12px;">
        🌐 遠端開啟賭博介面
      </button>
    </div>

    <div style="background:#14120f;border:1px solid #3d3020;padding:8px;border-radius:4px;margin-bottom:8px;">
      <div style="color:#b8a07e;margin-bottom:5px;font-weight:bold;">📍 滑鼠座標設定（移動滑鼠後按「抓座標」）：</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
        <span style="font-size:12px;">賭博商品格：<strong id="gh-slot-coord" style="color:#58d68d;">未設定</strong></span>
        <button id="gh-pick-slot" style="background:#24476e;color:#d6ecff;border:1px solid #457ab5;padding:3px 8px;border-radius:3px;cursor:pointer;font-size:11px;font-weight:bold;">
          🎯 抓商品格
        </button>
      </div>
    </div>

    <div style="margin-bottom:8px;">
      <div style="color:#b8a07e;margin-bottom:4px;">保留目標品級：</div>
      <label style="margin-right:6px;cursor:pointer;color:#c7b377;"><input type="checkbox" id="gh-r-unique" checked> 暗金</label>
      <label style="margin-right:6px;cursor:pointer;color:#00e600;"><input type="checkbox" id="gh-r-set" checked> 套裝</label>
      <label style="margin-right:6px;cursor:pointer;color:#ffff4d;"><input type="checkbox" id="gh-r-rare" checked> 黃裝</label>
      <label style="cursor:pointer;color:#66ccff;"><input type="checkbox" id="gh-r-magic" checked> 藍裝</label>
    </div>

    <div style="margin-bottom:8px;">
      <div style="color:#b8a07e;margin-bottom:4px;">🎯 指定單一磁條：</div>
      <select id="gh-mod-select" style="width:100%;box-sizing:border-box;background:#0d0c0a;color:#fff;border:1px solid #5c472c;padding:5px;border-radius:3px;cursor:pointer;">
        <option value="all_skills">🌟 全技能（只要偵測到任何技能就算）</option>
        <option value="all_resists">🛡️ 全抗性（只要偵測到任何抗性就算）</option>
        <option value="classskills0">👑 亞馬遜技能等級 (classskills0)</option>
        <option value="skilltab0">🏹 弓技能 (skilltab0)</option>
        <option value="skilltab2">⚡ 標槍技能 (skilltab2)</option>
      </select>
      <div style="display:flex;align-items:center;gap:6px;margin-top:6px;background:#14120f;border:1px solid #3d3020;padding:6px;border-radius:3px;">
        <label style="display:flex;align-items:center;gap:4px;color:#e6d5b8;font-size:12px;cursor:pointer;white-space:nowrap;">
          <input type="checkbox" id="gh-use-min-lv"> <span id="gh-min-label">自訂最低等級：</span>
        </label>
        <input type="number" id="gh-min-skill-lv" value="1" min="1" max="100" step="1"
          style="width:64px;background:#0d0c0a;color:#fff;border:1px solid #5c472c;padding:3px 6px;border-radius:3px;">
        <span style="color:#b8a07e;font-size:11px;white-space:nowrap;">以上保留</span>
      </div>
    </div>

    <div style="margin-bottom:10px;">
      <div style="color:#b8a07e;font-size:11px;margin-bottom:2px;">動作間隔 (ms，建議 ≥ 250)</div>
      <input type="number" id="gh-delay" value="260" min="150" max="3000" step="20"
        style="width:100%;box-sizing:border-box;background:#0d0c0a;color:#fff;border:1px solid #5c472c;padding:4px;border-radius:3px;">
    </div>

    <div style="display:flex;gap:8px;margin-bottom:8px;">
      <button id="gh-start" style="flex:1;background:#2b5e20;color:#fff;border:1px solid #4a8f3b;padding:7px;border-radius:4px;cursor:pointer;font-weight:bold;">▶ 開始自動狂賭</button>
      <button id="gh-stop" style="flex:1;background:#7a1c1c;color:#fff;border:1px solid #a33;padding:7px;border-radius:4px;cursor:pointer;font-weight:bold;" disabled>⏹ 停止</button>
    </div>

    <div id="gh-stats" style="background:#0d0c0a;border:1px solid #3d3020;padding:6px;border-radius:4px;font-size:12px;line-height:1.5;">
      狀態：<span id="gh-status" style="color:#aaa;">待機中</span><br>
      本次已抽：<span id="gh-count" style="color:#fff;">0</span> 次 ｜ 命中保留：<span id="gh-hits" style="color:#f0c060;">0</span> 件
    </div>
  `;
  document.body.appendChild(panel);

  let isDragging = false, offsetX = 0, offsetY = 0;
  const header = document.getElementById('gh-header');
  header.onmousedown = (e) => {
    if (e.target.id === 'gh-close') return;
    isDragging = true;
    offsetX = e.clientX - panel.offsetLeft;
    offsetY = e.clientY - panel.offsetTop;
  };
  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    panel.style.left = (e.clientX - offsetX) + 'px';
    panel.style.top = (e.clientY - offsetY) + 'px';
    panel.style.right = 'auto';
  });
  document.addEventListener('mouseup', () => isDragging = false);

  let running = false;
  let timer = null;
  let rollCount = 0;
  let hitCount = 0;
  let slotCoord = null;
  let pickingSlot = false;

  const statusEl = document.getElementById('gh-status');
  const countEl = document.getElementById('gh-count');
  const hitsEl = document.getElementById('gh-hits');
  const startBtn = document.getElementById('gh-start');
  const stopBtn = document.getElementById('gh-stop');
  const slotCoordEl = document.getElementById('gh-slot-coord');
  const modSelectEl = document.getElementById('gh-mod-select');
  const useMinLvEl = document.getElementById('gh-use-min-lv');
  const minLabelEl = document.getElementById('gh-min-label');
  const minSkillLvEl = document.getElementById('gh-min-skill-lv');

  const syncMinLvInput = () => {
    minSkillLvEl.disabled = !useMinLvEl.checked;
    minSkillLvEl.style.opacity = useMinLvEl.checked ? '1' : '0.5';
    minLabelEl.textContent = modSelectEl.value === 'all_resists' ? '自訂最低抗性：' : '自訂最低等級：';
  };
  useMinLvEl.addEventListener('change', syncMinLvInput);
  modSelectEl.addEventListener('change', syncMinLvInput);
  syncMinLvInput();

  const setStatus = (msg, color = '#e6d5b8') => {
    statusEl.textContent = msg;
    statusEl.style.color = color;
  };

  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {}
  };

  document.getElementById('gh-pick-slot').onclick = () => {
    pickingSlot = true;
    setStatus('🎯 請將滑鼠移到「賭博商品格」並點擊一下...', '#58d68d');
  };

  document.addEventListener('click', (e) => {
    if (!pickingSlot) return;
    if (panel.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();

    slotCoord = { x: Math.round(e.clientX), y: Math.round(e.clientY) };
    slotCoordEl.textContent = `(${slotCoord.x}, ${slotCoord.y})`;
    setStatus(`✅ 已設定賭博商品格座標 (${slotCoord.x}, ${slotCoord.y})`, '#58d68d');
    pickingSlot = false;
  }, true);

  document.getElementById('gh-open-gamble').onclick = () => {
    const g = window.d2Game;
    if (g && typeof g.openCampTrade === 'function') {
      g.openCampTrade('gamble', true);
      setStatus('🌐 已遠端開啟基德賭博介面', '#58d68d');
    } else {
      setStatus('❌ 找不到 openCampTrade，請確認已進入遊戲', '#ff6b6b');
    }
  };

  function fireClickAt(x, y, shiftKey = false) {
    killBetMasks();
    const el = document.elementFromPoint(x, y) || document.body;
    const opts = {
      bubbles: true, cancelable: true, view: window,
      clientX: x, clientY: y, button: 0, buttons: 1, shiftKey
    };
    el.dispatchEvent(new PointerEvent('pointerdown', opts));
    el.dispatchEvent(new MouseEvent('mousedown', opts));
    el.dispatchEvent(new PointerEvent('pointerup', opts));
    el.dispatchEvent(new MouseEvent('mouseup', opts));
    el.dispatchEvent(new MouseEvent('click', opts));
    killBetMasks();
  }

  function stopBot(reason, color = '#ff6b6b') {
    running = false;
    if (timer) clearTimeout(timer);
    startBtn.disabled = false;
    stopBtn.disabled = true;
    setStatus(reason, color);
  }

  document.getElementById('gh-close').onclick = () => {
    stopBot('已關閉');
    maskObserver.disconnect();
    clearInterval(maskInterval);
    panel.remove();
  };

  const getTargetRarities = () => {
    const list = [];
    if (document.getElementById('gh-r-unique').checked) list.push('unique');
    if (document.getElementById('gh-r-set').checked) list.push('set');
    if (document.getElementById('gh-r-rare').checked) list.push('rare');
    if (document.getElementById('gh-r-magic').checked) list.push('magic');
    return list;
  };

  function getModValue(m) {
    const raw = m?.value ?? m?.val ?? m?.amount ?? 0;
    const num = Number(raw);
    return Number.isFinite(num) ? num : 0;
  }

  function isResistMod(m) {
    const stat = String(m?.stat || m?.key || m?.code || m?.name || '').toLowerCase();
    const desc = String(m?.desc || m?.label || m?.text || '').toLowerCase();
    const byStat =
      /resist|resall|allres|fireres|coldres|lightres|lightningres|poisonres/.test(stat);
    const byDesc =
      /抗性|全抗|火抗|冰抗|電抗|毒抗|resist/.test(desc);
    return byStat || byDesc;
  }

  function checkModMatch(modsArray, selectedMod, useMinLv, minSkillLevel) {
    if (!Array.isArray(modsArray) || !modsArray.length) return false;

    if (selectedMod === 'all_skills') {
      return modsArray.some(m => {
        const stat = String(m?.stat || '').toLowerCase();
        const desc = String(m?.desc || m?.label || m?.name || m?.text || '').toLowerCase();
        const isAnySkill =
          /skill|allskills|classskills|skilltab|技能|標槍|弓|法術|召喚|戰鬥|光環|戰吼|陷阱|圖騰|元素|暗影|武藝/.test(stat) ||
          /技能|skill/.test(desc);
        if (!isAnySkill) return false;
        if (!useMinLv) return true;
        return getModValue(m) >= minSkillLevel;
      });
    }

    if (selectedMod === 'all_resists') {
      const matched = modsArray.some(m => {
        if (!isResistMod(m)) return false;
        if (!useMinLv) return getModValue(m) > 0 || true;
        return getModValue(m) >= minSkillLevel;
      });
      if (matched) return true;

      // 備援：若四抗分開存且皆 > 0，視為具備全抗
      const pickMax = (re) => {
        let best = 0;
        for (const m of modsArray) {
          const s = String(m?.stat || m?.key || m?.code || '').toLowerCase();
          if (re.test(s)) best = Math.max(best, getModValue(m));
        }
        return best;
      };
      const f = pickMax(/fireresist|fire_resist/);
      const c = pickMax(/coldresist|cold_resist/);
      const l = pickMax(/lightresist|lightningresist|light_resist|lightning_resist/);
      const p = pickMax(/poisonresist|poison_resist/);
      if (f > 0 && c > 0 && l > 0 && p > 0) {
        if (!useMinLv) return true;
        return Math.min(f, c, l, p) >= minSkillLevel;
      }
      return false;
    }

    const targetStat = selectedMod.trim().toLowerCase();
    return modsArray.some(m => {
      const statMatch = String(m?.stat || '').toLowerCase() === targetStat;
      if (!statMatch) return false;
      if (!useMinLv) return true;
      return getModValue(m) >= minSkillLevel;
    });
  }

  function removeUnwantedItem(g, cls, newItem) {
    if (!g || !newItem) return false;
    const inv = g.save?.inventoryByClass?.[cls];
    if (!Array.isArray(inv)) return false;
    const idx = inv.findIndex(it => it && it.id === newItem.id);
    if (idx !== -1) {
      inv.splice(idx, 1);
      try {
        g.refreshGear?.();
        g.render?.();
      } catch (e) {}
      return true;
    }
    return false;
  }

  const step = () => {
    if (!running) return;
    killBetMasks();

    if (!slotCoord) {
      return stopBot('⚠️ 請先按「抓商品格」設定賭博商品座標！', '#f39c12');
    }

    const g = window.d2Game || null;
    const cls = g?.kit?.id || g?.save?.class || localStorage.getItem('d2-survivors/class/v1') || 'amazon';
    const invList = g?.save?.inventoryByClass?.[cls] || [];

    if (invList.length >= 32) {
      playBeep();
      return stopBot('🎒 背包已滿 (≥ 32 格)！已自動停機', '#00ff88');
    }

    const targetRarities = getTargetRarities();
    if (!targetRarities.length) {
      return stopBot('⚠️ 請至少勾選一種目標品級！');
    }

    const delay = Math.max(150, Number(document.getElementById('gh-delay').value) || 260);
    const beforeIds = new Set(invList.map(it => it && it.id).filter(Boolean));

    setStatus(`🎲 點擊商品格 (${slotCoord.x}, ${slotCoord.y})...`, '#e6d5b8');
    fireClickAt(slotCoord.x, slotCoord.y, false);
    rollCount++;
    countEl.textContent = rollCount;

    timer = setTimeout(() => {
      if (!running) return;
      killBetMasks();

      const afterInv = g?.save?.inventoryByClass?.[cls] || [];
      const newItem =
        (g?.gambled && !beforeIds.has(g.gambled.id))
          ? g.gambled
          : afterInv.find(it => it && !beforeIds.has(it.id));

      if (!newItem) {
        timer = setTimeout(step, delay);
        return;
      }

      const selectedMod = modSelectEl.value;
      const useMinLv = useMinLvEl.checked;
      const minSkillLevel = Number(minSkillLvEl.value) || 1;

      const itemRarity = String(newItem.rarity || '').toLowerCase();
      const isRarityMatch = targetRarities.includes(itemRarity);
      const modsArray = Array.isArray(newItem.mods) ? newItem.mods : [];
      const isModMatch = checkModMatch(modsArray, selectedMod, useMinLv, minSkillLevel);

      if (isRarityMatch && isModMatch) {
        hitCount++;
        hitsEl.textContent = hitCount;
        playBeep();
        setStatus(`✨ 命中保留！[${itemRarity.toUpperCase()}] ${newItem.name || newItem.base}`, '#00ff88');
        timer = setTimeout(step, delay);
        return;
      }

      removeUnwantedItem(g, cls, newItem);
      timer = setTimeout(step, delay);
    }, delay);
  };

  startBtn.onclick = () => {
    if (running) return;
    killBetMasks();
    running = true;
    startBtn.disabled = true;
    stopBtn.disabled = false;
    step();
  };

  stopBtn.onclick = () => stopBot('手動停止', '#f0c060');

  killBetMasks();
})();
