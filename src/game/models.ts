import * as THREE from 'three';
import { ITEMS, MOUNTS, OUTFIT_COLORS } from './data';
import { createFaceTexture, type GameTextureSet } from './textures';
import type {
  CharacterAppearance,
  EnemyKind,
  EquipSlot,
  GatherNodeDef,
  HelmetStyle,
  InventoryItem,
  MountId,
  NpcDef,
  WeaponStyle,
} from './types';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  hairGroup: THREE.Group;
  helmetGroup: THREE.Group;
  torsoGroup: THREE.Group;
  capeMesh: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  mainHandPivot: THREE.Group;
  offHandPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  dispose: () => void;
}

export function createStylizedWeaponMesh(
  style: WeaponStyle,
  colorHex: string,
  accentHex = '#e6b84c',
  isLegendary = false
): THREE.Group {
  const g = new THREE.Group();
  if (style === 'none') return g;

  const bladeMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: style === 'staff' || style === 'bow' ? 0.25 : 0.85,
    roughness: style === 'staff' || style === 'bow' ? 0.72 : 0.22,
    emissive: isLegendary ? new THREE.Color(colorHex) : new THREE.Color(0x000000),
    emissiveIntensity: isLegendary ? 0.45 : 0,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    metalness: 0.78,
    roughness: 0.25,
    emissive: style === 'staff' || style === 'orb' || isLegendary ? new THREE.Color(accentHex) : new THREE.Color(0x000000),
    emissiveIntensity: style === 'orb' || style === 'staff' ? 0.85 : isLegendary ? 0.35 : 0,
  });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#3c2a1e', roughness: 0.85, metalness: 0.05 });

  if (style === 'sword' || style === 'greatsword' || style === 'dagger') {
    const scale = style === 'greatsword' ? 1.28 : style === 'dagger' ? 0.56 : 0.96;
    const width = style === 'greatsword' ? 0.14 : style === 'dagger' ? 0.075 : 0.095;
    const length = style === 'greatsword' ? 1.48 : style === 'dagger' ? 0.62 : 1.05;

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.28 * scale, 8), gripMat);
    grip.position.y = 0.06;
    g.add(grip);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.058 * scale, 0), accentMat);
    pommel.position.y = -0.09 * scale;
    g.add(pommel);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36 * scale, 0.06 * scale, 0.09 * scale), accentMat);
    guard.position.y = 0.21 * scale;
    g.add(guard);

    const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.04 * scale, 0.16 * scale, 4), accentMat);
    wingL.rotation.z = Math.PI * 0.42;
    wingL.position.set(-0.21 * scale, 0.24 * scale, 0);
    g.add(wingL);

    const wingR = wingL.clone();
    wingR.rotation.z = -Math.PI * 0.42;
    wingR.position.x = 0.21 * scale;
    g.add(wingR);

    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(-width, 0.04);
    shape.lineTo(-width * 0.78, length * 0.8);
    shape.lineTo(0, length);
    shape.lineTo(width * 0.78, length * 0.8);
    shape.lineTo(width, 0.04);
    shape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, -0.0125);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = 0.21 * scale;
    blade.castShadow = true;
    g.add(blade);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.032 * scale, length * 0.65, 0.068), accentMat);
    ridge.position.y = 0.21 * scale + length * 0.34;
    g.add(ridge);
  } else if (style === 'axe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 1.72, 8), gripMat);
    shaft.position.y = 0.56;
    shaft.castShadow = true;
    g.add(shaft);

    const headGeo = new THREE.CylinderGeometry(0.36, 0.26, 0.075, 6, 1, false, 0, Math.PI * 0.8);
    const bladeL = new THREE.Mesh(headGeo, bladeMat);
    bladeL.rotation.z = Math.PI / 2;
    bladeL.position.set(-0.22, 1.15, 0);
    bladeL.castShadow = true;
    const bladeR = bladeL.clone();
    bladeR.rotation.y = Math.PI;
    bladeR.position.x = 0.22;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.14), accentMat);
    collar.position.y = 1.15;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 4), accentMat);
    spike.position.y = 1.44;
    g.add(bladeL, bladeR, collar, spike);
  } else if (style === 'bow') {
    const limb = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.036, 8, 20, Math.PI * 1.1), bladeMat);
    limb.position.set(0, 0.32, 0.2);
    limb.rotation.z = -Math.PI * 0.05;
    limb.rotation.y = Math.PI / 2;
    g.add(limb);

    const tipTop = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 4), accentMat);
    tipTop.position.set(0, 1.0, 0.05);
    const tipBot = tipTop.clone();
    tipBot.position.set(0, -0.35, 0.05);
    tipBot.rotation.x = Math.PI;
    const str = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 1.32, 4),
      new THREE.MeshBasicMaterial({ color: '#f0ead6' })
    );
    str.position.set(0, 0.32, -0.1);
    g.add(tipTop, tipBot, str);
  } else if (style === 'staff') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 1.85, 8), gripMat);
    shaft.position.y = 0.62;
    shaft.castShadow = true;
    g.add(shaft);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 8, 12), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.42;
    g.add(collar);

    const prongGeo = new THREE.BoxGeometry(0.035, 0.34, 0.035);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const p = new THREE.Mesh(prongGeo, bladeMat);
      p.position.set(Math.cos(a) * 0.09, 1.56, Math.sin(a) * 0.09);
      p.rotation.z = -Math.cos(a) * 0.35;
      p.rotation.x = Math.sin(a) * 0.35;
      g.add(p);
    }

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), accentMat);
    gem.position.y = 1.66;
    g.add(gem);
  } else if (style === 'halberd') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 2.25, 8), gripMat);
    pole.position.y = 0.8;
    pole.castShadow = true;
    g.add(pole);

    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.55, 4), bladeMat);
    spike.position.y = 2.1;
    g.add(spike);

    const axe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.04), bladeMat);
    axe.position.set(0.2, 1.72, 0);
    g.add(axe);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.06), accentMat);
    trim.position.y = 1.72;
    g.add(trim);
  } else if (style === 'shield') {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.42);
    shape.lineTo(0.34, 0.34);
    shape.lineTo(0.36, -0.08);
    shape.lineTo(0, -0.46);
    shape.lineTo(-0.36, -0.08);
    shape.lineTo(-0.34, 0.34);
    shape.closePath();

    const shieldGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.02,
      bevelSegments: 2,
    });
    shieldGeo.translate(0, 0, -0.025);
    const body = new THREE.Mesh(shieldGeo, bladeMat);
    body.castShadow = true;
    g.add(body);

    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat);
    emblem.scale.set(0.95, 1.35, 0.4);
    emblem.position.z = 0.06;
    g.add(emblem);

    const rimTop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.055, 0.095), accentMat);
    rimTop.position.set(0, 0.35, 0.02);
    g.add(rimTop);
  } else if (style === 'orb') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), accentMat);
    core.position.y = 0.16;
    g.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 20), bladeMat);
    ring.position.y = 0.16;
    ring.rotation.x = Math.PI * 0.35;
    g.add(ring);
  }

  return g;
}

