import React, { useState, useEffect, useMemo, useRef, createContext, useContext } from 'https://esm.sh/react@18.3.1';
import { createRoot } from 'https://esm.sh/react-dom@18.3.1/client';
import htm from 'https://esm.sh/htm@3.1.1';
import { CASES, NEW_FAN_TIPS, ICEBREAKERS } from './data.js';

const html = htm.bind(React.createElement);

/* ----------------------------- Routing (hash) ----------------------------- */

function parseHash() {
  const h = (window.location.hash || '#/').replace(/^#/, '');
  const [path, query] = h.split('?');
  const params = new URLSearchParams(query || '');
  return { path: path || '/', params };
}

function navigate(path, params = null) {
  const cur = parseHash();
  const merged = new URLSearchParams(cur.params);
  if (params) {
    Object.entries(params).forEach(([k, v]) => merged.set(k, v));
  }
  const qs = merged.toString();
  window.location.hash = '#' + path + (qs ? '?' + qs : '');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setCaseParam(caseId) {
  const cur = parseHash();
  const merged = new URLSearchParams(cur.params);
  merged.set('case', caseId);
  window.location.hash = '#' + cur.path + '?' + merged.toString();
}

/* ----------------------------- App Context ------------------------------- */

const AppContext = createContext(null);

function AppProvider({ children }) {
  const [route, setRoute] = useState(parseHash());
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) {
      window.location.hash = '#/?case=A';
    }
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const caseId = route.params.get('case') || 'A';
  const data = CASES[caseId] || CASES.A;

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => setToast(null), 1700);
  };

  const value = { route, caseId, data, showToast };
  return html`<${AppContext.Provider} value=${value}>${children}${toast && html`<div class="toast"><div class="toast-card">${toast}</div></div>`}<//>`;
}

const useApp = () => useContext(AppContext);

/* ------------------------------ UI Building Blocks ------------------------ */

function Ball({ size = 18, spinning = false }) {
  // Simple inlined SVG soccer ball
  return html`
    <svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"
         class=${spinning ? 'ball-spin' : ''} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#FFFBF5" stroke="#1A1410" stroke-width="1.2"/>
      <path d="M12 4l3 2.3-1.2 3.5h-3.6L9 6.3 12 4zM5 11l2.6-1 2 2.6-1.4 3-2.7-.2L4.4 13 5 11zm14 0l-.6 2-.9 2.4-2.7.2-1.4-3 2-2.6L19 11zm-6.7 6.4l1.4 1.6-1.7 1.9-1.7-1.9 1.4-1.6h.6z"
            fill="#0B0E14"/>
    </svg>`;
}

function Logo() {
  return html`
    <div class="flex items-center gap-2">
      <span class="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-gradient-to-br from-xhs-red to-xhs-redDark shadow-glow">
        <${Ball} size=${16} />
      </span>
      <div class="leading-tight">
        <div class="text-[15px] font-semibold tracking-tight text-white">Matchday <span class="text-xhs-red">Copilot</span></div>
        <div class="text-[10px] uppercase tracking-[0.18em] text-white/40">AI 比赛夜助手</div>
      </div>
    </div>`;
}

function Stepper({ current }) {
  const steps = [
    { n: 1, label: 'Setup', path: '/setup' },
    { n: 2, label: 'Plan', path: '/plan' },
    { n: 3, label: 'Organize', path: '/organize' },
    { n: 4, label: 'Post-match', path: '/postmatch' },
  ];
  return html`
    <div class="hidden md:flex items-center gap-1.5">
      ${steps.map((s, i) => html`
        <button onClick=${() => navigate(s.path)}
          class=${`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors ${current === s.n ? 'bg-white/10' : 'hover:bg-white/5'}`}>
          <span class=${`step-dot ${current === s.n ? 'bg-xhs-red text-white' : 'bg-white/10 text-white/60'}`}>${s.n}</span>
          <span class=${`step-label ${current === s.n ? 'on' : ''}`}>${s.label}</span>
        </button>
        ${i < steps.length - 1 && html`<span class="text-white/20 px-0.5">→</span>`}
      `)}
    </div>`;
}

function CaseDropdown() {
  const { caseId } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const onDoc = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);
  const labels = {
    A: '用例 A · 北伦敦德比',
    B: '用例 B · 曼利焦点战',
    C: '用例 C · 欧冠决赛',
  };
  return html`
    <div class="dropdown" ref=${ref}>
      <button class="btn-ghost rounded-lg px-3 py-1.5 text-[13px] flex items-center gap-2"
              onClick=${() => setOpen(!open)}>
        <span class="text-white/60">切换用例</span>
        <span class="text-white font-medium">${labels[caseId]}</span>
        <span class="text-white/40 text-xs">▾</span>
      </button>
      ${open && html`
        <div class="dropdown-menu">
          ${['A','B','C'].map(k => html`
            <div class=${`dropdown-item ${caseId===k?'on':''}`}
                 onClick=${() => { setCaseParam(k); setOpen(false); }}>
              ${labels[k]}
            </div>`)}
        </div>`}
    </div>`;
}

function Nav({ step }) {
  return html`
    <header class="sticky top-0 z-40 backdrop-blur-xl bg-pitch-900/70 border-b border-white/5">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <button onClick=${() => navigate('/')} class="flex items-center gap-2">
          <${Logo} />
        </button>
        <${Stepper} current=${step} />
        <${CaseDropdown} />
      </div>
    </header>`;
}

