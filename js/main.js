import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MindARThree } from 'mindar-image-three';
import { CONFIG } from './config.js';
import { createPlaceholder } from './placeholders.js';

const $ = (id) => document.getElementById(id);
const ui = {
  loading: $('loading'), loadingText: $('loading-text'),
  hint: $('hint'), hintText: $('hint-text'), hintImage: $('hint-image'),
  bubble: $('bubble'), bubbleTitle: $('bubble-title'), bubbleText: $('bubble-text'),
  bubbleSteps: $('bubble-steps'), bubblePages: $('bubble-pages'),
  bubblePagesLabel: $('bubble-pages-label'), bubbleThumbs: $('bubble-thumbs'), bubbleNext: $('bubble-next'),
  progress: $('progress'),
  error: $('error'), errorText: $('error-text'), retry: $('retry'),
};

const seen = new Set();          // índices de páginas ya escaneadas
const visibleNow = new Set();    // índices actualmente visibles
const entries = [];              // un registro por target (modelo, mixer, estado)
const clock = new THREE.Clock();
const gltfLoader = new GLTFLoader();
let currentMindar = null;
const SPAWN_SCALE_MULTIPLIER = 0.5;
const SPAWN_DURATION = 0.8;

const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function getCameraTrack() {
  const video = $('ar-container').querySelector('video');
  return video?.srcObject?.getVideoTracks?.()[0] ?? null;
}

function stopStream(stream) {
  stream.getTracks().forEach((track) => track.stop());
}

async function findHighestResolutionCamera() {
  if (!navigator.mediaDevices?.getUserMedia || !navigator.mediaDevices?.enumerateDevices) {
    console.warn('[Catálogo AR] No se pueden comprobar las cámaras; se usará la cámara predeterminada.');
    return null;
  }

  let permissionStream;
  try {
    permissionStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' } },
    });
  } catch (err) {
    console.warn('[Catálogo AR] No se pudieron consultar las cámaras; se usará la cámara predeterminada.', err);
    return null;
  } finally {
    if (permissionStream) stopStream(permissionStream);
  }

  let cameras;
  try {
    cameras = (await navigator.mediaDevices.enumerateDevices())
      .filter((device) => device.kind === 'videoinput');
  } catch (err) {
    console.warn('[Catálogo AR] No se pudo enumerar las cámaras; se usará la cámara predeterminada.', err);
    return null;
  }
  let selectedCameraId = null;
  let selectedCameraLabel = null;
  let maxPixelCount = 0;

  for (const [index, device] of cameras.entries()) {
    const label = device.label || `Cámara ${index + 1}`;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { deviceId: { exact: device.deviceId } },
      });
      const track = stream.getVideoTracks()[0];
      const capabilities = track?.getCapabilities?.();
      const maxWidth = capabilities?.width?.max;
      const maxHeight = capabilities?.height?.max;
      if (Number.isFinite(maxWidth) && Number.isFinite(maxHeight)) {
        try {
          await track.applyConstraints({
            width: { ideal: maxWidth },
            height: { ideal: maxHeight },
          });
        } catch (err) {
          console.warn(`[Catálogo AR] No se pudo probar la resolución máxima de "${label}".`, err);
        }
      }
      const settings = track?.getSettings?.();
      const width = settings?.width ?? maxWidth ?? 0;
      const height = settings?.height ?? maxHeight ?? 0;
      const pixelCount = width * height;
      console.info(`[Catálogo AR] Cámara "${label}": ${width}x${height} (${pixelCount} píxeles).`);
      if (pixelCount > maxPixelCount) {
        maxPixelCount = pixelCount;
        selectedCameraId = device.deviceId;
        selectedCameraLabel = label;
      }
    } catch (err) {
      console.warn(`[Catálogo AR] No se pudo comprobar la cámara "${label}".`, err);
    } finally {
      if (stream) stopStream(stream);
    }
  }

  if (selectedCameraId) {
    console.info(`[Catálogo AR] Se usará "${selectedCameraLabel}", la cámara de mayor resolución (${maxPixelCount} píxeles).`);
    return selectedCameraId;
  }

  console.info('[Catálogo AR] No se pudo determinar la resolución de ninguna cámara; se usará la cámara predeterminada.');
  return null;
}

/* ---------- UI ---------- */

function buildProgress() {
  ui.progress.innerHTML = '';
  CONFIG.targets.forEach((t) => {
    const s = document.createElement('span');
    s.dataset.index = t.index;
    s.textContent = t.label;
    ui.progress.appendChild(s);
  });
}