export function buildHairMesh(style: number, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.72, metalness: 0.05 });

  const base = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), mat);
  base.position.y = 0.02;
  base.castShadow = true;
  g.add(base);

  if (style === 0) {
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.12), mat);
    fringe.position.set(0.03, 0.15, 0.21);
    fringe.rotation.z = -0.18;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.16), mat);
    back.position.set(0, 0, -0.18);
    g.add(fringe, back);
  } else if (style === 1) {
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 5), mat);
      spike.position.set(i * 0.07, 0.25, -0.02 + Math.abs(i) * -0.03);
      spike.rotation.z = -i * 0.28;
      spike.rotation.x = -0.25;
      g.add(spike);
    }
  } else if (style === 2) {
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.56, 8), mat);
    back.position.set(0, -0.24, -0.22);
    back.rotation.x = 0.22;
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.09), mat);
    sideL.position.set(-0.21, -0.04, 0.1);
    const sideR = sideL.clone();
    sideR.position.x = 0.21;
    g.add(back, sideL, sideR);
  } else if (style === 3) {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 7), mat);
    tail.position.set(0, 0.05, -0.32);
    tail.rotation.x = -2.25;
    g.add(tail);
  } else if (style === 4) {
    const topL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat);
    topL.position.set(-0.1, 0.19, 0.11);
    topL.scale.set(1.2, 0.55, 0.9);
    const topR = topL.clone();
    topR.position.x = 0.1;
    g.add(topL, topR);
  } else if (style === 5) {
    // Twin Tails
    [-0.27, 0.27].forEach((tx) => {
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.46, 7), mat);
      t.position.set(tx, -0.06, -0.14);
      t.rotation.z = tx < 0 ? 0.35 : -0.35;
      g.add(t);
    });
  } else if (style === 6) {
    // Battle Mohawk
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.46), mat);
    ridge.position.set(0, 0.26, -0.02);
    g.add(ridge);
  } else {
    // Royal Waves
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.22), mat);
    mane.position.set(0, -0.12, -0.16);
    g.add(mane);
  }

  return g;
}

function buildHelmetMesh(style: HelmetStyle, colorHex: string, accentHex = '#d9b155'): THREE.Group {
  const g = new THREE.Group();
  if (style === 'none') return g;

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: style === 'hood' || style === 'wizard' || style === 'cap' ? 0.08 : 0.82,
    roughness: style === 'hood' || style === 'wizard' || style === 'cap' ? 0.78 : 0.26,
  });
  const accMat = new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.84, roughness: 0.24 });

  if (style === 'hood') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.285, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), mat);
    dome.position.set(0, 0.02, -0.02);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 7), mat);
    tail.position.set(0, 0.16, -0.24);
    tail.rotation.x = -1.1;
    g.add(dome, tail);
  } else if (style === 'cap') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.04, 10), mat);
    brim.position.y = 0.16;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.18, 10), mat);
    crown.position.y = 0.24;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.05, 10), accMat);
    band.position.y = 0.2;
    g.add(brim, crown, band);
  } else if (style === 'wizard') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.04, 16), mat);
    brim.position.y = 0.17;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.255, 0.08, 12), accMat);
    band.position.y = 0.22;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 12), mat);
    cone.position.set(0, 0.49, -0.04);
    cone.rotation.x = -0.18;
    g.add(brim, band, cone);
  } else if (style === 'helm' || style === 'horned') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.275, 14, 10), mat);
    dome.position.y = 0.03;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.16), accMat);
    visor.position.set(0, 0.08, 0.21);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.42), accMat);
    crest.position.set(0, 0.28, -0.02);
    g.add(dome, visor, crest);
    if (style === 'horned') {
      const hornGeo = new THREE.ConeGeometry(0.055, 0.34, 6);
      const hL = new THREE.Mesh(hornGeo, accMat);
      hL.position.set(-0.27, 0.23, 0.02);
      hL.rotation.z = 0.9;
      const hR = hL.clone();
      hR.position.x = 0.27;
      hR.rotation.z = -0.9;
      g.add(hL, hR);
    }
  } else if (style === 'crown') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.245, 0.09, 12), accMat);
    band.position.y = 0.22;
    g.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.035, i % 2 === 0 ? 0.18 : 0.12, 4), i % 2 === 0 ? accMat : mat);
      spire.position.set(Math.cos(a) * 0.23, 0.32, Math.sin(a) * 0.23);
      g.add(spire);
    }
  }

  return g;
}

export function buildCharacterRig(
  appearance: CharacterAppearance,
  equipped: Partial<Record<EquipSlot, InventoryItem>>,
  textures: GameTextureSet
): CharacterRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  root.add(shadowMesh);
  disposables.push(shadowMat);

  const isFemale = appearance.gender === 'female';
  const skinMat = new THREE.MeshStandardMaterial({ color: appearance.skinTone, roughness: 0.75, metalness: 0.02 });

  const legGeo = new THREE.CapsuleGeometry(0.11, 0.36, 6, 8);
  const bootGeo = new THREE.BoxGeometry(0.24, 0.22, 0.34);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.15, 0.72, 0);
  const lLegMesh = new THREE.Mesh(legGeo, new THREE.MeshStandardMaterial({ color: '#3b3733', roughness: 0.85 }));
  lLegMesh.position.y = -0.26;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);
  const lBoot = new THREE.Mesh(bootGeo, new THREE.MeshStandardMaterial({ color: '#593d28', roughness: 0.65 }));
  lBoot.position.set(0, -0.58, 0.05);
  lBoot.castShadow = true;
  leftLeg.add(lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.15, 0.72, 0);
  rightLeg.add(lLegMesh.clone(), lBoot.clone());
  body.add(leftLeg, rightLeg);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.06, 0);
  body.add(torsoGroup);

  const chestMesh = new THREE.Mesh(
    new THREE.BoxGeometry(isFemale ? 0.56 : 0.66, 0.68, isFemale ? 0.32 : 0.36),
    new THREE.MeshStandardMaterial({ color: '#3b5d82', roughness: 0.5, metalness: 0.35 })
  );
  chestMesh.castShadow = true;
  torsoGroup.add(chestMesh);

  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(isFemale ? 0.58 : 0.68, 0.1, 0.38),
    new THREE.MeshStandardMaterial({ color: '#453020', roughness: 0.82 })
  );
  belt.position.y = -0.28;
  torsoGroup.add(belt);

  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.11, 0.4),
    new THREE.MeshStandardMaterial({ color: '#d9b04e', metalness: 0.86, roughness: 0.22 })
  );
  buckle.position.y = -0.28;
  torsoGroup.add(buckle);

  const pauldronGeo = new THREE.SphereGeometry(0.175, 10, 8);
  const pauldronMat = new THREE.MeshStandardMaterial({ color: '#c9a34e', metalness: 0.72, roughness: 0.3 });
  const pL = new THREE.Mesh(pauldronGeo, pauldronMat);
  pL.position.set(isFemale ? -0.35 : -0.4, 0.28, 0);
  pL.scale.set(1, 0.75, 1.05);
  pL.castShadow = true;
  const pR = pL.clone();
  pR.position.x = -pL.position.x;
  torsoGroup.add(pL, pR);

  const capeGeo = new THREE.BoxGeometry(0.56, 0.84, 0.04);
  const capeMat = new THREE.MeshStandardMaterial({ color: '#2b4f7d', roughness: 0.82, side: THREE.DoubleSide });
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.position.set(0, -0.05, -0.22);
  capeMesh.rotation.x = 0.16;
  capeMesh.castShadow = true;
  torsoGroup.add(capeMesh);

  const leftArm = new THREE.Group();
  leftArm.position.set(isFemale ? -0.38 : -0.43, 1.28, 0);
  const lArmMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.38, 6, 8),
    new THREE.MeshStandardMaterial({ color: '#3b5d82', roughness: 0.65 })
  );
  lArmMesh.position.y = -0.24;
  lArmMesh.castShadow = true;
  const lGlove = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.18, 0.17), new THREE.MeshStandardMaterial({ color: '#6e4f35', roughness: 0.62 }));
  lGlove.position.y = -0.46;
  const offHandPivot = new THREE.Group();
  offHandPivot.position.set(-0.08, -0.42, 0.14);
  leftArm.add(lArmMesh, lGlove, offHandPivot);

  const rightArm = new THREE.Group();
  rightArm.position.set(isFemale ? 0.38 : 0.43, 1.28, 0);
  const mainHandPivot = new THREE.Group();
  mainHandPivot.position.set(0.02, -0.48, 0.16);
  mainHandPivot.rotation.x = Math.PI * 0.45;
  rightArm.add(lArmMesh.clone(), lGlove.clone(), mainHandPivot);
  body.add(leftArm, rightArm);

  // Head + face facing +Z (front!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);
  const faceTex = createFaceTexture(appearance.skinTone, '#3d79a8', appearance.face);
  disposables.push(faceTex);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const facePlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.32),
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.72, metalness: 0.02 })
  );
  facePlate.position.set(0, -0.01, 0.215);
  headGroup.add(facePlate);

  const hairGroup = buildHairMesh(appearance.hairStyle, appearance.hairColor);
  headGroup.add(hairGroup);

  const helmetGroup = new THREE.Group();
  headGroup.add(helmetGroup);

  body.add(headGroup);

  const rig: CharacterRig = {
    root,
    body,
    headGroup,
    hairGroup,
    helmetGroup,
    torsoGroup,
    capeMesh,
    leftArm,
    rightArm,
    mainHandPivot,
    offHandPivot,
    leftLeg,
    rightLeg,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };

  updateCharacterRigEquipment(rig, appearance, equipped);
  return rig;
}

