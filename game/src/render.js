// Drawing only: the match state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the
// margin filled with the night-sky backdrop. Everything is canvas shapes:
// a striped pitch in a bouncing crowd, marmots and penguins with kit
// numbers, a pentagon ball, and a scoreboard with the match clock.
import { BALL_R, CROWD_COLOURS, FIELD, FONT, GOAL, PALETTE, PITCH, PLAYER_R, TEAM } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const MOUTH_TOP = PITCH.cy - GOAL.mouth / 2;
const MOUTH_BOT = PITCH.cy + GOAL.mouth / 2;

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  // The crowd: a fixed grid of dots in the four stands, each with its own
  // bounce phase, computed once so a frame allocates nothing.
  const crowd = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  function crowdBand(x0, y0, x1, y1) {
    for (let y = y0; y < y1; y += 15) {
      for (let x = x0; x < x1; x += 15) {
        crowd.push({ x: x + rnd() * 5, y: y + rnd() * 4, c: CROWD_COLOURS[(rnd() * CROWD_COLOURS.length) | 0], ph: rnd() * 6.28 });
      }
    }
  }
  crowdBand(14, 34, FIELD.width - 14, 104);
  crowdBand(14, 632, FIELD.width - 14, 706);
  crowdBand(14, 118, 96, 618);
  crowdBand(FIELD.width - 96, 118, FIELD.width - 14, 618);

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    return {
      x: ((clientX - rect.left) * ratio - view.x) / view.scale,
      y: ((clientY - rect.top) * ratio - view.y) / view.scale,
    };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || 400} ${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || 400} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'center';
    context.fillText(value, x, y);
  }

  function drawStands(time, excited) {
    context.fillStyle = PALETTE.stand;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.standDark;
    context.fillRect(0, 108, FIELD.width, 10);
    context.fillRect(0, 622, FIELD.width, 10);
    const amp = excited ? 5 : 2;
    const speed = excited ? 9 : 4;
    for (const dot of crowd) {
      context.fillStyle = dot.c;
      context.beginPath();
      context.arc(dot.x, dot.y + Math.sin(time * speed + dot.ph) * amp, 4.4, 0, Math.PI * 2);
      context.fill();
    }
    // The banner over the far stand, and flags along the near one.
    context.fillStyle = '#1d2f55';
    context.fillRect(PITCH.cx - 250, 2, 500, 30);
    text('★ TINY CUP ★', PITCH.cx, 25, 24, PALETTE.banner, 'center', 800);
    for (let i = 0; i < 8; i += 1) {
      const x = 150 + i * 140;
      context.fillStyle = i % 2 === 0 ? PALETTE.mar : '#6cb8ff';
      context.beginPath();
      context.moveTo(x, 700);
      context.lineTo(x + 34, 706 + Math.sin(time * 3 + i) * 2);
      context.lineTo(x, 712);
      context.closePath();
      context.fill();
    }
  }

  function line(x1, y1, x2, y2) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function drawPitch() {
    const stripes = 12;
    const w = PITCH.width / stripes;
    for (let i = 0; i < stripes; i += 1) {
      context.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
      context.fillRect(PITCH.left + i * w, PITCH.top, w + 1, PITCH.height);
    }
    context.strokeStyle = PALETTE.line;
    context.lineWidth = 3;
    context.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
    line(PITCH.cx, PITCH.top, PITCH.cx, PITCH.bottom);
    context.beginPath();
    context.arc(PITCH.cx, PITCH.cy, 72, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.line;
    context.beginPath();
    context.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2);
    context.fill();
    drawBox(true);
    drawBox(false);
    // Corner arcs.
    for (const [cx, cy, a0] of [
      [PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
      [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, -Math.PI / 2],
    ]) {
      context.beginPath();
      context.arc(cx, cy, 15, a0, a0 + Math.PI / 2);
      context.stroke();
    }
  }

  /** One penalty area: the big box, the six-yard box, spot and arc. */
  function drawBox(leftSide) {
    const dir = leftSide ? 1 : -1;
    const x0 = leftSide ? PITCH.left : PITCH.right;
    context.strokeRect(Math.min(x0, x0 + dir * 152), PITCH.cy - 152, 152, 304);
    context.strokeRect(Math.min(x0, x0 + dir * 62), PITCH.cy - 84, 62, 168);
    const spotX = x0 + dir * 104;
    context.fillStyle = PALETTE.line;
    context.beginPath();
    context.arc(spotX, PITCH.cy, 4, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    const a0 = leftSide ? -0.93 : Math.PI - 0.93;
    context.arc(spotX, PITCH.cy, 66, a0, a0 + 1.86);
    context.stroke();
  }

  function drawGoal(leftSide) {
    const x0 = leftSide ? PITCH.left - GOAL.depth : PITCH.right;
    const x1 = x0 + GOAL.depth;
    context.fillStyle = 'rgba(244,248,255,0.10)';
    context.fillRect(x0, MOUTH_TOP, GOAL.depth, GOAL.mouth);
    context.strokeStyle = 'rgba(244,248,255,0.45)';
    context.lineWidth = 1;
    for (let x = x0 + 7; x < x1; x += 7) line(x, MOUTH_TOP, x, MOUTH_BOT);
    for (let y = MOUTH_TOP + 7; y < MOUTH_BOT; y += 7) line(x0, y, x1, y);
    context.strokeStyle = '#ffffff';
    context.lineWidth = 4;
    line(x0, MOUTH_TOP, x1, MOUTH_TOP);
    line(x0, MOUTH_BOT, x1, MOUTH_BOT);
    line(leftSide ? x0 : x1, MOUTH_TOP, leftSide ? x0 : x1, MOUTH_BOT);
    for (const py of [MOUTH_TOP, MOUTH_BOT]) {
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(leftSide ? PITCH.left : PITCH.right, py, GOAL.post, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#26324a';
      context.lineWidth = 1.5;
      context.stroke();
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    ball.trail.forEach((t, i) => {
      context.fillStyle = `rgba(255,255,255,${(i / ball.trail.length) * 0.16})`;
      context.beginPath();
      context.arc(t.x, t.y, BALL_R * 0.7, 0, Math.PI * 2);
      context.fill();
    });
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath();
    context.ellipse(ball.x, ball.y + BALL_R * 0.75, BALL_R * 0.9, BALL_R * 0.38, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.ball;
    context.beginPath();
    context.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.ballMark;
    context.lineWidth = 1.4;
    context.stroke();
    context.fillStyle = PALETTE.ballMark;
    context.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = ball.spin + (i / 5) * Math.PI * 2;
      const px = ball.x + Math.cos(a) * BALL_R * 0.42;
      const py = ball.y + Math.sin(a) * BALL_R * 0.42;
      if (i === 0) context.moveTo(px, py); else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
  }

  /** One animal footballer, seen from above: belly toward the facing. */
  function drawAnimal(x, y, face, team, num, scale, lift) {
    const r = PLAYER_R * (scale || 1);
    context.fillStyle = 'rgba(0,0,0,0.28)';
    context.beginPath();
    context.ellipse(x, y + r * 0.8, r * (lift ? 0.7 : 0.95), r * 0.4, 0, 0, Math.PI * 2);
    context.fill();
    const yy = y - (lift || 0);
    const fx = Math.cos(face);
    const fy = Math.sin(face);
    const px = -fy;
    const py = fx;
    if (team === TEAM.MAR) {
      // Marmot: round ears, a stubby tail, cream belly, button nose.
      context.fillStyle = PALETTE.marDark;
      for (const s of [-1, 1]) {
        context.beginPath();
        context.arc(x - fx * r * 0.55 + px * s * r * 0.62, yy - fy * r * 0.55 + py * s * r * 0.62, r * 0.34, 0, Math.PI * 2);
        context.fill();
      }
      context.beginPath();
      context.ellipse(x - fx * r * 1.05, yy - fy * r * 1.05, r * 0.42, r * 0.26, face, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.mar;
      context.beginPath();
      context.arc(x, yy, r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.marBelly;
      context.beginPath();
      context.arc(x + fx * r * 0.3, yy + fy * r * 0.3, r * 0.58, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#5b3413';
      context.beginPath();
      context.arc(x + fx * r * 0.92, yy + fy * r * 0.92, r * 0.16, 0, Math.PI * 2);
      context.fill();
    } else {
      // Penguin: dark back, white belly, orange beak, little flippers.
      context.fillStyle = PALETTE.pen;
      for (const s of [-1, 1]) {
        context.beginPath();
        context.ellipse(x + px * s * r * 0.95, yy + py * s * r * 0.95, r * 0.5, r * 0.24, face + s * 0.5, 0, Math.PI * 2);
        context.fill();
      }
      context.beginPath();
      context.arc(x, yy, r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.penBelly;
      context.beginPath();
      context.arc(x + fx * r * 0.32, yy + fy * r * 0.32, r * 0.6, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.penBeak;
      context.beginPath();
      context.moveTo(x + fx * r * 1.12, yy + fy * r * 1.12);
      context.lineTo(x + fx * r * 0.7 + px * r * 0.24, yy + fy * r * 0.7 + py * r * 0.24);
      context.lineTo(x + fx * r * 0.7 - px * r * 0.24, yy + fy * r * 0.7 - py * r * 0.24);
      context.closePath();
      context.fill();
    }
    if (num !== null && num !== undefined) {
      context.textBaseline = 'middle';
      text(String(num), x + fx * r * 0.18, yy + fy * r * 0.18, r * 0.85, team === TEAM.MAR ? '#7a3c0d' : '#22304d', 'center', 800);
      context.textBaseline = 'alphabetic';
    }
  }

  function drawPlayers(state, time) {
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      const lift = p.celebrate ? Math.abs(Math.sin(time * 7 + p.slot * 1.3)) * 9 : 0;
      if (p === state.controlled && state.phase === 'play') {
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 3;
        context.beginPath();
        context.arc(p.x, p.y, PLAYER_R + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = PALETTE.gold;
        context.beginPath();
        context.moveTo(p.x, p.y - PLAYER_R - 16);
        context.lineTo(p.x - 6, p.y - PLAYER_R - 25);
        context.lineTo(p.x + 6, p.y - PLAYER_R - 25);
        context.closePath();
        context.fill();
      }
      if (p.dive > 0.05) {
        context.save();
        context.translate(p.x, p.y);
        context.rotate(p.vy >= 0 ? Math.PI / 2 : -Math.PI / 2);
        context.scale(1 + p.dive * 0.45, 1 - p.dive * 0.18);
        context.translate(-p.x, -p.y);
        drawAnimal(p.x, p.y, p.face, p.team, p.num, 1, lift);
        context.restore();
      } else {
        drawAnimal(p.x, p.y, p.face, p.team, p.num, 1, lift);
      }
    }
    // The shot-charge meter floats over the carrier while X is held.
    if (state.charge > 0.02 && state.ball.owner === state.controlled) {
      const p = state.controlled;
      const w = 44;
      context.fillStyle = 'rgba(13,21,38,0.75)';
      context.fillRect(p.x - w / 2 - 2, p.y - PLAYER_R - 34, w + 4, 9);
      context.fillStyle = state.charge > 0.8 ? '#ff5a4d' : state.charge > 0.45 ? PALETTE.gold : PALETTE.accent;
      context.fillRect(p.x - w / 2, p.y - PLAYER_R - 32, w * state.charge, 5);
    }
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawHud(state, screen) {
    const minute = Math.min(90, Math.floor(state.clock));
    context.fillStyle = PALETTE.panel;
    roundRect(PITCH.cx - 210, 44, 420, 56, 12);
    context.fill();
    context.strokeStyle = 'rgba(244,248,255,0.25)';
    context.lineWidth = 1.5;
    context.stroke();
    context.fillStyle = PALETTE.mar;
    roundRect(PITCH.cx - 196, 58, 30, 28, 6);
    context.fill();
    context.fillStyle = '#6cb8ff';
    roundRect(PITCH.cx + 166, 58, 30, 28, 6);
    context.fill();
    context.textBaseline = 'middle';
    text('MAR', PITCH.cx - 118, 73, 26, PALETTE.text, 'center', 800);
    text(`${state.score[0]} — ${state.score[1]}`, PITCH.cx, 73, 34, PALETTE.text, 'center', 800);
    text('PEN', PITCH.cx + 118, 73, 26, PALETTE.text, 'center', 800);
    context.textBaseline = 'alphabetic';
    context.fillStyle = PALETTE.gold;
    roundRect(PITCH.cx - 34, 102, 68, 24, 6);
    context.fill();
    text(`${minute}'`, PITCH.cx, 120, 19, '#26324a', 'center', 800);
    if (screen === SCREEN_PLAY) {
      context.fillStyle = 'rgba(13,21,38,0.7)';
      roundRect(18, 44, 150, 30, 8);
      context.fill();
      text('STAMINA', 30, 64, 12, PALETTE.muted, 'left', 700);
      context.fillStyle = '#2a3a5c';
      context.fillRect(92, 55, 62, 8);
      context.fillStyle = state.stamina > 0.25 ? PALETTE.accent : '#ff5a4d';
      context.fillRect(92, 55, 62 * state.stamina, 8);
      text('WASD move · Space pass · hold X shoot · Shift sprint · Q switch · P pause', PITCH.cx, FIELD.height - 12, 15, 'rgba(242,246,255,0.75)', 'center', 600);
    }
  }

  function drawConfetti(state) {
    for (const c of state.confetti) {
      context.save();
      context.translate(c.x, c.y);
      context.rotate(c.rot);
      context.globalAlpha = Math.min(1, c.life);
      context.fillStyle = c.colour;
      context.fillRect(-4, -2.5, 8, 5);
      context.restore();
    }
    context.globalAlpha = 1;
  }

  function drawGoalBanner(state) {
    if (state.phase !== 'goal') return;
    const t = 2.4 - state.phaseTimer;
    const scale = t < 0.18 ? 0.6 + (t / 0.18) * 0.5 : 1.1 - Math.min(0.1, (t - 0.18) * 0.2);
    context.save();
    context.translate(PITCH.cx, PITCH.cy - 60);
    context.scale(scale, scale);
    context.fillStyle = 'rgba(13,21,38,0.55)';
    roundRect(-260, -78, 520, 140, 18);
    context.fill();
    text('GOAL!', 0, 8, 84, PALETTE.gold, 'center', 900);
    const scorer = state.lastScorer === TEAM.MAR ? 'The marmots score!' : 'The penguins score!';
    text(scorer, 0, 44, 24, PALETTE.text, 'center', 700);
    context.restore();
  }

  function drawTitle(time) {
    context.fillStyle = 'rgba(13,21,38,0.62)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(PITCH.cx - 330, 150, 660, 420, 20);
    context.fill();
    context.strokeStyle = 'rgba(255,217,77,0.5)';
    context.lineWidth = 2;
    context.stroke();
    text('TINY CUP', PITCH.cx, 232, 76, PALETTE.gold, 'center', 900);
    text('MARMOT STRIKER', PITCH.cx, 268, 26, PALETTE.text, 'center', 700);
    drawAnimal(PITCH.cx - 120, 330, 0.3, TEAM.MAR, 9, 2.1, Math.abs(Math.sin(time * 3)) * 5);
    drawAnimal(PITCH.cx + 120, 330, Math.PI - 0.3, TEAM.PEN, 9, 2.1, Math.abs(Math.sin(time * 3 + 2)) * 5);
    context.fillStyle = PALETTE.ball;
    context.beginPath();
    context.arc(PITCH.cx, 336, 15, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.ballMark;
    context.stroke();
    text('5v5 arcade soccer: marmots vs penguins, 90 seconds, one tiny trophy.', PITCH.cx, 402, 18, PALETTE.muted, 'center', 600);
    text('WASD / arrows move · Space pass · hold X to charge a shot', PITCH.cx, 434, 17, PALETTE.text, 'center', 600);
    text('Shift sprint · Q switch player · mouse aims · click passes · P pause', PITCH.cx, 460, 17, PALETTE.text, 'center', 600);
    if (Math.floor(time * 1.6) % 2 === 0) {
      text('Press Enter to kick off', PITCH.cx, 522, 26, PALETTE.accent, 'center', 800);
    }
  }

  function drawTrophy(x, y, time) {
    context.save();
    context.translate(x, y);
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.moveTo(-34, -44);
    context.lineTo(34, -44);
    context.lineTo(26, 6);
    context.quadraticCurveTo(0, 20, -26, 6);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 6;
    context.beginPath();
    context.arc(-40, -28, 13, Math.PI * 0.4, Math.PI * 1.5);
    context.stroke();
    context.beginPath();
    context.arc(40, -28, 13, -Math.PI * 0.5, Math.PI * 0.6);
    context.stroke();
    context.fillRect(-6, 14, 12, 16);
    context.fillRect(-24, 30, 48, 9);
    context.fillStyle = '#fff3c4';
    context.beginPath();
    context.arc(-12, -30, 6, 0, Math.PI * 2);
    context.fill();
    for (let i = 0; i < 5; i += 1) {
      const sx = Math.sin(time * 2 + i * 1.7) * 52;
      const sy = -46 + ((time * 22 + i * 19) % 60);
      text('✦', sx, sy, 14, '#fff3c4', 'center', 700);
    }
    context.restore();
  }

  function drawOver(state, time) {
    context.fillStyle = 'rgba(13,21,38,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(PITCH.cx - 300, 140, 600, 440, 20);
    context.fill();
    context.strokeStyle = 'rgba(255,217,77,0.5)';
    context.lineWidth = 2;
    context.stroke();
    text('FULL TIME', PITCH.cx, 208, 40, PALETTE.text, 'center', 900);
    drawTrophy(PITCH.cx, 300, time);
    text(`MAR ${state.score[0]} — ${state.score[1]} PEN`, PITCH.cx, 410, 44, PALETTE.gold, 'center', 900);
    const verdict = state.score[0] > state.score[1]
      ? 'The marmots lift the Tiny Cup!'
      : state.score[1] > state.score[0]
        ? 'The penguins take the Tiny Cup home.'
        : 'Honours even — the cup is shared.';
    text(verdict, PITCH.cx, 452, 22, PALETTE.text, 'center', 700);
    const winner = state.score[1] > state.score[0] ? TEAM.PEN : TEAM.MAR;
    drawAnimal(PITCH.cx - 190, 360, 0.4, winner, 9, 1.7, Math.abs(Math.sin(time * 6)) * 8);
    drawAnimal(PITCH.cx + 190, 360, Math.PI - 0.4, winner, 8, 1.7, Math.abs(Math.sin(time * 6 + 1.5)) * 8);
    if (Math.floor(time * 1.6) % 2 === 0) {
      text('Press Enter to play again', PITCH.cx, 528, 24, PALETTE.accent, 'center', 800);
    }
  }

  function drawPaused() {
    context.fillStyle = 'rgba(13,21,38,0.6)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', PITCH.cx, PITCH.cy - 8, 54, PALETTE.text, 'center', 900);
    text('Press P to play on', PITCH.cx, PITCH.cy + 36, 22, PALETTE.muted, 'center', 600);
  }

  /** Paint one frame: stands, pitch, goals, players, ball, then the screen. */
  function draw(state, screen, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawStands(time, state.phase === 'goal' || screen === SCREEN_OVER);
    drawPitch();
    drawGoal(true);
    drawGoal(false);
    drawPlayers(state, time);
    drawBall(state);
    drawConfetti(state);
    drawHud(state, screen);
    drawGoalBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(time);
    else if (screen === SCREEN_OVER) drawOver(state, time);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
