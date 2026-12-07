// Players, formations and AI.
function makePlayer(team, role, num, x, y) {
  return {
    team, role, num,
    x, y, vx: 0, vy: 0,
    faceX: TEAMS[team].attack, faceY: 0,
    stamina: 100,
    hasBall: false,
    speed: role === 'FW' ? PLAYER_SPEED * 1.08 : role === 'GK' ? PLAYER_SPEED * 0.92 : PLAYER_SPEED,
    diveT: 0, // goalkeeper dive timer
  };
}

function buildPlayers() {
  const players = [];
  for (let t = 0; t < 2; t++) {
    const mirror = t === 1;
    const mx = (x) => mirror ? PITCH.w - x : x;
    players.push(makePlayer(t, 'GK', 1, mx(FORMATION.GK[0]), FORMATION.GK[1]));
    players.push(makePlayer(t, 'DF', 2, mx(FORMATION.DF[0][0]), FORMATION.DF[0][1]));
    players.push(makePlayer(t, 'DF', 3, mx(FORMATION.DF[1][0]), FORMATION.DF[1][1]));
    players.push(makePlayer(t, 'MF', 8, mx(FORMATION.MF[0]), FORMATION.MF[1]));
    players.push(makePlayer(t, 'FW', 9, mx(FORMATION.FW[0]), FORMATION.FW[1]));
  }
  return players;
}

function formationSpot(p) {
  const mirror = p.team === 1;
  const mx = (x) => mirror ? PITCH.w - x : x;
  if (p.role === 'GK') return [mx(FORMATION.GK[0]), FORMATION.GK[1]];
  if (p.role === 'MF') return [mx(FORMATION.MF[0]), FORMATION.MF[1]];
  if (p.role === 'FW') return [mx(FORMATION.FW[0]), FORMATION.FW[1]];
  const df = p.num === 2 ? FORMATION.DF[0] : FORMATION.DF[1];
  return [mx(df[0]), df[1]];
}

// Move p toward (tx, ty) at `speed` px/frame (scaled by dt*60).
function runToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) return;
  const step = Math.min(d, speed * dt * 60);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.faceX = dx / d; p.faceY = dy / d;
}

// Keep the ball glued to its carrier while dribbling.
function dribbleBall(S) {
  const c = S.carrier;
  if (!c) return;
  const b = S.ball;
  b.x = c.x + c.faceX * 14;
  b.y = c.y + c.faceY * 14;
  b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0;
}

