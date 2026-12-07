// All drawing. DRAW ORDER matters: drawPitch fills the whole canvas, so
// it goes FIRST, then the crowd, then goals / players / ball, then HUD.
const Render = {
  crowd: [],

  initCrowd(seed) {
    const rng = makeRng(seed || 7);
    this.crowd = [];
    const cols = ['#17b8a6', '#e4572e', '#f4d35e', '#f7f7f7', '#8ecae6', '#ffb703', '#e0e0e0'];
    for (let i = 0; i < 520; i++) {
      let x, y;
      const band = rng.next();
      if (band < 0.36) { x = rng.range(8, 1272); y = rng.range(10, 68); }
      else if (band < 0.72) { x = rng.range(8, 1272); y = rng.range(654, 712); }
      else if (band < 0.86) { x = rng.range(8, 148); y = rng.range(80, 640); }
      else { x = rng.range(1132, 1272); y = rng.range(80, 640); }
      this.crowd.push({
        x, y,
        c: cols[rng.int(0, cols.length - 1)],
        r: rng.range(2.2, 4.2),
        ph: rng.range(0, Math.PI * 2),
        amp: rng.range(0.5, 1.6),
      });
    }
  },

  px(x) { return OX + x; },
  py(y) { return OY + y; },

  draw(S, ctx) {
    this.drawPitch(ctx);
    this.drawCrowd(S, ctx);
    this.drawGoals(ctx);
    this.drawPlayers(S, ctx);
    this.drawBall(S, ctx);
    this.drawHUD(S, ctx);
    if (S.phase === 'goal') this.drawBanner(S, ctx);
    if (S.phase === 'title') this.drawTitle(S, ctx);
    if (S.phase === 'fulltime') this.drawFullTime(S, ctx);
    if (S.phase === 'kickoff') this.drawCentreLabel(S, ctx, 'KICK-OFF');
    if (S.restart) this.drawCentreLabel(S, ctx, S.restart.label);
  },

  drawPitch(ctx) {
    // Surround (stands base) fills the whole canvas first.
    ctx.fillStyle = '#0c2e2a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    // Pitch grass with mowing stripes.
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e5f' : '#2a8f56';
      ctx.fillRect(OX + (i * PITCH.w) / 12, OY, PITCH.w / 12 + 1, PITCH.h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(OX, OY, PITCH.w, PITCH.h);
    // Halfway line + centre circle + spot.
    ctx.beginPath(); ctx.moveTo(OX + PITCH.w / 2, OY); ctx.lineTo(OX + PITCH.w / 2, OY + PITCH.h); ctx.stroke();
    ctx.beginPath(); ctx.arc(OX + PITCH.w / 2, OY + PITCH.h / 2, 70, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(OX + PITCH.w / 2, OY + PITCH.h / 2, 3, 0, Math.PI * 2); ctx.fill();
    // Penalty boxes.
    ctx.strokeRect(OX, OY + 140, 120, 280);
    ctx.strokeRect(OX + PITCH.w - 120, OY + 140, 120, 280);
    ctx.strokeRect(OX, OY + 205, 52, 150);
    ctx.strokeRect(OX + PITCH.w - 52, OY + 205, 52, 150);
    // Penalty spots + arcs.
    ctx.beginPath(); ctx.arc(OX + 88, OY + 280, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(OX + PITCH.w - 88, OY + 280, 3, 0, Math.PI * 2); ctx.fill();
    // Corner arcs: quarter circles, one per corner.
    const corners = [
      [OX, OY, 0], [OX + PITCH.w, OY, Math.PI / 2],
      [OX + PITCH.w, OY + PITCH.h, Math.PI], [OX, OY + PITCH.h, -Math.PI / 2],
    ];
    for (const [cx, cy, a0] of corners) {
      ctx.beginPath(); ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2); ctx.stroke();
    }
  },

  drawCrowd(S, ctx) {
    const t = S.time;
    for (const d of this.crowd) {
      const sway = Math.sin(t * 1.8 + d.ph) * 1.2 * d.amp;
      const jump = S.excitement * Math.abs(Math.sin(t * 6 + d.ph)) * 7 * d.amp;
      ctx.fillStyle = d.c;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(d.x + sway, d.y - jump, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  drawGoals(ctx) {
    // Nets behind each goal line, posts at the mouth corners.
    for (const side of [0, 1]) {
      const gx = side === 0 ? OX : OX + PITCH.w;
      const dir = side === 0 ? -1 : 1;
      const top = OY + 280 - GOAL_MOUTH / 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(gx + dir * (i * GOAL_DEPTH) / 5, top);
        ctx.lineTo(gx + dir * (i * GOAL_DEPTH) / 5, top + GOAL_MOUTH);
        ctx.stroke();
      }
      for (let i = 1; i < 6; i++) {
        const y = top + (i * GOAL_MOUTH) / 6;
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + dir * GOAL_DEPTH, y); ctx.stroke();
      }
      ctx.fillStyle = '#f8f8f8';
      ctx.fillRect(gx - 3, top - 3, 6, 6);
      ctx.fillRect(gx - 3, top + GOAL_MOUTH - 3, 6, 6);
      ctx.fillRect(gx + dir * GOAL_DEPTH - 3, top - 3, 6, 6);
      ctx.fillRect(gx + dir * GOAL_DEPTH - 3, top + GOAL_MOUTH - 3, 6, 6);
      ctx.strokeStyle = '#f8f8f8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx + dir * GOAL_DEPTH, top); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx, top + GOAL_MOUTH); ctx.lineTo(gx + dir * GOAL_DEPTH, top + GOAL_MOUTH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx + dir * GOAL_DEPTH, top); ctx.lineTo(gx + dir * GOAL_DEPTH, top + GOAL_MOUTH); ctx.stroke();
    }
  },

  drawPlayers(S, ctx) {
    for (const p of S.players) {
      const cx = this.px(p.x), cy = this.py(p.y);
      const team = TEAMS[p.team];
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(cx + 2, cy + 9, PLAYER_R, 5, 0, 0, Math.PI * 2); ctx.fill();
      // Body.
      ctx.fillStyle = p.role === 'GK' ? '#f4d35e' : team.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, PLAYER_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Facing tick.
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + p.faceX * (PLAYER_R + 4), cy + p.faceY * (PLAYER_R + 4)); ctx.stroke();
      // Number.
      ctx.fillStyle = p.role === 'GK' ? '#222' : '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(p.num), cx, cy + 0.5);
      // Controlled-player ring.
      if (p === S.controlled && S.phase === 'play') {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx, cy, PLAYER_R + 5, 0, Math.PI * 2); ctx.stroke();
        // Stamina bar.
        const w = 30;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(cx - w / 2, cy + PLAYER_R + 8, w, 4);
        ctx.fillStyle = p.stamina > 25 ? '#7CFC00' : '#ff5a3c';
        ctx.fillRect(cx - w / 2, cy + PLAYER_R + 8, (w * p.stamina) / 100, 4);
      }
    }
    // Shot-charge meter above the shooter.
    if (S.charging && S.carrier) {
      const cx = this.px(S.carrier.x), cy = this.py(S.carrier.y) - PLAYER_R - 16;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(cx - 25, cy - 5, 50, 8);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(cx - 25, cy - 5, 50 * (Input.shootHeld / MAX_CHARGE), 8);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      ctx.strokeRect(cx - 25, cy - 5, 50, 8);
    }
  },

  drawBall(S, ctx) {
    const b = S.ball;
    const cx = this.px(b.x), cy = this.py(b.y);
    const lift = b.z * 0.9;
    const shadowScale = clamp(1 - b.z / 90, 0.4, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, BALL_R * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy - lift, BALL_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(cx - 2, cy - lift - 1, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 3, cy - lift + 2, 1.6, 0, Math.PI * 2); ctx.fill();
  },

  drawHUD(S, ctx) {
    // Scoreboard pill, top centre: score on top, clock below, inside the pill.
    const label = TEAMS[0].short + '  ' + S.score[0] + ' : ' + S.score[1] + '  ' + TEAMS[1].short;
    ctx.font = 'bold 22px sans-serif';
    const w = ctx.measureText(label).width + 90;
    const x0 = CANVAS_W / 2 - w / 2;
    ctx.fillStyle = 'rgba(10,20,18,0.85)';
    ctx.beginPath();
    ctx.roundRect(x0, 10, w, 62, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#17b8a6';
    ctx.fillRect(x0 + 14, 22, 10, 16);
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(x0 + w - 24, 22, 10, 16);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, CANVAS_W / 2 + 8, 31);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(fmtClock(S.clock), CANVAS_W / 2 + 8, 58);
    // One bottom line: phase label left, controls right.
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'left';
    const phase = S.phase === 'play' ? '2nd half — play on' : S.phase;
    ctx.fillText(phase.toUpperCase(), 20, CANVAS_H - 16);
    ctx.textAlign = 'right';
    ctx.fillText('WASD move · Space/J pass · Click pass · K shoot · Shift sprint · M mute', CANVAS_W - 20, CANVAS_H - 16);
  },

  drawBanner(S, ctx) {
    ctx.save();
    ctx.translate(CANVAS_W / 2, 300);
    ctx.rotate(-0.03);
    ctx.font = 'bold 92px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillText('GOAL!', 6, 8);
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 3;
    ctx.strokeText('GOAL!', 0, 0);
    ctx.fillText('GOAL!', 0, 0);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(TEAMS[S.lastScorer].name + '  ' + S.score[0] + ' — ' + S.score[1], 0, 72);
    ctx.restore();
  },

  drawCentreLabel(S, ctx, text) {
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText(text, CANVAS_W / 2 + 3, 303);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, CANVAS_W / 2, 300);
  },

  drawTitle(S, ctx) {
    ctx.fillStyle = 'rgba(6,24,20,0.72)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5fe3d2';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('HARBOR LIGHTS FC', CANVAS_W / 2, 240);
    ctx.fillStyle = '#ffb703';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('5-a-side under the harbor lights', CANVAS_W / 2, 292);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Harbor Lights FC  vs  Cinder Foxes', CANVAS_W / 2, 350);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Press Enter to kick off', CANVAS_W / 2, 430);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '16px sans-serif';
    ctx.fillText('WASD / arrows — move   ·   Space / J — pass   ·   Click — pass there', CANVAS_W / 2, 486);
    ctx.fillText('K — shoot (hold to charge)   ·   Shift — sprint   ·   M — mute', CANVAS_W / 2, 514);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '14px sans-serif';
    ctx.fillText('First to the final whistle wins · 3:00 on the clock', CANVAS_W / 2, 560);
  },

  drawFullTime(S, ctx) {
    ctx.fillStyle = 'rgba(6,24,20,0.78)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('FULL TIME', CANVAS_W / 2, 250);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('HAR ' + S.score[0] + ' — ' + S.score[1] + ' CIN', CANVAS_W / 2, 330);
    const res = S.score[0] > S.score[1] ? 'Harbor Lights FC win the night!' :
      S.score[0] < S.score[1] ? 'Cinder Foxes take it — run it back?' : 'Honours even under the lights.';
    ctx.fillStyle = '#5fe3d2';
    ctx.font = '22px sans-serif';
    ctx.fillText(res, CANVAS_W / 2, 392);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Press R or Enter to play again', CANVAS_W / 2, 460);
  },
};