export function updateCharacterRigEquipment(
  rig: CharacterRig,
  appearance: CharacterAppearance,
  equipped: Partial<Record<EquipSlot, InventoryItem>>
) {
  const outfit = OUTFIT_COLORS[appearance.outfit] ?? OUTFIT_COLORS[0];
  const chestDef = equipped.chest ? ITEMS[equipped.chest.itemId] : undefined;
  const gloveDef = equipped.gloves ? ITEMS[equipped.gloves.itemId] : undefined;
  const bootDef = equipped.boots ? ITEMS[equipped.boots.itemId] : undefined;
  const helmDef = equipped.helmet ? ITEMS[equipped.helmet.itemId] : undefined;
  const mainDef = appearance.weaponTransmog
    ? ITEMS[appearance.weaponTransmog]
    : equipped.mainHand
      ? ITEMS[equipped.mainHand.itemId]
      : undefined;
  const offDef = equipped.offHand ? ITEMS[equipped.offHand.itemId] : undefined;

  const chestColor = appearance.armorDye ?? chestDef?.color ?? outfit.primary;
  const chestAccent = chestDef?.accentColor ?? outfit.secondary;
  const isPlate = chestDef?.rarity === 'uncommon' || chestDef?.rarity === 'rare' || chestDef?.rarity === 'epic' || chestDef?.rarity === 'legendary';

  const chestMesh = rig.torsoGroup.children[0] as THREE.Mesh;
  const cm = chestMesh.material as THREE.MeshStandardMaterial;
  cm.color.set(chestColor);
  cm.metalness = isPlate ? 0.58 : 0.14;
  cm.roughness = isPlate ? 0.32 : 0.72;

  const pL = rig.torsoGroup.children[3] as THREE.Mesh;
  const pm = pL.material as THREE.MeshStandardMaterial;
  pm.color.set(chestAccent);
  pm.metalness = isPlate ? 0.8 : 0.28;
  pm.roughness = isPlate ? 0.26 : 0.6;
  const pR = rig.torsoGroup.children[4] as THREE.Mesh;
  pR.material = pm;

  rig.capeMesh.visible = appearance.showCape !== false;
  (rig.capeMesh.material as THREE.MeshStandardMaterial).color.set(appearance.capeColor ?? chestColor);

  const gloveColor = gloveDef?.color ?? '#6e4f35';
  const bootColor = bootDef?.color ?? '#593d28';
  [rig.leftArm, rig.rightArm].forEach((arm) => {
    (arm.children[0] as THREE.Mesh & { material: THREE.MeshStandardMaterial }).material.color.set(chestColor);
    (arm.children[1] as THREE.Mesh & { material: THREE.MeshStandardMaterial }).material.color.set(gloveColor);
  });
  [rig.leftLeg, rig.rightLeg].forEach((leg) => {
    (leg.children[1] as THREE.Mesh & { material: THREE.MeshStandardMaterial }).material.color.set(bootColor);
  });

  // Refresh hair dynamically when user changes cosmetics
  rig.hairGroup.clear();
  rig.hairGroup.add(buildHairMesh(appearance.hairStyle, appearance.hairColor));

  rig.helmetGroup.clear();
  if (!appearance.hideHelmet && helmDef?.helmetStyle && helmDef.helmetStyle !== 'none') {
    rig.helmetGroup.add(buildHelmetMesh(helmDef.helmetStyle, appearance.armorDye ?? helmDef.color, helmDef.accentColor ?? '#d9b155'));
    rig.hairGroup.visible = helmDef.helmetStyle === 'crown' || helmDef.helmetStyle === 'hood';
  } else {
    rig.hairGroup.visible = true;
  }

  rig.mainHandPivot.clear();
  if (mainDef?.weaponStyle) {
    const isLeg = mainDef.rarity === 'legendary' || mainDef.rarity === 'epic';
    rig.mainHandPivot.add(createStylizedWeaponMesh(mainDef.weaponStyle, mainDef.color, mainDef.accentColor ?? '#e6b84c', isLeg));
  }

  rig.offHandPivot.clear();
  if (offDef?.weaponStyle) {
    const w = createStylizedWeaponMesh(
      offDef.weaponStyle,
      offDef.color,
      offDef.accentColor ?? '#e6b84c',
      offDef.rarity === 'epic' || offDef.rarity === 'legendary'
    );
    if (offDef.weaponStyle === 'shield') {
      w.rotation.y = -Math.PI * 0.42;
      w.position.set(-0.08, 0.04, 0.05);
    } else if (offDef.weaponStyle === 'dagger') {
      w.rotation.x = Math.PI * 0.45;
      w.position.set(0.05, -0.02, 0.06);
    } else if (offDef.weaponStyle === 'orb') {
      w.position.set(-0.08, 0.14, 0.1);
    }
    rig.offHandPivot.add(w);
  }
}

export function buildNpcModel(npc: NpcDef, textures: GameTextureSet): THREE.Group {
  const rig = buildCharacterRig(
    {
      gender: npc.id === 'merchant_lyra' || npc.id === 'scout_maren' || npc.id === 'sylvi_druid' || npc.id === 'captain_freya' ? 'female' : 'male',
      hairStyle: npc.id === 'elder_rowan' ? 4 : npc.id === 'merchant_lyra' ? 2 : 0,
      hairColor: npc.hairColor,
      face: 1,
      skinTone: npc.skinTone,
      outfit: 0,
    },
    { chest: { uid: 'n1', itemId: npc.role === 'Blacksmith' ? 'ashen_plate' : 'tunic_oak', qty: 1, upgradeLevel: 0 } },
    textures
  );

  (rig.torsoGroup.children[0] as THREE.Mesh & { material: THREE.MeshStandardMaterial }).material.color.set(npc.color);
  (rig.capeMesh.material as THREE.MeshStandardMaterial).color.set(npc.color);
  (rig.torsoGroup.children[3] as THREE.Mesh & { material: THREE.MeshStandardMaterial }).material.color.set(npc.accentColor);
  rig.helmetGroup.clear();
  if (npc.helmetStyle !== 'none') {
    rig.helmetGroup.add(buildHelmetMesh(npc.helmetStyle, npc.color, npc.accentColor));
  }
  rig.mainHandPivot.clear();
  rig.mainHandPivot.add(createStylizedWeaponMesh(npc.weaponStyle, npc.accentColor, npc.color));
  rig.offHandPivot.clear();
  rig.root.rotation.y = npc.rotation;
  rig.root.position.set(npc.x, 0, npc.z);
  return rig.root;
}

export interface EnemyVisual {
  root: THREE.Group;
  body: THREE.Group;
  hitMaterials: THREE.MeshStandardMaterial[];
  baseColors: THREE.Color[];
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
}

