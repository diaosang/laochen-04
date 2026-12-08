'use strict';
/* =========================================================
 * 老陈家常菜 · 扫码点餐 —— 一个关于 04 号桌的 ARG 小游戏
 * ========================================================= */

/* ---------- 工具 ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const IMG = n => `img/${n}.png`;
const pad = n => String(n).padStart(2, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const WEEK = '日一二三四五六';
const fmtD = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtT = (d, s) => `${pad(d.getHours())}:${pad(d.getMinutes())}${s ? ':' + pad(d.getSeconds()) : ''}`;
const BIRTH = '0608';
function daysSince() {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.max(1, Math.round((t - new Date(2025, 10, 17)) / 864e5));
}
const nm = () => S.name ? S.name + '，' : '';
const fillName = t => String(t).replace(/\{n\}/g, nm());
function vibe(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }
function stars(n) { return '★'.repeat(n) + '<span style="color:#ddd">' + '★'.repeat(5 - n) + '</span>'; }

/* ---------- 存档 ---------- */
const SAVE_KEY = 'laochen_arg_v1';
const END_KEY = 'laochen_arg_endings';
const DEF = {
  stage: 0, beat: 0, cart: {}, order: null, chat: [], unread: 0, opts: [], step: null,
  hallHaunted: false, camUnlocked: false, freezerSeen: false, sawAcrostic: false, sawLicense: false,
  diners: 1, dinerBumped: false, ending: null, wrongPwd: 0, camHint: false, started: false,
  addrFails: 0, muted: false, tableReady: false, newReview: false, logoTaps: 0, jumpDone: false, name: '', seen: {}, leftStage: -1
};
const fresh = () => JSON.parse(JSON.stringify(DEF));
let S = (() => {
  try { const o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return o ? Object.assign(fresh(), o) : fresh(); }
  catch (e) { return fresh(); }
})();
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function getEndings() { try { return JSON.parse(localStorage.getItem(END_KEY) || '[]'); } catch (e) { return []; } }
function addEnding(x) { const a = getEndings(); if (!a.includes(x)) a.push(x); try { localStorage.setItem(END_KEY, JSON.stringify(a)); } catch (e) { } }

const UI = { lastAct: Date.now(), vcOpen: false, tab: 'order', sub: 'menu', cat: 'hot', subs: [], chatEl: null, camEl: null, dialEl: null, call: null, typing: false, appOpen: false, loops: false };

/* ---------- 数据 ---------- */
const CATS = [
  { id: 'hot', name: '热销' }, { id: 'sign', name: '招牌菜' }, { id: 'home', name: '家常小炒' },
  { id: 'cold', name: '凉菜' }, { id: 'soup', name: '汤羹' }, { id: 'staple', name: '主食' }, { id: 'xm', name: '小满推荐' }
];
const DISHES = [
  { id: 'hsr', name: '招牌红烧肉', price: 48, img: 'dish_hongshaorou', bad: 'dish_hongshaorou_bad', cats: ['hot', 'sign'], sales: 328, desc: '老陈祖传手艺，小火慢炖两小时，肥而不腻，入口即化。' },
  { id: 'scy', name: '酸菜鱼', price: 58, img: 'dish_suancaiyu', cats: ['hot', 'sign'], sales: 215, desc: '每日现杀黑鱼，酸辣开胃，2-3 人份。', desc2: '冷库现取。一年多没有进过货了。' },
  { id: 'tcpg', name: '糖醋排骨', price: 42, img: 'dish_paigu', cats: ['sign'], sales: 187, desc: '酸甜口，小朋友的最爱。' },
  { id: 'fqcd', name: '番茄炒蛋', price: 22, img: 'dish_fanqie', bad: 'dish_fanqie_bad', cats: ['home', 'xm'], sales: 264, desc: '小满最爱吃的菜，拌饭能吃三碗！', xm: '爸爸让我待{在}这里，不要出声。' },
  { id: 'phg', name: '拍黄瓜', price: 12, img: 'dish_huanggua', cats: ['cold'], sales: 142, desc: '蒜香爽口，开胃凉菜。' },
  { id: 'zcdh', name: '紫菜蛋花汤', price: 10, img: 'dish_tang', cats: ['soup', 'xm'], sales: 301, desc: '免费续一次，找小满要哦～', xm: '这里好黑，像仓{库}一样。' },
  { id: 'dcf', name: '蛋炒饭', price: 15, img: 'dish_chaofan', cats: ['staple'], sales: 233, desc: '隔夜饭炒才香，粒粒分明。' },
  { id: 'csm', name: '长寿面', price: 18, img: 'dish_mian', bad: 'dish_mian_bad', cats: ['staple', 'xm'], sales: 96, desc: '过生日的客人免费送一碗～小满生日那天全店都送！', xm: '面早就{冷}了。爸爸还没有回来。' },
  { id: 'btxl', name: '冰糖雪梨', price: 8, img: 'dish_xueli', bad: 'dish_xueli_bad', cats: ['hot', 'xm'], sales: 412, desc: '是小满自己炖的哦！甜甜的！每天限量 5 碗。', xm: '爸爸说{我}炖的最好喝。' },
];
const D = Object.fromEntries(DISHES.map(d => [d.id, d]));
const XM_ORDER = ['btxl', 'fqcd', 'csm', 'zcdh']; // 我 在 冷 库

const REVIEWS = [
  { name: '匿名用户', date: '2026-11-30', star: 1, av: '#9aa7ad', text: '这家店不是关了一年多了吗？？半夜刷到小程序居然显示营业中，下单还成功了，付了 0.00 元。到底是谁在接单？' },
  { name: '夜跑的阿杰', date: '2026-10-14', star: 1, av: '#6fa58a', img: 'review_sealed', text: '每天夜跑经过梧桐里，这家门口贴着封条，可后面那个冷库的压缩机一直在响。问了物业，物业说这家早就断电了。' },
  { name: '路过', date: '2026-08-02', star: 1, av: '#b98a64', img: 'review_night', text: '凌晨从门缝往里看，最里面有光，像平板电脑的光，贴着地面一闪一闪的。拍了一张，你们自己看。' },
  { name: '梧桐里老街坊', date: '2025-11-20', star: 3, av: '#c27b7b', text: '听说老陈欠了赌债，带着闺女连夜跑了。可惜了，这么好吃的红烧肉，再也吃不到了。' },
  { name: '王师傅', date: '2025-11-17', star: 2, av: '#7b87b8', reply: '爸爸说马上回来。', text: '今晚吃到一半，来了几个纹身的男的，在后厨跟老陈吵得很凶。老陈让小满躲到后面去别出来。我们没敢多待，饭钱都没结完就走了。老陈你回来说一声，我把钱补上。' },
  { name: '吃货小林', date: '2025-06-08', star: 5, av: '#e08aa8', img: 'review_birthday', text: '今天赶上老板闺女小满过 9 岁生日！全店每桌都送了一碗长寿面，小姑娘挨桌说谢谢，太可爱了！祝小满生日快乐🎂' },
  { name: 'Momo', date: '2025-03-02', star: 5, av: '#a48ad4', text: '红烧肉一绝！老板女儿放学就在店里写作业，还会用后厨那台点餐平板帮客人下单，点得比我还快哈哈。' },
  { name: '不吃香菜', date: '2024-12-21', star: 5, av: '#86b886', text: '冬天来一锅酸菜鱼太舒服了。老陈说后厨冷库很大，鱼都是当天进的，放心吃。' },
];
const IMG_CAP = {
  review_sealed: '门上的封条。', review_night: '最里面，贴着地面的那一点光。', review_birthday: '2025-06-08 · 小满 9 岁生日',
  storefront_day: '老陈家常菜 · 梧桐里', storefront_night: '老陈家常菜 · 现在', drawing: '「小满画的：爸爸、我，还有那个大冰箱。」'
};
const NOTES = {
  '2025-11-17': ['长寿面', '爸爸你什么时候回来'],
  '2025-11-18': ['冰糖雪梨', '好黑'],
  '2025-11-19': ['冰糖雪梨', '我没有出声'],
  '2025-11-20': ['番茄炒蛋', '外面没有声音了'],
  '2025-11-23': ['冰糖雪梨', '好冷好冷好冷好冷好冷'],
  '2025-12-24': ['冰糖雪梨', '外面有人在唱歌'],
  '2026-01-01': ['长寿面', '新年快乐，爸爸'],
  '2026-02-16': ['招牌红烧肉', '今天是不是除夕？年夜饭要吃红烧肉'],
  '2026-06-08': ['长寿面', '今天我 10 岁了'],
  '2026-09-01': ['番茄炒蛋', '开学了吗？我的书包还在这里'],
  '2026-11-17': ['长寿面', '一年了吗'],
  '2026-12-02': ['冰糖雪梨', '明天会有人来吗'],
};

/* ---------- 图标 ---------- */
const ICON = {
  wx: `<svg viewBox="0 0 24 24" fill="#fff"><path d="M9.2 4C5.2 4 2 6.7 2 10c0 1.9 1 3.6 2.7 4.7L4 17l2.6-1.3c.8.2 1.7.4 2.6.4h.6a5.6 5.6 0 0 1-.3-1.7c0-3.3 3.1-5.9 7-5.9h.4C16.2 5.9 13 4 9.2 4z"/><path d="M22 14.4c0-2.8-2.7-5-6-5s-6 2.2-6 5 2.7 5 6 5c.7 0 1.4-.1 2-.3l2 1-.5-1.9c1.5-.9 2.5-2.3 2.5-3.8z"/></svg>`,
  back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>`,
  bowl: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7.5c0-1.5 1.5-1.5 1.5-3M12.5 7.5c0-1.5 1.5-1.5 1.5-3"/></svg>`,
  doc: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8.5" r="4"/><path d="M4 20.5c1.2-4 4.4-6 8-6s6.8 2 8 6" stroke-linecap="round"/></svg>`,
  cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.4L21 8H6.2"/><circle cx="10" cy="20" r="1.3" fill="currentColor"/><circle cx="17" cy="20" r="1.3" fill="currentColor"/></svg>`,
  cam: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="M15.5 10.5l6-3.5v10l-6-3.5z"/></svg>`,
  chat: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>`,
  coupon: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/></svg>`,
  shield: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>`,
  info: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5" stroke-linecap="round"/></svg>`,
  reset: `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>`,
  vcam: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h8A2.5 2.5 0 0 1 16 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-8A2.5 2.5 0 0 1 3 16.5z"/><path d="M17 10l4.5-3v10L17 14z"/></svg>`,
  mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>`,
  flip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M20 4v4h-4M4 20v-4h4"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>`,
};

/* =========================================================
 * 音频（全部用 WebAudio 实时合成）
 * ========================================================= */
const AU = {
  ctx: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = this.ctx = new C();
    this.out = ctx.createGain(); this.out.gain.value = S.muted ? 0 : 1; this.out.connect(ctx.destination);
    const nb = this.nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // 冷库压缩机的嗡鸣
    this.hum = ctx.createGain(); this.hum.gain.value = 0; this.hum.connect(this.out);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.connect(this.hum);
    [[50, 'sawtooth', .16], [100, 'sine', .35], [150.6, 'sine', .1], [49.3, 'sawtooth', .12]].forEach(([f, t, v]) => {
      const o = ctx.createOscillator(); o.type = t; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = v; o.connect(g); g.connect(lp); o.start();
    });
    const bb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const bd = bb.getChannelData(0); let l = 0;
    for (let i = 0; i < bd.length; i++) { const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; bd[i] = l * 3.5; }
    const bs = ctx.createBufferSource(); bs.buffer = bb; bs.loop = true; const bg = ctx.createGain(); bg.gain.value = .9; bs.connect(bg); bg.connect(lp); bs.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = .13; const lg = ctx.createGain(); lg.gain.value = 90; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  },
  setHum(v) { if (this.ctx) this.hum.gain.setTargetAtTime(v, this.ctx.currentTime, 1.2); },
  setMute(m) { S.muted = m; save(); if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, .05); },
  tone(f, dur, { type = 'sine', vol = .15, at = 0, slide = 0 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + .05);
  },
  noise(dur, { vol = .2, f = 1000, q = 1, type = 'bandpass', at = 0 } = {}) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at;
    const s = c.createBufferSource(); s.buffer = this.nbuf; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + .05);
  },
  ding() { this.tone(1318.5, .25, { vol: .12 }); this.tone(1760, .5, { vol: .1, at: .11 }); },
  pop() { this.tone(880, .08, { vol: .06, type: 'triangle' }); },
  click() { this.noise(.03, { vol: .08, f: 3000 }); },
  glitch() { for (let i = 0; i < 3; i++) this.noise(.06 + Math.random() * .08, { vol: .18, f: 400 + Math.random() * 4000, q: 4, at: i * .07 }); },
  knock(n = 3) {
    for (let i = 0; i < n; i++) { const at = i * .62 + Math.random() * .08; this.noise(.25, { vol: .9, f: 140, type: 'lowpass', at }); this.tone(68, .28, { vol: .5, at, slide: -25 }); }
  },
  sting() {
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    [55, 58.27, 82.4, 116.5].forEach(f => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(200, t); fl.frequency.linearRampToValueAtTime(1400, t + 1.6);
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .8); g.gain.exponentialRampToValueAtTime(.0001, t + 3.2);
      o.connect(fl); fl.connect(g); g.connect(this.out); o.start(t); o.stop(t + 3.3);
    });
    this.noise(2.5, { vol: .1, f: 2500, q: .5 });
  },
  scream() {
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    const ws = c.createWaveShaper(); const cv = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 6); } ws.curve = cv;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .03); g.gain.setValueAtTime(.34, t + .55); g.gain.exponentialRampToValueAtTime(.0001, t + 1.3);
    ws.connect(g); g.connect(this.out);
    [620, 655, 890, 1240].forEach((f, i) => {
      const o = c.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(f * .8, t); o.frequency.exponentialRampToValueAtTime(f * 1.25, t + .25); o.frequency.exponentialRampToValueAtTime(f * .9, t + 1.2);
      const vib = c.createOscillator(); vib.frequency.value = 23 + i * 4; const vg = c.createGain(); vg.gain.value = f * .06; vib.connect(vg); vg.connect(o.frequency);
      const og = c.createGain(); og.gain.value = .18; o.connect(og); og.connect(ws);
      o.start(t); o.stop(t + 1.3); vib.start(t); vib.stop(t + 1.3);
    });
    this.noise(1.1, { vol: .4, f: 2200, q: .6 });
    this.tone(45, 1, { vol: .5, slide: -20 });
  },
  ringback() { this.tone(450, 1, { vol: .08 }); },
  ring() { [659.3, 784, 987.8, 784].forEach((f, i) => this.tone(f, .3, { vol: .07, at: i * .17, type: 'triangle' })); },
  heart(n = 1) { for (let i = 0; i < n; i++) { const at = i * .82; this.tone(58, .16, { vol: .5, at, slide: -18 }); this.tone(52, .2, { vol: .36, at: at + .2, slide: -16 }); } },
  breathe(n = 3) {
    const c = this.ctx; if (!c) return;
    for (let i = 0; i < n; i++) [[0, 1.0, 900, .1], [1.1, .9, 520, .08]].forEach(([off, dur, f, v]) => {
      const t = c.currentTime + i * 2.1 + off; const s = c.createBufferSource(); s.buffer = this.nbuf;
      const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = .7;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * .45); g.gain.linearRampToValueAtTime(0, t + dur);
      s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + .05);
    });
  },
  shutter() { this.noise(.05, { vol: .5, f: 3000, q: .5 }); this.noise(.07, { vol: .4, f: 1800, q: .5, at: .09 }); },
  // 走调、越来越慢的八音盒《生日快乐》
  musicBox(rate = 1, vol = .07) {
    const c = this.ctx; if (!c) return 0;
    const N = { G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784 };
    const song = [['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2], ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2], ['G4', .75], ['G4', .25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2.5], ['F5', .75], ['F5', .25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 3]];
    const beat = .5 / rate; let t = c.currentTime + .1;
    song.forEach(([n, d], i) => {
      const f = N[n] * Math.pow(2, (Math.random() * 36 - 18) / 1200) * (1 - i * .003);
      [1, 2.76, 5.4].forEach((m, k) => {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
        const g = c.createGain(); const v = vol * [1, .35, .12][k];
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6 / (k + 1));
        o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 1.7);
      });
      t += d * beat * (1 + i * .014);
    });
    return (t - c.currentTime) * 1000;
  },
  beep() { this.tone(950, .14, { vol: .07, type: 'square' }); },
  key(d) {
    const F = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], '*': [941, 1209], 0: [941, 1336], '#': [941, 1477] }[d];
    if (F) { this.tone(F[0], .12, { vol: .05 }); this.tone(F[1], .12, { vol: .05 }); }
  },
};
function humLevel() { return S.ending ? 0 : [.025, .05, .08, .11, .14][S.stage] || .14; }