function ChipTag({ children, tone = 'default', pulse = false }) {
  const map = { default: 'chip', red: 'chip chip-red', green: 'chip chip-green', gold: 'chip chip-gold', blue: 'chip chip-blue' };
  return html`<span class=${`${map[tone]} ${pulse ? 'chip-pulse':''}`}>${children}</span>`;
}

function SelChip({ children, active, onClick }) {
  return html`<button class=${`selchip ${active ? 'on' : ''}`} onClick=${onClick}>${children}</button>`;
}

/* ---------------------------- AI Loading Overlay -------------------------- */

const AI_LINES = [
  '正在阅读 138 条小红书笔记...',
  '提取氛围标签...',
  '匹配你的城市与立场...',
  '评估主队浓度、单人友好度...',
  '生成你的比赛夜方案...',
];

function AILoading({ visible, onDone, ms = 1300, lines = AI_LINES }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!visible) return;
    setI(0);
    const step = ms / lines.length;
    const ids = lines.map((_, idx) => setTimeout(() => setI(idx + 1), step * (idx + 1)));
    const done = setTimeout(() => onDone && onDone(), ms);
    return () => { ids.forEach(clearTimeout); clearTimeout(done); };
  }, [visible]);
  if (!visible) return null;
  return html`
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md">
      <div class="glass-strong rounded-3xl px-8 py-8 max-w-sm w-[90%] text-center">
        <div class="mx-auto mb-4 w-14 h-14 rounded-full bg-gradient-to-br from-xhs-red to-xhs-redDark shadow-glow flex items-center justify-center">
          <${Ball} size=${30} spinning=${true} />
        </div>
        <div class="text-white font-semibold mb-1">AI 正在为你规划这场球</div>
        <div class="text-white/50 text-xs mb-5">综合分析小红书笔记 / 评论 / 你的偏好</div>
        <div class="space-y-1.5">
          ${lines.map((l, idx) => html`
            <div class=${`text-[13px] transition-all duration-300 ${idx < i ? 'text-white/90' : idx === i ? 'text-xhs-red font-medium' : 'text-white/25'}`}>
              ${idx < i ? '✓ ' : idx === i ? '◐ ' : '○ '}${l}
            </div>`)}
        </div>
      </div>
    </div>`;
}

/* ---------------------------- Page: Home ---------------------------- */

