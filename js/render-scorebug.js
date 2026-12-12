let lastSweepTs = 0;
let prevHomeScore = null;
let prevAwayScore = null;

function triggerAnimClass(el, className, durationMs = 800) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
  setTimeout(() => el.classList.remove(className), durationMs);
}

function renderPenDots(containerId, list) {
  const box = document.getElementById(containerId);
  box.replaceChildren();
  const total = Math.max(5, list.length);
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('span');
    dot.className = 'pen-dot' + (list[i] ? ` ${list[i]}` : '');
    box.appendChild(dot);
  }
}

export function renderScorebug(state) {
  
  const bug = document.getElementById('plScorebug');
  bug.classList.toggle('hidden-bug', !state.scorebugVisible);
  bug.style.setProperty('--score-font', state.scoreFont);

  document.getElementById('homeCodeOut').textContent = state.homeCode;
  document.getElementById('awayCodeOut').textContent = state.awayCode;

  const homeBox = document.getElementById('homeScoreOut');
  const awayBox = document.getElementById('awayScoreOut');
  const emblem = document.getElementById('centerEmblem');
  
  homeBox.textContent = state.homeScore;
  awayBox.textContent = state.awayScore;
  
  if (prevHomeScore !== null && state.homeScore !== prevHomeScore) {
    triggerAnimClass(homeBox, 'score-pop', 700);
    triggerAnimClass(emblem, 'shutter-flash', 800);
  }
  if (prevAwayScore !== null && state.awayScore !== prevAwayScore) {
    triggerAnimClass(awayBox, 'score-pop', 700);
    triggerAnimClass(emblem, 'shutter-flash', 800);
  }
  prevHomeScore = state.homeScore;
  prevAwayScore = state.awayScore;

  document.getElementById('wingLeft').style.setProperty('--home-c1', state.homeC1);
  document.getElementById('wingLeft').style.setProperty('--home-c2', state.homeC2);
  document.getElementById('wingRight').style.setProperty('--away-c1', state.awayC1);
  document.getElementById('wingRight').style.setProperty('--away-c2', state.awayC2);

  // Tarjetas rojas arriba del marcador
  const hRedEl = document.getElementById('homeRedTop');
  const aRedEl = document.getElementById('awayRedTop');
  hRedEl.replaceChildren();
  aRedEl.replaceChildren();
  for (let i = 0; i < state.homeRed; i++) {
    const d = document.createElement('span'); d.className = 'rc-card-icon'; hRedEl.appendChild(d);
  }
  for (let i = 0; i < state.awayRed; i++) {
    const d = document.createElement('span'); d.className = 'rc-card-icon'; aRedEl.appendChild(d);
  }

  // Logos y escudos
  if (state.brandLogo) document.getElementById('brandLogoOut').src = state.brandLogo;
  const hc = document.getElementById('homeCrestOut');
  const ac = document.getElementById('awayCrestOut');
  hc.style.display = state.homeCrest ? 'block' : 'none';
  if (state.homeCrest) hc.src = state.homeCrest;
  ac.style.display = state.awayCrest ? 'block' : 'none';
  if (state.awayCrest) ac.src = state.awayCrest;

  // Periodo, añadido y global
  document.getElementById('periodOut').textContent = state.period;
  const addEl = document.getElementById('addedTimeOut');
  addEl.style.display = state.addedTime > 0 ? 'inline-block' : 'none';
  addEl.textContent = `+${state.addedTime}`;

  const aggEl = document.getElementById('aggBadgeOut');
  aggEl.style.display = state.aggVisible ? 'block' : 'none';
  aggEl.textContent = `GLOBAL: ${state.aggHome} - ${state.aggAway}`;

  // Alerta integrada y barrido de color del club en goles
  const alertBox = document.getElementById('scorebugAlertBox');
  if (state.sbAlert && Date.now() - state.sbAlert.ts < 5500) {
    alertBox.classList.add('active');
    alertBox.style.borderLeftColor = state.sbAlert.color || '#00ff87';
    document.getElementById('sbAlertTag').textContent = state.sbAlert.tag || '';
    document.getElementById('sbAlertTag').style.color = state.sbAlert.color || '#00ff87';
    document.getElementById('sbAlertMain').textContent = state.sbAlert.main || '';
    document.getElementById('sbAlertSub').textContent = state.sbAlert.sub || '';

    if (state.sbAlert.isGoal && state.sbAlert.ts !== lastSweepTs) {
      lastSweepTs = state.sbAlert.ts;
      const sweep = document.getElementById('goalSweepFx');
      sweep.style.setProperty('--sweep-color', state.sbAlert.sweepColor || '#00ff87');
      sweep.classList.remove('firing');
      void sweep.offsetWidth;
      sweep.classList.add('firing');
    }
  } else {
    alertBox.classList.remove('active');
  }

  // Penales
  document.getElementById('penaltiesTrayOut').classList.toggle('active', Boolean(state.penVisible));
  document.getElementById('penHomeLabel').textContent = state.homeCode;
  document.getElementById('penAwayLabel').textContent = state.awayCode;
  renderPenDots('penHomeDots', state.penHome);
  renderPenDots('penAwayDots', state.penAway);
}