function setText(el, text) {
  el.textContent = text || '';
  el.classList.toggle('hidden', !text);
}

/** Llena el globo con los textos de la página (ver config.js). Lo que venga vacío se oculta. */
function fillBubble(t) {
  setText(ui.bubbleTitle, t.title);
  setText(ui.bubbleText, t.description);
  setText(ui.bubbleNext, t.next);

  const steps = t.steps ?? [];
  ui.bubbleSteps.replaceChildren(...steps.map((text) => {
    const li = document.createElement('li');
    li.textContent = text;
    return li;
  }));
  ui.bubbleSteps.classList.toggle('hidden', steps.length === 0);

  // Junto a las instrucciones se muestran las miniaturas de las demás páginas.
  const pages = steps.length ? CONFIG.targets.filter((p) => p !== t && p.image) : [];
  ui.bubblePagesLabel.textContent = CONFIG.texts.pagesToScan;
  ui.bubbleThumbs.replaceChildren(...pages.map((p) => {
    const img = document.createElement('img');
    img.src = p.image;
    img.alt = p.title;
    return img;
  }));
  ui.bubblePages.classList.toggle('hidden', pages.length === 0);
}

/** Mueve la punta del globo para que apunte al modelo en pantalla. */
const tailPoint = new THREE.Vector3();
function updateBubbleTail(entry, camera, canvas) {
  entry.group.getWorldPosition(tailPoint).project(camera);
  if (!Number.isFinite(tailPoint.x)) return;
  const view = canvas.getBoundingClientRect();
  const bubble = ui.bubble.getBoundingClientRect();
  const x = view.left + ((tailPoint.x + 1) / 2) * view.width - bubble.left;
  const margin = 36; // evita las esquinas redondeadas
  ui.bubble.style.setProperty('--tail-x', `${Math.min(Math.max(x, margin), bubble.width - margin)}px`);
}

function refreshUI() {
  ui.progress.querySelectorAll('span').forEach((s) => {
    const i = Number(s.dataset.index);
    s.classList.toggle('seen', seen.has(i));
    s.classList.toggle('active', visibleNow.has(i));
  });

  if (visibleNow.size > 0) {
    const i = [...visibleNow][0];
    const t = CONFIG.targets.find((x) => x.index === i);
    fillBubble(t);
    ui.bubble.classList.remove('hidden');
    ui.hint.classList.add('hidden');
    return;
  }

  ui.bubble.classList.add('hidden');
  const T = CONFIG.texts;
  const nextUnseen = CONFIG.targets.find((t) => !seen.has(t.index));
  if (seen.size === 0) ui.hintText.textContent = T.scanCover;
  else if (nextUnseen) ui.hintText.textContent = T.scanNext(nextUnseen.title);
  else ui.hintText.textContent = T.scanAgain;
  const hintImage = seen.size > 0 ? nextUnseen?.image : null;
  if (hintImage) ui.hintImage.src = hintImage;
  ui.hintImage.classList.toggle('hidden', !hintImage);
  ui.hint.classList.remove('hidden');
}

function showError(err) {
  console.error(err);
  const denied = err && (err.name === 'NotAllowedError' || /permission|denied/i.test(String(err.message || err)));
  ui.errorText.textContent = denied ? CONFIG.texts.cameraDenied : CONFIG.texts.generic;
  ui.loading.classList.add('hidden');
  ui.hint.classList.add('hidden');
  ui.error.classList.remove('hidden');
}

/* ---------- Modelos ---------- */

async function loadModel(def) {
  if (def.model) {
    try {
      const gltf = await gltfLoader.loadAsync(def.model);
      let mixer = null;
      if (gltf.animations && gltf.animations.length) {
        mixer = new THREE.AnimationMixer(gltf.scene);
        gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
      }
      return { object: gltf.scene, mixer, isPlaceholder: false };
    } catch (e) {
      console.warn(`[Catálogo AR] No se pudo cargar "${def.model}". Se usa placeholder.`);
    }
  }
  return { object: createPlaceholder(def.placeholder), mixer: null, isPlaceholder: true };
}

/* ---------- Arranque ---------- */