function HomePage() {
  const { caseId, data } = useApp();
  const cards = [
    { icon: '🎯', title: '智能找局', body: 'AI 综合 138+ 篇小红书笔记和评论，从你的城市挑出真正适合今晚的 3 家。', color: 'red' },
    { icon: '🤝', title: '一键组局', body: '招募帖、欢迎语、群规、赛前投票一次生成。从一个人到一桌人。', color: 'gold' },
    { icon: '✨', title: '赛后笔记', body: '主队 / 中立 / 生活方式，三种风格 30 秒生成笔记，直接发小红书。', color: 'green' },
  ];
  return html`
    <div>
      <${Nav} step=${0} />
      <section class="relative overflow-hidden grass-stripes">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-20">
          <div class="grid lg:grid-cols-12 gap-10 items-start">
            <div class="lg:col-span-7">
              <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[12px] text-white/70 mb-6">
                <span class="w-1.5 h-1.5 rounded-full bg-xhs-red animate-pulse-soft"></span>
                AI 比赛夜助手 · 内测 v0.3
              </div>
              <h1 class="font-semibold leading-[1.05] tracking-tight">
                <div class="text-5xl sm:text-6xl lg:text-7xl text-white">不只是看球</div>
                <div class="text-5xl sm:text-6xl lg:text-7xl bg-gradient-to-r from-xhs-red via-xhs-redSoft to-orange-300 bg-clip-text text-transparent mt-1">而是过好一场比赛夜</div>
              </h1>
              <p class="text-white/70 mt-6 text-lg leading-relaxed max-w-2xl">
                面向小红书的 AI 比赛夜助手——帮你决定今晚这场球
                <span class="text-white">去哪看、跟谁看、适不适合自己、赛后怎么发</span>。
              </p>
              <div class="mt-8 flex flex-wrap items-center gap-3">
                <button class="btn-primary rounded-2xl px-6 py-3.5 text-[15px]" onClick=${() => navigate('/setup')}>
                  开始规划今晚这场球 →
                </button>
                <button class="btn-ghost rounded-2xl px-5 py-3.5 text-[14px]" onClick=${() => navigate('/plan')}>
                  直接看示例方案
                </button>
              </div>
              <div class="mt-8 text-[12px] text-white/45 flex items-center gap-3">
                <span>当前预设：</span>
                <span class="chip chip-red">${data.match.tag} · ${data.user.city}</span>
                <span>· 顶栏可切换三种用例</span>
              </div>
            </div>

            <div class="lg:col-span-5">
              <div class="glass-strong rounded-3xl p-5 shadow-card relative">
                <div class="absolute -top-3 -left-3 chip chip-red flex items-center gap-1.5">
                  <span class="w-1.5 h-1.5 rounded-full bg-xhs-red animate-pulse-soft"></span>
                  AI 实时输出
                </div>
                <div class="flex items-center gap-2 mb-3">
                  <${Ball} size=${20} />
                  <div class="text-white text-sm font-semibold">今晚为你筛了 3 个最值得去的局</div>
                </div>
                <div class="text-[12px] text-white/55 mb-4">
                  基于 138 条笔记 / 412 条评论，匹配 <span class="text-white">${data.user.city} · ${data.user.companions}</span>
                </div>
                ${data.venues.slice(0, 3).map((v, i) => html`
                  <div class="flex items-center justify-between py-3 border-t border-white/8">
                    <div>
                      <div class="text-white text-[14px] font-medium">${v.name}</div>
                      <div class="text-white/45 text-[12px]">${v.area} · ${v.price}</div>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="chip chip-red text-[11px]">匹配 ${v.match}</span>
                      ${i === 0 && html`<span class="chip chip-gold text-[11px]">🏆 最值得</span>`}
                    </div>
                  </div>`)}
                <button class="mt-4 w-full btn-primary rounded-xl py-2.5 text-[13px]" onClick=${() => navigate('/plan')}>
                  看完整方案 →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div class="grid md:grid-cols-3 gap-4">
          ${cards.map((c, i) => html`
            <div class="glass rounded-2xl p-6 shadow-card animate-fade-up" style=${{ animationDelay: `${i * 80}ms` }}>
              <div class="text-3xl">${c.icon}</div>
              <div class="mt-3 text-white font-semibold text-[17px]">${c.title}</div>
              <div class="mt-1 text-white/65 text-[13px] leading-relaxed">${c.body}</div>
            </div>`)}
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div class="glass rounded-3xl p-6 sm:p-8 shadow-card">
          <div class="text-white/55 text-[12px] uppercase tracking-widest mb-3">为什么不是另一个懂球帝</div>
          <div class="grid sm:grid-cols-2 gap-4">
            <div class="rounded-2xl bg-white/[0.03] border border-white/8 p-5">
              <div class="text-white/50 text-[12px] mb-2">懂球帝 · 球迷资讯产品</div>
              <div class="text-white font-medium text-[15px]">回答："比赛发生了什么"</div>
              <ul class="mt-3 text-white/55 text-[13px] space-y-1.5">
                <li>· 比分、数据、新闻、转会</li>
                <li>· 视角偏专业球迷</li>
                <li>· 看完球后再看</li>
              </ul>
            </div>
            <div class="rounded-2xl bg-gradient-to-br from-xhs-red/15 to-xhs-red/5 border border-xhs-red/30 p-5">
              <div class="text-xhs-redSoft text-[12px] mb-2">Matchday Copilot · 比赛夜助手</div>
              <div class="text-white font-medium text-[15px]">回答："今晚我该怎么过这场球"</div>
              <ul class="mt-3 text-white/75 text-[13px] space-y-1.5">
                <li>· 去哪看、跟谁看、合不合适</li>
                <li>· 视角偏生活方式 + 小红书</li>
                <li>· 比赛开始前用，结束后再用一次</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div class="text-white/50 text-[12px] uppercase tracking-widest mb-3">产品场景</div>
        <div class="flex flex-wrap gap-2 scroll-tape">
          ${['⚽ 北伦敦德比 · 上海一个人','🔥 曼利大战 · 北京带朋友','🏆 欧冠决赛 · 广州通宵','🇪🇸 国家德比 · 深圳','🇮🇹 米兰德比 · 杭州','🇩🇪 德甲鲁尔区德比','🇫🇷 巴黎德比 · 成都','🌍 世界杯小组赛 · 广州'].map(t => html`
            <span class="chip text-[12px]">${t}</span>
          `)}
        </div>
      </section>

      <footer class="max-w-7xl mx-auto px-4 sm:px-6 py-8 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-[12px] text-white/40">
        <div class="flex items-center gap-2">
          <${Ball} size=${14} />
          <span>Matchday Copilot · 比赛夜，过得比比赛本身更值得</span>
        </div>
        <div>© 2025 · 仅作为 Demo 展示，所有内容均为示例</div>
      </footer>
    </div>`;
}

/* ---------------------------- Page: Setup ---------------------------- */

const VIBES = ['热闹', '安静', '女生友好', '单人友好', '新手友好', '能通宵'];
const BUDGET_LABELS = ['≤100', '100-200', '200+'];
const COMPANIONS = ['一个人', '带不懂球的朋友', '有现成朋友局'];
const STANCES = ['主队铁粉', '客队铁粉', '中立'];
const MATCHES = ['阿森纳 vs 热刺', '曼联 vs 利物浦', '欧冠决赛'];
const CITIES = ['上海', '北京', '广州'];

