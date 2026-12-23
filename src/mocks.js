// Injected before any page script. Fakes each network's ad API and records the calls in window.__pf.
export function installMocks(api) {
  const pf = window.__pf = { calls: [], inputs: 0 };
  const rec = (name) => (...args) => { pf.calls.push({ name, args: args.map(String), inputs: pf.inputs, t: performance.now() }); };
  for (const type of ['pointerdown', 'touchstart']) addEventListener(type, (e) => { if (e.isTrusted) pf.inputs++; }, true);
  window.open = (url) => { rec('window.open')(url); return null; };
  if (api === 'mintegral') for (const f of ['install', 'gameReady', 'gameEnd', 'gameStart', 'gameClose']) window[f] = rec(f);
  if (api === 'fb') window.FbPlayableAd = { onCTAClick: rec('FbPlayableAd.onCTAClick') };
  if (api === 'pangle') window.openAppStore = rec('openAppStore');
  if (api === 'liftoff') addEventListener('message', (e) => { if (typeof e.data === 'string') rec('postMessage:' + e.data)(); });
  // Wrap the playable-forge shim as soon as it is assigned.
  let shim;
  Object.defineProperty(window, 'Playable', {
    configurable: true, get: () => shim,
    set(v) { const end = v.gameEnd; v.gameEnd = () => { rec('Playable.gameEnd')(); end(); }; shim = v; },
  });
}

export function mraidMock() {
  const pf = window.__pf, on = {};
  let state = 'loading', viewable = false;
  const fire = (e, v) => (on[e] ?? []).slice().forEach((f) => f(v));
  const size = () => ({ x: 0, y: 0, width: innerWidth, height: innerHeight });
  window.mraid = {
    getVersion: () => '2.0', getState: () => state, isViewable: () => viewable, getPlacementType: () => 'interstitial',
    addEventListener: (e, f) => { (on[e] ??= []).push(f); }, removeEventListener: (e, f) => { on[e] = f ? (on[e] ?? []).filter((g) => g !== f) : []; },
    open: (url) => { pf.calls.push({ name: state === 'loading' ? 'mraid.open (before ready)' : 'mraid.open', args: [String(url)], inputs: pf.inputs, t: performance.now() }); },
    close() {}, expand() {}, resize() {}, useCustomClose() {}, supports: () => false,
    getScreenSize: size, getMaxSize: size, getCurrentPosition: size, getDefaultPosition: size, setOrientationProperties() {}, getOrientationProperties: () => ({}),
    setExpandProperties() {}, getExpandProperties: () => ({}), setResizeProperties() {}, getResizeProperties: () => ({}),
  };
  setTimeout(() => { state = 'default'; fire('ready'); fire('stateChange', state); setTimeout(() => { viewable = true; fire('viewableChange', true); }, 30); }, 30);
}
