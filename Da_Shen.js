void (function D2MOD_V13_LITE() {
if (window.__D2MOD_V13_LOADED) return;
window.__D2MOD_V13_LOADED = true;

const D2ZH_VERSION = 'V13大神精簡版';
window.__D2ZH_VERSION = D2ZH_VERSION;
const D2ED_TEMPER_DICT_URL = 'https://raw.githubusercontent.com/jogafa1456/BAD_D2/refs/heads/main/dictionary.js';
const UI_FONT = '"Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans TC", "PingFang TC", sans-serif';

const D2ED = {
player: null, extras: null, world: null, build: null,
added: new WeakMap(), changed: new WeakMap(), kept: new WeakSet(),
button: null, panel: null, presetName: '',
el: null, render: null, toast: null, inRun: null, readSave: null, syncLinkedState: null,
mod: {
sections: [],
registerSection(fn) {
if (typeof fn === 'function' && !this.sections.includes(fn)) {
this.sections.push(fn);
if (D2ED.panel && typeof d2edRender === 'function') d2edRender();
}
}
}
};

const D2ED_SAVE_KEY = 'd2-survivors/save/v1';
const D2ED_ELEMENTS = ['fire', 'cold', 'lightning', 'poison', 'magic'];
const D2ED_ATTR_BASE = {
amazon: { strength: 20, dexterity: 25, vitality: 20, energy: 15 },
assassin: { strength: 20, dexterity: 20, vitality: 20, energy: 25 },
barbarian: { strength: 30, dexterity: 20, vitality: 25, energy: 10 },
druid: { strength: 15, dexterity: 20, vitality: 25, energy: 20 },
necromancer: { strength: 15, dexterity: 25, vitality: 15, energy: 25 },
paladin: { strength: 25, dexterity: 20, vitality: 25, energy: 15 },
sorceress: { strength: 10, dexterity: 25, vitality: 10, energy: 35 },
};
const D2ED_LIFE_PER_VIT = { amazon: 6, assassin: 6, barbarian: 8, druid: 4, necromancer: 4, paladin: 6, sorceress: 4 };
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
if (!p) return NaN;
if (path === 'crit') return D2ED.extras && typeof D2ED.extras.crit === 'number' ? D2ED.extras.crit : NaN;
const [a, b] = path.split('.');
if (b) return p[a] && typeof p[a] === 'object' ? p[a][b] : NaN;
return p[a];
}
function d2edSet(path, v) {
const p = D2ED.player;
if (!p) return;
if (path === 'crit') {
if (D2ED.extras) D2ED.extras.crit = v;
return;
}
const [a, b] = path.split('.');
if (b) {
if (!p[a] || typeof p[a] !== 'object') p[a] = {};
p[a][b] = v;
} else {
p[a] = v;
}
}
function d2edEnforceLockedFields() {
if (!d2edInRun() || !D2ED.player) return;
const chg = D2ED.changed.get(D2ED.player);
if (!chg) return;
for (const [path, v] of Object.entries(chg)) {
if (path === 'life') continue;
if (typeof v === 'number' && Number.isFinite(v)) {
const cur = d2edGet(path);
if (Number.isFinite(cur) && Math.abs(cur - v) > 1e-6) {
d2edSet(path, v);
}
}
}
if (typeof D2ED.player.maxLife === 'number' && typeof D2ED.player.life === 'number' && D2ED.player.life > D2ED.player.maxLife) {
D2ED.player.life = D2ED.player.maxLife;
}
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
return p && b && b.kit && b.kit.id === p.cls && b.attributes && typeof b.attributes.strength === 'number' ? b : null;
}
function d2edAttribute(attr, n) {
const p = D2ED.player;
if (!p) return false;
if (!p.mastery || typeof p.mastery !== 'object') p.mastery = {};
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
p.mastery.physical = (p.mastery.physical || 0) + 0.05 * n;
p.strDamage = (p.strDamage || 0) + 0.05 * n;
} else if (attr === 'dexterity') {
if (D2ED.extras && typeof D2ED.extras.crit === 'number') D2ED.extras.crit += 0.01 * n;
p.dexDamage = (p.dexDamage || 0) + 0.03 * n;
p.dexterity = (p.dexterity || 0) + 5 * n;
} else if (attr === 'vitality') {
const life = (D2ED_LIFE_PER_VIT[p.cls] || 6) * 5 * n;
p.maxLife = Math.max(1, (p.maxLife || 1) + life);
p.life = Math.max(1, Math.min(p.maxLife, (p.life || 1) + life));
} else if (attr === 'energy') {
for (const el of D2ED_ELEMENTS) p.mastery[el] = (p.mastery[el] || 0) + 0.05 * n;
p.energyDamage = (p.energyDamage || 0) + 0.05 * n;
}
const added = D2ED.added.get(p) || {};
added[attr] = (added[attr] || 0) + 5 * n;
D2ED.added.set(p, added);
return true;
}
const D2ED_KEEP_KEY = 'd2ed:runKeep';
const D2ED_KEEP_SKIP = new Set(['life']);
function d2edKeepRead() {
try { const v = JSON.parse(localStorage.getItem(D2ED_KEEP_KEY)); return v && typeof v === 'object' ? { fields: v.fields || {}, attrs: v.attrs || {} } : null; } catch (_) { return null; }
}
function d2edKeepWrite(keep) {
try { keep ? localStorage.setItem(D2ED_KEEP_KEY, JSON.stringify(keep)) : localStorage.removeItem(D2ED_KEEP_KEY); } catch (e) { alert('無法儲存設定：' + e); }
}
const D2ED_PRESET_KEY = 'd2ed:runPresets';
const D2ED_PRESET_MAX = 20;
function d2edPresetsRead() {
try {
const v = JSON.parse(localStorage.getItem(D2ED_PRESET_KEY));
return Array.isArray(v) ? v.filter(x => x && typeof x.name === 'string').map(x => ({ name: x.name, fields: x.fields || {}, attrs: x.attrs || {} })) : [];
} catch (_) { return []; }
}
function d2edPresetsWrite(list) {
try { localStorage.setItem(D2ED_PRESET_KEY, JSON.stringify(list)); return true; } catch (e) { alert('無法儲存組合：' + e); return false; }
}
function d2edPresetApply(p, preset) {
const added = D2ED.added.get(p) || {};
let short = false;
for (const attr of ['strength', 'dexterity', 'vitality', 'energy']) {
const n = Math.trunc(((preset.attrs[attr] || 0) - (added[attr] || 0)) / 5);
if (n && !d2edAttribute(attr, n)) short = true;
}
for (const [path] of D2ED_FIELDS) {
const v = preset.fields[path];
if (typeof v === 'number' && Number.isFinite(v)) { d2edSet(path, v); d2edChanged(p)[path] = v; }
}
if (typeof preset.fields.maxLife === 'number') p.life = Math.min(p.life, p.maxLife);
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
const build = d2edBuildOf(p);
if (build && (build.history || []).length) {
D2ED.added.set(p, { ...keep.attrs });
} else {
for (const [attr, points] of Object.entries(keep.attrs)) {
const n = Math.trunc(points / 5);
if (n && ['strength', 'dexterity', 'vitality', 'energy'].includes(attr)) d2edAttribute(attr, n);
}
}
for (const [path] of D2ED_FIELDS) {
const v = keep.fields[path];
if (typeof v === 'number' && Number.isFinite(v)) { d2edSet(path, v); d2edChanged(p)[path] = v; }
}
if (typeof keep.fields.maxLife === 'number') p.life = p.maxLife;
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
try { localStorage.setItem(D2ED_SAVE_KEY, JSON.stringify(save)); } catch (e) { alert('存檔寫入失敗：' + e); }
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
else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : String(v));
}
for (const k of kids) if (k != null) e.append(k);
return e;
}
function d2edRound(v, digits) {
return Number.isFinite(v) ? String(Number(v.toFixed(digits))) : '';
}
function d2edToast(msg) {
const t = D2ED.panel && D2ED.panel.querySelector('.d2ed-msg');
if (t) {
t.textContent = msg;
clearTimeout(t._h);
t._h = setTimeout(() => { t.textContent = ''; }, 2500);
return;
}
console.log('[大神系統]', msg);
}
function d2edRunSection() {
const box = d2edEl('section', { class: 'd2ed-sec' }, d2edEditTitle('本局人物'));
if (!d2edInRun()) {
box.append(d2edEl('p', { class: 'd2ed-note' },
D2ED.player ? '目前不在遊戲中。進入遊戲後即可直接修改。'
: '還沒抓到人物資料：進入遊戲、打到第一隻怪物後就會出現。'));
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
box.append(d2edEl('p', { class: 'd2ed-note' }, '屬性加減跟升級時選屬性卡一樣，按下就生效（不用按套用），角色畫面的數值也會跟著變；進到下一幕之後，「儲存並離開」再繼續也會保留。中間是用書籤加減的點數。'), attrs);
const grid = d2edEl('div', { class: 'd2ed-grid' });
const inputs = [];
for (const [path, name, hint, digits] of D2ED_FIELDS) {
const curVal = d2edGet(path);
const input = d2edEl('input', { type: 'number', step: digits ? String(1 / 10 ** digits) : '1', value: d2edRound(curVal, digits) });
input.dataset.shown = input.value;
inputs.push([path, input]);
grid.append(d2edEl('label', {}, d2edEl('span', {}, name, hint ? d2edEl('small', {}, hint) : ''), input));
}
const apply = () => {
let n = 0;
for (const [path, input] of inputs) {
const rawStr = String(input.value ?? '').trim();
if (rawStr === '') continue;
const v = Number(rawStr);
if (!Number.isFinite(v)) continue;
const prevShown = Number(input.dataset.shown);
const changedFromShown = rawStr !== input.dataset.shown || (Number.isFinite(prevShown) && Math.abs(v - prevShown) > 1e-9);
if (!changedFromShown) continue;
d2edSet(path, v);
d2edChanged(p)[path] = v;
n++;
}
if (typeof p.maxLife === 'number' && typeof p.life === 'number' && p.life > p.maxLife) p.life = p.maxLife;
d2edEnforceLockedFields();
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
if (i < 0 || !confirm(`刪除組合「${presets[i].name}」？`)) return;
const list = presets.slice();
list.splice(i, 1);
if (d2edPresetsWrite(list)) { keepPick(''); d2edRender(); d2edToast('已刪除'); }
};
const loadBtn = d2edEl('button', { type: 'button', onclick: loadPreset }, '套用組合');
const renameBtn = d2edEl('button', { type: 'button', onclick: renamePreset }, '改名');
const delBtn = d2edEl('button', { type: 'button', onclick: deletePreset }, '刪除');
const sync = () => { const none = chosen() < 0; loadBtn.disabled = none; renameBtn.disabled = none; delBtn.disabled = none; };
sync();
nameBox.addEventListener('keydown', e => e.stopPropagation());
box.append(grid, d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: apply }, '套用'),
d2edEl('button', { type: 'button', onclick: () => { p.life = p.maxLife; d2edRender(); d2edToast('生命已補滿'); } }, '生命補滿'),
d2edEl('button', { type: 'button', onclick: d2ecConfirm }, '裝備創造')),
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
box.append(d2edEl('p', { class: 'd2ed-note' }, '遊戲中不能改存檔。請「儲存並離開遊戲」，在主選單的大神系統修改。'));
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
if (confirm('要儲存並重新載入遊戲嗎？')) d2edWriteSaveAndReload(g, out);
};
box.append(d2edEl('p', { class: 'd2ed-note' }, '恰西賣的永久升級，每個英雄都適用。大部分項目可以超過上限（最多再加 999 級），但超過的部分效果會遞減；重抽、略過、放逐、復活不能超過上限。'), grid,
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: apply }, '儲存並重新載入'),
d2edEl('button', { type: 'button', onclick: fill }, '全部填滿')));
return box;
}

