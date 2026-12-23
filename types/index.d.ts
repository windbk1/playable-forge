import type { Issue, NetworkKey, Orientation } from './core.js';
export { NETWORKS, applyNetwork, validate, zip, unzip } from './core.js';
export type { Hint, Issue, Network, NetworkKey, Orientation } from './core.js';

export interface BuildOptions {
  input: string;
  outDir: string;
  networks?: NetworkKey[];
  entry?: string;
  storeUrl?: string;
  name?: string;
  orientation?: Orientation;
  /** Re-encode images and WAV at the best quality that fits. Needs cwebp or ffmpeg. */
  targetBytes?: number;
  /** Cap the longest side of every image, in pixels. */
  maxImage?: number;
}
export interface BuildResult { network: NetworkKey; file: string; bytes: number; maxBytes: number; issues: Issue[]; ok: boolean }
export function build(options: BuildOptions): BuildResult[];
export function inlineBuild(dir: string, entry?: string): string;
export function validatePlayables(target: string, options?: { network?: NetworkKey }): Promise<BuildResult[]>;

export interface TestOptions {
  outDir?: string;
  network?: NetworkKey;
  orientations?: ('portrait' | 'landscape')[];
  concurrency?: number;
  /** Milliseconds allowed to reach the end card, default 60000. */
  timeout?: number;
  /** Path of the Chrome binary. */
  chrome?: string;
}
export interface TestRun {
  orientation: 'portrait' | 'landscape';
  /** Milliseconds. */
  firstFrame: number | null;
  /** True when the game provides PlayableTest. */
  guided: boolean;
  checks: { name: string; ok: boolean; level: 'error' | 'warn'; detail?: string }[];
  ok: boolean;
}
export interface TestResult { file: string; network: NetworkKey | null; label: string; bytes: number; maxBytes: number | null; issues: Issue[]; runs: TestRun[]; ok: boolean }
export function testPlayables(target: string, options?: TestOptions): Promise<{ ok: boolean; generated: string; results: TestResult[] }>;

export interface RgbaImage { data: Uint8Array; width: number; height: number }
export interface Palette { colors: { hex: string; share: number }[]; bg: string; primary: string; text: string }
export function removeBackground(img: RgbaImage, options?: { tolerance?: number; color?: number[] }): RgbaImage;
export function dropSpecks(img: RgbaImage, share?: number): RgbaImage;
export function maskCircle(img: RgbaImage): RgbaImage;
export function trim(img: RgbaImage, pad?: number): RgbaImage;
export function palette(img: { data: Uint8Array }, count?: number): Palette;
export function encodePng(img: RgbaImage): Uint8Array;

export type Optimizer = (file: string, bytes: Uint8Array) => { bytes: Uint8Array; mime: string } | undefined;
export function createOptimizer(options?: { quality?: number; maxImage?: number }): Optimizer;
export function optimizeToSize(dir: string, entry?: string, options?: { targetBytes?: number; maxImage?: number }): { html: string; bytes: number; quality: number | null; fits: boolean };
export function trimAudio(input: string, output: string, options?: { start?: number; duration?: number; kbps?: number }): { file: string; bytes: number };

export interface VideoInfo {
  source: string; duration: number; width: number; height: number;
  orientation: 'portrait' | 'landscape';
  fps: number;
  frameWidth: number;
  palette: Palette;
  frames: { file: string; t: number }[];
}
export type TemplateName = 'aim' | 'basic' | 'connect' | 'drag' | 'merge' | 'runner-gates' | 'sort' | 'swipe';
export interface PlayableSpec {
  template?: TemplateName;
  title: string;
  orientation: 'portrait' | 'landscape';
  storeUrl: string;
  palette: { bg: string; primary: string; text: string; onPrimary?: string };
  hook?: string;
  mechanic?: string;
  tutorial: string;
  winAfterActions: number;
  maxSeconds: number;
  endCard: { title: string; lose?: string; cta: string; overlay?: string };
  mute?: boolean;
}
export interface Crop {
  name: string;
  /** Frame number, starting at 1, as in frames/NN.jpg. */
  frame: number;
  /** [x, y, width, height] in the pixels of that jpg. */
  box: [number, number, number, number];
  background?: 'remove' | 'circle' | 'keep';
  tolerance?: number;
  width?: number;
}
export function probe(file: string): { duration: number; width: number; height: number };
export function analyzeVideo(file: string, outDir: string, options?: { frames?: number; width?: number }): VideoInfo;
export function specSkeleton(info: Pick<VideoInfo, 'orientation'> & { palette?: Palette | null }): PlayableSpec;
export function cropSprites(outDir: string, crops: Crop[]): { name: string; file: string; width: number; height: number; bytes: number }[];
export function initPlayable(dir: string, options?: { template?: TemplateName; spec?: string }): string;
export function listTemplates(): TemplateName[];
export function writeSpec(dir: string, spec: PlayableSpec): void;
