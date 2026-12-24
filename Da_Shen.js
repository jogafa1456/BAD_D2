void (function D2ED_ONLY() {
/* D2 Survivors 大賢者（V4 獨立版，整合 V14 大神系統裝備修改與科技感彈窗動畫） */
if (window.__D2ED_ONLY) return;
if (window.__D2ZH) { console.warn('原本的書籤已在執行，請先重新整理頁面，再按這個書籤。'); return; }
if (!document.getElementById('d2-files') && !window.__D2ZH_DESKTOP) { console.warn('請在 D2 Survivors 遊戲頁面（https://d2survivors.lol/）按這個書籤。'); return; }
window.__D2ED_ONLY = window.__D2ZH = true;
const D2ZH_VERSION = 'V4';
const D2ZH_ONLINE = (() => {
try { const m = sessionStorage.getItem('d2s:online'); return m === 'softcore' || m === 'hardcore' ? m : ''; } catch (_) { return ''; }
})();
const D2ZH_FONT = '"Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans TC", "PingFang TC", sans-serif';
const D2ED = { player: null, extras: null, world: null, added: new WeakMap(), changed: new WeakMap(), kept: new WeakSet(), menuAt: 0, otherAt: 0, menuRect: null, button: null, panel: null, frame: 0 };
const D2ED_SAVE_KEY = 'd2-survivors/save/v1';
const D2ED_ELEMENTS = ['fire', 'cold', 'lightning', 'poison', 'magic'];
const D2ED_ATTR_BASE = {
amazon: { strength: 20, dexterity: 25, vitality: 20, energy: 15 }, assassin: { strength: 20, dexterity: 20, vitality: 20, energy: 25 },
barbarian: { strength: 30, dexterity: 20, vitality: 25, energy: 10 }, druid: { strength: 15, dexterity: 20, vitality: 25, energy: 20 },
necromancer: { strength: 15, dexterity: 25, vitality: 15, energy: 25 }, paladin: { strength: 25, dexterity: 20, vitality: 25, energy: 15 },
sorceress: { strength: 10, dexterity: 25, vitality: 10, energy: 35 },
warlock: { strength: 15, dexterity: 20, vitality: 25, energy: 20 },
};
const D2ED_LIFE_PER_VIT = { amazon: 6, assassin: 6, barbarian: 8, druid: 4, necromancer: 6, paladin: 6, sorceress: 6, warlock: 6 };
const D2ED_ENERGY_PER_PT = { necromancer: 0.015, warlock: 0.015 };
const D2ED_EXTRA_MAX = 999;
const D2ED_RANKS = [
['strength', '力量（每級起始 +5）', 10, true], ['dexterity', '敏捷（每級起始 +5）', 10, true],
['vitality', '體力（每級起始 +5）', 10, true], ['energy', '精力（每級起始 +5）', 10, true],
['goldFind', '尋獲金幣（每級 +10%）', 10, true], ['magicFind', '尋獲魔法物品（每級 +10%）', 10, true],
['damageReduced', '傷害減少（每級 2%）', 5, true], ['replenish', '補充生命（每級每秒 +0.25）', 5, true],
['frw', '跑步／行走速度（每級 +5%）', 5, true], ['fcr', '施法速度（每級 +4%）', 5, true],
['sellPrice', '出售價格（每級 +10%）', 5, true], ['potions', '藥水治療量（每級 +10%）', 5, true],
['experience', '經驗值獲得（每級 +2%）', 5, true],
['firePierce', '火焰穿透（每級敵人抗性 -2%）', 5, true], ['coldPierce', '冰寒穿透（每級敵人抗性 -2%）', 5, true],
['lightningPierce', '閃電穿透（每級敵人抗性 -2%）', 5, true], ['poisonPierce', '毒素穿透（每級敵人抗性 -2%）', 5, true],
['physicalPierce', '物理穿透（每級敵人抗性 -2%）', 5, true],
['mercLife', '傭兵生命（每級 +6%）', 5, true], ['mercResist', '傭兵抗性（每級 +5）', 5, true],
['mercDefense', '傭兵防禦（每級 +10%）', 5, true],
['rerolls', '重抽次數', 3, false], ['skips', '略過次數', 3, false], ['banishes', '放逐次數', 3, false], ['resurrect', '復活次數', 2, false],
];
function d2edExtraWorth(n) {
let s = 0;
for (let k = 1; k <= n; k++) s += 0.2 / Math.sqrt(k);
return s;
}
const D2ED_FIELDS = [
['life', '目前生命', '', 0], ['maxLife', '生命上限', '', 0], ['regen', '每秒恢復生命', '', 1],
['speed', '移動速度', '一開始是 150', 0], ['pickupRadius', '拾取範圍', '一開始是 70', 0],
['might', '傷害倍率', '所有技能，1 = 原本', 2], ['weaponDamage', '攻擊傷害倍率', '武器技能，1 = 原本', 2],
['castSpeed', '技能冷卻倍率', '越小越快，0.5 = 冷卻減半', 2], ['damageTaken', '受到傷害倍率', '0 = 無敵', 2],
['crit', '致命一擊機率', '0.25 = 25%', 2], ['allSkills', '所有技能等級', '+N 級', 0],
['magicFind', '尋獲魔法物品', '%', 0], ['goldGain', '金幣獲得倍率', '1 = 原本', 2],
['mastery.physical', '物理加成', '力量每 5 點 +0.05', 2], ['mastery.fire', '火焰加成', '', 2],
['mastery.cold', '冰寒加成', '', 2], ['mastery.lightning', '閃電加成', '', 2],
['mastery.poison', '毒素加成', '', 2], ['mastery.magic', '魔法加成', '', 2],
];
function d2edInRun() {
return !!D2ED.player && !document.body.classList.contains('no-run');
}
function d2edGet(path) {
const p = D2ED.player;
if (path === 'crit') return D2ED.extras ? D2ED.extras.crit : NaN;
const [a, b] = path.split('.');
return b ? p[a][b] : p[a];
}
function d2edSet(path, v) {
const p = D2ED.player;
if (path === 'crit') { if (D2ED.extras) D2ED.extras.crit = v; return; }
const [a, b] = path.split('.');
if (b) p[a][b] = v; else p[a] = v;
}
function d2edBuildInstall() {
if (Object.prototype.hasOwnProperty('unspent')) return;
Object.defineProperty(Object.prototype, 'unspent', {
configurable: true, enumerable: false,
get() { if (this && this.attributes && this.banished instanceof Set && this.kit) D2ED.build = this; return undefined; },
set(v) { Object.defineProperty(this, 'unspent', { value: v, writable: true, enumerable: true, configurable: true }); },
});
}
function d2edBuildOf(p) {
const b = D2ED.build;
return b && b.kit && b.kit.id === p.cls && b.attributes && typeof b.attributes.strength === 'number' ? b : null;
}
function d2edAttribute(attr, n) {
const p = D2ED.player;
const build = d2edBuildOf(p);
if (build) {
const h = build.history || (build.history = []);
if (n > 0) for (let i = 0; i < n; i++) { h.push('attribute:' + attr); build.attributes[attr] += 5; }
else for (let i = 0; i < -n; i++) {
const at = h.lastIndexOf('attribute:' + attr);
if (at < 0) { n = -i; break; }
h.splice(at, 1);
build.attributes[attr] -= 5;
}
if (!n) return false;
}
if (attr === 'strength') {
p.mastery.physical += 0.05 * n;
p.strDamage = (p.strDamage || 0) + 0.05 * n;
} else if (attr === 'dexterity') {
if (D2ED.extras) D2ED.extras.crit += 0.01 * n;
p.dexDamage = (p.dexDamage || 0) + 0.03 * n;
p.dexterity = (p.dexterity || 0) + 5 * n;
} else if (attr === 'vitality') {
const life = (D2ED_LIFE_PER_VIT[p.cls] || 6) * 5 * n;
p.maxLife = Math.max(1, p.maxLife + life);
p.life = Math.max(1, Math.min(p.maxLife, p.life + life));
} else if (attr === 'energy') {
const per = (D2ED_ENERGY_PER_PT[p.cls] || 0.01) * 5 * n;
for (const el of D2ED_ELEMENTS) p.mastery[el] += per;
p.energyDamage = (p.energyDamage || 0) + per;
}
const added = D2ED.added.get(p) || {};
added[attr] = (added[attr] || 0) + 5 * n;
D2ED.added.set(p, added);
return true;
}
const D2ED_KEEP_KEY = 'd2zh:runKeep';
const D2ED_KEEP_SKIP = new Set(['life']);
function d2edKeepRead() {
try { const v = JSON.parse(localStorage.getItem(D2ED_KEEP_KEY)); return v && typeof v === 'object' ? { fields: v.fields || {}, attrs: v.attrs || {} } : null; } catch (_) { return null; }
}
function d2edKeepWrite(keep) {
try { keep ? localStorage.setItem(D2ED_KEEP_KEY, JSON.stringify(keep)) : localStorage.removeItem(D2ED_KEEP_KEY); } catch (e) { console.warn('無法儲存設定：' + e); }
}
const D2ED_PRESET_KEY = 'd2zh:runPresets';
const D2ED_PRESET_MAX = 20;
function d2edPresetsRead() {
try {
const v = JSON.parse(localStorage.getItem(D2ED_PRESET_KEY));
return Array.isArray(v) ? v.filter(x => x && typeof x.name === 'string').map(x => ({ name: x.name, fields: x.fields || {}, attrs: x.attrs || {} })) : [];
} catch (_) { return []; }
}
function d2edPresetsWrite(list) {
try { localStorage.setItem(D2ED_PRESET_KEY, JSON.stringify(list)); return true; } catch (e) { console.warn('無法儲存組合：' + e); return false; }
}
function d2edPresetApply(p, preset) {
for (const [path] of D2ED_FIELDS) {
const v = preset.fields[path];
if (typeof v === 'number' && Number.isFinite(v)) { d2edSet(path, v); d2edChanged(p)[path] = v; }
}
if (typeof preset.fields.maxLife === 'number') p.life = Math.min(p.life, p.maxLife);
const added = D2ED.added.get(p) || {};
let short = false;
for (const attr of ['strength', 'dexterity', 'vitality', 'energy']) {
const n = Math.trunc(((preset.attrs[attr] || 0) - (added[attr] || 0)) / 5);
if (n && !d2edAttribute(attr, n)) short = true;
}
const now = D2ED.added.get(p) || {};
if (['strength', 'dexterity', 'vitality', 'energy'].some(a => (now[a] || 0) !== (preset.attrs[a] || 0))) short = true;
return !short;
}
function d2edChanged(p) {
let c = D2ED.changed.get(p);
if (!c) D2ED.changed.set(p, c = {});
return c;
}
function d2edKeepApply(p) {
const keep = d2edKeepRead();
if (!keep || D2ED.player !== p || D2ED.kept.has(p) || !d2edUnlocked() || !d2edInRun()) return;
D2ED.kept.add(p);
for (const [path] of D2ED_FIELDS) {
const v = keep.fields[path];
if (typeof v === 'number' && Number.isFinite(v)) { d2edSet(path, v); d2edChanged(p)[path] = v; }
}
if (typeof keep.fields.maxLife === 'number') p.life = p.maxLife;
const build = d2edBuildOf(p);
if (build && (build.history || []).length) D2ED.added.set(p, { ...keep.attrs });
else for (const [attr, points] of Object.entries(keep.attrs)) {
const n = Math.trunc(points / 5);
if (n && ['strength', 'dexterity', 'vitality', 'energy'].includes(attr)) d2edAttribute(attr, n);
}
if (D2ED.panel) d2edRender();
}
function d2edKeepNotice() {
const card = D2ED.panel && D2ED.panel.querySelector('.d2ed-card');
if (!card || card.querySelector('.d2ed-modal')) return;
const modal = d2edEl('div', { class: 'd2ed-modal' });
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '記住修改的說明' },
d2edEl('b', {}, '已記住這些修改'),
d2edEl('ul', {}, d2edEl('li', {}, '「目前生命」不會記，因為每一局都不一樣。')),
d2edEl('div', { class: 'd2ed-row' }, d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: () => modal.remove() }, '知道了'))));
card.append(modal);
}
function d2edKeepSchedule(p) {
if (D2ED.kept.has(p)) return;
setTimeout(() => d2edKeepApply(p), 1500);
}
function d2edReadSave() {
try { return JSON.parse(localStorage.getItem(D2ED_SAVE_KEY) || '{}') || {}; } catch (_) { return {}; }
}
const D2ED_RUN_COUNTS = [['rerolls', 'build'], ['skips', 'build'], ['banishes', 'build'], ['resurrect', 'hero', 'revives']];
function d2edSyncRunCounts(save, oldRanks, newRanks) {
for (const hero of Object.values(save.heroes || {})) {
const run = hero && hero.run;
if (!run || typeof run !== 'object') continue;
for (const [rank, part, field = rank] of D2ED_RUN_COUNTS) {
const box = run[part], diff = (newRanks[rank] || 0) - (oldRanks[rank] || 0);
if (!diff || !box || typeof box[field] !== 'number') continue;
box[field] = Math.max(0, Math.min(99, box[field] + diff));
}
}
}
function d2edWriteSaveAndReload(gold, ranks) {
const write = () => {
const save = d2edReadSave();
save.gold = gold;
save.ranks = save.ranks || {};
d2edSyncRunCounts(save, save.ranks, ranks);
const extra = { ...(save.extraRanks || {}) };
for (const [k, max] of D2ED_RANKS.map(r => [r[0], r[2]])) {
if (!(k in ranks)) continue;
const v = ranks[k];
if (v > 0) save.ranks[k] = Math.min(v, max); else delete save.ranks[k];
if (v > max) extra[k] = v - max; else delete extra[k];
}
if (Object.keys(extra).length) save.extraRanks = extra; else delete save.extraRanks;
try { localStorage.setItem(D2ED_SAVE_KEY, JSON.stringify(save)); } catch (e) { console.warn('存檔寫入失敗：' + e); }
};
write();
addEventListener('pagehide', write);
location.reload();
}
function d2edEl(tag, attrs, ...kids) {
const e = document.createElement(tag);
for (const [k, v] of Object.entries(attrs || {})) {
if (k === 'style') e.style.cssText = v;
else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
else e.setAttribute(k, v);
}
for (const k of kids) if (k != null) e.append(k);
return e;
}
function d2edRound(v, digits) {
return Number.isFinite(v) ? String(Number(v.toFixed(digits))) : '';
}
function d2edToast(msg) {
const t = D2ED.panel && D2ED.panel.querySelector('.d2ed-msg');
if (!t) return;
t.textContent = msg;
clearTimeout(t._h);
t._h = setTimeout(() => { t.textContent = ''; }, 2500);
}
function d2edRunSection() {
const box = d2edEl('section', { class: 'd2ed-sec' }, d2edEditTitle('本局人物'));
if (!d2edInRun()) {
box.append(d2edEl('p', { class: 'd2ed-note' },
D2ED.player ? '目前不在遊戲中。進入遊戲後，點畫面上的「大賢者」按鈕。'
: '還沒抓到人物資料：進入遊戲、打到第一隻怪物後就會出現（書籤要在進遊戲前或遊戲中按過一次）。'));
return box;
}
const p = D2ED.player;
const added = D2ED.added.get(p) || {};
const remember = () => {
if (!d2edKeepRead()) return;
const fields = {};
for (const [path, v] of Object.entries(d2edChanged(p))) if (!D2ED_KEEP_SKIP.has(path)) fields[path] = v;
d2edKeepWrite({ fields, attrs: { ...(D2ED.added.get(p) || {}) } });
};
const attrs = d2edEl('div', { class: 'd2ed-attrs' });
const build = d2edBuildOf(p);
for (const [k, name] of [['strength', '力量'], ['dexterity', '敏捷'], ['vitality', '體力'], ['energy', '精力']]) {
const count = d2edEl('span', { class: 'd2ed-count' }, added[k] ? (added[k] > 0 ? '+' : '') + added[k] : '0');
const btn = (label, n) => d2edEl('button', { type: 'button', onclick: () => {
if (!d2edAttribute(k, n)) { d2edToast(`${name}沒有升級時加的點數可以減了`); return; }
remember(); d2edRender();
} }, label);
const now = build && D2ED_ATTR_BASE[p.cls] ? d2edEl('small', { class: 'd2ed-now' }, '目前 ' + (D2ED_ATTR_BASE[p.cls][k] + build.attributes[k])) : null;
attrs.append(d2edEl('div', { class: 'd2ed-attr' }, d2edEl('b', {}, name, now), btn('－5', -1), count, btn('＋5', 1)));
}
box.append(d2edEl('p', { class: 'd2ed-note' }, '屬性加減跟升級時選屬性卡一樣，按下就生效（不用按套用），角色畫面的數值也會跟著變；進到下一幕（遊戲存檔點）之後，「儲存並離開」再繼續也會保留。中間是用書籤加減的點數。'), attrs);
const grid = d2edEl('div', { class: 'd2ed-grid' });
const inputs = [];
for (const [path, name, hint, digits] of D2ED_FIELDS) {
const input = d2edEl('input', { type: 'number', step: digits ? String(1 / 10 ** digits) : '1', value: d2edRound(d2edGet(path), digits) });
input.dataset.shown = input.value;
inputs.push([path, input]);
grid.append(d2edEl('label', {}, d2edEl('span', {}, name, hint ? d2edEl('small', {}, hint) : ''), input));
}
const apply = () => {
let n = 0;
for (const [path, input] of inputs) {
const v = Number(input.value);
if (input.value === '' || !Number.isFinite(v) || input.value === input.dataset.shown) continue;
if (Math.abs(v - d2edGet(path)) > 1e-9) { d2edSet(path, v); d2edChanged(p)[path] = v; n++; }
}
if (p.life > p.maxLife) p.life = p.maxLife;
remember();
d2edRender();
d2edToast(n ? `已套用 ${n} 項` : '下面的欄位沒有變更（上方屬性 ±5 按下就已生效）');
};
const keep = d2edKeepRead();
const keepBox = d2edEl('input', { type: 'checkbox' });
keepBox.checked = !!keep;
keepBox.addEventListener('change', () => {
if (keepBox.checked) { d2edKeepWrite({ fields: {}, attrs: {} }); remember(); D2ED.kept.add(p); }
else d2edKeepWrite(null);
d2edRender();
d2edToast(keepBox.checked ? '已記住目前的修改' : '已取消記住');
if (keepBox.checked) d2edKeepNotice();
});
const keepCount = keep ? Object.keys(keep.fields).length + Object.values(keep.attrs).filter(Boolean).length : 0;
const presets = d2edPresetsRead();
const pick = d2edEl('select', { class: 'd2ed-preset', 'aria-label': '修改組合' },
d2edEl('option', { value: '' }, presets.length ? `已存的組合（${presets.length}/${D2ED_PRESET_MAX}）` : '還沒有存組合'),
...presets.map((x, i) => d2edEl('option', { value: String(i) }, x.name)));
const nameBox = d2edEl('input', { type: 'text', class: 'd2ed-preset-name', maxlength: '20', placeholder: '組合名稱' });
const chosen = () => pick.value === '' ? -1 : Number(pick.value);
const keepPick = name => { D2ED.presetName = name || ''; };
const was = presets.findIndex(x => x.name === D2ED.presetName);
if (was >= 0) { pick.value = String(was); nameBox.value = presets[was].name; }
pick.addEventListener('change', () => { nameBox.value = chosen() >= 0 ? presets[chosen()].name : ''; keepPick(nameBox.value); sync(); });
const current = () => {
const fields = {};
for (const [path, v] of Object.entries(d2edChanged(p))) if (!D2ED_KEEP_SKIP.has(path)) fields[path] = v;
const attrs = {};
for (const [k, v] of Object.entries(D2ED.added.get(p) || {})) if (v) attrs[k] = v;
return { fields, attrs };
};
const savePreset = () => {
const name = nameBox.value.trim().slice(0, 20);
const at = name ? presets.findIndex(x => x.name === name) : -1;
if (at < 0 && presets.length >= D2ED_PRESET_MAX) { d2edToast(`最多只能存 ${D2ED_PRESET_MAX} 筆，請先刪除或覆蓋舊的`); return; }
const cur = current();
if (!Object.keys(cur.fields).length && !Object.keys(cur.attrs).length) { d2edToast('目前沒有修改可以存'); return; }
let finalName = name;
for (let n = presets.length + 1; !finalName; n++) if (!presets.some(x => x.name === '組合 ' + n)) finalName = '組合 ' + n;
const list = presets.slice();
if (at >= 0) list[at] = { name: finalName, ...cur }; else list.push({ name: finalName, ...cur });
if (!d2edPresetsWrite(list)) return;
keepPick(finalName);
d2edRender();
d2edToast(at >= 0 ? `已覆蓋「${finalName}」` : `已存成「${finalName}」`);
};
const loadPreset = () => {
const x = presets[chosen()];
if (!x) return;
const all = d2edPresetApply(p, x);
remember();
d2edRender();
d2edToast(all ? `已套用「${x.name}」` : `已套用「${x.name}」（有屬性沒有升級時加的點數可以減，沒有全部減到）`);
};
const renamePreset = () => {
const i = chosen(), name = nameBox.value.trim().slice(0, 20);
if (i < 0 || !name) return;
if (presets.some((x, j) => j !== i && x.name === name)) { d2edToast('已經有同名的組合'); return; }
const list = presets.slice();
list[i] = { ...list[i], name };
if (d2edPresetsWrite(list)) { keepPick(name); d2edRender(); d2edToast(`已改名為「${name}」`); }
};
const deletePreset = () => {
const i = chosen();
if (i < 0) return;
const card = D2ED.panel && D2ED.panel.querySelector('.d2ed-card');
if (!card || card.querySelector('.d2ed-modal')) return;
const modal = d2edEl('div', { class: 'd2ed-modal' });
const close = () => modal.remove();
const doDel = () => {
const list = presets.slice();
list.splice(i, 1);
if (d2edPresetsWrite(list)) { keepPick(''); close(); d2edRender(); d2edToast('已刪除'); }
};
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '確認刪除組合' },
d2edEl('b', {}, `刪除組合「${presets[i].name}」？`),
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: doDel }, '確認刪除'),
d2edEl('button', { type: 'button', onclick: close }, '取消'))));
card.append(modal);
};
const loadBtn = d2edEl('button', { type: 'button', onclick: loadPreset }, '套用組合');
const renameBtn = d2edEl('button', { type: 'button', onclick: renamePreset }, '改名');
const delBtn = d2edEl('button', { type: 'button', onclick: deletePreset }, '刪除');
const sync = () => { const none = chosen() < 0; loadBtn.disabled = none; renameBtn.disabled = none; delBtn.disabled = none; };
sync();
nameBox.addEventListener('keydown', e => e.stopPropagation());
box.append(grid, d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: apply }, '套用'),
d2edEl('button', { type: 'button', onclick: () => { p.life = p.maxLife; d2edRender(); d2edToast('生命已補滿'); } }, '生命補滿')),
d2edEl('div', { class: 'd2ed-keeprow' },
d2edEl('label', { class: 'd2ed-keep' }, keepBox, '記住這些修改，下次開遊戲、換一局或繼續存檔時自動套用'),
d2edEl('div', { class: 'd2ed-presets' },
d2edEl('div', {}, pick, loadBtn, delBtn),
d2edEl('div', {}, nameBox, d2edEl('button', { type: 'button', onclick: savePreset }, '存成組合'), renameBtn))),
d2edEl('p', { class: 'd2ed-note' }, keep
? `已記住 ${keepCount} 項（每個職業都會套用；之後的修改也會一起記住）。取消勾選就不再自動套用。`
: '沒勾選時下面的欄位只對這一局有效：「儲存並離開」後再繼續，會回到原本的數值（屬性加減跟升級選的一樣，進下一幕後會保留）。'));
return box;
}
function d2edSaveSection() {
const box = d2edEl('section', { class: 'd2ed-sec' }, d2edEditTitle('永久升級（存檔）'));
if (!document.body.classList.contains('no-run')) {
box.append(d2edEl('p', { class: 'd2ed-note' }, '遊戲中不能改存檔（遊戲會蓋回去）。請「儲存並離開遊戲」，在主選單點「大賢者」按鈕修改。'));
return box;
}
const save = d2edReadSave();
const ranks = save.ranks || {}, extraRanks = save.extraRanks || {};
const grid = d2edEl('div', { class: 'd2ed-grid' });
const gold = d2edEl('input', { type: 'number', min: '0', step: '1', value: String(save.gold || 0) });
grid.append(d2edEl('label', {}, d2edEl('span', {}, '金幣'), gold));
const inputs = [];
for (const [key, name, max, endless] of D2ED_RANKS) {
const top = endless ? max + D2ED_EXTRA_MAX : max;
const now = (ranks[key] || 0) + (endless && ranks[key] >= max ? extraRanks[key] || 0 : 0);
const input = d2edEl('input', { type: 'number', min: '0', max: String(top), step: '1', value: String(now) });
const hint = d2edEl('small', {});
const showHint = () => {
const v = Math.max(0, Math.floor(Number(input.value) || 0));
hint.textContent = !endless ? `0～${max}（不能超過）`
: v > max ? `上限 ${max}，超過會遞減：實際約 ${d2edRound(max + d2edExtraWorth(Math.min(v, top) - max), 2)} 級`
: `上限 ${max}，可再加到 ${top}（效果遞減）`;
};
input.addEventListener('input', showHint);
showHint();
inputs.push([key, top, input]);
grid.append(d2edEl('label', {}, d2edEl('span', {}, name, hint), input));
}
const fill = () => {
for (const [key, , input] of inputs) {
input.value = String(D2ED_RANKS.find(r => r[0] === key)[2]);
input.dispatchEvent(new Event('input'));
}
};
const apply = () => {
const out = {};
for (const [key, top, input] of inputs) out[key] = Math.max(0, Math.min(top, Math.floor(Number(input.value) || 0)));
const g = Math.max(0, Math.floor(Number(gold.value) || 0));
const card = D2ED.panel && D2ED.panel.querySelector('.d2ed-card');
if (!card || card.querySelector('.d2ed-modal')) return;
const modal = d2edEl('div', { class: 'd2ed-modal' });
const close = () => modal.remove();
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '確認儲存' },
d2edEl('b', {}, '要儲存並重新載入遊戲嗎？'),
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: () => { close(); d2edWriteSaveAndReload(g, out); } }, '確定'),
d2edEl('button', { type: 'button', onclick: close }, '取消'))));
card.append(modal);
};
box.append(d2edEl('p', { class: 'd2ed-note' }, '恰西賣的永久升級，每個英雄都適用。大部分項目可以超過上限（最多再加 999 級），但超過的部分效果會遞減；重抽、略過、放逐、復活不能超過上限。'), grid,
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: apply }, '儲存並重新載入'),
d2edEl('button', { type: 'button', onclick: fill }, '全部填滿')),
d2edEl('p', { class: 'd2ed-note' }, window.__D2ZH_DESKTOP ? '儲存後遊戲會重新載入，中文會自動恢復。' : '儲存後頁面會重新載入，要再點一次書籤才會出現按鈕。'));
return box;
}
const D2ED_UNLOCK_KEY = 'd2zh:editUnlocked';
const D2ED_LB_QUEUE_KEY = 'd2s:leaderboard-queue';
function d2edUnlocked() {
try { return localStorage.getItem(D2ED_UNLOCK_KEY) !== '0'; } catch (_) { return true; }
}
function d2edKeepLeaderboardOff() {
const rawSet = Storage.prototype.setItem;
Storage.prototype.setItem = function (key, value) {
if (this === window.localStorage && key === D2ED_SAVE_KEY && d2edUnlocked()) {
try {
const save = JSON.parse(value);
if (save && typeof save === 'object' && !(save.leaderboard && save.leaderboard.off)) {
save.leaderboard = { ...save.leaderboard, off: true };
value = JSON.stringify(save);
}
} catch (_) { }
}
if (this === window.localStorage && key === D2ED_LB_QUEUE_KEY && d2edUnlocked()) {
this.removeItem(key);
return;
}
return rawSet.call(this, key, value);
};
const D2ED_LB_ALLOW = /^\/?forge(?:[/?#]|$)/;
const isLeaderboardPost = (url, init) => {
const m = /\/api\/leaderboard(\/.*)?$/.exec(String(url && url.url || url));
return !!m && !D2ED_LB_ALLOW.test(m[1] || '') && /^post$/i.test((init && init.method) || (url && url.method) || 'GET');
};
const rawFetch = window.fetch;
window.fetch = function (url, init) {
if (d2edUnlocked() && isLeaderboardPost(url, init)) return Promise.resolve(new Response('', { status: 403 }));
return rawFetch.apply(this, arguments);
};
try {
const app = window.d2app, raw = app && app.leaderboard;
if (typeof raw === 'function') {
app.leaderboard = function (method, path) {
if (d2edUnlocked() && /^post$/i.test(method) && !D2ED_LB_ALLOW.test(String(path || ''))) return Promise.resolve({ status: 403, body: null });
return raw.apply(this, arguments);
};
}
} catch (_) { }
}
function d2edConfirmUnlock() {
const card = D2ED.panel && D2ED.panel.querySelector('.d2ed-card');
if (!card || card.querySelector('.d2ed-modal')) return;
const inMenu = document.body.classList.contains('no-run');
const modal = d2edEl('div', { class: 'd2ed-modal' });
const close = () => modal.remove();
const ok = () => {
try { localStorage.setItem(D2ED_UNLOCK_KEY, '1'); } catch (e) { console.warn('無法啟用：' + e); return; }
if (!inMenu) { close(); d2edRender(); return; }
try {
const write = () => { const save = d2edReadSave(); save.leaderboard = { ...save.leaderboard, off: true }; localStorage.setItem(D2ED_SAVE_KEY, JSON.stringify(save)); };
write();
addEventListener('pagehide', write);
} catch (e) { console.warn('存檔寫入失敗：' + e); return; }
location.reload();
};
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '確認啟用修改功能' },
d2edEl('b', {}, '修改後無法上排行榜！確認使用嗎？'),
d2edEl('ul', {},
d2edEl('li', {}, '會自動關閉遊戲的「傳送我的紀錄」（排行榜上傳），之後維持關閉。'),
d2edEl('li', {}, '已經在排行榜上的紀錄不受影響。'),
d2edEl('li', {}, !inMenu ? '確認後馬上可以修改這一局的人物（不用離開遊戲）。'
: window.__D2ZH_DESKTOP ? '確認後遊戲會重新載入，中文會自動恢復。' : '確認後頁面會重新載入，要再點一次書籤才會出現按鈕。')),
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: ok }, '確認'),
d2edEl('button', { type: 'button', onclick: close }, '取消'))));
card.append(modal);
}
function d2edConfirmRelock() {
const card = D2ED.panel && D2ED.panel.querySelector('.d2ed-card');
if (!card || card.querySelector('.d2ed-modal')) return;
const modal = d2edEl('div', { class: 'd2ed-modal' });
const close = () => modal.remove();
const relock = () => { try { localStorage.setItem(D2ED_UNLOCK_KEY, '0'); } catch (_) { } close(); d2edRender(); };
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '確認關閉修改功能' },
d2edEl('b', {}, '關閉修改功能？'),
d2edEl('p', { style: 'margin: 6px 0; color: #d8d0c0' }, '隱藏人物和永久升級的修改區塊。之後要用，再按「人物修改」就會出現。'),
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: relock }, '確認'),
d2edEl('button', { type: 'button', onclick: close }, '取消'))));
card.append(modal);
}
function d2edEditTitle(title) {
return d2edEl('h3', { style: 'display: flex; align-items: center; justify-content: space-between; gap: 8px' }, title,
d2edEl('button', { type: 'button', style: 'flex: none; font-size: 13px; font-weight: normal', onclick: d2edConfirmRelock }, '關閉修改功能'));
}
const D2GAME = { proto: null, game: null, tries: 0 };
const D2FORGE_KEY = 'd2zh:forgeSure';
const D2FORGE_SHOW = true;
const D2IE_AFFIX_SHOW = true;
function d2forgeSureOn() {
if (!D2FORGE_SHOW) return false;
try { return localStorage.getItem(D2FORGE_KEY) !== '0'; } catch (_) { return true; }
}
function d2gameUrls() {
return [...new Set([...performance.getEntriesByType('resource').map(e => e.name), ...[...document.querySelectorAll('script[src]')].map(e => e.src), ...[...document.querySelectorAll('link[rel=modulepreload]')].map(e => e.href)])].filter(n => /\/assets\/[^/]+\.js(\?|$)/.test(n) && !/\/ko-/.test(n));
}
async function d2gameInstall() {
if (D2GAME.proto) return true;
const urls = d2gameUrls();
const first = urls.filter(u => /\/Game-[\w-]+\.js/.test(u));
for (const url of [...first, ...urls.filter(u => !first.includes(u))]) {
let m;
try { m = await Promise.race([import(url), new Promise((_, no) => setTimeout(no, 3000))]); } catch (_) { continue; }
for (const v of Object.values(m)) {
const P = v && typeof v === 'function' && v.prototype;
if (P && typeof P.forgeTry === 'function' && typeof P.tick === 'function' && typeof P.changeGear === 'function') { d2gamePatch(P); return true; }
}
if (first.includes(url)) continue;
}
if (++D2GAME.tries < 10) setTimeout(d2gameInstall, 3000);
return false;
}
function d2gamePatch(P) {
if (P.__d2zhPatched) { D2GAME.proto = P; return; }
P.__d2zhPatched = true;
D2GAME.proto = P;
const rawTick = P.tick;
P.tick = function () { D2GAME.game = this; return rawTick.apply(this, arguments); };
const rawTry = P.forgeTry;
P.forgeTry = async function (cls, level, act) {
D2GAME.game = this;
if (!d2forgeSureOn() || (act !== 'temper' && act !== 'hellforge')) return rawTry.apply(this, arguments);
if (act === 'temper') {
let r;
for (let i = 0; i < 60; i++) {
const snap = d2forgeEssenceSnap(this.save);
r = await rawTry.apply(this, arguments);
if (!r || r.text !== 'The temper failed') return r;
if (!d2forgeEssenceRestore(this, cls, snap)) return r;
}
return r;
}
const before = d2gameFindItem(this.save, this.anvil);
const t0 = before && before.forge && before.forge.t ? { ...before.forge.t } : null;
const r = await rawTry.apply(this, arguments);
if (r && r.text === 'All tempers lost' && t0 && Object.keys(t0).length) {
const it = d2gameFindItem(this.save, this.anvil);
if (it) {
const t = {};
for (const [k, n] of Object.entries(t0)) t[k] = Math.min(n * 2, 1e5);
this.changeGear(cls, () => { it.forge = { ...(it.forge || {}), t, hf: 1, g: 1 }; });
return { ...r, text: 'All tempers doubled', color: 'gold' };
}
}
return r;
};
}
const D2FORGE_ESSENCE = 'Burning Essence of Terror';
const d2forgeEssences = save => Array.isArray(save && save.essences) ? save.essences : [];
const d2forgeEssenceCount = save => d2forgeEssences(save).reduce((n, v) => n + (v && v.base === D2FORGE_ESSENCE ? v.count || 1 : 0), 0);
function d2forgeEssenceSnap(save) {
return { count: d2forgeEssenceCount(save), list: JSON.parse(JSON.stringify(d2forgeEssences(save).filter(v => v && v.base === D2FORGE_ESSENCE))) };
}
function d2forgeEssenceRestore(game, cls, snap) {
if (!snap.list.length || d2forgeEssenceCount(game.save) >= snap.count || typeof game.changeGear !== 'function') return false;
game.changeGear(cls, () => {
const keep = d2forgeEssences(game.save).filter(v => v && v.base !== D2FORGE_ESSENCE);
const list = JSON.parse(JSON.stringify(snap.list));
if (Array.isArray(game.save.essences)) game.save.essences.splice(0, game.save.essences.length, ...list, ...keep);
else game.save.essences = [...list, ...keep];
});
return true;
}
function d2gameFindItem(save, id) {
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
function d2edForgeSection() {
const on = d2forgeSureOn();
const toggle = () => {
try { localStorage.setItem(D2FORGE_KEY, on ? '0' : '1'); } catch (e) { console.warn('無法儲存設定：' + e); return; }
d2edRender(); d2edToast(on ? '鐵砧必定成功已關閉' : '鐵砧必定成功已開啟');
};
const game = d2ieGame();
const ready = !!game;
return d2edEl('section', { class: 'd2ed-sec' }, d2edEl('div', { class: 'd2ed-row' }, d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: d2ecConfirm }, '裝備創造')),
D2FORGE_SHOW ? d2edEl('p', { class: 'd2ed-note' }, '鐵砧必定成功：淬鍊失敗時自動退回精華再試，直到成功；地獄熔爐一定是「淬鍊全部加倍」。') : null,
D2FORGE_SHOW ? d2edEl('div', { class: 'd2ed-row' }, d2edEl('button', { type: 'button', class: on ? '' : 'd2ed-main', onclick: toggle }, on ? '關閉鐵砧必定成功' : '開啟鐵砧必定成功'),
d2edEl('span', { class: 'd2ed-note', style: 'align-self: center' }, on ? '目前：開啟' : '目前：關閉')) : null,
d2edEl('p', { class: 'd2ed-note' }, D2IE_AFFIX_SHOW ? '選身上或物品欄的裝備，直接指定每一行的強化次數，或自己挑選、調整裝備上的詞綴。' : '選身上或物品欄的裝備，直接指定每一行能力的強化次數（跟恰西鐵砧一樣，每件最多 10 次）。'),
d2edEl('div', { class: 'd2ed-row' }, d2edEl('button', { type: 'button', class: 'd2ed-main', ...(!ready && { disabled: '' }), onclick: d2ieShow }, '裝備修改'),
ready ? null : d2edEl('span', { class: 'd2ed-note', style: 'align-self: center' }, '選好英雄（進營地或遊戲中）後才能使用')));
}