const D2ED_UNLOCK_KEY = 'd2ed:editUnlocked';
const D2ED_LB_QUEUE_KEY = 'd2s:leaderboard-queue';
function d2edUnlocked() {
try { return localStorage.getItem(D2ED_UNLOCK_KEY) === '1'; } catch (_) { return false; }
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
} catch (_) {}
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
}
function d2edLockSection() {
return d2edEl('section', { class: 'd2ed-sec' }, d2edEl('h3', {}, '修改功能'),
d2edEl('p', { class: 'd2ed-note' }, '遊戲中可以修改這一局的人物；在主選單可以修改恰西的永久升級。啟用後會自動關閉排行榜上傳。'),
d2edEl('div', { class: 'd2ed-row' }, d2edEl('button', { type: 'button', class: 'd2ed-main', onclick: d2edConfirmUnlock }, '啟用修改功能')));
}
function d2edConfirmUnlock() {
const card = D2ED.panel && D2ED.panel.querySelector('.d2ed-card');
if (!card || card.querySelector('.d2ed-modal')) return;
const inMenu = document.body.classList.contains('no-run');
const modal = d2edEl('div', { class: 'd2ed-modal' });
const close = () => modal.remove();
const ok = () => {
try { localStorage.setItem(D2ED_UNLOCK_KEY, '1'); } catch (e) { alert('無法啟用：' + e); return; }
if (!inMenu) { close(); d2edRender(); return; }
try {
const write = () => { const save = d2edReadSave(); save.leaderboard = { ...save.leaderboard, off: true }; localStorage.setItem(D2ED_SAVE_KEY, JSON.stringify(save)); };
write();
addEventListener('pagehide', write);
} catch (e) { alert('存檔寫入失敗：' + e); return; }
location.reload();
};
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '確認啟用修改功能' },
d2edEl('b', {}, '啟用修改功能？'),
d2edEl('ul', {},
d2edEl('li', {}, '會自動關閉遊戲的「傳送我的紀錄」（排行榜上傳），之後維持關閉。'),
d2edEl('li', {}, !inMenu ? '確認後馬上可以修改這一局的人物。' : '確認後遊戲會重新載入。')),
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
const relock = () => { try { localStorage.removeItem(D2ED_UNLOCK_KEY); } catch (_) {} close(); d2edRender(); };
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '確認關閉修改功能' },
d2edEl('b', {}, '關閉修改功能？'),
d2edEl('p', { style: 'margin: 6px 0; color: #d8d0c0' }, '隱藏修改功能，不再強制關閉排行榜上傳。'),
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
const D2IE_TEMPER_MAX = 10;
const D2IE_SLOT = { weapon: '武器', shield: '副手', helm: '頭盔', head: '頭盔', body: '身體護甲', armor: '身體護甲', gloves: '手套', belt: '腰帶', boots: '靴子', amulet: '護身符', ring: '戒指', ring1: '左戒指', ring2: '右戒指', ringLeft: '左戒指', ringRight: '右戒指' };
const D2IE = { overlay: null, pick: null, pools: new Map() };
const D2IE_IS_AFF = m => !m.implicit && !m.auto && !m.staff;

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
if (P.__d2edPatched) { D2GAME.proto = P; return; }
P.__d2edPatched = true;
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
this.changeGear(cls, () => { it.forge = { ...(it.forge || {}), t, hf: 1 }; });
return { ...r, text: 'All tempers doubled', color: 'gold' };
}
}
return r;
};
}
function d2forgeEssenceSnap(save) {
const out = [], seen = new Set();
const walk = (o, depth) => {
if (!o || typeof o !== 'object' || seen.has(o) || depth > 7) return;
seen.add(o);
if (Array.isArray(o)) o.forEach((v, i) => {
if (v && typeof v === 'object' && v.type === 'essence' && typeof v.count === 'number') {
out.push({ arr: o, i, item: v, count: v.count, copy: JSON.parse(JSON.stringify(v)) });
}
});
for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v, depth + 1);
};
walk(save, 0);
return out;
}
function d2forgeEssenceRestore(game, cls, snap) {
const fix = snap.filter(s => !s.arr.includes(s.item) || s.item.count < s.count);
if (!fix.length || typeof game.changeGear !== 'function') return false;
game.changeGear(cls, () => {
for (const s of fix) {
if (s.arr.includes(s.item)) s.item.count = s.count;
else if (s.arr[s.i] == null) s.arr[s.i] = s.copy;
else s.arr.splice(s.i, 0, s.copy);
}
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
return stat;
}
function d2ieModText(item, mod) {
const lines = d2ieAnvilLines({ ...item, mods: [mod], stats: undefined, bonus: undefined, forge: undefined, sockets: undefined, socketed: undefined, rarity: 'magic' });
const text = lines && lines.map(l => l.text).filter(Boolean).join('、');
return text || `${d2ieModName(mod.stat)} ${mod.value}`;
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
d2ecIcon(it.rarity, it.name, it.base), d2edEl('span', {}, it.name, d2edEl('small', {}, en.where)));
b.classList.toggle('on', D2IE.pick === it);
return b;
}));
}
function d2ieSelect(item) {
D2IE.pick = item;
d2ieList();
const box = D2IE.overlay.querySelector('.d2ec-editor');
const rarityZh = { normal: '普通', magic: '魔法', rare: '稀有', unique: '獨特', set: '套裝', runeword: '符文之語' }[item.rarity] || item.rarity;
const head = d2edEl('div', { class: 'd2ec-title d2ec-r-' + item.rarity }, d2ecIcon(item.rarity, item.name, item.base),
d2edEl('div', {}, d2edEl('b', {}, item.name), d2edEl('small', {}, `${rarityZh}・${item.base}`)));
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
const row = d2ecNumberRow(v => `${l.text}（強化 ${v} 次）`, 0, cap, Math.min(cap, held[l.key] || 0), read => reads.push([l.key, read]));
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
const opts = [...pool.values()].map(p => [p.stat, d2ieModText(item, { ...p.mod, value: p.hi })]).sort((a, b) => a[1].localeCompare(b[1]));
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
if (Object.keys(moved).length) next.forge.t = moved; else delete next.forge.t;
if (!Object.keys(next.forge).length) delete next.forge;
}
if (!d2ieReplace(item, next)) { d2ieMsg('遊戲不接受這樣的詞綴組合，沒有套用', true); return; }
d2ieSelect(item);
d2ieMsg('已套用詞綴');
};
out.push(wrap, d2edEl('label', { class: 'd2ec-row' }, pick, d2edEl('button', { type: 'button', onclick: add }, '加入')),
d2edEl('p', { class: 'd2ec-range', style: 'margin: 4px 0' }, `數值上限是這種底材掉落時出現過的最大值。${limit}遊戲不接受的組合會顯示「沒有套用」，裝備不會被改。`),
d2edEl('div', { class: 'd2ed-row', style: 'margin: 6px 0' }, d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: apply }, '套用詞綴')));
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
d2edEl('div', { class: 'd2ed-row', style: 'margin: 6px 0' }, d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: apply }, '套用詞綴')));
return out;
}
function d2edForgeSection() {
const on = d2forgeSureOn();
const toggle = () => {
try { localStorage.setItem(D2FORGE_KEY, on ? '0' : '1'); } catch (e) { alert('無法儲存設定：' + e); return; }
d2edRender();
d2edToast(on ? '鐵砧必定成功已關閉' : '鐵砧必定成功已開啟');
};
const game = d2ieGame();
const ready = !!game;
return d2edEl('section', { class: 'd2ed-sec' }, d2edEl('h3', {}, D2FORGE_SHOW ? '鐵砧與裝備修改' : '裝備修改'),
D2FORGE_SHOW ? d2edEl('p', { class: 'd2ed-note' }, '鐵砧必定成功：淬鍊失敗時自動退回精華再試，直到成功；地獄熔爐一定是「淬鍊全部加倍」。') : null,
D2FORGE_SHOW ? d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: on ? '' : 'd2ed-main', onclick: toggle }, on ? '關閉鐵砧必定成功' : '開啟鐵砧必定成功'),
d2edEl('span', { class: 'd2ed-note', style: 'align-self: center' }, on ? '目前：開啟' : '目前：關閉')) : null,
d2edEl('p', { class: 'd2ed-note' }, D2IE_AFFIX_SHOW
? '選身上或物品欄的裝備，直接指定每一行的強化次數，或自己挑選、調整裝備上的詞綴。'
: '選身上或物品欄的裝備，直接指定每一行能力的強化次數（跟恰西擴鑽一樣，每件最多 10 次）。'),
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ed-main', ...(!ready && { disabled: '' }), onclick: d2ieShow }, '裝備修改'),
ready ? null : d2edEl('span', { class: 'd2ed-note', style: 'align-self: center' }, '選好英雄（進營地或遊戲中）後才能使用')));
}

