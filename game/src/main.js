// Harbor Lights FC — main loop, states, human actions, restarts.
const S = {
  phase: 'title', // title | kickoff | play | goal | fulltime
  players: [],
  ball: { x: 480, y: 280, z: 0, vx: 0, vy: 0, vz: 0 },
  posts: [
    { x: 0, y: 280 - GOAL_MOUTH / 2 }, { x: 0, y: 280 + GOAL_MOUTH / 2 },
    { x: PITCH.w, y: 280 - GOAL_MOUTH / 2 }, { x: PITCH.w, y: 280 + GOAL_MOUTH / 2 },
  ],
  score: [0, 0],
  clock: MATCH_SECONDS,
  carrier: null,
  controlled: null,
  lastTouch: 0,
  lastScorer: 0,
  goalT: 0,
  kickoffT: 0,
  restart: null, // {type, team, x, y, t, label}
  excitement: 0.2,
  time: 0,
  charging: false,
  shotMode: false,
  rng: makeRng((Math.random() * 1e9) | 0),
};

function startMatch() {
  S.score = [0, 0];
  S.clock = MATCH_SECONDS;
  S.excitement = 0.3;
  S.restart = null;
  resetPositions(S, 0);
  S.phase = 'kickoff';
  S.kickoffT = KICKOFF_PAUSE;
  AudioSys.ensure();
  AudioSys.whistle(false);
}

function onGoal(team) {
  S.score[team]++;
  S.lastScorer = team;
  S.phase = 'goal';
  S.goalT = GOAL_CELEBRATION;
  S.excitement = 1;
  S.carrier = null;
  AudioSys.cheer();
  AudioSys.whistle(false);
}

function beginRestart(ev) {
  const labels = {
    throwin: 'THROW-IN', goalkick: 'GOAL KICK', corner: 'CORNER',
  };
  let x, y;
  if (ev.type === 'throwin') { x = ev.x; y = ev.y; }
  else if (ev.type === 'goalkick') { x = ev.team === 0 ? 90 : PITCH.w - 90; y = 280; }
  else { // corner
    const atkRight = ev.team === 0;
    x = atkRight ? PITCH.w - 8 : 8;
    y = S.ball.y < 280 ? 8 : PITCH.h - 8;
  }
  S.restart = { type: ev.type, team: ev.team, x, y, t: RESTART_PAUSE, label: labels[ev.type] || 'RESTART' };
  S.ball.x = x; S.ball.y = y; S.ball.z = 0;
  S.ball.vx = 0; S.ball.vy = 0; S.ball.vz = 0;
  S.carrier = null;
}

