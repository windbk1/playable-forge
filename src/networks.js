const MB = 1024 * 1024;

// Shared runtime the game calls: Playable.cta(), Playable.gameEnd(), Playable.onReady(fn).
const core = (impl) => `<script>(function(){var r=false,q=[];var P=window.Playable={storeUrl:'__STORE__',
onReady:function(f){r?f():q.push(f)},_ready:function(){if(r)return;r=true;q.splice(0).forEach(function(f){f()})},
cta:function(){${impl.cta}},gameEnd:function(){${impl.end ?? ''}}};${impl.boot}})();</script>`;

const mraidBoot = `function go(){mraid.isViewable()?P._ready():mraid.addEventListener('viewableChange',function(v){v&&P._ready()})}
if(window.mraid){mraid.getState()==='loading'?mraid.addEventListener('ready',go):go()}else{window.addEventListener('load',P._ready)}`;
const mraidCta = `window.mraid?mraid.open(P.storeUrl):window.open(P.storeUrl)`;
const mraidTag = '<script src="mraid.js"></script>';
const onLoad = `window.addEventListener('load',P._ready)`;
const EXIT_API = 'https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js';
const PANGLE_SDK = 'https://sf16-muse-va.ibytedtos.com/obj/union-fe-nc-i18n/playable/sdk/playable-sdk.js';
const VERIFIED = '2026-12-23';
const mraid = (o) => ({ maxBytes: 5 * MB, format: 'html', api: 'mraid', cta: /\bmraid\s*\.\s*open\b/, head: mraidTag, shim: core({ cta: mraidCta, boot: mraidBoot }), ...o });

/**
 * maxBytes / maxFiles / format / entry: packaging limits. api: which ad API the page may use. cta: the call that must be present.
 * maxZipBytes: this network also takes a zip, up to this size.
 * hosts: external scripts the network itself requires. doc + verified: source of these facts and when it was read;
 * verified null = no official page could be read, facts come from third parties.
 */
export const NETWORKS = {
  applovin: mraid({ label: 'AppLovin', doc: 'https://support.applovin.com/en/growth/promoting-your-apps/creatives/best-practices-and-guidelines', verified: VERIFIED }),
  unity: mraid({ label: 'Unity Ads', doc: 'https://docs.unity.com/en-us/user-acquisition/creatives/specifications/playable', verified: VERIFIED }),
  ironsource: mraid({ label: 'ironSource', doc: null, verified: null }),
  mintegral: {
    label: 'Mintegral', maxBytes: 5 * MB, format: 'zip', api: 'mintegral', head: '', doc: null, verified: null,
    cta: /\binstall\s*(\(|&&)/, end: /\bgameEnd\s*(\(|&&)/,
    shim: core({ cta: `window.install&&window.install()`, end: `window.gameEnd&&window.gameEnd()`, boot: `window.gameReady&&window.gameReady();${onLoad}` }),
  },
  google: {
    label: 'Google Ads', maxBytes: 5 * MB, maxFiles: 512, format: 'zip', api: 'exitapi', hosts: [EXIT_API], cta: /\bExitApi\s*\.\s*exit\b/,
    head: `<meta name="ad.size" content="width=320,height=480"><meta name="ad.orientation" content="portrait,landscape"><script src="${EXIT_API}"></script>`,
    shim: core({ cta: `window.ExitApi?ExitApi.exit():window.open(P.storeUrl)`, boot: onLoad }),
    doc: 'https://support.google.com/google-ads/answer/9981650', verified: VERIFIED,
  },
  meta: {
    label: 'Meta', maxBytes: 2 * MB, maxZipBytes: 5 * MB, maxFiles: 100, format: 'html', api: 'fb', head: '', cta: /\bFbPlayableAd\s*\.\s*onCTAClick\b/,
    shim: core({ cta: `window.FbPlayableAd?FbPlayableAd.onCTAClick():window.open(P.storeUrl)`, boot: onLoad }),
    doc: 'https://developers.facebook.com/docs/app-ads/formats/playable-ad', verified: VERIFIED,
  },
  tiktok: {
    label: 'TikTok / Pangle', maxBytes: 5 * MB, format: 'zip', api: 'pangle', hosts: [PANGLE_SDK], cta: /\bopenAppStore\b/,
    head: `<script src="${PANGLE_SDK}"></script>`,
    shim: core({ cta: `window.openAppStore?openAppStore():window.open(P.storeUrl)`, boot: onLoad }),
    files: ({ orientation }) => ({ 'config.json': JSON.stringify({ playable_orientation: { both: 0, portrait: 1, landscape: 2 }[orientation] }) }),
    doc: 'https://ads.tiktok.com/help/article/how-to-create-tiktok-pangle-playable-ads', verified: VERIFIED,
  },
  liftoff: {
    label: 'Liftoff (Vungle)', maxBytes: 5 * MB, format: 'zip', entry: 'ad.html', api: 'liftoff', head: '',
    cta: /postMessage\(\s*['"]download['"]/, end: /postMessage\(\s*['"]complete['"]/,
    shim: core({ cta: `parent.postMessage('download','*')`, end: `parent.postMessage('complete','*')`, boot: onLoad }),
    doc: 'https://support.vungle.com/hc/en-us/articles/360061060131', verified: null,
  },
  moloco: {
    label: 'Moloco', maxBytes: 2 * MB, maxZipBytes: 5 * MB, format: 'html', api: 'fb', head: '', cta: /\bFbPlayableAd\s*\.\s*onCTAClick\b/,
    shim: core({ cta: `window.FbPlayableAd?FbPlayableAd.onCTAClick():window.open(P.storeUrl)`, boot: onLoad }),
    doc: 'https://help.moloco.com/hc/articles/24124525963799', verified: null,
  },
  snapchat: mraid({
    label: 'Snapchat', shim: core({ cta: 'snapchatCta()', boot: `window.snapchatCta=function(){${mraidCta}};${mraidBoot}` }),
    doc: 'https://developer.playcanvas.com/user-manual/editor/publishing/playable-ads/snapchat-playable-ads/', verified: null,
  }),
  digitalturbine: mraid({ label: 'Digital Turbine', maxBytes: 2 * MB, doc: 'https://docs.digitalturbine.com', verified: null }),
};

export function applyNetwork(html, key, { storeUrl = '' } = {}) {
  const n = NETWORKS[key];
  if (!n) throw new Error(`unknown network "${key}" (known: ${Object.keys(NETWORKS).join(', ')})`);
  if (!/^\s*<!doctype/i.test(html)) html = '<!DOCTYPE html>' + html;
  const inject = n.head + n.shim.replace('__STORE__', () => storeUrl.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/</g, '\\x3c'));
  return /<head[^>]*>/i.test(html)
    ? html.replace(/<head[^>]*>/i, (m) => m + inject)
    : inject + html;
}
