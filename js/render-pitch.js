import { FORMATIONS } from './state.js';

const ELEMENT_NODE_MAP = {
  scorebug: 'pos-scorebug',
  sponsorCorner: 'pos-sponsorCorner',
  sponsorBanner: 'pos-sponsorBanner',
  lowerThird: 'pos-lowerThird',
  ticker: 'pos-ticker',
  pitch: 'pos-pitch',
  stats: 'pos-stats'
};

export function applyElementLayouts(state) {
  const stage = document.getElementById('stageWrapper');
  stage.dataset.theme = state.theme;
  stage.classList.toggle('portrait-mode', Boolean(state.portrait));

  for (const [key, domId] of Object.entries(ELEMENT_NODE_MAP)) {
    const el = document.getElementById(domId);
    const cfg = state.layout?.[key];
    if (!el || !cfg) continue;
    el.style.setProperty('--el-x', `${cfg.x}%`);
    el.style.setProperty('--el-y', `${cfg.y}%`);
    el.style.setProperty('--el-scale', String(cfg.scale / 100));
    el.style.setProperty('--el-bg', cfg.bg);
    el.style.setProperty('--el-accent', cfg.accent);
    el.style.setProperty('--el-text', cfg.text);
  }
}

export function renderAuxiliaryOverlays(state) {
  // Patrocinadores
  const activeSp = state.sponsors[state.sponsorIdx];
  const spCorner = document.getElementById('sponsorCornerOut');
  spCorner.classList.toggle('hidden', !state.sponsorCornerVis || !activeSp);
  if (activeSp) document.getElementById('sponsorImgOut').src = activeSp;

  const spBanner = document.getElementById('sponsorBannerOut');
  spBanner.classList.toggle('active', Boolean(state.sponsorBannerVis && activeSp));
  if (activeSp) document.getElementById('sponsorBannerImg').src = activeSp;
  document.getElementById('sponsorBannerText').textContent = state.sponsorBannerText;

  // Cara a Cara (Previa)
  document.getElementById('h2hScreenOut').classList.toggle('active', Boolean(state.h2hVisible));
  document.getElementById('h2hTournamentOut').textContent = state.h2hTourney;
  document.getElementById('h2hHomeName').textContent = state.homeCode;
  document.getElementById('h2hAwayName').textContent = state.awayCode;
  if (state.homeCrest) document.getElementById('h2hHomeCrest').src = state.homeCrest;
  if (state.awayCrest) document.getElementById('h2hAwayCrest').src = state.awayCrest;
  document.getElementById('h2hMetaOut').textContent = state.h2hMeta;

  // Cancha Táctica con animación escalonada (--i)
  const pOverlay = document.getElementById('pitchOverlayOut');
  pOverlay.classList.toggle('active', Boolean(state.pitchVisible));
  const rData = state.rosters[state.lineupSide];
  const tName = state.lineupSide === 'home' ? state.homeCode : state.awayCode;
  document.getElementById('pitchHeaderOut').textContent = `FORMACIÓN ${rData.formation} — ${tName}`;

  const layerEl = document.getElementById('pitchPlayersLayer');
  layerEl.replaceChildren();
  const coords = FORMATIONS[rData.formation] || FORMATIONS['4-3-3'];
  rData.players.slice(0, 11).forEach((raw, idx) => {
    const [x, y] = coords[idx] || [50, 50];
    const parts = raw.split('-');
    const num = parts.length > 1 ? parts[0].trim() : String(idx + 1);
    const name = parts.length > 1 ? parts.slice(1).join('-').trim() : raw;

    const node = document.createElement('div');
    node.className = 'pitch-node';
    node.style.left = `${x}%`;
    node.style.top = `${y}%`;
    node.style.setProperty('--i', String(idx));

    const jersey = document.createElement('div');
    jersey.className = 'pitch-jersey';
    jersey.textContent = num;

    const label = document.createElement('div');
    label.className = 'pitch-pname';
    label.textContent = name;

    node.append(jersey, label);
    layerEl.appendChild(node);
  });

  // Lower Third y Ticker
  document.getElementById('lowerThirdOut').classList.toggle('active', Boolean(state.ltVisible));
  document.getElementById('ltTitleOut').textContent = state.ltTitle;
  document.getElementById('ltSubOut').textContent = state.ltSub;

  document.getElementById('newsTickerOut').classList.toggle('active', Boolean(state.tickerVisible));
  document.getElementById('tickerTextOut').textContent = state.tickerText;

  // Estadísticas
  document.getElementById('statsOverlayOut').classList.toggle('active', Boolean(state.statsVisible));
  const container = document.getElementById('statsRowsOut');
  container.replaceChildren();
  const pH = state.stats.possession;
  const pA = 100 - pH;
  const rows = [
    ['Posesión (%)', `${pH}%`, `${pA}%`, pH, pA],
    ['Remates', state.stats.shots[0], state.stats.shots[1], state.stats.shots[0], state.stats.shots[1]],
    ['Al Arco', state.stats.onTarget[0], state.stats.onTarget[1], state.stats.onTarget[0], state.stats.onTarget[1]],
    ['Córners', state.stats.corners[0], state.stats.corners[1], state.stats.corners[0], state.stats.corners[1]],
    ['Faltas', state.stats.fouls[0], state.stats.fouls[1], state.stats.fouls[0], state.stats.fouls[1]]
  ];
  rows.forEach(([label, v1, v2, n1, n2]) => {
    const row = document.createElement('div');
    row.style.margin = '12px 0';
    const top = document.createElement('div');
    top.style.cssText = 'display:flex; justify-content:space-between; font-size:13px; font-weight:800; margin-bottom:5px;';
    const s1 = document.createElement('span'); s1.textContent = v1;
    const sm = document.createElement('span'); sm.textContent = label;
    const s2 = document.createElement('span'); s2.textContent = v2;
    top.append(s1, sm, s2);

    const barBg = document.createElement('div');
    barBg.style.cssText = 'height:8px; background:rgba(255,255,255,0.14); border-radius:99px; overflow:hidden; display:flex;';
    const pct = Math.round((n1 / ((n1 + n2) || 1)) * 100);
    const b1 = document.createElement('div'); b1.style.cssText = `width:${pct}%; background:${state.layout.stats.accent};`;
    const b2 = document.createElement('div'); b2.style.cssText = `width:${100 - pct}%; background:#eab308;`;
    barBg.append(b1, b2);

    row.append(top, barBg);
    container.appendChild(row);
  });
}