import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();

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
  const info = { source: path.resolve(file), ...meta, orientation: meta.height >= meta.width ? 'portrait' : 'landscape', frames: frameList };
  fs.writeFileSync(path.join(outDir, 'video.json'), JSON.stringify(info, null, 2));
  const specFile = path.join(outDir, 'spec.json');
  if (!fs.existsSync(specFile)) fs.writeFileSync(specFile, JSON.stringify(specSkeleton(info), null, 2));
  return info;
}

export function specSkeleton(info) {
  return {
    title: 'TODO game name',
    orientation: info.orientation,
    storeUrl: '',
    palette: { bg: '#1d2b53', primary: '#ffcc00', text: '#ffffff' },
    hook: 'TODO what the first 3 seconds of the video show',
    mechanic: 'TODO the one core action (tap / drag / swipe / merge ...) and its goal',
    tutorial: 'Tap to play',
    winAfterActions: 5,
    maxSeconds: 25,
    endCard: { title: 'TODO', cta: 'PLAY NOW' },
  };
}