// 强制回流后再加 class，保证过渡动画在后台标签/WebView 中也能触发
function animIn(fn, el) { if (el) void el.offsetWidth; setTimeout(fn, 16); }

/* =========================================================
 * 通用 UI
 * ========================================================= */
function toast(t, ms = 1800) {
  const el = $('#toast'); el.innerHTML = t; el.classList.add('in');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('in'), ms);
}
function noteHTML(icon, title, time, text) {
  return `<div class="lnote"><div class="app-ic ${icon === 'shop' ? 'shop' : ''}">${icon === 'shop' ? '' : ICON.wx}</div><div class="lnote-b"><div class="lnote-h"><b>${esc(title)}</b><span>${time}</span></div><div class="lnote-t">${esc(text)}</div></div></div>`;
}
const pushQ = []; let pushing = false;
function push(title, text, onTap, { icon = 'shop' } = {}) { pushQ.push({ title, text, onTap, icon }); if (!pushing) nextPush(); }
async function nextPush() {
  const p = pushQ.shift(); if (!p) { pushing = false; return; }
  pushing = true; const el = $('#pushbanner');
  el.innerHTML = noteHTML(p.icon, p.title, '现在', p.text);
  el.onclick = () => { el.classList.remove('in'); if (p.onTap) p.onTap(); };
  AU.ding(); el.classList.add('in');
  await wait(3800); el.classList.remove('in'); await wait(500); nextPush();
}
function dialog({ title = '', html = '', btns = [{ t: '确定' }] }) {
  const w = document.createElement('div'); w.className = 'dlg-wrap';
  w.innerHTML = `<div class="mask"></div><div class="dlg">${title ? `<div class="dlg-t">${title}</div>` : ''}<div class="dlg-c">${html}</div><div class="dlg-btns">${btns.map((b, i) => `<button data-i="${i}" class="${b.cls || ''}">${b.t}</button>`).join('')}</div></div>`;
  $('#layer').appendChild(w);
  animIn(() => { $('.mask', w).classList.add('in'); $('.dlg', w).classList.add('in'); }, w);
  $$('.dlg-btns button', w).forEach(b => b.onclick = () => { w.remove(); const bt = btns[b.dataset.i]; if (bt.cb) bt.cb(); });
}
function sheet(html, { title, onClose } = {}) {
  const w = document.createElement('div'); w.style.cssText = 'position:absolute;inset:0';
  w.innerHTML = `<div class="mask"></div><div class="sheet">${title !== undefined ? `<div class="sheet-h">${title}</div>` : ''}<div class="sheet-b">${html}</div></div>`;
  $('#layer').appendChild(w);
  animIn(() => { $('.mask', w).classList.add('in'); $('.sheet', w).classList.add('in'); }, w);
  w.close = () => { $('.mask', w).classList.remove('in'); $('.sheet', w).classList.remove('in'); setTimeout(() => w.remove(), 300); if (onClose) onClose(); };
  $('.mask', w).onclick = w.close;
  return w;
}
function actionSheet(items, tip) {
  const w = sheet(`<div class="actsheet">${tip ? `<div class="tip">${tip}</div>` : ''}${items.map((it, i) => `<button data-i="${i}" style="${it.red ? 'color:#fa5151' : ''}">${it.t}</button>`).join('')}<button class="cancel">取消</button></div>`);
  $$('.actsheet button', w).forEach(b => b.onclick = () => { w.close(); if (b.dataset.i !== undefined) { const it = items[b.dataset.i]; if (it.cb) it.cb(); } });
}
function openSub(title, html, { dark = false, cls = '', onClose, foot = '' } = {}) {
  const el = document.createElement('div');
  el.className = `sub ${dark ? 'dark' : ''} ${cls}`;
  el.innerHTML = `<header class="navbar"><button class="nav-back">${ICON.back}</button><div class="nav-title">${title}</div><div class="capsule"><span data-act="more"><b></b><b></b><b></b></span><i class="sep"></i><span data-act="close"><em></em></span></div></header><div class="sub-body">${html}</div>${foot}`;
  $('#layer').appendChild(el); UI.subs.push(el); el._onClose = onClose;
  animIn(() => el.classList.add('in'), el);
  $('.nav-back', el).onclick = () => closeSub(el);
  bindCapsule(el); updateSB();
  return el;
}
function closeSub(el) {
  el = el || UI.subs[UI.subs.length - 1]; if (!el || el._closed) return;
  el._closed = true; UI.subs = UI.subs.filter(x => x !== el);
  el.classList.remove('in'); setTimeout(() => el.remove(), 320);
  if (el._onClose) el._onClose();
  updateSB();
}
function closeAllSubs() { [...UI.subs].reverse().forEach(s => closeSub(s)); if (UI.vcAbort) UI.vcAbort(); UI.pvOpen = false; $$('#layer > div:not(.sub)').forEach(x => x.remove()); }
function viewer(src, cap = '') {
  const v = document.createElement('div'); v.className = 'viewer';
  v.innerHTML = `<img src="${src}"><p>${cap}</p>`;
  $('#layer').appendChild(v); animIn(() => v.classList.add('in'), v);
  $('#phone').classList.add('sb-light');
  v.onclick = () => { v.classList.remove('in'); setTimeout(() => { v.remove(); updateSB(); }, 250); };
}
function updateSB() {
  const top = UI.subs[UI.subs.length - 1];
  const light = !$('#lock').hidden || !$('#ending').hidden || (top && top.classList.contains('dark'));
  $('#phone').classList.toggle('sb-light', !!light);
}
function bindCapsule(root) {
  $$('.capsule [data-act]', root).forEach(s => s.onclick = e => { e.stopPropagation(); s.dataset.act === 'more' ? moreMenu() : closeMini(); });
}
function moreMenu() {
  actionSheet([
    { t: '💡 卡关提示', cb: () => dialog({ title: '提示', html: hintText() }) },
    { t: S.muted ? '🔇 声音：已关闭' : '🔊 声音：已开启', cb: () => { AU.setMute(!S.muted); toast(S.muted ? '已静音' : '已开启声音'); } },
    { t: '重新进入小程序', cb: () => { closeMini(); setTimeout(openMini, 600); } },
    { t: '清除缓存并重新开始', red: true, cb: confirmReset },
  ], '老陈家常菜 · 扫码点餐<br><span style="font-size:11px">由「南城点点」提供技术支持</span>');
}
function confirmReset() {
  dialog({ title: '清除缓存', html: '将清除本小程序的全部数据并重新开始。<br>已解锁的结局会保留。', btns: [{ t: '取消' }, { t: '清除', cls: 'red', cb: () => { localStorage.removeItem(SAVE_KEY); location.reload(); } }] });
}
function hintText() {
  if (S.ending) return '你已经看到了一个结局。「清除缓存」可以重新开始，试试另一条路。';
  if (S.stage === 0) return '先随便点几道菜，下个单试试。';
  if (S.beat <= 1) return '有人在客服里找你：「我的」→「联系客服」。';
  if (S.beat <= 3) return '去「我的」→「明厨亮灶」，在大堂（CH02）多停留几秒，然后回到客服回答她。';
  if (S.beat === 4) return '点餐页左侧最下面的「小满推荐」，把四道菜描述里红色的字连起来读，然后在客服里回答她。她发来的照片也是线索。';
  if (!S.camUnlocked) return '冷库通道（CH03）的密码是 4 位数字：小满的生日（月月日日）。翻翻「评价」或「优惠券」。';
  return '两条路：报警需要准确门牌号（点餐页「商家」→「营业资质」）；或者……亲自去 04 号桌。';
}

/* ---------- 特效 ---------- */
function fxGlitch() { const s = $('#screen'); s.classList.remove('glitch'); void s.offsetWidth; s.classList.add('glitch'); AU.glitch(); setTimeout(() => s.classList.remove('glitch'), 420); }
function fxFlash(txt) { const f = $('#fx-flash'); f.textContent = txt || ''; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); AU.glitch(); }
function shiver() { const a = $('#app'); a.classList.remove('shiver'); void a.offsetWidth; a.classList.add('shiver'); }

/* ---------- 时钟 ---------- */
let sbGlitchUntil = 0;
function tick() {
  const d = new Date(); const g = sbGlitchUntil > Date.now();
  $('#sbTime').textContent = g ? '00:13' : fmtT(d);
  $('#sbTime').classList.toggle('glitch', g);
  if (!$('#lock').hidden) {
    $('#lockTime').textContent = fmtT(d);
    $('#lockDate').textContent = `${d.getMonth() + 1}月${d.getDate()}日 星期${WEEK[d.getDay()]}`;
  }
  const ts = UI.camEl && $('.cam-ts', UI.camEl);
  if (ts) ts.textContent = `${fmtD(d)} 星期${WEEK[d.getDay()]} ${fmtT(d, true)}`;
}

/* =========================================================
 * 锁屏 / 启动
 * ========================================================= */