export function buildEnemyModel(kind: EnemyKind, textures: GameTextureSet): EnemyVisual {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hitMaterials: THREE.MeshStandardMaterial[] = [];
  const track = (mat: THREE.MeshStandardMaterial) => {
    hitMaterials.push(mat);
    return mat;
  };

  const isHuge = ['hollow_king', 'pyroclast', 'khemra', 'ymirak', 'lord_vexis'].includes(kind);
  const shMat = new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.52 });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(isHuge ? 3.4 : 1.5, isHuge ? 3.4 : 1.5), shMat);
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.03;
  root.add(sh);

  let leftArm: THREE.Object3D | undefined;
  let rightArm: THREE.Object3D | undefined;
  let leftLeg: THREE.Object3D | undefined;
  let rightLeg: THREE.Object3D | undefined;

  if (kind === 'dummy') {
    const postMat = track(new THREE.MeshStandardMaterial({ color: '#6b472a', roughness: 0.88 }));
    const strawMat = track(new THREE.MeshStandardMaterial({ color: '#cfa963', roughness: 0.92 }));
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.9, 8), postMat);
    post.position.y = 0.95;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.14, 8), postMat);
    base.position.y = 0.07;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.78, 8), strawMat);
    chest.position.y = 1.2;
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.13, 0.13), postMat);
    cross.position.y = 1.38;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), strawMat);
    head.position.y = 1.82;
    const target = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 12), track(new THREE.MeshStandardMaterial({ color: '#b53932', roughness: 0.6 })));
    target.rotation.x = Math.PI / 2;
    target.position.set(0, 1.22, 0.3);
    body.add(base, post, chest, cross, head, target);
  } else if (kind === 'slime') {
    const mat = track(new THREE.MeshStandardMaterial({ color: '#4cd9a0', roughness: 0.18, transparent: true, opacity: 0.86, emissive: '#1e6e50', emissiveIntensity: 0.3 }));
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), track(new THREE.MeshStandardMaterial({ color: '#d8ff6e', emissive: '#9be842', emissiveIntensity: 0.6 })));
    core.position.y = 0.45;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 14), mat);
    dome.scale.set(1.08, 0.78, 1.08);
    dome.position.y = 0.48;
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#13241c' });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
    eyeL.position.set(-0.2, 0.56, 0.58);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.2;
    body.add(dome, core, eyeL, eyeR);
  } else if (kind === 'scarab') {
    const shell = track(new THREE.MeshStandardMaterial({ color: '#b88628', metalness: 0.78, roughness: 0.24 }));
    const glow = track(new THREE.MeshStandardMaterial({ color: '#48f0e0', emissive: '#22b8ad', emissiveIntensity: 0.7 }));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), shell);
    cap.scale.set(1.1, 0.55, 1.35);
    cap.position.y = 0.42;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glow);
    gem.position.set(0, 0.7, -0.05);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.34), shell);
    head.position.set(0, 0.38, 0.72);
    body.add(cap, gem, head);
  } else if (kind === 'goblin' || kind === 'goblin_chief') {
    const isChief = kind === 'goblin_chief';
    const skinMat = track(new THREE.MeshStandardMaterial({ color: isChief ? '#486e33' : '#659e40', roughness: 0.72 }));
    const clothMat = track(new THREE.MeshStandardMaterial({ color: isChief ? '#782a23' : '#61432a', roughness: 0.86 }));
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.62, 0.38), clothMat);
    torso.position.y = 0.85;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), skinMat);
    head.position.set(0, 1.32, 0.08);
    const earGeo = new THREE.ConeGeometry(0.09, 0.36, 5);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.34, 1.36, 0.04);
    earL.rotation.z = 1.2;
    const earR = earL.clone();
    earR.position.x = 0.34;
    earR.rotation.z = -1.2;
    leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 6), skinMat);
    leftLeg.position.set(-0.15, 0.36, 0);
    rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 6), skinMat);
    rightLeg.position.set(0.15, 0.36, 0);
    rightArm = new THREE.Group();
    rightArm.position.set(0.36, 1.05, 0);
    const club = createStylizedWeaponMesh(isChief ? 'axe' : 'sword', isChief ? '#5b564f' : '#736f68', isChief ? '#97cf55' : '#9c835d');
    club.scale.setScalar(0.76);
    club.position.set(0.02, -0.32, 0.16);
    club.rotation.x = Math.PI * 0.45;
    rightArm.add(club);
    body.add(torso, head, earL, earR, leftLeg, rightLeg, rightArm);
  } else if (kind === 'wolf' || kind === 'alpha_wolf' || kind === 'frost_wolf') {
    const furHex = kind === 'frost_wolf' ? '#d9eefc' : kind === 'alpha_wolf' ? '#c2cdd6' : '#6c665f';
    const furMat = track(new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.88 }));
    const darkMat = track(new THREE.MeshStandardMaterial({ color: kind === 'frost_wolf' ? '#4a7094' : '#3a3531', roughness: 0.84 }));
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 1.25), furMat);
    torso.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.48), furMat);
    head.position.set(0, 0.95, 0.82);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.34), darkMat);
    snout.position.set(0, 0.88, 1.12);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 6), furMat);
    tail.position.set(0, 0.84, -0.78);
    tail.rotation.x = -2.1;
    const legGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.55, 6);
    leftLeg = new THREE.Group();
    const fl = new THREE.Mesh(legGeo, darkMat);
    fl.position.set(-0.2, 0.3, 0.42);
    const br = new THREE.Mesh(legGeo, darkMat);
    br.position.set(0.2, 0.3, -0.42);
    leftLeg.add(fl, br);
    rightLeg = new THREE.Group();
    const fr = new THREE.Mesh(legGeo, darkMat);
    fr.position.set(0.2, 0.3, 0.42);
    const bl = new THREE.Mesh(legGeo, darkMat);
    bl.position.set(-0.2, 0.3, -0.42);
    rightLeg.add(fr, bl);
    body.add(torso, head, snout, tail, leftLeg, rightLeg);
  } else if (kind === 'wisp' || kind === 'fire_elemental' || kind === 'ghost') {
    const col = kind === 'fire_elemental' ? '#ff7b29' : kind === 'ghost' ? '#a696ff' : '#80d8ff';
    const em = kind === 'fire_elemental' ? '#ff3c00' : kind === 'ghost' ? '#5c3db5' : '#3899ff';
    const coreMat = track(new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 1.0, roughness: 0.2 }));
    const core = new THREE.Mesh(kind === 'ghost' ? new THREE.ConeGeometry(0.46, 1.45, 7) : new THREE.OctahedronGeometry(0.46, 0), coreMat);
    core.position.y = 1.4;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 8, 20), coreMat);
    ring.position.y = 1.4;
    ring.rotation.x = Math.PI * 0.42;
    body.add(core, ring);
  } else if (kind === 'treant') {
    const bark = track(new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.94 }));
    const leaf = track(new THREE.MeshStandardMaterial({ color: '#3b8c42', roughness: 0.85 }));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 1.9, 8), bark);
    trunk.position.y = 0.98;
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 1), leaf);
    crown.position.y = 2.2;
    rightArm = new THREE.Group();
    rightArm.position.set(0.65, 1.35, 0);
    const branch = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.95, 0.26), bark);
    branch.position.y = -0.3;
    rightArm.add(branch);
    body.add(trunk, crown, rightArm);
  } else {
    // Humanoid fighters & colossal bosses
    const isIce = kind === 'ice_golem' || kind === 'ymirak';
    const isFire = kind === 'cinder_brute' || kind === 'magma_sentinel' || kind === 'pyroclast';
    const isSand = kind === 'dune_raider' || kind === 'anub_guard' || kind === 'khemra';
    const isSkel = kind === 'skeleton';
    const isPirate = kind === 'pirate';

    const primaryHex = isSkel ? '#d6ceb8' : isIce ? '#6ea6d4' : isFire ? '#3d1c19' : isSand ? '#b58b35' : isPirate ? '#2f4b5e' : kind === 'hollow_king' ? '#2c1e3d' : kind === 'lord_vexis' ? '#20182e' : '#353a47';
    const accentHex = isIce ? '#b8e8ff' : isFire ? '#ff7726' : isSand ? '#48e0e0' : kind === 'hollow_king' ? '#c98aff' : kind === 'lord_vexis' ? '#ff4f7a' : kind === 'warden_vael' ? '#ff595e' : '#d9ad4c';

    const mainMat = track(new THREE.MeshStandardMaterial({ color: primaryHex, metalness: isSkel || isPirate ? 0.15 : 0.72, roughness: isSkel ? 0.72 : 0.3 }));
    const accMat = track(new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.68, roughness: 0.25, emissive: isIce || isFire || isHuge ? accentHex : '#000000', emissiveIntensity: isHuge ? 0.85 : 0.35 }));

    const torso = new THREE.Mesh(new THREE.BoxGeometry(isHuge ? 0.92 : 0.72, isHuge ? 0.98 : 0.78, 0.44), mainMat);
    torso.position.y = 1.15;
    torso.castShadow = true;
    const head = new THREE.Mesh(isSkel ? new THREE.SphereGeometry(0.24, 10, 8) : new THREE.BoxGeometry(0.46, 0.46, 0.46), mainMat);
    head.position.y = 1.8;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.1), accMat);
    visor.position.set(0, 1.8, 0.22);

    leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), mainMat);
    leftLeg.position.set(-0.2, 0.36, 0);
    rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), mainMat);
    rightLeg.position.set(0.2, 0.36, 0);

    leftArm = new THREE.Group();
    leftArm.position.set(-0.56, 1.44, 0);
    const lA = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.22), mainMat);
    lA.position.y = -0.26;
    leftArm.add(lA);

    rightArm = new THREE.Group();
    rightArm.position.set(0.56, 1.44, 0);
    const wep = createStylizedWeaponMesh(
      isIce ? 'axe' : kind === 'warden_vael' || kind === 'anub_guard' ? 'halberd' : 'greatsword',
      primaryHex,
      accentHex,
      isHuge
    );
    wep.position.set(0.05, -0.45, 0.22);
    wep.rotation.x = Math.PI * 0.45;
    rightArm.add(lA.clone(), wep);
    body.add(torso, head, visor, leftLeg, rightLeg, leftArm, rightArm);

    if (isHuge || kind === 'warden_vael' || kind === 'magma_sentinel' || kind === 'anub_guard') {
      const pL = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), accMat);
      pL.position.set(-0.62, 1.62, 0);
      const pR = pL.clone();
      pR.position.x = 0.62;
      const crown = buildHelmetMesh(isSand || kind === 'hollow_king' ? 'crown' : 'horned', primaryHex, accentHex);
      crown.position.set(0, 1.84, 0);
      body.add(pL, pR, crown);
    }
  }

  return {
    root,
    body,
    hitMaterials,
    baseColors: hitMaterials.map((m) => m.color.clone()),
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
  };
}

