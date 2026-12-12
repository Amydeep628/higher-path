// Builds Orbi in 3D with three.js and renders each mood to a transparent PNG.
// Run with: npm run render:orbi (opens this page in headless Chromium and saves public/orbi/*.png).
// The app ships only the small images, so phones never download three.js.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const SIZE = 768;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(SIZE, SIZE);
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.append(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0.9, 0.7, 10.6);
camera.lookAt(0, 0.95, 0);

const mat = {
  robe: new THREE.MeshPhysicalMaterial({ color: 0x14a394, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.35, envMap, envMapIntensity: 0.9 }),
  hat: new THREE.MeshPhysicalMaterial({ color: 0x0f8577, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.4, envMap, envMapIntensity: 0.9 }),
  gold: new THREE.MeshPhysicalMaterial({ color: 0xffc94d, metalness: 0.85, roughness: 0.25, envMap, envMapIntensity: 1.4 }),
  skin: new THREE.MeshPhysicalMaterial({ color: 0xffd9c2, roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color(0xffb8a0), envMap, envMapIntensity: 0.6 }),
  eye: new THREE.MeshPhysicalMaterial({ color: 0x1b2430, roughness: 0.15, clearcoat: 1, envMap, envMapIntensity: 1 }),
  white: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  cheek: new THREE.MeshBasicMaterial({ color: 0xff8fa0, transparent: true, opacity: 0.55 }),
  mouth: new THREE.MeshStandardMaterial({ color: 0x3a1f2a, roughness: 0.6 }),
  tongue: new THREE.MeshStandardMaterial({ color: 0xff7b93, roughness: 0.5 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.6 }),
  ring: new THREE.MeshPhysicalMaterial({ color: 0x62d8c8, roughness: 0.2, transmission: 0.2, clearcoat: 1, emissive: 0x2bb3a3, emissiveIntensity: 0.35, envMap }),
  glowStar: new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc94d, emissiveIntensity: 1.2, metalness: 0.4, roughness: 0.3 })
};

function starShape(outer, inner, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  return shape;
}
const extrude = (shape, depth = 0.12) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 4, curveSegments: 24 });