/* ================= 完整移植自 V14 大神系統：裝備修改 (D2IE) ================= */
const D2IE_TEMPER_MAX = 10;
const D2IE_SLOT = { weapon: '武器', shield: '副手', helm: '頭盔', head: '頭盔', body: '身體護甲', armor: '身體護甲', gloves: '手套', belt: '腰帶', boots: '靴子', amulet: '護身符', ring: '戒指', ring1: '左戒指', ring2: '右戒指', ringLeft: '左戒指', ringRight: '右戒指' };
const D2IE = { overlay: null, pick: null, pools: new Map() };
const D2IE_IS_AFF = m => !m.implicit && !m.auto && !m.staff;

function d2ieGame() {
const g = D2GAME.game;
return g && g.kit && g.save ? g : null;
}
function d2ieEntries() {
const g = d2ieGame();
if (!g) return [];
const kit = g.kit.id, save = g.save, out = [];
const ok = it => it && typeof it === 'object' && typeof it.base === 'string' && it.id && it.type !== 'quest' && it.type !== 'essence' && Array.isArray(it.mods);
for (const [slot, it] of Object.entries((save.equippedByClass || {})[kit] || {})) if (ok(it)) out.push({ where: '身上・' + (D2IE_SLOT[slot] || slot), item: it });
const sets = (save.weaponSets || {})[kit];
if (sets && typeof sets === 'object') for (const [slot, it] of Object.entries(sets)) if (ok(it)) out.push({ where: '副武器組・' + (D2IE_SLOT[slot] || slot), item: it });
for (const it of (save.inventoryByClass || {})[kit] || []) if (ok(it)) out.push({ where: '物品欄', item: it });
return out;
}
function d2ieLevel() {
const g = d2ieGame();
return (D2ED.player && D2ED.player.level) || (g && g.world && g.world.player && g.world.player.level) || 1;
}
function d2ieAnvilLines(item) {
const f = D2EC.api && D2EC.api.anvilLines;
if (!f) return null;
try { return f(item, 0, d2ieLevel(), 1).lines || []; } catch (_) { return null; }
}
function d2ieTemperCap(item) {
return item.forge && item.forge.hf ? D2IE_TEMPER_MAX * 2 : D2IE_TEMPER_MAX;
}
function d2ieModName(stat) {
return d2ecTr(stat);
}
function d2ieModText(item, mod) {
const lines = d2ieAnvilLines({ ...item, mods: [mod], stats: undefined, bonus: undefined, forge: undefined, sockets: undefined, socketed: undefined, rarity: 'magic' });
const text = lines && lines.map(l => l.text).filter(Boolean).join('、');
return text ? d2ecTr(text) : `${d2ieModName(mod.stat)} ${mod.value}`;
}
function d2ieAffixPool(base) {
if (D2IE.pools.has(base)) return D2IE.pools.get(base);
const pool = new Map();
for (const roll of (D2EC.api && D2EC.api.rollers) || []) {
for (let n = 0; n < 600; n++) {
let it;
try { it = roll({ base }, 1 + (n % 99), 99, undefined); } catch (_) { break; }
if (!it || (it.rarity !== 'magic' && it.rarity !== 'rare')) continue;
for (const m of it.mods || []) {
if (!D2IE_IS_AFF(m) || typeof m.stat !== 'string' || typeof m.value !== 'number') continue;
const p = pool.get(m.stat);
if (!p) pool.set(m.stat, { stat: m.stat, lo: m.value, hi: m.value, mod: { ...m } });
else { p.lo = Math.min(p.lo, m.value); p.hi = Math.max(p.hi, m.value); }
}
}
}
D2IE.pools.set(base, pool);
return pool;
}
function d2ieChange(item, fn) {
const g = d2ieGame();
if (!g) return false;
g.changeGear(g.kit.id, () => fn(item));
return true;
}
function d2ieReplace(item, next) {
delete next.roll;
let ready = null;
try { ready = D2EC.api.normalize(JSON.parse(JSON.stringify(next))); } catch (_) { ready = null; }
if (!ready) return false;
return d2ieChange(item, it => {
for (const k of Object.keys(it)) delete it[k];
Object.assign(it, ready);
});
}
function d2ieClose() {
if (!D2IE.overlay) return;
D2IE.overlay.remove();
D2IE.overlay = null;
D2IE.pick = null;
}
function d2ieMsg(text, bad) {
const msg = D2IE.overlay && D2IE.overlay.querySelector('.d2ec-editor .d2ec-msg');
if (!msg) return;
msg.textContent = text;
msg.style.color = bad ? '#ff8a7a' : '';
clearTimeout(msg._h);
msg._h = setTimeout(() => { msg.textContent = ''; }, 4000);
}
async function d2ieShow() {
if (D2IE.overlay || D2EC.overlay) return;
if (!d2ieGame()) { d2edToast('還沒抓到遊戲資料，請進營地或遊戲後再試'); return; }
const list = d2edEl('div', { class: 'd2ec-results' }, d2edEl('p', { class: 'd2ec-hint' }, '讀取裝備資料中…'));
const overlay = D2IE.overlay = d2edEl('div', { id: 'd2ec-overlay', role: 'dialog', 'aria-label': '裝備修改' },
d2edEl('div', { class: 'd2ec-head' }, d2edEl('b', {}, '裝備修改'), d2edEl('span', { class: 'd2ec-grow' }),
d2edEl('button', { type: 'button', class: 'd2ec-x', 'aria-label': '關閉', onclick: d2ieClose }, '×')),
d2edEl('div', { class: 'd2ec-main' }, list, d2edEl('div', { class: 'd2ec-editor' }, d2edEl('p', { class: 'd2ec-hint' }, '從左邊選一件裝備。'))));
for (const type of ['keydown', 'keyup', 'keypress']) overlay.addEventListener(type, e => {
e.stopPropagation();
if (type === 'keydown' && e.key === 'Escape') d2ieClose();
});
document.body.append(overlay);
const api = await d2ecLoad();
if (D2IE.overlay !== overlay) return;
if (!api) { list.replaceChildren(d2edEl('p', { class: 'd2ec-hint' }, '讀不到遊戲的裝備資料。')); return; }
d2ieList();
const entries = d2ieEntries();
if (entries.length) d2ieSelect(entries[0].item);
}
function d2ieList() {
const list = D2IE.overlay && D2IE.overlay.querySelector('.d2ec-results');
if (!list) return;
const entries = d2ieEntries();
if (!entries.length) { list.replaceChildren(d2edEl('p', { class: 'd2ec-hint' }, '身上和物品欄沒有可以修改的裝備。')); return; }
list.replaceChildren(...entries.map(en => {
const it = en.item;
const b = d2edEl('button', { type: 'button', class: 'd2ec-result d2ec-r-' + it.rarity, onclick: () => d2ieSelect(it) },
d2ecIcon(it.rarity, it.name, it.base), d2edEl('span', {}, d2ecTr(it.name), d2edEl('small', {}, en.where)));
b.classList.toggle('on', D2IE.pick === it);
return b;
}));
}
function d2ieSelect(item) {
D2IE.pick = item;
d2ieList();
const box = D2IE.overlay.querySelector('.d2ec-editor');
const rarityZh = { normal: '普通', magic: '魔法', rare: '稀有', unique: '獨特', set: '套裝', runeword: '符文之語', crafted: '打造' }[item.rarity] || item.rarity;
const head = d2edEl('div', { class: 'd2ec-title d2ec-r-' + item.rarity }, d2ecIcon(item.rarity, item.name, item.base),
d2edEl('div', {}, d2edEl('b', {}, d2ecTr(item.name)), d2edEl('small', {}, `${rarityZh}・${d2ecTr(item.base)}`)));
box.replaceChildren(head, ...d2ieTemperPart(item), ...(D2IE_AFFIX_SHOW ? d2ieAffixPart(item) : []), d2edEl('div', { class: 'd2ec-actions' }, d2edEl('span', { class: 'd2ec-msg' })));
}
function d2ieTemperPart(item) {
const out = [d2edEl('h4', {}, '指定強化')];
const lines = d2ieAnvilLines(item);
if (!lines) { out.push(d2edEl('p', { class: 'd2ec-fixed' }, '讀不到鐵砧的資料，這個版本無法指定強化。')); return out; }
const rows = lines.filter(l => l.key);
if (!rows.length) { out.push(d2edEl('p', { class: 'd2ec-fixed' }, '這件裝備沒有可以強化的能力。')); return out; }
const held = (item.forge && item.forge.t) || {};
const cap = d2ieTemperCap(item);
const reads = [];
const total = d2edEl('p', { class: 'd2ec-range', style: 'margin: 4px 0' });
const showTotal = () => {
const sum = reads.reduce((a, [, read]) => a + read(), 0);
total.textContent = `合計 ${sum} / ${cap} 次`;
total.style.color = sum > cap ? '#ff8a7a' : '';
};
for (const l of rows) {
const row = d2ecNumberRow(v => `${d2ecTr(l.text)}（強化 ${v} 次）`, 0, cap, Math.min(cap, held[l.key] || 0), read => reads.push([l.key, read]));
row.querySelector('input').addEventListener('input', showTotal);
out.push(row);
}
showTotal();
out.push(total);
const apply = clear => {
const t = {};
if (!clear) for (const [key, read] of reads) { const n = read(); if (n > 0) t[key] = n; }
const sum = Object.values(t).reduce((a, b) => a + b, 0);
if (sum > cap) { d2ieMsg(`強化合計 ${sum} 次，超過上限 ${cap} 次，沒有套用`, true); return; }
const ok = d2ieChange(item, it => {
const f = { ...(it.forge || {}) };
if (Object.keys(t).length) f.t = t; else delete f.t;
if (Object.keys(f).length) it.forge = f; else delete it.forge;
});
if (!ok) { d2ieMsg('找不到遊戲資料，沒有套用', true); return; }
d2ieSelect(item);
d2ieMsg(clear ? '已清除所有強化' : '已套用強化');
};
out.push(d2edEl('p', { class: 'd2ec-range', style: 'margin: 4px 0' }, cap > D2IE_TEMPER_MAX ? '數量型能力每強化一次 +20%（至少 +1），技能等級每次 +1 級。這件經過地獄熔爐加倍，上限是 20 次。' : '數量型能力每強化一次 +20%（至少 +1），技能等級每次 +1 級。每件最多 10 次，跟恰西擴鑽一樣。'),
d2edEl('div', { class: 'd2ed-row', style: 'margin: 6px 0' },
d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: () => apply(false) }, '套用強化'),
d2edEl('button', { type: 'button', onclick: () => apply(true) }, '全部清除')));
return out;
}
function d2ieAffixPart(item) {
const out = [d2edEl('h4', {}, '詞綴')];
if (item.stats) return out.concat(d2ieStatsPart(item));
if (item.rarity !== 'magic' && item.rarity !== 'rare') {
out.push(d2edEl('p', { class: 'd2ec-fixed' }, '普通品質的裝備沒有詞綴。'));
return out;
}
const pool = d2ieAffixPool(item.base);
const keep = item.mods.filter(m => !D2IE_IS_AFF(m));
const rows = item.mods.filter(D2IE_IS_AFF).map(m => ({ mod: { ...m } }));
const wrap = d2edEl('div', {});
const keepValues = () => { for (const r of rows) if (r.read) r.mod.value = r.read(); };
const draw = () => {
wrap.replaceChildren();
rows.forEach((r, k) => {
const p = pool.get(r.mod.stat);
const lo = Math.min(1, r.mod.value), hi = Math.max(p ? p.hi : r.mod.value, r.mod.value);
const del = d2edEl('button', { type: 'button', onclick: () => { keepValues(); rows.splice(k, 1); draw(); } }, '移除');
const row = d2ecNumberRow(v => d2ieModText(item, { ...r.mod, value: v }), lo, hi, r.mod.value, read => { r.read = read; });
row.append(del);
wrap.append(row);
});
if (!rows.length) wrap.append(d2edEl('p', { class: 'd2ec-fixed' }, '（沒有詞綴）'));
};
draw();
const opts = [...pool.values()].map(p => [p.stat, d2ieModText(item, { ...p.mod, value: p.hi })]).sort((a, b) => a[1].localeCompare(b[1], 'zh-Hant'));
const pick = d2edEl('select', {}, d2edEl('option', { value: '' }, opts.length ? '選擇要加入的詞綴…' : '找不到這種底材的詞綴資料'),
...opts.map(([v, t]) => d2edEl('option', { value: v }, t)));
const add = () => {
const p = pool.get(pick.value);
if (!p) return;
keepValues();
rows.push({ mod: { ...p.mod, value: p.hi } });
pick.value = '';
draw();
};
const limit = item.rarity === 'magic' ? '魔法物品原本最多 2 條詞綴（前綴、後綴各一）。' : '稀有物品原本最多 6 條詞綴（前綴、後綴各三）。';
const apply = () => {
const affixes = rows.map(r => ({ ...r.mod, value: r.read ? r.read() : r.mod.value }));
const min = affixes.find(m => /MinDamage$|mindam$/.test(m.stat));
if (min) for (const m of affixes) if (m.stat === min.stat.replace(/Min/, 'Max').replace(/min/, 'max') && m.value < min.value) m.value = min.value;
const next = { ...JSON.parse(JSON.stringify(item)), mods: [...keep.map(m => ({ ...m })), ...affixes] };
const t = item.forge && item.forge.t;
if (t) {
const used = new Set(), moved = {};
for (const [key, n] of Object.entries(t)) {
if (key[0] !== 'm') { moved[key] = n; continue; }
const old = item.mods[Number(key.slice(1))];
const at = old ? next.mods.findIndex((m, i) => !used.has(i) && m.stat === old.stat && !!m.implicit === !!old.implicit) : -1;
if (at >= 0) { used.add(at); moved['m' + at] = n; }
}
next.forge = { ...next.forge };
if (Object.keys(moved).length) next.forge.t = moved; else delete next.forge;
if (!Object.keys(next.forge).length) delete next.forge;
}
if (!d2ieReplace(item, next)) { d2ieMsg('遊戲不接受這樣的詞綴組合，沒有套用', true); return; }
d2ieSelect(item);
d2ieMsg('已套用詞綴');
};
out.push(wrap, d2edEl('label', { class: 'd2ec-row' }, pick, d2edEl('button', { type: 'button', onclick: add }, '加入')),
d2edEl('p', { class: 'd2ec-range', style: 'margin: 4px 0' }, `數值上限是這種底材掉落時出現過的最大值。${limit}遊戲不接受的組合會顯示「沒有套用」，裝備不會被改。`),
d2edEl('div', { class: 'd2ec-row', style: 'margin: 6px 0' }, d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: apply }, '套用詞綴')));
return out;
}
function d2ieStatsPart(item) {
const api = D2EC.api;
const def = api.all && api.all.find(d => d.rarity === item.rarity && d.name === item.name);
let groups = null;
const clone = JSON.parse(JSON.stringify(item));
try { if (def) groups = d2ecGroups(def, item.base, clone); } catch (_) { groups = null; }
if (!groups) return [d2edEl('p', { class: 'd2ec-fixed' }, '這件裝備的能力和物品表對不起來，無法調整。')];
const out = [];
for (const g of groups) {
const stats = g.at === 'stats' ? clone.stats : clone.bonus[g.at];
if (g.tag) out.push(d2edEl('h4', {}, g.tag));
for (const row of g.rows) {
const cur = stats[row.slots[0].i][row.slots[0].field];
if (d2ecLineTexts(row.idxs.map(i => ({ ...stats[i] }))).length) {
out.push(d2ecNumberRow(v => d2ecRowText(row, stats, v), row.lo, row.hi, Math.min(row.hi, Math.max(row.lo, Math.trunc(cur))), read => { row.read = read; }));
}
}
for (const line of d2ecLineTexts(g.fixed.map(s => ({ ...s })))) out.push(d2edEl('p', { class: 'd2ec-fixed' }, line));
}
const apply = () => {
const next = JSON.parse(JSON.stringify(item));
for (const g of groups) {
const stats = g.at === 'stats' ? next.stats : next.bonus[g.at];
for (const row of g.rows) if (row.read) for (const s of row.slots) stats[s.i][s.field] = row.read();
}
if (!d2ieReplace(item, next)) { d2ieMsg('遊戲不接受這些數值，沒有套用', true); return; }
d2ieSelect(item);
d2ieMsg('已套用詞綴');
};
out.push(d2edEl('p', { class: 'd2ec-range', style: 'margin: 4px 0' }, '每一行可以在這件裝備的能力範圍內調整。'),
d2edEl('div', { class: 'd2ec-row', style: 'margin: 6px 0' }, d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: apply }, '套用詞綴')));
return out;
}
/* ================= 裝備修改移植區塊結束 ================= */

