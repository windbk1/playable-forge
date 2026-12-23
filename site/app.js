import { NETWORKS, inlineFiles, pack, unzip, zip } from './src/core.js';

const $ = (id) => document.getElementById(id), SAMPLES = ['merge', 'sort', 'aim', 'runner-gates'];
const SHOWCASE = [['bakery-merge', 'Bakery Merge'], ['reef-sort', 'Reef Sort'], ['ufo-sling', 'UFO Sling']];
const kb = (n) => n < 1048576 ? `${Math.ceil(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`;
let html = null, name = 'playable', results = [];

function say(text, level = '') { $('status').textContent = text; $('status').className = level; }

function save(data, file) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data]));
  a.href = url; a.download = file; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function el(tag, text, className = '') { return Object.assign(document.createElement(tag), { textContent: text, className }); }

function render() {
  if (html === null) return;
  results = Object.keys(NETWORKS).map((key) => pack(html, key, { storeUrl: $('store').value.trim(), orientation: $('orientation').value }));
  $('rows').replaceChildren(...results.map((r) => {
    const row = document.createElement('tr'), checks = document.createElement('td'), action = document.createElement('td'), button = el('button', `.${r.format}`);
    checks.append(...(r.issues.length ? r.issues.map((i) => el('div', i.message, i.level)) : [el('span', 'OK', 'ok')]));
    button.setAttribute('aria-label', `Download for ${NETWORKS[r.network].label}`);
    button.onclick = () => save(r.data, `${name}-${r.network}.${r.format}`);
    action.append(button);
    row.append(el('td', NETWORKS[r.network].label), el('td', kb(r.bytes)), el('td', kb(r.maxBytes)), checks, action);
    return row;
  }));
  $('all').disabled = false;
}

/** files: path → bytes. The build may sit in a subfolder: the shallowest index.html is the root. */
function load(files, label) {
  const entry = [...files.keys()].filter((f) => /(^|\/)index\.html$/i.test(f) && !f.startsWith('__MACOSX/')).sort((a, b) => a.split('/').length - b.split('/').length)[0];
  if (!entry) throw new Error('no index.html found in this build');
  const root = entry.slice(0, entry.lastIndexOf('/') + 1);
  html = inlineFiles(new Map([...files].filter(([f]) => f.startsWith(root)).map(([f, b]) => [f.slice(root.length), b])), entry.slice(root.length));
  name = label.replace(/\.(zip|html)$/i, '').replace(/[^\w-]+/g, '-') || 'playable';
  render();
  const bad = results.filter((r) => !r.ok).length;
  say(`${label}: ${results.length - bad} of ${results.length} networks OK.`, bad ? 'error' : 'ok');
}

async function open(task) {
  say('Working…');
  try { await task(); } catch (e) {
    html = null; results = []; $('rows').replaceChildren(); $('all').disabled = true;
    say(`Could not package this: ${e.message}`, 'error'); console.warn(e);
  }
}

const bytesOf = async (blob) => new Uint8Array(await blob.arrayBuffer());
const openFile = (file) => open(async () => load(/\.zip$/i.test(file.name) ? await unzip(await bytesOf(file)) : new Map([['index.html', await bytesOf(file)]]), file.name));

$('file').onchange = (e) => { if (e.target.files.length) openFile(e.target.files[0]); e.target.value = ''; };
$('folder').onchange = (e) => {
  const list = [...e.target.files]; e.target.value = '';
  if (list.length) open(async () => load(new Map(await Promise.all(list.map(async (f) => [f.webkitRelativePath, await bytesOf(f)]))), list[0].webkitRelativePath.split('/')[0]));
};
$('drop').ondragover = (e) => { e.preventDefault(); $('drop').classList.add('over'); };
$('drop').ondragleave = () => $('drop').classList.remove('over');
$('drop').ondrop = (e) => {
  e.preventDefault(); $('drop').classList.remove('over');
  const file = e.dataTransfer.files[0];
  if (file && /\.(zip|html)$/i.test(file.name)) openFile(file); else say('Drop one .zip or .html file. For a folder, use "Choose folder".', 'error');
};
$('store').onchange = $('orientation').onchange = render;
$('all').onclick = () => save(zip(results.map((r) => ({ name: `${name}-${r.network}.${r.format}`, data: r.data }))), `${name}-playables.zip`);

for (const t of SAMPLES) {
  const button = el('button', t);
  button.onclick = () => open(async () => {
    const get = async (dir, f) => {
      const res = await fetch(`templates/${dir}/${f}`);
      if (!res.ok) throw new Error(`${res.status} for ${f}`);
      return [f, await bytesOf(res)];
    };
    const art = await (await fetch('templates/art.json')).json();
    return load(new Map(await Promise.all([get('_runtime', 'index.html'), get('_runtime', 'runtime.js'), ...['game.js', 'spec.js', ...art[t]].map((f) => get(t, f))])), t);
  });
  $('samples').append(button, ' ');
}
for (const [id, title] of SHOWCASE) {
  const figure = document.createElement('figure');
  figure.append(Object.assign(document.createElement('iframe'), { src: `showcase/${id}.html`, title, loading: 'lazy' }), el('figcaption', title));
  $('showcase').append(figure);
}