function buildOrbi(mood) {
  const orbi = new THREE.Group();

  // Robe: a soft bell.
  const robeProfile = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = -1.2 + t * 2.0;
    const r = 0.55 + 0.75 * Math.pow(1 - t, 1.6) + 0.05 * Math.sin(t * Math.PI);
    robeProfile.push(new THREE.Vector2(r, y));
  }
  robeProfile.push(new THREE.Vector2(0.001, 0.85));
  const robe = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 64), mat.robe);
  orbi.add(robe);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(1.31, 0.07, 16, 96), mat.gold);
  hem.rotation.x = Math.PI / 2; hem.position.y = -1.15; orbi.add(hem);
  // Little gold stars on the robe.
  for (const [x, y, s] of [[-0.55, -0.55, 0.12], [0.6, -0.2, 0.1], [0.1, -0.85, 0.11], [-0.25, 0.1, 0.08]]) {
    const star = new THREE.Mesh(extrude(starShape(s, s * 0.45), 0.03), mat.gold);
    const z = Math.sqrt(Math.max(0.01, Math.pow(0.6 + 0.7 * Math.pow((0.85 - y) / 2, 1.6), 2) - x * x));
    star.position.set(x, y, z * 0.98); star.lookAt(x * 2, y, z * 2); orbi.add(star);
  }

  // Head.
  const head = new THREE.Group();
  head.position.y = 1.45;
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.95, 64, 48), mat.skin);
  face.scale.set(1.05, 0.98, 0.98);
  head.add(face);
  const onFace = (x, y) => new THREE.Vector3(x, y, Math.sqrt(Math.max(0, 0.93 * 0.93 - x * x - y * y)));
  const eye = (x, closed) => {
    const g = new THREE.Group();
    const p = onFace(x, 0.05);
    if (closed) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 12, 32, Math.PI), mat.eye);
      arc.position.copy(p); arc.position.y -= 0.03; g.add(arc);
    } else {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), mat.eye);
      ball.scale.set(0.85, 1.1, 0.45); ball.position.copy(p); g.add(ball);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), mat.white);
      shine.position.copy(p).add(new THREE.Vector3(0.05, 0.08, 0.08)); g.add(shine);
      const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), mat.white);
      shine2.position.copy(p).add(new THREE.Vector3(-0.05, -0.07, 0.08)); g.add(shine2);
    }
    return g;
  };
  const blink = mood === 'blink' || mood === 'content';
  head.add(eye(-0.33, blink));
  head.add(eye(0.33, blink || mood === 'wink'));
  for (const x of [-0.58, 0.58]) {
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.14, 32), mat.cheek);
    const p = onFace(x, -0.2); cheek.position.copy(p).multiplyScalar(1.01); cheek.lookAt(p.clone().multiplyScalar(2)); cheek.scale.y = 0.7; head.add(cheek);
  }
  if (mood === 'thinking') {
    const o = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.035, 12, 32), mat.mouth);
    o.position.copy(onFace(0.05, -0.32)); head.add(o);
  } else {
    // An open, happy smile with a tongue.
    const smile = new THREE.Shape();
    smile.moveTo(-0.22, 0); smile.quadraticCurveTo(0, -0.36, 0.22, 0); smile.quadraticCurveTo(0, -0.06, -0.22, 0);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(smile, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3 }), mat.mouth);
    const p = onFace(0, -0.22); m.position.copy(p); m.position.z -= 0.03; m.lookAt(p.clone().multiplyScalar(3)); head.add(m);
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), mat.tongue);
    tongue.scale.set(1.2, 0.55, 0.5); tongue.position.copy(onFace(0, -0.37)); tongue.position.z += 0.0; head.add(tongue);
  }
  // Eyebrows.
  for (const x of [-0.33, 0.33]) {
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 24, Math.PI * 0.7), mat.eye);
    const p = onFace(x, mood === 'thinking' ? 0.38 : 0.33); brow.position.copy(p); brow.rotation.z = Math.PI * 0.15 + (x > 0 && mood === 'thinking' ? 0.2 : 0);
    head.add(brow);
  }

  // Hat: a curled cone with a gold band, moon and star.
  const hat = new THREE.Group();
  hat.position.y = 0.62;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.4, 0.12, 64), mat.hat);
  hat.add(brim);
  const coneGeo = new THREE.ConeGeometry(0.95, 2.1, 64, 40, true);
  const pos = coneGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) + 1.05; // 0 at base, 2.1 at tip
    const t = y / 2.1;
    pos.setX(i, pos.getX(i) + Math.pow(t, 2.4) * 0.95);
    pos.setY(i, y - Math.pow(t, 3) * 0.55);
  }
  coneGeo.computeVertexNormals();
  const cone = new THREE.Mesh(coneGeo, mat.hat); cone.position.y = 0.05; hat.add(cone);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.98, 0.2, 64, 1, true), mat.gold); band.position.y = 0.17; hat.add(band);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), mat.gold); tip.position.set(0.95, 1.62, 0); hat.add(tip);
  const star = new THREE.Mesh(extrude(starShape(0.17, 0.08), 0.05), mat.gold); star.position.set(-0.25, 0.65, 0.66); star.rotation.y = -0.3; hat.add(star);
  const moon = new THREE.Shape(); moon.absarc(0, 0, 0.18, 0, Math.PI * 2, false);
  const bite = new THREE.Path(); bite.absarc(0.08, 0.05, 0.15, 0, Math.PI * 2, true); moon.holes.push(bite);
  const moonMesh = new THREE.Mesh(extrude(moon, 0.05), mat.gold); moonMesh.position.set(0.22, 0.95, 0.5); moonMesh.rotation.y = 0.2; hat.add(moonMesh);
  head.add(hat);
  head.rotation.z = -0.06;
  orbi.add(head);

  // Arm and wand.
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.55, 8, 16), mat.robe);
  arm.position.set(0.95, 0.05, 0.35); arm.rotation.z = -0.9; arm.rotation.x = -0.3; orbi.add(arm);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), mat.skin); hand.position.set(1.28, 0.28, 0.5); orbi.add(hand);
  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.1, 16), mat.wood);
  wand.position.set(1.48, 0.72, 0.5); wand.rotation.z = -0.45; orbi.add(wand);
  const wandStar = new THREE.Mesh(extrude(starShape(0.26, 0.12), 0.08), mat.glowStar);
  wandStar.position.set(1.72, 1.25, 0.46); wandStar.rotation.z = 0.2; orbi.add(wandStar);
  const glow = new THREE.PointLight(0xffd36b, 3, 3); glow.position.set(1.72, 1.25, 0.8); orbi.add(glow);
  const arm2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.45, 8, 16), mat.robe);
  arm2.position.set(-0.95, -0.1, 0.3); arm2.rotation.z = 0.5; orbi.add(arm2);
  const hand2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), mat.skin); hand2.position.set(-1.12, -0.38, 0.42); orbi.add(hand2);

  // Orbit ring with a little planet.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.045, 16, 128), mat.ring);
  ring.rotation.x = Math.PI / 2.25; ring.rotation.y = -0.12; ring.position.y = -0.35; orbi.add(ring);
  const planet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), mat.ring);
  planet.position.set(-1.75, -0.2, 0.55); orbi.add(planet);

  orbi.rotation.y = -0.25;
  return orbi;
}

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xe8fffb, 0x0b4f49, 0.9));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0x9ff5e8, 2.4); rim.position.set(-4, 3, -4); scene.add(rim);
const fill = new THREE.DirectionalLight(0xfff1e0, 0.6); fill.position.set(-3, -1, 5); scene.add(fill);

window.renderMood = mood => {
  for (const child of [...scene.children]) if (child.isGroup) scene.remove(child);
  scene.add(buildOrbi(mood));
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');
};
window.ready = true;