function renderLockNotes() {
  const n = [];
  if (S.ending === 'A') n.push(['shop', '老陈家常菜', '现在', '您的订单已完成，感谢光临。本店已打烊。']);
  else if (S.ending === 'B') n.push(['shop', '老陈家常菜', '现在', '04 号桌 · 用餐人数：2。祝您用餐愉快。']);
  else if (S.stage === 0) {
    n.push(['wx', '服务通知', '现在', '老陈家常菜：您在 04 号桌的订单已出餐，请尽快取用。取餐号 A013']);
    n.push(['wx', '服务通知', '00:13', '老陈家常菜：您有 1 笔订单待取餐，金额 ¥0.00']);
  } else {
    n.push(['shop', '小满', '现在', S.stage >= 3 ? nm() + '你不要走。' : nm() + '你还在吗？']);
    n.push(['wx', '服务通知', '00:13', '老陈家常菜：您的订单已出餐，请到 04 号桌取餐。']);
  }
  $('#lockNotes').innerHTML = n.map(x => noteHTML(...x)).join('');
  $$('#lockNotes .lnote').forEach(el => el.onclick = openMini);
}
function showLock() {
  $('#lock').hidden = false; $('#app').hidden = true; $('#splash').hidden = true;
  renderLockNotes(); tick(); updateSB();
}
let opening = false;
async function openMini() {
  if (opening || UI.appOpen) return; opening = true;
  AU.init(); AU.click(); immersive();
  $('#lock').hidden = true; $('#splash').hidden = false; updateSB();
  await wait(1500);
  $('#splash').hidden = true; $('#app').hidden = false; UI.appOpen = true; opening = false; updateSB();
  applyStage(true); switchTab(UI.tab);
  if (S.ending) { showEndingCard(S.ending); return; }
  if (!S.started) { S.started = true; save(); welcome(); }
  else if (S.step) runStep(S.step);
  if (S.order && S.stage === 0) progressOrder();
  if (S.beat >= 4 && !S.seen.photoSent && !S.ending) setTimeout(() => { if (!S.seen.photoSent) runStep('photo'); }, 12000);
  if (S.camUnlocked && !S.seen.vc && !S.ending && S.step !== 'door') setTimeout(() => runStep('vcRetry'), 6000);
  startLoops();
}
function immersive() {
  try { if (matchMedia('(max-width:520px)').matches && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); } catch (e) { }
  try { if (navigator.wakeLock && !UI.wake) navigator.wakeLock.request('screen').then(l => { UI.wake = l; l.addEventListener('release', () => UI.wake = null); }).catch(() => { }); } catch (e) { }
}
function closeMini() {
  closeAllSubs(); hangup(); UI.appOpen = false; showLock(); AU.setHum(.02);
  if (S.stage >= 1 && !S.ending) setTimeout(() => { if (!UI.appOpen) { AU.ding(); renderLockNotes(); } }, 2200);
}
function welcome() {
  const w = sheet(`<div class="welcome"><div class="wl"><img src="img/logo.png"></div><h3>欢迎光临 老陈家常菜</h3><p>您已扫码 · <b style="color:#111">04 号桌</b> · 堂食</p><p class="last">上次光临：2025-11-17 23:41</p><input class="wl-name" id="wlName" placeholder="取餐称呼（选填，叫号用），如：小李" maxlength="8"><p style="margin-top:14px;color:#333">请选择用餐人数</p><div class="pax">${[1, 2, 3, 4].map(n => `<button class="${n === 1 ? 'on' : ''}" data-n="${n}">${n}</button>`).join('')}</div><button class="btn-main" id="wlGo">开始点餐</button></div>`);
  $$('.pax button', w).forEach(b => b.onclick = () => { $$('.pax button', w).forEach(x => x.classList.remove('on')); b.classList.add('on'); S.diners = +b.dataset.n; AU.click(); });
  $('#wlGo', w).onclick = () => { S.name = $('#wlName', w).value.replace(/[\s<>&"'{}]/g, '').slice(0, 8); w.close(); save(); renderOrderPage(); };
}

/* =========================================================
 * 主框架 / 阶段
 * ========================================================= */
const TABS = [['order', '点餐', ICON.bowl], ['orders', '订单', ICON.doc], ['mine', '我的', ICON.user]];
function renderTabbar() {
  $('#tabbar').innerHTML = TABS.map(([id, t, ic]) => `<div class="tab ${UI.tab === id ? 'on' : ''}" data-t="${id}">${ic}<span>${t}</span>${badgeFor(id)}</div>`).join('');
  $$('#tabbar .tab').forEach(el => el.onclick = () => switchTab(el.dataset.t));
}
function badgeFor(id) {
  if (id === 'mine') { const n = S.unread + (S.camHint ? 1 : 0); return n ? `<span class="dot">${n}</span>` : ''; }
  if (id === 'orders' && S.tableReady && !S.ending) return '<span class="dot">1</span>';
  return '';
}
function switchTab(t) {
  UI.tab = t;
  $$('.page').forEach(p => p.classList.toggle('on', p.id === 'page-' + t));
  renderTabbar();
  if (t === 'order') renderOrderPage();
  if (t === 'orders') renderOrders();
  if (t === 'mine') renderMine();
}
function updateBadges() { renderTabbar(); if (UI.tab === 'mine' && UI.appOpen) renderMine(); }
function setStage(n) { if (S.stage >= n) return; S.stage = n; save(); applyStage(); }
function applyStage(init) {
  const st = S.ending === 'A' ? 0 : S.stage;
  document.body.classList.toggle('cold', S.stage >= 2 && S.ending !== 'A');
  document.body.classList.toggle('colder', S.stage >= 4 && S.ending !== 'A');
  document.documentElement.style.setProperty('--frost', [0, 0, .2, .34, .5][st] || 0);
  document.documentElement.style.setProperty('--vig', [0, .3, .55, .8, 1][st] || 0);
  $('#sbBat').style.width = [38, 31, 19, 11, 6][S.stage] + '%';
  $('#sbBat').style.background = S.stage >= 3 ? '#ff3b30' : '';
  AU.setHum(humLevel());
  if (!init) { fxGlitch(); if (UI.appOpen) switchTab(UI.tab); }
}
function startLoops() {
  if (UI.loops) return; UI.loops = true;
  setInterval(dreadTick, 9000);
  setTimeout(() => { if (S.stage === 0 && !S.order && UI.appOpen) { addCart('btxl', 1); toast('04 号桌 · 小满 加了 冰糖雪梨 ×1'); } }, 45000);
  setTimeout(() => { if (S.stage === 0 && !S.order && UI.appOpen) push('服务通知', '老陈家常菜：您的同桌已经选好了，就等您下单啦～', null, { icon: 'wx' }); }, 100000);
}

/* ---------- 随机恐怖事件 ---------- */
const EVENTS = [
  { min: 1, fn: () => { const els = $$('.dish-img').filter(e => $('.flick', e)); if (!els.length) return; const e = pick(els); e.classList.add('flash'); AU.glitch(); setTimeout(() => e.classList.remove('flash'), 220); } },
  { min: 1, fn: () => { sbGlitchUntil = Date.now() + 2600; tick(); } },
  { min: 1, fn: () => { const n = $('#notice'); if (!n) return; const o = n.textContent; n.textContent = '爸爸说不能出声　爸爸说不能出声　爸爸说不能出声'; n.style.color = '#c0392b'; setTimeout(() => { n.textContent = o; n.style.color = ''; }, 2600); } },
  { min: 1, fn: () => { if (UI.tab === 'order' && UI.sub === 'menu' && !UI.subs.length) { addCart('btxl', 1); toast('04 号桌 · 小满 加了 冰糖雪梨 ×1'); } } },
  { min: 2, fn: () => fxGlitch() },
  { min: 2, fn: () => { if (S.dinerBumped) return; S.dinerBumped = true; S.diners++; save(); const d = $('.diners'); if (d) { d.textContent = `用餐人数 ${S.diners} 人`; d.classList.add('bump'); } toast('有人加入了 04 号桌'); AU.sting(); } },
  { min: 2, fn: () => push('服务通知', '老陈家常菜：您的订单已出餐，请到 04 号桌取餐。', null, { icon: 'wx' }) },
  { min: 3, fn: () => fxFlash('好冷') },
  { min: 2, fn: () => subliminal(pick(['jump_cctv', 'jump_photo'])) },
  { min: 3, fn: () => { toast('⚠ 手机温度过低<br>部分功能可能受限', 2600); vibe(120); } },
  { min: 3, fn: () => { AU.knock(pick([2, 3])); shiver(); } },
  { min: 4, fn: () => { const t = $('#navTitle'); t.textContent = '小满家常菜'; AU.glitch(); setTimeout(() => t.textContent = '老陈家常菜', 1400); } },
];
function subliminal(img) { const f = $('#fx-sub'); f.style.backgroundImage = `url(${IMG(img)})`; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); AU.noise(.08, { vol: .12, f: 2500 }); }
function dreadTick() {
  if (UI.appOpen && !S.ending && S.stage >= 3 && !S.seen.behind && !UI.vcOpen && !UI.call && !UI.pvOpen && $('#ending').hidden && Date.now() - UI.lastAct > 45000) return behindScare();
  if (UI.vcOpen || UI.pvOpen) return;
  if (!UI.appOpen || S.ending || S.stage < 1 || UI.call || !$('#ending').hidden) return;
  if (Math.random() > [0, .35, .5, .6, .7][S.stage]) return;
  pick(EVENTS.filter(e => e.min <= S.stage)).fn();
}

/* =========================================================
 * 点餐页
 * ========================================================= */
function noticeText() {
  if (S.ending === 'A') return '本店已永久停业，感谢街坊们多年来的照顾。——老陈家常菜';
  if (S.stage >= 3) return '爸爸说不能出声　爸爸说马上回来　爸爸说那里最安全　爸爸说不能出声';
  if (S.stage >= 1) return '本店因故暂停营业（2025.11.18 起），小程序照常接单，给您带来不便敬请谅解。';
  return '小满今天也在店里帮忙哦～ 扫码点餐，餐后付款，欢迎光临！';
}
function renderOrderPage() {
  const p = $('#page-order');
  const banner = S.ending === 'A' ? 'ending_true' : S.stage >= 1 ? 'storefront_night' : 'storefront_day';
  const closed = S.ending === 'A';
  p.innerHTML = `
  <div class="shop-head"><img src="${IMG(banner)}" alt=""></div>
  <div class="shop-card">
    <div class="sc-top"><div class="sc-logo" data-logo><img src="img/logo.png" alt=""></div>
      <div style="flex:1;min-width:0"><div class="sc-name">老陈家常菜 <span class="badge-open ${closed ? 'closed' : ''}">${closed ? '已打烊' : '营业中'}</span></div>
      <div class="sc-meta"><span><b>★ ${S.stage >= 2 ? '1.3' : '4.9'}</b></span><span>月售 ${S.stage >= 1 ? 0 : 1683}</span><span>人均 ¥38</span><span>梧桐里店</span></div></div></div>
    <div class="sc-notice"><span>公告</span><div><p id="notice">${noticeText()}</p></div></div>
  </div>
  <div class="subtabs">${[['menu', '点餐'], ['reviews', '评价'], ['shop', '商家']].map(([k, t]) => `<div class="subtab ${UI.sub === k ? 'on' : ''}" data-s="${k}">${t}${k === 'reviews' ? ` <small style="font-size:11px;color:#999;font-weight:400">${REVIEWS.length + (S.newReview ? 1 : 0)}</small>` : ''}</div>`).join('')}</div>
  <div id="subBody" style="flex:1;display:flex;flex-direction:column;min-height:0"></div>`;
  const body = $('#subBody', p);
  if (UI.sub === 'menu') { body.innerHTML = menuHTML(); bindMenu(body); }
  if (UI.sub === 'reviews') body.innerHTML = reviewsHTML();
  if (UI.sub === 'shop') body.innerHTML = shopHTML();
}
// 页面级事件委托（只绑定一次）
function bindOrderPage() {
  const p = $('#page-order');
  p.addEventListener('click', e => {
    const t = e.target.closest('[data-s],[data-p],[data-m],[data-dd],[data-c],[data-cart],[data-co],[data-img],[data-logo],[data-go]');
    if (!t) return;
    if (t.dataset.s) { UI.sub = t.dataset.s; AU.click(); renderOrderPage(); }
    else if (t.dataset.p) addCart(t.dataset.p, 1);
    else if (t.dataset.m) addCart(t.dataset.m, -1);
    else if (t.dataset.dd) dishDetail(t.dataset.dd);
    else if (t.dataset.c) jumpCat(t.dataset.c);
    else if (t.dataset.cart !== undefined) cartSheet();
    else if (t.dataset.co !== undefined) openCheckout();
    else if (t.dataset.img) { viewer(IMG(t.dataset.img), IMG_CAP[t.dataset.img] || ''); }
    else if (t.dataset.logo !== undefined) logoTap();
    else if (t.dataset.go) shopGo(t.dataset.go);
  });
}
function logoTap() {
  S.logoTaps++; save();
  if (S.logoTaps % 5 === 0) { AU.sting(); viewer(IMG('drawing'), IMG_CAP.drawing); }
  else if (S.logoTaps % 5 === 3) toast('……');
}
function dishImg(d) { return (S.stage >= 2 && d.bad && S.ending !== 'A') ? d.bad : d.img; }
function dishDesc(d) {
  if (S.stage >= 2 && d.xm && S.ending !== 'A') return d.xm.replace(/\{(.)\}/, '<em>$1</em>');
  if (S.stage >= 1 && d.desc2) return d.desc2;
  return d.desc;
}
function soldOut(d) { return S.ending === 'A' || (S.stage >= 1 && !d.cats.includes('xm')); }
function dishesOf(cid) { return cid === 'xm' ? XM_ORDER.map(id => D[id]) : DISHES.filter(d => d.cats.includes(cid)); }
function stepperHTML(id, q) { return `<div class="stepper" data-st="${id}">${q ? `<button class="st-btn minus" data-m="${id}">−</button><span class="st-num">${q}</span>` : ''}<button class="st-btn plus" data-p="${id}">+</button></div>`; }
function dishHTML(d) {
  const q = S.cart[d.id] || 0;
  return `<div class="dish"><div class="dish-img" data-dd="${d.id}"><img src="${IMG(dishImg(d))}" loading="lazy" alt="">${d.bad && S.stage < 2 ? `<img class="flick" src="${IMG(d.bad)}" alt="">` : ''}</div>
  <div class="dish-info"><div class="dish-name">${d.name}</div><div class="dish-desc">${dishDesc(d)}</div>
  <div class="dish-sales">月售 ${S.stage >= 1 ? 0 : d.sales}　好评率 ${S.stage >= 2 ? 0 : 98}%</div>
  <div class="dish-bottom"><span class="price"><small>¥</small>${d.price}</span>${soldOut(d) ? '<span class="soldout">已售罄</span>' : stepperHTML(d.id, q)}</div></div></div>`;
}
function cartCount() { return Object.values(S.cart).reduce((a, b) => a + b, 0); }
function cartTotal() { return Object.entries(S.cart).reduce((a, [id, q]) => a + D[id].price * q, 0); }
function cartbarHTML() {
  const n = cartCount();
  return `<div class="cartbar ${n ? 'has' : ''}"><div class="cart-ic" data-cart>${ICON.cart}${n ? `<i>${n}</i>` : ''}</div>
  <div class="cart-total" data-cart>${n ? `<b>¥${cartTotal()}</b>` : '<b style="color:#888;font-size:15px;font-weight:500">未选购商品</b>'}<small>${S.stage >= 1 ? '后厨暂无厨师 · 请耐心等待' : '餐后付款 · 堂食免餐具费'}</small></div>
  <button class="checkout" data-co>${n ? '选好了' : '去下单'}</button></div>`;
}
function menuHTML() {
  return `<div class="tablebar"><span>桌号 <b>04</b> · 堂食</span><span class="diners ${S.dinerBumped ? 'bump' : ''}">用餐人数 ${S.diners} 人</span></div>
  <div class="order-body"><div class="cats scroll">${CATS.map(c => `<div class="cat ${UI.cat === c.id ? 'on' : ''}" data-c="${c.id}">${c.name}${c.id === 'xm' && S.stage >= 2 && S.ending !== 'A' ? '<span class="tagxm">有话说</span>' : ''}</div>`).join('')}</div>
  <div class="dishes scroll" id="dishes">${CATS.map(c => `<div class="group" id="g-${c.id}"><div class="group-title">${c.name}</div>${dishesOf(c.id).map(dishHTML).join('')}</div>`).join('')}</div>
  ${cartbarHTML()}</div>`;
}
function bindMenu(body) {
  const box = $('#dishes', body);
  box.addEventListener('scroll', () => {
    const page = $('#page-order');
    if (box.scrollTop > 40) page.classList.add('compact'); else if (box.scrollTop < 4) page.classList.remove('compact');
    if (UI.jumping) return;
    const groups = $$('.group', box); let cur = groups[0].id.slice(2);
    for (const g of groups) if (g.offsetTop - box.offsetTop <= box.scrollTop + 24) cur = g.id.slice(2);
    if (box.scrollTop + box.clientHeight >= box.scrollHeight - 6) cur = 'xm';
    setCat(cur);
    const xm = $('#g-xm', box);
    if (xm && xm.offsetTop - box.offsetTop < box.scrollTop + box.clientHeight - 140) sawXm();
  }, { passive: true });
}
function setCat(c) { if (UI.cat === c) return; UI.cat = c; $$('#page-order .cat').forEach(el => el.classList.toggle('on', el.dataset.c === c)); }
function jumpCat(c) {
  const box = $('#dishes'), g = $('#g-' + c); if (!box || !g) return;
  setCat(c); UI.jumping = true; AU.click();
  box.scrollTo({ top: g.offsetTop - box.offsetTop, behavior: 'smooth' });
  setTimeout(() => UI.jumping = false, 700);
  if (c === 'xm') sawXm();
}
function sawXm() {
  if (S.stage >= 2 && S.beat === 4 && !S.sawAcrostic) {
    S.sawAcrostic = true; save();
    setTimeout(() => runStep('sawMenu'), 3500);
  }
}
function addCart(id, n) {
  S.cart[id] = (S.cart[id] || 0) + n; if (S.cart[id] <= 0) delete S.cart[id]; save();
  $$('[data-st="' + id + '"]').forEach(el => el.outerHTML = stepperHTML(id, S.cart[id] || 0));
  const cb = $('#page-order .cartbar'); if (cb) cb.outerHTML = cartbarHTML();
  if (n > 0) { AU.pop(); const ic = $('#page-order .cart-ic'); if (ic) { ic.classList.add('shake'); } }
}
function cartSheet() {
  if (!cartCount()) return toast('购物车是空的');
  const w = sheet(Object.entries(S.cart).map(([id, q]) => `<div class="cart-row"><span class="nm">${D[id].name}</span><span class="price" style="font-size:15px">¥${D[id].price * q}</span><span style="color:#888">×${q}</span></div>`).join('') + `<button class="btn-main" id="csGo">选好了</button>`,
    { title: `已选商品 <small id="csClr">清空</small>` });
  $('#csClr', w).onclick = () => { S.cart = {}; save(); w.close(); renderOrderPage(); };
  $('#csGo', w).onclick = () => { w.close(); openCheckout(); };
}
function dishDetail(id) {
  const d = D[id];
  const w = sheet(`<img class="dd-img" src="${IMG(dishImg(d))}" alt=""><div class="dd-b"><h3>${d.name}</h3><p>${dishDesc(d)}</p><div class="dish-bottom" style="margin-top:14px"><span class="price"><small>¥</small>${d.price}</span>${soldOut(d) ? '<span class="soldout">已售罄</span>' : '<button class="btn-main" style="width:auto;margin:0;height:36px;padding:0 20px;font-size:14px" id="ddAdd">加入购物车</button>'}</div></div>`);
  const b = $('#ddAdd', w); if (b) b.onclick = () => { addCart(id, 1); w.close(); };
  if (S.stage === 1 && d.bad && Math.random() < .5) setTimeout(() => { const im = $('.dd-img', w); if (im) { im.src = IMG(d.bad); AU.glitch(); setTimeout(() => { im.src = IMG(d.img); }, 260); } }, 1300);
}

/* ---------- 评价 ---------- */
function rvHTML(r, isNew) {
  return `<div class="rv ${isNew ? 'new' : ''}"><div class="rv-h"><div class="rv-av" style="background:${r.av}">${r.name[0]}</div><div style="flex:1"><div class="rv-n">${r.name}</div><div class="stars">${stars(r.star)}</div></div><div class="rv-d">${r.date}</div></div>
  <div class="rv-t">${r.text}</div>${r.img ? `<div class="rv-img" data-img="${r.img}"><img src="${IMG(r.img)}" loading="lazy" alt=""></div>` : ''}
  ${r.reply && S.stage >= 2 ? `<div class="rv-reply ghost"><b>商家回复：</b>${r.reply}</div>` : ''}</div>`;
}
function reviewsHTML() {
  const bad = S.stage >= 2;
  let h = `<div class="rv-sum"><div class="rv-score">${bad ? '1.3' : '4.9'}</div><div><div class="stars">${stars(bad ? 1 : 5)}</div><small>共 ${REVIEWS.length + (S.newReview ? 1 : 0)} 条评价 · 口味 ${bad ? '1.0' : '4.9'} · 环境 ${bad ? '0.8' : '4.8'} · 服务 ${bad ? '0.0' : '5.0'}</small></div></div>`;
  if (S.newReview) h += rvHTML({ name: '微信用户', date: '刚刚', star: 5, av: '#b5b5b5', text: '好冷。但是有人陪我了。' }, true);
  h += REVIEWS.map(r => rvHTML(r)).join('');
  return `<div class="scroll" style="flex:1;padding-bottom:20px">${h}</div>`;
}

/* ---------- 商家 ---------- */
function shopHTML() {
  return `<div class="scroll" style="flex:1">
  <div class="blk">
    <div class="row"><span class="k">商家名称</span><span class="v">老陈家常菜（梧桐里店）</span></div>
    <div class="row"><span class="k">营业时间</span><span class="v">10:00 - 22:00 <span style="color:#c0392b;font-size:12px">${S.ending === 'A' ? '（已永久停业）' : '（当前：营业中）'}</span></span></div>
    <div class="row" data-go="addr"><span class="k">商家地址</span><span class="v">南城区梧桐里 ** 号</span><span class="arr">›</span></div>
    <div class="row" data-go="tel"><span class="k">商家电话</span><span class="v">138 0000 1117</span><span class="arr">›</span></div>
    <div class="row" data-go="lic"><span class="k">营业资质</span><span class="v">食品经营许可证</span><span class="arr">›</span></div>
  </div>
  <div class="blk"><div style="padding:12px 0 0;font-size:13px;color:#888">门店照片</div>
    <div class="shop-pics"><div data-img="storefront_day"><img src="${IMG('storefront_day')}" alt=""></div><div data-img="review_birthday"><img src="${IMG('review_birthday')}" alt=""></div>${S.stage >= 1 ? `<div data-img="storefront_night"><img src="${IMG('storefront_night')}" alt=""></div>` : ''}</div></div>
  <div class="blk"><div class="row" style="cursor:default"><span class="k">商家公告</span><span class="v" style="font-size:13px;color:#555">${noticeText()}</span></div></div>
  <p class="ghost-txt">爸爸说不能出声。爸爸说马上回来。爸爸说那里最安全。</p></div>`;
}
function shopGo(k) {
  if (k === 'addr') toast('门牌号已由商家隐藏<br>可在「营业资质」中查看', 2200);
  if (k === 'tel') openDialer('13800001117');
  if (k === 'lic') openLicense();
  if (k === 'orders') switchTab('orders');
}

/* =========================================================
 * 下单 / 订单
 * ========================================================= */
function openCheckout() {
  if (!cartCount()) return toast('请先选择菜品');
  const items = Object.entries(S.cart).map(([id, q]) => ({ name: D[id].name, q, price: D[id].price * q }));
  const total = cartTotal();
  const el = openSub('确认订单', `<div class="co-tb"><b>04 号桌</b><small>堂食 · 用餐人数 ${S.diners} 人 · 老陈家常菜（梧桐里店）</small></div>
  <div class="co-card">${items.map(i => `<div class="co-item"><span>${i.name} ×${i.q}</span><span>¥${i.price}</span></div>`).join('')}<div class="co-item"><span style="color:#888">餐具费</span><span>¥0</span></div></div>
  <div class="co-card"><div class="kv"><span>支付方式</span><span>餐后付款</span></div><div class="kv"><span>就餐方式</span><span>堂食</span></div>
  <textarea class="co-note" id="coNote" placeholder="口味、偏好等要求（选填）" maxlength="40"></textarea></div><div style="height:110px"></div>`,
    { foot: `<div class="co-foot"><span>合计 <b>¥${total}</b></span><button id="coGo">提交订单</button></div>` });
  $('#coGo', el).onclick = () => submitOrder($('#coNote', el).value.trim(), items, total, el);
}
async function submitOrder(note, items, total, el) {
  toast('正在提交…', 900); await wait(900);
  S.order = { pick: 'A014', time: Date.now(), items, note, total, st: S.tableReady ? 3 : 0 };
  S.cart = {}; save();
  closeSub(el); renderOrderPage(); AU.ding();
  openOrderDetail('mine');
  progressOrder();
}
async function progressOrder() {
  if (!S.order) return;
  await wait(1600); if (S.order.st < 1) { S.order.st = 1; save(); refreshOD(); }
  await wait(2200); if (S.order.st < 2) { S.order.st = 2; save(); refreshOD(); }
  if (S.stage === 0) { await wait(3500); startStage1(); }
}
function todayOrder() {
  const t = new Date(); t.setHours(0, 13, 0, 0);
  return { pick: 'A013', time: +t, items: [{ name: '长寿面', q: 1, price: 0 }], note: '你来了', total: 0, st: S.ending === 'A' ? 4 : 3, device: '后厨点餐平板 #2' };
}
function orderOf(which) { return which === 'mine' ? Object.assign({ device: '本机' }, S.order) : todayOrder(); }
function odHTML(which) {
  const o = orderOf(which); if (!o) return '';
  const steps = ['已下单', '已接单', '制作中', '已出餐'];
  const st = Math.min(o.st, 3);
  const stText = S.ending === 'A' ? '订单已完成' : o.st >= 3 ? '已出餐 · 请到 04 号桌取餐' : ['已下单，等待商家接单', '商家已接单', '后厨制作中…'][o.st];
  const bar = [10, 40, 99, 100][st];
  const canPick = S.tableReady && !S.ending;
  const d = new Date(o.time);
  return `<div class="od-top"><div class="od-pick">取餐号<b>${o.pick}</b></div><div class="od-st">${stText}</div>
  <div class="steps">${steps.map((s, i) => `<div class="step ${i < st || S.ending === 'A' || (i === st && st === 3) ? 'ok' : i === st ? 'cur' : ''}"><i></i>${s}</div>`).join('')}</div>
  ${o.st === 2 && S.stage >= 1 ? `<div class="od-bar"><i style="width:${bar}%"></i></div><div style="font-size:11.5px;color:#999;margin-top:6px">厨师：${S.stage >= 2 ? '小满' : '（无）'} · 预计出餐：<span style="color:#c0392b">--:--</span></div>` : ''}
  ${canPick ? `<button class="btn-main" style="margin:16px 0 0;width:100%" data-pickup>确认取餐</button>` : ''}</div>
  <div class="co-card">${o.items.map(i => `<div class="co-item"><span>${i.name} ×${i.q}</span><span>¥${i.price}</span></div>`).join('')}</div>
  <div class="co-card"><div class="kv"><span>桌号</span><span>04 号桌（堂食）</span></div><div class="kv"><span>下单时间</span><span>${fmtD(d)} ${fmtT(d)}</span></div>
  <div class="kv"><span>取餐人</span><span>${esc(S.name || '微信用户')}</span></div><div class="kv"><span>用餐人数</span><span>${S.diners} 人</span></div><div class="kv"><span>备注</span><span class="${which === 'today' ? 'red' : ''}">${esc(o.note || '无')}</span></div>
  <div class="kv"><span>下单设备</span><span>${o.device}</span></div><div class="kv"><span>支付</span><span>餐后付款 · ¥${o.total}.00</span></div></div>`;
}
function openOrderDetail(which) {
  const el = openSub('订单详情', `<div class="od-wrap">${odHTML(which)}</div>`);
  el.dataset.od = which;
  el.addEventListener('click', e => { if (e.target.closest('[data-pickup]')) confirmPickup(); });
}
function refreshOD() { $$('.sub[data-od]').forEach(el => { const w = $('.od-wrap', el); if (w) w.innerHTML = odHTML(el.dataset.od); }); if (UI.tab === 'orders') renderOrders(); }
function confirmPickup() {
  dialog({
    title: '确认取餐', html: '请确认您已到达 <b>04 号桌</b>。<br><span style="color:#c0392b">小满已经在等你了。</span>',
    btns: [{ t: '再想想' }, { t: '确认取餐', cls: 'red', cb: badEnding }]
  });
}
function ordCardHTML(which) {
  const o = orderOf(which); const d = new Date(o.time);
  const st = S.ending === 'A' ? '已完成' : o.st >= 3 ? '待取餐' : ['已下单', '已接单', '制作中'][o.st];
  return `<div class="ord" data-od="${which}"><div class="ord-h"><b>老陈家常菜 · 04号桌</b><span class="ord-st ${S.ending === 'A' ? 'done' : ''}">${st}</span></div>
  <div class="ord-items"><span>${o.items.map(i => `${i.name}×${i.q}`).join('、')}</span><span>¥${o.total}.00</span></div>
  <div class="ord-note ${which === 'today' ? 'red' : ''}">${fmtD(d)} ${fmtT(d)}${o.note ? ' · 备注：' + esc(o.note) : ''}</div></div>`;
}
function renderOrders() {
  const p = $('#page-orders');
  p.innerHTML = `<div class="scroll" style="flex:1">${S.order ? `<div class="sect-title">我的订单</div>${ordCardHTML('mine')}` : ''}
  <div class="sect-title">今天</div>${ordCardHTML('today')}
  <button class="more-btn" id="moreOrd">查看更早的订单（${daysSince()}）</button><div class="hist" id="hist"></div></div>`;
  $$('.ord', p).forEach(el => el.onclick = () => openOrderDetail(el.dataset.od));
  $('#moreOrd', p).onclick = async e => {
    e.target.textContent = '加载中…'; await wait(700); e.target.remove(); renderHistory();
  };
}
function renderHistory() {
  const rows = []; const t = new Date(); t.setHours(0, 0, 0, 0);
  const start = new Date(2025, 10, 17); const items = ['冰糖雪梨', '长寿面', '番茄炒蛋', '冰糖雪梨'];
  for (let d = new Date(t.getTime() - 864e5); d >= start; d = new Date(d.getTime() - 864e5)) {
    const k = fmtD(d); const first = k === '2025-11-17';
    let item = items[d.getDate() % 4], note = '';
    if (NOTES[k]) [item, note] = NOTES[k];
    else { const h = (d.getDate() * 31 + d.getMonth() * 7) % 23; if (h === 3) note = '……'; else if (h === 11) note = '爸爸'; else if (h === 17) note = '冷'; }
    rows.push(`<div class="ord-mini"><div><div>${k} ${first ? '23:41' : '00:13'} · ${item} ×1</div>${note ? `<div class="n">备注：${note}</div>` : ''}</div><span style="color:${first ? '#c0392b' : '#999'}">${S.ending === 'A' ? '已完成' : '待取餐'}</span></div>`);
  }
  $('#hist').innerHTML = rows.join('') + `<div class="ord-mini" style="justify-content:center;color:#bbb">—— 没有更早的订单了 ——</div>`;
}

/* =========================================================
 * 我的 / 资质 / 优惠券 / 关于
 * ========================================================= */
function renderMine() {
  const p = $('#page-mine');
  p.innerHTML = `<div class="scroll" style="flex:1">
  <div class="me-head"><div class="me-av">${ICON.user}</div><div><div class="me-name">${esc(S.name || '微信用户')}</div><div class="me-lv">老顾客 · 第 ${daysSince() + 1} 次光临 04 号桌</div></div></div>
  <div class="me-grid"><div data-go="orders"><b>${daysSince() + 1 + (S.order ? 1 : 0)}</b>订单</div><div data-go="coupon"><b>2</b>优惠券</div><div><b>0</b>积分</div><div><b>0.00</b>余额</div></div>
  <div class="blk">
    <div class="row" data-go="cam">${ICON.cam}<span class="v">明厨亮灶 · 后厨直播</span>${S.camHint ? '<span class="new">NEW</span>' : ''}<span class="live">LIVE</span><span class="arr">›</span></div>
    <div class="row" data-go="chat">${ICON.chat}<span class="v">联系客服</span>${S.unread ? `<span class="bdg">${S.unread}</span>` : ''}<span class="arr">›</span></div>
    <div class="row" data-go="coupon">${ICON.coupon}<span class="v">我的优惠券</span><span class="arr">›</span></div>
    <div class="row" data-go="lic">${ICON.shield}<span class="v">商家资质</span><span class="arr">›</span></div>
    <div class="row" data-go="about">${ICON.info}<span class="v">关于小程序</span><span class="arr">›</span></div>
  </div>
  <div class="blk"><div class="row" data-go="reset">${ICON.reset}<span class="v">清除缓存（重新开始）</span><span class="arr">›</span></div></div>
  <p class="ghost-txt">她一直在等你来取餐。</p></div>`;
  $$('[data-go]', p).forEach(el => el.onclick = () => {
    const g = el.dataset.go; AU.click();
    if (g === 'cam') openCam(); if (g === 'chat') openChat(); if (g === 'coupon') openCoupons();
    if (g === 'lic') openLicense(); if (g === 'about') openAbout(); if (g === 'reset') confirmReset(); if (g === 'orders') switchTab('orders');
  });
}
function openLicense() {
  S.sawLicense = true; save();
  openSub('商家资质', `<div class="license"><h3>食品经营许可证</h3><div class="lic-no">许可证编号：JY23301060011117</div>
  <div class="kv"><span>经营者名称</span><span>南城区老陈家常菜馆</span></div>
  <div class="kv"><span>法定代表人</span><span>陈国强</span></div>
  <div class="kv"><span>经营场所</span><span>南城区梧桐里17号</span></div>
  <div class="kv"><span>主体业态</span><span>餐饮服务经营者（小型）</span></div>
  <div class="kv"><span>经营项目</span><span>热食类、冷食类食品制售</span></div>
  <div class="kv"><span>有效期至</span><span class="red">2026 年 11 月 16 日</span></div>
  <div class="kv"><span>发证机关</span><span>南城区市场监督管理局</span></div>
  <div class="stamp">南城区市场<br>监督管理局</div><div class="expired">已过期</div></div>
  <p class="cam-tip" style="color:#999">证照信息由商家自行上传，扫码点餐服务由第三方提供</p>`);
}
function openCoupons() {
  if (S.stage >= 2 && !S.ending && !UI.mbPlayed) { UI.mbPlayed = true; setTimeout(() => AU.musicBox(.9, .06), 600); }
  const el = openSub('我的优惠券', `
  <div class="coupon"><div class="l"><b>免费</b>长寿面</div><div class="r"><h4>生日专享 · 长寿面一碗</h4><p>仅限每年 <b style="color:#c0392b">06-08</b> 当天使用</p><p>「小满生日那天，全店每桌都送！」</p></div></div>
  <div class="coupon exp"><div class="l"><b>¥5</b>满30可用</div><div class="r"><h4>新客立减券</h4><p>已过期 · 2025-11-30</p></div></div>
  <div class="redeem"><input id="rdIn" placeholder="输入兑换码" maxlength="12"><button id="rdGo">兑换</button></div>
  <p class="cam-tip" style="color:#aaa">兑换码可在门店活动中获得</p>`);
  const go = () => { redeem($('#rdIn', el).value); $('#rdIn', el).value = ''; };
  $('#rdGo', el).onclick = go; $('#rdIn', el).onkeydown = e => { if (e.key === 'Enter') go(); };
}
function redeem(code) {
  const c = code.replace(/\s/g, ''); if (!c) return toast('请输入兑换码');
  if (c === '0608') return dialog({ title: '兑换失败', html: '该券仅限 6 月 8 日当天使用。<br><span style="color:#c0392b">今年没有人给我过生日。</span>' });
  if (/小满|xiaoman/i.test(c)) return viewer(IMG('drawing'), IMG_CAP.drawing);
  if (/1117/.test(c)) return dialog({ title: '兑换成功', html: '您获得：<b>2025-11-17 23:41 的订单</b><br>04 号桌 · 长寿面 ×1<br><span style="color:#c0392b">备注：爸爸你什么时候回来</span>' });
  if (/爸爸|陈国强|老陈/.test(c)) return dialog({ title: '兑换失败', html: '爸爸说马上回来。' });
  if (/冷库/.test(c)) { AU.knock(3); return dialog({ title: '？', html: '嘘——' }); }
  toast('兑换码无效');
}
function openAbout() {
  openSub('关于小程序', `<div class="about"><div class="wl"><img src="img/logo.png" alt=""></div><h3>老陈家常菜 · 扫码点餐</h3>
  <p>版本 2.3.1<br>最后更新：2025-11-17<br>服务类目：餐饮服务 &gt; 点餐<br>开发者：南城点点信息技术有限公司<br><span style="color:#c0392b">该小程序已被用户投诉 37 次（内容与实际不符）</span></p></div>`);
}

/* =========================================================
 * 客服聊天 & 剧情脚本
 * ========================================================= */
function chatTitle() { return S.beat >= 2 ? '小满' : '老陈家常菜'; }
function chatPush(m) { m.t = Date.now(); S.chat.push(m); save(); renderMsgs(); }
function avatarFor(m) {
  if (m.who === 'me') return `<div class="msg-av me">${ICON.user}</div>`;
  if (m.who === 'girl' && S.beat >= 2 && S.ending !== 'A') return `<div class="msg-av"><img src="img/avatar_girl.png" alt=""></div>`;
  return `<div class="msg-av logo"><img src="img/logo.png" alt=""></div>`;
}
function renderMsgs() {
  if (!UI.chatEl) return;
  let h = '', last = 0;
  for (const m of S.chat) {
    if (m.t - last > 5 * 60e3) h += `<div class="msg-time">${fmtT(new Date(m.t))}</div>`;
    last = m.t;
    if (m.who === 'sys') { h += `<div class="msg"><div class="bub sys">${esc(m.text)}</div></div>`; continue; }
    if (m.img) { h += `<div class="msg">${avatarFor(m)}<div class="bub pic"><div class="msg-pic ${S.seen[m.img] ? '' : 'locked'}" data-photo="${m.img}"><img src="${IMG(m.img)}" alt="">${S.seen[m.img] ? '' : '<span>点击查看原图</span>'}</div></div></div>`; continue; }
    h += `<div class="msg ${m.who === 'me' ? 'me' : ''}">${avatarFor(m)}<div class="bub ${m.ghost ? 'ghost' : ''}">${esc(m.text)}</div></div>`;
  }
  const box = $('.msgs', UI.chatEl); box.innerHTML = h; box.scrollTop = box.scrollHeight;
  $('.chat-name', UI.chatEl).textContent = chatTitle();
}
function updateTyping() { if (UI.chatEl) $('.chat-typing', UI.chatEl).textContent = UI.typing ? '对方正在输入…' : ''; }
function renderOpts() {
  if (!UI.chatEl) return;
  $('.opts', UI.chatEl).innerHTML = S.opts.map(o => `<button data-o="${o.id}">${o.label}</button>`).join('');
}
function setOpts(o) { S.opts = o; save(); renderOpts(); }
function openChat() {
  if (UI.chatEl) return;
  S.unread = 0; save(); updateBadges();
  const el = openSub(`<span class="chat-name">${chatTitle()}</span><span class="chat-typing"></span>`,
    `<div class="msgs"></div><div class="opts"></div><div class="chat-input"><input placeholder="${S.stage >= 1 ? '' : '请输入您的问题'}" maxlength="40" enterkeyhint="send"><button>发送</button></div>`,
    { cls: 'chat', onClose: () => { UI.chatEl = null; } });
  $('.nav-title', el).classList.add('two');
  const body = $('.sub-body', el); body.style.cssText = 'display:flex;flex-direction:column;overflow:hidden';
  UI.chatEl = el;
  if (!S.chat.length) S.chat.push({ who: 'sys', text: '老陈家常菜 · 在线客服', t: Date.now() });
  renderMsgs(); renderOpts(); updateTyping();
  $('.opts', el).onclick = e => { const b = e.target.closest('[data-o]'); if (b) chooseOpt(b.dataset.o); };
  $('.msgs', el).onclick = e => { const p = e.target.closest('[data-photo]'); if (p) openPhoto(p.dataset.photo); };
  const inp = $('.chat-input input', el);
  const send = () => { const v = inp.value.trim(); if (!v) return; inp.value = ''; onUserText(v); };
  $('.chat-input button', el).onclick = send;
  inp.onkeydown = e => { if (e.key === 'Enter') send(); };
}
async function openChatFromPush() { if (!UI.appOpen) { await openMini(); await wait(200); } openChat(); }

async function say(lines, who = 'girl') {
  let first = true;
  for (let l of lines) {
    let o = {}; if (typeof l === 'object') { o = l; l = l.text || ''; }
    l = fillName(l);
    UI.typing = true; updateTyping();
    await wait(o.delay != null ? o.delay : o.img ? 1800 : 500 + Math.min(2400, l.length * 85));
    UI.typing = false;
    chatPush({ who: o.who || who, text: l, ghost: o.ghost, img: o.img });
    if (!UI.chatEl) {
      S.unread++; save(); updateBadges();
      if (first) push(chatTitle(), o.img ? '[图片]' : l, openChatFromPush);
      first = false;
    } else AU.pop();
    if (o.fx) o.fx();
  }
  updateTyping();
}
let stepChain = Promise.resolve();
function runStep(name) {
  stepChain = stepChain.then(async () => {
    S.step = name; save();
    try { await STEP[name](); } catch (e) { console.error(e); }
    if (S.step === name) { S.step = null; save(); }
  });
  return stepChain;
}
function queueSay(lines) { stepChain = stepChain.then(() => say(lines)); }

function startStage1() {
  if (S.stage >= 1) return;
  S.beat = 1; setStage(1);
  runStep('intro');
}
const STEP = {
  async intro() {
    await say(['（自动回复）您好，欢迎光临老陈家常菜～本店营业时间 10:00-22:00，祝您用餐愉快。'], 'shop');
    await wait(2600);
    const h = new Date().getHours();
    const lines = [`${nm()}你点的菜做不了了。`, '爸爸不在，我不会开火。'];
    if (S.order && S.order.note) lines.push(`你在备注里写了「${S.order.note}」。`, '我都记下了。可是没人给你做了。');
    lines.push(h >= 22 || h < 5 ? '这么晚了，你也睡不着吗？' : '现在外面是白天吗？这里一直是晚上。');
    await say(lines);
    setOpts([{ id: 'who', label: '你是谁？' }, { id: 'dad', label: '你爸爸呢？' }]);
  },
  async who() {
    await say(['我是小满。', '我在帮爸爸看店。', '爸爸出去了，他让我别出声，说马上就回来。', '可是已经好久好久了。']);
    await STEP.askCam();
  },
  async dad() {
    await say(['爸爸跟几个叔叔出去了。', '他们说话好凶。爸爸让我别出声，说马上就回来。', '可是已经好久好久了。', '我是小满。']);
    await STEP.askCam();
  },
  async askCam() {
    if (S.beat < 2) { S.beat = 2; save(); renderMsgs(); }
    await say(['店里有摄像头的，就是那个「明厨亮灶」，能看到后厨和大堂。', '你能帮我看看，爸爸回来了没有？']);
    setOpts([{ id: 'okcam', label: '好，我去看看' }]);
  },
  async okcam() {
    S.camHint = true; save(); updateBadges();
    await say(['在「我的」里面。', '谢谢你。']);
  },
  async afterCam() {
    await wait(1500);
    await say(['看到爸爸了吗？']);
    const o = [{ id: 'nodad', label: '没有看到你爸爸' }];
    if (S.hallHaunted) o.push({ id: 'kid', label: '大堂 04 号桌坐着一个小孩' });
    setOpts(o);
  },
  async nodad() { await say(['哦……', '他说马上就回来的。']); await STEP.where(); },
  async kid() {
    await say([{ text: '……', delay: 2400 }, '那不是我。', { text: '我出不去的。', fx: () => { AU.sting(); fxGlitch(); } }]);
    await STEP.where();
  },
  async where() {
    await say(['我在一个很黑、很冷的地方。', '爸爸把我放进来，把门关上了。他说这里最安全，那些叔叔找不到我。', '我不知道怎么说这是哪里……', '我把想说的话写在菜单上了。', '你去「小满推荐」看看。']);
    S.beat = 4; save(); setStage(2);
    setTimeout(() => { if (!S.seen.photoSent && !S.ending) runStep('photo'); }, 16000);
  },
  async photo() {
    if (S.seen.photoSent) return; S.seen.photoSent = true; save();
    await say(['我拍了一张给你看。', '闪光灯坏了，好黑。', { img: 'photo_freezer' }]);
  },
  async sawMenu() {
    if (S.beat !== 4) return;
    await say(['你看到了吗？']);
    setOpts([{ id: 'freezer', label: '你在冷库里？' }]);
  },
  async freezer() {
    await say(['嗯。', '是后厨最里面那个大铁柜子，爸爸放鱼和肉的地方。', '门关上以后，从里面就打不开了。', '冷库门口有一个摄像头，是爸爸装的，看它要输密码。', '爸爸说，密码是他最喜欢的日子。']);
    setStage(3);
    setOpts([{ id: 'fav', label: '他最喜欢哪一天？' }]);
  },
  async fav() {
    await say(['我问过他。', '他说，是我出生的那天。', '可是我记不清是几号了……', '我只记得，那天店里每一桌都会送一碗长寿面。']);
    if (S.beat < 6) { S.beat = 6; save(); }
  },
  async door() {
    await wait(1800);
    await say(['你看到门了吗？', '我就在里面。', { text: '{n}我一直在敲门。你听见了吗？', fx: () => { AU.knock(3); vibe([70, 520, 70, 520, 70]); } }]);
    if (!S.seen.vc) { await wait(1400); await say(['你想看看我吗？']); await wait(900); if (await videoCall()) { await wait(1600); await say(['你看到我了。']); } }
    await say(['门外面被锁上了，我推不开。', '你能叫人来帮我开门吗？']);
    setOpts([{ id: 'police', label: '我帮你报警' }, { id: 'table', label: '我去 04 号桌陪你' }]);
  },
  async vcRetry() {
    if (S.seen.vc || S.ending) return;
    await say(['你刚刚为什么挂掉？', '我还没让你看清楚。']); await wait(1200);
    if (await videoCall()) { await wait(1600); await say(['你看到我了。']); }
  },
  async police() {
    await say(['……警察叔叔会来吗？', '爸爸说过，不能让别人知道我在这里。', '可是我好冷。', '你打吧。我等你。']);
    setOpts([{ id: 'call110', label: '（拨打 110）' }, { id: 'table', label: '我还是去 04 号桌陪你吧' }]);
    setTimeout(() => { if (!UI.call && !S.ending) openDialer('110'); }, 1400);
  },
  async table() {
    await say(['好呀！', '我给你留了位置，就在我对面。', '你的面我已经做好了，还是热的。', '快来 04 号桌取吧。']);
    S.tableReady = true; if (S.order) S.order.st = 3; save(); updateBadges(); refreshOD();
    push('服务通知', '老陈家常菜：您的订单已出餐，请到 04 号桌取餐。', () => openOrderDetail(S.order ? 'mine' : 'today'), { icon: 'wx' });
    setOpts([{ id: 'call110', label: '等等……我还是帮你报警吧' }]);
  },
};
function chooseOpt(id) {
  const o = S.opts.find(x => x.id === id); if (!o) return;
  const prev = S.opts;
  chatPush({ who: 'me', text: o.label }); setOpts([]);
  if (id === 'call110') { setOpts(prev); openDialer('110'); return; }
  if (id === 'freezer') { if (S.beat >= 5) return; S.beat = 5; save(); }
  if (id === 'police' || id === 'table') { S.beat = 8; save(); }
  runStep(id);
}
function onUserText(t) {
  chatPush({ who: 'me', text: t });
  const s = t.replace(/\s/g, '');
  if (S.ending === 'A') return queueSay([{ text: '对方已退出会话', who: 'sys', delay: 600 }]);
  if (S.stage === 0 || S.beat < 1) return stepChain = stepChain.then(() => say(['（自动回复）您好，客服暂时不在线，请稍后再试。如需帮助请拨打商家电话。'], 'shop'));
  if (S.beat === 4 && /冷库|冰库|冷柜|冰柜|冷藏|冻库|冷冻/.test(s)) { setOpts([]); S.beat = 5; save(); return runStep('freezer'); }
  if (S.beat >= 7 && /报警|警察|110/.test(s)) { setOpts([]); S.beat = 8; save(); return runStep('police'); }
  if (S.beat >= 7 && /04|陪你|找你|去找|过来/.test(s)) { setOpts([]); S.beat = 8; save(); return runStep('table'); }
  if (/0608|6月8|六月八/.test(s)) return queueSay(['那是我的生日！', '你怎么知道的？']);
  if (/报警|警察|110/.test(s)) return queueSay(['不要……爸爸说那些叔叔知道了会生气的。']);
  if (/密码/.test(s)) return queueSay(S.stage >= 3 ? ['爸爸说，是他最喜欢的日子。'] : ['什么密码？']);
  if (/生日/.test(s)) return queueSay(['我生日那天，店里每一桌都送长寿面哦。']);
  if (/爸爸|你爸|陈国强|老陈/.test(s)) return queueSay([pick(['爸爸说马上就回来。', '爸爸是不是不要我了。', '爸爸做的红烧肉最好吃了。'])]);
  if (/你是谁|名字|叫什么/.test(s)) return queueSay(['我是小满呀。']);
  if (/鬼|死|尸/.test(s)) return queueSay([{ text: '……', delay: 2500 }, { text: '你不要吓我。', fx: fxGlitch }]);
  if (/冷|黑|饿/.test(s)) return queueSay([pick(['嗯。好冷。', '我好久好久没吃东西了。', '这里一点光都没有，只有平板亮着。'])]);
  if (/你在哪|在哪里|在哪儿/.test(s)) return queueSay(S.stage >= 2 ? ['我在菜单上写了呀。'] : ['一个很黑很冷的地方。']);
  if (/小满/.test(s)) return queueSay(['嗯？我在。']);
  queueSay([pick(['……', '你说什么？我听不清。', '嘘，小声一点。', '外面有人吗？', '你会来接我吗？'])]);
}

/* =========================================================
 * 明厨亮灶（监控）
 * ========================================================= */
const CAMS = { k: { ch: 'CH01', name: '后厨 · 灶台区', short: '后厨' }, h: { ch: 'CH02', name: '大堂 · 用餐区', short: '大堂' }, f: { ch: 'CH03', name: '冷库通道', short: '冷库通道' } };
function openCam() {
  if (UI.camEl) return;
  S.camHint = false; save(); updateBadges();
  UI.camSaw = false;
  const el = openSub('明厨亮灶 · 后厨直播', `<div class="cctv"><img class="cam-img" alt=""><canvas class="noise" width="128" height="72"></canvas><div class="scan"></div><div class="roll"></div>
    <div class="osd tl"><span class="rec">●</span> REC <span class="cam-ch"></span></div><div class="osd tr cam-ts"></div><div class="osd bl cam-name"></div><div class="osd br">720P · 12FPS</div><div class="cam-over"></div></div>
    <div class="cam-tabs">${Object.entries(CAMS).map(([k, c]) => `<button data-cam="${k}"><b>${c.ch}</b>${c.short}${k === 'f' && !S.camUnlocked ? ' 🔒' : ''}</button>`).join('')}</div>
    <div class="cam-panel"></div>`, { dark: true, onClose: camClosed });
  UI.camEl = el;
  AU.setHum(humLevel() + .06);
  $('.cam-tabs', el).onclick = e => { const b = e.target.closest('[data-cam]'); if (b) showCam(b.dataset.cam); };
  $('.cam-panel', el).onclick = e => { const b = e.target.closest('[data-key]'); if (b) pwdKey(b.dataset.key); };
  tick(); noiseLoop();
  if (S.stage >= 3 && !S.jumpDone && !S.ending) showCam('h', true); else showCam('k');
}
function camInfoHTML() {
  const n = daysSince();
  return `<div class="cam-info">
  <div class="kv"><span>监管平台</span><span>南城区「阳光厨房」</span></div>
  <div class="kv"><span>设备状态</span><span>在线 ${S.stage >= 3 ? '3' : '2'}/3</span></div>
  <div class="kv"><span>后厨温度</span><span class="${S.stage >= 1 ? 'red' : ''}">${S.stage >= 1 ? '-4.0' : '21.5'}°C</span></div>
  <div class="kv"><span>冷库温度</span><span>-18.0°C</span></div>
  <div class="kv"><span>冷库供电</span><span class="${S.stage >= 3 ? 'red' : ''}">${S.stage >= 3 ? `已断电 ${n} 天` : '正常'}</span></div>
  ${S.stage >= 3 ? `<div class="kv"><span>冷库最后开门</span><span class="red">2025-11-17 23:38</span></div>` : ''}
  </div><p class="cam-tip">画面为实时直播，仅用于食品安全社会监督<br>本服务由「阳光厨房」平台提供</p>`;
}
function showCam(k, jump) {
  const el = UI.camEl; if (!el) return;
  UI.cam = k; clearTimeout(UI.camT); clearTimeout(UI.camT2);
  $$('[data-cam]', el).forEach(b => b.classList.toggle('on', b.dataset.cam === k));
  $('.cam-ch', el).textContent = CAMS[k].ch; $('.cam-name', el).textContent = CAMS[k].name;
  const img = $('.cam-img', el), over = $('.cam-over', el), panel = $('.cam-panel', el), box = $('.cctv', el);
  img.style.visibility = ''; img.style.filter = ''; over.innerHTML = '';
  box.classList.toggle('green', k === 'h');
  AU.noise(.12, { vol: .08, f: 2000 });
  if (k === 'k') {
    img.src = IMG(S.stage >= 2 && S.ending !== 'A' ? 'cam_kitchen_2' : 'cam_kitchen'); panel.innerHTML = camInfoHTML();
    if (S.stage >= 2 && !S.seen.kitchenFace && !S.ending) UI.camT = setTimeout(() => {
      if (UI.cam !== 'k' || !UI.camEl) return; S.seen.kitchenFace = true; save();
      over.innerHTML = `<div class="osd" style="left:10px;top:28px;color:#ff4d4d">⚠ 冷库门 · 异常热源</div>`; AU.sting(); vibe(80);
    }, 3200);
  }
  if (k === 'h' && jump) {
    // 突脸：阶段3首次打开监控时，移动侦测自动切到大堂
    UI.camSaw = true; box.classList.remove('green');
    img.src = IMG('cam_hall'); panel.innerHTML = camInfoHTML();
    over.innerHTML = `<div class="osd" style="left:10px;top:28px;color:#ff4d4d">⚠ 检测到移动物体 · 已自动切换</div>`;
    AU.beep(); setTimeout(() => AU.beep(), 300);
    UI.camT = setTimeout(() => {
      if (UI.cam !== 'h' || !UI.camEl) return;
      img.src = IMG('cam_hall_3'); cctvGlitch(); AU.heart(2);
      over.innerHTML = `<div class="osd" style="left:10px;top:28px;color:#ff4d4d">⚠ 目标正在靠近镜头</div>`;
      UI.camT2 = setTimeout(() => {
        if (UI.cam !== 'h' || !UI.camEl) return;
        jumpScare();
        img.src = IMG('cam_hall'); over.innerHTML = `<div class="nosig">NO SIGNAL<small>CH02 信号中断</small></div>`;
        UI.camT = setTimeout(() => { if (UI.cam === 'h' && UI.camEl) showCam('f'); }, 1800);
      }, 2300);
    }, 2600);
    return;
  }
  if (k === 'h') {
    UI.camSaw = true;
    img.src = IMG(S.ending === 'B' ? 'cam_hall_bad' : S.ending === 'A' ? 'cam_hall' : S.tableReady ? 'cam_hall_2' : S.jumpDone ? 'cam_hall' : S.stage >= 2 ? 'cam_hall_3' : S.hallHaunted ? 'cam_hall_2' : 'cam_hall');
    if (S.jumpDone && !S.ending && !S.tableReady) over.innerHTML = `<div class="osd" style="left:10px;top:28px;color:#ff4d4d">未检测到人员 · 04 号桌座椅已移动</div>`;
    panel.innerHTML = camInfoHTML();
    if (S.stage >= 1 && !S.hallHaunted) UI.camT = setTimeout(() => {
      if (UI.cam !== 'h' || !UI.camEl) return;
      cctvGlitch(); img.src = IMG('cam_hall_2'); S.hallHaunted = true; save(); AU.sting();
    }, 3800);
  }
  if (k === 'f') {
    if (S.stage < 3) {
      img.src = IMG('cam_freezer'); img.style.visibility = 'hidden';
      over.innerHTML = `<div class="nosig">NO SIGNAL<small>信号丢失 · 设备离线</small></div>`;
      panel.innerHTML = camInfoHTML();
    } else if (!S.camUnlocked) {
      img.src = IMG('cam_freezer'); img.style.filter = 'blur(14px) brightness(.45)';
      UI.pwd = '';
      over.innerHTML = `<div class="camlock">${ICON.lock}<div>该通道已加密</div><div style="color:#999;font-size:12px">请输入 4 位管理员密码</div><div class="pdots">${'<i></i>'.repeat(4)}</div></div>`;
      panel.innerHTML = `<div class="keypad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'hint', '0', 'del'].map(x => `<button data-key="${x}" class="${x.length > 1 ? 'fn' : ''}">${x === 'hint' ? '提示' : x === 'del' ? '⌫' : x}</button>`).join('')}</div>`;
    } else {
      img.src = IMG(S.freezerSeen ? 'cam_freezer_2' : 'cam_freezer'); panel.innerHTML = camInfoHTML();
      if (!S.freezerSeen) UI.camT = setTimeout(() => {
        if (UI.cam !== 'f' || !UI.camEl) return;
        cctvGlitch(); img.src = IMG('cam_freezer_2'); S.freezerSeen = true; save(); AU.knock(3); shiver();
      }, 2600);
      else if (Math.random() < .6) UI.camT2 = setTimeout(() => AU.knock(2), 1500);
    }
  }
}
// 通用跳脸：全屏贴脸 + 尖叫 + 震动
function jump(img, { dur = 1150 } = {}) {
  const j = $('#jump'); $('img', j).src = IMG(img);
  j.classList.remove('go'); void j.offsetWidth; j.classList.add('go');
  AU.scream(); vibe([90, 40, 260, 60, 120]);
  return new Promise(r => setTimeout(() => { j.classList.remove('go'); r(); }, dur));
}
function jumpScare() {
  if (S.jumpDone) return; S.jumpDone = true; save();
  jump('jump_cctv');
  if (!S.ending) setTimeout(() => queueSay(['你刚刚……看大堂了？', '不要看它。', '那不是我。']), 2600);
}

/* ---------- 照片：原图加载 → 跳脸 ---------- */
function openPhoto(name) {
  if (UI.pvOpen) return;
  const scary = name === 'photo_freezer' && !S.seen[name];
  const v = document.createElement('div'); v.className = 'pv';
  v.innerHTML = `<div class="pv-top">${name === 'photo_behind' ? '刚刚拍摄 · 1.8MB' : '原图 · 2.4MB'}</div><img src="${IMG(name)}" alt=""><div class="pv-cap"></div><div class="pv-prog"></div>`;
  $('#layer').appendChild(v); UI.pvOpen = true; $('#phone').classList.add('sb-light');
  const img = $('img', v), prog = $('.pv-prog', v), cap = $('.pv-cap', v);
  const close = () => { v.remove(); UI.pvOpen = false; updateSB(); if (UI.chatEl) renderMsgs(); };
  if (!scary) {
    S.seen[name] = true; save();
    cap.textContent = name === 'photo_behind' ? '你别回头。' : name === 'jump_end' ? '合照 · 04 号桌' : '一天一道。';
    v.onclick = close; return;
  }
  S.seen[name] = true; save();
  const steps = [[0, 0], [400, 12], [900, 23], [1500, 37], [2700, 37], [3100, 58], [3600, 81], [4500, 81], [4900, 96], [5400, 99], [6600, 100]];
  img.style.filter = 'blur(18px) brightness(.3)';
  steps.forEach(([t, p]) => setTimeout(() => {
    if (!v.isConnected) return;
    prog.textContent = p < 100 ? `原图加载中 ${p}%` : '';
    img.style.filter = `blur(${(18 * (1 - p / 100)).toFixed(1)}px) brightness(${(.3 + .7 * p / 100).toFixed(2)})`;
  }, t));
  setTimeout(() => { if (v.isConnected) { AU.setHum(humLevel() + .1); AU.breathe(1); } }, 6800);
  setTimeout(async () => {
    if (!v.isConnected) { S.seen[name] = false; save(); return; }
    await jump('jump_photo', { dur: 1250 });
    AU.setHum(humLevel());
    cap.textContent = '（轻触关闭）'; v.onclick = close;
    queueSay(['看到了吗？', '门上那些线，是我划的。', '一天一道。', `今天是第 ${daysSince()} 道。`]);
  }, 8600);
}

/* ---------- “你身后” ---------- */
function behindScare() {
  if (S.seen.behind) return; S.seen.behind = true; save();
  queueSay([{ text: '我看到你了。', delay: 1400 }, { img: 'photo_behind', fx: () => AU.breathe(2) }, '你在看手机。', { text: '你别回头。', fx: () => { AU.knock(1); vibe(200); } }]);
}

/* ---------- 视频通话：越凑越近 → 跳脸 ---------- */
function videoCall() {
  return new Promise(resolve => {
    if (S.seen.vc || UI.vcOpen) return resolve(false);
    const el = document.createElement('div'); el.className = 'vc';
    $('#layer').appendChild(el); UI.vcOpen = true; $('#phone').classList.add('sb-light'); $('#pushbanner').classList.remove('in');
    let declines = 0, ringT = null, done = false, slammed = false, timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clear = () => { timers.forEach(clearTimeout); timers = []; clearInterval(ringT); };
    const finish = () => { if (done) return; done = true; clear(); UI.vcAbort = null; S.seen.vc = true; save(); el.classList.add('out'); setTimeout(() => { el.remove(); UI.vcOpen = false; updateSB(); }, 400); resolve(true); };
    UI.vcAbort = () => { if (done) return; done = true; clear(); UI.vcAbort = null; UI.vcOpen = false; el.remove(); resolve(false); };
    const incoming = () => {
      el.innerHTML = `<div class="vc-bg" style="background-image:url(${IMG('avatar_girl')})"></div>
      <div class="vc-in"><div class="vc-av"><img src="${IMG('avatar_girl')}" alt=""></div><div class="vc-name">小满</div><div class="vc-sub">邀请你视频通话…</div></div>
      <div class="vc-btns"><div><button class="vc-b red" data-a="no">${ICON.phone}</button><span>挂断</span></div><div><button class="vc-b green" data-a="yes">${ICON.vcam}</button><span>接听</span></div></div>`;
      AU.ring(); vibe(400); ringT = setInterval(() => { AU.ring(); vibe(400); }, 1700);
      $('[data-a=no]', el).onclick = () => {
        declines++; clearInterval(ringT); AU.beep();
        if (declines >= 2) { $('.vc-sub', el).textContent = '挂断失败 · 对方已接通'; AU.glitch(); later(connect, 1100); return; }
        el.innerHTML = `<div class="vc-ended">已拒绝</div>`;
        chatPush({ who: 'girl', text: '你为什么不接？' }); AU.pop();
        later(incoming, 4200);
      };
      $('[data-a=yes]', el).onclick = () => { clearInterval(ringT); connect(); };
    };
    const connect = () => {
      clear();
      el.innerHTML = `<div class="vc-feed"><img class="vc-dark" src="${IMG('vc_dark')}" alt=""><img class="vc-face" src="${IMG('jump_vc')}" alt=""><canvas class="noise" width="144" height="256"></canvas></div>
      <div class="vc-top"><div class="vc-t-name">小满</div><div class="vc-t-time">连接中…</div></div>
      <div class="vc-self"><span>镜头已关闭</span></div><div class="vc-cap"></div>
      <div class="vc-btns"><div><button class="vc-b gray">${ICON.mic}</button><span>静音</span></div><div><button class="vc-b red" data-a="end">${ICON.phone}</button><span>挂断</span></div><div><button class="vc-b gray">${ICON.flip}</button><span>翻转</span></div></div>`;
      const cap = t => { const c = $('.vc-cap', el); if (c) c.textContent = fillName(t); };
      const face = $('.vc-face', el), tm = $('.vc-t-time', el);
      let fo = 0, fT = null;
      const ramp = (to, ms = 2600) => { clearInterval(fT); const from = fo, t0 = Date.now(); fT = setInterval(() => { if (!face.isConnected) return clearInterval(fT); const k = Math.min(1, (Date.now() - t0) / ms); fo = from + (to - from) * k; face.style.opacity = fo.toFixed(3); if (k >= 1) clearInterval(fT); }, 50); };
      const cv = $('.noise', el), cx = cv.getContext('2d'), idt = cx.createImageData(cv.width, cv.height);
      const nz = () => { if (done || !cv.isConnected) return; const d = idt.data; for (let i = 0; i < d.length; i += 4) { const g = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = 255; } cx.putImageData(idt, 0, 0); setTimeout(nz, 50); }; nz();
      const t0 = Date.now() + 1200;
      later(() => { const tick2 = () => { if (done || !tm.isConnected) return; const s = Math.max(0, Math.floor((Date.now() - t0) / 1000)); tm.textContent = `00:${pad(s)}`; setTimeout(tick2, 500); }; tick2(); AU.breathe(4); }, 1200);
      AU.setHum(humLevel() + .08);
      const slam = async () => {
        if (slammed || done) return; slammed = true; clear();
        clearInterval(fT); face.style.opacity = '1';
        await jump('jump_vc', { dur: 1300 });
        AU.setHum(humLevel());
        el.innerHTML = `<div class="vc-ended">通话已结束<br><small>${tm.textContent}</small></div>`;
        later(finish, 1700);
      };
      $('[data-a=end]', el).onclick = () => { if (slammed) return; clear(); cap('你要走吗？'); AU.glitch(); ramp(.6, 400); later(slam, 900); };
      later(() => cap('{n}你看得到我吗？'), 3200);
      later(() => { cap('这里好黑。平板快没电了。'); AU.knock(2); }, 6400);
      later(() => { cap('你靠近一点。'); ramp(.2); AU.heart(3); }, 9600);
      later(() => { cap('再近一点……'); ramp(.42); AU.heart(4); }, 12800);
      later(() => { cap(''); ramp(.66); AU.breathe(1); }, 16000);
      later(slam, 18200);
    };
    incoming();
  });
}
function cctvGlitch() { const c = UI.camEl && $('.cctv', UI.camEl); if (!c) return; c.classList.remove('glitching'); void c.offsetWidth; c.classList.add('glitching'); AU.glitch(); setTimeout(() => c.classList.remove('glitching'), 1000); }
function pwdKey(k) {
  const el = UI.camEl; if (!el || S.camUnlocked) return;
  if (k === 'hint') return dialog({ title: '密码提示', html: S.wrongPwd >= 2 ? '店主最喜欢的日子（月月日日）。<br>那天，店里每一桌都送一碗长寿面。' : '店主最喜欢的日子。' });
  if (k === 'del') UI.pwd = UI.pwd.slice(0, -1); else if (UI.pwd.length < 4) { UI.pwd += k; AU.key(k); }
  const dots = $('.pdots', el); if (!dots) return;
  $$('i', dots).forEach((d, i) => d.classList.toggle('f', i < UI.pwd.length));
  if (UI.pwd.length === 4) {
    if (UI.pwd === BIRTH) {
      S.camUnlocked = true; S.beat = Math.max(S.beat, 7); save(); AU.beep();
      setTimeout(() => {
        $$('[data-cam="f"]', el).forEach(b => b.innerHTML = `<b>CH03</b>冷库通道`);
        setStage(4); showCam('f'); runStep('door');
      }, 400);
    } else {
      S.wrongPwd++; save(); dots.classList.remove('err'); void dots.offsetWidth; dots.classList.add('err');
      AU.tone(220, .25, { vol: .1, type: 'square' }); toast(S.wrongPwd >= 3 ? '密码错误<br>（可点击「提示」）' : '密码错误');
      setTimeout(() => { UI.pwd = ''; $$('i', dots).forEach(d => d.classList.remove('f')); }, 350);
    }
  }
}
function noiseLoop() {
  const cv = UI.camEl && $('.noise', UI.camEl); if (!cv) return;
  const ctx = cv.getContext('2d'); const id = ctx.createImageData(cv.width, cv.height); const d = id.data; let f = 0;
  const step = () => {
    if (!UI.camEl || !cv.isConnected) return;
    if (f++ % 1 === 0) { for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } ctx.putImageData(id, 0, 0); }
    setTimeout(step, 40);
  };
  step();
}
function camClosed() {
  UI.camEl = null; clearTimeout(UI.camT); clearTimeout(UI.camT2); AU.setHum(humLevel());
  if (S.beat === 2 && UI.camSaw && S.stage >= 1) { S.beat = 3; save(); runStep('afterCam'); }
}

/* =========================================================
 * 拨号 / 通话
 * ========================================================= */
const fmtNum = n => n.length === 11 ? `${n.slice(0, 3)} ${n.slice(3, 7)} ${n.slice(7)}` : n;
function openDialer(num = '') {
  if (UI.dialEl) closeSub(UI.dialEl);
  UI.dial = num;
  const LET = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ', 0: '+' };
  const el = openSub('拨号', `<div class="dial"><div class="dial-num">${fmtNum(num)}</div><div class="keypad">${'123456789*0#'.split('').map(k => `<button data-k="${k}">${k}<small>${LET[k] || '&nbsp;'}</small></button>`).join('')}</div>
    <div class="dial-act"><span style="width:40px"></span><button class="callbtn">${ICON.phone}</button><button class="delbtn">⌫</button></div></div>`,
    { dark: true, onClose: () => { UI.dialEl = null; hangup(); } });
  UI.dialEl = el;
  const show = () => $('.dial-num', el).textContent = fmtNum(UI.dial);
  $('.keypad', el).onclick = e => { const b = e.target.closest('[data-k]'); if (!b || UI.dial.length > 14) return; UI.dial += b.dataset.k; AU.key(b.dataset.k); show(); };
  $('.delbtn', el).onclick = () => { UI.dial = UI.dial.slice(0, -1); show(); };
  $('.callbtn', el).onclick = () => startCall(UI.dial);
}
function hangup(silent) {
  const c = UI.call; if (!c) return;
  c.alive = false; clearInterval(c.timer); UI.call = null;
  if (!silent) AU.beep();
  c.el.style.transition = 'opacity .3s'; c.el.style.opacity = '0'; setTimeout(() => c.el.remove(), 300);
}
async function startCall(raw) {
  const num = (raw || '').replace(/[^\d]/g, '');
  if (!num || UI.call || !UI.dialEl) return;
  const el = document.createElement('div'); el.className = 'call';
  el.innerHTML = `<div class="call-num">${fmtNum(num)}</div><div class="call-st">正在呼叫…</div><div class="call-log"></div><div class="call-opts"></div><div class="call-end"><button class="callbtn end">${ICON.phone}</button></div>`;
  UI.dialEl.appendChild(el);
  const c = UI.call = { el, alive: true, timer: null };
  $('.callbtn.end', el).onclick = () => hangup();
  const ok = () => c.alive;
  for (let i = 0; i < 2; i++) { AU.ringback(); await wait(2200); if (!ok()) return; }
  if (num === '110') return policeCall(c);
  if (num === '13800001117') return merchantCall(c);
  if (num === '120' || num === '119') { callLog(c, 'sys', '这里是急救/消防热线。人被困、需要警方处置的情况，请拨打 110。'); await wait(3000); if (ok()) hangup(); return; }
  $('.call-st', el).textContent = '无法接通';
  callLog(c, 'sys', '您拨打的号码是空号，请查证后再拨。'); await wait(2600); if (ok()) hangup();
}
function callLog(c, cls, html) {
  const p = document.createElement('p'); p.className = cls; p.innerHTML = html;
  const log = $('.call-log', c.el); log.appendChild(p); log.scrollTop = log.scrollHeight;
}
function callTimer(c) {
  const st = $('.call-st', c.el); const t0 = Date.now();
  c.timer = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); st.textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; }, 500);
}
async function merchantCall(c) {
  $('.call-st', c.el).textContent = '已停机';
  callLog(c, 'sys', '您拨打的电话已停机。Sorry, the number you dialed is out of service.');
  AU.beep(); await wait(400); AU.beep(); await wait(400); AU.beep();
  if (S.stage < 2) { await wait(2200); if (c.alive) hangup(); return; }
  await wait(2600); if (!c.alive) return;
  $('.call-st', c.el).textContent = '00:00'; AU.setHum(humLevel() + .08);
  callLog(c, 'sys', '（听筒里很安静，只有压缩机低低的嗡嗡声）');
  await wait(3200); if (!c.alive) return;
  callLog(c, 'op', '<b style="color:#ff7b7b">？？？：</b>嘘——'); AU.glitch();
  await wait(2200); if (!c.alive) return;
  callLog(c, 'op', '<b style="color:#ff7b7b">？？？：</b>爸爸说，不能出声。');
  await wait(2000); if (!c.alive) return;
  AU.knock(3); fxGlitch(); await wait(1600); if (c.alive) hangup(); AU.setHum(humLevel());
}
async function policeCall(c) {
  callTimer(c);
  const op = async t => { await wait(700 + t.length * 50); if (!c.alive) throw 0; callLog(c, 'op', `<b>接警员：</b>${t}`); };
  const ask = opts => new Promise((res, rej) => {
    const box = $('.call-opts', c.el);
    box.innerHTML = opts.map((o, i) => `<button data-i="${i}">${o}</button>`).join('');
    $$('button', box).forEach(b => b.onclick = () => { if (!c.alive) return rej(0); box.innerHTML = ''; callLog(c, 'me', opts[b.dataset.i]); res(+b.dataset.i); });
  });
  const askText = () => new Promise(res => {
    const box = $('.call-opts', c.el);
    box.innerHTML = `<div class="addr"><input placeholder="说出具体地址，如：XX区XX路XX号" maxlength="30"><button>说</button></div><button data-x>我再查一下（挂断）</button>`;
    const inp = $('input', box);
    const go = () => { const v = inp.value.trim(); if (!v) return; box.innerHTML = ''; callLog(c, 'me', esc(v)); res(v); };
    $('.addr button', box).onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
    $('[data-x]', box).onclick = () => { box.innerHTML = ''; res(null); };
    setTimeout(() => inp.focus(), 50);
  });
  try {
    await op('您好，南城 110。请讲。');
    const a = await ask(['有个小孩被锁在冷库里了', '我……我说不清楚']);
    if (a === 1) { await op('您别着急，慢慢说。发生了什么事？'); await ask(['有个小孩被锁在冷库里了']); }
    await op('被锁在冷库里？现在人还在里面吗？具体地址在哪里？');
    for (; ;) {
      const t = await askText();
      if (t === null) { hangup(); return; }
      if (!c.alive) return;
      const s = t.replace(/\s/g, '');
      if (/梧桐里/.test(s) && /17|十七/.test(s)) break;
      S.addrFails++; save();
      if (/梧桐里/.test(s)) await op('梧桐里几号？那条街很长，我们需要准确的门牌号。');
      else if (/老陈|饭店|饭馆|家常菜|餐馆/.test(s)) await op('店名我们记下了，但出警需要具体的门牌地址。');
      else await op('这个地址我们没有查到，您再确认一下？');
      if (S.addrFails >= 2 && !UI.addrHinted) { UI.addrHinted = true; await op('您可以看看店家的营业执照，上面会写经营场所。'); }
    }
    await op('南城区梧桐里 17 号……');
    await op('那家饭店不是被查封一年多了吗？里面怎么会有人？');
    await op('被困的是什么人？叫什么名字？');
    const n = await ask(['陈小满，店主的女儿', '一个小女孩，我不知道名字']);
    if (n === 0) { await op('陈小满……'); await wait(1800); await op('这个孩子……去年就登记过失踪。'); }
    else await op('好，一个小女孩。我记下了。');
    await op('民警五分钟内到。请您保持电话畅通，不要挂断。');
    await wait(2200); if (!c.alive) return;
    callLog(c, 'sys', '—— 通话结束 ——');
    await wait(1600); hangup(true); trueEnding();
  } catch (e) { /* 挂断 */ }
}

