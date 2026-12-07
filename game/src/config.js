// Harbor Lights FC — shared constants and tiny helpers.
// All speeds are per-frame units at 60fps; steppers scale by dt*60.

const CANVAS_W = 1280;
const CANVAS_H = 720;

// Pitch in pitch-space; drawn at this offset on the canvas.
const PITCH = { x: 0, y: 0, w: 960, h: 560 };
const OX = 160;
const OY = 84;

const GOAL_MOUTH = 110; // tall, centred on y = 280
const GOAL_DEPTH = 26;
const CROSSBAR_Z = 26; // ball z >= this sails over the bar
const POST_R = 5;

const MATCH_SECONDS = 180;
const GOAL_CELEBRATION = 2.6;
const KICKOFF_PAUSE = 0.9;
const RESTART_PAUSE = 0.9;

const BALL_R = 7;
const PLAYER_R = 13;
const KICK_RANGE = 22;
const TRAP_SPEED = 8; // ball slower than this can be trapped
const BALL_FRICTION = 0.985; // per frame
const GRAVITY = 0.32; // vz per frame^2

const PLAYER_SPEED = 2.6; // px per frame
const SPRINT_MULT = 1.5;
const TIRED_MULT = 0.75;
const STAMINA_DRAIN = 34; // per second while sprinting
const STAMINA_REGEN = 13; // per second otherwise
const MAX_CHARGE = 0.6; // seconds of shot charge

const TEAMS = [
  { name: 'Harbor Lights FC', short: 'HAR', color: '#17b8a6', dark: '#0d7a6e', light: '#5fe3d2', attack: 1 },
  { name: 'Cinder Foxes', short: 'CIN', color: '#e4572e', dark: '#b23a17', light: '#ff9a70', attack: -1 },
];

// Formation spots in pitch space, home attacking right (attack = +1).
// Away is the mirror: x -> 960 - x.
const FORMATION = {
  GK: [52, 280],
  DF: [[250, 150], [250, 410]],
  MF: [430, 280],
  FW: [600, 280],
};
const KICKOFF_SPOTS = {
  GK: [52, 280],
  DF: [[250, 150], [250, 410]],
  MF: [430, 280],
  FW: [470, 280],
};

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
function lerp(a, b, t) { return a + (b - a) * t; }
function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}
