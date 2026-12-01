(() => {
    if (window.__D2_SPEED_CTRL__) {
        console.log('[變速控制] 面板已存在');
        return;
    }

    const MIN_SPEED = 1.0;
    const MAX_SPEED = 3.0;
    const STEP = 0.25;

    let currentSpeed = 1.5;
    let savedSpeedBefore429 = null;
    let isProtected = false;
    let protectTimer = null;

    // 保留原生 API
    const realPerfNow = performance.now.bind(performance);
    const realDateNow = Date.now.bind(Date);
    const realRAF = window.requestAnimationFrame.bind(window);
    const realSetTimeout = window.setTimeout.bind(window);
    const realSetInterval = window.setInterval.bind(window);
    const realFetch = window.fetch.bind(window);

    let baseRealPerf = realPerfNow();
    let baseVirtPerf = baseRealPerf;

    let baseRealDate = realDateNow();
    let baseVirtDate = baseRealDate;

    const getVirtPerf = () => baseVirtPerf + (realPerfNow() - baseRealPerf) * currentSpeed;
    const getVirtDate = () => Math.floor(baseVirtDate + (realDateNow() - baseRealDate) * currentSpeed);

    function setSpeed(newSpeed, fromProtection = false) {
        const clamped = Math.min(MAX_SPEED, Math.max(MIN_SPEED, Math.round(newSpeed * 100) / 100));

        baseVirtPerf = getVirtPerf();
        baseRealPerf = realPerfNow();

        baseVirtDate = getVirtDate();
        baseRealDate = realDateNow();

        currentSpeed = clamped;

        if (!fromProtection) {
            isProtected = false;
            savedSpeedBefore429 = null;
            if (protectTimer) {
                clearTimeout(protectTimer);
                protectTimer = null;
            }
        }
        updateUI();
    }

    // 1. 劫持畫面與時間軸（不壓縮短延遲計時器，避免吃掉鍵盤/輸入事件）
    performance.now = getVirtPerf;
    Date.now = getVirtDate;

    window.requestAnimationFrame = (callback) => {
        return realRAF((realTimestamp) => {
            const virtTimestamp = baseVirtPerf + (realTimestamp - baseRealPerf) * currentSpeed;
            callback(virtTimestamp);
        });
    };

    // 僅對超過 40ms 的計時器做適度縮放，低於 40ms 保持原生節奏，降低按鍵延遲與漏按
    window.setTimeout = (fn, delay = 0, ...args) => {
        const d = Number(delay) || 0;
        const scaled = d > 40 ? d / currentSpeed : d;
        return realSetTimeout(fn, scaled, ...args);
    };

    window.setInterval = (fn, delay = 0, ...args) => {
        const d = Number(delay) || 0;
        const scaled = d > 40 ? d / currentSpeed : d;
        return realSetInterval(fn, scaled, ...args);
    };

    // 確保實體按鍵不會被面板或非輸入元素攔截，並在按下按鍵時確保焦點回到遊戲畫面
    window.addEventListener('keydown', (e) => {
        const active = document.activeElement;
        if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
            return;
        }
        if (active && active.id && active.id.startsWith('d2-spd')) {
            active.blur();
        }
    }, true);

    // 2. 雲端存檔 429 保護攔截器（強制降至 1.00x）
    function trigger429Protection() {
        if (!isProtected) {
            savedSpeedBefore429 = currentSpeed > 1.0 ? currentSpeed : 1.5;
        }
        isProtected = true;
        setSpeed(1.0, true);
        console.warn('[變速保護] 偵測到 429 限流，已強制降至 1.00x 保護存檔 15 秒');

        if (protectTimer) clearTimeout(protectTimer);
        protectTimer = realSetTimeout(() => {
            isProtected = false;
            const restoreTarget = savedSpeedBefore429 || 1.5;
            savedSpeedBefore429 = null;
            console.log(`[變速保護] 冷卻結束，恢復為 ${restoreTarget.toFixed(2)}x`);
            setSpeed(restoreTarget, false);
        }, 15000);
    }

    window.fetch = async (...args) => {
        const response = await realFetch(...args);
        const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
        if (url.includes('/api/save') && response.status === 429) {
            trigger429Protection();
        }
        return response;
    };

    const origXHROpen = XMLHttpRequest.prototype.open;
    const origXHRSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        this._reqUrl = url || '';
        return origXHROpen.apply(this, [method, url, ...rest]);
    };
    XMLHttpRequest.prototype.send = function(...args) {
        this.addEventListener('load', function() {
            if (this._reqUrl.includes('/api/save') && this.status === 429) {
                trigger429Protection();
            }
        });
        return origXHRSend.apply(this, args);
    };

    // 3. 浮動控制面板
    const panel = document.createElement('div');
    panel.id = 'd2-speed-panel';
    Object.assign(panel.style, {
        position: 'fixed',
        top: '12px',
        left: '260px',
        zIndex: '999999',
        background: 'rgba(20, 20, 24, 0.9)',
        border: '1px solid #8c6d3f',
        borderRadius: '6px',
        padding: '6px 10px',
        color: '#f0e6d2',
        fontFamily: 'Microsoft JhengHei, sans-serif',
        fontSize: '13px',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.6)',
        userSelect: 'none',
        cursor: 'move'
    });

    const btnStyle = 'background:#3a2e1f; color:#f5d796; border:1px solid #8c6d3f; border-radius:4px; padding:2px 7px; cursor:pointer; font-weight:bold;';

    panel.innerHTML = `
        <span style="color:#c8aa6e; font-weight:bold;">⚡變速</span>
        <button id="d2-spd-down" style="${btnStyle}">-0.25</button>
        <span id="d2-spd-val" style="min-width:46px; text-align:center; font-weight:bold; color:#4ade80;">1.50x</span>
        <button id="d2-spd-up" style="${btnStyle}">+0.25</button>
        <button id="d2-spd-reset" style="${btnStyle} margin-left:2px; color:#cbd5e1;">1.0x</button>
        <span id="d2-spd-status" style="font-size:11px; color:#94a3b8; margin-left:4px;">存檔監控中</span>
    `;
    document.body.appendChild(panel);

    const valEl = document.getElementById('d2-spd-val');
    const statusEl = document.getElementById('d2-spd-status');

    function updateUI() {
        valEl.textContent = `${currentSpeed.toFixed(2)}x`;
        if (isProtected) {
            valEl.style.color = '#f87171';
            statusEl.textContent = '⚠️429已降1.00x';
            statusEl.style.color = '#f87171';
            panel.style.borderColor = '#ef4444';
        } else {
            valEl.style.color = currentSpeed > 1.0 ? '#4ade80' : '#e2e8f0';
            statusEl.textContent = '存檔監控中';
            statusEl.style.color = '#94a3b8';
            panel.style.borderColor = '#8c6d3f';
        }
    }

    document.getElementById('d2-spd-down').onclick = (e) => { e.stopPropagation(); setSpeed(currentSpeed - STEP); };
    document.getElementById('d2-spd-up').onclick = (e) => { e.stopPropagation(); setSpeed(currentSpeed + STEP); };
    document.getElementById('d2-spd-reset').onclick = (e) => { e.stopPropagation(); setSpeed(1.0); };

    let isDragging = false, offsetX = 0, offsetY = 0;
    panel.addEventListener('mousedown', (e) => {
        if (e.target.tagName === 'BUTTON') return;
        isDragging = true;
        offsetX = e.clientX - panel.getBoundingClientRect().left;
        offsetY = e.clientY - panel.getBoundingClientRect().top;
    });
    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        panel.style.left = `${e.clientX - offsetX}px`;
        panel.style.top = `${e.clientY - offsetY}px`;
    });
    window.addEventListener('mouseup', () => { isDragging = false; });

    window.__D2_SPEED_CTRL__ = { setSpeed };
    updateUI();
    console.log('[變速控制 V2.1] 已載入：429 強制降 1.00x，並優化短計時器與按鍵焦點');
})();