export function buildGatherNodeModel(def: GatherNodeDef): THREE.Group {
  const g = new THREE.Group();
  if (def.kind === 'ore') {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: '#585c63', roughness: 0.9 }));
    rock.position.y = 0.45;
    const metalColor = def.itemId === 'mithril_ore' ? '#9be0ff' : '#d6d9df';
    const vein = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: metalColor, metalness: 0.9, roughness: 0.18, emissive: def.itemId === 'mithril_ore' ? '#3fa9e6' : '#000000', emissiveIntensity: 0.45 }));
    vein.position.set(0.35, 0.72, 0.3);
    const v2 = vein.clone();
    v2.position.set(-0.35, 0.62, -0.2);
    g.add(rock, vein, v2);
  } else if (def.kind === 'herb') {
    const col = def.itemId === 'frostbloom' ? '#7ce2ff' : '#6be068';
    const stemMat = new THREE.MeshStandardMaterial({ color: '#2b6e32', roughness: 0.85 });
    const petalMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.4 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.65, 5), stemMat);
      st.position.set(Math.cos(a) * 0.28, 0.32, Math.sin(a) * 0.28);
      const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), petalMat);
      fl.position.set(Math.cos(a) * 0.28, 0.72, Math.sin(a) * 0.28);
      g.add(st, fl);
    }
  } else if (def.kind === 'wood') {
    const mat = new THREE.MeshStandardMaterial({ color: '#6e4728', roughness: 0.9 });
    [0, 0.26, -0.26].forEach((ox, i) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.5, 7), mat);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, i === 0 ? 0.48 : 0.2, ox);
      g.add(log);
    });
  } else {
    const col = def.itemId === 'ember_core' ? '#ff6f36' : def.itemId === 'pharaoh_gold' ? '#f5c749' : '#63d2ff';
    const cMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.4 });
    const s1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4, 5), cMat);
    s1.position.y = 0.7;
    const s2 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 5), cMat);
    s2.position.set(0.34, 0.46, 0.18);
    s2.rotation.z = -0.35;
    g.add(s1, s2);
  }
  return g;
}

export function buildLoreMonumentModel(): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.35, 0.42), new THREE.MeshStandardMaterial({ color: '#58606b', roughness: 0.82 }));
  stone.position.y = 1.18;
  const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: '#ffd978', emissive: '#ffbb38', emissiveIntensity: 1.0 }));
  rune.position.y = 2.65;
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 0.9), new THREE.MeshStandardMaterial({ color: '#464d57', roughness: 0.88 }));
  base.position.y = 0.14;
  g.add(base, stone, rune);
  return g;
}

export function buildMedievalHouse(
  w: number,
  h: number,
  d: number,
  textures: GameTextureSet,
  roofColor = '#464d68'
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneBrick,
    bumpMap: textures.stoneBump,
    bumpScale: 0.14,
    roughness: 0.88,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.timberWall,
    roughness: 0.84,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.08,
    roughness: 0.82,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#4d2f1a', roughness: 0.86 });

  const found = new THREE.Mesh(new THREE.BoxGeometry(w + 0.65, 1.0, d + 0.65), stoneMat);
  found.position.y = 0.5;
  found.castShadow = true;
  found.receiveShadow = true;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  walls.position.y = 1.0 + h * 0.5;
  walls.castShadow = true;
  walls.receiveShadow = true;

  // Timber corner posts for richer silhouette
  [
    [-w * 0.5, -d * 0.5],
    [w * 0.5, -d * 0.5],
    [-w * 0.5, d * 0.5],
    [w * 0.5, d * 0.5],
  ].forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, h + 0.1, 0.32), trimMat);
    post.position.set(cx, 1.0 + h * 0.5, cz);
    g.add(post);
  });

  // Overhanging pitched eaves & stylized slate roof
  const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.24, d + 1.1), trimMat);
  eaves.position.y = 1.0 + h + 0.08;
  g.add(eaves);

  const roofH = 2.8 + w * 0.2;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.86, roofH, 4),
    new THREE.MeshStandardMaterial({
      map: textures.slateRoof,
      color: roofColor,
      bumpMap: textures.stoneBump,
      bumpScale: 0.09,
      roughness: 0.68,
      metalness: 0.14,
    })
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set((w / Math.max(w, d)) * 1.18, 1, (d / Math.max(w, d)) * 1.18);
  roof.position.y = 1.0 + h + roofH * 0.46;
  roof.castShadow = true;

  // Arched wooden door frame & porch awning
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.55, 0.34), trimMat);
  doorFrame.position.set(0, 2.15, d * 0.5 + 0.04);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.28, 0.28), woodMat);
  door.position.set(0, 2.04, d * 0.5 + 0.1);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.18, 1.15), trimMat);
  awning.position.set(0, 3.55, d * 0.5 + 0.5);
  awning.rotation.x = 0.24;

  // Warm glowing mullioned windows with flower boxes
  const glowWinMat = new THREE.MeshStandardMaterial({
    color: '#ffe8a8',
    emissive: '#ffaa38',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#f26a7e', roughness: 0.7 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4c9e38', roughness: 0.8 });

  [-w * 0.3, w * 0.3].forEach((wx) => {
    const wy = 1.0 + h * 0.56;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.38, 0.22), trimMat);
    frame.position.set(wx, wy, d * 0.5 + 0.02);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.12, 0.2), glowWinMat);
    win.position.set(wx, wy, d * 0.5 + 0.06);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.24), trimMat);
    crossH.position.set(wx, wy, d * 0.5 + 0.08);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.16, 0.24), trimMat);
    crossV.position.set(wx, wy, d * 0.5 + 0.08);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.26, 0.36), woodMat);
    box.position.set(wx, wy - 0.76, d * 0.5 + 0.2);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), leafMat);
    bush.position.set(wx - 0.26, wy - 0.56, d * 0.5 + 0.26);
    const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), flowerMat);
    blossom.position.set(wx + 0.22, wy - 0.54, d * 0.5 + 0.28);
    g.add(frame, win, crossH, crossV, box, bush, blossom);
  });

  // Side lantern bracket
  const lanternPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.9), trimMat);
  lanternPost.position.set(1.4, 3.05, d * 0.5 + 0.4);
  const lanternGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    new THREE.MeshBasicMaterial({ color: '#ffd978' })
  );
  lanternGlow.position.set(1.4, 2.78, d * 0.5 + 0.8);

  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.0, 1.05), stoneMat);
  chim.position.set(w * 0.28, 1.0 + h + 1.9, -d * 0.2);
  g.add(found, walls, roof, doorFrame, door, awning, lanternPost, lanternGlow, chim);
  return g;
}

