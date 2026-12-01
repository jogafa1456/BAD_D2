window.TowerHelperV0 = (function () {
    const config = {
        mode: "repeat", // "repeat" (重複刷關) | "tower" (爬塔模式：一直執行直到按停止)
        autoStartOnLoad: false, // 預設不自動啟動，由手動點「啟動巡檢」
        minWave: 9, // 第 9 波開始偵測紅門
        actOrder: [1, 2, 3, 4, 5],
        screenI: { x: 127, y: 125 },
        screenV: { x: 405, y: 128 },
        rowOffsetX: 35,
        firstRowOffsetY: 95,
        rowStepY: 42,
        act1StartRow: 4,
        otherActStartRow: 1,
        maxRowsPerAct: 6,
        intervalMs: 1500,
        keyDelayMs: 3000,
        cooldownMs: 3500,
        showMarker: true
    };

    let timer = null;
    let busy = false;
    let lastPortalUid = null;
    let uiRefs = null;
    let lastMouse = { x: Math.round(window.innerWidth * 0.25), y: Math.round(window.innerHeight * 0.22) };

    window.addEventListener("mousemove", (e) => {
        lastMouse = { x: Math.round(e.clientX), y: Math.round(e.clientY) };
    }, { passive: true });

    function parseWaveAndRemaining() {
        const panel = document.getElementById("tower-v0-panel");
        let waveNum = null;
        let maxWave = null;
        let remaining = null;

        // 只抓包含「波」字的文字節點，避免誤抓 12764/12764 等數值
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            if (panel && node.parentElement && panel.contains(node.parentElement)) continue;
            const txt = (node.nodeValue || "").replace(/\s+/g, " ").trim();
            if (!txt || !txt.includes("波")) continue;

            const wSlash = txt.match(/第?\s*(\d{1,3})\s*\/\s*(\d{1,3})\s*波/);
            if (wSlash) {
                waveNum = parseInt(wSlash[1], 10);
                maxWave = parseInt(wSlash[2], 10);
            } else {
                const wSingle = txt.match(/第\s*(\d{1,3})\s*波/);
                if (wSingle) waveNum = parseInt(wSingle[1], 10);
            }

            const remMatch = txt.match(/剩餘\s*(\d+)/);
            if (remMatch) {
                remaining = parseInt(remMatch[1], 10);
            }
        }

        return { waveNum, maxWave, remaining };
    }

    function getProgressInfo() {
        const g = window.d2Game;
        const hudD2 = g && g.hud && g.hud.d2;
        const actEl = document.getElementById("act") || (hudD2 && hudD2.act);
        const areaEl = document.getElementById("area") || (hudD2 && hudD2.area);
        const actText = actEl ? (actEl.innerText || actEl.textContent || "").replace(/\s+/g, " ").trim() : "";
        const areaText = areaEl ? (areaEl.innerText || areaEl.textContent || "").replace(/\s+/g, " ").trim() : "";

        const fearMatch = actText.match(/恐懼\s*(\d+)/i);
        const fearLevel = fearMatch ? parseInt(fearMatch[1], 10) : null;
        const { waveNum, maxWave, remaining } = parseWaveAndRemaining();

        return { fearLevel, actText, areaText, waveNum, maxWave, remaining };
    }

    function canDetectPortal(info) {
        return info.waveNum !== null && info.waveNum >= config.minWave;
    }

    function refreshProgressUI() {
        if (!uiRefs || !uiRefs.infoEl) return;
        const info = getProgressInfo();
        const fearLabel = info.fearLevel !== null ? `恐懼 ${info.fearLevel}` : "恐懼 ?";
        const waveLabel = info.waveNum !== null
            ? (info.maxWave !== null ? `第${info.waveNum}/${info.maxWave}波` : `第${info.waveNum}波`)
            : "波次?";
        const remLabel = info.remaining !== null ? ` · 剩${info.remaining}` : "";
        uiRefs.infoEl.textContent = `${fearLabel} | ${waveLabel}${remLabel} (≥${config.minWave})`;
    }

    function setStatus(text) {
        refreshProgressUI();
        if (uiRefs && uiRefs.statusEl) {
            uiRefs.statusEl.textContent = text;
        }
        console.log("[V0爬塔助手]", text);
    }

    function refreshRunningState() {
        if (!uiRefs) return;
        const running = Boolean(timer);
        uiRefs.toggleBtn.textContent = running ? "停止巡檢" : "啟動巡檢";
        uiRefs.toggleBtn.style.background = running ? "#b91c1c" : "#15803d";
        uiRefs.stateBadge.textContent = running ? "運行中" : "已停止";
        uiRefs.stateBadge.style.color = running ? "#4ade80" : "#fca5a5";
    }

    function syncModeUI() {
        if (!uiRefs) return;
        const isTower = config.mode === "tower";
        uiRefs.modeRepeatBtn.style.background = !isTower ? "#2563eb" : "#374151";
        uiRefs.modeRepeatBtn.style.borderColor = !isTower ? "#60a5fa" : "#4b5563";
        uiRefs.modeTowerBtn.style.background = isTower ? "#2563eb" : "#374151";
        uiRefs.modeTowerBtn.style.borderColor = isTower ? "#60a5fa" : "#4b5563";
    }

    function getMainCanvas() {
        const canvases = [...document.querySelectorAll("canvas")].filter(c => {
            const r = c.getBoundingClientRect();
            return r.width > 100 && r.height > 100;
        });
        return canvases[canvases.length - 1] || document.querySelector("canvas");
    }

    function clickAt(x, y) {
        const target = document.elementFromPoint(x, y) || getMainCanvas() || document.body;
        ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach(type => {
            target.dispatchEvent(new MouseEvent(type, {
                bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0
            }));
        });
    }

    function getTabCoords(actIndex) {
        const idx = Math.min(5, Math.max(1, actIndex)) - 1;
        const t = idx / 4;
        return {
            x: Math.round(config.screenI.x + (config.screenV.x - config.screenI.x) * t),
            y: Math.round(config.screenI.y + (config.screenV.y - config.screenI.y) * t)
        };
    }

    function showTabMarkers() {
        document.querySelectorAll(".tower-act-marker, .tower-row-hit").forEach(el => el.remove());
        if (!config.showMarker) return;
        for (let i = 1; i <= 5; i++) {
            const pt = getTabCoords(i);
            const dot = document.createElement("div");
            dot.className = "tower-act-marker";
            dot.textContent = String(i);
            dot.style.cssText = `
                position: fixed; left: ${pt.x - 10}px; top: ${pt.y - 10}px;
                width: 20px; height: 20px; line-height: 20px; text-align: center;
                border-radius: 50%; background: rgba(239, 68, 68, 0.92);
                color: #fff; font-size: 11px; font-weight: bold;
                pointer-events: none; z-index: 2147483647;
            `;
            document.documentElement.appendChild(dot);
        }
    }

    function showRowHitMarker(x, y, label) {
        document.querySelectorAll(".tower-row-hit").forEach(el => el.remove());
        if (!config.showMarker) return;
        const box = document.createElement("div");
        box.className = "tower-row-hit";
        box.textContent = label || "";
        box.style.cssText = `
            position: fixed; left: ${x - 14}px; top: ${y - 10}px;
            padding: 1px 4px; border: 2px solid #38bdf8;
            background: rgba(56, 189, 248, 0.25); color: #fff; font-size: 10px;
            border-radius: 4px; pointer-events: none; z-index: 2147483647;
        `;
        document.documentElement.appendChild(box);
    }

    function getStageSignature() {
        const info = getProgressInfo();
        return `${info.actText}|${info.areaText}|${info.waveNum}|${info.remaining}`;
    }

    function selectTowerStageSequence() {
        if (!timer) return;
        showTabMarkers();
        const order = config.actOrder.slice();
        const startSig = getStageSignature();
        let actIdx = 0;

        function tryNextAct() {
            if (!timer) return;
            if (actIdx >= order.length) {
                setStatus("1~5 章已巡完");
                return;
            }
            const actNo = order[actIdx++];
            const tab = getTabCoords(actNo);
            clickAt(tab.x, tab.y);
            setStatus(`切到第 ${actNo} 章 (${tab.x}, ${tab.y})，逐列偵測可選關卡...`);

            const startRow = actNo === 1 ? config.act1StartRow : config.otherActStartRow;
            let row = startRow;

            function tryNextRow() {
                if (!timer) return;
                if (getStageSignature() !== startSig) {
                    setStatus(`第 ${actNo} 章第 ${row - 1} 列已觸發關卡變化`);
                    return;
                }
                if (row >= startRow + config.maxRowsPerAct) {
                    setStatus(`第 ${actNo} 章無可點關卡，換下一章...`);
                    setTimeout(tryNextAct, 350);
                    return;
                }
                const rowX = config.screenI.x + config.rowOffsetX;
                const rowY = tab.y + config.firstRowOffsetY + (row - 1) * config.rowStepY;
                showRowHitMarker(rowX, rowY, `A${actNo}R${row}`);
                clickAt(rowX, rowY);
                setStatus(`第 ${actNo} 章點第 ${row} 列 (${rowX}, ${rowY})`);
                row++;
                setTimeout(tryNextRow, 450);
            }

            setTimeout(tryNextRow, 450);
        }

        tryNextAct();
    }

    function grabScreenCoord(which) {
        setStatus(`1.5秒後抓 ${which} 螢幕座標，請把滑鼠移到 ${which} 上...`);
        setTimeout(() => {
            const pt = { x: lastMouse.x, y: lastMouse.y };
            if (which === "I") {
                config.screenI = pt;
            } else {
                config.screenV = pt;
            }
            showTabMarkers();
            setStatus(`已抓 ${which}: (${pt.x}, ${pt.y})`);
        }, 1500);
    }

    function findRedPortal() {
        const g = window.d2Game;
        const list = (g && g.world && g.world.missiles) || [];
        return list.find(m => m && m.dead === false && m.duration === Infinity && m.cue === true)
            || list.find(m => m && m.dead === false && m.duration === Infinity)
            || null;
    }

    function findPlayer() {
        const g = window.d2Game;
        if (!g) return null;
        const w = g.world || g;
        return w.player || g.player || w.hero ||
            (Array.isArray(w.entities) ? w.entities.find(e => e && (e.isPlayer || e.type === "player")) : null) ||
            null;
    }

    function teleportToPortal(portal) {
        const player = findPlayer();
        if (!player || !portal) return false;

        let moved = false;
        if (typeof portal.x === "number" && typeof player.x === "number") {
            player.x = portal.x;
            moved = true;
        }
        if (typeof portal.y === "number" && typeof player.y === "number") {
            player.y = portal.y;
            moved = true;
        }
        if (player.sprite && portal.sprite && typeof player.sprite.x === "number" && typeof player.sprite.x === "number") {
            player.sprite.x = portal.sprite.x;
            player.sprite.y = portal.sprite.y;
            moved = true;
        }
        return moved;
    }

    function sendKey(canvas, key, code, keyCode) {
        canvas?.focus?.();
        const props = {
            bubbles: true,
            cancelable: true,
            key,
            code,
            keyCode,
            which: keyCode
        };
        [canvas, document.activeElement, document, window].filter(Boolean).forEach(el => {
            try {
                el.dispatchEvent(new KeyboardEvent("keydown", props));
                el.dispatchEvent(new KeyboardEvent("keypress", { ...props, charCode: keyCode }));
                el.dispatchEvent(new KeyboardEvent("keyup", props));
            } catch (_) {}
        });
    }

    function sendKeyR(canvas) {
        sendKey(canvas, "r", "KeyR", 82);
    }

    function sendKeySpace(canvas) {
        sendKey(canvas, " ", "Space", 32);
    }

    function showMarker(sx, sy) {
        if (!config.showMarker) return;
        document.getElementById("tower-v0-marker")?.remove();
        const box = document.createElement("div");
        box.id = "tower-v0-marker";
        box.style.cssText = `
            position: fixed; left: ${sx - 20}px; top: ${sy - 20}px;
            width: 40px; height: 40px; border: 4px solid #00ff00;
            background: rgba(0, 255, 0, 0.18); border-radius: 50%;
            pointer-events: none; z-index: 2147483647;
        `;
        document.documentElement.appendChild(box);
        setTimeout(() => box.remove(), 2200);
    }

    function runCycle() {
        refreshProgressUI();
        if (busy || !timer) return;

        const info = getProgressInfo();
        if (!canDetectPortal(info)) {
            return;
        }

        const portal = findRedPortal();
        if (!portal) {
            lastPortalUid = null;
            return;
        }

        const uid = portal.sprite?.uid || `${Math.round(portal.x)}_${Math.round(portal.y)}`;
        if (uid === lastPortalUid) return;

        busy = true;
        lastPortalUid = uid;

        const mainCanvas = getMainCanvas();
        const rect = mainCanvas
            ? mainCanvas.getBoundingClientRect()
            : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

        let sx = 314, sy = 364;
        if (portal.sprite && portal.sprite.getGlobalPosition) {
            const gp = portal.sprite.getGlobalPosition();
            sx = Math.round(rect.left + gp.x);
            sy = Math.round(rect.top + gp.y);
        }

        showMarker(sx, sy);
        const moved = teleportToPortal(portal);
        const actionKey = config.mode === "tower" ? "Space" : "R";

        setStatus(
            `第${info.waveNum}波 ${moved ? "已瞬移紅門" : "未抓到角色"}，${config.keyDelayMs}ms 後按 ${actionKey}`
        );

        setTimeout(() => {
            if (!timer) {
                busy = false;
                return;
            }
            if (actionKey === "Space") {
                sendKeySpace(mainCanvas);
                setStatus("已送出空白鍵，等待選單並逐列偵測關卡");
                setTimeout(() => {
                    selectTowerStageSequence();
                }, 900);
            } else {
                sendKeyR(mainCanvas);
                setStatus("已送出 R 鍵，冷卻中");
            }
            setTimeout(() => {
                busy = false;
                if (timer) setStatus(`巡檢中：等待第${config.minWave}波出現紅門...`);
            }, config.cooldownMs);
        }, config.keyDelayMs);
    }

    function createWindow() {
        document.getElementById("tower-v0-panel")?.remove();

        const panel = document.createElement("div");
        panel.id = "tower-v0-panel";
        panel.style.cssText = `
            position: fixed; top: 80px; right: 20px; width: 244px;
            background: rgba(17, 24, 39, 0.94); color: #f3f4f6;
            border: 1px solid #4b5563; border-radius: 8px;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
            font-family: "Microsoft JhengHei", sans-serif; font-size: 12px;
            z-index: 2147483646; user-select: none;
        `;

        panel.innerHTML = `
            <div id="tower-v0-header" style="
                display: flex; align-items: center; justify-content: space-between;
                padding: 8px 10px; background: #1f2937; border-bottom: 1px solid #374151;
                border-radius: 8px 8px 0 0; cursor: move; font-weight: bold;
            ">
                <span>V0 爬塔助手</span>
                <span id="tower-v0-badge" style="color: #fca5a5;">已停止</span>
            </div>
            <div style="padding: 10px; display: flex; flex-direction: column; gap: 8px;">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                    <button id="tower-v0-mode-repeat" style="
                        padding: 5px 6px; border: 1px solid #60a5fa; border-radius: 5px;
                        background: #2563eb; color: #fff; font-weight: bold; cursor: pointer; font-size: 11px;
                    ">重複刷關</button>
                    <button id="tower-v0-mode-tower" style="
                        padding: 5px 6px; border: 1px solid #4b5563; border-radius: 5px;
                        background: #374151; color: #fff; font-weight: bold; cursor: pointer; font-size: 11px;
                    ">爬塔模式</button>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                    <button id="tower-v0-cal-i" style="
                        padding: 4px 6px; border: 1px solid #4b5563; border-radius: 5px;
                        background: #374151; color: #fde68a; cursor: pointer; font-size: 11px;
                    ">1.5秒抓 I 座標</button>
                    <button id="tower-v0-cal-v" style="
                        padding: 4px 6px; border: 1px solid #4b5563; border-radius: 5px;
                        background: #374151; color: #fde68a; cursor: pointer; font-size: 11px;
                    ">1.5秒抓 V 座標</button>
                </div>
                <div style="display: flex; gap: 6px;">
                    <button id="tower-v0-toggle" style="
                        flex: 1; padding: 6px 8px; border: none; border-radius: 5px;
                        color: #fff; font-weight: bold; cursor: pointer; background: #15803d;
                    ">啟動巡檢</button>
                    <button id="tower-v0-once" style="
                        padding: 6px 8px; border: 1px solid #4b5563; border-radius: 5px;
                        background: #374151; color: #f9fafb; cursor: pointer;
                    ">單次</button>
                </div>
                <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
                    <input id="tower-v0-marker-chk" type="checkbox" ${config.showMarker ? "checked" : ""}>
                    <span>顯示紅門/分頁標記</span>
                </label>
                <div id="tower-v0-info" style="
                    padding: 5px 8px; border-radius: 5px; background: #1e293b;
                    color: #fde68a; font-size: 11px; word-break: break-all;
                ">恐懼 ? | 波次? (≥9)</div>
                <div id="tower-v0-status" style="
                    padding: 6px 8px; border-radius: 5px; background: #0f172a;
                    color: #93c5fd; word-break: break-all; line-height: 1.4;
                ">已載入（預設停止），請手動按「啟動巡檢」</div>
            </div>
        `;

        document.documentElement.appendChild(panel);

        const header = panel.querySelector("#tower-v0-header");
        const modeRepeatBtn = panel.querySelector("#tower-v0-mode-repeat");
        const modeTowerBtn = panel.querySelector("#tower-v0-mode-tower");
        const calIBtn = panel.querySelector("#tower-v0-cal-i");
        const calVBtn = panel.querySelector("#tower-v0-cal-v");
        const toggleBtn = panel.querySelector("#tower-v0-toggle");
        const onceBtn = panel.querySelector("#tower-v0-once");
        const markerChk = panel.querySelector("#tower-v0-marker-chk");
        const stateBadge = panel.querySelector("#tower-v0-badge");
        const infoEl = panel.querySelector("#tower-v0-info");
        const statusEl = panel.querySelector("#tower-v0-status");

        uiRefs = { modeRepeatBtn, modeTowerBtn, toggleBtn, stateBadge, infoEl, statusEl };
        syncModeUI();
        refreshProgressUI();

        let dragging = false, offsetX = 0, offsetY = 0;
        header.addEventListener("mousedown", (e) => {
            dragging = true;
            const r = panel.getBoundingClientRect();
            offsetX = e.clientX - r.left;
            offsetY = e.clientY - r.top;
        });
        window.addEventListener("mousemove", (e) => {
            if (!dragging) return;
            panel.style.left = `${Math.max(0, e.clientX - offsetX)}px`;
            panel.style.top = `${Math.max(0, e.clientY - offsetY)}px`;
            panel.style.right = "auto";
        });
        window.addEventListener("mouseup", () => { dragging = false; });

        modeRepeatBtn.addEventListener("click", () => {
            config.mode = "repeat";
            syncModeUI();
            setStatus("已切換為：重複刷關 (延遲 3000ms 按 R)");
        });

        modeTowerBtn.addEventListener("click", () => {
            config.mode = "tower";
            syncModeUI();
            setStatus("已切換為：爬塔模式 (持續執行直到按停止)");
        });

        calIBtn.addEventListener("click", () => grabScreenCoord("I"));
        calVBtn.addEventListener("click", () => grabScreenCoord("V"));

        toggleBtn.addEventListener("click", () => {
            if (timer) {
                window.TowerHelperV0.stop();
            } else {
                window.TowerHelperV0.start();
            }
        });

        onceBtn.addEventListener("click", () => {
            window.TowerHelperV0.stepOnce();
        });

        markerChk.addEventListener("change", () => {
            config.showMarker = markerChk.checked;
            if (!config.showMarker) {
                document.getElementById("tower-v0-marker")?.remove();
                document.querySelectorAll(".tower-act-marker, .tower-row-hit").forEach(el => el.remove());
            } else {
                showTabMarkers();
            }
        });
    }

    const api = {
        config,
        selectStageNow: selectTowerStageSequence,
        showTabs: showTabMarkers,
        start(intervalMs) {
            if (typeof intervalMs === "number") config.intervalMs = intervalMs;
            if (timer) clearInterval(timer);
            busy = false;
            timer = setInterval(runCycle, config.intervalMs);
            refreshRunningState();
            setStatus(`已啟動，等待第${config.minWave}波出現紅門...`);
        },
        stop() {
            if (timer) clearInterval(timer);
            timer = null;
            busy = false;
            refreshRunningState();
            setStatus("已停止巡檢");
        },
        stepOnce() {
            busy = false;
            lastPortalUid = null;
            setStatus("執行單次動作...");
            runCycle();
        }
    };

    createWindow();
    showTabMarkers();
    if (config.autoStartOnLoad) {
        api.start();
    } else {
        refreshRunningState();
    }
    return api;
})();