const D2EC = { api: null, overlay: null, sel: null, cat: 'head' };
const D2EC_GRID = { columns: 10, rows: 4 };
const D2EC_FIXED_FUNCS = new Set([15, 16, 11, 19]);
const D2EC_RARITY = { unique: '獨特', set: '套裝', runeword: '符文之語', misc: '道具', base: '底材', crafted: '打造' };
const D2EC_MISC = [
{ name: 'Key of Terror', base: 'pk1', kind: 'quest', max: 50 }, { name: 'Key of Hate', base: 'pk2', kind: 'quest', max: 50 }, { name: 'Key of Destruction', base: 'pk3', kind: 'quest', max: 50 },
{ name: 'Mephisto\'s Brain', base: 'mbr', kind: 'quest', max: 50 }, { name: 'Diablo\'s Horn', base: 'dhn', kind: 'quest', max: 50 }, { name: 'Baal\'s Eye', base: 'bey', kind: 'quest', max: 50 },
{ name: 'Burning Essence of Terror', base: 'Burning Essence of Terror', kind: 'essence', max: 99 },
{ name: 'Charged Essence of Hatred', base: 'Charged Essence of Hatred', kind: 'essence', max: 99 }, { name: 'Festering Essence of Destruction', base: 'Festering Essence of Destruction', kind: 'essence', max: 99 },
];
const d2ecBaseLabel = def => def.rarity === 'misc' ? (def.kind === 'essence' ? '精華' : '鑰匙／器官') : def.rarity === 'base' ? '無能力底材' : def.rarity === 'crafted' ? '工欲善其事' : d2ecTr(def.base);
const D2EC_PLAIN_TYPES = ['weapon', 'shield', 'head', 'body', 'gloves', 'belt', 'boots'];
function d2ecPlainItem(base) {
let src = null;
for (const roll of D2EC.api.rollers || []) {
for (let i = 0; i < 40 && !src; i++) {
let it;
try { it = roll({ base }, 99, 99, undefined); } catch (_) { break; }
if (it && it.base === base && (it.rarity === 'magic' || it.rarity === 'rare')) src = it;
}
if (src) break;
}
const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const type = src ? src.type : undefined;
const mods = src ? (src.mods || []).filter(m => m.implicit && !m.auto && !m.staff).map(m => ({ ...m })) : [];
return { id, base, type, rarity: 'normal', name: base, level: 1, mods };
}
function d2ecMiscItem(def, count) {
const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
if (def.kind === 'quest') return { id, base: def.base, type: 'quest', rarity: 'unique', name: def.name, level: 0, mods: [] };
return { id, base: def.base, type: 'essence', rarity: 'normal', name: def.name, level: 85, mods: [], ...(count > 1 && { count }) };
}
function d2ecWorldInstall() {
if (Object.prototype.hasOwnProperty('tristram')) return;
Object.defineProperty(Object.prototype, 'tristram', {
configurable: true, enumerable: false,
get() { if (this && Array.isArray(this.pickups) && typeof this.carry === 'function') { D2ED.world = this; d2lootWrap(this); } return undefined; },
set(v) { Object.defineProperty(this, 'tristram', { value: v, writable: true, enumerable: true, configurable: true }); },
});
}
const D2LOOT_CAP = { zhSellMagic: 1, zhSellRare: 2 };
const D2LOOT_LABEL = { zhSellMagic: 'SELL MAGIC AND BELOW', zhSellRare: 'SELL RARE AND BELOW' };
const D2LOOT_GEAR = new Set(['weapon', 'shield', 'quiver', 'head', 'body', 'gloves', 'belt', 'boots', 'ring', 'amulet', 'charm', 'jewel']);
const D2LOOT_KEY = 'd2zh:lootExt';
const D2LOOT = { ready: false, forClass: null, mode: 'sc', mirror: { sc: {}, hc: {} }, done: {}, live: {}, pending: null };
const d2lootIsExt = (rule, v) => D2LOOT_CAP[v] !== undefined || (rule === 'codex' && v === 'keep');
const d2lootIsSave = o => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, 'inventoryByClass') && Object.prototype.hasOwnProperty.call(o, 'gold');
const d2lootModeOf = save => save && save.mode === 'hc' ? 'hc' : 'sc';
function d2lootExtRows(filter) {
const out = {};
if (filter && typeof filter === 'object') for (const [rule, v] of Object.entries(filter)) if (d2lootIsExt(rule, v)) out[rule] = v;
return out;
}
function d2lootSaveMirror() {
try { localStorage.setItem(D2LOOT_KEY, JSON.stringify(D2LOOT.mirror)); } catch (_) { }
}
function d2lootRestore(filter, mode) {
for (const [rule, v] of Object.entries(D2LOOT.mirror[mode] || {})) if (filter[rule] === undefined) filter[rule] = v;
D2LOOT.done[mode] = true;
D2LOOT.live[mode] = filter;
}
function d2lootSync(mode, filter) {
const rows = d2lootExtRows(filter);
if (JSON.stringify(rows) !== JSON.stringify(D2LOOT.mirror[mode] || {})) { D2LOOT.mirror[mode] = rows; d2lootSaveMirror(); }
}
function d2lootValue(filter, rule) {
const v = filter && filter[rule];
return v !== undefined ? v : rule === 'charm' || rule === 'jewel' ? 'keep' : 'pick';
}
function d2lootDecide(world, item, r) {
if (d2lootIsExt('codex', r)) r = 'pick';
if (r !== 'pick' || !item || item.type === 'essence' || !D2LOOT_GEAR.has(item.type)) return r;
const rank = { normal: 0, magic: 1, rare: 2 }[item.rarity];
if (rank === undefined) return r;
const filter = D2LOOT.live[D2LOOT.mode] !== undefined ? D2LOOT.live[D2LOOT.mode] : D2LOOT.mirror[D2LOOT.mode];
const rows = rank > 0 ? [item.rarity, item.type] : [item.type];
let forClass = true;
const cls = world && world.player && world.player.cls;
if (D2LOOT.forClass && cls) { try { forClass = !!D2LOOT.forClass(item, cls); } catch (_) { } }
if (!forClass) rows.push('other');
const vals = rows.map(row => d2lootValue(filter, row));
if (vals.includes('keep')) return r;
return vals.some(v => D2LOOT_CAP[v] !== undefined && rank <= D2LOOT_CAP[v]) ? 'sell' : r;
}
function d2lootWrap(world) {
if (!world || typeof world.loot !== 'function' || world.loot.__d2zhLoot) return;
const orig = world.loot;
const wrapped = function (item) {
const r = orig.apply(this, arguments);
if (!D2LOOT.ready) return r;
try { return d2lootDecide(world, item, r); } catch (_) { return r; }
};
wrapped.__d2zhLoot = true;
world.loot = wrapped;
}
function d2lootInstall() {
try { const m = JSON.parse(localStorage.getItem(D2LOOT_KEY) || 'null'); if (m && typeof m === 'object') D2LOOT.mirror = { sc: m.sc || {}, hc: m.hc || {} }; } catch (_) { }
try { D2LOOT.mode = localStorage.getItem('d2-survivors/mode/v1') === 'hardcore' ? 'hc' : 'sc'; } catch (_) { }
if (!Object.prototype.hasOwnProperty('lootFilter')) {
Object.defineProperty(Object.prototype, 'lootFilter', {
configurable: true, enumerable: false,
get() {
if (!D2LOOT.ready || !d2lootIsSave(this)) return undefined;
const mode = d2lootModeOf(this);
if (D2LOOT.done[mode] || mode !== D2LOOT.mode || !Object.keys(D2LOOT.mirror[mode] || {}).length) return undefined;
const filter = {};
Object.defineProperty(this, 'lootFilter', { value: filter, writable: true, enumerable: true, configurable: true });
d2lootRestore(filter, mode);
return filter;
},
set(v) { Object.defineProperty(this, 'lootFilter', { value: v, writable: true, enumerable: true, configurable: true }); },
});
}
const rawStringify = JSON.stringify;
JSON.stringify = function (v) {
if (v && typeof v === 'object' && Object.prototype.hasOwnProperty.call(v, 'seal') && v.seal === undefined && d2lootIsSave(v)) {
D2LOOT.pending = { mode: d2lootModeOf(v), filter: Object.prototype.hasOwnProperty.call(v, 'lootFilter') ? v.lootFilter : null };
}
return rawStringify.apply(this, arguments);
};
const rawSet = Storage.prototype.setItem;
Storage.prototype.setItem = function (key, value) {
const p = D2LOOT.pending;
if (p && this === window.localStorage && /^d2-survivors\/(save|hc)\/v1$/.test(key)) {
D2LOOT.pending = null;
if (D2LOOT.ready) {
D2LOOT.mode = p.mode;
const filter = p.filter && typeof p.filter === 'object' ? p.filter : null;
if (!D2LOOT.done[p.mode]) {
if (filter) d2lootRestore(filter, p.mode);
else if (!Object.keys(D2LOOT.mirror[p.mode] || {}).length) D2LOOT.done[p.mode] = true;
} else {
D2LOOT.live[p.mode] = filter;
d2lootSync(p.mode, filter);
}
}
}
return rawSet.apply(this, arguments);
};
d2lootSetup().catch(() => { });
}
async function d2lootSetup() {
const urls = [...new Set([...performance.getEntriesByType('resource').map(e => e.name), ...[...document.querySelectorAll('script[src]')].map(e => e.src), ...[...document.querySelectorAll('link[rel=modulepreload]')].map(e => e.href)])].filter(n => /\/assets\/[^/]+\.js(\?|$)/.test(n) && !/\/ko-/.test(n));
const mods = await Promise.all(urls.map(url => Promise.race([import(url), new Promise((_, no) => setTimeout(no, 3000))]).catch(() => null)));
let cycle = null, labels = null;
for (const m of mods) for (const v of m ? Object.values(m) : []) {
if (typeof v === 'function') {
const s = Function.prototype.toString.call(v);
if (/\.indexOf\(\w+\(e,t\)\)\+n\+(\w+)\.length\)%\1\.length\]/.test(s)) cycle = v;
else if (/^function \w+\(e,t\)\{let n=\w+\.get\(e\.base\);return!!n&&\w+\(t,n\)&&\w+\(e\)\.every\(e=>e===t\)\}$/.test(s)) D2LOOT.forClass = v;
} else if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.pick === 'string' && typeof v.keep === 'string' && typeof v.hidesell === 'string') labels = v;
}
if (!cycle || !labels) throw new Error('loot filter not found');
const grab = rule => {
const seen = [], rawIndexOf = Array.prototype.indexOf;
Array.prototype.indexOf = function () { if (rawIndexOf.call(this, 'hidesell') >= 0) seen.push(this); return rawIndexOf.apply(this, arguments); };
try { cycle({}, rule, 1); } finally { Array.prototype.indexOf = rawIndexOf; }
return seen[0];
};
const common = grab('magic'), codex = grab('codex');
if (!common || !codex || common === codex || Object.isFrozen(common) || Object.isFrozen(codex)) throw new Error('loot filter lists not found');
for (const v of Object.keys(D2LOOT_CAP)) { if (!common.includes(v)) common.push(v); if (!codex.includes(v)) codex.push(v); }
if (!codex.includes('keep')) codex.splice(1, 0, 'keep');
Object.assign(labels, D2LOOT_LABEL);
D2LOOT.ready = true;
if (D2ED.world) d2lootWrap(D2ED.world);
}
function d2ecTr(s) {
try { return (window.D2I18N && window.D2I18N.translate(s)) || s; } catch (_) { return s; }
}
async function d2ecLoad() {
if (D2EC.api && D2EC.api.ready) return D2EC.api;
const urls = [...new Set([...performance.getEntriesByType('resource').map(e => e.name), ...[...document.querySelectorAll('script[src]')].map(e => e.src), ...[...document.querySelectorAll('link[rel=modulepreload]')].map(e => e.href)])].filter(n => /\/assets\/[^/]+\.js(\?|$)/.test(n) && !/\/ko-/.test(n));
const exportsAll = [];
const mods = await Promise.all(urls.map(url => Promise.race([import(url), new Promise((_, no) => setTimeout(no, 3000))]).catch(() => null)));
for (const m of mods) if (m) exportsAll.push(...Object.values(m));
const fns = exportsAll.filter(v => typeof v === 'function').map(f => [f, Function.prototype.toString.call(f)]);
const find = test => (fns.find(([f, src]) => test(src, f)) || [])[0];
const api = D2EC.api = {
tables: find(s => /uniques:\w+\.uniques,bases:\w+\.bases/.test(s)),
normalize: find(s => s.includes("Wirt's Leg") && s.includes('`quest`') && s.includes('stats:')),
lines: find(s => s.includes('strModEnhancedDamage') && s.includes('priority')),
runewordStats: find((s, f) => f.length === 4 && /\.runewords\?\.\[/.test(s) && /\.runes\[/.test(s) && s.includes('flatMap') && !s.includes('reduce')),
size: find(s => /\.size\?\?\[1,1\]/.test(s)),
baseInfo: find(s => /itype:\w+\.itype/.test(s) && s.includes('bothHands')),
isType: find((s, f) => f.length === 2 && s.includes('.equiv')),
anvilLines: find(s => s.includes('hellforge:{open:') || (s.includes('hellforge:(()=>') && s.includes('temper:{open:'))),
makers: fns.filter(([f, s]) => f.length === 3 && /\.roll=\[\d,/.test(s)).map(([f]) => f),
cats: exportsAll.find(v => Array.isArray(v) && v[0] && Array.isArray(v[0].uniques) && v[0].label),
make: {},
craftMake: find((s, f) => f.length === 5 && s.includes('rarity:`crafted`') && s.includes('craft:{lines:')),
craftLines: find((s, f) => f.length === 2 && /return\[\];let \w[\w$]*=[\w$]+\([\w$]+,[\w$]+\)\.map\([\w$]+\)\.filter\(/.test(s) && s.includes('`sockets`')),
craftBases: find((s, f) => f.length === 1 && s.includes('return[...new Set([...') && /\.map\([\w$]+=>[\w$]+\[1\]\)\.filter\(/.test(s)),
rollers: fns.filter(([f, s]) => f.length === 4 && (/\?`rare`:`magic`/.test(s) || /\.get\(\w+\.base\),`rare`,/.test(s))).map(([f]) => f),
};
const runewords = exportsAll.find(v => Array.isArray(v) && v[0] && Array.isArray(v[0].runes) && Array.isArray(v[0].types));
const bestBase = find((s, f) => f.length === 1 && /Math\.max\(\w+\.lvl,41\)/.test(s));
if (!api.tables || !api.normalize || !api.lines || !api.runewordStats || !api.size || !api.baseInfo || !api.isType || !api.cats || !runewords || !bestBase || !api.tables()) return null;
api.cats = api.cats.map(c => ({ ...c, uniques: c.uniques.filter(d => !d.quest).map(d => ({ ...d })) }));
const misc = D2EC_MISC.map(m => ({ ...m, rarity: 'misc', lvl: 0 }));
const charmCat = api.cats.find(c => c.id === 'charm');
if (charmCat) charmCat.uniques.push(...misc); else api.cats.push({ id: 'misc', label: 'Charms', uniques: misc });
const tbl = api.tables();
const typeOf = {};
for (const d of api.cats.flatMap(c => c.uniques)) {
if (d.rarity !== 'unique' && d.rarity !== 'set') continue;
const info = api.baseInfo({ base: d.base });
if (info) typeOf[info.itype] = d.type;
}
const plain = Object.keys(tbl.bases).filter(name => {
const info = api.baseInfo({ base: name });
return info && D2EC_PLAIN_TYPES.includes(typeOf[info.itype]);
}).map(name => ({ name, base: name, rarity: 'base', type: typeOf[api.baseInfo({ base: name }).itype], lvl: 0 }));
if (plain.length) api.cats.splice(charmCat ? api.cats.indexOf(charmCat) + 1 : api.cats.length, 0, { id: 'bases', label: '底材', uniques: plain });
if (api.craftMake && api.craftLines && api.craftBases) {
const by = new Map();
for (const cls of D2EC_CRAFT_CLS) { try { for (const base of api.craftBases(cls)) { if (!by.has(base)) by.set(base, []); by.get(base).push(cls); } } catch (_) { } }
const list = [...by].filter(([base]) => tbl.bases[base] || api.baseInfo({ base })).map(([base, classes]) => ({ name: base, base, rarity: 'crafted', classes, lvl: 0 }));
list.sort((a, b) => D2EC_CRAFT_JEWEL.includes(b.base) - D2EC_CRAFT_JEWEL.includes(a.base));
if (list.length) { const at = api.cats.findIndex(c => c.id === 'bases'); api.cats.splice(at >= 0 ? at + 1 : api.cats.length, 0, { id: 'crafted', label: '打造', uniques: list }); }
}
api.all = api.cats.flatMap(c => c.uniques);
for (const rarity of ['unique', 'set']) {
const def = api.all.find(d => d.rarity === rarity);
api.make[rarity] = api.makers.find(f => { try { return f(def, def.lvl, 99).rarity === rarity; } catch (_) { return false; } });
if (!api.make[rarity]) return null;
}
api.typeOfItype = {};
for (const d of api.all) {
if (d.rarity === 'runeword' || d.rarity === 'misc' || d.rarity === 'crafted') continue;
const info = api.baseInfo({ base: d.base });
if (info) api.typeOfItype[info.itype] = d.type;
}
for (const d of api.all) {
if (d.rarity !== 'runeword') continue;
const row = runewords.find(x => x.name === d.name);
d.types = row ? row.types : [];
d.excluded = row && row.excluded;
d.base = bestBase(d.name) || d2ecRunewordBases(d)[0] || d.base;
d.type = api.typeOfItype[(api.baseInfo({ base: d.base }) || {}).itype] || d.type;
}
for (const d of api.all) {
d.zh = d2ecTr(d.name);
d.hay = [d.name, d.zh, d.base, d2ecTr(d.base), d.set || '', d.set ? d2ecTr(d.set) : '', D2EC_RARITY[d.rarity], ...(d.runes || [])].join(' ').toLowerCase();
}
api.ready = true;
return api;
}
function d2ecRunewordBases(def) {
const { api } = D2EC;
const t = api.tables();
const list = Object.keys(t.bases).filter(name => {
const info = api.baseInfo({ base: name });
if (!info || !api.typeOfItype[info.itype]) return false;
const sockets = t.bases[name].sockets;
if (!sockets || sockets[sockets.length - 1] < def.runes.length) return false;
return def.types.some(x => api.isType(info.itype, x)) && !(def.excluded || []).some(x => api.isType(info.itype, x));
});
return list.includes(def.base) ? list : [def.base, ...list];
}
const D2EC_BASEMODS = new Map();
function d2ecBaseMods(base) {
if (D2EC_BASEMODS.has(base)) return D2EC_BASEMODS.get(base);
const staff = new Map(), auto = new Map();
for (const roll of D2EC.api.rollers || []) {
for (let n = 0; n < 700; n++) {
let item;
try { item = roll({ base }, 1 + (n % 99), 99, undefined); } catch (_) { break; }
if (!item || (item.rarity !== 'magic' && item.rarity !== 'rare')) continue;
const mods = item.mods || [];
for (const m of mods) if (m.staff && typeof m.stat === 'string') staff.set(m.stat, Math.max(staff.get(m.stat) || 0, m.value));
const row = mods.filter(m => m.auto && typeof m.stat === 'string');
if (!row.length) continue;
const key = row.map(m => m.stat).join('|');
const r = auto.get(key) || { stats: row.map(m => m.stat), mods: row.map(m => ({ ...m })), lo: row.map(() => Infinity), hi: row.map(() => -Infinity), same: true };
row.forEach((m, k) => { r.lo[k] = Math.min(r.lo[k], m.value); r.hi[k] = Math.max(r.hi[k], m.value); });
if (row.some(m => m.value !== row[0].value)) r.same = false;
auto.set(key, r);
}
}
const out = { staff: [...staff.keys()].sort(), auto: [...auto.values()] };
D2EC_BASEMODS.set(base, out);
return out;
}
function d2ecBaseItem(def, base) {
const { api } = D2EC;
if (def.rarity !== 'runeword') {
const item = api.make[def.rarity](def, def.lvl, 99);
delete item.roll;
return item;
}
const type = api.typeOfItype[(api.baseInfo({ base }) || {}).itype] || def.type;
const slot = type === 'weapon' ? 'weapon' : type === 'shield' ? 'shield' : 'helm';
const stats = api.runewordStats(def.name, def.runes, slot, 99);
const item = { id: Math.random().toString(36).slice(2, 10) + Date.now().toString(36), base, type, rarity: 'runeword', name: def.name, level: def.lvl, mods: [], stats: stats || [] };
const range = api.tables().bases[base].defense;
if (range) item.defense = item.stats.some(s => s.stat === 'item_armor_percent') ? range[1] + 1 : range[1];
return item;
}
function d2ecGroups(def, base, item) {
const t = D2EC.api.tables();
const groups = [];
const walk = (tag, rows, stats, at) => {
const g = { tag, at, rows: [], fixed: [] };
let i = 0;
for (const row of rows) {
const lo = row.min;
const hi = Math.max(row.min, row.max === 6 && t.d2r && row.stats.some(s => s.func === 36) ? 7 : row.max);
const idxs = [], slots = [];
for (const { stat, func } of row.stats) {
if (!stats[i] || stats[i].stat !== stat) throw new Error('物品表和物品對不起來：' + stat);
idxs.push(i);
if (!D2EC_FIXED_FUNCS.has(func) && !(func === 17 && row.par)) slots.push({ i, field: func === 12 || func === 36 ? 'param' : 'value' });
i++;
}
if (hi > lo && slots.length) g.rows.push({ lo, hi, idxs, slots, def: Math.trunc((lo + hi) / 2) });
else g.fixed.push(...idxs.map(k => stats[k]));
}
for (; tag === '' && def.rarity === 'unique' && i < stats.length; i++) {
const s = stats[i];
if (s.stat === 'item_addskill_tab' && s.param >= 21 && s.param <= 23) g.rows.push({ lo: 21, hi: 23, idxs: [i], slots: [{ i, field: 'param' }], def: s.param });
else g.fixed.push(s);
}
groups.push(g);
};
if (def.rarity === 'unique') walk('', t.uniques[def.name].props, item.stats, 'stats');
else if (def.rarity === 'set') {
const row = t.setItems[def.name];
walk('', row.props, item.stats, 'stats');
(row.bonus || []).forEach((rows, n) => walk(`套裝加成 ${n + 1}`, rows, item.bonus[n], n));
} else {
const slot = item.type === 'weapon' ? 'weapon' : item.type === 'shield' ? 'shield' : 'helm';
walk('', [...t.runewords[def.name].props, ...def.runes.flatMap(r => (t.runes[r] || {})[slot] || [])], item.stats, 'stats');
}
return groups;
}
function d2ecLineTexts(stats) {
const level = (D2ED.player && D2ED.player.level) || 1;
let lines = [];
try { lines = D2EC.api.lines(stats, level) || []; } catch (_) { }
return lines.map(x => d2ecTr(x.text));
}
function d2ecRowText(row, stats, v) {
const part = row.idxs.map(i => ({ ...stats[i] }));
for (const s of row.slots) part[row.idxs.indexOf(s.i)][s.field] = v;
return d2ecLineTexts(part).join('、');
}
function d2ecIconUrl(rarity, name, base) {
const art = D2ED.world && D2ED.world.art && D2ED.world.art.items;
if (!art) return '';
const one = x => (Array.isArray(x) ? x[0] : x);
const icon = (rarity === 'unique' && one((art.uniqueIcons || {})[name])) || (rarity === 'set' && one((art.setIcons || {})[name])) || one((art.icons || {})[base]);
return (icon && icon.url) || '';
}
function d2ecIcon(rarity, name, base) {
const url = d2ecIconUrl(rarity, name, base);
return url ? d2edEl('img', { src: url, alt: '', draggable: 'false' }) : null;
}
function d2ecNotice(msg) {
const box = D2EC.overlay;
if (!box) return;
const modal = d2edEl('div', { class: 'd2ec-modal' });
modal.append(d2edEl('div', { class: 'd2ec-modal-box', role: 'alertdialog' },
d2edEl('p', {}, msg),
d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: () => modal.remove() }, '確定')));
box.append(modal);
}
function d2ecInventory() {
const box = D2EC.overlay && D2EC.overlay.querySelector('.d2ec-inv');
if (!box) return;
const cls = D2ED.player && D2ED.player.cls;
const items = (d2edReadSave().inventoryByClass || {})[cls] || [];
const { size } = D2EC.api;
let used = 0;
const info = d2edEl('span', { class: 'd2ec-invinfo' });
const grid = d2edEl('div', { class: 'd2ec-grid' });
for (const item of items) {
if (!item.at) continue;
const [w, h] = size(item);
used += w * h;
const name = d2ecTr(item.name);
const show = () => { info.textContent = name; };
const cell = d2edEl('div', { class: 'd2ec-item d2ec-r-' + item.rarity, title: name, style: `grid-column:${item.at.x + 1}/span ${w};grid-row:${item.at.y + 1}/span ${h}`, onmouseenter: show, onclick: show },
d2ecIcon(item.rarity, item.name, item.base));
if (!cell.firstChild) cell.textContent = name;
grid.append(cell);
}
const total = D2EC_GRID.columns * D2EC_GRID.rows;
box.replaceChildren(d2edEl('div', { class: 'd2ec-invhead' }, d2edEl('b', {}, `${d2ecTr(cls ? cls[0].toUpperCase() + cls.slice(1) : '')} 物品欄`), d2edEl('span', {}, `已用 ${used} / ${total} 格`), info), grid);
}
function d2ecCreate() {
const sel = D2EC.sel;
if (!sel) return;
const world = D2ED.world;
if (!world || typeof world.carry !== 'function') { d2ecNotice('還沒抓到遊戲世界，請進入地圖後再試一次。'); return; }
if (sel.craft) {
const item = sel.make();
if (!item) { d2ecNotice('遊戲不接受這樣的能力組合，沒有建立。'); return; }
if (!sel.rows.length) { d2ecNotice('請先加入至少一條能力。'); return; }
const ready = D2EC.api.normalize(JSON.parse(JSON.stringify(item)));
if (!ready || !ready.craft) { d2ecNotice('遊戲不接受這件打造裝備的資料，沒有建立。'); return; }
if (!world.carry(ready)) { d2ecNotice('物品欄已滿，請整理背包。'); return; }
d2ecInventory();
const msg = D2EC.overlay.querySelector('.d2ec-msg');
msg.textContent = `已放入物品欄：${d2ecTr(ready.name)}`;
clearTimeout(msg._h);
msg._h = setTimeout(() => { msg.textContent = ''; }, 3000);
return;
}
if (sel.plain) {
const item = d2ecPlainItem(sel.base);
if (!item.type) item.type = sel.def.type;
if (sel.defense) item.defense = sel.defense.read(); else if (sel.fixedDefense !== undefined) item.defense = sel.fixedDefense;
if (sel.sockets) { const n = sel.sockets(); if (n > 0) item.sockets = n; }
const ready = item.type ? D2EC.api.normalize(JSON.parse(JSON.stringify(item))) : null;
if (!ready) { d2ecNotice('遊戲不接受這件底材的資料，沒有建立。'); return; }
if (!world.carry(ready)) { d2ecNotice('物品欄已滿，請整理背包。'); return; }
d2ecInventory();
const msg = D2EC.overlay.querySelector('.d2ec-msg');
msg.textContent = `已放入物品欄：${d2ecTr(sel.base)}${ready.sockets ? `（${ready.sockets} 洞）` : ''}`;
clearTimeout(msg._h);
msg._h = setTimeout(() => { msg.textContent = ''; }, 3000);
return;
}
if (sel.misc) {
const count = sel.count ? sel.count() : 1;
const items = sel.def.kind === 'quest' ? Array.from({ length: count }, () => d2ecMiscItem(sel.def, 1)) : [d2ecMiscItem(sel.def, count)];
let done = 0;
for (const it of items) {
const ready = D2EC.api.normalize(JSON.parse(JSON.stringify(it)));
if (!ready) { d2ecNotice('遊戲不接受這個道具的資料，沒有建立。'); break; }
if (!world.carry(ready)) { d2ecNotice('物品欄已滿，請整理背包。'); break; }
done++;
}
if (!done) return;
d2ecInventory();
const msg = D2EC.overlay.querySelector('.d2ec-msg');
msg.textContent = `已放入物品欄：${sel.def.zh} ×${sel.def.kind === 'quest' ? done : count}`;
clearTimeout(msg._h);
msg._h = setTimeout(() => { msg.textContent = ''; }, 3000);
return;
}
const item = d2ecBaseItem(sel.def, sel.base);
for (const g of sel.groups) {
const stats = g.at === 'stats' ? item.stats : item.bonus[g.at];
for (const row of g.rows) if (row.read) for (const s of row.slots) stats[s.i][s.field] = row.read();
}
if (sel.defense) item.defense = sel.defense.read();
if (sel.ethereal && sel.ethereal()) {
item.ethereal = true;
if (item.defense !== undefined) item.defense = Math.floor(item.defense * 3 / 2);
}
if (sel.def.rarity === 'runeword') {
const staff = (sel.staff || []).map(f => f()).filter(Boolean).filter((m, i, a) => a.findIndex(x => x.stat === m.stat) === i);
item.mods = [...(sel.auto ? sel.auto() : []), ...staff];
}
if (sel.sockets) { const n = sel.sockets(); if (n > 0) item.sockets = n; }
const ready = D2EC.api.normalize(JSON.parse(JSON.stringify(item)));
if (!ready) { d2ecNotice('遊戲不接受這件裝備的資料，沒有建立。'); return; }
if (!world.carry(ready)) { d2ecNotice('物品欄已滿，請整理背包。'); return; }
d2ecInventory();
const msg = D2EC.overlay.querySelector('.d2ec-msg');
msg.textContent = `已放入物品欄：${sel.def.zh}`;
clearTimeout(msg._h);
msg._h = setTimeout(() => { msg.textContent = ''; }, 3000);
}
function d2ecNumberRow(label, lo, hi, def, onValue) {
const text = d2edEl('span', { class: 'd2ec-label' }, label(def));
const input = d2edEl('input', { type: 'number', min: String(lo), max: String(hi), step: '1', value: String(def) });
const read = () => {
const v = Math.trunc(Number(input.value));
return input.value === '' || !Number.isFinite(v) ? def : Math.min(hi, Math.max(lo, v));
};
input.addEventListener('input', () => { text.textContent = label(read()); });
input.addEventListener('change', () => { input.value = String(read()); text.textContent = label(read()); });
onValue(read);
return d2edEl('label', { class: 'd2ec-row' }, text, d2edEl('span', { class: 'd2ec-range' }, `${lo} ～ ${hi}`), input);
}
const D2EC_MOD_ZH = { life: '生命', mana: '法力', fireResist: '火焰抗性', coldResist: '冰寒抗性', lightningResist: '閃電抗性', poisonResist: '毒素抗性', attackRatingPoints: '攻擊準確率', enhancedDamage: '增強傷害 %', poisonMinDamage: '最小毒素傷害', poisonMaxDamage: '最大毒素傷害' };
const D2EC_CLASSES = ['Amazon', 'Sorceress', 'Necromancer', 'Paladin', 'Barbarian', 'Druid', 'Assassin'];
function d2ecModName(stat) {
if (D2EC_MOD_ZH[stat]) return D2EC_MOD_ZH[stat];
let m = /^skilltab(\d+)$/.exec(stat);
if (m) { const n = Number(m[1]); return `${d2ecTr(D2EC_CLASSES[Math.floor(n / 3)] || '')}技能（第 ${n % 3 + 1} 類）`; }
m = /^skill:(\w+)$/.exec(stat);
if (m) return d2ecTr(m[1].replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase())).replace(/（[^）]*）$/, '');
return d2ecTr(stat);
}
function d2ecExtras(def, base, item, sel) {
const out = [];
const row = D2EC.api.tables().bases[base] || {};
if (def.rarity === 'runeword') {
if (!row.noDurability) {
const cb = d2edEl('input', { type: 'checkbox' });
sel.ethereal = () => cb.checked;
out.push(d2edEl('label', { class: 'd2ec-row' }, d2edEl('span', { class: 'd2ec-label' }, '無形（防禦和武器傷害 ×1.5，無法修理）'), cb));
}
const bm = d2ecBaseMods(base);
if (bm.staff.length) {
out.push(d2edEl('h4', {}, '底材隨機職業技能（最多 3 個）'));
const opts = bm.staff.map(s => [s, d2ecModName(s)]).sort((a, b) => a[1].localeCompare(b[1], 'zh-Hant'));
sel.staff = [];
for (let k = 0; k < 3; k++) {
const pick = d2edEl('select', {}, d2edEl('option', { value: '' }, '（無）'), ...opts.map(([v, t]) => d2edEl('option', { value: v }, t)));
const lv = d2edEl('input', { type: 'number', min: '1', max: '3', step: '1', value: '3' });
lv.addEventListener('change', () => { lv.value = String(Math.min(3, Math.max(1, Math.trunc(Number(lv.value)) || 1))); });
sel.staff.push(() => pick.value ? { stat: pick.value, value: Math.min(3, Math.max(1, Math.trunc(Number(lv.value)) || 1)), staff: true } : null);
out.push(d2edEl('label', { class: 'd2ec-row' }, pick, d2edEl('span', { class: 'd2ec-range' }, '+1 ～ 3 級'), lv));
}
}
if (bm.auto.length) {
out.push(d2edEl('h4', {}, '底材自帶屬性'));
const vals = d2edEl('div', {});
const pick = d2edEl('select', {}, d2edEl('option', { value: '' }, '（無）'), ...bm.auto.map((r, k) => d2edEl('option', { value: String(k) }, r.stats.map(d2ecModName).join('、'))));
const build = () => {
const r = bm.auto[pick.value];
vals.replaceChildren();
sel.auto = null;
if (!r) return;
const reads = [];
if (r.same) {
const lo = Math.min(...r.lo), hi = Math.max(...r.hi);
vals.append(d2ecNumberRow(v => `${r.stats.map(d2ecModName).join('、')} ${v}`, lo, hi, hi, read => { for (const _ of r.stats) reads.push(read); }));
} else r.stats.forEach((s, k) => vals.append(d2ecNumberRow(v => `${d2ecModName(s)} ${v}`, r.lo[k], r.hi[k], r.hi[k], read => reads.push(read))));
sel.auto = () => {
const mods = r.mods.map((m, k) => ({ ...m, value: reads[k](), auto: true }));
const min = mods.find(m => m.stat === 'poisonMinDamage'), max = mods.find(m => m.stat === 'poisonMaxDamage');
if (min && max && max.value < min.value) max.value = min.value;
return mods;
};
};
pick.addEventListener('change', build);
out.push(d2edEl('label', { class: 'd2ec-row' }, pick), vals);
}
} else {
const sockets = Array.isArray(row.sockets) ? (row.sockets[2] ?? row.sockets[row.sockets.length - 1]) : 0;
if (sockets > 0 && !item.stats.some(s => s.stat === 'item_numsockets')) out.push(d2ecNumberRow(v => v ? `洞數 ${v}` : '洞數 0（不打洞）', 0, sockets, 0, read => { sel.sockets = read; }));
}
return out;
}
const D2EC_CRAFT_MAX = 6;
const D2EC_CRAFT_LEVEL = 905;
const D2EC_CRAFT_TIER = ['普通', '魔法', '稀有', '獨特'];
const D2EC_CRAFT_JEWEL = ['Ring', 'Amulet'];
const D2EC_CRAFT_CLS = ['amazon', 'assassin', 'barbarian', 'druid', 'necromancer', 'paladin', 'sorceress', 'warlock'];
const D2EC_CRAFT_CLS_ZH = { amazon: '亞馬遜', assassin: '刺客', barbarian: '野蠻人', druid: '德魯伊', necromancer: '死靈法師', paladin: '聖騎士', sorceress: '女巫', warlock: '術士' };
const d2ecCraftKeys = l => {
const old = /^d:[^|]*$/.test(l.group || '');
return [l.group, ...l.stats.map(s => old ? 'd:' + s.stat : `d:${s.stat}|${s.param ?? ''}`)];
};
function d2ecCraftMake(sel, lines, seed) {
const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
try { return D2EC.api.craftMake(sel.base, sel.cls, { lines, seed: seed >>> 0 }, id, D2EC_CRAFT_LEVEL); } catch (_) { return null; }
}
function d2ecCraftText(sel, line, tier) {
const it = d2ecCraftMake(sel, [[line.key, tier]], 1);
if (!it) return null;
if (line.kind === 'socket') return it.sockets ? `有凹槽（${it.sockets}）` : null;
return d2ecLineTexts(it.stats.map(s => ({ ...s }))).join('、') || null;
}
function d2ecCraftSeed(sel) {
let best = null;
for (let i = 0; i < 200; i++) {
const seed = Math.floor(Math.random() * 4294967296);
const it = d2ecCraftMake(sel, [], seed);
if (!it) break;
if (!best || (it.defense || 0) > best.defense) best = { seed, defense: it.defense || 0 };
if (it.defense === undefined) break;
}
return best ? best.seed : 1;
}
function d2ecCraftSelect(def) {
const box = D2EC.overlay.querySelector('.d2ec-editor');
const mine = D2ED.player && D2ED.player.cls;
const sel = D2EC.sel = { def, base: def.base, craft: true, cls: def.classes.includes(mine) ? mine : def.classes[0], rows: [] };
for (const b of D2EC.overlay.querySelectorAll('.d2ec-result')) b.classList.toggle('on', b._def === def);
const wrap = d2edEl('div', {}), preview = d2edEl('div', {});
let pool = [];
const texts = new Map();
const text = (line, tier) => {
const k = `${sel.cls}|${line.key}|${tier}`;
if (!texts.has(k)) texts.set(k, d2ecCraftText(sel, line, tier));
return texts.get(k);
};
const tiers = line => [0, 1, 2, 3].filter(t => text(line, t) !== null);
const load = () => {
try { pool = D2EC.api.craftLines(sel.base, sel.cls).map(l => ({ ...l, top: tiers(l).pop() })).filter(l => l.top !== undefined); } catch (_) { pool = []; }
sel.rows = sel.rows.filter(r => pool.some(l => l.key === r.key));
};
const recipe = () => sel.rows.map(r => [r.key, r.tier]);
sel.make = () => d2ecCraftMake(sel, recipe(), sel.seed);
const draw = () => {
wrap.replaceChildren();
sel.rows.forEach((r, k) => {
const line = pool.find(l => l.key === r.key);
const pick = d2edEl('select', { style: 'flex: 1; min-width: 0', onchange: e => { r.tier = Number(e.target.value); draw(); } }, ...tiers(line).map(t => {
const o = d2edEl('option', { value: String(t) }, `【${D2EC_CRAFT_TIER[t]}】${text(line, t)}`);
if (t === r.tier) o.selected = true;
return o;
}));
wrap.append(d2edEl('label', { class: 'd2ec-row' }, pick, d2edEl('button', { type: 'button', onclick: e => { e.preventDefault(); sel.rows.splice(k, 1); draw(); } }, '移除')));
});
if (!sel.rows.length) wrap.append(d2edEl('p', { class: 'd2ec-fixed' }, '（還沒有能力，從下面加入，最多 6 條）'));
if (sel.rows.length < D2EC_CRAFT_MAX) {
const used = new Set(sel.rows.flatMap(r => d2ecCraftKeys(pool.find(l => l.key === r.key))));
const free = pool.filter(l => !d2ecCraftKeys(l).some(x => used.has(x)));
const group = (label, kind) => {
const list = free.filter(l => l.kind === kind).map(l => [l, text(l, l.top)]).sort((a, b) => a[1].localeCompare(b[1], 'zh-Hant'));
return list.length ? d2edEl('optgroup', { label: `${label}（${list.length}）` }, ...list.map(([l, t]) => d2edEl('option', { value: l.key }, t))) : null;
};
const add = d2edEl('select', { class: 'd2ec-craft-add', style: 'flex: 1; min-width: 0', onchange: e => {
const line = pool.find(l => l.key === e.target.value);
if (!line) return;
sel.rows.push({ key: line.key, tier: line.top });
draw();
} }, d2edEl('option', { value: '' }, `加入能力…（第 ${sel.rows.length + 1} 條，共 6 條）`), ...[group('專屬能力', 'unique'), group('一般詞綴', 'affix'), group('凹槽', 'socket')].filter(Boolean));
wrap.append(d2edEl('label', { class: 'd2ec-row' }, add));
}
const it = sel.make();
preview.replaceChildren(it
? d2edEl('div', {}, d2edEl('p', { class: 'd2ec-fixed', style: 'color: #ffa800; font-weight: bold' }, d2ecTr(it.name)),
d2edEl('p', { class: 'd2ec-range', style: 'margin: 2px 0' }, d2ecTr(it.base) + (it.defense !== undefined ? `・防禦 ${it.defense}` : '') + (it.sockets ? `・有凹槽（${it.sockets}）` : '')),
...d2ecLineTexts(it.stats.map(s => ({ ...s }))).map(t => d2edEl('p', { class: 'd2ec-fixed' }, t)))
: d2edEl('p', { class: 'd2ec-fixed', style: 'color: #ff8a7a' }, '遊戲不接受這樣的組合'));
};
const clsRow = d2edEl('label', { class: 'd2ec-row' }, d2edEl('span', { class: 'd2ec-label' }, '用哪個職業打造'),
d2edEl('select', { onchange: e => { sel.cls = e.target.value; load(); draw(); } }, ...def.classes.map(c => {
const o = d2edEl('option', { value: c }, D2EC_CRAFT_CLS_ZH[c] || c);
if (c === sel.cls) o.selected = true;
return o;
})));
sel.seed = d2ecCraftSeed(sel);
load();
draw();
box.replaceChildren(d2edEl('div', { class: 'd2ec-title d2ec-r-crafted' }, d2ecIcon('crafted', def.name, def.base), d2edEl('div', {}, d2edEl('b', {}, d2ecTr(def.base)), d2edEl('small', {}, '打造・工欲善其事'))),
clsRow, d2edEl('h4', {}, '能力'), wrap,
d2edEl('p', { class: 'd2ec-range', style: 'margin: 4px 0' }, '跟恰西「工欲善其事」的卡片一樣：每條能力分普通／魔法／稀有／獨特四級，數值由級數決定；同類的能力只能選一條。職業不同，可選的技能類能力也不同。'),
d2edEl('h4', {}, '完成的樣子'), preview,
d2edEl('div', { class: 'd2ec-actions' },
d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: d2ecCreate }, '確定'),
d2edEl('button', { type: 'button', onclick: () => { sel.seed = d2ecCraftSeed(sel); draw(); } }, '換名字'),
d2edEl('span', { class: 'd2ec-msg' })));
}
function d2ecSelect(def, base = def.base) {
if (def.rarity === 'crafted') { d2ecCraftSelect(def); return; }
const box = D2EC.overlay.querySelector('.d2ec-editor');
if (def.rarity === 'base') {
const sel = D2EC.sel = { def, base: def.base, plain: true };
for (const b of D2EC.overlay.querySelectorAll('.d2ec-result')) b.classList.toggle('on', b._def === def);
const row = D2EC.api.tables().bases[def.base] || {};
const head = d2edEl('div', { class: 'd2ec-title' }, d2ecIcon('base', def.name, def.base), d2edEl('div', {}, d2edEl('b', {}, d2ecTr(def.base)), d2edEl('small', {}, '底材・普通品質')));
const body = d2edEl('div', {},
d2edEl('p', { class: 'd2ec-fixed' }, '僅為底材：不帶任何能力（沒有魔法、稀有、獨特屬性），只有底材本身的基本數值。可以調整防禦和洞數，拿去鑲嵌寶石、珠寶或符文之語。'),
d2edEl('p', { class: 'd2ec-fixed' }, '無形：遊戲規定只有符文之語可以是無形，底材設成無形讀檔時會被遊戲刪除，所以這裡不提供。要無形請直接建立符文之語並勾選無形。'));
const range = row.defense;
if (range && range[1] > range[0]) body.append(d2ecNumberRow(v => `底材防禦 ${v}`, range[0], range[1], range[1], read => { sel.defense = { read }; }));
else if (range) sel.fixedDefense = range[1];
const sockets = Array.isArray(row.sockets) ? (row.sockets[2] ?? row.sockets[row.sockets.length - 1]) : 0;
if (sockets > 0) body.append(d2ecNumberRow(v => v ? `洞數 ${v}` : '洞數 0（不打洞）', 0, sockets, sockets, read => { sel.sockets = read; }));
else body.append(d2edEl('p', { class: 'd2ec-fixed' }, '這種底材不能打洞'));
box.replaceChildren(head, body, d2edEl('div', { class: 'd2ec-actions' },
d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: d2ecCreate }, '確定'), d2edEl('span', { class: 'd2ec-msg' })));
return;
}
if (def.rarity === 'misc') {
const sel = D2EC.sel = { def, misc: true };
for (const b of D2EC.overlay.querySelectorAll('.d2ec-result')) b.classList.toggle('on', b._def === def);
const head = d2edEl('div', { class: 'd2ec-title d2ec-r-unique' }, d2ecIcon('misc', def.name, def.base), d2edEl('div', {}, d2edEl('b', {}, def.zh), d2edEl('small', {}, `道具・${d2ecBaseLabel(def)}`)));
const note = def.kind === 'quest' ? '每一個都會算進物品欄金幣旁邊的數量（每次最多 ' + def.max + ' 個）' : '會直接加到物品欄鑰匙旁邊的數量，所有英雄共用（每次最多 99 個）';
box.replaceChildren(head, d2edEl('p', { class: 'd2ec-fixed' }, note),
d2ecNumberRow(v => `數量 ${v}`, 1, def.max, 1, read => { sel.count = read; }),
d2edEl('div', { class: 'd2ec-actions' }, d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: d2ecCreate }, '確定'), d2edEl('span', { class: 'd2ec-msg' })));
return;
}
let item, groups;
try {
item = d2ecBaseItem(def, base);
groups = d2ecGroups(def, base, item);
} catch (e) {
box.replaceChildren(d2edEl('p', { class: 'd2ec-hint' }, '這件裝備讀不到能力資料，可能是遊戲更新了。'));
return;
}
const sel = D2EC.sel = { def, base, groups };
for (const b of D2EC.overlay.querySelectorAll('.d2ec-result')) b.classList.toggle('on', b._def === def);
const baseLine = def.rarity === 'runeword'
? d2edEl('label', { class: 'd2ec-row' }, d2edEl('span', { class: 'd2ec-label' }, '底材'),
d2edEl('select', { onchange: e => d2ecSelect(def, e.target.value) }, ...d2ecRunewordBases(def).map(name => {
const o = d2edEl('option', { value: name }, d2ecTr(name));
if (name === base) o.selected = true;
return o;
})))
: d2edEl('p', { class: 'd2ec-base' }, d2ecTr(base));
const head = d2edEl('div', { class: 'd2ec-title d2ec-r-' + def.rarity }, d2ecIcon(def.rarity, def.name, base), d2edEl('div', {}, d2edEl('b', {}, def.zh), d2edEl('small', {}, `${D2EC_RARITY[def.rarity]}${def.set ? '・' + d2ecTr(def.set) : ''}${def.runes ? '・' + def.runes.map(r => d2ecTr(r + ' Rune').replace(/符文$/, '')).join('・') : ''}`)));
const body = d2edEl('div', {});
const range = D2EC.api.tables().bases[base] && D2EC.api.tables().bases[base].defense;
if (range && item.defense !== undefined && !item.stats.some(s => s.stat === 'item_armor_percent') && range[1] > range[0]) {
const lo = range[0], hi = range[1];
body.append(d2ecNumberRow(v => `底材防禦 ${v}`, lo, hi, Math.trunc((lo + hi) / 2), read => { sel.defense = { read }; }));
} else if (item.defense !== undefined) body.append(d2edEl('p', { class: 'd2ec-fixed' }, `底材防禦 ${item.defense}`));
body.append(...d2ecExtras(def, base, item, sel));
for (const g of groups) {
const stats = g.at === 'stats' ? item.stats : item.bonus[g.at];
if (g.tag) body.append(d2edEl('h4', {}, g.tag));
for (const row of g.rows) {
if (d2ecLineTexts(row.idxs.map(i => ({ ...stats[i] }))).length) body.append(d2ecNumberRow(v => d2ecRowText(row, stats, v), row.lo, row.hi, row.def, read => { row.read = read; }));
}
for (const line of d2ecLineTexts(g.fixed.map(s => ({ ...s })))) body.append(d2edEl('p', { class: 'd2ec-fixed' }, line));
}
box.replaceChildren(head, baseLine, body, d2edEl('div', { class: 'd2ec-actions' },
d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: d2ecCreate }, '確定'), d2edEl('span', { class: 'd2ec-msg' })));
}
function d2ecSearch() {
const { overlay, api } = D2EC;
const list = overlay.querySelector('.d2ec-results');
const words = overlay.querySelector('.d2ec-search').value.toLowerCase().split(/\s+/).filter(Boolean);
if (!words.length) { list.replaceChildren(d2edEl('p', { class: 'd2ec-hint' }, '輸入裝備名稱、底材或套裝關鍵字，或按「自行挑選」。')); return; }
const found = api.all.filter(d => words.every(w => d.hay.includes(w)));
if (!found.length) { list.replaceChildren(d2edEl('p', { class: 'd2ec-hint' }, '找不到符合的裝備。')); return; }
list.replaceChildren(...found.map(def => {
const b = d2edEl('button', { type: 'button', class: 'd2ec-result d2ec-r-' + def.rarity, onclick: () => d2ecSelect(def) }, d2ecIcon(def.rarity, def.name, def.base), d2edEl('span', {}, def.zh, d2edEl('small', {}, `${D2EC_RARITY[def.rarity]}・${d2ecBaseLabel(def)}`)));
b._def = def;
b.classList.toggle('on', !!D2EC.sel && D2EC.sel.def === def);
return b;
}));
if (found.length === 1 && !(D2EC.sel && D2EC.sel.def === found[0])) d2ecSelect(found[0]);
}
function d2ecPicker() {
const { overlay, api } = D2EC;
if (overlay.querySelector('.d2ec-picker')) return;
const kept = new Set((d2edReadSave().uniques || []).map(x => x.name));
const tabs = d2edEl('div', { class: 'd2ec-tabs' });
const slots = d2edEl('div', { class: 'd2ec-slots' });
const picker = d2edEl('div', { class: 'd2ec-picker' });
const show = () => {
const cat = api.cats.find(c => c.id === D2EC.cat) || api.cats[0];
for (const t of tabs.children) t.classList.toggle('on', t._id === cat.id);
slots.replaceChildren(...cat.uniques.map(def => d2edEl('button', { type: 'button', class: `d2ec-slot d2ec-r-${def.rarity}${kept.has(def.name) ? ' kept' : ''}`, onclick: () => {
picker.remove();
overlay.querySelector('.d2ec-search').value = def.zh;
D2EC.sel = null;
d2ecSearch();
d2ecSelect(def);
} }, d2ecIcon(def.rarity, def.name, def.base), d2edEl('span', {}, def.zh), d2edEl('small', {}, d2ecBaseLabel(def)))));
slots.scrollTop = 0;
};
for (const c of api.cats) {
const t = d2edEl('button', { type: 'button', onclick: () => { D2EC.cat = c.id; show(); } }, d2ecTr(c.label));
t._id = c.id;
tabs.append(t);
}
if ((!api.craftLines || !api.craftBases) && window.__D2ZH_DESKTOP && (window.__D2ZH_DESKTOP.ecExports || 0) < 7) tabs.append(d2edEl('button', { type: 'button', disabled: '', title: '電腦版主程序更新後要完全關閉遊戲再開一次' }, '打造（重開遊戲後可用）'));
picker.append(d2edEl('div', { class: 'd2ec-head' }, d2edEl('b', {}, '獨特物品'), d2edEl('span', { class: 'd2ec-grow' }), d2edEl('button', { type: 'button', class: 'd2ec-x', 'aria-label': '關閉', onclick: () => picker.remove() }, '×')), tabs, slots);
overlay.append(picker);
show();
}
function d2ecFailText() {
return d2ecNeedRestart() ? '電腦版剛更新，請完全關閉遊戲再重開一次，就能使用裝備創造。' : '讀不到遊戲的裝備資料，可能是資料還沒載入，或遊戲更新了。';
}
function d2ecClose() {
if (!D2EC.overlay) return;
D2EC.overlay.remove();
D2EC.overlay = null;
D2EC.sel = null;
}
async function d2ecShow() {
if (D2EC.overlay || D2IE.overlay) return;
const search = d2edEl('input', { type: 'search', class: 'd2ec-search', placeholder: '搜尋裝備，例如：謎團', autocomplete: 'off', spellcheck: 'false', 'aria-label': '搜尋裝備' });
const results = d2edEl('div', { class: 'd2ec-results' }, d2edEl('p', { class: 'd2ec-hint' }, '讀取裝備資料中…'));
const overlay = D2EC.overlay = d2edEl('div', { id: 'd2ec-overlay', role: 'dialog', 'aria-label': '裝備創造' },
d2edEl('div', { class: 'd2ec-head' }, d2edEl('b', {}, '裝備創造'), search,
d2edEl('button', { type: 'button', class: 'd2ec-pick', onclick: () => { if (D2EC.api && D2EC.api.ready) d2ecPicker(); else d2ecNotice(D2EC.failed ? d2ecFailText() : '裝備資料還在讀取，請稍候再按一次。'); } }, '自行挑選'),
d2edEl('button', { type: 'button', class: 'd2ec-x', 'aria-label': '關閉', onclick: d2ecClose }, '×')),
d2edEl('div', { class: 'd2ec-main' }, results, d2edEl('div', { class: 'd2ec-editor' })),
d2edEl('div', { class: 'd2ec-inv' }));
for (const type of ['keydown', 'keyup', 'keypress']) overlay.addEventListener(type, e => {
e.stopPropagation();
if (type !== 'keydown' || e.key !== 'Escape') return;
const top = overlay.querySelector('.d2ec-modal') || overlay.querySelector('.d2ec-picker');
if (top) top.remove(); else d2ecClose();
});
document.body.append(overlay);
const api = await d2ecLoad();
if (D2EC.overlay !== overlay) return;
D2EC.failed = !api;
if (!api) { results.replaceChildren(d2edEl('p', { class: 'd2ec-hint' }, d2ecFailText())); return; }
search.addEventListener('input', d2ecSearch);
d2ecSearch();
d2ecInventory();
search.focus();
}
function d2ecNeedRestart() {
const desk = window.__D2ZH_DESKTOP;
return !!desk && (desk.ecExports || 0) < 3;
}
function d2ecQuitGame(card) {
const quit = () => {
const app = window.d2app;
if (app && typeof app.quit === 'function') app.quit().catch(() => window.close());
else window.close();
};
try { localStorage.setItem('d2zh:ecQuitAt', String(Date.now())); } catch (e) {}
let left = 5;
const count = d2edEl('b', { style: 'display: inline; color: #e8c060' }, String(left));
const modal = d2edEl('div', { class: 'd2ed-modal' });
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '需要重新啟動遊戲' },
d2edEl('p', { style: 'margin: 6px 0; color: #d8d0c0' }, '電腦版剛更新，要重新啟動遊戲才能使用裝備創造。遊戲會自動存檔並關閉，請再從桌面重新打開遊戲。'),
d2edEl('p', { style: 'margin: 6px 0; color: #d8d0c0' }, count, ' 秒後自動關閉遊戲'),
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: () => { clearInterval(timer); quit(); } }, '立即關閉遊戲'))));
card.append(modal);
const timer = setInterval(() => {
left--;
count.textContent = String(Math.max(left, 0));
if (left > 0) return;
clearInterval(timer);
quit();
}, 1000);
}
function d2ecConfirm() {
const card = D2ED.panel && D2ED.panel.querySelector('.d2ed-card');
if (!card || card.querySelector('.d2ed-modal')) return;
if (d2ecNeedRestart()) {
let quitBefore = false;
try { quitBefore = !!localStorage.getItem('d2zh:ecQuitAt'); } catch (e) {}
if (window.__D2ZH_DESKTOP.autoUpdate !== false && !quitBefore) { d2ecQuitGame(card); return; }
const tip = d2edEl('div', { class: 'd2ed-modal' });
tip.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '需要更新電腦版' },
d2edEl('p', { style: 'margin: 6px 0; color: #d8d0c0' }, quitBefore
? '遊戲重開後，電腦版中文化的主程序還是舊版（可能更新沒有下載成功），所以裝備創造還不能用。請在面板下方按「檢查更新」，更新完成後再完全關閉遊戲重開一次。'
: '你關掉了電腦版中文化的自動更新，主程序還是舊版，所以裝備創造還不能用。請在面板下方按「檢查更新」，更新完成後再完全關閉遊戲重開一次。'),
d2edEl('div', { class: 'd2ed-row' }, d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: () => tip.remove() }, '確定'))));
card.append(tip);
return;
}
try { localStorage.removeItem('d2zh:ecQuitAt'); } catch (e) {}
const modal = d2edEl('div', { class: 'd2ed-modal' });
const close = () => modal.remove();
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '裝備創造提醒' },
d2edEl('p', { style: 'margin: 6px 0; color: #d8d0c0' }, '請小心使用此功能，會影響遊戲終局體驗！建議適度使用以免沒東西可玩。'),
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: () => { close(); d2ecShow(); } }, '確定'),
d2edEl('button', { type: 'button', onclick: close }, '取消'))));
card.append(modal);
}
function d2edMenu(inRun) {
if (!d2edUnlocked()) D2ED.open = {};
const open = D2ED.open || (D2ED.open = {});
const out = [];
for (const [id, label, content] of [
['char', '人物修改', () => inRun ? d2edRunSection() : d2edSaveSection()],
['help', '助手', d2helpSection],
['forge', '鐵砧與裝備修改', d2edForgeSection]]) {
const on = !!open[id];
out.push(d2edEl('div', { class: 'd2ed-row' }, d2edEl('button', { type: 'button', class: 'd2ed-main', style: 'flex: 1; padding: 8px 12px; text-align: left', 'aria-expanded': String(on), onclick: () => {
if (!d2edUnlocked()) {
try { localStorage.setItem(D2ED_UNLOCK_KEY, '1'); } catch (e) { console.warn('無法啟用：' + e); return; }
D2ED.open = { [id]: true };
d2edRender(); d2edToast('已啟用修改功能'); return;
}
open[id] = !on; d2edRender();
} }, (on ? '▾ ' : '▸ ') + label)));
if (on) out.push(content());
}
return out;
}
function d2edRender() {
const body = D2ED.panel.querySelector('.d2ed-body');
if (D2ZH_ONLINE) {
let fellBack = false;
try { fellBack = !sessionStorage.getItem('d2s:online'); } catch (_) { }
if (fellBack) {
body.replaceChildren(d2edEl('div', {},
d2edEl('h3', {}, '線上連線沒有成功'),
d2edEl('p', {}, '遊戲已改成離線，但書籤是在線上模式載入的，所以修改功能還沒啟用。重新載入遊戲後就能使用。'),
d2edEl('div', { class: 'd2ed-row' }, d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: () => location.reload() }, '重新載入'))));
return;
}
body.replaceChildren(d2edEl('div', {},
d2edEl('h3', {}, '線上模式不可使用'),
d2edEl('p', {}, `目前是線上遊戲（${D2ZH_ONLINE === 'hardcore' ? '專家模式' : '一般模式'}），修改功能不啟用。`),
d2edEl('p', { class: 'd2ed-note' }, '大賢者的角色修改、裝備創造、裝備修改、物品過濾擴充等功能，只能在離線遊戲使用。回主選單改玩「離線遊戲」就會恢復。')));
return;
}
const inRun = !document.body.classList.contains('no-run');
if (!d2edUnlocked()) for (const h of D2HELP) d2helpStop(h.id);
const sections = d2edMenu(inRun);
body.replaceChildren(...sections.filter(Boolean));
}
function d2edOpen() {
if (D2ED.panel) return;
d2edSfx('open');
const close = () => {
if (!D2ED.panel) return;
const ov = D2ED.panel;
if (ov.classList.contains('d2ed-closing')) return;
d2edSfx('close');
ov.classList.add('d2ed-closing');
setTimeout(() => {
ov.remove();
if (D2ED.panel === ov) D2ED.panel = null;
}, 280);
};
D2ED.panel = d2edEl('div', { id: 'd2ed-overlay', onclick: e => { if (e.target.id === 'd2ed-overlay') close(); } },
d2edEl('div', { class: 'd2ed-card', role: 'dialog', 'aria-label': '大賢者' },
d2edEl('div', { class: 'd2ed-scanline', 'aria-hidden': 'true' }),
d2edEl('div', { class: 'd2ed-head' }, d2edEl('b', {}, '大賢者'), d2edEl('span', { class: 'd2ed-ver' }, D2ZH_VERSION), d2edEl('span', { class: 'd2ed-msg' }),
d2edEl('button', { type: 'button', class: 'd2ed-x', onclick: close, 'aria-label': '關閉' }, '×')),
d2edEl('div', { class: 'd2ed-body' })));
D2ED.panel.addEventListener('click', e => {
if (e.target.closest('button') && !e.target.closest('.d2ed-x')) d2edSfx('click');
}, true);
D2ED.panel.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
document.body.append(D2ED.panel);
d2edRender();
}
function d2edInstall() {
window.__D2ED = D2ED;
if (!D2ZH_ONLINE) {
D2ED.forge = { game: D2GAME, show: d2ieShow, entries: d2ieEntries, select: d2ieSelect, lines: d2ieAnvilLines };
d2edBuildInstall();
d2ecWorldInstall();
d2gameInstall();
d2edKeepLeaderboardOff();
d2lootInstall();
}
const rawGet = WeakMap.prototype.get;
if (!D2ZH_ONLINE) WeakMap.prototype.get = function (key) {
const v = rawGet.call(this, key);
const livePlayer = D2GAME.game && D2GAME.game.world && D2GAME.game.world.player;
if (v && key && typeof key === 'object' && key.mastery && key.cls && key.weaponDamage !== undefined && typeof v.crit === 'number' && (!livePlayer || livePlayer === key)) {
if (D2ED.player !== key) d2edKeepSchedule(key);
D2ED.player = key;
D2ED.extras = v;
}
if (key && typeof key === 'object' && key !== D2ED.world && Array.isArray(key.pickups) && key.player && key.stage) { D2ED.world = key; d2lootWrap(key); }
return v;
};
const style = document.createElement('style');
style.textContent = `
#d2ed-btn, #d2pad-btn, #d2-language-switch button {
background: var(--d2-button, linear-gradient(180deg, #3a2e1c, #1a140c)) center / 100% 100% no-repeat; border: 0; border-radius: 0; box-shadow: none;
color: #e8dcc0; text-shadow: 1px 1px 0 #000, -1px 0 #000, 0 -1px #000, 0 0 3px #000; cursor: pointer; }
#d2ed-btn:hover, #d2pad-btn:hover, #d2-language-switch button:hover { color: #fff; }
#d2ed-btn:active, #d2pad-btn:active, #d2-language-switch button:active, #d2-language-switch button.active {
background-image: var(--d2-button-down, linear-gradient(180deg, #1a140c, #3a2e1c)); }
#d2ed-btn:active, #d2pad-btn:active { padding-top: 2px; }
#d2ed-btn { position: fixed; z-index: 2147483647; display: flex; align-items: center; justify-content: center; gap: 5px; min-width: 85px; height: 28px; padding: 0 12px 0 8px; margin: 0; font: bold 12px ${D2ZH_FONT}; letter-spacing: 3px; white-space: nowrap; touch-action: none; user-select: none; -webkit-user-select: none; }
#d2-language-switch { align-items: center; font-size: 14px; }
#d2-language-switch .d2ed-lang-label { padding: 0 6px; color: #c7a45f; font-size: 13px; white-space: nowrap; text-shadow: 1px 1px 0 #000, 0 0 3px #000; }
#d2ed-overlay { position: fixed; inset: 0; z-index: 2147483647; display: grid; grid-template-rows: minmax(0, 1fr); place-items: center; padding: 12px;
background: rgba(0,0,0,.6); font: 14px/1.5 ${D2ZH_FONT}; color: #e8e2d0; }
#d2ed-overlay .d2ed-card { width: min(560px, 100%); max-height: 100%; min-height: 0; display: flex; flex-direction: column;
background: linear-gradient(180deg, #221a12, #120d08); border: 2px solid #8f743e; border-radius: 8px; box-shadow: 0 10px 40px #000; }
#d2ed-overlay .d2ed-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; padding: 10px 14px; border-bottom: 1px solid #4a3418; }
#d2ed-overlay .d2ed-head b { color: #f0c94a; font-size: 18px; white-space: nowrap; }
#d2ed-overlay .d2ed-head button { white-space: nowrap; }
#d2ed-overlay .d2ed-ver { padding: 0 6px; border: 1px solid #8f743e; border-radius: 4px; color: #c7a45f; font-size: 12px; line-height: 18px; }
#d2ed-overlay .d2ed-msg { flex: 1; color: #9fd38a; font-size: 13px; }
#d2ed-overlay .d2ed-x { background: none; border: 0; color: #d8d0c0; font-size: 24px; line-height: 1; cursor: pointer; }
#d2ed-overlay .d2ed-body { overflow: auto; padding: 4px 14px 14px; }
#d2ed-overlay h3 { margin: 12px 0 4px; color: #c7a45f; font-size: 16px; }
#d2ed-overlay .d2ed-note { margin: 4px 0; color: #a39a82; font-size: 12px; }
#d2ed-overlay .d2ed-keep { display: flex; align-items: center; justify-content: flex-start; gap: 6px; margin: 8px 0 0; color: #e8dcc0; font-size: 13px; cursor: pointer; }
#d2ed-overlay .d2ed-keeprow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; margin-top: 8px; }
#d2ed-overlay .d2ed-keeprow .d2ed-keep { margin: 0; }
#d2ed-overlay .d2ed-presets { display: flex; flex-direction: column; gap: 6px; width: 100%; }
#d2ed-overlay .d2ed-presets > div { display: flex; align-items: center; gap: 6px; }
#d2ed-overlay .d2ed-presets button { flex: none; padding: 3px 8px; font-size: 13px; }
#d2ed-overlay select.d2ed-preset { flex: 1; min-width: 0; padding: 4px 6px; color: #f3e3b0; background: #000; border: 1px solid #5a4a2a; border-radius: 4px; font: 13px ${D2ZH_FONT}; }
#d2ed-overlay input.d2ed-preset-name { flex: 1; min-width: 0; width: auto; font: 13px ${D2ZH_FONT}; }
#d2ed-overlay .d2ed-keep input { flex: none; width: 16px; height: 16px; margin: 0; padding: 0; accent-color: #c7a45f; cursor: pointer; }
#d2ed-overlay .d2ed-attrs { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 6px; margin: 6px 0; }
#d2ed-overlay .d2ed-attr { display: flex; align-items: center; gap: 6px; padding: 4px 8px; background: rgba(0,0,0,.35); border: 1px solid #2e2216; border-radius: 6px; }
#d2ed-overlay .d2ed-attr b { flex: 1; color: #f3e3b0; }
#d2ed-overlay .d2ed-attr .d2ed-now { margin-left: 6px; color: #a89a7c; font-weight: normal; font-size: 12px; }
#d2ed-overlay .d2ed-count { min-width: 3em; text-align: center; color: #9fd38a; }
#d2ed-overlay .d2ed-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 6px 12px; margin: 6px 0; }
#d2ed-overlay label { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
#d2ed-overlay label span { display: flex; flex-direction: column; }
#d2ed-overlay small { color: #7d7462; font-size: 11px; }
#d2ed-overlay input { width: 96px; padding: 4px 6px; color: #f3e3b0; background: #000; border: 1px solid #5a4a2a; border-radius: 4px; font: 14px ui-monospace, Consolas, monospace; }
#d2ed-overlay button:not(.d2ed-x) { padding: 4px 12px; cursor: pointer; color: #f3e3b0; background: #2c2014; border: 1px solid #8f743e; border-radius: 4px; font: inherit; }
#d2ed-overlay button.d2ed-main { color: #17120b; background: #c7a45f; font-weight: bold; }
#d2ed-overlay .d2ed-row { display: flex; gap: 8px; margin-top: 8px; }
#d2ed-overlay .d2ed-card { position: relative; overflow: hidden; }
#d2ed-overlay .d2ed-modal { position: absolute; inset: 0; display: grid; place-items: center; padding: 16px; background: rgba(0,0,0,.75); border-radius: 6px; z-index: 10; }
#d2ed-overlay .d2ed-modal-box { width: min(420px, 100%); padding: 16px 18px; background: linear-gradient(180deg, #2a1610, #140a06); border: 2px solid #b8402e; border-radius: 8px; box-shadow: 0 8px 30px #000; }
#d2ed-overlay .d2ed-modal-box b { display: block; margin-bottom: 8px; color: #ff8a66; font-size: 18px; }
#d2ed-overlay .d2ed-modal-box ul { margin: 6px 0; padding-left: 20px; color: #d8d0c0; }
#d2ed-overlay .d2ed-warn { margin: 8px 0 0; color: #ffb080; font-size: 13px; }
#d2ed-overlay button:disabled { opacity: .45; cursor: not-allowed; }
#d2ec-overlay { position: fixed; inset: 0; z-index: 2147483647; display: flex; flex-direction: column; background: #120d08; font: 14px/1.4 ${D2ZH_FONT}; color: #e8e2d0; }
#d2ec-overlay button { padding: 4px 12px; cursor: pointer; color: #f3e3b0; background: #2c2014; border: 1px solid #8f743e; border-radius: 4px; font: inherit; }
#d2ec-overlay input, #d2ec-overlay select { padding: 4px 6px; color: #f3e3b0; background: #000; border: 1px solid #5a4a2a; border-radius: 4px; font: 14px ${D2ZH_FONT}; }
#d2ec-overlay .d2ec-head { flex: none; display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid #4a3418; }
#d2ec-overlay .d2ec-head b { color: #f0c94a; font-size: 17px; white-space: nowrap; }
#d2ec-overlay .d2ec-search { flex: 1; min-width: 0; font-size: 15px; }
#d2ec-overlay .d2ec-pick { flex: none; white-space: nowrap; }
#d2ec-overlay .d2ec-grow { flex: 1; }
#d2ec-overlay button.d2ec-x { flex: none; padding: 0 6px; background: none; border: 0; color: #d8d0c0; font-size: 26px; line-height: 1; }
#d2ec-overlay .d2ec-main { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(180px, 2fr) 5fr; }
#d2ec-overlay .d2ec-results { overflow-y: auto; padding: 6px; border-right: 1px solid #4a3418; }
#d2ec-overlay .d2ec-editor { overflow-y: auto; padding: 8px 14px; }
#d2ec-overlay .d2ec-hint { margin: 8px 4px; color: #a39a82; }
#d2ec-overlay button.d2ec-result { display: flex; align-items: center; gap: 8px; width: 100%; margin-bottom: 4px; padding: 3px 6px; text-align: left; background: rgba(0,0,0,.35); border-color: #2e2216; }
#d2ec-overlay button.d2ec-result.on { border-color: #f0c94a; background: rgba(150,120,50,.24); }
#d2ec-overlay .d2ec-result img { flex: none; width: 28px; height: 28px; object-fit: contain; image-rendering: pixelated; }
#d2ec-overlay .d2ec-result span { min-width: 0; }
#d2ec-overlay small { display: block; color: #a89a7c; font-size: 12px; }
#d2ec-overlay .d2ec-r-unique, #d2ec-overlay .d2ec-r-runeword { color: #d9c27e; }
#d2ec-overlay .d2ec-r-set { color: #4bd04b; }
#d2ec-overlay .d2ec-r-crafted { color: #ffa800; }
#d2ec-overlay .d2ec-r-rare { color: #ffe86a; }
#d2ec-overlay .d2ec-r-magic { color: #8f9cff; }
#d2ec-overlay .d2ec-title { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
#d2ec-overlay .d2ec-title img { max-height: 64px; image-rendering: pixelated; }
#d2ec-overlay .d2ec-title b { font-size: 18px; }
#d2ec-overlay .d2ec-base { margin: 2px 0 6px; color: #d8d0c0; }
#d2ec-overlay h4 { margin: 10px 0 2px; color: #4bd04b; font-size: 13px; font-weight: normal; }
#d2ec-overlay .d2ec-row { display: flex; align-items: center; gap: 10px; padding: 3px 0; border-bottom: 1px solid #2e2216; }
#d2ec-overlay .d2ec-label { flex: 1; min-width: 0; color: #8f9cff; }
#d2ec-overlay .d2ec-range { flex: none; color: #a89a7c; font-size: 12px; white-space: nowrap; }
#d2ec-overlay .d2ec-row input { flex: none; width: 76px; font-family: ui-monospace, Consolas, monospace; }
#d2ec-overlay .d2ec-row select { flex: 1; min-width: 0; max-width: 60%; }
#d2ec-overlay .d2ec-fixed { margin: 0; padding: 3px 0; color: #8f9cff; }
#d2ec-overlay .d2ec-actions { position: sticky; bottom: -8px; display: flex; align-items: center; gap: 12px; margin-top: 8px; padding: 6px 0 8px; background: #120d08; }
#d2ec-overlay button.d2ec-ok { padding: 5px 28px; color: #17120b; background: #c7a45f; font-weight: bold; }
#d2ec-overlay .d2ec-msg { color: #9fd38a; }
#d2ec-overlay .d2ec-inv { flex: none; padding: 6px 12px 8px; border-top: 1px solid #4a3418; background: #0b0805; --d2ec-cell: min(34px, 7.4vh, calc((100vw - 24px) / 10)); }
#d2ec-overlay .d2ec-invhead { display: flex; align-items: center; gap: 12px; margin-bottom: 4px; font-size: 13px; color: #a89a7c; }
#d2ec-overlay .d2ec-invhead b { color: #c7a45f; font-weight: normal; }
#d2ec-overlay .d2ec-invinfo { color: #e8e2d0; }
#d2ec-overlay .d2ec-grid { display: grid; grid-template-columns: repeat(10, var(--d2ec-cell)); grid-template-rows: repeat(4, var(--d2ec-cell)); width: max-content; background-color: #000;
background-image: linear-gradient(#2e2216 1px, transparent 1px), linear-gradient(90deg, #2e2216 1px, transparent 1px); background-size: var(--d2ec-cell) var(--d2ec-cell); outline: 1px solid #4a3418; }
#d2ec-overlay .d2ec-item { display: grid; place-items: center; overflow: hidden; background: rgba(90,90,180,.22); font-size: 10px; line-height: 1.1; text-align: center; }
#d2ec-overlay .d2ec-item img { max-width: 100%; max-height: 100%; image-rendering: pixelated; pointer-events: none; }
#d2ec-overlay .d2ec-picker { position: absolute; inset: 0; display: flex; flex-direction: column; background: #120d08; }
#d2ec-overlay .d2ec-tabs { flex: none; display: flex; flex-wrap: wrap; gap: 3px; padding: 6px 12px; border-bottom: 1px solid #4a3418; }
#d2ec-overlay .d2ec-tabs button { padding: 2px 7px; font-size: 13px; }
#d2ec-overlay .d2ec-tabs button.on { color: #17120b; background: #c7a45f; }
#d2ec-overlay .d2ec-slots { flex: 1; min-height: 0; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); grid-auto-rows: 118px; gap: 4px; padding: 8px 12px; }
#d2ec-overlay button.d2ec-slot { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 2px; overflow: hidden; background: rgba(0,0,0,.55); border-color: transparent; text-align: center; }
#d2ec-overlay button.d2ec-slot:hover { border-color: #7a6a3a; }
#d2ec-overlay button.d2ec-slot.kept { background: rgba(150,120,50,.24); }
#d2ec-overlay .d2ec-slot img { flex: 1; min-height: 0; max-width: 100%; object-fit: contain; image-rendering: pixelated; }
#d2ec-overlay .d2ec-slot span { flex: none; font-size: 13px; line-height: 1.15; }
#d2ec-overlay .d2ec-modal { position: absolute; inset: 0; display: grid; place-items: center; padding: 16px; background: rgba(0,0,0,.75); }
#d2ec-overlay .d2ec-modal-box { width: min(380px, 100%); padding: 16px 18px; background: linear-gradient(180deg, #2a1610, #140a06); border: 2px solid #b8402e; border-radius: 8px; }
#d2ec-overlay .d2ec-modal-box p { margin: 0 0 12px; }
@media (max-width: 620px) { #d2ec-overlay .d2ec-main { grid-template-columns: 1fr; grid-template-rows: minmax(70px, 2fr) 5fr; } #d2ec-overlay .d2ec-results { border-right: 0; border-bottom: 1px solid #4a3418; } }
`;
style.textContent += `
#d2ed-btn, #d2ed-btn:hover, #d2ed-btn:active { color: #e6fbff; border: 1px solid #35e0ff; border-radius: 7px; padding-top: 0;
background: linear-gradient(135deg, rgba(8,22,40,.96), rgba(18,12,48,.96)); text-shadow: 0 0 8px #35e0ff;
box-shadow: 0 0 10px rgba(53,224,255,.55), inset 0 0 12px rgba(53,224,255,.25); cursor: grab; transition: transform .15s ease, box-shadow .2s ease; }
#d2ed-btn:hover { border-color: #9af0ff; box-shadow: 0 0 18px rgba(53,224,255,.9), inset 0 0 16px rgba(120,90,255,.45); transform: translateY(-1px) scale(1.03); }
#d2ed-btn:active { cursor: grabbing; transform: scale(0.96); }
#d2ed-btn svg { width: 17px; height: 17px; flex: none; filter: drop-shadow(0 0 3px #35e0ff); pointer-events: none; }
#d2ed-btn svg .core { animation: d2ed-pulse 2s ease-in-out infinite; }
@keyframes d2ed-pulse { 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { #d2ed-btn svg .core { animation: none; } }
`;
document.head.append(style);
d2edMakeButton();
}
function d2edMakeButton() {
const POS_KEY = 'd2zh:editButtonPos';
const b = D2ED.button = d2edEl('button', { id: 'd2ed-btn', type: 'button', title: '點一下開啟；按住拖曳可移動', 'aria-label': '大賢者' });
b.innerHTML = '<svg viewBox="0 0 32 32" fill="none" stroke="#35e0ff" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M16 2.5 27.7 9.25v13.5L16 29.5 4.3 22.75V9.25Z"/><path d="M7.5 16c2.4-3.8 5.2-5.7 8.5-5.7s6.100 1.900 8.500 5.700c-2.400 3.800-5.200 5.700-8.500 5.700S9.900 19.800 7.500 16Z"/><circle class="core" cx="16" cy="16" r="3" fill="#9af0ff" stroke="none"/><path d="M16 2.500v4.500M16 25v4.500"/></svg><span>大賢者</span>';
document.body.append(b);
let pos = null, drag = null, dragged = false;
try { const v = JSON.parse(localStorage.getItem(POS_KEY)); if (v && Number.isFinite(v.x) && Number.isFinite(v.y)) pos = v; } catch (_) {}
const place = () => {
const w = b.offsetWidth || 85, h = b.offsetHeight || 28;
const p = pos || { x: innerWidth - w - 12, y: 12 };
b.style.left = Math.max(0, Math.min(innerWidth - w, p.x)) + 'px';
b.style.top = Math.max(0, Math.min(innerHeight - h, p.y)) + 'px';
};
const open = () => { d2edOpen(); d2edRehome(); };
const handle = e => {
if (e.type === 'pointerdown' && e.button === 0) {
const r = b.getBoundingClientRect();
dragged = false;
drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: r.left, y: r.top };
try { b.setPointerCapture(e.pointerId); } catch (_) {}
} else if (e.type === 'pointermove' && drag && e.pointerId === drag.id) {
const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
if (!dragged && Math.hypot(dx, dy) < 6) return;
dragged = true;
pos = { x: drag.x + dx, y: drag.y + dy };
place();
} else if ((e.type === 'pointerup' || e.type === 'pointercancel') && drag && e.pointerId === drag.id) {
drag = null;
if (dragged) {
pos = { x: parseFloat(b.style.left), y: parseFloat(b.style.top) };
try { localStorage.setItem(POS_KEY, JSON.stringify(pos)); } catch (_) {}
}
}
};
for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend']) {
window.addEventListener(type, e => {
if (!(e.target instanceof Element)) return;
const onButton = !!e.target.closest('#d2ed-btn');
if (!onButton && !e.target.closest('#d2ed-overlay') && !e.target.closest('#d2ec-overlay')) return;
if (onButton) handle(e);
if (type === 'click') {
if (!onButton) return;
e.preventDefault(); e.stopImmediatePropagation();
b.blur();
if (dragged && e.detail !== 0) dragged = false; else open();
return;
}
e.stopImmediatePropagation();
}, true);
}
function d2edRehome() {
const fs = document.fullscreenElement;
const home = fs && !/^(CANVAS|VIDEO|IFRAME|IMG)$/.test(fs.tagName) && fs !== document.documentElement ? fs : document.body;
for (const el of [b, D2ED.panel, document.getElementById('d2ec-overlay')]) if (el && el.parentNode !== home) home.append(el);
place();
}
addEventListener('resize', place);
document.addEventListener('fullscreenchange', d2edRehome);
setInterval(() => { if (!b.isConnected) d2edRehome(); }, 1000);
place();
}
const D2SPD = { speed: 1, real: null, virt: null, raf: null, native: null };
function d2spdHook() {
if (D2SPD.raf) return;
D2SPD.native = window.requestAnimationFrame;
D2SPD.real = D2SPD.virt = null;
D2SPD.raf = D2SPD.native;
window.requestAnimationFrame = callback => D2SPD.native.call(window, ts => {
if (D2SPD.real === null) D2SPD.real = D2SPD.virt = ts;
else if (ts > D2SPD.real) { D2SPD.virt += (ts - D2SPD.real) * D2SPD.speed; D2SPD.real = ts; }
callback(D2SPD.virt);
});
D2SPD.raf = window.requestAnimationFrame;
}
function d2spdStart() {
const MIN = 1, MAX = 3, STEP = 0.25;
let isProtected = false, before = 1, timer = null, alive = true;
d2spdHook();
const el = d2edEl('div', { id: 'd2-speed-panel' });
const val = d2edEl('b', {}), status = d2edEl('small', {});
const update = () => {
val.textContent = D2SPD.speed.toFixed(2) + 'x';
status.textContent = isProtected ? '429 限流，暫時降為 1x' : '存檔監控中';
el.classList.toggle('warn', isProtected);
};
const set = (v, fromProtection) => {
D2SPD.speed = Math.min(MAX, Math.max(MIN, Math.round(v * 100) / 100));
if (!fromProtection) { isProtected = false; clearTimeout(timer); }
window.__D2_CURRENT_SPEED__ = D2SPD.speed;
window.dispatchEvent(new CustomEvent('d2:speed-change', { detail: { speed: D2SPD.speed, isProtected } }));
update();
};
const protect = () => {
if (!alive) return;
if (!isProtected) before = D2SPD.speed;
isProtected = true;
set(1, true);
clearTimeout(timer);
timer = setTimeout(() => set(before), 15000);
};
const prevFetch = window.fetch;
const myFetch = async function (...args) {
const response = await prevFetch.apply(window, args);
const url = String((args[0] && args[0].url) || args[0] || '');
if (alive && url.includes('/api/save') && response.status === 429) protect();
return response;
};
window.fetch = myFetch;
const XP = XMLHttpRequest.prototype, prevOpen = XP.open, prevSend = XP.send;
const myOpen = function (method, url, ...rest) { this._d2spdUrl = String(url || ''); return prevOpen.call(this, method, url, ...rest); };
const mySend = function (...args) {
this.addEventListener('load', () => { if (String(this._d2spdUrl).includes('/api/save') && this.status === 429) protect(); });
return prevSend.apply(this, args);
};
XP.open = myOpen; XP.send = mySend;
const button = (text, onclick) => d2edEl('button', { type: 'button', onclick: e => { e.stopPropagation(); onclick(); e.currentTarget && e.currentTarget.blur(); } }, text);
el.append(d2edEl('span', {}, '⚡ 加速'), button('−', () => set(D2SPD.speed - STEP)), val, button('＋', () => set(D2SPD.speed + STEP)), button('1x', () => set(1)), status);
let drag = null;
el.addEventListener('pointerdown', e => {
e.stopPropagation();
if (e.target.closest('button')) return;
const r = el.getBoundingClientRect();
drag = { x: e.clientX - r.left, y: e.clientY - r.top };
try { el.setPointerCapture(e.pointerId); } catch (_) {}
});
el.addEventListener('pointermove', e => {
if (!drag) return;
el.style.left = Math.max(0, Math.min(innerWidth - el.offsetWidth, e.clientX - drag.x)) + 'px';
el.style.top = Math.max(0, Math.min(innerHeight - el.offsetHeight, e.clientY - drag.y)) + 'px';
});
el.addEventListener('pointerup', () => { drag = null; });
el.addEventListener('pointercancel', () => { drag = null; });
for (const type of ['mousedown', 'mouseup', 'click', 'touchstart', 'touchend']) el.addEventListener(type, e => e.stopPropagation());
document.body.append(el);
set(1);
return { stop() {
alive = false;
clearTimeout(timer);
D2SPD.speed = 1;
window.__D2_CURRENT_SPEED__ = 1;
if (window.fetch === myFetch) window.fetch = prevFetch;
if (XP.open === myOpen) XP.open = prevOpen;
if (XP.send === mySend) XP.send = prevSend;
if (D2SPD.virt === D2SPD.real && window.requestAnimationFrame === D2SPD.raf) { window.requestAnimationFrame = D2SPD.native; D2SPD.raf = null; }
el.remove();
} };
}