export function buildAetherFountain(textures: GameTextureSet): { group: THREE.Group; flame: THREE.Mesh } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneBrick,
    bumpMap: textures.stoneBump,
    bumpScale: 0.12,
    color: '#b5b8bf',
    roughness: 0.78,
  });
  const darkStone = new THREE.MeshStandardMaterial({ color: '#4c525c', roughness: 0.62, metalness: 0.28 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.65, 0.95, 20), stoneMat);
  basin.position.y = 0.48;
  basin.receiveShadow = true;
  basin.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.22, 10, 24), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.95;
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(2.95, 2.95, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: '#4cd2ff', emissive: '#1e96e0', emissiveIntensity: 0.75, roughness: 0.1, transparent: true, opacity: 0.88 })
  );
  water.position.y = 0.9;
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.32, 2.15, 10), stoneMat);
  plinth.position.y = 1.65;
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.25, 9), darkStone);
  body.position.y = 3.5;
  const wingGeo = new THREE.BoxGeometry(1.55, 0.9, 0.14);
  const wL = new THREE.Mesh(wingGeo, darkStone);
  wL.position.set(-0.78, 3.7, -0.1);
  wL.rotation.z = 0.42;
  const wR = wL.clone();
  wR.position.x = 0.78;
  wR.rotation.z = -0.42;
  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 1),
    new THREE.MeshStandardMaterial({ color: '#8ef0ff', emissive: '#38c7ff', emissiveIntensity: 1.5, transparent: true, opacity: 0.92 })
  );
  flame.position.y = 5.2;
  group.add(basin, rim, water, plinth, body, wL, wR, flame);
  return { group, flame };
}

export function buildStylizedTree(variant: 'pine' | 'oak' | 'autumn' | 'snowpine' | 'palm' | 'dead', scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: variant === 'autumn' ? '#9c8f7d' : variant === 'dead' ? '#3d3533' : '#634026',
    roughness: 0.9,
  });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(variant === 'palm' ? 0.18 : 0.24, variant === 'palm' ? 0.3 : 0.42, variant === 'palm' ? 4.4 : 2.75, 9),
    trunkMat
  );
  trunk.position.y = variant === 'palm' ? 2.2 : 1.38;
  trunk.castShadow = true;
  g.add(trunk);

  if (variant === 'pine' || variant === 'snowpine') {
    // Softer multi-cluster rounded pine boughs instead of sharp primitive cones
    const f1 = new THREE.MeshStandardMaterial({ color: variant === 'snowpine' ? '#4a7f6d' : '#2d7536', roughness: 0.84 });
    const f2 = new THREE.MeshStandardMaterial({ color: variant === 'snowpine' ? '#5e9682' : '#3d8f44', roughness: 0.82 });
    const snowMat = new THREE.MeshStandardMaterial({ color: '#eef7ff', roughness: 0.9 });
    for (let tier = 0; tier < 3; tier++) {
      const y = 2.5 + tier * 1.32;
      const rad = 1.95 - tier * 0.46;
      const count = 6 - tier;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + tier * 0.55;
        const bough = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * 0.54, 1), i % 2 === 0 ? f1 : f2);
        bough.position.set(Math.cos(a) * rad * 0.44, y, Math.sin(a) * rad * 0.44);
        bough.scale.set(1.18, 0.72, 1.18);
        bough.castShadow = true;
        g.add(bough);
        if (variant === 'snowpine' && i % 2 === 0) {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.36, 8, 6), snowMat);
          cap.position.set(Math.cos(a) * rad * 0.44, y + 0.36, Math.sin(a) * rad * 0.44);
          cap.scale.set(1.1, 0.45, 1.1);
          g.add(cap);
        }
      }
      const center = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * 0.56, 1), f2);
      center.position.y = y + 0.25;
      center.scale.set(1, 0.82, 1);
      g.add(center);
    }
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), variant === 'snowpine' ? snowMat : f2);
    crown.position.y = 6.2;
    g.add(crown);
  } else if (variant === 'palm') {
    const leafMat = new THREE.MeshStandardMaterial({ color: '#4ea83c', roughness: 0.78 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), leafMat);
      frond.scale.set(0.45, 0.14, 1.45);
      frond.position.set(Math.sin(a) * 1.15, 4.3, Math.cos(a) * 1.15);
      frond.rotation.y = a;
      frond.rotation.x = 0.28;
      g.add(frond);
    }
  } else if (variant === 'dead') {
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 1.85, 6), trunkMat);
    b1.position.set(0.55, 2.6, 0);
    b1.rotation.z = -0.8;
    const b2 = b1.clone();
    b2.position.set(-0.55, 2.3, 0.2);
    b2.rotation.z = 0.75;
    g.add(b1, b2);
  } else {
    // Lush sunlit layered canopy (like the AQ3D golden autumn & emerald oaks)
    const m1 = new THREE.MeshStandardMaterial({ color: variant === 'autumn' ? '#f0b637' : '#5bb338', roughness: 0.8 });
    const m2 = new THREE.MeshStandardMaterial({ color: variant === 'autumn' ? '#d48224' : '#3d8f29', roughness: 0.84 });
    const m3 = new THREE.MeshStandardMaterial({ color: variant === 'autumn' ? '#ffd25a' : '#74c948', roughness: 0.78 });
    [
      [0, 3.85, 0, 1.82],
      [-1.15, 3.35, 0.55, 1.28],
      [1.15, 3.45, -0.5, 1.32],
      [-0.45, 3.45, -1.0, 1.18],
      [0.45, 4.95, 0.35, 1.25],
      [-0.45, 4.8, 0.05, 1.05],
    ].forEach(([x, y, z, r], i) => {
      const mat = i === 4 ? m3 : i % 2 === 0 ? m1 : m2;
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), mat);
      s.position.set(x, y, z);
      s.castShadow = true;
      g.add(s);
    });
  }

  g.scale.setScalar(scale);
  return g;
}

