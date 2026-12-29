// ネ as strokes on a 100 x 100 grid, so that it does not depend on any font.
const STROKES = [
  [[45, 9], [54, 20]],
  [[20, 31], [77, 31], [50, 55], [14, 75]],
  [[50, 53], [50, 95]],
  [[60, 55], [85, 72]],
];
const ANGLE = -0.42;

function strokeGlyph(ctx, width, style) {
  ctx.lineWidth = width;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = style;
  for (const [first, ...rest] of STROKES) {
    ctx.beginPath();
    ctx.moveTo(...first);
    for (const point of rest) ctx.lineTo(...point);
    ctx.stroke();
  }
}

// Draws on a 100 x 100 grid, cut in two along a diagonal, halves slid apart.
export function drawCutGlyph(ctx, { slip = 7, gap = 2.4, whole = false, weight = 11, glow = 1, scale = 1 } = {}) {
  const ux = Math.cos(ANGLE);
  const uy = Math.sin(ANGLE);
  // A whole glyph has one side and no clip.
  for (const side of whole ? [0] : [-1, 1]) {
    ctx.save();
    ctx.translate(ux * slip * side - uy * gap * side, uy * slip * side + ux * gap * side);
    ctx.beginPath();
    ctx.moveTo(50 - ux * 200, 52 - uy * 200);
    ctx.lineTo(50 + ux * 200, 52 + uy * 200);
    ctx.lineTo(50 + ux * 200 - uy * 200 * side, 52 + uy * 200 + ux * 200 * side);
    ctx.lineTo(50 - ux * 200 - uy * 200 * side, 52 - uy * 200 + ux * 200 * side);
    if (!whole) ctx.clip();
    if (glow) {
      ctx.shadowColor = '#00ff55';
      ctx.shadowBlur = 16 * scale * glow;
      strokeGlyph(ctx, weight, '#00c93f');
      ctx.shadowBlur = 6 * scale * glow;
    }
    const light = ctx.createLinearGradient(20, 5, 75, 100);
    light.addColorStop(0, '#f2fff5');
    light.addColorStop(0.45, '#7dffa3');
    light.addColorStop(1, '#00d747');
    strokeGlyph(ctx, weight, light);
    ctx.restore();
  }
}

export function drawBlade(ctx, { length = 62, half = 1.1, glow = 9, level = 1 } = {}) {
  ctx.save();
  ctx.translate(50, 52);
  ctx.rotate(ANGLE);
  ctx.globalCompositeOperation = 'lighter';
  for (const [height, strength] of [[glow, 0.55], [half, 1]]) {
    ctx.save();
    ctx.scale(length, height);
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    const colour = height === half ? '255,255,255' : '0,255,90';
    light.addColorStop(0, `rgba(${colour},${strength * level})`);
    light.addColorStop(0.6, `rgba(${colour},${strength * level * 0.55})`);
    light.addColorStop(1, `rgba(${colour},0)`);
    ctx.fillStyle = light;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.restore();
}

export function drawIcon(canvas, size) {
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  // The store wants 16 transparent pixels around the 128 icon. In the toolbar
  // and in the tab every pixel counts.
  const margin = size >= 128 ? size / 8 : size >= 48 ? 1 : 0;
  const side = size - 2 * margin;
  const small = size <= 32;
  const tiny = size <= 16;
  ctx.save();
  ctx.translate(margin, margin);
  ctx.scale(side / 100, side / 100);
  ctx.beginPath();
  ctx.roundRect(0, 0, 100, 100, 22);
  ctx.clip();
  const back = ctx.createRadialGradient(50, 45, 5, 50, 50, 78);
  back.addColorStop(0, '#06381a');
  back.addColorStop(0.65, '#02150a');
  back.addColorStop(1, '#000603');
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, 100, 100);
  if (!small) {
    // Rain behind the glyph.
    [[9, 8, 40], [19, 50, 98], [29, -5, 22], [71, 78, 104], [82, 4, 34], [92, 30, 88]].forEach(([x, from, to]) => {
      for (let y = from; y < to; y += 7) {
        ctx.fillStyle = `rgba(0,255,90,${0.08 + 0.42 * ((y - from) / (to - from)) ** 2})`;
        ctx.fillRect(x - 2, y, 4, 4.4);
      }
    });
  }
  ctx.save();
  ctx.translate(50, 50);
  ctx.scale(small ? 0.94 : 0.8, small ? 0.94 : 0.8);
  ctx.translate(-50, -52);
  drawCutGlyph(ctx, { scale: side / 100, slip: small ? 5 : 7, gap: small ? 3.4 : 2.4, weight: small ? 14 : 11.5, whole: tiny, glow: small ? 0.5 : 1 });
  ctx.restore();
  if (size >= 48) drawBlade(ctx, { length: 72, half: 1.2, glow: 8 });
  ctx.restore();
  // A thin rim, so that it stands out on dark toolbars too.
  ctx.beginPath();
  ctx.roundRect(margin + 0.5, margin + 0.5, side - 1, side - 1, side * 0.22);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(80,255,140,0.35)';
  ctx.stroke();
}