const D2HELP_BASE = 'https://raw.githubusercontent.com/jogafa1456/BAD_D2/refs/heads/main/';
const D2HELP = [
{ id: 'tower', name: '爬塔助手', file: 'Auto.js', panel: 'ac-wrap' },
{ id: 'forge', name: '淬鍊助手', file: 'Forging.js', panel: 'ds-temper-helper' },
{ id: 'gamble', name: '賭博助手', file: 'du_bo.js', panel: 'd2s-gamble-helper-v4' },
{ id: 'speed', name: '加速助手', start: d2spdStart, panel: 'd2-speed-panel' },
];
const D2HELP_RUN = {}, D2HELP_BUSY = new Set();
async function d2helpFetch(file) {
const r = await fetch(D2HELP_BASE + file, { cache: 'no-store' });
if (!r.ok) throw new Error('下載失敗 HTTP ' + r.status);
return (await r.text()).replace(/(\|\|\s*)'\d{6,}:[\w-]{30,}'/g, "$1''").replace(/(ds_tg_chatid'\)\s*\|\|\s*)'-?\d+'/g, "$1''");
}
function d2helpSandbox() {
const run = { alive: true };
const undo = [], timers = new Set(), made = [];
const touched = new Map();
const remember = (target, key) => {
let keys = touched.get(target);
if (!keys) touched.set(target, keys = new Set());
if (keys.has(key)) return;
keys.add(key);
const old = Object.getOwnPropertyDescriptor(target, key);
undo.push(() => { if (old) Object.defineProperty(target, key, old); else delete target[key]; });
};
const gate = fn => typeof fn === 'function' ? function () { if (run.alive) return fn.apply(this, arguments); } : () => {};
const later = (fn, ms, ...a) => { const t = window.setTimeout(gate(fn), ms, ...a); timers.add(t); return t; };
const every = (fn, ms, ...a) => { const t = window.setInterval(gate(fn), ms, ...a); timers.add(t); return t; };
const frame = fn => window.requestAnimationFrame(gate(fn));
const listen = target => (type, fn, opt) => { target.addEventListener(type, fn, opt); undo.push(() => target.removeEventListener(type, fn, opt)); };
class Observer extends window.MutationObserver {
constructor(fn) { super(gate(fn)); undo.push(() => this.disconnect()); }
}
const wrap = (target, extra) => new Proxy(target, {
get(t, key) {
if (Object.prototype.hasOwnProperty.call(extra, key)) return extra[key]();
const v = Reflect.get(t, key);
return typeof v === 'function' && !v.prototype ? v.bind(t) : v;
},
set(t, key, value) { remember(t, key); return Reflect.set(t, key, value); },
defineProperty(t, key, desc) { remember(t, key); return Reflect.defineProperty(t, key, desc); },
});
const doc = wrap(document, {
addEventListener: () => listen(document),
createElement: () => (...a) => { const el = document.createElement(...a); made.push(el); return el; },
});
const win = wrap(window, {
window: () => win, self: () => win, document: () => doc,
addEventListener: () => listen(window),
setTimeout: () => later, setInterval: () => every, requestAnimationFrame: () => frame,
d2Game: () => window.d2Game || D2GAME.game || undefined,
});
const RealWeakMap = window.WeakMap;
const FakeWeakMap = function (init) { return new RealWeakMap(init); };
FakeWeakMap.prototype = new Proxy(RealWeakMap.prototype, {
set(proto, key, value) {
const orig = proto[key];
const hooked = function () { return (run.alive ? value : orig).apply(this, arguments); };
proto[key] = hooked;
undo.push(() => { if (proto[key] === hooked) proto[key] = orig; });
return true;
},
});
run.globals = { window: win, self: win, document: doc, setTimeout: later, setInterval: every, requestAnimationFrame: frame,
addEventListener: listen(window), MutationObserver: Observer, WeakMap: FakeWeakMap };
run.stop = () => {
run.alive = false;
for (const t of timers) { window.clearTimeout(t); window.clearInterval(t); }
for (const fn of undo.reverse()) { try { fn(); } catch (e) { console.warn('[大賢者] 復原失敗', e); } }
for (const el of made) el.remove();
};
return run;
}
function d2helpGameRestore(id) {
const proto = D2GAME.proto, game = D2GAME.game;
if (id === 'tower') {
for (const w of new Set([window.__acLiveWorld, game && game.world, D2ED.world])) {
if (w && w.__acOL) { w.loot = w.__acOL; delete w.__acOL; }
}
const tk = game && game.app && game.app.ticker;
if (tk && tk.__acOrigMax !== undefined) { tk.maxFPS = tk.__acOrigMax; tk.minFPS = tk.__acOrigMin; delete tk.__acOrigMax; delete tk.__acOrigMin; }
}
const run = D2HELP_RUN[id];
if (id === 'forge' && run) {
if (proto && run.forgeTry) { proto.forgeTry = run.forgeTry; delete proto.__dsForceTemperPatched; }
if (game && game.__dsActHooked) { delete game.forgeActions; delete game.__dsActHooked; }
}
}
function d2helpStop(id) {
const run = D2HELP_RUN[id];
if (!run) return;
try { d2helpGameRestore(id); } catch (e) { console.warn('[大賢者] 復原失敗', e); }
run.stop();
delete D2HELP_RUN[id];
}
async function d2helpStart(helper) {
if (D2HELP_BUSY.has(helper.id)) return false;
if (D2HELP_RUN[helper.id] && document.getElementById(helper.panel)) { d2edToast(helper.name + '已經開啟'); return false; }
D2HELP_BUSY.add(helper.id);
try {
if (helper.start) {
if (!d2edUnlocked()) return false;
d2helpStop(helper.id);
D2HELP_RUN[helper.id] = helper.start();
return true;
}
const code = await d2helpFetch(helper.file);
if (!d2edUnlocked()) return false;
d2helpStop(helper.id);
const run = d2helpSandbox();
run.forgeTry = D2GAME.proto && D2GAME.proto.forgeTry;
D2HELP_RUN[helper.id] = run;
new Function(...Object.keys(run.globals), code)(...Object.values(run.globals));
return true;
} catch (e) {
d2helpStop(helper.id);
console.warn(helper.name + '載入失敗：' + (e && e.message || e));
d2edToast(helper.name + '載入失敗');
return false;
} finally { D2HELP_BUSY.delete(helper.id); }
}
function d2helpSection() {
const box = d2edEl('section', { class: 'd2ed-sec' });
for (const h of D2HELP) {
const on = !!D2HELP_RUN[h.id];
box.append(d2edEl('div', { class: 'd2ed-row', style: 'align-items: center' },
d2edEl('b', { style: 'flex: 1' }, h.name),
d2edEl('span', { class: 'd2ed-note' }, on ? '目前：開啟' : '目前：關閉'),
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: async e => {
e.target.disabled = true; e.target.textContent = '載入中…';
const ok = await d2helpStart(h);
if (!D2ED.panel) return;
if (ok) { D2ED.panel.remove(); D2ED.panel = null; } else d2edRender();
} }, '開啟'),
d2edEl('button', { type: 'button', onclick: () => { d2helpStop(h.id); d2edRender(); d2edToast(h.name + '已關閉'); } }, '關閉')));
}
return box;
}
function d2helpDictionary() {
d2helpFetch('dictionary.js').then(code => new Function(code)()).catch(e => console.warn('[大賢者] 字典載入失敗', e));
}