/* =========================================================
 * 结局
 * ========================================================= */
async function playSeq(seq, cctv) {
  const E = $('#ending'); E.hidden = false; updateSB();
  E.innerHTML = `<div class="end-img ${cctv ? 'cctv-like' : ''}"></div><button class="end-skip">跳过 ›</button><div class="end-txt"></div>`;
  let skip = false; $('.end-skip', E).onclick = () => { skip = true; E.classList.add('skipping'); };
  const img = $('.end-img', E), txt = $('.end-txt', E); let cur;
  for (const s of seq) {
    if (skip) break;
    if (s.img !== cur) {
      if (cur) { img.classList.remove('in'); await wait(1000); }
      if (s.img) { img.style.backgroundImage = `url(${IMG(s.img)})`; await wait(50); img.classList.add('in'); }
      cur = s.img;
    }
    if (s.fx) await s.fx();
    if (skip) break;
    txt.innerHTML = s.lines.map(l => `<p>${l}</p>`).join('');
    for (const p of $$('p', txt)) { if (skip) break; p.classList.add('in'); await wait(s.speed || 1800); }
    if (skip) break;
    await wait(s.hold || 1600);
    $$('p', txt).forEach(p => p.classList.remove('in')); await wait(1100);
  }
  img.classList.remove('in'); txt.innerHTML = ''; await wait(skip ? 100 : 900);
}
function timeAfter(min) { return fmtT(new Date(Date.now() + min * 60e3)); }
async function trueEnding() {
  if (S.ending) return;
  S.ending = 'A'; S.opts = []; addEnding('A');
  S.chat.push({ who: 'girl', text: '门开了。', t: Date.now() }, { who: 'girl', text: '外面好亮。', t: Date.now() }, { who: 'girl', text: '爸爸来接我了。', t: Date.now() }, { who: 'girl', text: '谢谢你来接我。', t: Date.now() }, { who: 'sys', text: '对方已退出会话', t: Date.now() });
  save(); closeAllSubs(); AU.setHum(0);
  await playSeq([
    { img: null, lines: [`${timeAfter(16)}，梧桐里派出所的民警剪断了`, '老陈家常菜后厨冷库门上的铁链。'] },
    { img: 'freezer_inside', lines: ['冷库已经断电一年多，里面却冷得像刚刚关上门。', '角落里有一个粉色的小书包，', '和一台屏幕还亮着的点餐平板。'] },
    { img: 'freezer_inside', lines: ['平板上停着一张还没提交的订单：', '04 号桌，长寿面 ×1。', '备注：谢谢你来接我。'] },
    { img: 'ending_true', lines: ['三天后，警方在城郊水库打捞起一辆沉没了一年多的面包车。', '驾驶座上的人，是陈国强。'] },
    { img: 'ending_true', lines: ['他没有丢下女儿。', '他只是，没能回来。'], hold: 2400 },
    { img: null, lines: ['小满：门开了。', '小满：外面好亮。', '小满：爸爸来接我了。', `小满：谢谢你${S.name ? '，' + S.name : ''}。`], speed: 1600, hold: 2400, fx: () => { AU.musicBox(.8, .05); } },
  ]);
  applyStage(true); showEndingCard('A');
}
async function badEnding() {
  if (S.ending) return;
  S.ending = 'B'; S.opts = []; S.newReview = true; S.diners = 2; addEnding('B');
  S.chat.push({ who: 'girl', text: '你来了。', t: Date.now() }, { who: 'girl', text: '我们一起吃吧。', t: Date.now() }, { who: 'girl', text: '', img: 'jump_end', t: Date.now() }, { who: 'girl', text: '合照。以后你就一直陪着我啦。', t: Date.now() });
  S.seen.jump_end = true;
  save(); closeAllSubs(); AU.setHum(.18); AU.sting();
  await playSeq([
    { img: null, lines: [`取餐成功${S.name ? '，' + S.name : ''}。`], hold: 1200 },
    { img: 'cam_hall_bad', lines: ['04 号桌 · 用餐人数：2', '祝您用餐愉快。'], fx: () => AU.knock(1) },
    { img: 'cam_hall_bad', lines: ['小满：我们拍张合照吧。', '3', '2', '1'], speed: 950, hold: 300, fx: () => { AU.musicBox(1.1, .05); } },
    { img: null, lines: [], hold: 200, fx: async () => { AU.shutter(); await jump('jump_end', { dur: 1500 }); } },
    { img: 'cam_hall_bad', lines: ['04 号桌的面，终于有人来吃了。', '小满再也不用一个人等了。'] },
    { img: null, lines: ['第二天早上，你的手机停在一个点餐页面。', '屏幕上的时间是 00:13。', '冷得像刚从冰柜里拿出来。'], hold: 2400 },
  ], true);
  AU.setHum(0); applyStage(true); showEndingCard('B');
}
function showEndingCard(which) {
  const E = $('#ending'); E.hidden = false; updateSB();
  const got = getEndings();
  const info = which === 'A'
    ? { en: 'ENDING A', name: '已 出 餐', img: 'ending_true', desc: '订单已完成，感谢您的光临。<br>老陈家常菜 · 本店已永久停业。' }
    : { en: 'ENDING B', name: '同 桌', img: 'jump_end', desc: '04 号桌 · 用餐人数：2<br>小满再也不用一个人等了。' };
  const other = which === 'A' ? 'B' : 'A';
  const tip = got.includes(other) ? '你已解锁全部结局。谢谢你来接她。' : which === 'A' ? '还有一个结局：如果当时，你选择亲自去 04 号桌……' : '提示：有些门，不该由你自己去开。也许，你可以叫人来。';
  E.innerHTML = `<div class="end-img in" style="background-image:url(${IMG(info.img)})"></div>
  <div class="end-card"><div class="en">${info.en}</div><h2>${info.name}</h2><p>${info.desc}</p>
  <p style="color:#777;font-size:12px">已解锁结局 ${got.length}/2 · ${tip}</p>
  <button id="eRe">再玩一次</button><button id="eStay">留在小程序</button></div>`;
  $('#eRe', E).onclick = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };
  $('#eStay', E).onclick = () => { E.hidden = true; E.innerHTML = ''; $('#app').hidden = false; UI.appOpen = true; updateSB(); switchTab('order'); };
}

