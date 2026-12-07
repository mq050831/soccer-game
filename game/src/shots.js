// Frozen deterministic scenes for screenshots (?shot=start|play|goal|end&seed=1).
function setupShotScene(S, shot, seed) {
  const rng = makeRng(seed || 1);
  S.rng = rng;
  S.shotMode = true;
  Render.initCrowd(seed || 1);
  if (shot === 'start') {
    S.phase = 'title';
    S.score = [0, 0];
    S.clock = MATCH_SECONDS;
    resetPositions(S, 0);
    S.excitement = 0.25;
    return;
  }
  if (shot === 'play') {
    S.phase = 'play';
    S.score = [1, 0];
    S.clock = 84; // 01:24 left
    resetPositions(S, 0);
    // Home FW driving at the box with the ball; defenders closing in.
    const fw = S.players.find((p) => p.team === 0 && p.role === 'FW');
    fw.x = 700; fw.y = 268; fw.faceX = 1; fw.faceY = 0.1;
    fw.hasBall = true;
    S.carrier = fw;
    S.controlled = fw;
    const mf = S.players.find((p) => p.team === 0 && p.role === 'MF');
    mf.x = 620; mf.y = 360;
    const df = S.players.find((p) => p.team === 1 && p.role === 'DF' && p.num === 2);
    df.x = 745; df.y = 300;
    const df2 = S.players.find((p) => p.team === 1 && p.role === 'DF' && p.num === 3);
    df2.x = 780; df2.y = 210;
    const gk = S.players.find((p) => p.team === 1 && p.role === 'GK');
    gk.x = 915; gk.y = 268;
    dribbleBall(S);
    S.excitement = 0.45;
    return;
  }
  if (shot === 'goal') {
    S.phase = 'goal';
    S.score = [2, 0];
    S.clock = 61;
    S.lastScorer = 0;
    S.goalT = 2.0;
    resetPositions(S, 1);
    S.ball.x = 952; S.ball.y = 262; S.ball.z = 4;
    S.ball.vx = 0; S.ball.vy = 0; S.ball.vz = 0;
    S.carrier = null;
    S.excitement = 1;
    return;
  }
  if (shot === 'end') {
    S.phase = 'fulltime';
    S.score = [2, 1];
    S.clock = 0;
    resetPositions(S, 0);
    S.excitement = 0.3;
    return;
  }
  // Unknown shot name: fall back to the title scene.
  setupShotScene(S, 'start', seed);
}
