import { drawCutGlyph, drawIcon } from './icon.js';

const FONT = '"DejaVu Sans Mono", Menlo, Consolas, monospace';
const canvas = document.querySelector('canvas');

async function load(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function start(width, height) {
  Object.assign(canvas, { width, height });
  return canvas.getContext('2d');
}

function text(ctx, value, x, y, size, { colour = '#eafff0', glow = 1, weight = 700, spacing = 0 } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.letterSpacing = `${spacing}px`;
  ctx.fillStyle = colour;
  ctx.shadowColor = '#00ff55';
  for (const blur of [size * 0.7, size * 0.2]) {
    ctx.shadowBlur = blur * glow;
    ctx.fillText(value, x, y);
  }
  ctx.shadowBlur = 0;
}

export const icon = (size) => drawIcon(canvas, size);

// A real screenshot, with a line about it at the bottom.
export async function screenshot(url, title, detail) {
  const image = await load(url);
  const { width, height } = image;
  const ctx = start(width, height);
  ctx.drawImage(image, 0, 0);
  const shade = ctx.createLinearGradient(0, height * 0.7, 0, height);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(0.55, 'rgba(0,0,0,0.86)');
  shade.addColorStop(1, 'rgba(0,0,0,0.95)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, height * 0.7, width, height * 0.3);
  ctx.textAlign = 'left';
  text(ctx, title, 56, height - 88, 46);
  text(ctx, detail, 58, height - 46, 21, { colour: '#4fe07e', glow: 0.4, weight: 400 });
}

// The same instant in every colour, in slanted strips.
export async function colours(urls) {
  const images = await Promise.all(urls.map(load));
  const { width, height } = images[0];
  const ctx = start(width, height);
  const lean = 150;
  const step = (width + lean) / images.length;
  images.forEach((image, i) => {
    const left = i * step - lean;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(left + lean + (i ? 2 : -lean), 0);
    ctx.lineTo(left + step + lean - 2, 0);
    ctx.lineTo(left + step - 2, height);
    ctx.lineTo(left + (i ? 2 : -lean), height);
    ctx.clip();
    ctx.drawImage(image, 0, 0);
    ctx.restore();
  });
  return canvas.toDataURL();
}

// The name in front of the rain, all of it cut in two like the extension does.
export async function banner(url, width, height, compact) {
  const rain = await load(url);
  const scene = document.createElement('canvas');
  Object.assign(scene, { width, height });
  const s = scene.getContext('2d');
  s.drawImage(rain, 0, 0, width, height);
  const cx = compact ? width / 2 : width * 0.25;
  const cy = compact ? height * 0.4 : height / 2;
  const dark = s.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * 0.6);
  dark.addColorStop(0, 'rgba(0,8,3,0.86)');
  dark.addColorStop(0.65, 'rgba(0,8,3,0.62)');
  dark.addColorStop(1, 'rgba(0,8,3,0.05)');
  s.fillStyle = dark;
  s.fillRect(0, 0, width, height);
  const size = compact ? height * 0.62 : height * 0.74;
  s.save();
  s.translate(cx - size / 2, cy - size / 2);
  s.scale(size / 100, size / 100);
  drawCutGlyph(s, { whole: true, scale: size / 100 });
  s.restore();
  if (compact) {
    s.textAlign = 'center';
    text(s, 'Matrix Rain New Tab', width / 2, height * 0.88, height * 0.095);
  } else {
    s.textAlign = 'left';
    const x = width * 0.43;
    text(s, 'Matrix Rain', x, height * 0.45, height * 0.17);
    text(s, 'New Tab', x, height * 0.64, height * 0.17);
    text(s, 'Stop time. Cut the code. Type anything.', x + 4, height * 0.77, height * 0.05, { colour: '#4fe07e', glow: 0.4, weight: 400 });
  }

  const ctx = start(width, height);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  // Steep enough to pass over the name, not through it.
  const angle = compact ? -0.36 : -0.56;
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const slip = height * (compact ? 0.035 : 0.028);
  const gap = height * 0.006;
  const [px, py] = [cx, cy + size * 0.03];
  const far = width * 3;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(ux * slip * side - uy * gap * side, uy * slip * side + ux * gap * side);
    ctx.beginPath();
    ctx.moveTo(px - ux * far, py - uy * far);
    ctx.lineTo(px + ux * far, py + uy * far);
    ctx.lineTo(px + ux * far - uy * far * side, py + uy * far + ux * far * side);
    ctx.lineTo(px - ux * far - uy * far * side, py - uy * far + ux * far * side);
    ctx.clip();
    ctx.drawImage(scene, 0, 0);
    ctx.restore();
  }
  ctx.translate(px, py);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'lighter';
  for (const [half, colour] of [[height * 0.07, '0,190,70'], [height * 0.006, '235,255,240']]) {
    const light = ctx.createLinearGradient(0, -half, 0, half);
    light.addColorStop(0, `rgba(${colour},0)`);
    light.addColorStop(0.5, `rgba(${colour},0.95)`);
    light.addColorStop(1, `rgba(${colour},0)`);
    ctx.fillStyle = light;
    ctx.fillRect(-far, -half, far * 2, half * 2);
  }
}
