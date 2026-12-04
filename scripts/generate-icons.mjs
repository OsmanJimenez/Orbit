/**
 * Generates crisp anti-aliased PNG PWA icons for Orbit using pure Node.js (zero extra deps).
 * Renders the Orbit emblem: dark slate surface (#0F172A), central luminous nucleus (#F8FAFC),
 * tilted elliptical orbit ring (#CBD5E1), and cobalt satellite node (#3B82F6).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function blend(dst, idx, r, g, b, a) {
  if (a <= 0) return;
  const alpha = Math.min(1, Math.max(0, a));
  const inv = 1 - alpha;
  dst[idx] = Math.round(r * alpha + dst[idx] * inv);
  dst[idx + 1] = Math.round(g * alpha + dst[idx + 1] * inv);
  dst[idx + 2] = Math.round(b * alpha + dst[idx + 2] * inv);
  dst[idx + 3] = 255;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function renderOrbitIcon(size, maskable) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const scale = maskable ? 0.72 : 0.86;
  const angle = (-28 * Math.PI) / 180;
  const cosA = Math.cos(-angle);
  const sinA = Math.sin(-angle);

  const rx = size * 0.36 * scale;
  const ry = size * 0.165 * scale;
  const strokeHalf = Math.max(1.8, size * 0.026 * scale);
  const coreR = size * 0.145 * scale;
  const satR = size * 0.068 * scale;

  // Satellite sits on ellipse at theta = -0.35 rad
  const satLocalX = rx * Math.cos(-0.22);
  const satLocalY = ry * Math.sin(-0.22);
  const satX = cx + satLocalX * Math.cos(angle) - satLocalY * Math.sin(angle);
  const satY = cy + satLocalX * Math.sin(angle) + satLocalY * Math.cos(angle);

  const cornerR = maskable ? 0 : size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;

      // Rounded rect alpha for non-maskable icons
      let bgAlpha = 1;
      if (!maskable && cornerR > 0) {
        const dx = Math.max(0, Math.abs(x + 0.5 - cx) - (cx - cornerR));
        const dy = Math.max(0, Math.abs(y + 0.5 - cy) - (cy - cornerR));
        const d = Math.hypot(dx, dy) - cornerR;
        bgAlpha = 1 - smoothstep(-1, 1, d);
      }

      if (bgAlpha <= 0) {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
        continue;
      }

      // Deep architectural slate background (#0F172A -> subtle vertical tone shift #131D33)
      const gradT = y / size;
      rgba[idx] = Math.round(15 + gradT * 5);
      rgba[idx + 1] = Math.round(23 + gradT * 7);
      rgba[idx + 2] = Math.round(42 + gradT * 10);
      rgba[idx + 3] = Math.round(bgAlpha * 255);

      const px = x + 0.5 - cx;
      const py = y + 0.5 - cy;

      // Rotated coords for ellipse
      const ex = px * cosA - py * sinA;
      const ey = px * sinA + py * cosA;
      const norm = Math.hypot(ex / rx, ey / ry);
      // Approximate signed distance to ellipse boundary
      const gradLen = Math.hypot(ex / (rx * rx), ey / (ry * ry)) || 1;
      const ellipseDist = Math.abs(norm - 1) / (gradLen * Math.max(0.0001, norm));
      const ringAlpha = 1 - smoothstep(strokeHalf - 1.2, strokeHalf + 1.2, ellipseDist);
      if (ringAlpha > 0) {
        blend(rgba, idx, 226, 232, 240, ringAlpha * 0.92 * bgAlpha);
      }

      // Central nucleus
      const coreDist = Math.hypot(px, py);
      const coreAlpha = 1 - smoothstep(coreR - 1.2, coreR + 1.2, coreDist);
      if (coreAlpha > 0) {
        blend(rgba, idx, 248, 250, 252, coreAlpha * bgAlpha);
      }

      // Cobalt satellite node
      const satDist = Math.hypot(x + 0.5 - satX, y + 0.5 - satY);
      const satAlpha = 1 - smoothstep(satR - 1.1, satR + 1.1, satDist);
      if (satAlpha > 0) {
        blend(rgba, idx, 59, 130, 246, satAlpha * bgAlpha);
      }
    }
  }

  return encodePng(size, size, rgba);
}

const outDir = resolve(process.cwd(), 'public/assets/icons');
mkdirSync(outDir, { recursive: true });

const specs = [
  { name: 'icon-192x192.png', size: 192, maskable: false },
  { name: 'icon-512x512.png', size: 512, maskable: false },
  { name: 'icon-maskable-192x192.png', size: 192, maskable: true },
  { name: 'icon-maskable-512x512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon-180x180.png', size: 180, maskable: true },
];

for (const spec of specs) {
  const png = renderOrbitIcon(spec.size, spec.maskable);
  writeFileSync(resolve(outDir, spec.name), png);
  console.log(`[orbit] Generated ${spec.name} (${png.length} bytes)`);
}