/* ====== Web Audio API 科幻系統音效引擎（免外部音檔） ====== */
const D2ED_SFX = { ctx: null };
function d2edSfx(type) {
try {
const AC = window.AudioContext || window.webkitAudioContext;
if (!AC) return;
const ctx = D2ED_SFX.ctx || (D2ED_SFX.ctx = new AC());
if (ctx.state === 'suspended') ctx.resume();
const now = ctx.currentTime;
if (type === 'open') {
// 能量啟動低頻掃描 + 高頻全息共鳴和弦
const osc1 = ctx.createOscillator(), g1 = ctx.createGain();
osc1.type = 'sawtooth';
osc1.frequency.setValueAtTime(140, now);
osc1.frequency.exponentialRampToValueAtTime(520, now + 0.14);
osc1.frequency.exponentialRampToValueAtTime(880, now + 0.26);
const filter = ctx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.setValueAtTime(600, now);
filter.frequency.exponentialRampToValueAtTime(3200, now + 0.22);
g1.gain.setValueAtTime(0.001, now);
g1.gain.linearRampToValueAtTime(0.07, now + 0.04);
g1.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
osc1.connect(filter); filter.connect(g1); g1.connect(ctx.destination);
osc1.start(now); osc1.stop(now + 0.35);

const osc2 = ctx.createOscillator(), g2 = ctx.createGain();
osc2.type = 'sine';
osc2.frequency.setValueAtTime(1046.5, now + 0.06);
osc2.frequency.exponentialRampToValueAtTime(1318.5, now + 0.22);
g2.gain.setValueAtTime(0.001, now + 0.06);
g2.gain.linearRampToValueAtTime(0.055, now + 0.1);
g2.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
osc2.connect(g2); g2.connect(ctx.destination);
osc2.start(now + 0.06); osc2.stop(now + 0.4);
} else if (type === 'close') {
// 能量收束降頻音效
const osc = ctx.createOscillator(), g = ctx.createGain();
osc.type = 'triangle';
osc.frequency.setValueAtTime(640, now);
osc.frequency.exponentialRampToValueAtTime(120, now + 0.2);
g.gain.setValueAtTime(0.06, now);
g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
osc.connect(g); g.connect(ctx.destination);
osc.start(now); osc.stop(now + 0.23);
} else if (type === 'click') {
// 清脆 UI 光學按鍵聲
const osc = ctx.createOscillator(), g = ctx.createGain();
osc.type = 'sine';
osc.frequency.setValueAtTime(1180, now);
osc.frequency.exponentialRampToValueAtTime(620, now + 0.045);
g.gain.setValueAtTime(0.04, now);
g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
osc.connect(g); g.connect(ctx.destination);
osc.start(now); osc.stop(now + 0.055);
}
} catch (_) { }
}

