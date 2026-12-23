import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { dropSpecks, maskCircle, palette, removeBackground, trim, encodePng } from './image.js';

const exec = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 });
const run = (cmd, args) => exec(cmd, args).toString();
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

export function probe(file) {
  const j = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=width,height:format=duration', '-of', 'json', file]));
  return { duration: Number(j.format.duration), width: j.streams[0].width, height: j.streams[0].height };
}

/**
 * Break a gameplay video into what an AI needs to read it: evenly spaced frames,
 * one contact sheet (cheap to send to a vision model) and a spec skeleton to fill.
 */
export function analyzeVideo(file, outDir, { frames = 12, width = 360 } = {}) {
  const meta = probe(file);
  const framesDir = path.join(outDir, 'frames');
  fs.mkdirSync(framesDir, { recursive: true });
  const fps = frames / meta.duration;
  run('ffmpeg', ['-y', '-v', 'error', '-i', file, '-vf', `fps=${fps},scale=${width}:-2`, '-frames:v', String(frames),
    path.join(framesDir, '%02d.jpg')]);
  const cols = 4, rows = Math.ceil(frames / cols);
  run('ffmpeg', ['-y', '-v', 'error', '-i', file, '-vf',
    `fps=${fps},scale=240:-2,tile=${cols}x${rows}`,
    '-frames:v', '1', path.join(outDir, 'sheet.jpg')]);
  const frameList = fs.readdirSync(framesDir).filter((f) => f.endsWith('.jpg')).sort()
    .map((f, i) => ({ file: `frames/${f}`, t: +((i + 0.5) / fps).toFixed(2) }));
  const info = { source: path.resolve(file), ...meta, orientation: meta.height >= meta.width ? 'portrait' : 'landscape', fps, frameWidth: width, palette: null, frames: frameList };
  const px = exec('ffmpeg', ['-v', 'error', '-i', path.join(outDir, 'sheet.jpg'), '-vf', 'scale=160:-2', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
  info.palette = palette({ data: px });
  fs.writeFileSync(path.join(outDir, 'video.json'), JSON.stringify(info, null, 2));
  const specFile = path.join(outDir, 'spec.json');
  if (!fs.existsSync(specFile)) fs.writeFileSync(specFile, JSON.stringify(specSkeleton(info), null, 2));
  return info;
}

/**
 * Cut sprites out of the full-resolution video. crops: [{ name, frame, box: [x, y, w, h], background?, tolerance?, width? }]
 * frame: 1-based number of frames/NN.jpg; box: pixels in that jpg; background: 'remove' (flat backgrounds only), 'circle' (keep the ellipse that fills the box) or 'keep' (default);
 * width: resize the crop to this many pixels. outDir must hold the video.json written by analyzeVideo.
 * Writes outDir/sprites/<name>.png and returns [{ name, file, width, height, bytes }].
 */
export function cropSprites(outDir, crops) {
  const info = readJson(path.join(outDir, 'video.json')), k = info.width / info.frameWidth, dir = path.join(outDir, 'sprites');
  fs.mkdirSync(dir, { recursive: true });
  return crops.map((c) => {
    if (!info.frames[c.frame - 1]) throw new Error(`crop "${c.name}": no frame ${c.frame} (1-${info.frames.length})`);
    const [x, y, w, h] = c.box.map((v) => Math.round(v * k));
    if (x < 0 || y < 0 || w < 1 || h < 1 || x + w > info.width || y + h > info.height) throw new Error(`crop "${c.name}": box is outside the frame`);
    const width = c.width ?? w, height = Math.max(1, Math.round(h * width / w));
    // Same fps filter as analyzeVideo, so the crop comes from exactly the frame that was looked at.
    const data = exec('ffmpeg', ['-v', 'error', '-i', info.source, '-vf', `fps=${info.fps},select=eq(n\\,${c.frame - 1}),format=rgba,crop=${w}:${h}:${x}:${y},scale=${width}:${height}`,
      '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
    let img = { data, width, height };
    if (c.background === 'remove') img = trim(dropSpecks(removeBackground(img, { tolerance: c.tolerance })));
    if (c.background === 'circle') img = maskCircle(img);
    const png = encodePng(img), file = path.join(dir, `${c.name}.png`);
    fs.writeFileSync(file, png);
    return { name: c.name, file, width: img.width, height: img.height, bytes: png.length };
  });
}

export function specSkeleton(info) {
  return {
    title: 'TODO game name',
    orientation: info.orientation,
    storeUrl: '',
    palette: { bg: info.palette?.bg ?? '#1d2b53', primary: info.palette?.primary ?? '#ffcc00', text: info.palette?.text ?? '#ffffff' },
    hook: 'TODO what the first 3 seconds of the video show',
    template: 'basic',
    mechanic: 'TODO the one core action and its goal, then set template to the closest of: aim, basic, blocks, bubbles, connect, drag, hole, match3, memory, merge, parking, runner-gates, slice, sort, stack, swipe',
    tutorial: 'Tap to play',
    winAfterActions: 5,
    maxSeconds: 25,
    endCard: { title: 'TODO', lose: 'Try again!', cta: 'PLAY NOW' },
  };
}
