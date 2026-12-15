export const FORMATIONS = {
  '4-3-3': [[8,50],[26,16],[24,38],[24,62],[26,84],[48,28],[45,50],[48,72],[76,18],[80,50],[76,82]],
  '4-4-2': [[8,50],[26,16],[24,38],[24,62],[26,84],[52,16],[50,39],[50,61],[52,84],[78,36],[78,64]],
  '3-5-2': [[8,50],[25,25],[23,50],[25,75],[50,12],[48,34],[46,50],[48,66],[50,88],[78,36],[78,64]]
};

export const DEFAULT_LAYOUT = {
  scorebug:      { x: 3,  y: 4,  scale: 100, bg: '#160b28', accent: '#00ff87', text: '#ffffff' },
  sponsorCorner: { x: 76, y: 4,  scale: 100, bg: '#120722', accent: '#00ff87', text: '#cbd5e1' },
  sponsorBanner: { x: 50, y: 82, scale: 100, bg: '#160b28', accent: '#00ff87', text: '#ffffff' },
  lowerThird:    { x: 3,  y: 78, scale: 100, bg: '#160b28', accent: '#00ff87', text: '#ffffff' },
  ticker:        { x: 0,  y: 93, scale: 100, bg: '#120722', accent: '#00ff87', text: '#ffffff' },
  pitch:         { x: 50, y: 50, scale: 100, bg: '#15803d', accent: '#00ff87', text: '#ffffff' },
  stats:         { x: 50, y: 50, scale: 100, bg: '#190d30', accent: '#00ff87', text: '#ffffff' }
};

const DEFAULT_ROSTER_HOME = ['1 - Portero', '2 - Lat Der', '4 - Central', '5 - Central', '3 - Lat Izq', '6 - Volante', '8 - Mixto', '10 - Creativo', '7 - Extremo', '9 - Delantero', '11 - Extremo'];
const DEFAULT_ROSTER_AWAY = ['1 - Arquero', '2 - Defensa', '4 - Defensa', '5 - Defensa', '3 - Defensa', '6 - Volante', '8 - Volante', '10 - Volante', '7 - Volante', '9 - Punta', '11 - Punta'];

