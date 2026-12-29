import { FilesetResolver, HandLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';
const CDN_BASE = 'https://cdn.jsdelivr.net/gh/dddkh910/christmas-tree@main/flight-to-2027/vendor/';
export async function loadHandModel(worker = false, preferCpu = false) {
  const bases = [CDN_BASE, new URL('../vendor/', import.meta.url).href];
  let outerErr;
  for (const base of bases) {
    const root = new URL(base.endsWith('/') ? base : base + '/');
    try {
      const vision = await FilesetResolver.forVisionTasks(new URL('mediapipe/wasm', root).href);
      const options = (delegate) => ({
        baseOptions: { modelAssetPath: new URL('hand_landmarker.task', root).href, delegate },
        runningMode: 'VIDEO',
        numHands: 1,
        ...(worker ? { canvas: new OffscreenCanvas(320, 240) } : {}),
      });
      // Discrete GPUs (RTX / Radeon RX / Apple M) fly on GPU delegate;
      // Integrated GPUs (Intel Iris Xe / UHD) & mobile avoid WebGL2 contention with Three.js
      // by running CPU inside the dedicated Web Worker.
      const order = preferCpu ? ['CPU', 'GPU'] : ['GPU', 'CPU'];
      let lastErr;
      for (const delegate of order) {
        try {
          const detector = await HandLandmarker.createFromOptions(vision, options(delegate));
          return { detector, delegate };
        } catch (err) {
          lastErr = err;
          console.warn(`[HandGesture] ${delegate} delegate unavailable, trying fallback:`, err);
        }
      }
      outerErr = lastErr || new Error('HandLandmarker init failed');
    } catch (err) {
      outerErr = err;
      console.warn('[HandGesture] model asset source failed, trying fallback:', err);
    }
  }
  throw outerErr || new Error('HandLandmarker init failed');
}
