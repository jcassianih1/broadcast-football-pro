export const DEFAULT_LAYOUT = {
  x: 50,
  y: 50,
  scale: 100,
  theme: 'lente',
  bg: '#0f172a',
  accent: '#00ff87',
  text: '#ffffff'
};

export const OVERLAY_CATALOG = {
  scorebug: {
    type: 'scorebug',
    name: 'Marcador Principal',
    icon: '⚽',
    category: 'En Vivo',
    defaultSubScenes: ['partido', 'postpartido', 'penales'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 24, y: 8, scale: 100 },
    defaultData: {
      homeCode: 'LOCAL', awayCode: 'VISITA',
      homeC1: '#1d4ed8', homeC2: '#ffffff',
      awayC1: '#dc2626', awayC2: '#ffffff',
      homeLogo: '', awayLogo: '',
      brandLogo: '/logos/el-lente-del-futbol.png',
      homeScore: 0, awayScore: 0,
      homeRed: 0, awayRed: 0,
      period: '1T', addedMinutes: 0,
      running: false, clockBaseSeconds: 0, clockStartedAt: null,
      aggEnabled: false, aggHome: 0, aggAway: 0,
      visible: true
    }
  },
  alerts: {
    type: 'alerts',
    name: 'Alertas Desplegables',
    icon: '🚨',
    category: 'En Vivo',
    defaultSubScenes: ['partido'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 88, scale: 100 },
    defaultData: {
      homeCode: 'LOCAL', awayCode: 'VISITA',
      homeLogo: '', awayLogo: '',
      homeC1: '#1d4ed8', awayC1: '#dc2626',
      activeAlert: null // { ts, kind: 'GOL'|'AMARILLA'|'ROJA'|'CAMBIO', side, player, playerOut, minute }
    }
  },
  penalties: {
    type: 'penalties',
    name: 'Tanda de Penales',
    icon: '🥅',
    category: 'En Vivo',
    defaultSubScenes: ['penales'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 86, scale: 100 },
    defaultData: {
      homeCode: 'LOCAL', awayCode: 'VISITA',
      homeLogo: '', awayLogo: '',
      homePen: [], // ['goal', 'miss', ...]
      awayPen: [],
      visible: false
    }
  },
  lineup: {
    type: 'lineup',
    name: 'Alineación Táctica',
    icon: '📋',
    category: 'Previa y Táctica',
    defaultSubScenes: ['previa'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 50, scale: 100 },
    defaultData: {
      homeCode: 'LOCAL', awayCode: 'VISITA',
      homeC1: '#1d4ed8', awayC1: '#dc2626',
      homeLogo: '', awayLogo: '',
      activeSide: 'home',
      formation: '4-3-3',
      coach: 'Director Técnico',
      players: ['1. Arquero', '2. Lateral Der', '3. Central 1', '4. Central 2', '5. Lateral Izq', '6. Volante 5', '8. Interior Der', '10. Enganche', '7. Extremo Der', '9. Delantero', '11. Extremo Izq'],
      visible: false
    }
  },
  h2h: {
    type: 'h2h',
    name: 'Previa Cara a Cara (H2H)',
    icon: '🆚',
    category: 'Previa y Táctica',
    defaultSubScenes: ['previa'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 50, scale: 100 },
    defaultData: {
      homeCode: 'LOCAL', awayCode: 'VISITA',
      homeC1: '#1d4ed8', awayC1: '#dc2626',
      homeLogo: '', awayLogo: '',
      tournament: 'TORNEO OFICIAL — JORNADA 1',
      venue: 'Estadio Principal · 15:00',
      visible: false
    }
  },
  'lower-third': {
    type: 'lower-third',
    name: 'Zócalos y Ticker',
    icon: '📰',
    category: 'En Vivo',
    defaultSubScenes: ['previa', 'partido', 'entretiempo', 'postpartido'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 92, scale: 100 },
    defaultData: {
      ltTitle: 'TRANSMISIÓN EN VIVO',
      ltSubtitle: 'El Lente del Fútbol — Cobertura Oficial',
      ltVisible: false,
      tickerText: 'BIENVENIDOS A LA TRANSMISIÓN OFICIAL DE EL LENTE DEL FÚTBOL',
      tickerVisible: false
    }
  },
  sponsors: {
    type: 'sponsors',
    name: 'Patrocinadores',
    icon: '🤝',
    category: 'Comercial',
    defaultSubScenes: ['previa', 'partido', 'entretiempo', 'postpartido', 'penales'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 86, y: 12, scale: 100 },
    defaultData: {
      items: [], // [{ name, img, tier: 'corner'|'banner' }]
      autoRotate: true,
      intervalSec: 15,
      visible: true
    }
  },
  'video-stinger': {
    type: 'video-stinger',
    name: 'Reproductor Multimedia',
    icon: '🎬',
    category: 'Multimedia',
    defaultSubScenes: ['previa', 'entretiempo', 'postpartido'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 50, scale: 100 },
    defaultData: {
      clips: [], // [{ id, title, vaultKey, fallbackUrl, type: 'stinger'|'loop'|'brb', chroma: 'none'|'green'|'blue', brbMin: 15 }]
      activeClip: null
    }
  },
  standings: {
    type: 'standings',
    name: 'Tabla de Posiciones',
    icon: '🏆',
    category: 'Torneo y Datos',
    defaultSubScenes: ['previa', 'entretiempo'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 50, scale: 100 },
    defaultData: {
      title: 'TABLA DE POSICIONES — GRUPO A',
      qualifyTop: 2,
      rows: [
        { pos: 1, team: 'EQUIPO A', pj: 3, pg: 2, pe: 1, pp: 0, dg: '+4', pts: 7 },
        { pos: 2, team: 'EQUIPO B', pj: 3, pg: 2, pe: 0, pp: 1, dg: '+2', pts: 6 },
        { pos: 3, team: 'EQUIPO C', pj: 3, pg: 1, pe: 1, pp: 1, dg: '-1', pts: 4 },
        { pos: 4, team: 'EQUIPO D', pj: 3, pg: 0, pe: 0, pp: 3, dg: '-5', pts: 0 }
      ],
      visible: false
    }
  },
  bracket: {
    type: 'bracket',
    name: 'Llaves de Eliminatoria',
    icon: '🔀',
    category: 'Torneo y Datos',
    defaultSubScenes: ['previa', 'entretiempo', 'postpartido'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 50, scale: 100 },
    defaultData: {
      title: 'FASE FINAL — ELIMINATORIAS',
      quarters: [
        { id: 'QF1', home: 'LOCAL 1', homeScore: '2', away: 'VISITA 1', awayScore: '1' },
        { id: 'QF2', home: 'LOCAL 2', homeScore: '0', away: 'VISITA 2', awayScore: '0' },
        { id: 'QF3', home: 'LOCAL 3', homeScore: '3', away: 'VISITA 3', awayScore: '2' },
        { id: 'QF4', home: 'LOCAL 4', homeScore: '1', away: 'VISITA 4', awayScore: '2' }
      ],
      semis: [
        { id: 'SF1', home: 'GANADOR QF1', homeScore: '-', away: 'GANADOR QF2', awayScore: '-' },
        { id: 'SF2', home: 'GANADOR QF3', homeScore: '-', away: 'GANADOR QF4', awayScore: '-' }
      ],
      final: { home: 'FINALISTA 1', homeScore: '-', away: 'FINALISTA 2', awayScore: '-' },
      visible: false
    }
  },
  mvp: {
    type: 'mvp',
    name: 'Jugador del Partido (MVP)',
    icon: '⭐',
    category: 'Postpartido',
    defaultSubScenes: ['postpartido'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 82, scale: 100 },
    defaultData: {
      badge: 'JUGADOR DEL PARTIDO',
      playerName: 'NOMBRE DEL JUGADOR',
      playerNumber: '10',
      teamName: 'CLUB LOCAL',
      teamLogo: '',
      accentColor: '#00ff87',
      statsLine: '2 GOLES · 1 ASISTENCIA · 92% PASES',
      visible: false
    }
  },
  interview: {
    type: 'interview',
    name: 'Entrevistas en Cancha',
    icon: '🎙️',
    category: 'Postpartido',
    defaultSubScenes: ['previa', 'entretiempo', 'postpartido'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 84, scale: 100 },
    defaultData: {
      personName: 'NOMBRE ENTREVISTADO',
      role: 'DIRECTOR TÉCNICO',
      teamName: 'CLUB LOCAL',
      teamLogo: '',
      topic: 'Reacciones tras el encuentro',
      visible: false
    }
  },
  'tournament-info': {
    type: 'tournament-info',
    name: 'Información del Torneo',
    icon: '🏟️',
    category: 'Previa y Táctica',
    defaultSubScenes: ['previa', 'entretiempo'],
    defaultLayout: { ...DEFAULT_LAYOUT, x: 50, y: 84, scale: 100 },
    defaultData: {
      tournamentName: 'COPA EL LENTE DEL FÚTBOL 2026',
      stage: 'FASE DE GRUPOS — FECHA 3',
      stadium: 'Estadio Municipal',
      city: 'Cartagena, Bolívar',
      referee: 'Árbitro Central: Por confirmar',
      extraNote: 'Transmisión Oficial en Vivo',
      visible: false
    }
  }
};

