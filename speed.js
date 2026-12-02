(() => {
    if (window.__D2_SPEED_CTRL__ && window.__D2_SPEED_CTRL__.version === 'V1') {
        console.log('[變速控制 V1] 面板已存在');
        return;
    }

    const VER = 'V1';
    const MIN_SPEED = 1.0;
    const MAX_SPEED = 3.0;
    const STEP = 0.25;

    let currentSpeed = 1.0;
    let savedSpeedBefore429 = null;
    let isProtected = false;
    let protectTimer = null;

    const realRAF = window.requestAnimationFrame.bind(window);
    const realSetTimeout = window.setTimeout.bind(window);
    const realFetch = window.fetch.bind(window);

    let lastRealTs = null;
    let lastVirtTs = null;

    function broadcastSpeed() {
        window.__D2_CURRENT_SPEED__ = currentSpeed;
        try {
            window.dispatchEvent(new CustomEvent('d2:speed-change', {
                detail: { speed: currentSpeed, isProtected }
            }));
        } catch (_) {}
    }

    function setSpeed(newSpeed, fromProtection = false) {
        const clamped = Math.min(MAX_SPEED, Math.max(MIN_SPEED, Math.round(newSpeed * 100) / 100));
        currentSpeed = clamped;

        if (currentSpeed === 1.0 && lastRealTs !== null) {
            lastVirtTs = lastRealTs;
        }

        if (!fromProtection) {
            isProtected = false;
            savedSpeedBefore429 = null;
            if (protectTimer) {
                clearTimeout(protectTimer);
                protectTimer = null;
            }
        }
        updateUI();
        broadcastSpeed();
    }

    window.requestAnimationFrame = (callback) => {
        return realRAF((realTimestamp) => {
            if (lastRealTs === null) {
                lastRealTs = realTimestamp;
                lastVirtTs = realTimestamp;
            } else {
                const delta = realTimestamp - lastRealTs;
                lastVirtTs += delta * currentSpeed;
                lastRealTs = realTimestamp;
            }
            callback(lastVirtTs);
        });
    };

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

    const oldPanel = document.getElementById('d2-speed-panel');
    if (oldPanel) oldPanel.remove();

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
        <span style="color:#c8aa6e; font-weight:bold;">⚡變速(${VER})</span>
        <button id="d2-spd-down" style="${btnStyle}">-0.25</button>
        <span id="d2-spd-val" style="min-width:46px; text-align:center; font-weight:bold; color:#e2e8f0;">1.00x</span>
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

    window.__D2_SPEED_CTRL__ = {
        version: VER,
        setSpeed,
        getSpeed: () => currentSpeed
    };
    updateUI();
    broadcastSpeed();
    console.log(`[變速控制 ${VER}] 已載入並廣播倍率狀態`);
})();