export function buildWildflowerCluster(seed: number): THREE.Group {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#4d9c30', roughness: 0.85, side: THREE.DoubleSide });
  const colors = ['#ffe57a', '#fff9e6', '#ff9e7d', '#9be0ff'];
  const petalColor = colors[Math.abs(Math.floor(seed)) % colors.length];
  const flowerMat = new THREE.MeshStandardMaterial({ color: petalColor, roughness: 0.55, emissive: petalColor, emissiveIntensity: 0.14 });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + seed * 0.4;
    const ox = Math.cos(a) * 0.34;
    const oz = Math.sin(a) * 0.34;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 4), bladeMat);
    blade.position.set(ox, 0.25, oz);
    blade.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.2;
    g.add(blade);
    if (i < 2) {
      const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), flowerMat);
      bud.position.set(ox * 1.15, 0.5, oz * 1.15);
      g.add(bud);
    }
  }
  return g;
}

export function buildTreasureChest(opened = false): { group: THREE.Group; lid: THREE.Group; glow: THREE.Mesh } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#693f22', roughness: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e6b84c', metalness: 0.84, roughness: 0.24 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.65, 0.88), woodMat);
  base.position.y = 0.33;
  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.92), goldMat);
  strapL.position.set(-0.46, 0.34, 0);
  const strapR = strapL.clone();
  strapR.position.x = 0.46;
  const lid = new THREE.Group();
  lid.position.set(0, 0.65, -0.44);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.34, 0.9), woodMat);
  lidMesh.position.set(0, 0.17, 0.44);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.1), goldMat);
  lock.position.set(0, 0.05, 0.9);
  lid.add(lidMesh, lock);
  if (opened) lid.rotation.x = -1.65;
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#ffd966', transparent: true, opacity: opened ? 0 : 0.72 })
  );
  glow.position.set(0, 0.72, 0);
  group.add(base, strapL, strapR, lid, glow);
  return { group, lid, glow };
}

export function buildDungeonPortal(textures: GameTextureSet, colorHex = '#9e5bff'): { group: THREE.Group; swirl: THREE.Mesh } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneBrick,
    bumpMap: textures.stoneBump,
    bumpScale: 0.16,
    color: '#6b6d78',
    roughness: 0.82,
  });
  const pL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 1.5), stoneMat);
  pL.position.set(-2.6, 3.1, 0);
  const pR = pL.clone();
  pR.position.x = 2.6;
  const top = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.3, 1.75), stoneMat);
  top.position.set(0, 6.4, 0);
  const crest = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.68, 0),
    new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 1.2 })
  );
  crest.position.set(0, 7.6, 0);
  const swirl = new THREE.Mesh(
    new THREE.CircleGeometry(2.35, 28),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  swirl.position.set(0, 3.05, 0);
  group.add(pL, pR, top, crest, swirl);
  return { group, swirl };
}

export function buildPirateShip(textures: GameTextureSet): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.1,
    color: '#5c3c24',
    roughness: 0.84,
  });
  const sail = new THREE.MeshStandardMaterial({ color: '#ece3cb', roughness: 0.88, side: THREE.DoubleSide });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.4, 13.5), wood);
  hull.position.y = 1.2;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 9.5, 10), wood);
  mast.position.y = 6.2;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.2), sail);
  cloth.position.set(0, 6.8, 0.5);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.08), new THREE.MeshBasicMaterial({ color: '#1b1820' }));
  flag.position.set(0.9, 10.6, 0);
  g.add(hull, mast, cloth, flag);
  return g;
}

export interface MountVisual {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  tail: THREE.Group;
  legs: THREE.Group[]; // [FL, FR, BL, BR]
  wingL?: THREE.Group;
  wingR?: THREE.Group;
  auraRing?: THREE.Mesh;
  saddleY: number;
  dispose: () => void;
}

/**
 * Stylized rounded 3D mount rigs matching the painterly art direction of Valenreach.
 * Forward direction is +Z to match character rigs.
 */