// Best pass target: forward progress + openness - distance.
function bestPassTarget(S, carrier) {
  const mates = S.players.filter((p) => p.team === carrier.team && p !== carrier);
  const atk = TEAMS[carrier.team].attack;
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const fwd = (m.x - carrier.x) * atk;
    let nearestOpp = Infinity;
    for (const o of S.players) {
      if (o.team === carrier.team) continue;
      nearestOpp = Math.min(nearestOpp, dist(m.x, m.y, o.x, o.y));
    }
    const d = dist(carrier.x, carrier.y, m.x, m.y);
    const score = fwd * 1.6 + Math.min(nearestOpp, 120) * 0.9 - d * 0.55;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

function doPass(S, carrier, target) {
  if (!target) return false;
  const lead = 14;
  const tx = target.x + target.faceX * lead;
  const ty = target.y + target.faceY * lead;
  const d = dist(carrier.x, carrier.y, tx, ty);
  const power = clamp(6.5 + d * 0.012, 6.5, 9.5);
  kick(S, carrier, tx - carrier.x, ty - carrier.y, power, 1.2);
  AudioSys.pass();
  return true;
}

function doShoot(S, carrier, aimSpread, charge) {
  const atk = TEAMS[carrier.team].attack;
  const gx = atk > 0 ? PITCH.w + 4 : -4;
  const gy = 280 + (S.rng ? S.rng.range(-aimSpread, aimSpread) : 0);
  const power = 11 + (charge || 0) * 9;
  const lift = 2 + (charge || 0) * 5;
  kick(S, carrier, gx - carrier.x, gy - carrier.y, power, lift);
  AudioSys.kick(0.5 + (charge || 0));
}

function nearestOpponentTo(S, p) {
  let best = null, bestD = Infinity;
  for (const o of S.players) {
    if (o.team === p.team) continue;
    const d = dist(p.x, p.y, o.x, o.y);
    if (d < bestD) { bestD = d; best = o; }
  }
  return { player: best, dist: bestD };
}

// A defender close to the carrier pokes the ball loose.
function tryTackle(S) {
  const c = S.carrier;
  if (!c) return;
  for (const o of S.players) {
    if (o.team === c.team) continue;
    if (dist(o.x, o.y, c.x, c.y) < 26 && S.rng.next() < 0.1) {
      const a = S.rng.range(0, Math.PI * 2);
      const b = S.ball;
      kick(S, c, Math.cos(a), Math.sin(a), 4.5, 0.8);
      AudioSys.kick(0.2);
      return;
    }
  }
}

// One AI tick for every non-human-controlled player.
function stepAI(S, dt) {
  const b = S.ball;
  const carrier = S.carrier;
  const rng = S.rng;
  for (const p of S.players) {
    if (p.team === 0 && p === S.controlled && S.phase === 'play') continue; // human
    const atk = TEAMS[p.team].attack;
    const goalX = atk > 0 ? PITCH.w : 0;
    const ownGoalX = atk > 0 ? 0 : PITCH.w;

    if (p.role === 'GK') {
      // Shadow the ball along the goal line.
      const gy = clamp(b.y, 280 - GOAL_MOUTH / 2 + 8, 280 + GOAL_MOUTH / 2 - 8);
      let tx = ownGoalX + (atk > 0 ? 26 : -26);
      let ty = gy;
      let sp = p.speed;
      // Rush loose balls near the box.
      const looseNear = !carrier && Math.abs(b.x - ownGoalX) < 190 && Math.abs(b.y - 280) < 150;
      if (looseNear) { tx = b.x; ty = b.y; sp = p.speed * 1.25; }
      // Dive at fast incoming shots: intercept the ball's y at the line.
      const incoming = Math.sign(b.vx) === (atk > 0 ? -1 : 1) && Math.abs(b.vx) > 7;
      if (incoming && Math.abs(b.x - ownGoalX) < 320 && b.z < CROSSBAR_Z) {
        const t = Math.abs((ownGoalX - b.x) / (b.vx || 0.001));
        const iy = clamp(b.y + b.vy * t, 280 - GOAL_MOUTH / 2 - 20, 280 + GOAL_MOUTH / 2 + 20);
        tx = ownGoalX + (atk > 0 ? 14 : -14);
        ty = iy;
        sp = p.speed * 1.9;
        p.diveT = 0.25;
      }
      runToward(p, tx, ty, sp, dt);
      continue;
    }

    if (carrier && carrier.team === p.team) {
      // Teammate of the carrier: support run ahead of the ball.
      const spot = formationSpot(p);
      const tx = clamp(spot[0] + atk * 70 + (b.x - 480) * 0.35, 40, PITCH.w - 40);
      const ty = clamp(spot[1] + (b.y - 280) * 0.3, 40, PITCH.h - 40);
      runToward(p, tx, ty, p.speed * 0.9, dt);
      continue;
    }

    if (carrier && carrier.team !== p.team) {
      // Defending: nearest outfield presses the carrier, others hold a line.
      let nearest = true;
      for (const m of S.players) {
        if (m.team !== p.team || m.role === 'GK' || m === p) continue;
        if (dist(m.x, m.y, carrier.x, carrier.y) < dist(p.x, p.y, carrier.x, carrier.y)) { nearest = false; break; }
      }
      if (nearest) {
        runToward(p, carrier.x, carrier.y, p.speed * 1.12, dt);
      } else {
        const spot = formationSpot(p);
        const tx = clamp(spot[0] + (b.x - 480) * 0.3, 40, PITCH.w - 40);
        const ty = clamp(spot[1] + (b.y - 280) * 0.35, 40, PITCH.h - 40);
        runToward(p, tx, ty, p.speed * 0.85, dt);
      }
      continue;
    }

    // Loose ball: nearest player of each team chases it.
    let nearest = true;
    for (const m of S.players) {
      if (m.team !== p.team || m.role === 'GK' || m === p) continue;
      if (dist(m.x, m.y, b.x, b.y) < dist(p.x, p.y, b.x, b.y)) { nearest = false; break; }
    }
    if (nearest) runToward(p, b.x, b.y, p.speed * 1.05, dt);
    else {
      const spot = formationSpot(p);
      runToward(p, spot[0], spot[1], p.speed * 0.8, dt);
    }
  }

  // Carrier decisions (AI carriers only; the human carrier is driven by input).
  if (carrier && carrier.team === 1) {
    const atk = TEAMS[carrier.team].attack;
    const goalX = atk > 0 ? PITCH.w : 0;
    const goalDist = dist(carrier.x, carrier.y, goalX, 280);
    const press = nearestOpponentTo(S, carrier);
    if (press.dist < 42 && rng.next() < 0.12) {
      doPass(S, carrier, bestPassTarget(S, carrier));
      return;
    }
    if (goalDist < 250 && rng.next() < 0.02) {
      doShoot(S, carrier, 55, rng.range(0.2, 0.6));
      return;
    }
    // Dribble upfield, steering around the nearest defender.
    let tx = goalX, ty = 280 + Math.sin(S.time * 1.3 + carrier.num) * 60;
    if (press.player && press.dist < 55) {
      const away = press.player.y > carrier.y ? -1 : 1;
      ty = clamp(carrier.y + away * 70, 40, PITCH.h - 40);
    }
    runToward(carrier, tx, ty, carrier.speed * 0.95, dt);
  } else if (carrier && carrier.team === 0 && carrier !== S.controlled) {
    // Home AI carrier (only when the human is not controlling it): same brain.
    const goalX = PITCH.w;
    const goalDist = dist(carrier.x, carrier.y, goalX, 280);
    const press = nearestOpponentTo(S, carrier);
    if (press.dist < 42 && rng.next() < 0.12) { doPass(S, carrier, bestPassTarget(S, carrier)); return; }
    if (goalDist < 250 && rng.next() < 0.02) { doShoot(S, carrier, 55, rng.range(0.2, 0.6)); return; }
    runToward(carrier, goalX, 280, carrier.speed * 0.95, dt);
  }
}

// Reset everyone to formation spots; `kickoffTeam` gets the ball at centre.
function resetPositions(S, kickoffTeam) {
  for (const p of S.players) {
    const spot = formationSpot(p);
    p.x = spot[0]; p.y = spot[1];
    p.vx = 0; p.vy = 0;
    p.hasBall = false;
    p.stamina = 100;
    p.faceX = TEAMS[p.team].attack; p.faceY = 0;
  }
  // Kick-off taker stands over the ball at centre.
  const taker = S.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  taker.x = 480 - TEAMS[kickoffTeam].attack * 14;
  taker.y = 280;
  const mate = S.players.find((p) => p.team === kickoffTeam && p.role === 'MF');
  mate.x = 480 - TEAMS[kickoffTeam].attack * 60;
  mate.y = 280;
  S.ball.x = 480; S.ball.y = 280; S.ball.z = 0;
  S.ball.vx = 0; S.ball.vy = 0; S.ball.vz = 0;
  S.carrier = taker;
  taker.hasBall = true;
  S.lastTouch = kickoffTeam;
}
