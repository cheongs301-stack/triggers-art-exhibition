const pendingLinks = document.querySelectorAll("[data-pending-link]");
const toast = document.querySelector(".toast");
const progress = document.querySelector(".scroll-progress");
const cursorLight = document.querySelector(".cursor-light");
const tiltSurfaces = document.querySelectorAll(".tilt-surface");
let toastTimer;

pendingLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const href = link.getAttribute("href");

    if (!href || href === "#") {
      event.preventDefault();
      showToast("구글폼 링크를 연결하면 바로 신청 버튼으로 사용할 수 있습니다.");
    }
  });
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");

  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2800);
}

window.addEventListener("scroll", updateScrollProgress, { passive: true });
window.addEventListener("pointermove", updateCursorLight, { passive: true });

tiltSurfaces.forEach((surface) => {
  surface.addEventListener("pointermove", (event) => tiltSurface(event, surface));
  surface.addEventListener("pointerleave", () => resetTilt(surface));
});

updateScrollProgress();
initHeroScene();

function updateScrollProgress() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const percent = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
  progress.style.width = `${percent}%`;
}

function updateCursorLight(event) {
  cursorLight.style.left = `${event.clientX}px`;
  cursorLight.style.top = `${event.clientY}px`;
}

function tiltSurface(event, surface) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const rect = surface.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  const maxTilt = surface.classList.contains("art-card") ? 8 : 4;

  surface.style.setProperty("--tilt-x", `${(-y * maxTilt).toFixed(2)}deg`);
  surface.style.setProperty("--tilt-y", `${(x * maxTilt).toFixed(2)}deg`);
}

function resetTilt(surface) {
  surface.style.setProperty("--tilt-x", "0deg");
  surface.style.setProperty("--tilt-y", "0deg");
}

function initHeroScene() {
  const fallbackCanvas = document.querySelector("#hero-canvas");
  const threeCanvas = document.querySelector("#three-canvas");

  if (!fallbackCanvas) {
    return;
  }

  initCanvasFallback(fallbackCanvas);

  if (window.THREE && threeCanvas && canUseWebGL()) {
    try {
      initThreeGallery(threeCanvas);
    } catch (error) {
      console.warn("Three.js scene fallback active:", error.message);
    }
  }
}

function canUseWebGL() {
  const probe = document.createElement("canvas");
  return Boolean(probe.getContext("webgl") || probe.getContext("experimental-webgl"));
}

function initThreeGallery(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const group = new THREE.Group();
  const pointer = { x: 0, y: 0 };
  const panels = [];

  camera.position.set(0, 0.1, 7.2);
  scene.add(group);

  const ambient = new THREE.AmbientLight(0xffffff, 1.2);
  const cyanLight = new THREE.PointLight(0x50e2ff, 3.5, 11);
  const limeLight = new THREE.PointLight(0xb8ff58, 1.8, 10);
  cyanLight.position.set(2.2, 1.4, 2.8);
  limeLight.position.set(-2.8, -1.3, 3.4);
  scene.add(ambient, cyanLight, limeLight);

  const panelGeometry = new THREE.BoxGeometry(1.05, 1.55, 0.035);
  const panelColors = [0x50e2ff, 0xdfe7e6, 0xb8ff58, 0xff6f61, 0x8af4ff];

  for (let index = 0; index < 34; index += 1) {
    const material = new THREE.MeshPhysicalMaterial({
      color: panelColors[index % panelColors.length],
      emissive: panelColors[index % panelColors.length],
      emissiveIntensity: index % 3 === 0 ? 0.18 : 0.08,
      metalness: 0.15,
      roughness: 0.32,
      transmission: 0.34,
      transparent: true,
      opacity: 0.72,
    });
    const panel = new THREE.Mesh(panelGeometry, material);
    const row = Math.floor(index / 7);
    const column = index % 7;

    panel.position.set((column - 2.4) * 0.95 + row * 0.24, (row - 2) * 0.68, -row * 0.58);
    panel.rotation.set((row - 2) * 0.08, -0.55 + column * 0.13, (column - 3) * 0.035);
    panel.userData = {
      baseY: panel.position.y,
      speed: 0.6 + index * 0.018,
    };
    panels.push(panel);
    group.add(panel);
  }

  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0xdfe7e6,
    transparent: true,
    opacity: 0.18,
  });
  const lineGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-4.6, -2.2, -1.6),
    new THREE.Vector3(4.7, 1.8, -5),
  ]);
  scene.add(new THREE.Line(lineGeometry, lineMaterial));

  window.addEventListener(
    "pointermove",
    (event) => {
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    },
    { passive: true },
  );

  window.addEventListener("resize", resize);
  resize();
  renderer.setAnimationLoop(render);

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.setSize(width, height, false);
  }

  function render(time) {
    const seconds = time * 0.001;

    group.rotation.y = -0.19 + pointer.x * 0.16;
    group.rotation.x = pointer.y * 0.09;
    group.position.x = 1.45 + pointer.x * 0.18;
    group.position.y = -0.05 - pointer.y * 0.12;

    panels.forEach((panel, index) => {
      panel.position.y = panel.userData.baseY + Math.sin(seconds * panel.userData.speed + index) * 0.045;
      panel.rotation.z += 0.0008 * (index % 2 === 0 ? 1 : -1);
    });

    renderer.render(scene, camera);
  }
}

function initCanvasFallback(canvas) {
  const context = canvas.getContext("2d");
  const pointer = { x: 0, y: 0 };
  const panels = Array.from({ length: 28 }, (_, index) => ({
    x: 0.52 + (index % 7) * 0.07 + Math.floor(index / 7) * 0.035,
    y: 0.2 + Math.floor(index / 7) * 0.16,
    z: 0.55 + Math.floor(index / 7) * 0.22,
    hue: index % 4,
  }));

  window.addEventListener(
    "pointermove",
    (event) => {
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    },
    { passive: true },
  );
  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(draw);

  function resize() {
    canvas.width = Math.floor(canvas.clientWidth * Math.min(window.devicePixelRatio, 1.8));
    canvas.height = Math.floor(canvas.clientHeight * Math.min(window.devicePixelRatio, 1.8));
  }

  function draw(time) {
    const width = canvas.width;
    const height = canvas.height;
    const colors = [
      "rgba(80,226,255,0.42)",
      "rgba(223,231,230,0.36)",
      "rgba(184,255,88,0.28)",
      "rgba(255,111,97,0.26)",
    ];

    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(pointer.x * width * 0.035, pointer.y * height * 0.035);

    panels.forEach((panel, index) => {
      const depth = 1 / panel.z;
      const panelWidth = width * 0.08 * depth;
      const panelHeight = panelWidth * 1.45;
      const x = width * panel.x + Math.sin(time * 0.0008 + index) * 7 * depth;
      const y = height * panel.y + Math.cos(time * 0.0007 + index) * 6 * depth;

      context.save();
      context.translate(x, y);
      context.transform(1, 0.08 * depth, -0.28 * depth, 1, 0, 0);
      context.fillStyle = colors[panel.hue];
      context.strokeStyle = "rgba(244,247,246,0.24)";
      context.lineWidth = Math.max(1, 1.3 * depth);
      context.shadowColor = "rgba(80,226,255,0.32)";
      context.shadowBlur = 26 * depth;
      context.fillRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight);
      context.strokeRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight);
      context.restore();
    });

    context.restore();
    requestAnimationFrame(draw);
  }
}
