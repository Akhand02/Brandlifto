/* Brandlifto — hero 3D stage: sweeping spotlights, falling confetti, floating bokeh.
   Three.js is loaded from a CDN; if it fails, the hero still shows the photo. */
const canvas = document.getElementById("stage3d");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (canvas && !reduced) {
  import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js")
    .then((THREE) => init(THREE))
    .catch(() => canvas.remove());
}

function init(THREE) {
  const hero = canvas.parentElement;
  const small = window.innerWidth < 760;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !small, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0b0a09, 14, 34);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const palette = [0xff4a1c, 0xff7a3d, 0xffb547, 0xf5efe6, 0xff4a1c];

  /* ---------- Spotlight beams ---------- */
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(0xffb547) }, uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uTime;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        float along = pow(vUv.y, 1.8);
        float edge = pow(abs(dot(vN, vV)), 2.2);
        float flicker = 0.9 + 0.1 * sin(uTime * 3.0 + vUv.y * 10.0);
        gl_FragColor = vec4(uColor, along * edge * 0.32 * flicker);
      }`,
  });
  const beamGeo = new THREE.ConeGeometry(3.2, 26, 48, 1, true);
  beamGeo.translate(0, -13, 0); // apex at origin, beam points down
  const beams = [];
  const beamDefs = small
    ? [{ x: -5, c: 0xffb547, s: 0.5, p: 0 }, { x: 5, c: 0xff7a3d, s: 0.42, p: 2 }]
    : [{ x: -11, c: 0xffb547, s: 0.45, p: 0 }, { x: -4, c: 0xff4a1c, s: 0.6, p: 1.4 }, { x: 4, c: 0xffd9a0, s: 0.5, p: 2.8 }, { x: 11, c: 0xff7a3d, s: 0.4, p: 4.1 }];
  beamDefs.forEach((d) => {
    const m = beamMat.clone();
    m.uniforms.uColor.value = new THREE.Color(d.c);
    const mesh = new THREE.Mesh(beamGeo, m);
    mesh.position.set(d.x, 10, -6);
    mesh.userData = d;
    scene.add(mesh);
    beams.push(mesh);
  });

  /* ---------- Confetti (instanced, falling + tumbling) ---------- */
  const COUNT = small ? 160 : 420;
  const confGeo = new THREE.PlaneGeometry(0.16, 0.3);
  const confMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.35, metalness: 0.55 });
  const confetti = new THREE.InstancedMesh(confGeo, confMat, COUNT);
  const parts = [];
  const color = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    parts.push({
      x: (Math.random() - 0.5) * 34,
      y: Math.random() * 24 - 10,
      z: (Math.random() - 0.5) * 16 - 2,
      vy: 0.6 + Math.random() * 1.2,
      sway: Math.random() * Math.PI * 2,
      swaySpd: 0.6 + Math.random() * 1.4,
      rx: Math.random() * Math.PI, ry: Math.random() * Math.PI, rz: Math.random() * Math.PI,
      vr: 0.8 + Math.random() * 2.6,
      s: 0.6 + Math.random() * 0.9,
    });
    confetti.setColorAt(i, color.setHex(palette[i % palette.length]));
  }
  scene.add(confetti);

  /* ---------- Bokeh dust ---------- */
  const DUST = small ? 120 : 320;
  const dustGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 40;
    dPos[i * 3 + 1] = (Math.random() - 0.5) * 22;
    dPos[i * 3 + 2] = (Math.random() - 0.5) * 20 - 4;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  const dotTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,220,170,.6)"); gr.addColorStop(1, "rgba(255,180,80,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.35, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffc27a, opacity: 0.7 }));
  scene.add(dust);

  /* ---------- Floating 3D shapes (stage props) ---------- */
  const props = [];
  const propMat = (c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.75, roughness: 0.2, emissive: c, emissiveIntensity: 0.12 });
  if (!small) {
    const shapes = [
      [new THREE.TorusGeometry(1.1, 0.32, 32, 80), 0xff4a1c, [9.5, 3.4, -2]],
      [new THREE.IcosahedronGeometry(0.9, 0), 0xffb547, [-10, 4.6, -3]],
      [new THREE.OctahedronGeometry(0.75, 0), 0xf5efe6, [12.5, -2.6, -4]],
      [new THREE.TorusKnotGeometry(0.6, 0.2, 120, 16), 0xff7a3d, [-12.5, -1.8, -5]],
    ];
    shapes.forEach(([g, c, p], i) => {
      const m = new THREE.Mesh(g, propMat(c));
      m.position.set(...p);
      m.userData = { base: p[1], ph: i * 1.7 };
      scene.add(m); props.push(m);
    });
  }

  /* ---------- Lights ---------- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.PointLight(0xffb547, 60, 40); key.position.set(-6, 8, 6); scene.add(key);
  const rim = new THREE.PointLight(0xff4a1c, 80, 40); rim.position.set(8, -4, 4); scene.add(rim);
  const front = new THREE.DirectionalLight(0xffffff, 0.8); front.position.set(0, 2, 10); scene.add(front);

  /* ---------- Resize / visibility / pointer ---------- */
  const resize = () => {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(hero);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loop(); });

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.tx = e.clientX / window.innerWidth - 0.5;
    mouse.ty = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  /* ---------- Animate ---------- */
  const dummy = new THREE.Object3D();
  const clock = new THREE.Clock();
  let running = false;

  function frame() {
    if (!visible || document.hidden) { running = false; return; }
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    camera.position.x = mouse.x * 3;
    camera.position.y = -mouse.y * 2;
    camera.lookAt(0, 0, -4);

    beams.forEach((b) => {
      const d = b.userData;
      b.rotation.z = Math.sin(t * d.s + d.p) * 0.55;
      b.rotation.x = Math.cos(t * d.s * 0.8 + d.p) * 0.25 + 0.15;
      b.material.uniforms.uTime.value = t;
    });

    for (let i = 0; i < COUNT; i++) {
      const p = parts[i];
      p.y -= p.vy * dt;
      p.sway += p.swaySpd * dt;
      p.rx += p.vr * dt; p.ry += p.vr * 0.7 * dt;
      if (p.y < -12) { p.y = 12 + Math.random() * 4; p.x = (Math.random() - 0.5) * 34; }
      dummy.position.set(p.x + Math.sin(p.sway) * 0.6, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      confetti.setMatrixAt(i, dummy.matrix);
    }
    confetti.instanceMatrix.needsUpdate = true;

    dust.rotation.y = t * 0.02;
    dust.position.y = Math.sin(t * 0.3) * 0.4;

    props.forEach((m) => {
      m.rotation.x += dt * 0.4; m.rotation.y += dt * 0.6;
      m.position.y = m.userData.base + Math.sin(t * 0.8 + m.userData.ph) * 0.5;
    });

    key.position.x = Math.sin(t * 0.4) * 9;
    rim.position.x = Math.cos(t * 0.35) * 10;

    renderer.render(scene, camera);
  }
  function loop() { if (!running && visible && !document.hidden) { running = true; clock.getDelta(); frame(); } }
  loop();
}
