const MB = 1024 * 1024;

// Shared runtime the game calls: Playable.cta(), Playable.gameEnd(), Playable.onReady(fn).
const core = (impl) => `<script>(function(){var r=false,q=[];var P=window.Playable={storeUrl:'__STORE__',
onReady:function(f){r?f():q.push(f)},_ready:function(){if(r)return;r=true;q.splice(0).forEach(function(f){f()})},
cta:function(){${impl.cta}},gameEnd:function(){${impl.end ?? ''}}};${impl.boot}})();</script>`;

const mraidBoot = `function go(){mraid.isViewable()?P._ready():mraid.addEventListener('viewableChange',function(v){v&&P._ready()})}
if(window.mraid){mraid.getState()==='loading'?mraid.addEventListener('ready',go):go()}else{window.addEventListener('load',P._ready)}`;
const mraidCta = `window.mraid?mraid.open(P.storeUrl):window.open(P.storeUrl)`;
const mraidTag = '<script src="mraid.js"></script>';

export const NETWORKS = {
  applovin: { label: 'AppLovin', maxBytes: 5 * MB, format: 'html', head: mraidTag, shim: core({ cta: mraidCta, boot: mraidBoot }) },
  unity: { label: 'Unity Ads', maxBytes: 5 * MB, format: 'html', head: mraidTag, shim: core({ cta: mraidCta, boot: mraidBoot }) },
  ironsource: { label: 'ironSource', maxBytes: 5 * MB, format: 'html', head: mraidTag, shim: core({ cta: mraidCta, boot: mraidBoot }) },
  mintegral: {
    label: 'Mintegral', maxBytes: 5 * MB, format: 'zip', head: '',
    shim: core({
      cta: `window.install&&window.install()`,
      end: `window.gameEnd&&window.gameEnd()`,
      boot: `window.gameReady&&window.gameReady();window.addEventListener('load',P._ready)`,
    }),
  },
  google: {
    label: 'Google Ads', maxBytes: 5 * MB, format: 'zip',
    head: '<meta name="ad.size" content="width=320,height=480"><meta name="ad.orientation" content="portrait,landscape"><script src="https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js"></script>',
    shim: core({ cta: `window.ExitApi?ExitApi.exit():window.open(P.storeUrl)`, boot: `window.addEventListener('load',P._ready)` }),
  },
  meta: {
    label: 'Meta', maxBytes: 2 * MB, format: 'html', head: '',
    shim: core({ cta: `window.FbPlayableAd?FbPlayableAd.onCTAClick():window.open(P.storeUrl)`, boot: `window.addEventListener('load',P._ready)` }),
  },
};

export function applyNetwork(html, key, { storeUrl = '' } = {}) {
  const n = NETWORKS[key];
  if (!n) throw new Error(`unknown network "${key}" (known: ${Object.keys(NETWORKS).join(', ')})`);
  const inject = n.head + n.shim.replace('__STORE__', storeUrl.replace(/'/g, "\\'"));
  return /<head[^>]*>/i.test(html)
    ? html.replace(/<head[^>]*>/i, (m) => m + inject)
    : inject + html;
}