const D2EC = { api: null, overlay: null, sel: null, cat: 'head', failed: false };
const D2EC_GRID = { columns: 10, rows: 4 };
const D2EC_FIXED_FUNCS = new Set([15, 16, 11, 19]);
const D2EC_RARITY = { unique: '獨特', set: '套裝', runeword: '符文之語', misc: '道具', base: '底材' };
const D2EC_MISC = [
{ name: 'Key of Terror', base: 'pk1', kind: 'quest', max: 50 }, { name: 'Key of Hate', base: 'pk2', kind: 'quest', max: 50 }, { name: 'Key of Destruction', base: 'pk3', kind: 'quest', max: 50 },
{ name: "Mephisto's Brain", base: 'mbr', kind: 'quest', max: 50 }, { name: "Diablo's Horn", base: 'dhn', kind: 'quest', max: 50 }, { name: "Baal's Eye", base: 'bey', kind: 'quest', max: 50 },
{ name: 'Burning Essence of Terror', base: 'Burning Essence of Terror', kind: 'essence', max: 99 },
];
const d2ecBaseLabel = def => def.rarity === 'misc' ? (def.kind === 'essence' ? '精華' : '鑰匙／器官') : def.rarity === 'base' ? '無能力底材' : def.base;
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
get() { if (this && Array.isArray(this.pickups) && typeof this.carry === 'function') D2ED.world = this; return undefined; },
set(v) { Object.defineProperty(this, 'tristram', { value: v, writable: true, enumerable: true, configurable: true }); },
});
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
anvilLines: find(s => s.includes('hellforge:{open:')),
makers: fns.filter(([f, s]) => f.length === 3 && /\.roll=\[\d,/.test(s)).map(([f]) => f),
cats: exportsAll.find(v => Array.isArray(v) && v[0] && Array.isArray(v[0].uniques) && v[0].label),
make: {},
rollers: fns.filter(([f, s]) => f.length === 4 && (/\?`rare`:`magic`/.test(s) || /\.get\(\w+\.base\),`rare`,/.test(s))).map(([f]) => f),
};
const runewords = exportsAll.find(v => Array.isArray(v) && v[0] && Array.isArray(v[0].runes) && Array.isArray(v[0].types));
const bestBase = find((s, f) => f.length === 1 && /Math\.max\(\w+\.lvl,41\)/.test(s));
if (!api.tables || !api.normalize || !api.lines || !api.runewordStats || !api.size || !api.baseInfo || !api.isType || !api.cats || !runewords || !bestBase || !api.tables()) return null;
api.cats = api.cats.map(c => ({ ...c, uniques: c.uniques.map(d => ({ ...d })) }));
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
api.all = api.cats.flatMap(c => c.uniques);
for (const rarity of ['unique', 'set']) {
const def = api.all.find(d => d.rarity === rarity);
api.make[rarity] = api.makers.find(f => { try { return f(def, def.lvl, 99).rarity === rarity; } catch (_) { return false; } });
if (!api.make[rarity]) return null;
}
api.typeOfItype = {};
for (const d of api.all) {
if (d.rarity === 'runeword' || d.rarity === 'misc') continue;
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
d.zh = d.name;
d.hay = [d.name, d.base, d.set || '', D2EC_RARITY[d.rarity], ...(d.runes || [])].join(' ').toLowerCase();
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
const mods = (item && item.mods) || [];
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
const lo = row.min, hi = Math.max(row.min, row.max);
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
try { lines = D2EC.api.lines(stats, level) || []; } catch (_) {}
return lines.map(x => x.text);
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
const name = item.name;
const show = () => { info.textContent = name; };
const cell = d2edEl('div', { class: 'd2ec-item d2ec-r-' + item.rarity, title: name, style: `grid-column:${item.at.x + 1}/span ${w};grid-row:${item.at.y + 1}/span ${h}`, onmouseenter: show, onclick: show },
d2ecIcon(item.rarity, item.name, item.base));
if (!cell.firstChild) cell.textContent = name;
grid.append(cell);
}
const total = D2EC_GRID.columns * D2EC_GRID.rows;
box.replaceChildren(d2edEl('div', { class: 'd2ec-invhead' }, d2edEl('b', {}, `${cls ? cls[0].toUpperCase() + cls.slice(1) : ''} 物品欄`), d2edEl('span', {}, `已用 ${used} / ${total} 格`), info), grid);
}
function d2ecCreate() {
const sel = D2EC.sel;
if (!sel) return;
const world = D2ED.world;
if (!world || typeof world.carry !== 'function') { d2ecNotice('還沒抓到遊戲世界，請進入地圖後再試一次。'); return; }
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
msg.textContent = `已放入物品欄：${sel.base}${ready.sockets ? `（${ready.sockets} 洞）` : ''}`;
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
msg.textContent = `已放入物品欄：${sel.def.name} ×${sel.def.kind === 'quest' ? done : count}`;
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
msg.textContent = `已放入物品欄：${sel.def.name}`;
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
sel.staff = [];
for (let k = 0; k < 3; k++) {
const pick = d2edEl('select', {}, d2edEl('option', { value: '' }, '（無）'), ...bm.staff.map(v => d2edEl('option', { value: v }, v)));
const lv = d2edEl('input', { type: 'number', min: '1', max: '3', step: '1', value: '3' });
lv.addEventListener('change', () => { lv.value = String(Math.min(3, Math.max(1, Math.trunc(Number(lv.value)) || 1))); });
sel.staff.push(() => pick.value ? { stat: pick.value, value: Math.min(3, Math.max(1, Math.trunc(Number(lv.value)) || 1)), staff: true } : null);
out.push(d2edEl('label', { class: 'd2ec-row' }, pick, d2edEl('span', { class: 'd2ec-range' }, '+1 ～ 3 級'), lv));
}
}
if (bm.auto.length) {
out.push(d2edEl('h4', {}, '底材自帶屬性'));
const vals = d2edEl('div', {});
const pick = d2edEl('select', {}, d2edEl('option', { value: '' }, '（無）'), ...bm.auto.map((r, k) => d2edEl('option', { value: String(k) }, r.stats.join('、'))));
const build = () => {
const r = bm.auto[pick.value];
vals.replaceChildren();
sel.auto = null;
if (!r) return;
const reads = [];
if (r.same) {
const lo = Math.min(...r.lo), hi = Math.max(...r.hi);
vals.append(d2ecNumberRow(v => `${r.stats.join('、')} ${v}`, lo, hi, hi, read => { for (const _ of r.stats) reads.push(read); }));
} else r.stats.forEach((s, k) => vals.append(d2ecNumberRow(v => `${s} ${v}`, r.lo[k], r.hi[k], r.hi[k], read => reads.push(read))));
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
function d2ecSelect(def, base = def.base) {
const box = D2EC.overlay.querySelector('.d2ec-editor');
if (def.rarity === 'base') {
const sel = D2EC.sel = { def, base: def.base, plain: true };
for (const b of D2EC.overlay.querySelectorAll('.d2ec-result')) b.classList.toggle('on', b._def === def);
const row = D2EC.api.tables().bases[def.base] || {};
const head = d2edEl('div', { class: 'd2ec-title' }, d2ecIcon('base', def.name, def.base), d2edEl('div', {}, d2edEl('b', {}, def.base), d2edEl('small', {}, '底材・普通品質')));
const body = d2edEl('div', {}, d2edEl('p', { class: 'd2ec-fixed' }, '僅為底材：不帶額外詞綴，可調整防禦與洞數。'));
const range = row.defense;
if (range && range[1] > range[0]) body.append(d2ecNumberRow(v => `底材防禦 ${v}`, range[0], range[1], range[1], read => { sel.defense = { read }; }));
else if (range) sel.fixedDefense = range[1];
const sockets = Array.isArray(row.sockets) ? (row.sockets[2] ?? row.sockets[row.sockets.length - 1]) : 0;
if (sockets > 0) body.append(d2ecNumberRow(v => v ? `洞數 ${v}` : '洞數 0（不打洞）', 0, sockets, sockets, read => { sel.sockets = read; }));
box.replaceChildren(head, body, d2edEl('div', { class: 'd2ec-actions' },
d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: d2ecCreate }, '確定'), d2edEl('span', { class: 'd2ec-msg' })));
return;
}
if (def.rarity === 'misc') {
const sel = D2EC.sel = { def, misc: true };
for (const b of D2EC.overlay.querySelectorAll('.d2ec-result')) b.classList.toggle('on', b._def === def);
const head = d2edEl('div', { class: 'd2ec-title d2ec-r-unique' }, d2ecIcon('misc', def.name, def.base), d2edEl('div', {}, d2edEl('b', {}, def.name), d2edEl('small', {}, `道具・${d2ecBaseLabel(def)}`)));
box.replaceChildren(head, d2ecNumberRow(v => `數量 ${v}`, 1, def.max, 1, read => { sel.count = read; }),
d2edEl('div', { class: 'd2ec-actions' }, d2edEl('button', { type: 'button', class: 'd2ec-ok', onclick: d2ecCreate }, '確定'), d2edEl('span', { class: 'd2ec-msg' })));
return;
}
let item, groups;
try {
item = d2ecBaseItem(def, base);
groups = d2ecGroups(def, base, item);
} catch (_) {
box.replaceChildren(d2edEl('p', { class: 'd2ec-hint' }, '這件裝備讀不到能力資料。'));
return;
}
const sel = D2EC.sel = { def, base, groups };
for (const b of D2EC.overlay.querySelectorAll('.d2ec-result')) b.classList.toggle('on', b._def === def);
const baseLine = def.rarity === 'runeword'
? d2edEl('label', { class: 'd2ec-row' }, d2edEl('span', { class: 'd2ec-label' }, '底材'),
d2edEl('select', { onchange: e => d2ecSelect(def, e.target.value) }, ...d2ecRunewordBases(def).map(name => {
const o = d2edEl('option', { value: name }, name);
if (name === base) o.selected = true;
return o;
})))
: d2edEl('p', { class: 'd2ec-base' }, base);
const head = d2edEl('div', { class: 'd2ec-title d2ec-r-' + def.rarity }, d2ecIcon(def.rarity, def.name, base), d2edEl('div', {}, d2edEl('b', {}, def.name), d2edEl('small', {}, `${D2EC_RARITY[def.rarity]}${def.set ? '・' + def.set : ''}${def.runes ? '・' + def.runes.join('・') : ''}`)));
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
const b = d2edEl('button', { type: 'button', class: 'd2ec-result d2ec-r-' + def.rarity, onclick: () => d2ecSelect(def) }, d2ecIcon(def.rarity, def.name, def.base), d2edEl('span', {}, def.name, d2edEl('small', {}, `${D2EC_RARITY[def.rarity]}・${d2ecBaseLabel(def)}`)));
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
overlay.querySelector('.d2ec-search').value = def.name;
D2EC.sel = null;
d2ecSearch();
d2ecSelect(def);
} }, d2ecIcon(def.rarity, def.name, def.base), d2edEl('span', {}, def.name), d2edEl('small', {}, d2ecBaseLabel(def)))));
slots.scrollTop = 0;
};
for (const c of api.cats) {
const t = d2edEl('button', { type: 'button', onclick: () => { D2EC.cat = c.id; show(); } }, c.label);
t._id = c.id;
tabs.append(t);
}
picker.append(d2edEl('div', { class: 'd2ec-head' }, d2edEl('b', {}, '裝備一覽'), d2edEl('span', { class: 'd2ec-grow' }), d2edEl('button', { type: 'button', class: 'd2ec-x', 'aria-label': '關閉', onclick: () => picker.remove() }, '×')), tabs, slots);
overlay.append(picker);
show();
}
function d2ecClose() {
if (!D2EC.overlay) return;
D2EC.overlay.remove();
D2EC.overlay = null;
D2EC.sel = null;
}
async function d2ecShow() {
if (D2EC.overlay || D2IE.overlay) return;
const search = d2edEl('input', { type: 'search', class: 'd2ec-search', placeholder: '搜尋裝備，例如：Enigma', autocomplete: 'off', spellcheck: 'false', 'aria-label': '搜尋裝備' });
const results = d2edEl('div', { class: 'd2ec-results' }, d2edEl('p', { class: 'd2ec-hint' }, '讀取裝備資料中…'));
const overlay = D2EC.overlay = d2edEl('div', { id: 'd2ec-overlay', role: 'dialog', 'aria-label': '裝備創造' },
d2edEl('div', { class: 'd2ec-head' }, d2edEl('b', {}, '裝備創造'), search,
d2edEl('button', { type: 'button', class: 'd2ec-pick', onclick: () => { if (D2EC.api && D2EC.api.ready) d2ecPicker(); else d2ecNotice(D2EC.failed ? '讀不到遊戲的裝備資料。' : '裝備資料還在讀取，請稍候再按一次。'); } }, '自行挑選'),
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
if (!api) { results.replaceChildren(d2edEl('p', { class: 'd2ec-hint' }, '讀不到遊戲的裝備資料。')); return; }
search.addEventListener('input', d2ecSearch);
d2ecSearch();
d2ecInventory();
search.focus();
}
function d2ecConfirm() {
const card = D2ED.panel && D2ED.panel.querySelector('.d2ed-card');
if (!card || card.querySelector('.d2ed-modal')) return;
const modal = d2edEl('div', { class: 'd2ed-modal' });
const close = () => modal.remove();
modal.append(d2edEl('div', { class: 'd2ed-modal-box', role: 'alertdialog', 'aria-label': '裝備創造提醒' },
d2edEl('p', { style: 'margin: 6px 0; color: #d8d0c0' }, '請小心使用此功能，會影響遊戲終局體驗。'),
d2edEl('div', { class: 'd2ed-row' },
d2edEl('button', { type: 'button', class: 'd2ec-main', onclick: () => { close(); d2ecShow(); } }, '確定'),
d2edEl('button', { type: 'button', onclick: close }, '取消'))));
card.append(modal);
}

/* ================= 內建整合：V48 自動淬煉助手 ================= */
function d2edTemperRunBuiltin() {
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
    let state = {
        running: false,
        delaySec: (!isNaN(savedDelaySec) && savedDelaySec >= 0) ? savedDelaySec : 1,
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

    function getGameInstance() {
        const g = window.d2Game || D2GAME.game;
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
        const g = window.d2Game || D2GAME.game;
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
        const g = window.d2Game || D2GAME.game;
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

    function getRaisedNotice() {
        const helper = document.getElementById('ds-temper-helper');
        const canvases = [...document.querySelectorAll('canvas.d2-text')].filter(
            (el) => !helper || !helper.contains(el)
        );
        const matchedCanvas = [...canvases].reverse().find((el) => {
            const t = String(el.text || el.textContent || '').replace(/\s+/g, '');
            return /已提升|Raised/i.test(t);
        });
        if (matchedCanvas) {
            return String(matchedCanvas.text || matchedCanvas.textContent || '').trim();
        }
        const els = [...document.querySelectorAll('*')].filter(
            (el) => el.children.length === 0 && (!helper || !helper.contains(el)) && /已提升|Raised/i.test(el.textContent)
        );
        return els.length ? els[els.length - 1].textContent.trim() : '';
    }

    function getAnvilInfo() {
        const g = window.d2Game || D2GAME.game;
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

    function refreshProgressAndMatchUI(matchedKey = '', notice = '') {
        const cfg = getModeConfig();
        const progressEl = document.getElementById('ds-progress');
        const matchedEl = document.getElementById('ds-matched');
        const statsFooterEl = document.getElementById('ds-stats-footer');

        if (progressEl) {
            if (cfg.mode === '2') {
                const summary = cfg.keys.length
                    ? cfg.keys.map((k) => `${k}:${hitMap[k] || 0}/${cfg.targetHits}`).join(' | ')
                    : '未設定詞條';
                progressEl.textContent = `總淬煉次數：${totalTriesCount}/10 | 個別命中：${summary}`;
            } else {
                const k = cfg.keys[0] || '無';
                const c = cfg.keys[0] ? (hitMap[cfg.keys[0]] || 0) : 0;
                progressEl.textContent = `總淬煉次數：${totalTriesCount}/10 | 目標(${k})命中：${c}/${cfg.targetHits}次`;
            }
        }

        if (matchedEl) {
            if (matchedKey) {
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

        refreshProgressAndMatchUI('', '斷線校正同步');
    }

    function triggerDisconnectResume() {
        const curEss = syncEssenceDisplay();
        if (curEss <= 0) {
            document.getElementById('ds-status').innerText = '❌ 恐懼精華已歸零，無法繼續淬煉！';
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
            await sendTelegramNotice('⚠️ D2 Survivors 助手警示：恐懼精華已耗盡歸零，停止重連檢測！');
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
            refreshProgressAndMatchUI('', '重連打勾確認成功');
            await sendTelegramNotice('✅ D2 Survivors 通知：重連打勾已成功，準備自動接續淬煉！');
            triggerDisconnectResume();
            return;
        }

        if (statusEl) {
            statusEl.innerText = `⚠️ 尚未恢復連線 (已累計 ${attemptNum} 次，每 1 分鐘再測)`;
            statusEl.style.color = '#e74c3c';
        }

        if (attemptNum % PROBE_ALERT_EVERY_COUNT === 0) {
            await sendTelegramNotice(`⚠️ D2 Survivors 警告：連線異常已累計 ${attemptNum} 次（約 ${attemptNum} 分鐘），呼叫打勾仍未恢復。`);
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
            await sendTelegramNotice('⚠️ D2 Survivors 警告：網路連線異常，無法連接伺服器！');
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
            <span id="ds-title-text" style="font-weight: bold; color: #f0c065; font-size: 13px;">⚒️ V48自動淬煉助手</span>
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
                <div id="ds-status" style="color: #e09f3e;">狀態：待機中 (V48自動淬煉助手)</div>
                <div id="ds-progress">總淬煉次數：0/10 | 目標(無)命中：0/2次</div>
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
            titleText.innerText = '⚒️ V48自動淬煉助手';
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
        if (D2ED.panel && typeof d2edRender === 'function') d2edRender();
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
        refreshProgressAndMatchUI('', '輪數重置');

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
                    statusEl.innerText = '❌ 恐懼精華已歸零，停止自動淬煉';
                    statusEl.style.color = '#e74c3c';
                }
                await sendTelegramNotice('⚠️ D2 Survivors V48 助手警示：恐懼精華已歸零，自動停止淬煉！');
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
            totalTriesCount++;

            const cfg = getModeConfig();
            const afterAnvil = getAnvilInfo();
            const notice = getRaisedNotice();
            const matchedKey = detectMatchedKeyword(notice, afterAnvil, cfg.keys);

            if (matchedKey) {
                hitMap[matchedKey] = (hitMap[matchedKey] || 0) + 1;
            }

            refreshProgressAndMatchUI(matchedKey, notice);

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
                await sendTelegramNotice(`🎉 D2 Survivors V48 捷報：已達成目標命中 (${matchedKey || cfg.keys[0]})！${notice}`);
                break;
            }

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
                document.getElementById('ds-status').innerText = '❌ 恐懼精華已歸零，無法開始淬煉！';
                return;
            }
            stopPassiveProbeLoop();
            hitMap = {};
            totalTriesCount = 0;
            window.__dsLatestForgeT = {};
            netState.isDisconnected = false;
            netState.initialAlertSent = false;
            netState.retryFailCount = 0;
            refreshProgressAndMatchUI('', '狀態已歸零');
            document.getElementById('ds-status').innerText = '🔄 狀態已重置，準備執行淬煉...';
            state.running = true;
            runLoop();
        }
    };

    syncEssenceDisplay();
    refreshProgressAndMatchUI();

    (() => {
        const hdr = document.getElementById('ds-header');
        if (!hdr) return;
        let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
        hdr.addEventListener('pointerdown', (e) => {
            if (e.target && (e.target.id === 'ds-minimize' || e.target.id === 'ds-close')) return;
            dragging = true;
            sx = e.clientX;
            sy = e.clientY;
            const r = panel.getBoundingClientRect();
            ox = r.left;
            oy = r.top;
            try { hdr.setPointerCapture(e.pointerId); } catch (_) {}
        });
        hdr.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const maxL = Math.max(0, window.innerWidth - panel.offsetWidth);
            const maxT = Math.max(0, window.innerHeight - panel.offsetHeight);
            panel.style.left = Math.min(maxL, Math.max(0, ox + e.clientX - sx)) + 'px';
            panel.style.top = Math.min(maxT, Math.max(0, oy + e.clientY - sy)) + 'px';
        });
        const stopDrag = (e) => {
            if (!dragging) return;
            dragging = false;
            try { hdr.releasePointerCapture(e.pointerId); } catch (_) {}
        };
        hdr.addEventListener('pointerup', stopDrag);
        hdr.addEventListener('pointercancel', stopDrag);
    })();


    window.__D2_TEMPER_STOP__ = () => {
        state.running = false;
        stopPassiveProbeLoop();
        const p = document.getElementById('ds-temper-helper');
        if (p) p.remove();
        if (D2ED.panel && typeof d2edRender === 'function') d2edRender();
    };

}

function d2edTemperInstall() {
if (window.__D2_TEMPER_HELPER__) return window.__D2_TEMPER_HELPER__;

function syncPanelButtons() {
if (D2ED.panel && typeof d2edRender === 'function') d2edRender();
}

function isActive() {
return !!document.getElementById('ds-temper-helper');
}

function openWindow() {
d2edTemperRunBuiltin();
syncPanelButtons();
return api;
}

function closeAndStop() {
if (typeof window.__D2_TEMPER_STOP__ === 'function') {
try { window.__D2_TEMPER_STOP__(); } catch (_) {}
}
const el = document.getElementById('ds-temper-helper');
if (el) el.remove();
syncPanelButtons();
}

const api = {
isOpen: isActive,
isActive,
openWindow,
closeAndStop
};

window.__D2_TEMPER_HELPER__ = api;
return api;
}

function d2edTemperSection() {
const temperHelper = d2edTemperInstall();
const active = temperHelper.isActive();
const launch = () => {
temperHelper.openWindow();
d2edToast('已啟動淬煉助手視窗');
};
const closeStop = () => {
temperHelper.closeAndStop();
d2edToast('已關閉淬煉助手並停止執行');
};
return d2edEl('section', { class: 'd2ed-sec' },
d2edEl('h3', {}, '淬煉助手（V48 自動淬煉）'),
d2edEl('p', { class: 'd2ed-note' }, '按下啟動後開啟 V48 自動淬煉助手視窗；按下關閉會停止淬煉循環並關閉視窗。'),
d2edEl('div', { class: 'd2ed-row', style: 'align-items: center; flex-wrap: wrap' },
d2edEl('button', { type: 'button', class: active ? '' : 'd2ed-main', onclick: launch }, '啟動'),
d2edEl('button', { type: 'button', onclick: closeStop }, '關閉'),
d2edEl('span', { class: 'd2ed-note', style: 'align-self: center' }, `狀態：${active ? '啟動中' : '已關閉'}`)));
}

/* ================= 內建整合：V8 爬塔助手（直接實裝） ================= */
function d2edTowerRunBuiltin() {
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

    const CFG_KEY = 'ac_cfg_v8';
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
      overlordPlayHours: 2,
      overlordPlayMins: 0,
      overlordRestMins: 30
    };

    let saved = null;
    try {
      saved = JSON.parse(
        localStorage.getItem(CFG_KEY) ||
        localStorage.getItem('ac_cfg_v7_1') ||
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
          overlordPlayHours: cfg.overlordPlayHours,
          overlordPlayMins: cfg.overlordPlayMins,
          overlordRestMins: cfg.overlordRestMins
        }));
        localStorage.setItem('d2ed:神羅天征Auto', cfg.shinraAuto ? '1' : '0');
        localStorage.setItem('d2ed:神羅天征Mode', cfg.shinraMode);
      } catch (e) {}
    };

    const speedState = {
      current: 1.0,
      isProtected: false,
      lastRealTs: null,
      lastVirtTs: null
    };

    W.__acSpeedState = speedState;
    W.__D2_CURRENT_SPEED__ = 1.0;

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
      return { linked: false, speed: 1.0 };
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
      version: 'V8-LITE',
      setAnchor: setShinraAnchor,
      pullEnemies,
      resetWaveState,
      getPullIntervalMs,
      state: shinraState
    };

    // ==================== 大主宰狀態機 ====================
    const overlordState = {
      phase: 'idle',        // 'idle' | 'playing' | 'pending_exit' | 'resting'
      gamePlayMs: 0,        // 累計遊玩毫秒數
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
      '#ac-wrap{position:fixed;top:12px;left:12px;z-index:2147483647;pointer-events:auto;font:13.5px/1.45 system-ui,-apple-system,sans-serif;user-select:none;-webkit-user-select:none;transform-origin:top left;color-scheme:dark;accent-color:#e5b869;}' +
      '#ac-wrap input[type="text"],#ac-wrap input[type="number"],#ac-wrap select{user-select:text;-webkit-user-select:text;background:#222;color:#fff;border:1px solid #666;border-radius:4px;box-sizing:border-box;touch-action:manipulation;font-size:13.5px;min-height:30px;padding:3px 6px;}' +
      '#ac-wrap input[type="checkbox"],#ac-wrap input[type="radio"]{width:16px;height:16px;flex-shrink:0;margin:0;cursor:pointer;}' +
      '#ac-wrap label{cursor:pointer;}' +
      '#ac-wrap button{cursor:pointer;border-radius:5px;touch-action:manipulation;font-size:13px;white-space:nowrap;flex-shrink:0;box-sizing:border-box;}' +
      '.ac-chk{display:flex;align-items:center;gap:7px;line-height:1.35;}' +
      '.ac-inl{display:inline-flex;align-items:center;gap:6px;line-height:1.35;}' +
      '#ac-fab{display:none;width:auto;min-width:74px;height:38px;padding:0 12px;border-radius:19px;background:rgba(18,18,22,0.95);color:#e5b869;border:2px solid #8c6d3f;align-items:center;justify-content:center;font-weight:bold;font-size:13.5px;white-space:nowrap;cursor:move;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:0 3px 10px rgba(0,0,0,0.65);}' +
      '#ac-panel{background:rgba(16,16,20,0.96);color:#f2e9d8;border:1px solid #8c6d3f;border-radius:8px;padding:9px 10px;width:clamp(312px,92vw,460px);max-width:calc(100vw - 12px);box-sizing:border-box;max-height:82vh;max-height:82dvh;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-shadow:0 6px 20px rgba(0,0,0,0.8);transition:opacity 0.15s;}' +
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
      '.ac-sp-row{display:flex;align-items:center;justify-content:space-between;cursor:pointer;padding:4px 6px;border-radius:4px;background:rgba(255,255,255,0.02);border:1px solid #2a2419;}' +
      '.ac-sp-row:hover{background:rgba(255,255,255,0.06);}' +
      '.ac-sr-ctrl{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 0;border-bottom:1px solid #232018;flex-wrap:wrap;}' +
      '.ac-sr-ctrl:last-child{border-bottom:none;}' +
      '.ac-step-btn{min-width:42px;height:28px;padding:0 7px;background:#26221b;color:#ffd700;border:1px solid #6e5a35;font-weight:bold;font-size:12px;}' +
      '.ac-step-btn:active{background:#3d3527;}' +
      '.ac-sr-mode{flex:1 1 0;min-width:0;padding:7px 5px;background:#1d1d22;color:#ccc;border:1px solid #4a4a52;font-weight:bold;font-size:12.5px;}' +
      '.ac-sr-mode.on{background:#1b382c;color:#7fd8be;border-color:#3d8c5a;}' +
      '@media (min-width:600px) and (max-width:1024px){#ac-panel{width:clamp(380px,64vw,480px);}}' +
      '@media (pointer:coarse){' +
        '#ac-wrap{font-size:14px;}' +
        '#ac-wrap input[type="text"],#ac-wrap input[type="number"],#ac-wrap select{font-size:15px;min-height:34px;}' +
        '#ac-wrap input[type="checkbox"],#ac-wrap input[type="radio"]{width:18px;height:18px;}' +
        '.ac-tb{min-height:28px;padding:3px 9px;font-size:12.5px;}' +
        '.ac-tab{padding:8px 4px;font-size:13px;}' +
        '.ac-row{padding:6px 0;}' +
        '.ac-row label{font-size:13.5px;}' +
      '}';
    wrap.appendChild(stTag);

    const fab = D.createElement('div');
    fab.id = 'ac-fab';
    fab.textContent = 'V8助手';

    const box = D.createElement('div');
    box.id = 'ac-panel';
    box.innerHTML =
      '<div id="ac-drag"><span>:: V8爬塔助手</span>' +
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
      '<button id="ac-mtab-loot" class="ac-tab">詞綴/特定裝</button>' +
      '<button id="ac-mtab-shinra" class="ac-tab">神羅天征</button>' +
      '<button id="ac-mtab-overlord" class="ac-tab">大主宰</button></div>' +

      // === 分頁 1：自動爬層 ===
      '<div id="ac-mpane-bot">' +
      '<div style="margin-bottom:6px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;">' +
      '<label class="ac-inl"><input type="radio" name="ac-mode" value="highest" ' + (cfg.mode === 'highest' ? 'checked' : '') + '> 衝最高層</label>' +
      '<label class="ac-inl"><input type="radio" name="ac-mode" value="replay" ' + (cfg.mode === 'replay' ? 'checked' : '') + '> 重玩第 <input id="ac-floor" type="number" inputmode="numeric" value="' + cfg.replayFloor + '" min="1" style="width:52px;"> 層</label></div>' +
      '<label class="ac-chk" style="margin-bottom:6px;color:#ffb48a;"><input type="checkbox" id="ac-stop-full" ' + (cfg.stopOnFullInv ? 'checked' : '') + '> 偵測到物品欄已滿時停止掛機</label>' +

      '<div class="ac-box">' +
      '<div style="color:#ff9ee2;font-size:12px;font-weight:bold;margin-bottom:4px;">特殊關卡獨立設定 (✓=優先 / ✗=跳過)</div>' +
      '<div id="ac-sp-box" style="display:flex;flex-direction:column;gap:4px;"></div>' +
      '</div>' +

      '<label class="ac-chk" style="margin-bottom:3px;color:#ffd700;"><input type="checkbox" id="ac-bkey" ' + (cfg.balanceKeys ? 'checked' : '') + '> 依鑰匙缺口補平衡 (恐懼/憎恨/毀滅)</label>' +
      '<div id="ac-key-info" style="font-size:12px;color:#ccc;margin-bottom:7px;padding-left:23px;font-family:monospace;">鑰匙：讀取中...</div>' +

      '<div class="ac-box">' +
      '<label class="ac-chk" style="color:#ffd700;font-weight:bold;margin-bottom:2px;"><input type="checkbox" id="ac-loot-on" ' + (cfg.lootOn ? 'checked' : '') + '> 啟用自動吸取與過濾</label>' +
      '<div style="font-size:12px;color:#bbb;margin-bottom:6px;padding-left:23px;">精華、鑰匙與三王器官(角/眼/腦)必撿保留</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px;">' +
      '<label class="ac-chk" style="color:#9fd3ff;"><input type="radio" name="ac-gmode" value="all" ' + (cfg.gearMode === 'all' ? 'checked' : '') + '> 裝備全吸 (依篩選拾取)</label>' +
      '<label class="ac-chk" style="color:#a8f0cf;"><input type="radio" name="ac-gmode" value="usr" ' + (cfg.gearMode === 'usr' ? 'checked' : '') + '> 只撿暗金 / 套裝 / 符文 (依篩選拾取)</label>' +
      '<label class="ac-chk" style="color:#ffd700;"><input type="radio" name="ac-gmode" value="filter" ' + (cfg.gearMode === 'filter' ? 'checked' : '') + '> 詞綴 / 特定裝過濾 (達標進包，未達標全賣)</label>' +
      '</div><div id="ac-filter-tip" style="color:#9f9;font-size:12px;margin-top:6px;word-break:break-all;"></div></div>' +

      '<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px;">' +
      '<label class="ac-chk" style="color:#e5b869;"><input type="checkbox" id="ac-chest" ' + (cfg.autoChest ? 'checked' : '') + '> 自動開寶箱</label>' +
      '<label class="ac-chk" style="color:#7fd8be;"><input type="checkbox" id="ac-low" ' + (cfg.lowPower ? 'checked' : '') + '> 戰鬥省電模式</label>' +
      '<label class="ac-chk" style="color:#9fd3ff;"><input type="checkbox" id="ac-ap" ' + (cfg.antiPause ? 'checked' : '') + '> 防切窗暫停與自動繼續</label>' +
      '</div>' +
      '<button id="ac-btn" class="ac-w" style="padding:9px 8px;background:#8c2d19;color:#fff;border:1px solid #c94a30;font-weight:bold;font-size:14.5px;">啟動自動掛機</button></div>' +

      // === 分頁 2：詞綴 / 特定裝查詢 ===
      '<div id="ac-mpane-loot" style="display:none;">' +
      '<div class="ac-box">' +
      '<div style="color:#ffd700;font-weight:bold;margin-bottom:5px;">特定裝關鍵字 (最多 5 個，不比對底材)</div>' +
      '<div style="display:flex;gap:6px;align-items:center;">' +
      '<input id="ac-kw-inp" type="text" placeholder="輸入中/英文名聯想候補..." style="flex:1;min-width:0;">' +
      '<button id="ac-kw-add" style="padding:4px 11px;min-height:30px;background:#2d2518;color:#ffd700;border:1px solid #755b32;">加入</button></div>' +
      '<div id="ac-kw-drop"></div>' +
      '<div id="ac-kw-tags" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;"></div></div>' +
      '<div class="ac-box">' +
      '<div style="color:#7fd8be;font-weight:bold;margin-bottom:5px;">詞綴條件組 (最多 5 組，任一組命中即撿)</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
      '<select id="d2-slot" style="flex:1;min-width:0;color:#ffd700;border-color:#6e5a35;">' +
      Object.entries(slotMeta).map(([k, v]) => '<option value="' + k + '" ' + (B.slot === k ? 'selected' : '') + '>' + v.label + '</option>').join('') +
      '</select><select id="d2-cls" style="width:86px;flex-shrink:0;color:#9fd3ff;">' +
      clsKeys.map((k, i) => '<option value="' + k + '" ' + (B.cls === k ? 'selected' : '') + '>' + clsNames[i] + '</option>').join('') +
      '</select></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
      '<input id="d2-search" type="text" placeholder="搜尋詞綴 (例: 全抗, 生命)..." style="flex:1;min-width:0;">' +
      '<select id="d2-match" style="width:104px;flex-shrink:0;color:#ffd700;">' +
      [['all', '全部符合'], ['any', '任一(複選)'], ['2', '中2條(複選)'], ['3', '中3條(複選)']].map(([k, n]) => '<option value="' + k + '" ' + (B.match === k ? 'selected' : '') + '>' + n + '</option>').join('') +
      '</select></div><div id="d2-affix-box"></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
      '<button id="d2-add-grp" style="flex:1.4;min-width:0;padding:7px 8px;background:#243b30;color:#9ff0c8;border:1px solid #418566;font-weight:bold;font-size:12.5px;">+ 新增篩選組 (0/5)</button>' +
      '<button id="d2-clear-b" style="padding:7px 10px;background:#2b1a1a;color:#f99;border:1px solid #6e3535;font-size:12.5px;">清空勾選</button></div>' +
      '<div id="d2-grp-tags" style="display:flex;flex-direction:column;gap:5px;"></div></div>' +
      '<button id="d2-apply-b" class="ac-w" style="padding:9px 8px;background:#163322;color:#7f9;border:1px solid #3d8c5a;font-weight:bold;font-size:14.5px;">套用查詢過濾</button>' +
      '<div id="d2-st" style="font-size:12px;color:#8f8;margin-top:6px;padding-top:5px;border-top:1px solid #2e2618;word-break:break-all;"></div></div>' +

      // === 分頁 3：神羅天征 ===
      '<div id="ac-mpane-shinra" style="display:none;">' +
      '<div class="ac-box">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">' +
      '<span style="color:#ffd700;font-weight:bold;">神羅天征（自動吸怪）</span>' +
      '<span id="sr-link-badge" style="font-size:12px;color:#9fd3ff;font-family:monospace;">1000ms</span></div>' +
      '<div id="sr-status-desc" style="font-size:12px;color:#bbb;margin-bottom:8px;line-height:1.45;">狀態讀取中...</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:8px;">' +
      '<button id="sr-toggle-btn" style="flex:1.2;min-width:0;padding:8px 8px;background:#8c2d19;color:#fff;border:1px solid #c94a30;font-weight:bold;font-size:12.5px;">開啟神羅天征</button>' +
      '<button id="sr-anchor-btn" style="padding:8px 10px;background:#2d2518;color:#ffd700;border:1px solid #8c6d3f;font-weight:bold;font-size:12.5px;">更新定點座標</button></div>' +
      '<div style="display:flex;gap:5px;">' +
      '<button class="ac-sr-mode" data-m="anchor">定點模式</button>' +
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
      '<span style="color:#f2e9d8;">環繞距離 (步進 50)</span>' +
      '<span style="display:inline-flex;align-items:center;gap:5px;">' +
      '<button id="sr-ring-dec" class="ac-step-btn">-50</button>' +
      '<span id="sr-ring-val" style="min-width:42px;text-align:center;color:#ffd700;font-weight:bold;font-family:monospace;">135</span>' +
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

      // === 分頁 4：大主宰 ===
      '<div id="ac-mpane-overlord" style="display:none;">' +
      '<div class="ac-box">' +
      '<div style="margin-bottom:5px;">' +
      '<label class="ac-chk" style="color:#ffd700;font-weight:bold;font-size:14.5px;"><input type="checkbox" id="ol-enable" ' + (cfg.overlordOn ? 'checked' : '') + '> 啟用大主宰自動循環</label></div>' +
      '<div style="font-size:12px;color:#bbb;line-height:1.45;">勾選後依設定時間累計遊玩時長；達標回羅格營地時退至主畫面休息，時間到再進營地繼續掛機循環。</div>' +
      '</div>' +

      '<div class="ac-box">' +
      '<div style="color:#ff9ee2;font-weight:bold;margin-bottom:5px;">循環時間設定</div>' +
      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">累計遊玩時間</span>' +
      '<span style="display:inline-flex;align-items:center;gap:4px;">' +
      '<input id="ol-play-h" type="number" inputmode="numeric" min="0" max="999" value="' + cfg.overlordPlayHours + '" style="width:50px;text-align:center;color:#ffd700;">' +
      '<span style="color:#ccc;font-size:12.5px;">時</span>' +
      '<input id="ol-play-m" type="number" inputmode="numeric" min="0" max="59" value="' + cfg.overlordPlayMins + '" style="width:50px;text-align:center;color:#ffd700;">' +
      '<span style="color:#ccc;font-size:12.5px;">分</span>' +
      '</span></div>' +

      '<div class="ac-sr-ctrl">' +
      '<span style="color:#f2e9d8;">主畫面休息時間</span>' +
      '<span style="display:inline-flex;align-items:center;gap:4px;">' +
      '<input id="ol-rest-m" type="number" inputmode="numeric" min="1" max="1440" value="' + cfg.overlordRestMins + '" style="width:62px;text-align:center;color:#7fd8be;">' +
      '<span style="color:#ccc;font-size:12.5px;">分</span>' +
      '</span></div>' +
      '</div>' +

      '<div class="ac-box" style="background:#151820;border-color:#3a4a63;">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;">' +
      '<span style="color:#9fd3ff;font-weight:bold;">大主宰即時進度</span>' +
      '<button id="ol-reset-timer" style="padding:3px 9px;min-height:26px;background:#2b1a1a;color:#f99;border:1px solid #6e3535;font-size:12px;">重置計時</button></div>' +
      '<div id="ol-progress-txt" style="font-size:12.5px;color:#f2e9d8;font-family:monospace;line-height:1.55;">狀態：尚未啟用大主宰</div>' +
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

    // ==================== 大主宰循環分頁 UI 與控制 ====================
    const olEnableEl = D.getElementById('ol-enable');
    const olPlayHEl = D.getElementById('ol-play-h');
    const olPlayMEl = D.getElementById('ol-play-m');
    const olRestMEl = D.getElementById('ol-rest-m');
    const olProgressTxt = D.getElementById('ol-progress-txt');

    const renderOverlordUI = () => {
      if (!olProgressTxt) return;
      const playTarget = getPlayTargetMs();
      const restTarget = getRestTargetMs();

      if (!cfg.overlordOn) {
        olProgressTxt.style.color = '#aaa';
        olProgressTxt.innerHTML =
          `狀態：尚未啟用大主宰<br>` +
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
          `累計遊玩時間：${fmtDuration(overlordState.gamePlayMs)} ／ ${fmtDuration(playTarget)}`;
      } else {
        const remainPlay = Math.max(0, playTarget - overlordState.gamePlayMs);
        olProgressTxt.style.color = '#f2e9d8';
        olProgressTxt.innerHTML =
          `階段：<b style="color:#4ade80;">累積遊玩時間中</b><br>` +
          `已累計：${fmtDuration(overlordState.gamePlayMs)} ／ 目標 ${fmtDuration(playTarget)} (剩 ${fmtDuration(remainPlay)})`;
      }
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

    D.getElementById('ol-reset-timer').onclick = () => {
      overlordState.gamePlayMs = 0;
      overlordState.lastTickAt = Date.now();
      overlordState.restStartAt = null;
      const cur = G();
      overlordState.phase = (cfg.overlordOn && cur?.state === 'select' && !cur?.camp) ? 'resting' : (cfg.overlordOn ? 'playing' : 'idle');
      if (overlordState.phase === 'resting') {
        overlordState.restStartAt = Date.now();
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
        } else {
          overlordState.phase = 'playing';
          overlordState.restStartAt = null;
        }
        if (!cfg.running) {
          btnEl.click();
        }
      } else {
        overlordState.phase = 'idle';
        overlordState.gamePlayMs = 0;
        overlordState.lastTickAt = null;
        overlordState.restStartAt = null;
      }
      renderOverlordUI();
    };

    if (cfg.overlordOn) {
      overlordState.phase = (g?.state === 'select' && !g?.camp) ? 'resting' : 'playing';
      overlordState.lastTickAt = Date.now();
      if (overlordState.phase === 'resting') {
        overlordState.restStartAt = Date.now();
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
      const { intervalMs } = getPullIntervalMs();
      const actualText = shinraState.lastActualGapMs != null ? ` / 實測 ${shinraState.lastActualGapMs}ms` : '';
      if (srLinkBadge) srLinkBadge.textContent = `${intervalMs}ms${actualText}`;

      if (srToggleBtn) {
        srToggleBtn.textContent = cfg.shinraAuto ? '關閉神羅天征 (運行中)' : '開啟神羅天征';
        srToggleBtn.style.background = cfg.shinraAuto ? '#2e6b3e' : '#8c2d19';
        srToggleBtn.style.borderColor = cfg.shinraAuto ? '#47a360' : '#c94a30';
      }

      if (srAnchorBtn) {
        srAnchorBtn.textContent = cfg.shinraMode === 'anchor' ? '更新定點座標' : (cfg.shinraMode === 'ring' ? '立即環繞吸怪' : '重整層波群組');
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
            : `【定點模式】尚未鎖定座標（首次吸怪或按「更新定點座標」將鎖定角色右側 ${cfg.shinraAnchorDist}）`;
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
          '<input type="number" inputmode="numeric" class="d2-afx-val" data-g="' + grp + '" data-s="' + item.stat + '" value="' + val + '" style="width:52px;flex-shrink:0;color:#7fd;border-color:#555;"></div>';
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

      const prioList = terrorRows
        .filter(c => !c.skipped && c.priority)
        .sort((a, b) => (b.tier - a.tier) || (a.offer - b.offer));
      if (prioList.length) {
        const pick = prioList[0];
        setStatus('優先特殊: ' + (pick.label || (pick.spKey === 'torch' ? '火炬關卡' : '乳牛關')));
        cur.startAt(cur.kit, pick.row.start);
        return;
      }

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
      }

      if (cur && (cur.state === 'playing' || isInCamp)) {
        overlordState.gamePlayMs += dt;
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

        if (typeof w.loot === 'function' && w.loot.__acVer !== 8) {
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
          hl.__acVer = 8;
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
        dbgEl.textContent = '連線:' + (cur ? '正常' : '尋找中') + ' | 狀態:' + (cur ? cur.state : '-');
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

    W.__D2_TOWER_STOP__ = () => {
      try {
        cfg.running = false;
        cfg.shinraAuto = false;
        cfg.overlordOn = false;
        if (G()) G().walkTarget = null;
        applyLowPower();
      } catch (e) {}
      ['__acKiteTimer', '__acMagTimer', '__d2safeLoop', '__acLootLoop', '__acTimer', '__acShinraTimer'].forEach(k => {
        if (W[k]) { clearInterval(W[k]); clearTimeout(W[k]); W[k] = null; }
      });
      try {
        const cur = G(), w = cur?.world;
        if (w && typeof w.__acOL === 'function' && w.loot && w.loot.__acLootHooked) {
          w.loot = w.__acOL;
        }
      } catch (e) {}
      D.getElementById('ac-lowpower-css')?.remove();
      D.getElementById('ac-wrap')?.remove();
    };

}

function d2edTowerInstall() {
if (window.__D2_TOWER_HELPER__) return window.__D2_TOWER_HELPER__;

function syncPanelButtons() {
if (D2ED.panel && typeof d2edRender === 'function') d2edRender();
}

function isActive() {
return !!document.getElementById('ac-wrap');
}

function openWindow() {
const existing = document.getElementById('ac-wrap');
if (existing) {
existing.style.display = 'block';
if (typeof window.__acClamp === 'function') window.__acClamp();
if (typeof window.__acTryResume === 'function') window.__acTryResume();
} else {
d2edTowerRunBuiltin();
}
syncPanelButtons();
return api;
}

function closeAndStop() {
if (typeof window.__D2_TOWER_STOP__ === 'function') {
try { window.__D2_TOWER_STOP__(); } catch (_) {}
}
const el = document.getElementById('ac-wrap');
if (el) el.remove();
syncPanelButtons();
}

const api = {
isOpen: isActive,
isActive,
openWindow,
closeAndStop
};

window.__D2_TOWER_HELPER__ = api;
return api;
}

function d2edTowerSection() {
const towerHelper = d2edTowerInstall();
const active = towerHelper.isActive();
const launch = () => {
towerHelper.openWindow();
d2edToast('已啟動爬塔助手視窗');
};
const closeStop = () => {
towerHelper.closeAndStop();
d2edToast('已關閉爬塔助手並完全結束');
};
return d2edEl('section', { class: 'd2ed-sec' },
d2edEl('h3', {}, '爬塔助手（V8 內建版）'),
d2edEl('p', { class: 'd2ed-note' }, '按下啟動後直接開啟內建 V8 爬塔助手視窗；按下關閉會完全結束自動掛機、吸怪與循環並關閉視窗。'),
d2edEl('div', { class: 'd2ed-row', style: 'align-items: center; flex-wrap: wrap' },
d2edEl('button', { type: 'button', class: active ? '' : 'd2ed-main', onclick: launch }, '啟動'),
d2edEl('button', { type: 'button', onclick: closeStop }, '關閉'),
d2edEl('span', { class: 'd2ed-note', style: 'align-self: center' }, `狀態：${active ? '啟動中' : '已關閉'}`)));
}

/* ================= 內建整合：加速助手（遊戲變速與 429 保護） ================= */
function d2edSpeedInstall() {
if (window.__D2_SPEED_HELPER__) return window.__D2_SPEED_HELPER__;

const MIN_SPEED = 1.0;
const MAX_SPEED = 3.0;
const STEP = 0.25;

let currentSpeed = 1.0;
let savedSpeedBefore429 = null;
let isProtected = false;
let protectTimer = null;
let windowOpen = false;
let activeHooks = false;

let lastRealTs = null;
let lastVirtTs = null;

let savedRAF = null;
let savedFetch = null;
let savedXHROpen = null;
let savedXHRSend = null;

let uiRefs = null;
let onMouseMove = null;
let onMouseUp = null;

function syncPanelButtons() {
if (D2ED.panel && typeof d2edRender === 'function') d2edRender();
}

function broadcastSpeed() {
window.__D2_CURRENT_SPEED__ = currentSpeed;
try {
window.dispatchEvent(new CustomEvent('d2:speed-change', {
detail: { speed: currentSpeed, isProtected }
}));
} catch (_) {}
}

function installHooks() {
if (activeHooks) return;
activeHooks = true;

savedRAF = window.requestAnimationFrame;
savedFetch = window.fetch;
savedXHROpen = XMLHttpRequest.prototype.open;
savedXHRSend = XMLHttpRequest.prototype.send;

const baseRAF = savedRAF.bind(window);
const baseFetch = savedFetch.bind(window);
const baseXHROpen = savedXHROpen;
const baseXHRSend = savedXHRSend;

window.requestAnimationFrame = (callback) => {
return baseRAF((realTimestamp) => {
if (!windowOpen || !activeHooks) {
callback(realTimestamp);
return;
}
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

window.fetch = async (...args) => {
const response = await baseFetch(...args);
if (windowOpen && activeHooks) {
const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
if (url.includes('/api/save') && response.status === 429) {
trigger429Protection();
}
}
return response;
};

XMLHttpRequest.prototype.open = function(method, url, ...rest) {
this._d2SpdUrl = url || '';
return baseXHROpen.apply(this, [method, url, ...rest]);
};
XMLHttpRequest.prototype.send = function(...args) {
this.addEventListener('load', function() {
if (windowOpen && activeHooks && this._d2SpdUrl && this._d2SpdUrl.includes('/api/save') && this.status === 429) {
trigger429Protection();
}
});
return baseXHRSend.apply(this, args);
};
}

function uninstallHooks() {
if (!activeHooks) return;
if (savedRAF) { window.requestAnimationFrame = savedRAF; savedRAF = null; }
if (savedFetch) { window.fetch = savedFetch; savedFetch = null; }
if (savedXHROpen) { XMLHttpRequest.prototype.open = savedXHROpen; savedXHROpen = null; }
if (savedXHRSend) { XMLHttpRequest.prototype.send = savedXHRSend; savedXHRSend = null; }
activeHooks = false;
lastRealTs = null;
lastVirtTs = null;
}

function clearProtectTimer() {
if (protectTimer) {
clearTimeout(protectTimer);
protectTimer = null;
}
}

function updateUI() {
if (!uiRefs) return;
const { valEl, statusEl, panel } = uiRefs;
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

function setSpeed(newSpeed, fromProtection = false) {
const clamped = Math.min(MAX_SPEED, Math.max(MIN_SPEED, Math.round(newSpeed * 100) / 100));
currentSpeed = clamped;

if (currentSpeed === 1.0 && lastRealTs !== null) {
lastVirtTs = lastRealTs;
}

if (!fromProtection) {
isProtected = false;
savedSpeedBefore429 = null;
clearProtectTimer();
}
updateUI();
broadcastSpeed();
}

function trigger429Protection() {
if (!windowOpen || !activeHooks) return;
if (!isProtected) {
savedSpeedBefore429 = currentSpeed > 1.0 ? currentSpeed : 1.5;
}
isProtected = true;
setSpeed(1.0, true);
console.warn('[變速保護] 偵測到 429 限流，已強制降至 1.00x 保護存檔 15 秒');

clearProtectTimer();
protectTimer = setTimeout(() => {
protectTimer = null;
if (!windowOpen || !activeHooks) return;
isProtected = false;
const restoreTarget = savedSpeedBefore429 || 1.5;
savedSpeedBefore429 = null;
setSpeed(restoreTarget, false);
}, 15000);
}

function destroyWindowOnly() {
if (onMouseMove) { window.removeEventListener('mousemove', onMouseMove); onMouseMove = null; }
if (onMouseUp) { window.removeEventListener('mouseup', onMouseUp); onMouseUp = null; }
document.getElementById('d2-speed-panel')?.remove();
uiRefs = null;
windowOpen = false;
}

function createWindow() {
destroyWindowOnly();
windowOpen = true;

const panel = document.createElement('div');
panel.id = 'd2-speed-panel';
Object.assign(panel.style, {
position: 'fixed',
top: '44px',
left: '12px',
zIndex: '2147483646',
background: 'rgba(20, 20, 24, 0.92)',
border: '1px solid #8c6d3f',
borderRadius: '6px',
padding: '6px 10px',
color: '#f0e6d2',
fontFamily: UI_FONT,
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
<span id="d2-spd-val" style="min-width:46px; text-align:center; font-weight:bold; color:#e2e8f0;">1.00x</span>
<button id="d2-spd-up" style="${btnStyle}">+0.25</button>
<button id="d2-spd-reset" style="${btnStyle} margin-left:2px; color:#cbd5e1;">1.0x</button>
<span id="d2-spd-status" style="font-size:11px; color:#94a3b8; margin-left:4px;">存檔監控中</span>
`;
document.body.appendChild(panel);

const valEl = panel.querySelector('#d2-spd-val');
const statusEl = panel.querySelector('#d2-spd-status');
uiRefs = { panel, valEl, statusEl };

panel.querySelector('#d2-spd-down').onclick = (e) => { e.stopPropagation(); setSpeed(currentSpeed - STEP); };
panel.querySelector('#d2-spd-up').onclick = (e) => { e.stopPropagation(); setSpeed(currentSpeed + STEP); };
panel.querySelector('#d2-spd-reset').onclick = (e) => { e.stopPropagation(); setSpeed(1.0); };

let isDragging = false, offsetX = 0, offsetY = 0;
panel.addEventListener('mousedown', (e) => {
if (e.target.tagName === 'BUTTON') return;
isDragging = true;
offsetX = e.clientX - panel.getBoundingClientRect().left;
offsetY = e.clientY - panel.getBoundingClientRect().top;
});
onMouseMove = (e) => {
if (!isDragging) return;
panel.style.left = `${Math.max(0, e.clientX - offsetX)}px`;
panel.style.top = `${Math.max(0, e.clientY - offsetY)}px`;
};
onMouseUp = () => { isDragging = false; };
window.addEventListener('mousemove', onMouseMove);
window.addEventListener('mouseup', onMouseUp);

updateUI();
broadcastSpeed();
}

const api = {
isOpen() {
return windowOpen;
},
isActive() {
return windowOpen || activeHooks;
},
getSpeed() {
return currentSpeed;
},
openWindow() {
installHooks();
createWindow();
syncPanelButtons();
return api;
},
closeAndStop() {
clearProtectTimer();
isProtected = false;
savedSpeedBefore429 = null;
currentSpeed = 1.0;
destroyWindowOnly();
uninstallHooks();
broadcastSpeed();
syncPanelButtons();
},
setSpeed(v) {
setSpeed(v);
}
};

window.__D2_SPEED_HELPER__ = api;
window.__D2_SPEED_CTRL__ = { setSpeed: (v) => api.setSpeed(v), getSpeed: () => api.getSpeed() };
broadcastSpeed();
return api;
}

function d2edSpeedSection() {
const speedHelper = d2edSpeedInstall();
const active = speedHelper.isActive();
const launch = () => {
speedHelper.openWindow();
d2edToast('已開啟加速助手視窗');
};
const closeStop = () => {
speedHelper.closeAndStop();
d2edToast('已關閉加速助手並完全停用');
};
return d2edEl('section', { class: 'd2ed-sec' },
d2edEl('h3', {}, '加速助手（遊戲變速與 429 保護）'),
d2edEl('p', { class: 'd2ed-note' }, '按下啟動後彈出加速助手視窗；按下關閉會關閉視窗、還原 1.00x 變速並完全解除加速與監控。'),
d2edEl('div', { class: 'd2ed-row', style: 'align-items: center; flex-wrap: wrap' },
d2edEl('button', { type: 'button', class: active ? '' : 'd2ed-main', onclick: launch }, '啟動'),
d2edEl('button', { type: 'button', onclick: closeStop }, '關閉'),
d2edEl('span', { class: 'd2ed-note', style: 'align-self: center' }, `狀態：${active ? `啟動中（${speedHelper.getSpeed().toFixed(2)}x）` : '已關閉'}`)));
}

setInterval(() => {
d2edEnforceLockedFields();
}, 1000);

function d2edRender() {
d2edEnforceLockedFields();
const body = D2ED.panel && D2ED.panel.querySelector('.d2ed-body');
if (!body) return;
const inRun = !document.body.classList.contains('no-run');
const baseSections = d2edUnlocked()
? [inRun ? d2edRunSection() : d2edSaveSection(), d2edForgeSection()]
: [d2edLockSection(), d2edForgeSection()];
const modSections = D2ED.mod.sections.map(fn => {
try { return fn(); } catch (err) {
console.warn('[大神系統] 模組區塊渲染失敗：', err);
return null;
}
}).filter(Boolean);
body.replaceChildren(...baseSections, ...modSections);
}

function d2edOpen() {
if (D2ED.panel) return;
const close = () => {
D2ED.panel.remove();
D2ED.panel = null;
d2edSyncLinkedState();
};
D2ED.panel = d2edEl('div', { id: 'd2ed-overlay', onclick: e => { if (e.target.id === 'd2ed-overlay') close(); } },
d2edEl('div', { class: 'd2ed-card', role: 'dialog', 'aria-label': '大神系統' },
d2edEl('div', { class: 'd2ed-head' }, d2edEl('b', {}, '大神系統'), d2edEl('span', { class: 'd2ed-ver', title: '版本' }, D2ZH_VERSION), d2edEl('span', { class: 'd2ed-msg' }),
d2edEl('button', { type: 'button', class: 'd2ed-x', onclick: close, 'aria-label': '關閉' }, '×')),
d2edEl('div', { class: 'd2ed-body' })));
D2ED.panel.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
document.body.append(D2ED.panel);
d2edRender();
d2edSyncLinkedState();
}

function d2edTogglePanel() {
if (D2ED.panel) {
D2ED.panel.remove();
D2ED.panel = null;
d2edSyncLinkedState();
} else {
d2edOpen();
}
}

const D2ED_SYS_POS_KEY = 'd2ed:大神系統Pos';

function d2edSyncLinkedState() {
const open = !!D2ED.panel;
if (D2ED.button) {
D2ED.button.style.borderColor = open ? '#f0c94a' : '#8f743e';
}
}

function readSavedPos(key) {
try {
const raw = localStorage.getItem(key);
if (!raw) return null;
const pos = JSON.parse(raw);
if (typeof pos?.left === 'number' && typeof pos?.top === 'number') return { left: pos.left, top: pos.top };
} catch (_) {}
return null;
}

function writeSavedPos(key, el) {
if (!el) return;
const rect = el.getBoundingClientRect();
try {
localStorage.setItem(key, JSON.stringify({ left: rect.left, top: rect.top }));
} catch (_) {}
}

function clampBox(left, top, width, height) {
const maxLeft = Math.max(0, window.innerWidth - width);
const maxTop = Math.max(0, window.innerHeight - height);
return {
left: Math.min(maxLeft, Math.max(0, left)),
top: Math.min(maxTop, Math.max(0, top)),
width,
height
};
}

function getButtonRect() {
const b = D2ED.button;
if (!b) return null;
const bRect = b.getBoundingClientRect();
const bw = bRect.width || 64;
const bh = bRect.height || 24;
let bLeft = parseFloat(b.style.left);
let bTop = parseFloat(b.style.top);
if (!Number.isFinite(bLeft) || !Number.isFinite(bTop)) {
bLeft = bRect.left;
bTop = bRect.top;
}
const clampedB = clampBox(bLeft, bTop, bw, bh);
return { bLeft: clampedB.left, bTop: clampedB.top, bw, bh };
}

function applyButtonCoords(bLeft, bTop) {
if (D2ED.button) {
D2ED.button.style.left = `${bLeft}px`;
D2ED.button.style.top = `${bTop}px`;
D2ED.button.style.right = 'auto';
}
}

function initDefaultPositions() {
const p = getButtonRect();
if (!p) return;
const saved = readSavedPos(D2ED_SYS_POS_KEY);
const defBLeft = window.innerWidth - p.bw - 12;
const defBTop = 12;
const targetB = saved ? clampBox(saved.left, saved.top, p.bw, p.bh) : clampBox(defBLeft, defBTop, p.bw, p.bh);
applyButtonCoords(targetB.left, targetB.top);
}

function attachButtonDraggable() {
const b = D2ED.button;
if (!b) return;
let dragState = null;
let suppressTap = false;

b.addEventListener('pointerdown', (e) => {
if (e.button === 2) return;
e.preventDefault();
e.stopPropagation();
const p = getButtonRect();
if (!p) return;
applyButtonCoords(p.bLeft, p.bTop);
b.style.cursor = 'grabbing';
dragState = {
pointerId: e.pointerId,
startX: e.clientX,
startY: e.clientY,
originBLeft: p.bLeft,
originBTop: p.bTop,
bw: p.bw,
bh: p.bh,
moved: false
};
try { b.setPointerCapture(e.pointerId); } catch (_) {}
}, true);

b.addEventListener('pointermove', (e) => {
if (!dragState || e.pointerId !== dragState.pointerId) return;
e.preventDefault();
e.stopPropagation();
const dx = e.clientX - dragState.startX;
const dy = e.clientY - dragState.startY;
if (!dragState.moved && Math.hypot(dx, dy) > 4) dragState.moved = true;
if (dragState.moved) {
const maxBLeft = Math.max(0, window.innerWidth - dragState.bw);
const maxBTop = Math.max(0, window.innerHeight - dragState.bh);
const nextBLeft = Math.min(maxBLeft, Math.max(0, dragState.originBLeft + dx));
const nextBTop = Math.min(maxBTop, Math.max(0, dragState.originBTop + dy));
applyButtonCoords(nextBLeft, nextBTop);
}
}, true);

const finishDrag = (e) => {
if (!dragState || e.pointerId !== dragState.pointerId) return;
e.preventDefault();
e.stopPropagation();
b.style.cursor = 'grab';
if (dragState.moved) {
suppressTap = true;
writeSavedPos(D2ED_SYS_POS_KEY, b);
setTimeout(() => { suppressTap = false; }, 60);
}
try { b.releasePointerCapture(e.pointerId); } catch (_) {}
dragState = null;
};

b.addEventListener('pointerup', finishDrag, true);
b.addEventListener('pointercancel', finishDrag, true);

b.addEventListener('click', (e) => {
e.preventDefault();
e.stopPropagation();
if (suppressTap) return;
d2edTogglePanel();
});
}

function d2edPlaceButton() {
const b = D2ED.button;
if (!b) return;
const hidden = !!D2ED.panel || !!D2EC.overlay || !!D2IE.overlay;
b.style.display = hidden ? 'none' : 'block';
if (!hidden) {
const p = getButtonRect();
if (p) applyButtonCoords(p.bLeft, p.bTop);
}
requestAnimationFrame(d2edPlaceButton);
}

async function d2edLoadRemoteScript(url, label) {
const cleanUrl = String(url || '').trim();
if (!/^https?:\/\//i.test(cleanUrl)) return false;
const target = `${cleanUrl}${cleanUrl.includes('?') ? '&' : '?'}t=${Date.now()}`;
try {
const res = await fetch(target, { cache: 'no-store' });
if (!res.ok) throw new Error('HTTP ' + res.status);
const code = await res.text();
eval(code);
console.log(`[大神系統] ${label} 已載入`);
return true;
} catch (err) {
console.warn(`[大神系統] ${label} 載入失敗：`, err);
return false;
}
}

async function d2edInstall() {
D2ED.el = d2edEl;
D2ED.render = d2edRender;
D2ED.toast = d2edToast;
D2ED.inRun = d2edInRun;
D2ED.readSave = d2edReadSave;
D2ED.syncLinkedState = d2edSyncLinkedState;
window.__D2ED = D2ED;
d2edBuildInstall();
d2ecWorldInstall();
d2gameInstall();

const rawGet = WeakMap.prototype.get;
WeakMap.prototype.get = function (key) {
const v = rawGet.call(this, key);
if (v && key && typeof key === 'object' && key.mastery && key.cls && key.weaponDamage !== undefined && typeof v.crit === 'number') {
if (D2ED.player !== key) d2edKeepSchedule(key);
D2ED.player = key;
D2ED.extras = v;
}
if (key && typeof key === 'object' && key !== D2ED.world && Array.isArray(key.pickups) && key.player && key.stage) {
D2ED.world = key;
}
return v;
};

D2ED.mod.registerSection(d2edTemperSection);
D2ED.mod.registerSection(d2edTowerSection);
D2ED.mod.registerSection(d2edSpeedSection);
if (D2ED.panel && typeof d2edRender === 'function') d2edRender();
D2ED.forge = { game: D2GAME, show: d2ieShow, entries: d2ieEntries, select: d2ieSelect, lines: d2ieAnvilLines };
d2edKeepLeaderboardOff();

await d2edLoadRemoteScript(D2ED_TEMPER_DICT_URL, 'temper-dict.js');

const style = document.createElement('style');
style.textContent = `
.d2ed-top-btn { position: fixed; top: 12px; z-index: 2147483646; display: block; height: 24px; padding: 0 8px;
background: linear-gradient(180deg, #3a2e1c, #1a140c); border: 1px solid #8f743e; border-radius: 4px;
color: #e8dcc0; text-shadow: 1px 1px 0 #000, -1px 0 #000, 0 -1px #000, 0 0 3px #000;
box-shadow: 0 3px 8px rgba(0, 0, 0, .55); cursor: grab; font: bold 10px ${UI_FONT}; letter-spacing: 0.5px; white-space: nowrap;
touch-action: none; user-select: none; -webkit-user-select: none; }
.d2ed-top-btn:hover { color: #fff; border-color: #f0c94a; }
#d2ed-overlay { position: fixed; inset: 0; z-index: 2147483647; display: grid; grid-template-rows: minmax(0, 1fr); place-items: center; padding: 12px;
background: rgba(0,0,0,.6); font: 14px/1.5 ${UI_FONT}; color: #e8e2d0; }
#d2ed-overlay .d2ed-card { position: relative; width: min(560px, 100%); max-height: 100%; min-height: 0; display: flex; flex-direction: column;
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
#d2ed-overlay .d2ed-presets { display: flex; flex-direction: column; gap: 6px; width: 100%; }
#d2ed-overlay .d2ed-presets > div { display: flex; align-items: center; gap: 6px; }
#d2ed-overlay .d2ed-presets button { flex: none; padding: 3px 8px; font-size: 13px; }
#d2ed-overlay select.d2ed-preset { flex: 1; min-width: 0; padding: 4px 6px; color: #f3e3b0; background: #000; border: 1px solid #5a4a2a; border-radius: 4px; font: 13px ${UI_FONT}; }
#d2ed-overlay input.d2ed-preset-name { flex: 1; min-width: 0; width: auto; font: 13px ${UI_FONT}; }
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
#d2ed-overlay .d2ed-modal { position: absolute; inset: 0; display: grid; place-items: center; padding: 16px; background: rgba(0,0,0,.75); border-radius: 6px; }
#d2ed-overlay .d2ed-modal-box { width: min(420px, 100%); padding: 16px 18px; background: linear-gradient(180deg, #2a1610, #140a06); border: 2px solid #b8402e; border-radius: 8px; box-shadow: 0 8px 30px #000; }
#d2ed-overlay .d2ed-modal-box b { display: block; margin-bottom: 8px; color: #ff8a66; font-size: 18px; }
#d2ed-overlay .d2ed-modal-box ul { margin: 6px 0; padding-left: 20px; color: #d8d0c0; }
#d2ed-overlay button:disabled { opacity: .45; cursor: not-allowed; }
#d2ec-overlay { position: fixed; inset: 0; z-index: 2147483647; display: flex; flex-direction: column; background: #120d08; font: 14px/1.4 ${UI_FONT}; color: #e8e2d0; }
#d2ec-overlay button { padding: 4px 12px; cursor: pointer; color: #f3e3b0; background: #2c2014; border: 1px solid #8f743e; border-radius: 4px; font: inherit; }
#d2ec-overlay input, #d2ec-overlay select { padding: 4px 6px; color: #f3e3b0; background: #000; border: 1px solid #5a4a2a; border-radius: 4px; font: 14px ${UI_FONT}; }
#d2ec-overlay .d2ec-head { flex: none; display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid #4a3418; }
#d2ec-overlay .d2ec-head b { color: #f0c94a; font-size: 17px; white-space: nowrap; }
#d2ec-overlay .d2ec-search { flex: 1; min-width: 0; font-size: 15px; }
#d2ec-overlay .d2ec-pick, #d2ec-overlay .d2ec-grow { flex: none; }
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
document.head.append(style);

D2ED.button = d2edEl('button', { id: 'd2ed-btn', class: 'd2ed-top-btn', type: 'button' }, '大神系統');
d2edSyncLinkedState();
document.body.append(D2ED.button);

attachButtonDraggable();

for (const type of ['mousedown', 'mouseup', 'touchstart', 'touchend']) {
window.addEventListener(type, e => {
if (e.target instanceof Element && (e.target.closest('.d2ed-top-btn') || e.target.closest('#d2ed-overlay') || e.target.closest('#d2ec-overlay') || e.target.closest('#ds-temper-helper') || e.target.closest('#ac-wrap'))) {
e.stopImmediatePropagation();
}
}, true);
}

requestAnimationFrame(() => {
initDefaultPositions();
d2edPlaceButton();
});
window.addEventListener('resize', () => {
initDefaultPositions();
});
}

d2edInstall();
})();
