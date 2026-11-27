/* ==========================================================================
   轻量双语层（零依赖）
   - 默认中文；语言偏好存于 localStorage: cfl.lang
   - 静态文案：data-i18n="key"
   - 框架区文本节点：按词表 zh → en 精确替换（可逆，不改动档案正文）
   - 视口标题/描述：由 MODES 表按当前 data-mode 覆盖（UIManager 写入后生效）
   ========================================================================== */
(() => {
  const STORE_KEY = 'cfl.lang';

  const DICT = {
    zh: {},
    en: {
      brand: 'Celestial Frame Lab',
      brandSub: 'CHINA SPACE STATION DIGITAL TWIN',
      'boot.kicker': 'CHINA MANNED SPACE ENGINEERING / DIGITAL TWIN',
      'boot.loading': 'STATION CONFIGURATION LOADING',
      'panel.structure': 'Configuration',
      'panel.dossier': 'Component Dossier',
      'tab.structure': 'Structure',
      'tab.systems': 'Systems',
      'sec.function': 'Function & Principle',
      'sec.params': 'Published Parameters',
      'sec.dims': 'Model Bounding Geometry',
      'sec.relations': 'Structural Relations',
      'sec.refs': 'References',
      'ctx.systems': 'System Highlight',
      'ctx.explode': 'Multi-Level Explode',
      'ctx.assembly': 'Assembly History',
      'ctx.orbit': 'Orbital Observation',
      'sys.power': 'Power',
      'sys.comm': 'Comm',
      'sys.thermal': 'Thermal',
      'sys.docking': 'Docking',
      'sys.arm': 'Robotic Arm',
      'sys.life': 'Life Support',
      'sys.hud': 'SYSTEM HIGHLIGHT',
      'hero.eyebrow': 'DIGITAL TWIN / REV 2022.11',
      'hero.en': 'TIANGONG SPACE STATION',
      'view.iso': 'ISO',
      'view.front': 'FRONT',
      'view.side': 'SIDE',
      'view.top': 'TOP',
      'view.home': 'HOME',
      'tree.empty': 'NO MATCH',
      'welcome.kicker': 'WELCOME ABOARD · DIGITAL TWIN READY',
      'help.kicker': 'OPERATIONS MANUAL',
      'compare.kicker': 'MODULE COMPARISON',
      'mode.overview': 'Overview',
      'mode.explode': 'Explode',
      'mode.mechanism': 'Mechanism',
      'mode.assembly': 'Assembly',
      'mode.orbit': 'Orbit'
    }
  };

  /* 框架区词表：仅替换完全匹配的短标签，避免误伤档案正文 */
  const PHRASES = {
    透视: 'X-Ray',
    标注: 'Labels',
    尺寸: 'Dimensions',
    比较: 'Compare',
    工具: 'Tools',
    控制台: 'Console',
    层级: 'Level',
    舱段: 'Module',
    分区: 'Zone',
    设备: 'Equipment',
    展开: 'Deploy',
    收拢: 'Retract',
    播放: 'Play',
    暂停: 'Pause',
    复位: 'Reset',
    重置: 'Reset',
    暂停全部: 'Pause all',
    复位视角: 'Reset view',
    自动巡航: 'Auto orbit',
    舱段比较: 'Compare modules',
    太阳翼展开: 'Array deploy',
    机械臂运动: 'Arm motion',
    目标太阳翼: 'Target array',
    目标机械臂: 'Target arm',
    速度: 'Speed',
    光照角: 'Sun angle',
    已展开: 'Deployed',
    开始探索: 'Explore',
    稍后再说: 'Later'
  };

  /* 视口标题 / 描述（与 src/ui/UIManager.js 的 MODE_META 对应） */
  const MODES = {
    overview: {
      eyebrow: { zh: '01 / 总览', en: '01 / OVERVIEW' },
      title: { zh: 'T 字基本构型', en: 'T-Shape Baseline Configuration' },
      desc: { zh: '三舱在轨组装完成 · 点击部件查看工程档案', en: 'Three modules assembled in orbit · select a component to open its dossier' }
    },
    explode: {
      eyebrow: { zh: '02 / 拆解', en: '02 / STRUCTURAL EXPLODE' },
      title: { zh: '多级结构拆解', en: 'Multi-Level Structural Explode' },
      desc: { zh: '拖动进度，沿舱段、分区、设备三个层级拆解组合体', en: 'Drag the slider to separate the assembly by module, zone and equipment' }
    },
    mechanism: {
      eyebrow: { zh: '03 / 机构', en: '03 / MECHANISM' },
      title: { zh: '在轨机构演示', en: 'On-Orbit Mechanisms' },
      desc: { zh: '控制柔性太阳翼展开与两套 7 自由度机械臂 · 概念动画', en: 'Control flexible solar array deployment and two 7-DOF robotic arms · conceptual animation' }
    },
    assembly: {
      eyebrow: { zh: '04 / 建造', en: '04 / ASSEMBLY HISTORY' },
      title: { zh: '在轨建造历程', en: 'In-Orbit Assembly History' },
      desc: { zh: '2021—2022 三舱组装进程 · 科普重现，非真实轨道动力学', en: '2021—2022 module assembly sequence · illustrative reconstruction' }
    },
    orbit: {
      eyebrow: { zh: '05 / 轨道', en: '05 / ORBITAL OBSERVATION' },
      title: { zh: '轨道观察', en: 'Orbital Observation' },
      desc: { zh: '近地轨道、地球晨昏线与太阳方位 · 示意轨道', en: 'Low Earth orbit, terminator and solar azimuth · illustrative orbit' }
    }
  };

  /* 仅在这些容器内做文本节点替换，档案正文/树/标注不参与 */
  const ROOTS = ['#chrome', '#console', '#help-modal', '#welcome-overlay', '#compare-modal', '.panel-head', '.left-tools'];

  const attrOrigin = new Map();
  const phraseOrigin = new Map();   // textNode -> { raw, out }
  let current = 'zh';

  function readLang() {
    try { return localStorage.getItem(STORE_KEY) === 'en' ? 'en' : 'zh'; } catch { return 'zh'; }
  }

  function applyAttrs(lang) {
    for (const [el, original] of attrOrigin) {
      const key = el.dataset.i18n;
      const value = lang === 'en' ? (DICT.en[key] ?? original) : original;
      if (el.textContent !== value) el.textContent = value;
    }
  }

  function applyPhrases(lang) {
    for (const sel of ROOTS) {
      for (const root of document.querySelectorAll(sel)) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const raw = node.textContent;
          const key = raw.trim();
          if (!key) continue;
          const record = phraseOrigin.get(node);
          // 动态内容（时钟、数值等）被 JS 改写后不再干预
          if (record && raw !== record.out && raw !== record.raw) continue;
          const next = lang === 'en' && PHRASES[key] ? PHRASES[key] : (record ? record.raw : raw);
          if (next !== raw) {
            node.textContent = next;
            phraseOrigin.set(node, { raw: record ? record.raw : raw, out: next });
          } else if (!record) {
            phraseOrigin.set(node, { raw, out: raw });
          }
        }
      }
    }
  }

  function applyMode(lang) {
    const meta = MODES[document.body.dataset.mode || 'overview'];
    if (!meta) return;
    const picks = { 'mode-eyebrow': meta.eyebrow, 'mode-title': meta.title, 'mode-description': meta.desc };
    for (const id in picks) {
      const el = document.getElementById(id);
      if (el) el.textContent = picks[id][lang] || picks[id].zh;
    }
  }

  function apply(lang) {
    current = lang;
    const isEn = lang === 'en';
    document.documentElement.lang = isEn ? 'en' : 'zh-CN';
    document.body.dataset.lang = lang;
    // 语言按钮不再显示文本，图标随 html[lang] 由 CSS 切换；此处只更新无障碍标签
    const btn = document.getElementById('btn-lang');
    if (btn) {
      btn.setAttribute('aria-label', isEn ? '当前语言：English，点击切换到中文' : '当前语言：中文，点击切换到 English');
      btn.title = isEn ? 'Switch to Chinese / 切换到中文' : 'Switch language / 切换界面语言';
    }
    const search = document.getElementById('tree-search');
    if (search) search.placeholder = isEn ? 'Search…' : '搜索…';
    applyAttrs(lang);
    applyPhrases(lang);
    applyMode(lang);
  }

  function toggle() {
    const next = current === 'en' ? 'zh' : 'en';
    try { localStorage.setItem(STORE_KEY, next); } catch { /* 隐私模式下忽略 */ }
    apply(next);
    const announcer = document.getElementById('a11y-announcer');
    if (announcer) announcer.textContent = next === 'en' ? 'Interface language: English' : '界面语言：中文';
  }

  function init() {
    document.querySelectorAll('[data-i18n]').forEach((el) => attrOrigin.set(el, el.textContent));
    apply(readLang());
    document.getElementById('btn-lang')?.addEventListener('click', toggle);
    // 模式切换后 UIManager 会写入中文标题，这里在微任务后按当前语言覆盖
    new MutationObserver(() => applyMode(current)).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
