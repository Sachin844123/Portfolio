const ramp = ".:-=+*#%@";
export const entranceDuration = 3300;

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function context2d(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  return ctx;
}

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return context2d(canvas);
}

// Sample in character cells, with rectangular cells matching the font metrics.
// The full-resolution photo is used separately for the final dissolve.
export function preparePortrait(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  compact: boolean,
) {
  const ctx = context2d(canvas);
  const displayWidth = photo.clientWidth;
  const dpr = Math.min(devicePixelRatio || 1, compact ? 1.5 : 2);
  const w = (canvas.width = Math.max(1, Math.round(displayWidth * dpr)));
  const h = (canvas.height = Math.max(1, Math.round(photo.clientHeight * dpr)));
  const cols = Math.max(24, Math.round(displayWidth / (compact ? 2.8 : 2.35)));
  const rows = Math.max(1, Math.round(h / ((w / cols) * 1.48)));
  const cellW = w / cols,
    cellH = h / rows;
  const sample = surface(cols, rows);
  sample.drawImage(photo, 0, 0, cols, rows);
  const pixels = sample.getImageData(0, 0, cols, rows).data;
  const ascii = surface(w, h),
    photoLayer = surface(w, h);
  const mask = sample.createImageData(cols, rows);
  const timings = new Float32Array(cols * rows);
  const light = document.documentElement.dataset.theme === "light";
  const ink = light ? "#171717" : "#efefef";
  const points: {
    x: number;
    y: number;
    fromX: number;
    fromY: number;
    size: number;
    phase: number;
    delay: number;
  }[] = [];
  ascii.font = `500 ${cellW * 1.65}px ${getComputedStyle(canvas).getPropertyValue("--mono") || "monospace"}`;
  ascii.textAlign = "center";
  ascii.textBaseline = "middle";
  ascii.fillStyle = ink;
  for (let i = 0; i < timings.length; i++) {
    const col = i % cols,
      row = Math.floor(i / cols);
    // A diagonal wave with a little variation per character, stable on resize.
    const hash = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    timings[i] =
      (0.65 * row) / rows +
      (0.18 * col) / cols +
      0.11 * (hash - Math.floor(hash));
    const offset = 4 * i,
      alpha = pixels[offset + 3] / 255;
    if (alpha < 0.15) continue;
    const luminance =
      (0.2126 * pixels[offset] +
        0.7152 * pixels[offset + 1] +
        0.0722 * pixels[offset + 2]) /
      255;
    const brightness = ease(Math.pow(luminance, 0.65));
    const tone = light ? 1 - brightness : brightness;
    const x = (col + 0.5) * cellW,
      y = (row + 0.5) * cellH;
    ascii.globalAlpha = alpha * (0.4 + 0.6 * tone);
    ascii.fillText(ramp[Math.round(tone * (ramp.length - 1))], x, y);
    // Keep the fine glyph grid in the cached image. Animate a sparser lattice.
    if ((row + col) % 2) continue;
    points.push({
      x,
      y,
      fromX: Math.random() * w,
      fromY: Math.random() * h,
      size: cellW * (0.25 + 0.86 * tone) * Math.sqrt(alpha),
      phase: Math.random() * Math.PI * 2,
      delay: Math.random() * 0.12,
    });
  }
  function entrance(ms: number) {
    ctx.clearRect(0, 0, w, h);
    const letters = ease((ms - 1500) / 600);
    if (letters < 1) {
      ctx.fillStyle = ink;
      ctx.globalAlpha = (1 - letters) * (0.45 + 0.5 * ease(ms / 450));
      const assembly = Math.max(0, (ms - 300) / 1200);
      for (const p of points) {
        const loose = 1 - ease((assembly - p.delay) / (1 - p.delay));
        const x =
          p.x +
          loose * (p.fromX - p.x + Math.sin(ms * 0.0018 + p.phase) * cellW);
        const y =
          p.y +
          loose * (p.fromY - p.y + Math.cos(ms * 0.0012 + p.phase) * cellH);
        ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = letters;
    if (letters > 0) ctx.drawImage(ascii.canvas, 0, 0);
    ctx.globalAlpha = 1;
    if (ms <= 2500) return;
    const front = ((ms - 2500) / 800) * 1.22;
    for (let i = 0; i < timings.length; i++)
      mask.data[4 * i + 3] = Math.round(
        255 * ease((front - timings[i]) / 0.24),
      );
    sample.putImageData(mask, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(sample.canvas, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    photoLayer.clearRect(0, 0, w, h);
    photoLayer.drawImage(photo, 0, 0, w, h);
    photoLayer.globalCompositeOperation = "destination-in";
    photoLayer.drawImage(sample.canvas, 0, 0, w, h);
    photoLayer.globalCompositeOperation = "source-over";
    ctx.drawImage(photoLayer.canvas, 0, 0);
  }
  function lens(x: number, y: number, strength: number) {
    ctx.clearRect(0, 0, w, h);
    if (strength < 0.002) {
      photo.style.removeProperty("mask-image");
      return;
    }
    const radius = w * 0.13;
    const amount = 0.85 * strength;
    const gradient = ctx.createRadialGradient(
      x * w,
      y * h,
      0,
      x * w,
      y * h,
      radius,
    );
    gradient.addColorStop(0, `rgba(0,0,0,${amount})`);
    gradient.addColorStop(1, "transparent");
    ctx.drawImage(ascii.canvas, 0, 0);
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    photo.style.maskImage = `radial-gradient(circle ${displayWidth * 0.13}px at ${x * 100}% ${y * 100}%,rgba(0,0,0,${1 - amount}),black)`;
  }
  function releaseEntrance() {
    points.length = 0;
    photoLayer.canvas.width = sample.canvas.width = 1;
  }
  return { entrance, lens, releaseEntrance };
}