/* =========================================================
 * 启动
 * ========================================================= */
function boot() {
  bindOrderPage();
  bindCapsule($('#app'));
  showLock();
  setInterval(tick, 1000);
  document.addEventListener('pointerdown', () => { UI.lastAct = Date.now(); }, true);
  document.addEventListener('visibilitychange', () => {
    if (S.ending || S.stage < 1) return;
    if (document.hidden) { UI.hiddenAt = Date.now(); document.title = S.stage >= 3 ? '小满：你不要走' : '小满：你去哪了？'; return; }
    document.title = '老陈家常菜 · 扫码点餐'; UI.lastAct = Date.now();
    if (!UI.appOpen || Date.now() - (UI.hiddenAt || Date.now()) < 4000 || S.leftStage === S.stage) return;
    S.leftStage = S.stage; save();
    if (S.stage >= 3 && !S.seen.behind) behindScare();
    else queueSay([`${nm()}你刚刚去哪了？`, '不要留我一个人。']);
  });
  ['jump_cctv', 'jump_photo', 'jump_vc', 'jump_end', 'vc_dark', 'photo_freezer', 'photo_behind', 'cam_hall_3', 'cam_kitchen_2', 'cam_hall_2', 'cam_freezer_2', 'cam_hall_bad', 'freezer_inside', 'ending_true', 'storefront_night', 'avatar_girl',
    'dish_hongshaorou_bad', 'dish_fanqie_bad', 'dish_mian_bad', 'dish_xueli_bad'].forEach(n => { const i = new Image(); i.src = IMG(n); });
  console.log('%c小满：你能看到我吗？', 'color:#c0392b;font-size:15px;font-weight:bold');
  console.log('%c（她不在大堂。）', 'color:#888');
}
boot();
