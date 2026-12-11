(function () {
    if (document.getElementById('ds-temper-helper')) {
        document.getElementById('ds-temper-helper').remove();
    }

    async function sendTelegramNotice(message) {
        const token = localStorage.getItem('ds_tg_token') || '9021881742:AAGgYEyHQ3PCVmCKkeED7622ecM88KMFH3U';
        const chatId = localStorage.getItem('ds_tg_chatid') || '1658876455';
        if (!token || !chatId) return;
        try {
            await fetch(`https://api.telegram.org/bot${token}/sendMessage?chat_id=${chatId}&text=${encodeURIComponent(message)}`);
        } catch (e) {}
    }

    window.__dsPacketLog = window.__dsPacketLog || [];
    window.__dsLatestForgeT = {};
    window.__dsResetCount = window.__dsResetCount || 0;
    window.__dsReconnectCount = window.__dsReconnectCount || 0;

    let hitMap = {};
    let totalTriesCount = 0;

    const PROBE_INTERVAL_MS = 60000;
    const PROBE_WAIT_PACKET_MS = 4500;
    const PROBE_ALERT_EVERY_COUNT = 5;

    let netState = {
        isDisconnected: false,
        initialAlertSent: false,
        retryFailCount: 0,
        lastActivityTime: Date.now(),
        probeTimer: null,
        probeInFlight: false
    };

    const savedDelaySec = parseFloat(localStorage.getItem('ds_forge_delay_sec'));
    const savedEarlyClear3 = localStorage.getItem('ds_early_clear_3');
    let state = {
        running: false,
        delaySec: (!isNaN(savedDelaySec) && savedDelaySec >= 0) ? savedDelaySec : 1,
        earlyClear3: savedEarlyClear3 === null ? true : savedEarlyClear3 === 'true',
        tgToken: localStorage.getItem('ds_tg_token') || '9021881742:AAGgYEyHQ3PCVmCKkeED7622ecM88KMFH3U',
        tgChatId: localStorage.getItem('ds_tg_chatid') || '1658876455'
    };

    function getDelayMs() {
        const el = document.getElementById('ds-delay-sec');
        const raw = el ? parseFloat(el.value) : state.delaySec;
        const sec = (!isNaN(raw) && raw >= 0) ? raw : 1;
        state.delaySec = sec;
        return Math.round(sec * 1000);
    }

    function isEarlyClear3Enabled() {
        const el = document.getElementById('ds-early-clear-3');
        return el ? el.checked : state.earlyClear3;
    }

    function getGameInstance() {
        const g = window.d2Game;
        if (!g) {
            const statusEl = document.getElementById('ds-status');
            if (statusEl) {
                statusEl.innerText = '❌ 找不到 window.d2Game，請確認已進入遊戲！';
                statusEl.style.color = '#e74c3c';
            }
            return null;
        }
        return g;
    }

    function isForgeOpened(expectedMode = null) {
        const g = window.d2Game;
        if (!g) return false;
        const panelEl = g.hud?.storePanel;
        if (!panelEl) return false;
        const style = window.getComputedStyle(panelEl);
        const r = panelEl.getBoundingClientRect();
        const visible = style.display !== 'none' && style.visibility !== 'hidden' && r.width > 1 && r.height > 1;
        if (!visible) return false;
        if (expectedMode && g.forgeMode && g.forgeMode !== expectedMode) return false;
        return true;
    }

    function openForge(mode) {
        const g = getGameInstance();
        if (!g) return false;

        if (isForgeOpened(mode)) {
            return true;
        }

        if (g.trade) {
            closeForge();
        }

        g.forgeMode = mode;
        g.openTown({
            cls: g.kit.id,
            upgrades: false,
            startOn: 'forge',
            only: 'forge',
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

    function closeForge() {
        const g = window.d2Game;
        if (!g) return false;

        if (g.hud?.charClose && g.hud.charClose.onclick) {
            g.hud.charClose.click();
            return true;
        }

        g.hud?.endTrade();
        g.hud?.character?.classList.add('hidden');
        if (g.trade?.back) g.trade.back();
        g.trade = null;
        return true;
    }

    async function waitForgeBusyClear(timeoutMs = 15000) {
        const g = getGameInstance();
        if (!g) return false;
        const start = Date.now();
        while (g.forgeBusy && Date.now() - start < timeoutMs) {
            await new Promise(r => setTimeout(r, 60));
        }
        return !g.forgeBusy;
    }

    async function confirmForge(timeoutMs = 15000) {
        const g = getGameInstance();
        if (!g) return false;

        if (g.forgeBusy) {
            const cleared = await waitForgeBusyClear(timeoutMs);
            if (!cleared) return false;
        }

        const uiCheckBtn = document.getElementById('ds-confirm-forge-btn');
        const origText = uiCheckBtn ? uiCheckBtn.textContent : '打勾';

        const setUiBusyState = (busy) => {
            if (!uiCheckBtn) return;
            if (busy) {
                uiCheckBtn.disabled = true;
                uiCheckBtn.textContent = '合成中...';
                uiCheckBtn.style.opacity = '0.65';
                uiCheckBtn.style.cursor = 'not-allowed';
            } else {
                uiCheckBtn.disabled = false;
                uiCheckBtn.textContent = origText || '打勾';
                uiCheckBtn.style.opacity = '1';
                uiCheckBtn.style.cursor = 'pointer';
            }
        };

        const btns = g?.hud?.storePanel?.querySelectorAll('button');
        const gameCheckBtn = btns?.[0];
        if (!gameCheckBtn || gameCheckBtn.disabled) {
            console.warn('⚠️ 找不到可用的打勾按鈕或目前處於停用狀態');
            return false;
        }

        setUiBusyState(true);
        try {
            gameCheckBtn.click();

            const startTime = Date.now();
            while (!g.forgeBusy && Date.now() - startTime < 1500) {
                await new Promise(r => setTimeout(r, 30));
            }

            while (g.forgeBusy && Date.now() - startTime < timeoutMs) {
                await new Promise(r => setTimeout(r, 60));
            }

            return !g.forgeBusy;
        } finally {
            setUiBusyState(false);
        }
    }

    function getEssenceInfo() {
        const forgeCanvases = [...document.querySelectorAll('.forge-text canvas.d2-text')];
        const allCanvases = forgeCanvases.length ? forgeCanvases : [...document.querySelectorAll('canvas.d2-text')];

        const matchedCanvas = [...allCanvases].reverse().find((el) => {
            const cleanedText = String(el.text || el.textContent || '').replace(/\s+/g, '');
            return /精[萃華]/i.test(cleanedText) && /[\d,]+/.test(cleanedText);
        });

        const rawText = matchedCanvas ? String(matchedCanvas.text || matchedCanvas.textContent || '').trim() : '';
        const cleaned = rawText.replace(/\s+/g, '');
        const match = cleaned.match(/精[萃華][^0-9]*([\d,]+)/i) || cleaned.match(/[：:]*([\d,]+)$/);
        const count = match ? Number(match[1].replace(/,/g, '')) : null;
        return { rawText, count: Number.isFinite(count) ? count : null };
    }

    function syncEssenceDisplay() {
        const essenceInput = document.getElementById('ds-essence-count');
        const detectEl = document.getElementById('ds-essence-detected');
        const info = getEssenceInfo();

        if (info.count !== null) {
            if (essenceInput) essenceInput.value = info.count;
            if (detectEl) {
                detectEl.textContent = `畫面偵測：${info.count}${info.rawText ? `（${info.rawText}）` : ''}`;
                detectEl.style.color = '#58d68d';
            }
            return info.count;
        }

        const fallback = essenceInput ? (parseInt(essenceInput.value, 10) || 0) : 0;
        if (detectEl) {
            detectEl.textContent = `畫面未偵測到，使用輸入值：${fallback}`;
            detectEl.style.color = '#e09f3e';
        }
        return fallback;
    }

    // 讀取畫面提示（包含「已提升」與「精煉失敗/淬鍊失敗」）
    function getForgeOutcomeNotice() {
        const helper = document.getElementById('ds-temper-helper');
        const forgeCanvases = [...document.querySelectorAll('.forge-text canvas.d2-text')];
        const canvases = (forgeCanvases.length ? forgeCanvases : [...document.querySelectorAll('canvas.d2-text')]).filter(
            (el) => !helper || !helper.contains(el)
        );
        const matchedCanvas = [...canvases].reverse().find((el) => {
            const t = String(el.text || el.textContent || '').replace(/\s+/g, '');
            return /已提升|Raised|精煉失敗|淬鍊失敗|Failed|Missed/i.test(t);
        });
        if (matchedCanvas) {
            return String(matchedCanvas.text || matchedCanvas.textContent || '').trim();
        }
        const els = [...document.querySelectorAll('*')].filter(
            (el) => el.children.length === 0 && (!helper || !helper.contains(el)) && /已提升|Raised|精煉失敗|淬鍊失敗|Failed|Missed/i.test(el.textContent)
        );
        return els.length ? els[els.length - 1].textContent.trim() : '';
    }

    function isFailureNotice(noticeText) {
        const cleaned = String(noticeText || '').replace(/\s+/g, '');
        return /精煉失敗|淬鍊失敗|Failed|Missed/i.test(cleaned);
    }

    function getAnvilInfo() {
        const g = window.d2Game;
        const cls = g?.kit?.id;
        const pools = [
            ...Object.values(g?.save?.inventoryByClass?.[cls] || {}),
            ...Object.values(g?.save?.equippedByClass?.[cls] || {}),
            ...(Array.isArray(g?.save?.stashTabs) ? g.save.stashTabs.flatMap((t) => t?.items || t || []) : [])
        ].flat();
        const item = pools.find((x) => x && typeof x === 'object' && x.id === g?.anvil);
        return {
            anvilId: g?.anvil,
            forgeMode: g?.forgeMode,
            item,
            forgeData: item?.forge || null
        };
    }

    // 計算裝備目前實際有效強化次數（失敗不會增加此數字）
    function getEffectiveForgeCount(anvilInfo) {
        const fd = anvilInfo?.forgeData;
        if (!fd || typeof fd !== 'object') return null;
        if (typeof fd.count === 'number') return fd.count;
        if (fd.t && typeof fd.t === 'object') {
            return Object.values(fd.t).reduce((sum, v) => sum + (parseInt(v, 10) || 0), 0);
        }
        if (Array.isArray(fd.lines)) return fd.lines.length;
        if (Array.isArray(fd.rolls)) return fd.rolls.length;
        return null;
    }

    function parseKeywords(rawStr) {
        return String(rawStr || '')
            .split(/[,，\n]+/)
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
    }

    function detectMatchedKeyword(noticeText, anvilInfo, keys) {
        if (!keys.length) return '';
        const noticeLower = String(noticeText || '').toLowerCase();
        const itemStr = anvilInfo?.item ? JSON.stringify(anvilInfo.item).toLowerCase() : '';
        const forgeStr = anvilInfo?.forgeData ? JSON.stringify(anvilInfo.forgeData).toLowerCase() : '';

        for (const k of keys) {
            if ((noticeLower && noticeLower.includes(k)) || (forgeStr && forgeStr.includes(k)) || (itemStr && itemStr.includes(k))) {
                return k;
            }
        }
        return '';
    }

    function getModeConfig() {
        const mode = document.getElementById('ds-mode-select')?.value || '1';
        if (mode === '2') {
            const keys = parseKeywords(document.getElementById('ds-pool-keywords')?.value || '');
            const targetHits = Math.max(1, parseInt(document.getElementById('ds-pool-target-hits')?.value, 10) || 1);
            return { mode: '2', keys, targetHits };
        }
        const singleKey = (document.getElementById('ds-single-keyword')?.value || '').trim().toLowerCase();
        const keys = singleKey ? [singleKey] : [];
        const targetHits = Math.max(1, parseInt(document.getElementById('ds-single-target-hits')?.value, 10) || 1);
        return { mode: '1', keys, targetHits };
    }

    function refreshProgressAndMatchUI(matchedKey = '', notice = '', isFailed = false) {
        const cfg = getModeConfig();
        const progressEl = document.getElementById('ds-progress');
        const matchedEl = document.getElementById('ds-matched');
        const statsFooterEl = document.getElementById('ds-stats-footer');

        if (progressEl) {
            if (cfg.mode === '2') {
                const summary = cfg.keys.length
                    ? cfg.keys.map((k) => `${k}:${hitMap[k] || 0}/${cfg.targetHits}`).join(' | ')
                    : '未設定詞條';
                progressEl.textContent = `有效淬煉次數：${totalTriesCount}/10 | 個別命中：${summary}`;
            } else {
                const k = cfg.keys[0] || '無';
                const c = cfg.keys[0] ? (hitMap[cfg.keys[0]] || 0) : 0;
                progressEl.textContent = `有效淬煉次數：${totalTriesCount}/10 | 目標(${k})命中：${c}/${cfg.targetHits}次`;
            }
        }

        if (matchedEl) {
            if (isFailed) {
                matchedEl.textContent = `匹配詞條：⚠️ 淬鍊失敗，不計入有效次數 (${notice || '精煉失敗'})`;
                matchedEl.style.color = '#f39c12';
            } else if (matchedKey) {
                matchedEl.textContent = `匹配詞條：🎉 命中 (${matchedKey})！${notice ? ` [${notice}]` : ''}`;
                matchedEl.style.color = '#58d68d';
            } else if (notice) {
                matchedEl.textContent = `匹配詞條：未中指定目標 (${notice})`;
                matchedEl.style.color = '#e59866';
            } else {
                matchedEl.textContent = '匹配詞條：無';
                matchedEl.style.color = '#5dade2';
            }
        }

        if (statsFooterEl) {
            statsFooterEl.textContent = `重置輪數 : ${window.__dsResetCount} | 斷線重啟次數 : ${window.__dsReconnectCount}`;
        }
    }

    function stopPassiveProbeLoop() {
        if (netState.probeTimer) {
            clearInterval(netState.probeTimer);
            netState.probeTimer = null;
        }
        netState.probeInFlight = false;
    }

    function hasServerDisconnectSignal(jsonObj, rawStr, httpStatus) {
        if (typeof httpStatus === 'number' && (httpStatus === 0 || httpStatus >= 500 || httpStatus === 408 || httpStatus === 429)) {
            return true;
        }
        if (jsonObj && (jsonObj.disconnected === true || jsonObj.overload === true)) {
            return true;
        }
        if (rawStr) {
            const lower = rawStr.toLowerCase();
            const strictKeywords = [
                'overload', 'overloaded', 'connection lost', 'server busy',
                '伺服器過載', '連線中斷', '無法連接', '伺服器忙碌'
            ];
            if (strictKeywords.some(k => lower.includes(k))) {
                return true;
            }
        }
        return false;
    }

    function applyAndResetManualCalibrationCounts() {
        const hits1El = document.getElementById('ds-sync-hits1');
        const hits2El = document.getElementById('ds-sync-hits2');
        const totalEl = document.getElementById('ds-sync-total');

        const s1 = Math.max(0, parseInt(hits1El ? hits1El.value : 0) || 0);
        const s2 = Math.max(0, parseInt(hits2El ? hits2El.value : 0) || 0);
        const stotal = Math.max(0, parseInt(totalEl ? totalEl.value : 0) || 0);

        const cfg = getModeConfig();
        hitMap = {};
        if (cfg.keys[0] && s1 > 0) hitMap[cfg.keys[0]] = s1;
        if (cfg.keys[1] && s2 > 0) hitMap[cfg.keys[1]] = s2;
        else if (s2 > 0) hitMap['_extra'] = s2;

        totalTriesCount = Math.max(stotal, s1 + s2);

        if (hits1El) hits1El.value = 0;
        if (hits2El) hits2El.value = 0;
        if (totalEl) totalEl.value = 0;

        refreshProgressAndMatchUI('', '斷線校正同步', false);
    }

    function triggerDisconnectResume() {
        const curEss = syncEssenceDisplay();
        if (curEss <= 0) {
            document.getElementById('ds-status').innerText = '❌ 恐懼精華不可為 0！';
            return false;
        }
        applyAndResetManualCalibrationCounts();
        stopPassiveProbeLoop();
        netState.isDisconnected = false;
        netState.initialAlertSent = false;
        netState.retryFailCount = 0;
        netState.lastActivityTime = Date.now();
        window.__dsReconnectCount++;
        document.getElementById('ds-status').innerText = '🔄 已套用自定義次數並清零輸入框，接續淬煉中...';
        if (!state.running) {
            state.running = true;
            runLoop();
        }
        return true;
    }

    async function runRealClickReconnectCheckOnce() {
        if (!netState.isDisconnected || netState.probeInFlight) return;
        if (!isForgeOpened('temper')) {
            openForge('temper');
            await new Promise(r => setTimeout(r, 400));
        }

        const currentEssence = syncEssenceDisplay();
        if (currentEssence <= 0) {
            state.running = false;
            stopPassiveProbeLoop();
            const statusEl = document.getElementById('ds-status');
            if (statusEl) statusEl.innerText = '❌ 恐懼精華已歸零，無法執行重連打勾檢測！';
            await sendTelegramNotice('⚠️ V48自動淬鍊助手警示：恐懼精華已耗盡歸零，停止重連檢測！');
            return;
        }

        netState.probeInFlight = true;
        netState.retryFailCount++;
        const attemptNum = netState.retryFailCount;

        const statusEl = document.getElementById('ds-status');
        if (statusEl) {
            statusEl.innerText = `🔁 離線重連檢測 (第 ${attemptNum} 次)：呼叫打勾確認中...`;
            statusEl.style.color = '#e09f3e';
        }

        const ok = await confirmForge();
        syncEssenceDisplay();
        netState.probeInFlight = false;

        if (ok && netState.isDisconnected) {
            stopPassiveProbeLoop();
            netState.isDisconnected = false;
            netState.initialAlertSent = false;
            netState.retryFailCount = 0;
            netState.lastActivityTime = Date.now();
            window.__dsReconnectCount++;
            refreshProgressAndMatchUI('', '重連打勾確認成功', false);
            await sendTelegramNotice('✅ V48自動淬鍊助手通知：重連打勾已成功，準備自動接續淬煉！');
            triggerDisconnectResume();
            return;
        }

        if (statusEl) {
            statusEl.innerText = `⚠️ 尚未恢復連線 (已累計 ${attemptNum} 次，每 1 分鐘再測)`;
            statusEl.style.color = '#e74c3c';
        }

        if (attemptNum % PROBE_ALERT_EVERY_COUNT === 0) {
            await sendTelegramNotice(`⚠️ V48自動淬鍊助手警告：連線異常已累計 ${attemptNum} 次（約 ${attemptNum} 分鐘），呼叫打勾仍未恢復。`);
        }
    }

    function startPassiveProbeLoop() {
        if (netState.probeTimer) return;
        netState.probeTimer = setInterval(() => {
            runRealClickReconnectCheckOnce();
        }, PROBE_INTERVAL_MS);
    }

    async function markConnectionLost(reasonText = '') {
        const wasAlreadyDisconnected = netState.isDisconnected;
        netState.isDisconnected = true;
        if (!wasAlreadyDisconnected) {
            netState.retryFailCount = 0;
        }
        if (!netState.initialAlertSent) {
            netState.initialAlertSent = true;
            await sendTelegramNotice('⚠️ V48自動淬鍊助手警告：網路連線異常，無法連接伺服器！');
        }
        startPassiveProbeLoop();
        const statusEl = document.getElementById('ds-status');
        if (statusEl) {
            statusEl.innerText = `⚠️ 網路連線異常${reasonText ? ` (${reasonText})` : ''}，每 1 分鐘打勾檢測中`;
            statusEl.style.color = '#e74c3c';
        }
    }

    const analyzeData = (data, httpStatus = 200) => {
        try {
            let rawStr = (typeof data === 'string') ? data : JSON.stringify(data);
            let jsonObj = null;
            if (typeof data === 'string') {
                try { jsonObj = JSON.parse(data); } catch (e) {}
            } else {
                jsonObj = data;
            }

            if (hasServerDisconnectSignal(jsonObj, rawStr, httpStatus)) {
                markConnectionLost(httpStatus ? `HTTP ${httpStatus}` : '伺服器提示');
            } else {
                netState.lastActivityTime = Date.now();
            }
        } catch (e) {}
    };

    if (!window.__dsXhrHooked) {
        window.__dsXhrHooked = true;
        const origOpen = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function (method, url) { this._url = url; return origOpen.apply(this, arguments); };
        const origSend = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.send = function (body) {
            const url = this._url || '';
            if (!url.match(/\.(png|jpg|jpeg|mp3|ogg|wav|wasm|js|css)$/i)) {
                this.addEventListener('load', function () {
                    try {
                        analyzeData(this.responseText || '', this.status);
                    } catch (e) {}
                });
                this.addEventListener('error', function () {
                    markConnectionLost('XHR 錯誤');
                });
                this.addEventListener('timeout', function () {
                    markConnectionLost('XHR 逾時');
                });
            }
            return origSend.apply(this, arguments);
        };
    }

    if (!window.__dsFetchHooked) {
        window.__dsFetchHooked = true;
        const origFetch = window.fetch;
        window.fetch = async function (resource, init) {
            const url = (typeof resource === 'string') ? resource : (resource && resource.url ? resource.url : '');
            try {
                const response = await origFetch.apply(this, arguments);
                if (url && !url.match(/\.(png|jpg|jpeg|mp3|ogg|wav|wasm|js|css)$/i)) {
                    const clone = response.clone();
                    clone.text().then(text => analyzeData(text, response.status)).catch(() => {
                        if (!response.ok && (response.status >= 500 || response.status === 408 || response.status === 429)) {
                            markConnectionLost(`HTTP ${response.status}`);
                        }
                    });
                } else if (!response.ok && (response.status >= 500 || response.status === 408 || response.status === 429)) {
                    markConnectionLost(`HTTP ${response.status}`);
                }
                return response;
            } catch (err) {
                await markConnectionLost('網路請求失敗');
                throw err;
            }
        };
    }

    const panel = document.createElement('div');
    panel.id = 'ds-temper-helper';
    panel.style.cssText = `
        position: fixed; top: 10px; left: 10px; width: 350px;
        background: rgba(24, 18, 12, 0.98); border: 1px solid #9c7640;
        border-radius: 6px; color: #e6d5b8; font-family: "Microsoft JhengHei", sans-serif;
        font-size: 12px; z-index: 2147483647; box-shadow: 0 4px 20px rgba(0,0,0,0.9);
        user-select: none; filter: none !important; opacity: 1 !important;
        isolation: isolate; pointer-events: auto;
    `;

    panel.innerHTML = `
        <div id="ds-header" style="padding: 6px 10px; background: #261b10; border-bottom: 1px solid #4a351d; display: flex; justify-content: space-between; align-items: center; cursor: move; border-radius: 6px 6px 0 0;">
            <span id="ds-title-text" style="font-weight: bold; color: #f0c065; font-size: 13px;">⚒️ V48自動淬鍊助手</span>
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
                <button id="ds-open-clean-btn" style="flex: 1; padding: 5px 8px; background: #2b6cb0; border: 1px solid #63b3ed; color: #fff; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 12px;">
                    清除
                </button>
                <button id="ds-confirm-forge-btn" style="flex: 1; padding: 5px 8px; background: #234e38; border: 1px solid #38a169; color: #c6f6d5; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 12px;">
                    打勾
                </button>
            </div>
            <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
                <label style="color: #f0c065; font-weight: bold;">⚙️ 判斷模式：</label>
                <select id="ds-mode-select" style="background: #120d08; border: 1px solid #4a351d; color: #f0c065; padding: 2px 4px; border-radius: 3px; font-size: 12px;">
                    <option value="1">模式一 : 單一詞條</option>
                    <option value="2">模式二 : 多數詞條個別判斷命中</option>
                </select>
            </div>
            <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; align-items: center; gap: 6px;">
                <input id="ds-early-clear-3" type="checkbox" ${state.earlyClear3 ? 'checked' : ''} style="cursor: pointer; accent-color: #f0c065; width: 14px; height: 14px;">
                <label for="ds-early-clear-3" style="color: #fbd38d; cursor: pointer; font-size: 12px;">前 3 次未命中自定義詞條直接執行清除詞條</label>
            </div>
            <div id="ds-mode1-box" style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; flex-direction: column; gap: 4px;">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                    <label style="color: #f0c065;">🎯 目標詞條關鍵詞：</label>
                    <div style="display: flex; align-items: center; gap: 4px;">
                        <input id="ds-single-keyword" type="text" placeholder="例: 技能" style="width: 110px; background: #120d08; border: 1px solid #4a351d; color: #fff; padding: 2px 5px; border-radius: 3px;">
                        <input id="ds-single-target-hits" type="number" value="2" min="1" max="10" title="目標命中次數" style="width: 36px; background: #120d08; border: 1px solid #4a351d; color: #fff; text-align: center;">
                    </div>
                </div>
            </div>
            <div id="ds-mode2-box" style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: none; flex-direction: column; gap: 4px;">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                    <label style="color: #f0c065;">🎯 目標詞條關鍵詞：</label>
                    <input id="ds-pool-keywords" type="text" placeholder="例: 技能, 抗性, 吸血" style="width: 155px; background: #120d08; border: 1px solid #4a351d; color: #fff; padding: 2px 5px; border-radius: 3px;">
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <label style="color: #f0c065;">🎯 各詞條目標命中次數：</label>
                    <input id="ds-pool-target-hits" type="number" value="2" min="1" max="10" style="width: 45px; background: #120d08; border: 1px solid #4a351d; color: #fff; text-align: center;">
                </div>
            </div>
            <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; flex-direction: column; gap: 4px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <label style="color: #f0c065;">💎 恐懼精華數量（歸零停止）：</label>
                    <input id="ds-essence-count" type="number" value="30" min="0" max="999999" style="width: 65px; background: #120d08; border: 1px solid #4a351d; color: #58d68d; font-weight: bold; text-align: center;">
                </div>
                <div id="ds-essence-detected" style="font-size: 11px; color: #fbd38d;">畫面偵測：初始化中...</div>
            </div>
            <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
                <label style="color: #f0c065;">⏱️ 打勾後延遲秒數：</label>
                <div style="display: flex; align-items: center; gap: 4px;">
                    <input id="ds-delay-sec" type="number" value="${state.delaySec}" min="0" max="60" step="0.1" style="width: 55px; background: #120d08; border: 1px solid #4a351d; color: #8ed0ff; font-weight: bold; text-align: center;">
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
            <div style="background: #1c140c; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; font-size: 11px; display: flex; flex-direction: column; gap: 4px;">
                <div style="color: #5dade2;">🔧 斷線後手動進度校正</div>
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 4px;">
                    <span>目標1: <input id="ds-sync-hits1" type="number" value="0" min="0" max="10" style="width: 34px; background: #120d08; border: 1px solid #4a351d; color: #fff; text-align: center;"></span>
                    <span>目標2: <input id="ds-sync-hits2" type="number" value="0" min="0" max="10" style="width: 34px; background: #120d08; border: 1px solid #4a351d; color: #fff; text-align: center;"></span>
                    <span>已淬煉: <input id="ds-sync-total" type="number" value="0" min="0" max="10" style="width: 34px; background: #120d08; border: 1px solid #4a351d; color: #fff; text-align: center;"></span>
                </div>
                <button id="ds-disconnect-resume-btn" style="width: 100%; padding: 4px; background: #1e3547; border: 1px solid #4a82ad; color: #8ed0ff; border-radius: 3px; cursor: pointer; font-weight: bold; font-size: 11px;">
                    🔄 斷線繼續淬煉
                </button>
            </div>
            <div style="background: #140e09; border: 1px solid #3d2b16; padding: 5px 8px; border-radius: 4px; font-size: 11px; line-height: 1.4;">
                <div id="ds-status" style="color: #e09f3e;">狀態：待機中 (V48)</div>
                <div id="ds-progress">有效淬煉次數：0/10 | 目標(無)命中：0/2次</div>
                <div id="ds-matched" style="color: #5dade2;">匹配詞條：無</div>
                <div id="ds-stats-footer" style="color: #e09f3e; margin-top: 3px; border-top: 1px dashed #3d2b16; padding-top: 2px;">重置輪數 : 0 | 斷線重啟次數 : 0</div>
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
            panel.style.width = '200px';
            titleText.innerText = '⚒️ V48 (已收納)';
        } else {
            bodyContent.style.display = 'flex';
            minBtn.innerText = '➖';
            panel.style.width = '350px';
            titleText.innerText = '⚒️ V48自動淬鍊助手';
        }
    };

    document.getElementById('ds-open-temper-btn').onclick = () => {
        openForge('temper');
        setTimeout(() => syncEssenceDisplay(), 250);
    };

    document.getElementById('ds-open-clean-btn').onclick = () => {
        openForge('clean');
        setTimeout(() => syncEssenceDisplay(), 250);
    };

    document.getElementById('ds-confirm-forge-btn').onclick = async () => {
        await confirmForge();
        syncEssenceDisplay();
    };

    document.getElementById('ds-mode-select').onchange = (e) => {
        document.getElementById('ds-mode1-box').style.display = e.target.value === '1' ? 'flex' : 'none';
        document.getElementById('ds-mode2-box').style.display = e.target.value === '2' ? 'flex' : 'none';
        refreshProgressAndMatchUI();
    };

    document.getElementById('ds-early-clear-3').onchange = (e) => {
        state.earlyClear3 = e.target.checked;
        localStorage.setItem('ds_early_clear_3', String(state.earlyClear3));
    };

    document.getElementById('ds-single-keyword').oninput = () => refreshProgressAndMatchUI();
    document.getElementById('ds-single-target-hits').onchange = () => refreshProgressAndMatchUI();
    document.getElementById('ds-pool-keywords').oninput = () => refreshProgressAndMatchUI();
    document.getElementById('ds-pool-target-hits').onchange = () => refreshProgressAndMatchUI();

    document.getElementById('ds-delay-sec').onchange = (e) => {
        const val = parseFloat(e.target.value);
        const sec = (!isNaN(val) && val >= 0) ? val : 1;
        e.target.value = sec;
        state.delaySec = sec;
        localStorage.setItem('ds_forge_delay_sec', String(sec));
    };

    document.getElementById('ds-tg-token').onchange = (e) => localStorage.setItem('ds_tg_token', e.target.value.trim());
    document.getElementById('ds-tg-chatid').onchange = (e) => localStorage.setItem('ds_tg_chatid', e.target.value.trim());

    document.getElementById('ds-disconnect-resume-btn').onclick = () => {
        triggerDisconnectResume();
    };

    document.getElementById('ds-close').onclick = () => {
        state.running = false;
        stopPassiveProbeLoop();
        panel.remove();
    };

    const sleep = async (ms) => {
        const start = Date.now();
        while (Date.now() - start < ms) { if (!state.running) break; await new Promise(r => setTimeout(r, 50)); }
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

    async function executeClearRoutine() {
        window.__dsResetCount = (window.__dsResetCount || 0) + 1;
        const statusEl = document.getElementById('ds-status');
        if (statusEl) {
            statusEl.innerText = `⚠️ 執行清除程序 (第${window.__dsResetCount}輪)`;
            statusEl.style.color = '#e09f3e';
        }

        if (!openForge('clean')) {
            state.running = false;
            return;
        }
        await sleep(500);
        if (!state.running) return;

        if (statusEl) statusEl.innerText = `⚠️ 清除程序：第 1 次打勾中 (第${window.__dsResetCount}輪)...`;
        await confirmForge();
        await waitForgeBusyClear();
        await sleep(250);
        if (!state.running) return;

        if (statusEl) statusEl.innerText = `⚠️ 清除程序：第 2 次打勾中 (第${window.__dsResetCount}輪)...`;
        await confirmForge();
        await waitForgeBusyClear();
        if (!state.running) return;

        syncEssenceDisplay();

        await sleepWithCountdown(getDelayMs(), '清除完成延遲');
        if (!state.running) return;

        hitMap = {};
        totalTriesCount = 0;
        window.__dsLatestForgeT = {};
        refreshProgressAndMatchUI('', '輪數重置', false);

        if (statusEl) {
            statusEl.innerText = '🔄 延遲結束，直接呼叫淬鍊介面繼續...';
            statusEl.style.color = '#58d68d';
        }
        openForge('temper');
        await sleep(400);
    }

    async function runLoop() {
        const btn = document.getElementById('ds-toggle-btn');
        btn.innerText = '⏹ 停止自動淬煉';
        btn.style.background = 'linear-gradient(180deg, #6e2626 0%, #421414 100%)';

        while (state.running) {
            const curEssence = syncEssenceDisplay();
            if (curEssence <= 0) {
                state.running = false;
                const statusEl = document.getElementById('ds-status');
                if (statusEl) {
                    statusEl.innerText = '🛑 恐懼精華已歸零 (0)，自動停止！';
                    statusEl.style.color = '#e74c3c';
                }
                await sendTelegramNotice('⚠️ V48自動淬鍊助手警示：恐懼精華已耗盡歸零 (0)，自動停止！');
                break;
            }

            if (totalTriesCount >= 10) {
                await executeClearRoutine();
                continue;
            }

            if (!isForgeOpened('temper')) {
                document.getElementById('ds-status').innerText = '開啟淬鍊介面中...';
                if (!openForge('temper')) {
                    state.running = false;
                    break;
                }
                await sleep(400);
                if (!state.running) break;
            }

            const beforeAnvil = getAnvilInfo();
            const beforeEffectiveCount = getEffectiveForgeCount(beforeAnvil);

            const statusEl = document.getElementById('ds-status');
            if (statusEl) {
                statusEl.innerText = `執行淬煉中 (第 ${totalTriesCount + 1}/10 次，精華:${curEssence})...`;
                statusEl.style.color = '#e09f3e';
            }

            const ok = await confirmForge();
            if (!ok) {
                state.running = false;
                await markConnectionLost('淬鍊執行逾時或無回應');
                break;
            }

            await sleepWithCountdown(getDelayMs(), '淬鍊後延遲');
            if (!state.running) break;

            syncEssenceDisplay();

            const cfg = getModeConfig();
            const afterAnvil = getAnvilInfo();
            const afterEffectiveCount = getEffectiveForgeCount(afterAnvil);
            const notice = getForgeOutcomeNotice();

            // 判定本次是否淬鍊失敗：優先比對畫面失敗字樣，並以裝備有效強化次數未增加做雙重確認
            const noticeIndicatesFail = isFailureNotice(notice);
            const countUnchanged = (beforeEffectiveCount !== null && afterEffectiveCount !== null && afterEffectiveCount <= beforeEffectiveCount);
            const isTemperFailed = noticeIndicatesFail || countUnchanged;

            if (isTemperFailed) {
                refreshProgressAndMatchUI('', notice || '精煉失敗', true);
                if (statusEl) {
                    statusEl.innerText = `⚠️ 本次淬鍊失敗（不計入有效次數，目前 ${totalTriesCount}/10 次）`;
                    statusEl.style.color = '#f39c12';
                }
                continue;
            }

            // 淬鍊成功才計入有效淬煉次數
            if (afterEffectiveCount !== null && afterEffectiveCount > totalTriesCount) {
                totalTriesCount = Math.min(10, afterEffectiveCount);
            } else {
                totalTriesCount++;
            }

            const matchedKey = detectMatchedKeyword(notice, afterAnvil, cfg.keys);
            if (matchedKey) {
                hitMap[matchedKey] = (hitMap[matchedKey] || 0) + 1;
            }

            refreshProgressAndMatchUI(matchedKey, notice, false);

            // 達成條件判定
            let isComplete = false;
            if (cfg.mode === '2') {
                if (cfg.keys.length > 0 && cfg.keys.some((k) => (hitMap[k] || 0) >= cfg.targetHits)) {
                    isComplete = true;
                }
            } else {
                if (cfg.keys.length > 0 && (hitMap[cfg.keys[0]] || 0) >= cfg.targetHits) {
                    isComplete = true;
                }
            }

            if (isComplete) {
                state.running = false;
                if (statusEl) {
                    statusEl.textContent = `🎉 目標完全達成 (${matchedKey || cfg.keys[0]})！`;
                    statusEl.style.color = '#58d68d';
                }
                await sendTelegramNotice(`🎉 V48自動淬鍊助手捷報：已達成目標命中 (${matchedKey || cfg.keys[0]})！${notice}`);
                break;
            }

            // 可勾選功能：前 3 次有效淬鍊未命中任何自定義詞條時直接執行清除
            const totalTargetHits = cfg.keys.reduce((sum, k) => sum + (hitMap[k] || 0), 0);
            if (isEarlyClear3Enabled() && cfg.keys.length > 0 && totalTriesCount >= 3 && totalTargetHits === 0) {
                if (statusEl) statusEl.innerText = '🛑 前 3 次未命中自定義詞條，直接執行清除...';
                await executeClearRoutine();
                continue;
            }

            // 剩餘有效次數不足止損清除
            const remTries = 10 - totalTriesCount;
            let needMore = false;
            if (cfg.keys.length > 0) {
                if (cfg.mode === '2') {
                    const minNeeded = Math.min(...cfg.keys.map((k) => Math.max(0, cfg.targetHits - (hitMap[k] || 0))));
                    if (remTries < minNeeded) needMore = true;
                } else {
                    const k0 = cfg.keys[0];
                    const needed = Math.max(0, cfg.targetHits - (hitMap[k0] || 0));
                    if (remTries < needed) needMore = true;
                }
            }

            if (needMore) {
                if (statusEl) statusEl.innerText = '🛑 止損觸發：剩餘次數不足，執行清除...';
                await executeClearRoutine();
                continue;
            }
        }

        syncEssenceDisplay();
        btn.innerText = '▶ 開始自動淬煉';
        btn.style.background = 'linear-gradient(180deg, #4a351d 0%, #2e2010 100%)';
    }

    document.getElementById('ds-toggle-btn').onclick = () => {
        if (state.running) {
            state.running = false;
        } else {
            const curEss = syncEssenceDisplay();
            if (curEss <= 0) {
                document.getElementById('ds-status').innerText = '❌ 恐懼精華已為 0，無法啟動！';
                return;
            }
            stopPassiveProbeLoop();
            hitMap = {};
            totalTriesCount = 0;
            window.__dsLatestForgeT = {};
            netState.isDisconnected = false;
            netState.initialAlertSent = false;
            netState.retryFailCount = 0;
            refreshProgressAndMatchUI('', '狀態已歸零', false);
            document.getElementById('ds-status').innerText = '🔄 狀態已重置，準備執行淬煉...';
            state.running = true;
            runLoop();
        }
    };

    syncEssenceDisplay();
    refreshProgressAndMatchUI();
})();
