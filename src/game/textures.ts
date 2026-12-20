import * as THREE from 'three';

export interface GameTextureSet {
  cobble: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  timberWall: THREE.CanvasTexture;
  slateRoof: THREE.CanvasTexture;
  stoneBrick: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  cryptFloor: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particleGlow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, anisotropy);
  return tex;
}

export function createGameTextures(maxAnisotropy: number): GameTextureSet {
  // 1. Hand-painted rounded river cobblestone (warm sunlit AQ3D Battleon feel)
  const [cobC, cob] = makeCanvas(512, 512);
  const [cobBC, cobB] = makeCanvas(512, 512);
  cob.fillStyle = '#5e4933';
  cob.fillRect(0, 0, 512, 512);
  cobB.fillStyle = '#242424';
  cobB.fillRect(0, 0, 512, 512);

  // Subtle moss tucked between cobblestones
  for (let i = 0; i < 140; i++) {
    const mx = hash(i * 3.1) * 512;
    const my = hash(i * 7.3) * 512;
    cob.fillStyle = `rgba(92, 128, 54, ${0.14 + hash(i * 11) * 0.18})`;
    cob.beginPath();
    cob.arc(mx, my, 4 + hash(i * 5) * 9, 0, Math.PI * 2);
    cob.fill();
  }

  for (let row = 0; row < 10; row++) {
    const cols = 8;
    const rowH = 512 / 10;
    const off = (row % 2) * 32;
    for (let col = -1; col <= cols; col++) {
      const seed = row * 31 + col * 17;
      const cx = col * 64 + off + (hash(seed) - 0.5) * 14;
      const cy = row * rowH + rowH * 0.5 + (hash(seed + 5) - 0.5) * 8;
      const rx = 24 + hash(seed + 11) * 8;
      const ry = 19 + hash(seed + 19) * 6;
      const ang = (hash(seed + 23) - 0.5) * 0.36;
      const warm = hash(seed + 29);

      const drawStone = (ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, scale = 1) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * scale, ry * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      // Soft mortar bevel under stone
      drawStone(cob, 'rgba(38,24,14,0.45)', 1.07);

      const r = Math.round(168 + warm * 46);
      const g = Math.round(138 + warm * 38);
      const b = Math.round(98 + warm * 24);
      const stoneGrad = cob.createRadialGradient(cx - 6, cy - 6, 3, cx, cy, rx * 1.1);
      stoneGrad.addColorStop(0, `rgb(${Math.min(255, r + 30)}, ${Math.min(255, g + 26)}, ${Math.min(255, b + 16)})`);
      stoneGrad.addColorStop(0.7, `rgb(${r}, ${g}, ${b})`);
      stoneGrad.addColorStop(1, `rgb(${r - 36}, ${g - 32}, ${b - 28})`);
      drawStone(cob, stoneGrad, 0.96);

      // Painted specular brush highlight
      cob.save();
      cob.translate(cx - rx * 0.18, cy - ry * 0.24);
      cob.rotate(ang);
      cob.fillStyle = 'rgba(255, 244, 214, 0.24)';
      cob.beginPath();
      cob.ellipse(0, 0, rx * 0.48, ry * 0.24, 0, 0, Math.PI * 2);
      cob.fill();
      cob.restore();

      const bGrad = cobB.createRadialGradient(cx, cy, 4, cx, cy, rx);
      bGrad.addColorStop(0, '#ededed');
      bGrad.addColorStop(0.75, '#b8b8b8');
      bGrad.addColorStop(1, '#323232');
      drawStone(cobB, bGrad, 0.96);
    }
  }
  const cobble = finalizeTexture(cobC, 12, 12, maxAnisotropy);
  const cobbleBump = finalizeTexture(cobBC, 12, 12, maxAnisotropy, false);

  // 2. Painterly lush fantasy grass with brush strokes & subtle wildflowers
  const [grC, gr] = makeCanvas(512, 512);
  const [grBC, grB] = makeCanvas(512, 512);
  const gBase = gr.createLinearGradient(0, 0, 512, 512);
  gBase.addColorStop(0, '#629e38');
  gBase.addColorStop(0.5, '#558f31');
  gBase.addColorStop(1, '#68a43b');
  gr.fillStyle = gBase;
  gr.fillRect(0, 0, 512, 512);
  grB.fillStyle = '#7c7c7c';
  grB.fillRect(0, 0, 512, 512);

  // Broad painterly washes so ground never looks tiled or blocky
  for (let i = 0; i < 95; i++) {
    const x = hash(i * 13.7) * 512;
    const y = hash(i * 29.1) * 512;
    const rad = 28 + hash(i * 41.3) * 58;
    const wg = gr.createRadialGradient(x, y, 4, x, y, rad);
    if (i % 2 === 0) {
      wg.addColorStop(0, 'rgba(148, 204, 72, 0.22)');
      wg.addColorStop(1, 'rgba(148, 204, 72, 0)');
    } else {
      wg.addColorStop(0, 'rgba(46, 98, 28, 0.22)');
      wg.addColorStop(1, 'rgba(46, 98, 28, 0)');
    }
    gr.fillStyle = wg;
    gr.beginPath();
    gr.arc(x, y, rad, 0, Math.PI * 2);
    gr.fill();
  }

  // Sweeping hand-painted grass tufts
  gr.lineCap = 'round';
  grB.lineCap = 'round';
  for (let i = 0; i < 1200; i++) {
    const x = hash(i * 91.7) * 512;
    const y = hash(i * 47.3) * 512;
    const lean = (hash(i * 17.9) - 0.5) * 8;
    const h = 7 + hash(i * 23.1) * 11;
    gr.strokeStyle =
      i % 4 === 0
        ? 'rgba(162, 214, 78, 0.42)'
        : i % 4 === 1
          ? 'rgba(66, 122, 34, 0.36)'
          : 'rgba(122, 182, 56, 0.35)';
    gr.lineWidth = 1.6 + (i % 3) * 0.6;
    gr.beginPath();
    gr.moveTo(x, y);
    gr.quadraticCurveTo(x + lean * 0.6, y - h * 0.55, x + lean, y - h);
    gr.stroke();

    grB.strokeStyle = i % 2 === 0 ? 'rgba(195,195,195,0.28)' : 'rgba(65,65,65,0.22)';
    grB.lineWidth = 2;
    grB.beginPath();
    grB.moveTo(x, y);
    grB.lineTo(x + lean, y - h);
    grB.stroke();
  }

  // Tiny subtle wildflower flecks
  for (let i = 0; i < 42; i++) {
    const fx = hash(i * 63.3) * 512;
    const fy = hash(i * 81.9) * 512;
    gr.fillStyle = i % 3 === 0 ? 'rgba(255, 240, 150, 0.58)' : i % 3 === 1 ? 'rgba(255, 255, 255, 0.52)' : 'rgba(255, 198, 130, 0.45)';
    gr.beginPath();
    gr.arc(fx, fy, 1.8 + hash(i * 9) * 1.6, 0, Math.PI * 2);
    gr.fill();
  }
  const grass = finalizeTexture(grC, 14, 14, maxAnisotropy);
  const grassBump = finalizeTexture(grBC, 14, 14, maxAnisotropy, false);

  // 3. Hand-painted medieval stucco & carved timber wall
  const [twC, tw] = makeCanvas(512, 512);
  const plGrad = tw.createLinearGradient(0, 0, 0, 512);
  plGrad.addColorStop(0, '#e8dcc0');
  plGrad.addColorStop(0.6, '#d9c9a6');
  plGrad.addColorStop(1, '#bfa982');
  tw.fillStyle = plGrad;
  tw.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {
    const x = hash(i * 33.1) * 512;
    const y = hash(i * 71.7) * 512;
    const rad = 10 + hash(i * 19) * 26;
    tw.fillStyle = i % 2 === 0 ? 'rgba(255, 246, 224, 0.2)' : 'rgba(148, 124, 92, 0.14)';
    tw.beginPath();
    tw.arc(x, y, rad, 0, Math.PI * 2);
    tw.fill();
  }
  const paintBeam = (x: number, y: number, w: number, h: number) => {
    const bg = tw.createLinearGradient(x, y, x + (w > h ? 0 : w), y + (w > h ? h : 0));
    bg.addColorStop(0, '#6e472b');
    bg.addColorStop(0.5, '#52321d');
    bg.addColorStop(1, '#3b2212');
    tw.fillStyle = bg;
    tw.fillRect(x, y, w, h);
    tw.strokeStyle = 'rgba(255, 220, 175, 0.16)';
    tw.lineWidth = 2;
    tw.strokeRect(x + 2, y + 2, w - 4, h - 4);
  };
  paintBeam(0, 0, 512, 34);
  paintBeam(0, 478, 512, 34);
  paintBeam(0, 238, 512, 30);
  paintBeam(0, 0, 34, 512);
  paintBeam(478, 0, 34, 512);
  paintBeam(240, 0, 32, 512);
  tw.strokeStyle = '#4f311c';
  tw.lineWidth = 24;
  tw.lineCap = 'round';
  tw.beginPath();
  tw.moveTo(28, 480);
  tw.lineTo(240, 256);
  tw.moveTo(484, 480);
  tw.lineTo(272, 256);
  tw.stroke();
  const timberWall = finalizeTexture(twC, 1, 1, maxAnisotropy);

  // 4. Stylized curved overlapping roof shingles (slate & violet-blue tint like reference)
  const [srC, sr] = makeCanvas(512, 512);
  sr.fillStyle = '#2a2d3d';
  sr.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 12; row++) {
    const off = (row % 2) * 32;
    const y = row * 44;
    for (let col = -1; col < 9; col++) {
      const x = col * 64 + off;
      const shade = hash(row * 17 + col * 29);
      const r = Math.round(70 + shade * 38);
      const g = Math.round(68 + shade * 32);
      const b = Math.round(92 + shade * 42);
      const sg = sr.createLinearGradient(x, y, x, y + 48);
      sg.addColorStop(0, `rgb(${r + 22}, ${g + 22}, ${b + 26})`);
      sg.addColorStop(0.65, `rgb(${r}, ${g}, ${b})`);
      sg.addColorStop(1, `rgb(${r - 24}, ${g - 24}, ${b - 20})`);
      sr.fillStyle = sg;
      sr.beginPath();
      sr.roundRect(x + 2, y + 2, 60, 44, [4, 4, 16, 16]);
      sr.fill();
      sr.strokeStyle = 'rgba(20, 18, 28, 0.55)';
      sr.lineWidth = 2;
      sr.stroke();
    }
  }
  const slateRoof = finalizeTexture(srC, 2, 2, maxAnisotropy);

  // 5. Hand-painted beveled fantasy stonework + bump map
  const [sbC, sb] = makeCanvas(512, 512);
  const [sbBC, sbB] = makeCanvas(512, 512);
  sb.fillStyle = '#333640';
  sb.fillRect(0, 0, 512, 512);
  sbB.fillStyle = '#202020';
  sbB.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 56;
    const y = row * 64;
    for (let col = -1; col < 5; col++) {
      const seed = row * 19 + col * 43;
      const x = col * 112 + off;
      const s = 104 + Math.round(hash(seed) * 42);
      const sg = sb.createLinearGradient(x, y, x, y + 60);
      sg.addColorStop(0, `rgb(${s + 24}, ${s + 26}, ${s + 32})`);
      sg.addColorStop(0.55, `rgb(${s}, ${s + 2}, ${s + 10})`);
      sg.addColorStop(1, `rgb(${s - 28}, ${s - 26}, ${s - 20})`);
      sb.fillStyle = sg;
      sb.beginPath();
      sb.roundRect(x + 4, y + 4, 104, 56, 10);
      sb.fill();
      // Subtle painted edge highlight
      sb.strokeStyle = 'rgba(235, 240, 255, 0.16)';
      sb.lineWidth = 2.5;
      sb.stroke();

      const bg = sbB.createLinearGradient(x, y, x, y + 60);
      bg.addColorStop(0, '#dedede');
      bg.addColorStop(0.85, '#9c9c9c');
      bg.addColorStop(1, '#303030');
      sbB.fillStyle = bg;
      sbB.beginPath();
      sbB.roundRect(x + 4, y + 4, 104, 56, 10);
      sbB.fill();
    }
  }
  const stoneBrick = finalizeTexture(sbC, 2, 2, maxAnisotropy);
  const stoneBump = finalizeTexture(sbBC, 2, 2, maxAnisotropy, false);

  // 6. Ornate carved crypt/sanctum floor tiles
  const [cfC, cf] = makeCanvas(512, 512);
  cf.fillStyle = '#201d2b';
  cf.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * 128;
      const y = row * 128;
      const v = 54 + Math.round(hash(row * 11 + col * 19) * 26);
      const tg = cf.createRadialGradient(x + 64, y + 64, 10, x + 64, y + 64, 86);
      tg.addColorStop(0, `rgb(${v + 18}, ${v + 14}, ${v + 30})`);
      tg.addColorStop(1, `rgb(${v - 14}, ${v - 16}, ${v - 6})`);
      cf.fillStyle = tg;
      cf.beginPath();
      cf.roundRect(x + 5, y + 5, 118, 118, 14);
      cf.fill();
      cf.strokeStyle = 'rgba(170, 148, 220, 0.22)';
      cf.lineWidth = 3;
      cf.beginPath();
      cf.roundRect(x + 14, y + 14, 100, 100, 8);
      cf.stroke();
    }
  }
  const cryptFloor = finalizeTexture(cfC, 6, 12, maxAnisotropy);

  // 7. Rich grained fantasy wood planks + bump map
  const [wdC, wd] = makeCanvas(512, 512);
  const [wdBC, wdB] = makeCanvas(512, 512);
  wd.fillStyle = '#472d18';
  wd.fillRect(0, 0, 512, 512);
  wdB.fillStyle = '#282828';
  wdB.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    const y = i * 64;
    const base = 104 + Math.round(hash(i * 19) * 28);
    const pg = wd.createLinearGradient(0, y, 0, y + 62);
    pg.addColorStop(0, `rgb(${base + 24}, ${Math.round(base * 0.72)}, ${Math.round(base * 0.44)})`);
    pg.addColorStop(0.5, `rgb(${base}, ${Math.round(base * 0.62)}, ${Math.round(base * 0.36)})`);
    pg.addColorStop(1, `rgb(${base - 22}, ${Math.round(base * 0.48)}, ${Math.round(base * 0.28)})`);
    wd.fillStyle = pg;
    wd.beginPath();
    wd.roundRect(2, y + 3, 508, 58, 6);
    wd.fill();

    wdB.fillStyle = '#c8c8c8';
    wdB.beginPath();
    wdB.roundRect(2, y + 3, 508, 58, 6);
    wdB.fill();

    // Flowing organic grain lines
    wd.strokeStyle = 'rgba(42, 22, 10, 0.26)';
    wd.lineWidth = 2;
    for (let g = 0; g < 6; g++) {
      const gy = y + 12 + g * 8;
      wd.beginPath();
      wd.moveTo(0, gy);
      wd.bezierCurveTo(160, gy + (hash(i + g) - 0.5) * 14, 340, gy - (hash(i * 3 + g) - 0.5) * 14, 512, gy);
      wd.stroke();
    }
  }
  const wood = finalizeTexture(wdC, 1, 1, maxAnisotropy);
  const woodBump = finalizeTexture(wdBC, 1, 1, maxAnisotropy, false);

  // Soft contact shadow
  const [csC, cs] = makeCanvas(128, 128);
  const grad = cs.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  cs.fillStyle = grad;
  cs.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csC);

  // Soft glowing particle sprite
  const [pgC, pg] = makeCanvas(64, 64);
  const pgrad = pg.createRadialGradient(32, 32, 2, 32, 32, 30);
  pgrad.addColorStop(0, 'rgba(255,255,255,1)');
  pgrad.addColorStop(0.32, 'rgba(255,255,255,0.68)');
  pgrad.addColorStop(1, 'rgba(255,255,255,0)');
  pg.fillStyle = pgrad;
  pg.fillRect(0, 0, 64, 64);
  const particleGlow = new THREE.CanvasTexture(pgC);

  return {
    cobble,
    cobbleBump,
    grass,
    grassBump,
    timberWall,
    slateRoof,
    stoneBrick,
    stoneBump,
    cryptFloor,
    wood,
    woodBump,
    contactShadow,
    particleGlow,
    dispose() {
      [
        cobble,
        cobbleBump,
        grass,
        grassBump,
        timberWall,
        slateRoof,
        stoneBrick,
        stoneBump,
        cryptFloor,
        wood,
        woodBump,
        contactShadow,
        particleGlow,
      ].forEach((t) => t.dispose());
    },
  };
}