export const AI_PROMPTS = {
  standings: `Convierte la siguiente tabla de posiciones exactamente a este formato JSON (sin texto adicional, solo el JSON válido) para importarlo en mi overlay de transmisión:\n{\n  "title": "NOMBRE DEL TORNEO O GRUPO",\n  "qualifyTop": 2,\n  "rows": [\n    { "pos": 1, "team": "NOMBRE EQUIPO", "pj": 0, "pg": 0, "pe": 0, "pp": 0, "dg": "+0", "pts": 0 }\n  ]\n}\n\nDatos a convertir:\n[PEGA AQUÍ LOS DATOS DE LA TABLA]`,
  bracket: `Convierte los siguientes cruces de eliminatoria exactamente a este formato JSON (sin texto adicional, solo el JSON válido) para importarlo en mi overlay de transmisión:\n{\n  "title": "FASE FINAL",\n  "quarters": [\n    { "id": "QF1", "home": "EQUIPO 1", "homeScore": "0", "away": "EQUIPO 2", "awayScore": "0" }\n  ],\n  "semis": [\n    { "id": "SF1", "home": "GANADOR 1", "homeScore": "-", "away": "GANADOR 2", "awayScore": "-" }\n  ],\n  "final": { "home": "FINALISTA 1", "homeScore": "-", "away": "FINALISTA 2", "awayScore": "-" }\n}\n\nDatos a convertir:\n[PEGA AQUÍ LOS CRUCES]`
};