/* ====== 科技風外觀與酷炫全息彈窗動畫（V4 升級） ====== */
function d2edTheme() {
const style = document.createElement('style');
style.textContent = `
@keyframes d2ed-bg-fade-in {
from { opacity: 0; backdrop-filter: blur(0px); -webkit-backdrop-filter: blur(0px); }
to { opacity: 1; backdrop-filter: blur(7px); -webkit-backdrop-filter: blur(7px); }
}
@keyframes d2ed-bg-fade-out {
from { opacity: 1; backdrop-filter: blur(7px); -webkit-backdrop-filter: blur(7px); }
to { opacity: 0; backdrop-filter: blur(0px); -webkit-backdrop-filter: blur(0px); }
}
@keyframes d2ed-holo-open {
0% { opacity: 0; transform: perspective(900px) rotateX(32deg) scaleX(0.15) scaleY(0.02); filter: brightness(3.2) contrast(1.6) drop-shadow(0 0 28px #35e0ff); }
24% { opacity: 1; transform: perspective(900px) rotateX(14deg) scaleX(1.06) scaleY(0.05); filter: brightness(2.5) drop-shadow(0 0 36px #9af0ff); }
34% { transform: perspective(900px) rotateX(-4deg) scaleX(1.03) scaleY(1.04) skewX(-2deg); filter: brightness(1.5) drop-shadow(0 0 22px #35e0ff); }
50% { transform: perspective(900px) rotateX(2deg) scaleX(0.99) scaleY(0.99) skewX(1deg); filter: brightness(1.2); }
68% { transform: perspective(900px) rotateX(0deg) scale(1.01) skewX(0deg); filter: brightness(1.08); }
100% { opacity: 1; transform: perspective(900px) rotateX(0deg) scale(1); filter: brightness(1); box-shadow: 0 0 24px rgba(53,224,255,.55), inset 0 0 16px rgba(53,224,255,.18); }
}
@keyframes d2ed-holo-close {
0% { opacity: 1; transform: perspective(900px) rotateX(0deg) scale(1); filter: brightness(1); }
40% { opacity: 0.9; transform: perspective(900px) rotateX(12deg) scaleX(1.05) scaleY(0.04); filter: brightness(2.6) drop-shadow(0 0 30px #35e0ff); }
100% { opacity: 0; transform: perspective(900px) rotateX(28deg) scaleX(0) scaleY(0.01); filter: brightness(3.5) blur(3px); }
}
@keyframes d2ed-scan {
0% { transform: translateY(-100%); }
100% { transform: translateY(420%); }
}
@keyframes d2ed-border-glow {
0%, 100% { border-color: rgba(53,224,255,.85); }
50% { border-color: rgba(154,240,255,1); }
}

#d2ed-overlay, #d2ec-overlay, #d2-speed-panel { color: #d9f6ff; }
#d2ed-overlay { padding: 8px; font-size: 13px; background: radial-gradient(circle at center, rgba(10,36,68,.5), rgba(2,10,22,.72)); animation: d2ed-bg-fade-in .26s ease-out forwards; }
#d2ed-overlay.d2ed-closing { animation: d2ed-bg-fade-out .26s ease-in forwards; pointer-events: none; }
#d2ed-overlay .d2ed-card, #d2ed-overlay .d2ed-modal-box, #d2ec-overlay .d2ec-modal-box, #d2-speed-panel {
background: linear-gradient(135deg, rgba(6,18,36,.96), rgba(16,10,44,.96)); border: 1px solid #35e0ff; border-radius: 10px;
box-shadow: 0 0 22px rgba(53,224,255,.55), inset 0 0 16px rgba(53,224,255,.18); }
#d2ed-overlay .d2ed-card {
width: min(380px, 100%); position: relative; overflow: hidden; transform-origin: center center;
animation: d2ed-holo-open .46s cubic-bezier(.16, 1, .3, 1) forwards, d2ed-border-glow 3s ease-in-out infinite;
}
#d2ed-overlay .d2ed-card::before, #d2ed-overlay .d2ed-card::after {
content: ''; position: absolute; width: 14px; height: 14px; pointer-events: none; z-index: 4;
border: 2px solid #9af0ff; filter: drop-shadow(0 0 6px #35e0ff);
}
#d2ed-overlay .d2ed-card::before { top: 4px; left: 4px; border-right: 0; border-bottom: 0; border-radius: 4px 0 0 0; }
#d2ed-overlay .d2ed-card::after { bottom: 4px; right: 4px; border-left: 0; border-top: 0; border-radius: 0 0 4px 0; }
#d2ed-overlay.d2ed-closing .d2ed-card {
animation: d2ed-holo-close .26s cubic-bezier(.4, 0, 1, 1) forwards;
}
#d2ed-overlay .d2ed-scanline {
position: absolute; inset: 0; height: 28%; pointer-events: none; z-index: 2;
background: linear-gradient(180deg, transparent, rgba(53,224,255,.16), transparent);
animation: d2ed-scan 2.4s linear infinite;
}
to { opacity: 1; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
}
@keyframes d2ed-bg-fade-out {
from { opacity: 1; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
to { opacity: 0; backdrop-filter: blur(0px); -webkit-backdrop-filter: blur(0px); }
}
@keyframes d2ed-holo-open {
0% { opacity: 0; transform: scale(0.86) translateY(20px); filter: brightness(1.8) saturate(1.4); box-shadow: 0 0 0 rgba(53,224,255,0); }
55% { opacity: 1; transform: scale(1.02) translateY(-3px); filter: brightness(1.2); box-shadow: 0 0 28px rgba(53,224,255,.75), inset 0 0 22px rgba(53,224,255,.3); }
100% { opacity: 1; transform: scale(1) translateY(0); filter: brightness(1); box-shadow: 0 0 18px rgba(53,224,255,.5), inset 0 0 14px rgba(53,224,255,.16); }
}
@keyframes d2ed-holo-close {
0% { opacity: 1; transform: scale(1); filter: brightness(1); }
100% { opacity: 0; transform: scale(0.9) translateY(14px); filter: brightness(1.5) blur(2px); }
}
@keyframes d2ed-scan {
0% { transform: translateY(-100%); }
100% { transform: translateY(420%); }
}
@keyframes d2ed-border-glow {
0%, 100% { border-color: rgba(53,224,255,.85); }
50% { border-color: rgba(154,240,255,1); }
}

#d2ed-overlay, #d2ec-overlay, #d2-speed-panel { color: #d9f6ff; }
#d2ed-overlay { padding: 8px; font-size: 13px; background: rgba(2, 10, 22, 0.55); animation: d2ed-bg-fade-in .24s ease-out forwards; }
#d2ed-overlay.d2ed-closing { animation: d2ed-bg-fade-out .22s ease-in forwards; pointer-events: none; }
#d2ed-overlay .d2ed-card, #d2ed-overlay .d2ed-modal-box, #d2ec-overlay .d2ec-modal-box, #d2-speed-panel {
background: linear-gradient(135deg, rgba(6,18,36,.96), rgba(16,10,44,.96)); border: 1px solid #35e0ff; border-radius: 10px;
box-shadow: 0 0 18px rgba(53,224,255,.5), inset 0 0 14px rgba(53,224,255,.16); }
#d2ed-overlay .d2ed-card {
width: min(380px, 100%); position: relative; overflow: hidden;
animation: d2ed-holo-open .34s cubic-bezier(.16, 1, .3, 1) forwards, d2ed-border-glow 3s ease-in-out infinite;
}
#d2ed-overlay.d2ed-closing .d2ed-card {
animation: d2ed-holo-close .2s cubic-bezier(.4, 0, 1, 1) forwards;
}
#d2ed-overlay .d2ed-scanline {
position: absolute; inset: 0; height: 28%; pointer-events: none; z-index: 2;
background: linear-gradient(180deg, transparent, rgba(53,224,255,.12), transparent);
animation: d2ed-scan 2.8s linear infinite;
}
#d2ed-overlay .d2ed-head { position: relative; z-index: 3; gap: 4px 8px; padding: 8px 12px; border-color: rgba(53,224,255,.35); background: rgba(4,16,30,.55); }
#d2ed-overlay .d2ed-head b { color: #e6fbff; font-size: 15px; letter-spacing: 3px; text-shadow: 0 0 10px #35e0ff; }
#d2ed-overlay .d2ed-ver { color: #9af0ff; border-color: rgba(53,224,255,.65); font-size: 11px; line-height: 16px; box-shadow: 0 0 6px rgba(53,224,255,.35); }
#d2ed-overlay .d2ed-msg { min-width: 0; color: #8dffcf; font-size: 12px; }
#d2ed-overlay .d2ed-x, #d2ec-overlay button.d2ec-x { color: #9af0ff; transition: transform .15s ease, color .15s ease; }
#d2ed-overlay .d2ed-x:hover, #d2ec-overlay button.d2ec-x:hover { color: #fff; transform: scale(1.15); text-shadow: 0 0 8px #35e0ff; }
#d2ed-overlay .d2ed-body { position: relative; z-index: 3; padding: 6px 12px 12px; overflow-x: hidden; }
#d2ed-overlay h3 { flex-wrap: wrap; margin: 8px 0 4px; color: #7fe9ff; font-size: 13px; text-shadow: 0 0 6px rgba(53,224,255,.4); }
#d2ed-overlay h3 button { font-size: 11px !important; }
#d2ed-overlay .d2ed-row { flex-wrap: wrap; gap: 5px; margin-top: 6px; }
#d2ed-overlay .d2ed-note { color: #8fb6c9; font-size: 11px; line-height: 1.45; }
#d2ed-overlay small { color: #7fa3b8; }
#d2ed-overlay button:not(.d2ed-x), #d2ec-overlay button:not(.d2ec-x):not(.d2ec-slot):not(.d2ec-result), #d2-speed-panel button {
padding: 3px 9px; font-size: 12px; line-height: 1.5; color: #e6fbff; text-shadow: 0 0 6px rgba(53,224,255,.8);
background: linear-gradient(135deg, rgba(14,42,70,.95), rgba(34,24,80,.95)); border: 1px solid rgba(53,224,255,.6); border-radius: 6px;
box-shadow: inset 0 0 8px rgba(53,224,255,.18); cursor: pointer; transition: all .15s ease; }
#d2ed-overlay button:not(.d2ed-x):hover, #d2ec-overlay button:not(.d2ec-x):hover, #d2-speed-panel button:hover { border-color: #9af0ff; box-shadow: 0 0 10px rgba(53,224,255,.85), inset 0 0 10px rgba(120,90,255,.45); }
#d2ed-overlay button.d2ed-main, #d2ec-overlay button.d2ec-ok, #d2ec-overlay .d2ec-tabs button.on {
color: #fff !important; background: linear-gradient(135deg, #0b5f80, #3a2a9a) !important; border-color: #9af0ff !important; font-weight: bold; }
#d2ed-overlay button:not(.d2ed-x):disabled { opacity: .4; box-shadow: none; }
#d2ed-overlay input, #d2ed-overlay select.d2ed-preset, #d2ec-overlay input, #d2ec-overlay select {
color: #e6fbff; background: rgba(2,10,22,.85); border: 1px solid rgba(53,224,255,.45); border-radius: 5px; }
#d2ed-overlay input { width: 72px; padding: 2px 5px; font-size: 12px; }
#d2ed-overlay input.d2ed-preset-name, #d2ed-overlay select.d2ed-preset { width: auto; flex: 1 1 110px; font-size: 12px; }
#d2ed-overlay .d2ed-keep { align-items: flex-start; font-size: 12px; color: #d9f6ff; }
#d2ed-overlay .d2ed-keep input { width: 14px; height: 14px; }
#d2ed-overlay .d2ed-presets > div { flex-wrap: wrap; gap: 5px; }
#d2ed-overlay .d2ed-attrs, #d2ed-overlay .d2ed-grid { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 5px; }
#d2ed-overlay .d2ed-attr { flex-wrap: wrap; gap: 4px; padding: 3px 6px; background: rgba(2,10,22,.6); border-color: rgba(53,224,255,.22); }
#d2ed-overlay .d2ed-attr b { color: #e6fbff; min-width: 100%; }
#d2ed-overlay label { gap: 5px; }
#d2ed-overlay label span { min-width: 0; }
#d2ec-overlay { background: linear-gradient(135deg, rgba(8,22,42,.98), rgba(18,12,48,.98)); animation: d2ed-holo-open .28s cubic-bezier(.16, 1, .3, 1) forwards; }
#d2ec-overlay .d2ec-head, #d2ec-overlay .d2ec-results, #d2ec-overlay .d2ec-inv, #d2ec-overlay .d2ec-tabs { border-color: rgba(53,224,255,.3); }
#d2ec-overlay .d2ec-head b { color: #e6fbff; text-shadow: 0 0 8px #35e0ff; }
#d2ec-overlay .d2ec-inv, #d2ec-overlay .d2ec-picker, #d2ec-overlay .d2ec-actions { background: #0a1226; }
#d2-speed-panel { position: fixed; top: 56px; left: 12px; z-index: 2147483647; display: flex; flex-wrap: wrap; align-items: center; gap: 5px;
width: max-content; max-width: calc(100vw - 24px); box-sizing: border-box; padding: 5px 9px; font: 12px/1.4 ${D2ZH_FONT}; cursor: move; user-select: none; touch-action: none; }
#d2-speed-panel b { min-width: 40px; text-align: center; color: #8dffcf; }
#d2-speed-panel small { color: #8fb6c9; }
#d2-speed-panel.warn { border-color: #ff6b81; }
#d2-speed-panel.warn b, #d2-speed-panel.warn small { color: #ff8a9a; }
`;
document.head.append(style);
}

d2edInstall();
d2edTheme();
if (!D2ZH_ONLINE) d2helpDictionary();
})();