function SetupPage() {
  const { data, caseId } = useApp();
  const [form, setForm] = useState({
    city: data.user.city,
    match: data.match.label,
    stance: data.user.stance,
    vibes: [...data.user.vibes],
    budgetIdx: data.user.budgetIdx,
    companions: data.user.companions,
  });
  const [loading, setLoading] = useState(false);

  // re-sync when case changes
  useEffect(() => {
    setForm({
      city: data.user.city,
      match: data.match.label,
      stance: data.user.stance,
      vibes: [...data.user.vibes],
      budgetIdx: data.user.budgetIdx,
      companions: data.user.companions,
    });
  }, [caseId]);

  const toggleVibe = (v) => setForm(f => ({
    ...f,
    vibes: f.vibes.includes(v) ? f.vibes.filter(x => x !== v) : [...f.vibes, v]
  }));

  const submit = () => {
    setLoading(true);
    setTimeout(() => navigate('/plan'), 1300);
  };

  return html`
    <div>
      <${Nav} step=${1} />
      <${AILoading} visible=${loading} onDone=${() => {}} />
      <section class="max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-16">
        <div class="mb-8">
          <div class="text-[12px] text-white/50 uppercase tracking-widest mb-2">Step 1 · 告诉 Copilot 你今晚的需求</div>
          <h1 class="text-3xl sm:text-4xl font-semibold tracking-tight text-white">今晚这场球，<span class="text-xhs-red">你想怎么过</span>？</h1>
          <p class="text-white/55 mt-2 text-[14px]">已根据「${CASES[caseId].label}」自动预填，直接点击底部按钮即可让 AI 规划。</p>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div class="field-card">
            <div class="field-label">📍 你在哪个城市？</div>
            <div class="flex flex-wrap gap-2">
              ${CITIES.map(c => html`<${SelChip} active=${form.city===c} onClick=${() => setForm(f=>({...f, city:c}))}>${c}<//>`)}
            </div>
          </div>
          <div class="field-card">
            <div class="field-label">⚽ 今晚哪场比赛？</div>
            <div class="flex flex-wrap gap-2">
              ${MATCHES.map(m => html`<${SelChip} active=${form.match===m} onClick=${() => setForm(f=>({...f, match:m}))}>${m}<//>`)}
            </div>
          </div>
          <div class="field-card">
            <div class="field-label">🎯 你的立场</div>
            <div class="flex flex-wrap gap-2">
              ${STANCES.map(s => html`<${SelChip} active=${form.stance===s} onClick=${() => setForm(f=>({...f, stance:s}))}>${s}<//>`)}
            </div>
          </div>
          <div class="field-card">
            <div class="field-label">👯 同行</div>
            <div class="flex flex-wrap gap-2">
              ${COMPANIONS.map(c => html`<${SelChip} active=${form.companions===c} onClick=${() => setForm(f=>({...f, companions:c}))}>${c}<//>`)}
            </div>
          </div>
          <div class="field-card sm:col-span-2">
            <div class="field-label">✨ 你想要的氛围（多选）</div>
            <div class="flex flex-wrap gap-2">
              ${VIBES.map(v => html`<${SelChip} active=${form.vibes.includes(v)} onClick=${() => toggleVibe(v)}>${v}<//>`)}
            </div>
          </div>
          <div class="field-card sm:col-span-2">
            <div class="field-label flex items-center justify-between">
              <span>💸 预算</span>
              <span class="text-white text-[13px] font-medium">人均 ${BUDGET_LABELS[form.budgetIdx]} 元</span>
            </div>
            <input type="range" min="0" max="2" step="1" value=${form.budgetIdx}
                   onInput=${e => setForm(f=>({...f, budgetIdx: parseInt(e.target.value)}))}
                   class="w-full" />
            <div class="flex justify-between text-[11px] text-white/40 mt-1.5 px-1">
              <span>${BUDGET_LABELS[0]}</span><span>${BUDGET_LABELS[1]}</span><span>${BUDGET_LABELS[2]}</span>
            </div>
          </div>
        </div>

        <div class="mt-8 flex items-center justify-between flex-wrap gap-3">
          <div class="text-[12px] text-white/45">已读取 你的 ${form.vibes.length} 个氛围偏好 · ${form.companions} · 预算 ${BUDGET_LABELS[form.budgetIdx]}</div>
          <button class="btn-primary rounded-2xl px-6 py-3.5 text-[15px]" onClick=${submit}>
            让 AI 为我规划这场球 →
          </button>
        </div>
      </section>
    </div>`;
}

/* ---------------------------- Page: Plan ---------------------------- */

function VenueCard({ v, idx }) {
  const { showToast } = useApp();
  return html`
    <div class="cream-card rounded-3xl p-5 sm:p-6 shadow-card animate-fade-up relative"
         style=${{ animationDelay: `${idx * 100}ms` }}>
      ${idx === 0 && html`
        <div class="absolute -top-3 left-5 chip chip-red text-[11px] font-medium">🏆 AI 最推荐</div>`}
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="text-[#1A1410] text-xl font-semibold tracking-tight">${v.name}</div>
          <div class="text-[#7A6A5A] text-[13px] mt-0.5">${v.area} · ${v.price}</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] text-[#9F8B73] uppercase tracking-widest">AI 匹配度</div>
          <div class="text-[28px] font-semibold text-xhs-red leading-none tabular-nums">${v.match}</div>
        </div>
      </div>

      <div class="flex flex-wrap gap-1.5 mt-4">
        ${v.tags.slice(0, 4).map(t => html`
          <span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] bg-[#FFE6E9] text-[#B11F36] border border-[#FFD0D6]">${t}</span>`)}
      </div>

      <div class="quote-block mt-4 text-[13px] leading-relaxed" style=${{color:'#403027', background:'#FFEDEF', borderLeftColor:'#FF2442'}}>
        "${v.quote}"
        <div class="text-[10px] mt-1 text-[#9F8B73] uppercase tracking-widest not-italic">AI 摘自 17 条小红书评论</div>
      </div>

      <div class="mt-4">
        <div class="text-[12px] text-[#9F8B73] uppercase tracking-widest mb-1.5">推荐理由</div>
        <ul class="text-[13.5px] text-[#332720] space-y-1.5 leading-relaxed">
          ${v.reasons.map(r => html`<li class="flex gap-2"><span class="text-xhs-red mt-1">•</span><span>${r}</span></li>`)}
        </ul>
      </div>

      <div class="mt-4 grid sm:grid-cols-2 gap-2">
        <div class="rounded-xl bg-[#FFF1D6] border border-[#FFE2A8] p-3">
          <div class="text-[11px] text-[#9B6914] uppercase tracking-widest mb-1">⚠️ 避坑提醒</div>
          <div class="text-[12.5px] text-[#5A3F0B] leading-snug">${v.warning}</div>
        </div>
        <div class="rounded-xl bg-[#E8F4EA] border border-[#C5E2C9] p-3">
          <div class="text-[11px] text-[#2E6B36] uppercase tracking-widest mb-1">🍜 续摊建议</div>
          <div class="text-[12.5px] text-[#1F4624] leading-snug">${v.afterparty}</div>
        </div>
      </div>

      <div class="mt-5 flex items-center gap-2">
        <button class="btn-primary rounded-xl px-4 py-2.5 text-[13px] flex-1" onClick=${() => navigate('/organize')}>
          就选这家，帮我组局 →
        </button>
        <button class="rounded-xl px-4 py-2.5 text-[13px] border border-[#E2D7C7] text-[#5A4736] hover:bg-[#FFEFE0]" onClick=${() => showToast('已保存到「我的比赛夜」📌')}>
          保存
        </button>
      </div>
    </div>`;
}

function AISignalsPanel() {
  const { data } = useApp();
  const [open, setOpen] = useState(true);
  return html`
    <div class="glass rounded-2xl p-5 shadow-card">
      <button class="w-full flex items-center justify-between" onClick=${() => setOpen(!open)}>
        <div class="flex items-center gap-2">
          <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-xhs-red to-xhs-redDark flex items-center justify-center">
            <span class="text-white text-[12px]">AI</span>
          </div>
          <div class="text-left">
            <div class="text-white text-[14px] font-semibold">AI 决策依据</div>
            <div class="text-white/45 text-[11px]">怎么帮你决定这 3 家</div>
          </div>
        </div>
        <span class="text-white/40 text-sm">${open ? '▾' : '▸'}</span>
      </button>
      ${open && html`
        <div class="mt-4 space-y-2.5">
          <div class="flex items-center justify-between text-[12.5px] text-white/70 border-b border-white/8 pb-2">
            <span>已读取笔记</span>
            <span class="tabular-nums text-white">${data.aiSignals.notes} 条</span>
          </div>
          <div class="flex items-center justify-between text-[12.5px] text-white/70 border-b border-white/8 pb-2">
            <span>已读取评论</span>
            <span class="tabular-nums text-white">${data.aiSignals.comments} 条</span>
          </div>
          ${data.aiSignals.bullets.map(([k, v, tone]) => html`
            <div class="flex items-center justify-between text-[12.5px] text-white/70">
              <span>${k}</span>
              <${ChipTag} tone=${tone}>${v}<//>
            </div>`)}
          <div class="mt-3 rounded-xl bg-white/5 border border-white/10 p-3">
            <div class="text-[11px] text-white/45 uppercase tracking-widest mb-1">AI 总结</div>
            <div class="text-[12.5px] text-white/80 leading-relaxed">综合「氛围匹配 + 同行类型 + 价格 + 距离地铁」四维评分，把 ${data.venues.map(v=>v.name).join(' / ')} 推到了前三。</div>
          </div>
        </div>`}
    </div>`;
}

function PlanPage() {
  const { data, caseId } = useApp();
  return html`
    <div>
      <${Nav} step=${2} />
      <section class="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-16">
        <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div class="text-[12px] text-white/50 uppercase tracking-widest mb-2">Step 2 · 推荐方案</div>
            <h1 class="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              基于你今晚的偏好，我帮你筛了 <span class="text-xhs-red">3 个最值得去的局</span>
            </h1>
            <p class="text-white/55 mt-2 text-[14px]">
              ${data.match.tag} · ${data.match.time} · ${data.user.city} · ${data.user.companions} · 预算 ${BUDGET_LABELS[data.user.budgetIdx]}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${data.user.vibes.map(v => html`<${ChipTag} tone="red">${v}<//>`)}
          </div>
        </div>

        ${data.friendMode && html`
          <div class="mb-6 rounded-2xl border border-yellow-400/30 bg-gradient-to-r from-yellow-400/10 to-amber-300/5 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="text-2xl">✨</div>
              <div>
                <div class="text-amber-100 font-medium">已为你切换到「带朋友模式」</div>
                <div class="text-amber-100/70 text-[12.5px]">推荐更适合新手同行的场地，菜品出片、可聊天、不"轰炸"</div>
              </div>
            </div>
            <button class="btn-ghost rounded-xl px-4 py-2 text-[13px]" onClick=${() => navigate('/friend-mode')}>
              看普通模式对比 →
            </button>
          </div>`}

        <div class="grid lg:grid-cols-12 gap-5">
          <div class="lg:col-span-8 grid sm:grid-cols-2 lg:grid-cols-1 gap-4">
            ${data.venues.map((v, i) => html`<${VenueCard} v=${v} idx=${i} key=${v.name + caseId} />`)}
          </div>
          <div class="lg:col-span-4">
            <div class="sticky top-[88px] space-y-4">
              <${AISignalsPanel} />
              <div class="glass rounded-2xl p-5 shadow-card">
                <div class="text-white/55 text-[11px] uppercase tracking-widest mb-2">下一步</div>
                <div class="text-white font-medium text-[15px]">选定一家了？</div>
                <div class="text-white/55 text-[13px] mt-1 leading-relaxed">AI 可以帮你把局攒起来：招募帖、欢迎语、群规、赛前投票一次出。</div>
                <button class="mt-3 w-full btn-primary rounded-xl py-2.5 text-[13.5px]" onClick=${() => navigate('/organize')}>
                  一键组局 →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>`;
}

/* ---------------------------- Page: Organize ---------------------------- */

function CopyableCard({ title, subtitle, children, content, onRegen }) {
  const { showToast } = useApp();
  const copy = () => {
    navigator.clipboard?.writeText(content || '').catch(() => {});
    showToast('已复制到剪贴板 📋');
  };
  return html`
    <div class="glass-strong rounded-2xl p-5 sm:p-6 shadow-card">
      <div class="flex items-start justify-between gap-3 mb-3">
        <div>
          <div class="text-white font-semibold text-[16px]">${title}</div>
          ${subtitle && html`<div class="text-white/45 text-[12px] mt-0.5">${subtitle}</div>`}
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button class="btn-ghost rounded-lg px-3 py-1.5 text-[12px]" onClick=${onRegen}>↻ 重新生成</button>
          <button class="btn-primary rounded-lg px-3 py-1.5 text-[12px]" onClick=${copy}>复制</button>
        </div>
      </div>
      ${children}
    </div>`;
}

function OrganizePage() {
  const { data, showToast } = useApp();
  const o = data.organize;
  const [variant, setVariant] = useState(0);
  const bumpVariant = () => { setVariant(v => v + 1); showToast('已为你重新生成一版 ✨'); };

  return html`
    <div>
      <${Nav} step=${3} />
      <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16">
        <div class="mb-8">
          <div class="text-[12px] text-white/50 uppercase tracking-widest mb-2">Step 3 · 一键组局</div>
          <h1 class="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
            一键组局，<span class="text-xhs-red">AI 帮你把局攒起来</span>
          </h1>
          <p class="text-white/55 mt-2 text-[14px]">招募帖、群欢迎语、群规、赛前投票，全部按今晚的氛围生成。</p>
        </div>

        <div class="grid lg:grid-cols-12 gap-5">
          <div class="lg:col-span-7 space-y-5">
            <${CopyableCard}
              title="小红书招募帖"
              subtitle="标题 + 正文，可直接复制发布"
              content=${o.xhs.title + '\n\n' + o.xhs.body}
              onRegen=${bumpVariant}
            >
              <div class="rounded-xl bg-white/5 border border-white/10 p-4">
                <div class="text-white font-semibold text-[15px] leading-snug">${o.xhs.title}</div>
                <div class="mt-3 text-white/80 text-[13.5px] whitespace-pre-line leading-relaxed">${o.xhs.body}</div>
              </div>
            <//>

            <${CopyableCard}
              title="群聊欢迎语"
              subtitle="新人进群第一条 · 亲切但有规则感"
              content=${o.welcome}
              onRegen=${bumpVariant}
            >
              <div class="rounded-xl bg-white/5 border border-white/10 p-4 text-white/85 text-[13.5px] whitespace-pre-line leading-relaxed">
                ${o.welcome}
              </div>
            <//>

            <${CopyableCard}
              title="组局规则卡"
              subtitle="AA / 迟到 / 拍照 / 新手友好度 / 几点到 / 着装"
              content=${o.rules.map(([k,v]) => `${k}：${v}`).join('\n')}
              onRegen=${bumpVariant}
            >
              <div class="grid sm:grid-cols-2 gap-2">
                ${o.rules.map(([k, v]) => html`
                  <div class="rounded-xl bg-white/5 border border-white/10 p-3">
                    <div class="text-white text-[13px] font-medium">${k}</div>
                    <div class="text-white/65 text-[12.5px] mt-0.5 leading-snug">${v}</div>
                  </div>`)}
              </div>
            <//>
          </div>

          <div class="lg:col-span-5">
            <div class="sticky top-[88px] space-y-5">
              <div class="glass-strong rounded-2xl p-5 shadow-card">
                <div class="text-white font-semibold text-[16px] mb-1">${o.poll.title}</div>
                <div class="text-white/45 text-[12px] mb-4">开赛前 10 分钟群内丢，氛围 +50%</div>
                <div class="space-y-4">
                  ${o.poll.items.map((p, i) => html`
                    <div>
                      <div class="text-white/85 text-[13px] font-medium mb-2">Q${i+1}. ${p.q}</div>
                      <div class="space-y-1.5">
                        ${p.opts.map((opt, j) => {
                          const pct = [42, 28, 18, 12][j] || 10;
                          return html`
                            <div class="relative rounded-lg overflow-hidden border border-white/10">
                              <div class="absolute inset-y-0 left-0 bg-xhs-red/25" style=${{width: pct + '%'}}></div>
                              <div class="relative flex items-center justify-between px-3 py-2 text-[12.5px]">
                                <span class="text-white/85">${opt}</span>
                                <span class="text-white/55 tabular-nums">${pct}%</span>
                              </div>
                            </div>`;
                        })}
                      </div>
                    </div>`)}
                </div>
              </div>
              <div class="glass rounded-2xl p-5 shadow-card">
                <div class="text-white/55 text-[11px] uppercase tracking-widest mb-2">下一步</div>
                <div class="text-white font-medium text-[15px]">看完球了？</div>
                <div class="text-white/55 text-[13px] mt-1 leading-relaxed">AI 帮你 30 秒生成 3 种风格的小红书赛后笔记，主队/中立/生活方式自己挑。</div>
                <button class="mt-3 w-full btn-primary rounded-xl py-2.5 text-[13.5px]" onClick=${() => navigate('/postmatch')}>
                  生成赛后笔记 →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>`;
}

/* ---------------------------- Page: Postmatch ---------------------------- */

function PostmatchPage() {
  const { data, showToast } = useApp();
  const p = data.post;
  const [tab, setTab] = useState('home');
  const [alt, setAlt] = useState(false);

  const tabs = [
    { id: 'home', label: '主队视角', icon: '🔥', desc: '热血、情绪饱满' },
    { id: 'neutral', label: '中立吐槽', icon: '🎭', desc: '幽默、有梗' },
    { id: 'lifestyle', label: '生活方式', icon: '✨', desc: '小红书最佳' },
  ];

  const t = p[tab];
  const title = t.title;
  const body = alt ? t.altBody : t.body;

  const copyAll = () => {
    navigator.clipboard?.writeText(title + '\n\n' + body).catch(() => {});
    showToast('已复制全文，去发小红书 ✨');
  };
  const swap = () => { setAlt(a => !a); showToast('已为你换一版 ↻'); };

  return html`
    <div>
      <${Nav} step=${4} />
      <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16">
        <div class="mb-8">
          <div class="text-[12px] text-white/50 uppercase tracking-widest mb-2">Step 4 · 赛后笔记</div>
          <h1 class="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
            这局值不值？<span class="text-xhs-red">AI 帮你 30 秒发出去</span>
          </h1>
          <p class="text-white/55 mt-2 text-[14px]">三种风格随便切，每种还有两版备选，挑你最像自己的一版。</p>
        </div>

        <div class="flex flex-wrap items-center gap-2 mb-5">
          ${tabs.map(x => html`
            <button class=${`tabbtn ${tab===x.id?'on':''}`} onClick=${() => { setTab(x.id); setAlt(false); }}>
              <span class="mr-1">${x.icon}</span> ${x.label}
              <span class="text-[11px] text-white/40 ml-1">· ${x.desc}</span>
            </button>`)}
        </div>

        <div class="grid lg:grid-cols-12 gap-5">
          <div class="lg:col-span-8">
            <div class="cream-card rounded-3xl p-6 shadow-card relative">
              <div class="absolute -top-3 left-5 chip chip-red text-[11px]">📝 小红书笔记预览</div>
              <div class="flex items-center gap-2 mb-3 text-[#9F8B73] text-[12px]">
                <div class="w-7 h-7 rounded-full bg-gradient-to-br from-xhs-red to-xhs-redDark flex items-center justify-center text-white text-[11px]">你</div>
                <div>刚刚 · ${data.user.city}</div>
              </div>
              <h2 class="text-[#1A1410] text-[20px] sm:text-[22px] font-semibold leading-snug">${title}</h2>
              <div class="mt-4 text-[#33271F] text-[14.5px] leading-[1.85] whitespace-pre-line">${body}</div>
              <div class="mt-5 flex items-center gap-2">
                <button class="btn-primary rounded-xl px-4 py-2.5 text-[13px]" onClick=${copyAll}>复制全文</button>
                <button class="rounded-xl px-4 py-2.5 text-[13px] border border-[#E2D7C7] text-[#5A4736] hover:bg-[#FFEFE0]" onClick=${swap}>
                  换一版 ${alt ? '(B)' : '(A)'}
                </button>
                <span class="text-[12px] text-[#9F8B73]">· AI 已学习你近 30 天 12 条发文风格</span>
              </div>
            </div>
          </div>

          <div class="lg:col-span-4 space-y-4">
            <div class="glass rounded-2xl p-5 shadow-card">
              <div class="text-white/55 text-[11px] uppercase tracking-widest mb-2">还可以一键生成</div>
              <div class="space-y-3">
                <${MiniGenCard} label="朋友圈短文案" body=${p.moments} />
                <${MiniGenCard} label="群聊复盘语" body=${p.group} />
                <${MiniGenCard} label="评论区互动话术" body=${p.reply} />
              </div>
            </div>
            <div class="glass rounded-2xl p-5 shadow-card">
              <div class="text-white/55 text-[11px] uppercase tracking-widest mb-2">下一场</div>
              <div class="text-white font-medium text-[15px]">还要规划下一场吗？</div>
              <div class="text-white/55 text-[13px] mt-1">把今晚的偏好留下，下次同样的需求一秒触发。</div>
              <button class="mt-3 w-full btn-primary rounded-xl py-2.5 text-[13.5px]" onClick=${() => navigate('/')}>
                再规划下一场 →
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>`;
}

function MiniGenCard({ label, body }) {
  const { showToast } = useApp();
  const copy = () => { navigator.clipboard?.writeText(body).catch(()=>{}); showToast('已复制 📋'); };
  return html`
    <div class="rounded-xl bg-white/5 border border-white/10 p-3">
      <div class="flex items-center justify-between mb-1">
        <div class="text-white/80 text-[12.5px] font-medium">${label}</div>
        <button class="text-xhs-redSoft text-[11px] hover:text-xhs-red" onClick=${copy}>复制</button>
      </div>
      <div class="text-white/65 text-[12.5px] leading-relaxed">${body}</div>
    </div>`;
}

/* ---------------------------- Page: Friend Mode ---------------------------- */

function FriendModePage() {
  // We force Case B context for this page to show real comparison
  const { caseId, showToast } = useApp();
  // If not on case B, render comparison using Case B data anyway.
  const data = CASES.B;

  return html`
    <div>
      <${Nav} step=${2} />
      <section class="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-16">
        <div class="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div class="text-[12px] text-white/50 uppercase tracking-widest mb-2">Friend Mode · 带朋友模式</div>
            <h1 class="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              带朋友模式：<span class="text-xhs-red">同一场球，推荐完全不一样</span>
            </h1>
            <p class="text-white/55 mt-2 text-[14px]">曼联 vs 利物浦 · 周六 20:30 · 北京 · 带不懂球的朋友</p>
          </div>
          ${caseId !== 'B' && html`
            <button class="btn-ghost rounded-xl px-4 py-2 text-[13px]" onClick=${() => setCaseParam('B')}>
              ⓘ 此页基于用例 B 展示，点我切到 B
            </button>`}
        </div>

        <div class="grid md:grid-cols-2 gap-5">
          <div class="glass rounded-2xl p-5 shadow-card">
            <div class="flex items-center gap-2 mb-3">
              <span class="chip">普通模式</span>
              <span class="text-white/45 text-[12px]">硬核球迷优先</span>
            </div>
            <div class="text-white text-[15px] font-medium mb-3">AI 在这种偏好下会推荐：</div>
            <div class="space-y-3">
              ${data.normalModeVenues.map((v, i) => html`
                <div class="rounded-xl bg-white/[0.04] border border-white/8 p-4">
                  <div class="flex items-center justify-between">
                    <div class="text-white font-medium text-[14px]">${v.name}</div>
                    <div class="text-white/45 text-[12px]">${v.price}</div>
                  </div>
                  <div class="text-white/45 text-[12px] mt-0.5">${v.area}</div>
                  <div class="flex flex-wrap gap-1.5 mt-2">
                    ${v.tags.map(t => html`<span class="chip text-[11px]">${t}</span>`)}
                  </div>
                  <div class="mt-2 text-white/55 text-[12px]">⚠️ ${v.note}</div>
                </div>`)}
            </div>
          </div>

          <div class="rounded-2xl p-5 shadow-card border border-xhs-red/30 bg-gradient-to-br from-xhs-red/15 via-xhs-red/5 to-transparent">
            <div class="flex items-center gap-2 mb-3">
              <span class="chip chip-red">✨ 带朋友模式</span>
              <span class="text-white/55 text-[12px]">新手友好 · 可聊天 · 出片</span>
            </div>
            <div class="text-white text-[15px] font-medium mb-3">同一场球，AI 改为推荐：</div>
            <div class="space-y-3">
              ${data.venues.map((v, i) => html`
                <div class="rounded-xl bg-white/[0.06] border border-white/12 p-4">
                  <div class="flex items-center justify-between">
                    <div class="text-white font-medium text-[14px]">${v.name}</div>
                    <div class="text-xhs-redSoft text-[12px] font-medium">匹配 ${v.match}</div>
                  </div>
                  <div class="text-white/55 text-[12px] mt-0.5">${v.area} · ${v.price}</div>
                  <div class="flex flex-wrap gap-1.5 mt-2">
                    ${v.tags.map(t => html`<${ChipTag} tone="red">${t}<//>`)}
                  </div>
                  <div class="mt-2 text-white/70 text-[12px]">🍻 ${v.reasons[0]}</div>
                </div>`)}
            </div>
          </div>
        </div>

        <div class="grid md:grid-cols-2 gap-5 mt-8">
          <div class="glass-strong rounded-2xl p-5 shadow-card">
            <div class="flex items-center gap-2 mb-3">
              <span class="text-2xl">🎓</span>
              <div>
                <div class="text-white font-semibold text-[15px]">小白看点说明</div>
                <div class="text-white/45 text-[12px]">给朋友提前科普 3 条，氛围立刻打开</div>
              </div>
            </div>
            <div class="space-y-3">
              ${NEW_FAN_TIPS.map((t, i) => html`
                <div class="rounded-xl bg-white/5 border border-white/10 p-3.5">
                  <div class="text-white text-[13.5px] font-medium">${i+1}. ${t.title}</div>
                  <div class="text-white/65 text-[12.5px] mt-1 leading-relaxed">${t.body}</div>
                </div>`)}
            </div>
          </div>
          <div class="glass-strong rounded-2xl p-5 shadow-card">
            <div class="flex items-center gap-2 mb-3">
              <span class="text-2xl">🧊</span>
              <div>
                <div class="text-white font-semibold text-[15px]">破冰问题卡</div>
                <div class="text-white/45 text-[12px]">5 个适合带朋友看球时聊的问题</div>
              </div>
            </div>
            <div class="space-y-2">
              ${ICEBREAKERS.map((q, i) => html`
                <div class="rounded-xl bg-white/5 border border-white/10 p-3 flex gap-3">
                  <div class="text-xhs-redSoft font-semibold tabular-nums text-[13px] shrink-0">${String(i+1).padStart(2,'0')}</div>
                  <div class="text-white/80 text-[13px] leading-relaxed">${q}</div>
                </div>`)}
            </div>
            <div class="mt-3 text-[11.5px] text-white/45">📌 AI 根据你朋友"第一次看球"自动生成，避免专业术语</div>
          </div>
        </div>

        <div class="mt-8 flex justify-center">
          <button class="btn-primary rounded-2xl px-6 py-3.5 text-[15px]" onClick=${() => navigate('/postmatch')}>
            生成第一次一起看球笔记 →
          </button>
        </div>
      </section>
    </div>`;
}

/* ---------------------------- Router ---------------------------- */

function Router() {
  const { route, caseId } = useApp();
  const path = route.path;
  let page;
  switch (path) {
    case '/setup': page = html`<${SetupPage} />`; break;
    case '/plan': page = html`<${PlanPage} />`; break;
    case '/organize': page = html`<${OrganizePage} />`; break;
    case '/postmatch': page = html`<${PostmatchPage} />`; break;
    case '/friend-mode': page = html`<${FriendModePage} />`; break;
    case '/':
    default:
      page = html`<${HomePage} />`;
  }
  return html`<div key=${path + caseId}>${page}</div>`;
}

/* ---------------------------- Mount ---------------------------- */

const root = createRoot(document.getElementById('root'));
root.render(html`<${AppProvider}><${Router} /><//>`);
