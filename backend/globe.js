// 3D globe for TravelNest — built with Three.js and bundled to assets/globe.bundle.js
import * as THREE from 'three';

function latLonToVec3(lat, lon, r) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

function initGlobe(container, destinations, onSelect) {
  const width = () => container.clientWidth || 600;
  const height = () => container.clientHeight || 600;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width(), height());
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.cursor = 'grab';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width() / height(), 0.1, 100);
  camera.position.set(0, 0.6, 6.2);

  const root = new THREE.Group();
  scene.add(root);
  root.rotation.x = 0.35;

  const R = 2;

  // Dark core sphere
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(R * 0.995, 64, 64),
    new THREE.MeshBasicMaterial({ color: 0x0a1424 })
  );
  root.add(core);

  // Dotted "landmass" — random points on the sphere, denser in bands
  const dotCount = 9000;
  const positions = new Float32Array(dotCount * 3);
  const colors = new Float32Array(dotCount * 3);
  const teal = new THREE.Color(0x2dd4bf);
  const gold = new THREE.Color(0xf5b841);
  for (let i = 0; i < dotCount; i++) {
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    const p = new THREE.Vector3(s * Math.cos(t), u, s * Math.sin(t)).multiplyScalar(R * 1.005);
    positions.set([p.x, p.y, p.z], i * 3);
    const c = Math.random() < 0.12 ? gold : teal.clone().lerp(new THREE.Color(0x1d4ed8), Math.random() * 0.5);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  dotGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const dots = new THREE.Points(
    dotGeo,
    new THREE.PointsMaterial({ size: 0.022, vertexColors: true, transparent: true, opacity: 0.9 })
  );
  root.add(dots);

  // Graticule (latitude / longitude lines)
  const gratMat = new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.12 });
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts = [];
    for (let lon = -180; lon <= 180; lon += 4) pts.push(latLonToVec3(lat, lon, R * 1.002));
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gratMat));
  }
  for (let lon = -180; lon < 180; lon += 30) {
    const pts = [];
    for (let lat = -90; lat <= 90; lat += 4) pts.push(latLonToVec3(lat, lon, R * 1.002));
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gratMat));
  }

  // Atmosphere glow (back-face shell)
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.18, 64, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
      fragmentShader: `varying vec3 vN; void main(){ float i = pow(0.72 - dot(vN, vec3(0,0,1.0)), 3.0); gl_FragColor = vec4(0.18,0.83,0.75,1.0) * i; }`
    })
  );
  scene.add(glow);

  // Markers for each destination
  const markerGroup = new THREE.Group();
  root.add(markerGroup);
  const pickables = [];
  const pulses = [];

  destinations.forEach((d) => {
    const pos = latLonToVec3(d.lat, d.lon, R * 1.01);
    const colorHex = d.accent ? new THREE.Color(d.accent) : new THREE.Color(0xf5b841);
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 16, 16),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    pin.position.copy(pos);
    pin.userData = { id: d.id };
    markerGroup.add(pin);
    pickables.push(pin);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.075, 32),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    ring.position.copy(pos);
    ring.lookAt(pos.clone().multiplyScalar(2));
    markerGroup.add(ring);
    pulses.push({ ring, phase: Math.random() * Math.PI * 2 });

    // Vertical beam
    const beamEnd = pos.clone().multiplyScalar(1 + 0.12);
    const beam = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([pos, beamEnd]),
      new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.6 })
    );
    markerGroup.add(beam);
  });

  // Arcs between a few consecutive destinations for a "journey" feel
  const arcMat = new THREE.LineBasicMaterial({ color: 0xf5b841, transparent: true, opacity: 0.35 });
  for (let i = 0; i < destinations.length - 1; i += 3) {
    const a = latLonToVec3(destinations[i].lat, destinations[i].lon, R);
    const b = latLonToVec3(destinations[i + 1].lat, destinations[i + 1].lon, R);
    const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(R * 1.45);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(60)), arcMat));
  }

  // Starfield
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(1500 * 3);
  for (let i = 0; i < 1500; i++) {
    const r = 18 + Math.random() * 22;
    const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    starPos.set([r * s * Math.cos(t), r * u, r * s * Math.sin(t)], i * 3);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.7 })));

  // Interaction: drag to rotate, click marker to select
  let dragging = false, lastX = 0, lastY = 0, moved = 0;
  let velocityY = 0;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const el = renderer.domElement;

  el.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; moved = 0;
    el.style.cursor = 'grabbing';
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    velocityY = dx * 0.0035;
    root.rotation.y += velocityY;
    root.rotation.x = Math.max(-0.9, Math.min(0.9, root.rotation.x + dy * 0.003));
    lastX = e.clientX; lastY = e.clientY;
  });
  el.addEventListener('pointerup', (e) => {
    dragging = false;
    el.style.cursor = 'grab';
    if (moved < 6) {
      const rect = el.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(pickables, false)[0];
      if (hit && onSelect) onSelect(hit.object.userData.id);
    }
  });

  // Respond to hover on markers
  el.addEventListener('pointermove', (e) => {
    if (dragging) return;
    const rect = el.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    el.style.cursor = raycaster.intersectObjects(pickables, false).length ? 'pointer' : 'grab';
  });

  // Animate
  const clock = new THREE.Clock();
  let autoSpin = true;
  let running = true;
  let focusTarget = null;
  function animate() {
    if (!running) return;
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    if (!dragging) {
      velocityY *= 0.95;
      root.rotation.y += autoSpin ? 0.0022 : 0;
      root.rotation.y += velocityY;
    }
    if (focusTarget) {
      const diff = ((focusTarget.y - root.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      root.rotation.y += diff * 0.06;
      root.rotation.x += (focusTarget.x - root.rotation.x) * 0.06;
      if (Math.abs(diff) < 0.001) focusTarget = null;
    }
    pulses.forEach((p) => {
      const s = 1 + 0.5 * Math.abs(Math.sin(t * 1.8 + p.phase));
      p.ring.scale.set(s, s, s);
      p.ring.material.opacity = 0.9 - 0.6 * Math.abs(Math.sin(t * 1.8 + p.phase));
    });
    dots.rotation.y += 0.0003;
    renderer.render(scene, camera);
  }
  animate();

  const onResize = () => {
    renderer.setSize(width(), height());
    camera.aspect = width() / height();
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', onResize);

  return {
    setAutoSpin(v) { autoSpin = v; },
    focus(id) {
      const d = destinations.find((x) => x.id === id);
      if (!d) return;
      const p = latLonToVec3(d.lat, d.lon, 1);
      // Rotate around Y so the destination faces the camera; tilt X toward its latitude
      focusTarget = {
        y: Math.atan2(-p.x, p.z),
        x: Math.max(-0.9, Math.min(0.9, -p.y * 0.7 + 0.1)),
      };
      autoSpin = false;
      velocityY = 0;
    },
    dispose() {
      running = false;
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      container.innerHTML = '';
    }
  };
}

window.initGlobe = initGlobe;
export { initGlobe };
