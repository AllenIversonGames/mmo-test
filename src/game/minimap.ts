import { DUNGEONS, NPCS, ZONES } from './data';
import { riverCenterZOffset, WORLD_RADIUS } from './terrain';
import type { QuestMapArea, SceneId } from './types';

export interface MapMarker {
  x: number;
  z: number;
  kind: 'enemy' | 'boss' | 'chest' | 'gather' | 'lore';
}

export function drawWorldOrMinimap(
  canvas: HTMLCanvasElement,
  sceneId: SceneId,
  playerX: number,
  playerZ: number,
  playerYaw: number,
  discoveredZones: string[],
  markers: MapMarker[],
  isFullMap: boolean,
  questMarkers: Record<string, '!' | '?' | 'active' | null> = {},
  questAreas: QuestMapArea[] = []
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (sceneId !== 'overworld') {
    const dDef = DUNGEONS[sceneId];
    ctx.fillStyle = dDef.skyHex;
    ctx.fillRect(0, 0, w, h);

    const toScreen = (wx: number, wz: number): [number, number] => {
      if (isFullMap) return [w / 2 + wx * (w / 62), h * 0.92 + wz * (h / 114)];
      const zoom = 2.6;
      return [w / 2 + (wx - playerX) * zoom, h / 2 + (wz - playerZ) * zoom];
    };

    const rectWorld = (x1: number, z1: number, x2: number, z2: number, color: string) => {
      const [sx1, sy1] = toScreen(x1, z1);
      const [sx2, sy2] = toScreen(x2, z2);
      ctx.fillStyle = color;
      ctx.fillRect(Math.min(sx1, sx2), Math.min(sy1, sy2), Math.abs(sx2 - sx1), Math.abs(sy2 - sy1));
      ctx.strokeStyle = dDef.accentHex;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(Math.min(sx1, sx2), Math.min(sy1, sy2), Math.abs(sx2 - sx1), Math.abs(sy2 - sy1));
    };

    rectWorld(-7, 10, 7, -4, dDef.floorTint);
    rectWorld(-14, -4, 14, -28, dDef.wallTint);
    rectWorld(-4.6, -28, 4.6, -38, dDef.floorTint);
    rectWorld(-15, -38, 15, -60, dDef.wallTint);
    rectWorld(-4.8, -60, 4.8, -70, dDef.floorTint);
    rectWorld(-17, -70, 17, -98, dDef.wallTint);

    for (const m of markers) {
      const [mx, my] = toScreen(m.x, m.z);
      ctx.fillStyle = m.kind === 'boss' ? '#ff4d6d' : m.kind === 'chest' ? '#f5c249' : '#e05a47';
      ctx.beginPath();
      ctx.arc(mx, my, m.kind === 'boss' ? 5.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const [rx, ry] = toScreen(0, 6);
    ctx.fillStyle = '#56c7ff';
    ctx.beginPath();
    ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    ctx.fill();

    const [px, py] = toScreen(playerX, playerZ);
    drawPlayerArrow(ctx, px, py, playerYaw);
    return;
  }

  // Overworld biome-painted map
  const worldSpan = isFullMap ? WORLD_RADIUS * 2.08 : 84;
  const scale = w / worldSpan;
  const cx = isFullMap ? 0 : playerX;
  const cz = isFullMap ? -4 : playerZ;
  const toScreen = (wx: number, wz: number): [number, number] => [w / 2 + (wx - cx) * scale, h / 2 + (wz - cz) * scale];

  ctx.fillStyle = '#3f6e38';
  ctx.fillRect(0, 0, w, h);

  // Paint distinct biome regions smoothly
  const paintRegion = (bx: number, bz: number, r: number, color: string) => {
    const [sx, sy] = toScreen(bx, bz);
    const rg = ctx.createRadialGradient(sx, sy, r * scale * 0.15, sx, sy, r * scale);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(sx, sy, r * scale, 0, Math.PI * 2);
    ctx.fill();
  };
  paintRegion(82, -56, 52, 'rgba(220,238,250,0.92)'); // Snow
  paintRegion(-82, -78, 48, 'rgba(92,42,32,0.92)'); // Volcano
  paintRegion(82, 60, 56, 'rgba(218,184,104,0.92)'); // Desert
  paintRegion(-12, -108, 42, 'rgba(54,48,74,0.92)'); // Graveyard
  paintRegion(-72, 78, 52, 'rgba(42,148,184,0.88)'); // Coastal ocean cove
  paintRegion(-78, 6, 40, 'rgba(34,98,62,0.75)'); // Elderwood deep forest

  // River
  ctx.strokeStyle = '#38a3d1';
  ctx.lineWidth = Math.max(3.5, 10 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let gz = -22; gz <= 80; gz += 4) {
    const [sx, sy] = toScreen(riverCenterZOffset(gz), gz);
    if (gz === -22) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Connecting Roads
  ctx.strokeStyle = '#c4a678';
  ctx.lineWidth = Math.max(2, 4.4 * scale);
  const drawRoad = (pts: [number, number][]) => {
    ctx.beginPath();
    pts.forEach(([x, z], i) => {
      const [sx, sy] = toScreen(x, z);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
  };
  drawRoad([[0, 0], [0, -110]]);
  drawRoad([[0, -22], [-44, -32], [-82, -78]]);
  drawRoad([[0, 6], [-78, 6]]);
  drawRoad([[0, 0], [18, 4.5], [80, 4.5]]);
  drawRoad([[20, 4.5], [82, -56]]);
  drawRoad([[34, 6], [82, 60]]);
  drawRoad([[0, 0], [-72, 78]]);

  // Oakhaven Square plaza
  const [tx, ty] = toScreen(0, 0);
  ctx.fillStyle = '#c9b38c';
  ctx.beginPath();
  ctx.arc(tx, ty, 13 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Quest Objective & Dynamic Event Areas (translucent + dashed rings)
  for (const area of questAreas) {
    const [ax, ay] = toScreen(area.x, area.z);
    const rad = Math.max(isFullMap ? 12 : 10, area.radius * scale);
    const isEvent = area.kind === 'event';
    const isTurnIn = area.kind === 'turnin';
    const stroke = isEvent ? '#ff7a45' : isTurnIn ? '#5ee69c' : '#ffd24d';
    const fill = isEvent
      ? 'rgba(255, 122, 69, 0.22)'
      : isTurnIn
        ? 'rgba(94, 230, 156, 0.18)'
        : 'rgba(255, 210, 77, 0.22)';

    if (area.kind === 'objective' || isEvent) {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(ax, ay, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.setLineDash([isFullMap ? 5 : 4, 3]);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = isFullMap ? 2.2 : 1.7;
      ctx.stroke();
      ctx.restore();

      // Center diamond beacon
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = stroke;
      ctx.strokeStyle = '#1a120a';
      ctx.lineWidth = 1.2;
      const sz = isFullMap ? 4.5 : 3.2;
      ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
      ctx.strokeRect(-sz, -sz, sz * 2, sz * 2);
      ctx.restore();

      if (isFullMap && area.label) {
        ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#140e08';
        ctx.fillText(area.label, ax + 1, ay - rad - 4);
        ctx.fillStyle = isEvent ? '#ffbe98' : '#ffe896';
        ctx.fillText(area.label, ax, ay - rad - 5);
      }
    }
  }

  // Zone rings & labels on full world map
  if (isFullMap) {
    for (const z of ZONES) {
      const [zx, zy] = toScreen(z.x, z.z);
      const known = discoveredZones.includes(z.id);
      ctx.strokeStyle = known ? z.color : 'rgba(200,190,170,0.3)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(zx, zy, z.radius * scale * 0.56, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#120e0a';
      ctx.fillText(known ? z.name : 'Undiscovered', zx + 1, zy - z.radius * scale * 0.34 + 1);
      ctx.fillStyle = known ? '#fff3d4' : '#b8b0a0';
      ctx.fillText(known ? z.name : 'Undiscovered', zx, zy - z.radius * scale * 0.34);
    }
  }

  // All 3 Dungeon Portals
  Object.values(DUNGEONS).forEach((d) => {
    const [dx, dy] = toScreen(d.portalX, d.portalZ);
    ctx.fillStyle = d.accentHex;
    ctx.beginPath();
    ctx.arc(dx, dy, isFullMap ? 5.6 : 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });

  // Dynamic markers
  for (const m of markers) {
    const [mx, my] = toScreen(m.x, m.z);
    if (m.kind === 'gather') ctx.fillStyle = '#8ef0a8';
    else if (m.kind === 'lore') ctx.fillStyle = '#ffe599';
    else if (m.kind === 'chest') ctx.fillStyle = '#f5c249';
    else if (m.kind === 'boss') ctx.fillStyle = '#ff4d6d';
    else ctx.fillStyle = '#e05a47';
    ctx.beginPath();
    ctx.arc(mx, my, m.kind === 'boss' ? 4.4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // NPCs + clear ! / ? quest badges
  for (const npc of NPCS) {
    const [nx, ny] = toScreen(npc.x, npc.z);
    const qm = questMarkers[npc.id];
    ctx.fillStyle = qm === '?' ? '#5ee69c' : qm === '!' ? '#ffd24d' : '#58b8ff';
    ctx.beginPath();
    ctx.arc(nx, ny, isFullMap ? 4.0 : 2.8, 0, Math.PI * 2);
    ctx.fill();

    if (qm === '!' || qm === '?') {
      const badgeY = ny - (isFullMap ? 10 : 8);
      ctx.fillStyle = qm === '?' ? '#196941' : '#8a5d0a';
      ctx.strokeStyle = qm === '?' ? '#8dffbe' : '#ffe580';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(nx, badgeY, isFullMap ? 6.5 : 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = `bold ${isFullMap ? 9 : 8}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffef0';
      ctx.fillText(qm, nx, badgeY + 0.5);
      ctx.textBaseline = 'alphabetic';
    }
  }

  // Minimap edge compass arrow pointing toward primary objective or event if off-screen
  if (!isFullMap) {
    const primary =
      questAreas.find((a) => a.kind === 'objective') ??
      questAreas.find((a) => a.kind === 'turnin') ??
      questAreas.find((a) => a.kind === 'event');
    if (primary) {
      const [ox, oy] = toScreen(primary.x, primary.z);
      const dx = ox - w / 2;
      const dy = oy - h / 2;
      const dist = Math.hypot(dx, dy);
      const edgeR = Math.min(w, h) * 0.44;
      if (dist > edgeR) {
        const ang = Math.atan2(dy, dx);
        const ex = w / 2 + Math.cos(ang) * edgeR;
        const ey = h / 2 + Math.sin(ang) * edgeR;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillStyle = primary.kind === 'event' ? '#ff7a45' : primary.kind === 'turnin' ? '#5ee69c' : '#ffd24d';
        ctx.strokeStyle = '#181008';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(5, 5);
        ctx.lineTo(0, 2.5);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Player arrow (fixed to match +Z forward model facing!)
  const [px, py] = toScreen(playerX, playerZ);
  drawPlayerArrow(ctx, px, py, playerYaw);
}

function drawPlayerArrow(ctx: CanvasRenderingContext2D, x: number, y: number, yaw: number) {
  ctx.save();
  ctx.translate(x, y);
  // Character front is +Z (screen Down when yaw=0), arrow tip is drawn Up (0,-7), so rotate by PI - yaw
  ctx.rotate(Math.PI - yaw);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#120e0a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5.2, 5.5);
  ctx.lineTo(0, 2.5);
  ctx.lineTo(-5.2, 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