async function start() {
  // Limpia un intento anterior (botón "Reintentar")
  if (currentMindar) {
    try { currentMindar.renderer.setAnimationLoop(null); await currentMindar.stop(); } catch (_) {}
    $('ar-container').innerHTML = '';
    currentMindar = null;
  }
  seen.clear(); visibleNow.clear();

  ui.error.classList.add('hidden');
  ui.loading.classList.remove('hidden');
  ui.loadingText.textContent = CONFIG.texts.loading;
  document.title = `Catálogo AR – ${CONFIG.company}`;
  $('loading-title').textContent = CONFIG.company;

  const environmentDeviceId = await findHighestResolutionCamera();
  const mindar = new MindARThree({
    container: $('ar-container'),
    imageTargetSrc: CONFIG.mindFile,
    maxTrack: CONFIG.maxTrack,
    environmentDeviceId,
    ...CONFIG.tracking,
    uiLoading: 'no', uiScanning: 'no', uiError: 'no',
  });
  currentMindar = mindar;
  const { renderer, scene, camera } = mindar;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Luces (suficientes para modelos PBR sin mapa de entorno)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(0.5, 1, 1.2);
  scene.add(sun);

  entries.length = 0;
  for (const def of CONFIG.targets) {
    const anchor = mindar.addAnchor(def.index);
    const { object, mixer, isPlaceholder } = await loadModel(def);

    const rawPosition = new THREE.Vector3();
    const rawQuaternion = new THREE.Quaternion();
    const rawScale = new THREE.Vector3();
    const smoothPosition = new THREE.Vector3();
    const smoothQuaternion = new THREE.Quaternion();
    const smoothScale = new THREE.Vector3();

    const group = new THREE.Group();
    group.position.set(...def.position);
    group.rotation.set(...def.rotation);
    group.add(object);
    anchor.group.add(group);

    const entry = {
      def, anchor, group, object, mixer, isPlaceholder, appear: 0, baseScale: def.scale,
      rawPosition, rawQuaternion, rawScale, smoothPosition, smoothQuaternion, smoothScale,
      hasSmoothedPose: false,
    };
    group.scale.setScalar(0);
    entries.push(entry);

    anchor.onTargetFound = () => {
      entry.appear = 0;
      entry.hasSmoothedPose = false;
      seen.add(def.index);
      visibleNow.add(def.index);
      refreshUI();
    };
    anchor.onTargetLost = () => {
      entry.hasSmoothedPose = false;
      visibleNow.delete(def.index);
      refreshUI();
    };
  }

  await mindar.start();   // pide permiso de cámara y carga el .mind

  buildProgress();
  ui.progress.classList.remove('hidden');
  ui.loading.classList.add('hidden');
  refreshUI();

  // Bucle de render: aquí se concentran las animaciones.
  clock.start();
  renderer.setAnimationLoop(() => {
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.elapsedTime;

    for (const e of entries) {
      if (!e.anchor.group.visible) continue;

      const anchorGroup = e.anchor.group;
      anchorGroup.matrix.decompose(e.rawPosition, e.rawQuaternion, e.rawScale);
      if (!e.hasSmoothedPose) {
        e.smoothPosition.copy(e.rawPosition);
        e.smoothQuaternion.copy(e.rawQuaternion);
        e.smoothScale.copy(e.rawScale);
        e.hasSmoothedPose = true;
      } else {
        // Conserva una respuesta similar entre tasas de cuadros y suaviza la pose en el mismo grupo.
        const dt = Math.min(delta, 0.1);
        const positionAlpha = 1 - Math.pow(1 - CONFIG.poseSmoothing.position, dt * 60);
        const rotationAlpha = 1 - Math.pow(1 - CONFIG.poseSmoothing.rotation, dt * 60);
        e.smoothPosition.lerp(e.rawPosition, positionAlpha);
        e.smoothQuaternion.slerp(e.rawQuaternion, rotationAlpha);
        e.smoothScale.lerp(e.rawScale, positionAlpha);
      }
      anchorGroup.matrix.compose(e.smoothPosition, e.smoothQuaternion, e.smoothScale);
      anchorGroup.matrixWorldNeedsUpdate = true;

      // Entrada con rebote al detectar la página
      if (e.appear < 1) {
        e.appear = Math.min(1, e.appear + delta / SPAWN_DURATION);
        e.group.scale.setScalar(Math.max(0, e.baseScale * SPAWN_SCALE_MULTIPLIER * easeOutBack(e.appear)));
      }

      e.mixer?.update(delta);                     // animaciones del .glb
      e.object.userData.update?.(delta, elapsed); // animación del placeholder
      e.def.onUpdate?.(e, delta, elapsed);        // hook personalizado desde config.js
    }

    renderer.render(scene, camera);

    const tracked = entries.find((e) => visibleNow.has(e.def.index));
    if (tracked) updateBubbleTail(tracked, camera, renderer.domElement);
  });
}

ui.retry.addEventListener('click', () => start().catch(showError));
start().catch(showError);