export function buildMountModel(mountId: MountId, _textures: GameTextureSet): MountVisual {
  const def = MOUNTS[mountId] ?? MOUNTS.oakhaven_steed;
  const root = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  const tail = new THREE.Group();
  const legs: THREE.Group[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: def.bodyColor,
    roughness: def.shape === 'drake' ? 0.45 : 0.72,
    metalness: def.shape === 'drake' ? 0.25 : 0.05,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(def.bodyColor).multiplyScalar(0.62),
    roughness: 0.78,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    roughness: 0.3,
    metalness: def.shape === 'stag' ? 0.2 : 0.78,
    emissive: def.shape === 'stag' || def.shape === 'drake' ? new THREE.Color(def.accentColor) : new THREE.Color(0x000000),
    emissiveIntensity: def.shape === 'stag' ? 0.42 : def.shape === 'drake' ? 0.35 : 0,
  });
  const saddleMat = new THREE.MeshStandardMaterial({
    color: def.saddleColor,
    roughness: 0.75,
    metalness: 0.08,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: def.eyeColor,
    emissive: new THREE.Color(def.eyeColor),
    emissiveIntensity: def.shape === 'horse' ? 0.05 : 0.9,
    roughness: 0.2,
  });

  const isStag = def.shape === 'stag';
  const isHorse = def.shape === 'horse';
  const isWolf = def.shape === 'wolf';
  const isDrake = def.shape === 'drake';
  const isPanther = def.shape === 'panther';

  const bodyH = isWolf || isPanther ? 0.92 : isDrake ? 1.02 : 1.18;
  const bodyLen = isPanther ? 1.85 : isDrake ? 1.78 : isHorse ? 1.7 : 1.62;
  const bodyRad = isHorse ? 0.42 : isDrake ? 0.44 : isWolf ? 0.38 : 0.36;
  const saddleY = bodyH + bodyRad * 0.78;

  body.position.set(0, bodyH, 0);
  root.add(body);

  // Rounded barrel torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(bodyRad, bodyLen * 0.62, 8, 16), bodyMat);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Slightly fuller chest & rounded haunches for an organic silhouette
  const chest = new THREE.Mesh(new THREE.SphereGeometry(bodyRad * 1.06, 14, 12), isWolf ? darkMat : bodyMat);
  chest.position.set(0, 0.04, bodyLen * 0.32);
  chest.scale.set(0.96, 1.04, 1.05);
  chest.castShadow = true;
  body.add(chest);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(bodyRad * 1.02, 14, 12), bodyMat);
  rump.position.set(0, 0.02, -bodyLen * 0.3);
  rump.scale.set(0.98, 0.98, 1.05);
  rump.castShadow = true;
  body.add(rump);

  // Saddle blanket & seat
  const blanket = new THREE.Mesh(
    new THREE.CylinderGeometry(bodyRad * 1.05, bodyRad * 1.06, 0.74, 16, 1, true, -Math.PI * 0.7, Math.PI * 1.4),
    saddleMat
  );
  blanket.rotation.z = Math.PI / 2;
  blanket.rotation.x = Math.PI / 2;
  blanket.position.set(0, 0.03, -0.02);
  blanket.material = saddleMat.clone();
  (blanket.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  body.add(blanket);

  const saddleTrim = new THREE.Mesh(new THREE.TorusGeometry(bodyRad * 1.01, 0.035, 8, 20), accentMat);
  saddleTrim.position.set(0, 0.02, 0.34);
  body.add(saddleTrim);

  const saddleBack = saddleTrim.clone();
  saddleBack.position.z = -0.36;
  body.add(saddleBack);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.62), darkMat);
  seat.position.set(0, bodyRad * 0.96, -0.04);
  body.add(seat);

  // Neck & Head pivot
  const neckY = isHorse || isStag ? 0.56 : isDrake ? 0.44 : 0.24;
  const neckZ = bodyLen * 0.42;
  head.position.set(0, neckY, neckZ);
  body.add(head);

  if (isHorse || isStag || isDrake) {
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(isStag ? 0.17 : 0.22, isDrake ? 0.3 : 0.28, isDrake ? 0.72 : 0.88, 10),
      bodyMat
    );
    neck.rotation.x = isStag ? 0.32 : 0.48;
    neck.position.set(0, -0.18, -0.14);
    neck.castShadow = true;
    head.add(neck);
  }

  const skull = new THREE.Mesh(new THREE.SphereGeometry(isDrake ? 0.28 : 0.25, 12, 10), bodyMat);
  skull.scale.set(isPanther ? 1.08 : 0.92, 0.92, isHorse || isWolf || isDrake ? 1.25 : 1.05);
  skull.position.set(0, isHorse || isStag ? 0.2 : 0.06, isHorse || isStag ? 0.08 : 0.16);
  skull.castShadow = true;
  head.add(skull);

  const snout = new THREE.Mesh(
    new THREE.CapsuleGeometry(isPanther ? 0.12 : 0.13, isHorse ? 0.34 : isWolf || isDrake ? 0.32 : 0.22, 6, 10),
    isWolf ? bodyMat : darkMat
  );
  snout.rotation.x = Math.PI / 2 + 0.18;
  snout.position.set(0, isHorse || isStag ? 0.1 : 0.0, isHorse || isStag ? 0.36 : 0.4);
  head.add(snout);

  // Glowing / expressive eyes
  const eyeGeo = new THREE.SphereGeometry(0.044, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.14, isHorse || isStag ? 0.26 : 0.12, isHorse || isStag ? 0.24 : 0.32);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.14;
  head.add(eyeL, eyeR);

  // Shape-specific silhouette features
  if (isHorse) {
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.18), darkMat);
    mane.rotation.x = 0.48;
    mane.position.set(0, -0.02, -0.28);
    head.add(mane);
    const earGeo = new THREE.ConeGeometry(0.055, 0.2, 6);
    const earL = new THREE.Mesh(earGeo, bodyMat);
    earL.position.set(-0.11, 0.42, 0.02);
    const earR = earL.clone();
    earR.position.x = 0.11;
    head.add(earL, earR);
    const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 6, 14), accentMat);
    bridle.position.set(0, 0.11, 0.34);
    bridle.rotation.y = Math.PI / 2;
    head.add(bridle);
  } else if (isWolf || isPanther) {
    const earGeo = new THREE.ConeGeometry(0.08, isWolf ? 0.24 : 0.16, 6);
    const earL = new THREE.Mesh(earGeo, darkMat);
    earL.position.set(-0.15, 0.28, 0.12);
    earL.rotation.z = 0.22;
    const earR = earL.clone();
    earR.position.x = 0.15;
    earR.rotation.z = -0.22;
    head.add(earL, earR);
    if (isWolf) {
      const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), darkMat);
      ruff.scale.set(1.1, 0.95, 0.85);
      ruff.position.set(0, 0.08, neckZ - 0.12);
      body.add(ruff);
    } else {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16), accentMat);
      collar.position.set(0, 0.08, neckZ - 0.08);
      body.add(collar);
    }
  } else if (isStag) {
    const branchGeo = new THREE.CylinderGeometry(0.02, 0.038, 0.72, 6);
    const antL = new THREE.Group();
    antL.position.set(-0.14, 0.38, 0.04);
    const mainL = new THREE.Mesh(branchGeo, accentMat);
    mainL.position.set(-0.16, 0.26, -0.05);
    mainL.rotation.z = 0.56;
    mainL.rotation.x = -0.25;
    const tineL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.026, 0.38, 5), accentMat);
    tineL.position.set(-0.28, 0.42, 0.06);
    tineL.rotation.z = 0.2;
    tineL.rotation.x = 0.45;
    antL.add(mainL, tineL);
    const antR = antL.clone();
    antR.scale.x = -1;
    antR.position.x = 0.14;
    head.add(antL, antR);
  } else if (isDrake) {
    const hornGeo = new THREE.ConeGeometry(0.055, 0.44, 6);
    const hL = new THREE.Mesh(hornGeo, accentMat);
    hL.position.set(-0.18, 0.32, -0.08);
    hL.rotation.x = -0.95;
    hL.rotation.z = 0.25;
    const hR = hL.clone();
    hR.position.x = 0.18;
    hR.rotation.z = -0.25;
    head.add(hL, hR);

    const belly = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.9, 6, 10),
      accentMat
    );
    belly.rotation.x = Math.PI / 2;
    belly.position.set(0, -0.28, 0.04);
    body.add(belly);
  }

  // Folded / flapping wings for Embercore Drake
  let wingL: THREE.Group | undefined;
  let wingR: THREE.Group | undefined;
  if (isDrake) {
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#cf4e27',
      emissive: '#ff6a26',
      emissiveIntensity: 0.22,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const wingGeo = new THREE.ConeGeometry(0.75, 1.35, 3);
    wingL = new THREE.Group();
    wingL.position.set(-0.34, 0.28, 0.22);
    const wMeshL = new THREE.Mesh(wingGeo, wingMat);
    wMeshL.scale.set(0.14, 1, 0.85);
    wMeshL.rotation.z = Math.PI * 0.46;
    wMeshL.rotation.y = 0.35;
    wMeshL.position.set(-0.56, 0.14, -0.22);
    wingL.add(wMeshL);
    wingR = wingL.clone();
    wingR.position.x = 0.34;
    wingR.scale.x = -1;
    body.add(wingL, wingR);
  }

  // Tail pivot
  tail.position.set(0, isHorse || isStag ? 0.12 : 0.04, -bodyLen * 0.5);
  body.add(tail);
  const tailMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(isStag ? 0.08 : isDrake ? 0.1 : 0.095, isStag ? 0.22 : isDrake ? 0.85 : 0.62, 6, 8),
    isHorse || isWolf ? darkMat : bodyMat
  );
  tailMesh.rotation.x = isStag ? -0.35 : isPanther ? 1.15 : 0.85;
  tailMesh.position.set(0, isPanther ? -0.14 : -0.22, isStag ? -0.1 : -0.32);
  tail.add(tailMesh);
  if (isPanther || isDrake) {
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), accentMat);
    tip.position.set(0, isPanther ? -0.24 : -0.44, isPanther ? -0.62 : -0.68);
    tail.add(tip);
  }

  // 4 Articulated legs [FL, FR, BL, BR]
  const legLen = bodyH - 0.05;
  const legCoords: [number, number][] = [
    [-0.25, bodyLen * 0.32],
    [0.25, bodyLen * 0.32],
    [-0.25, -bodyLen * 0.3],
    [0.25, -bodyLen * 0.3],
  ];
  legCoords.forEach(([lx, lz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, bodyH - 0.04, lz);
    const upper = new THREE.Mesh(
      new THREE.CapsuleGeometry(isStag ? 0.08 : isDrake ? 0.125 : 0.105, legLen * 0.68, 6, 8),
      bodyMat
    );
    upper.position.y = -legLen * 0.45;
    upper.castShadow = true;
    const hoof = new THREE.Mesh(
      new THREE.CylinderGeometry(isHorse || isStag ? 0.09 : 0.11, isHorse || isStag ? 0.11 : 0.12, 0.16, 8),
      darkMat
    );
    hoof.position.y = -legLen * 0.9;
    pivot.add(upper, hoof);
    root.add(pivot);
    legs.push(pivot);
  });

  // Subtle ground aura ring for rare/epic/legendary mounts
  let auraRing: THREE.Mesh | undefined;
  if (isStag || isDrake || isPanther) {
    auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.18, 32),
      new THREE.MeshBasicMaterial({
        color: def.accentColor,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.06;
    root.add(auraRing);
  }

  const dispose = () => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return { root, body, head, tail, legs, wingL, wingR, auraRing, saddleY, dispose };
}