export function createFaceTexture(skinTone: string, eyeColor: string, faceStyle: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(218, 112, 95, 0.22)';
  ctx.beginPath();
  ctx.ellipse(34, 76, 13, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(94, 76, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawEye = (ex: number, ey: number) => {
    ctx.fillStyle = '#f8f6f0';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 11.5, faceStyle === 2 ? 7.5 : 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181414';
    ctx.beginPath();
    ctx.arc(ex, ey, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 2.1, ey - 2.1, 2.0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEye(44, 58);
  drawEye(84, 58);

  ctx.strokeStyle = '#2c2017';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (faceStyle === 2) {
    ctx.moveTo(31, 41);
    ctx.lineTo(54, 47);
    ctx.moveTo(97, 41);
    ctx.lineTo(74, 47);
  } else if (faceStyle === 1) {
    ctx.moveTo(33, 44);
    ctx.lineTo(54, 43);
    ctx.moveTo(74, 43);
    ctx.lineTo(95, 44);
  } else {
    ctx.moveTo(32, 43);
    ctx.lineTo(55, 45);
    ctx.moveTo(96, 43);
    ctx.lineTo(73, 45);
  }
  ctx.stroke();

  ctx.fillStyle = 'rgba(110, 62, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(64, 70, 3.4, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6e3d31';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  if (faceStyle === 1) {
    ctx.arc(64, 82, 10, 0.2, Math.PI - 0.2);
  } else if (faceStyle === 2) {
    ctx.moveTo(54, 89);
    ctx.lineTo(74, 88);
  } else {
    ctx.moveTo(53, 87);
    ctx.quadraticCurveTo(64, 92, 75, 86);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