export function isSafeAssetUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  const u = rawUrl.trim();
  // Allow same-origin relative assets like /logos/x.png, but block protocol-relative URLs (//evil.com).
  if (u.startsWith('//')) return false;
  if (u.startsWith('/')) return true;
  if (/^data:image\/(webp|png|jpeg);base64,/i.test(u) && u.length < 48000) return true;
  try {
    return new URL(u).protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeState(raw = {}, base = {}) {
  const clamp = (v, min, max, fb) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
  };
  const safeStr = (v, max, fb) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : fb);
  const safeHex = (v, fb) => (typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v) ? v : fb);
  const safeImg = (v, fb = '') => (isSafeAssetUrl(v) ? v.trim() : fb);

  const rawLayout = (raw.layout && typeof raw.layout === 'object') ? raw.layout : {};
  const layout = {};
  for (const key of Object.keys(DEFAULT_LAYOUT)) {
    const def = DEFAULT_LAYOUT[key];
    const src = rawLayout[key] || base.layout?.[key] || def;
    layout[key] = {
      x: clamp(src.x, 0, 100, def.x),
      y: clamp(src.y, 0, 100, def.y),
      scale: clamp(src.scale, 40, 160, def.scale),
      bg: safeHex(src.bg, def.bg),
      accent: safeHex(src.accent, def.accent),
      text: safeHex(src.text, def.text)
    };
  }

  const rawStats = (raw.stats && typeof raw.stats === 'object') ? raw.stats : {};
  const safePair = (arr, def = [0, 0]) => Array.isArray(arr) && arr.length >= 2
    ? [clamp(arr[0], 0, 999, def[0]), clamp(arr[1], 0, 999, def[1])]
    : def;

  const rawRosters = (raw.rosters && typeof raw.rosters === 'object') ? raw.rosters : {};
  const normRoster = (obj, fbList, fbForm) => ({
    formation: ['4-3-3', '4-4-2', '3-5-2'].includes(obj?.formation) ? obj.formation : fbForm,
    players: Array.isArray(obj?.players)
      ? obj.players.filter(p => typeof p === 'string').map(p => p.slice(0, 45)).slice(0, 18)
      : fbList
  });

  const allowedFonts = ["'Montserrat', sans-serif", "'Oswald', sans-serif", "'Roboto Condensed', sans-serif", "'Bebas Neue', sans-serif"];
  const scoreFont = allowedFonts.includes(raw.scoreFont)
    ? raw.scoreFont
    : (allowedFonts.includes(base.scoreFont) ? base.scoreFont : "'Montserrat', sans-serif");

  // IMPORTANT: empty array must propagate (RTDB omits empty arrays). Do NOT fall back to base.sponsors.
  const sponsors = Array.isArray(raw.sponsors) ? raw.sponsors.filter(isSafeAssetUrl).slice(0, 12) : [];

  const rawStart = raw.clockStartedAt;
  let clockStartedAt = (typeof rawStart === 'number' && Number.isFinite(rawStart) && rawStart > 0 && rawStart < Date.now() + 86400000)
    ? rawStart
    : null;
  // Desfase de reloj entre dispositivos: si el emisor está "adelantado", evitar que el reloj se congele.
  if (clockStartedAt !== null && clockStartedAt > Date.now()) clockStartedAt = Date.now();

  const videos = Array.isArray(raw.videos)
    ? raw.videos.slice(0, 20).filter(v => v && typeof v === 'object' && typeof v.url === 'string' && isSafeAssetUrl(v.url)).map(v => ({
        id: typeof v.id === 'string' ? v.id.slice(0, 40) : ('v_' + Date.now()),
        name: safeStr(v.name, 60, 'Clip'),
        type: ['stinger', 'loop', 'brb'].includes(v.type) ? v.type : 'stinger',
        chroma: ['none', 'green', 'blue'].includes(v.chroma) ? v.chroma : 'none',
        url: v.url.trim(),
        brbMins: clamp(v.brbMins, 1, 60, 5)
      }))
    : [];

  const normActiveVideo = (v) => {
    if (!v || typeof v !== 'object' || typeof v.url !== 'string' || !isSafeAssetUrl(v.url)) return null;
    return {
      id: typeof v.id === 'string' ? v.id.slice(0, 40) : '',
      name: safeStr(v.name, 60, 'Clip'),
      type: ['stinger', 'loop', 'brb'].includes(v.type) ? v.type : 'stinger',
      chroma: ['none', 'green', 'blue'].includes(v.chroma) ? v.chroma : 'none',
      url: v.url.trim(),
      brbMins: clamp(v.brbMins, 1, 60, 5),
      ts: typeof v.ts === 'number' ? v.ts : 0,
      brbEndAt: typeof v.brbEndAt === 'number' ? v.brbEndAt : 0
    };
  };

  const normAlert = (a) => {
    if (!a || typeof a !== 'object') return null;
    return {
      ts: typeof a.ts === 'number' ? a.ts : 0,
      isGoal: Boolean(a.isGoal),
      sweepColor: safeHex(a.sweepColor, '#00ff87'),
      color: typeof a.color === 'string' ? a.color.slice(0, 20) : '#00ff87',
      tag: safeStr(a.tag, 60, ''),
      main: safeStr(a.main, 80, ''),
      sub: safeStr(a.sub, 60, '')
    };
  };

  const auditLog = Array.isArray(raw.auditLog)
    ? raw.auditLog.filter(e => e && typeof e === 'object').slice(-15).map(e => ({
        op: safeStr(e.op, 20, 'OP'),
        msg: safeStr(e.msg, 120, ''),
        at: safeStr(e.at, 20, '')
      }))
    : [];

  return {
    ...base,
    theme: ['lente', 'libertadores', 'mundial', 'champions', 'premier', 'minimal'].includes(raw.theme) ? raw.theme : (base.theme || 'lente'),
    layout,
    roomPin: safeStr(raw.roomPin, 12, base.roomPin || '1234'),
    homeCode: safeStr(raw.homeCode, 28, base.homeCode || 'LOCAL'),
    awayCode: safeStr(raw.awayCode, 28, base.awayCode || 'VISITANTE'),
    homeC1: safeHex(raw.homeC1, base.homeC1 || '#0b1c48'),
    homeC2: safeHex(raw.homeC2, base.homeC2 || '#1d4ed8'),
    awayC1: safeHex(raw.awayC1, base.awayC1 || '#eab308'),
    awayC2: safeHex(raw.awayC2, base.awayC2 || '#fde047'),
    scoreFont,
    homeScore: clamp(raw.homeScore, 0, 99, base.homeScore ?? 0),
    awayScore: clamp(raw.awayScore, 0, 99, base.awayScore ?? 0),
    aggHome: clamp(raw.aggHome, 0, 99, base.aggHome ?? 0),
    aggAway: clamp(raw.awayAway ?? raw.aggAway, 0, 99, base.aggAway ?? 0),
    aggVisible: Boolean(raw.aggVisible),
    homeRed: clamp(raw.homeRed, 0, 5, base.homeRed ?? 0),
    awayRed: clamp(raw.awayRed, 0, 5, base.awayRed ?? 0),
    penVisible: Boolean(raw.penVisible),
    penHome: Array.isArray(raw.penHome) ? raw.penHome.filter(x => x === 'goal' || x === 'miss').slice(0, 15) : [],
    penAway: Array.isArray(raw.penAway) ? raw.penAway.filter(x => x === 'goal' || x === 'miss').slice(0, 15) : [],
    period: ['1T', 'HT', '2T', 'TE', 'PEN', 'FT'].includes(raw.period) ? raw.period : '1T',
    clockBaseSeconds: clamp(raw.clockBaseSeconds, 0, 9000, base.clockBaseSeconds ?? 0),
    clockStartedAt,
    running: Boolean(raw.running),
    addedTime: clamp(raw.addedTime, 0, 20, base.addedTime ?? 0),
    scorebugVisible: raw.scorebugVisible !== undefined ? Boolean(raw.scorebugVisible) : true,
    portrait: Boolean(raw.portrait),
    brandLogo: safeImg(raw.brandLogo, base.brandLogo || '/logos/el-lente-del-futbol.png'),
    homeCrest: safeImg(raw.homeCrest, base.homeCrest || ''),
    awayCrest: safeImg(raw.awayCrest, base.awayCrest || ''),
    sponsors,
    sponsorIdx: sponsors.length ? clamp(raw.sponsorIdx, 0, sponsors.length - 1, 0) : 0,
    sponsorCornerVis: Boolean(raw.sponsorCornerVis),
    sponsorBannerVis: Boolean(raw.sponsorBannerVis),
    sponsorAutoRotate: Boolean(raw.sponsorAutoRotate),
    sponsorBannerText: safeStr(raw.sponsorBannerText, 80, 'Patrocinador Oficial'),
    sbAlert: normAlert(raw.sbAlert),
    h2hVisible: Boolean(raw.h2hVisible),
    h2hTourney: safeStr(raw.h2hTourney, 50, 'TORNEO OFICIAL'),
    h2hMeta: safeStr(raw.h2hMeta, 80, 'Estadio Principal • 16:00'),
    pitchVisible: Boolean(raw.pitchVisible),
    lineupSide: raw.lineupSide === 'away' ? 'away' : 'home',
    rosters: {
      home: normRoster(rawRosters.home, DEFAULT_ROSTER_HOME, '4-3-3'),
      away: normRoster(rawRosters.away, DEFAULT_ROSTER_AWAY, '4-4-2')
    },
    ltVisible: Boolean(raw.ltVisible),
    ltTitle: safeStr(raw.ltTitle, 60, 'Narración en Vivo'),
    ltSub: safeStr(raw.ltSub, 60, 'Transmisión Oficial'),
    tickerVisible: Boolean(raw.tickerVisible),
    tickerText: safeStr(raw.tickerText, 220, 'Sigue toda la emoción del fútbol en directo.'),
    statsVisible: Boolean(raw.statsVisible),
    stats: {
      possession: clamp(rawStats.possession, 5, 95, 50),
      shots: safePair(rawStats.shots),
      onTarget: safePair(rawStats.onTarget),
      corners: safePair(rawStats.corners),
      fouls: safePair(rawStats.fouls)
    },
    videos,
    activeVideo: normActiveVideo(raw.activeVideo),
    auditLog
  };
}