function finishRestart() {
  const r = S.restart;
  S.restart = null;
  // Give the ball to the nearest outfield player of the restarting team.
  let best = null, bestD = Infinity;
  for (const p of S.players) {
    if (p.team !== r.team || p.role === 'GK') continue;
    const d = dist(p.x, p.y, r.x, r.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) {
    best.x = clamp(r.x + (r.team === 0 ? -16 : 16), 20, PITCH.w - 20);
    best.y = clamp(r.y, 20, PITCH.h - 20);
    best.hasBall = true;
    S.carrier = best;
    S.lastTouch = r.team;
    dribbleBall(S);
  }
  S.phase = 'play';
}

function pickControlled() {
  // Auto-switch to the home outfield player nearest the ball.
  let best = null, bestD = Infinity;
  for (const p of S.players) {
    if (p.team !== 0 || p.role === 'GK') continue;
    const d = dist(p.x, p.y, S.ball.x, S.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  S.controlled = best;
}

function humanStep(dt) {
  const c = S.controlled;
  if (!c) return;
  const mv = Input.poll(dt);
  const sprinting = Input.sprinting && (mv.x !== 0 || mv.y !== 0) && c.stamina > 1;
  if (sprinting) c.stamina = Math.max(0, c.stamina - STAMINA_DRAIN * dt);
  else c.stamina = Math.min(100, c.stamina + STAMINA_REGEN * dt);
  let sp = c.speed;
  if (sprinting) sp *= SPRINT_MULT;
  if (c.stamina < 25) sp *= TIRED_MULT;
  if (mv.x !== 0 || mv.y !== 0) {
    c.x = clamp(c.x + mv.x * sp * dt * 60, 14, PITCH.w - 14);
    c.y = clamp(c.y + mv.y * sp * dt * 60, 14, PITCH.h - 14);
    c.faceX = mv.x; c.faceY = mv.y;
    const len = Math.sqrt(mv.x * mv.x + mv.y * mv.y) || 1;
    c.faceX /= len; c.faceY /= len;
  }
  // Pass: keyboard to the best-placed teammate, mouse click toward the click.
  if (Input.consumePass() && S.carrier === c) {
    doPass(S, c, bestPassTarget(S, c));
  }
  const click = Input.consumeClick();
  if (click && S.carrier === c) {
    const px = click.x - OX, py = click.y - OY;
    if (px >= 0 && px <= PITCH.w && py >= 0 && py <= PITCH.h) {
      kick(S, c, px - c.x, py - c.y, 8.5, 1.2);
      AudioSys.pass();
    }
  }
  // Shoot: hold K to charge, release to shoot.
  Input.consumeShootPress();
  S.charging = Input.shooting && S.carrier === c;
  if (Input.consumeShootRelease() && S.carrier === c) {
    const charge = Input.shootHeld;
    Input.shootHeld = 0;
    doShoot(S, c, 55, charge);
    S.charging = false;
  }
}

function update(dt) {
  S.time += dt;
  S.excitement = Math.max(0.15, S.excitement - 0.12 * dt);
  AudioSys.setExcitement(S.excitement);

  if (S.phase === 'title') {
    if (Input.consumeEnter()) startMatch();
    return;
  }
  if (S.phase === 'fulltime') {
    if (Input.consumeEnter() || Input.consumeRestart()) startMatch();
    return;
  }
  if (S.phase === 'goal') {
    S.goalT -= dt;
    stepBall(S, dt);
    if (S.goalT <= 0) {
      resetPositions(S, 1 - S.lastScorer);
      S.phase = 'kickoff';
      S.kickoffT = KICKOFF_PAUSE;
    }
    return;
  }
  if (S.phase === 'kickoff') {
    S.kickoffT -= dt;
    if (S.kickoffT <= 0) S.phase = 'play';
    return;
  }
  // phase === 'play'
  if (S.restart) {
    S.restart.t -= dt;
    // Drift everyone back toward formation while the restart is set.
    for (const p of S.players) {
      const spot = formationSpot(p);
      runToward(p, spot[0], spot[1], p.speed * 0.7, dt);
    }
    if (S.restart.t <= 0) finishRestart();
    return;
  }

  S.clock -= dt;
  if (S.clock <= 0) {
    S.clock = 0;
    S.phase = 'fulltime';
    AudioSys.whistle(true);
    return;
  }

  pickControlled();
  humanStep(dt);
  stepAI(S, dt);
  tryTackle(S);
  if (S.carrier) dribbleBall(S);
  else { stepBall(S, dt); tryTrap(S); }
  if (S.carrier) { /* ball rides with the carrier; no free step */ }
  else {
    const ev = checkBallOut(S);
    if (ev) {
      if (ev.type === 'goal') onGoal(ev.team);
      else beginRestart(ev);
    }
  }
  // Ball still moving after a kick can also go out on the same frame.
  if (!S.carrier && S.phase === 'play' && !S.restart) {
    const ev = checkBallOut(S);
    if (ev) {
      if (ev.type === 'goal') onGoal(ev.team);
      else beginRestart(ev);
    }
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame._last || now)) / 1000 || 0.016);
  frame._last = now;
  if (!S.shotMode) update(dt);
  const ctx = frame._ctx;
  Render.draw(S, ctx);
}

// Boot.
(function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  frame._ctx = ctx;
  S.players = buildPlayers();
  Render.initCrowd(7);
  resetPositions(S, 0);
  Input.init(canvas);
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const seed = parseInt(params.get('seed') || '1', 10);
  if (shot) {
    setupShotScene(S, shot, seed);
  } else {
    S.phase = 'title';
  }
  window.__game = {
    S,
    startMatch,
    version: 'harbor-lights-fc/1.0.0',
  };
  requestAnimationFrame(frame);
})();
