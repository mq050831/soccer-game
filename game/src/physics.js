// Ball physics. Velocities are per-frame units at 60fps, so every step
// scales by dt*60 — without that the ball crawls at ~12 px/s.
function stepBall(S, dt) {
  const k = dt * 60;
  const b = S.ball;
  b.x += b.vx * k;
  b.y += b.vy * k;
  b.vz -= GRAVITY * k;
  b.z += b.vz * k;
  if (b.z <= 0) {
    b.z = 0;
    if (Math.abs(b.vz) > 1.2) { b.vz = -b.vz * 0.45; AudioSys.bounce(); }
    else b.vz = 0;
  }
  const f = Math.pow(BALL_FRICTION, k);
  b.vx *= f; b.vy *= f;

  // Posts: bounce the ball off the four post points.
  for (const p of S.posts) {
    const dx = b.x - p.x, dy = b.y - p.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const min = BALL_R + POST_R;
    if (d < min && d > 0.001 && b.z < CROSSBAR_Z) {
      const nx = dx / d, ny = dy / d;
      const dot = b.vx * nx + b.vy * ny;
      if (dot < 0) {
        b.vx -= 2 * dot * nx;
        b.vy -= 2 * dot * ny;
        b.vx *= 0.85; b.vy *= 0.85;
        b.x = p.x + nx * min; b.y = p.y + ny * min;
        AudioSys.post();
      }
    }
  }
}

// Kick the ball in direction (dx, dy) (unit-ish) at `power` px/frame,
// with optional lift vz. ALWAYS clears possession — the carrier must
// stop owning the ball once it is flying, or dribbling snaps it back.
function kick(S, carrier, dx, dy, power, lift) {
  const b = S.ball;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  b.vx = (dx / len) * power;
  b.vy = (dy / len) * power;
  b.vz = lift || 0;
  b.z = Math.max(b.z, 0);
  if (carrier) carrier.hasBall = false;
  S.carrier = null;
  S.lastTouch = carrier ? carrier.team : S.lastTouch;
}

// Where the goal mouths are, in pitch space.
function goalMouth() { return { top: 280 - GOAL_MOUTH / 2, bottom: 280 + GOAL_MOUTH / 2 }; }

// Check goals and out-of-play. Returns an event object or null.
// Events: {type:'goal', team} | {type:'throwin', team, x, y}
//         | {type:'goalkick', team} | {type:'corner', team}
function checkBallOut(S) {
  const b = S.ball;
  const m = goalMouth();
  // Crossed a goal line inside the mouth and under the bar: goal.
  if (b.x < 0 && b.y > m.top && b.y < m.bottom && b.z < CROSSBAR_Z) return { type: 'goal', team: 1 };
  if (b.x > PITCH.w && b.y > m.top && b.y < m.bottom && b.z < CROSSBAR_Z) return { type: 'goal', team: 0 };
  // Behind a goal (outside the mouth, past the line): goal kick or corner.
  if (b.x < -GOAL_DEPTH || b.x > PITCH.w + GOAL_DEPTH) {
    const attacking = b.x < 0 ? 1 : 0; // team attacking that goal
    if (S.lastTouch === attacking) return { type: 'goalkick', team: 1 - attacking };
    return { type: 'corner', team: attacking };
  }
  if (b.x < 0 || b.x > PITCH.w) {
    // Between line and depth, outside the mouth: still behind-goal play.
    if (b.y <= m.top || b.y >= m.bottom) {
      const attacking = b.x < 0 ? 1 : 0;
      if (S.lastTouch === attacking) return { type: 'goalkick', team: 1 - attacking };
      return { type: 'corner', team: attacking };
    }
  }
  // Touchlines: throw-in for the team that did NOT touch it last.
  if (b.y < 0) return { type: 'throwin', team: 1 - S.lastTouch, x: clamp(b.x, 30, PITCH.w - 30), y: 6 };
  if (b.y > PITCH.h) return { type: 'throwin', team: 1 - S.lastTouch, x: clamp(b.x, 30, PITCH.w - 30), y: PITCH.h - 6 };
  return null;
}

// A loose ball is trapped when it is slow and a player is close.
function tryTrap(S) {
  const b = S.ball;
  if (S.carrier) return;
  const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (speed >= TRAP_SPEED) return;
  let best = null, bestD = KICK_RANGE + 8;
  for (const p of S.players) {
    if (p.role === 'GK' && b.z > 4) continue; // keepers don't catch high balls
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) {
    best.hasBall = true;
    S.carrier = best;
    S.lastTouch = best.team;
    b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0;
  }
}
