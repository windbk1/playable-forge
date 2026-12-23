export type NetworkKey = 'applovin' | 'unity' | 'ironsource' | 'mintegral' | 'google' | 'meta';

export interface Network {
  label: string;
  maxBytes: number;
  format: 'html' | 'zip';
  head: string;
  shim: string;
}
export const NETWORKS: Record<NetworkKey, Network>;

export interface BuildOptions {
  input: string;
  outDir: string;
  networks?: NetworkKey[];
  entry?: string;
  storeUrl?: string;
  name?: string;
}
export interface BuildResult { network: NetworkKey; file: string; bytes: number; maxBytes: number; ok: boolean }
export function build(options: BuildOptions): BuildResult[];
export function inlineBuild(dir: string, entry?: string): string;
export function applyNetwork(html: string, network: NetworkKey, options?: { storeUrl?: string }): string;
export function zip(entries: { name: string; data: Buffer }[]): Buffer;

export interface VideoInfo {
  source: string; duration: number; width: number; height: number;
  orientation: 'portrait' | 'landscape';
  frames: { file: string; t: number }[];
}
export interface PlayableSpec {
  title: string;
  orientation: 'portrait' | 'landscape';
  storeUrl: string;
  palette: { bg: string; primary: string; text: string };
  hook?: string;
  mechanic?: string;
  tutorial: string;
  winAfterActions: number;
  maxSeconds: number;
  endCard: { title: string; cta: string };
}
export function probe(file: string): { duration: number; width: number; height: number };
export function analyzeVideo(file: string, outDir: string, options?: { frames?: number; width?: number }): VideoInfo;
export function specSkeleton(info: VideoInfo): PlayableSpec;
export function initPlayable(dir: string, options?: { template?: string; spec?: string }): string;
export function writeSpec(dir: string, spec: PlayableSpec): void;

/** Runtime API injected into every packaged playable. */
declare global {
  interface Window {
    Playable: { storeUrl: string; cta(): void; gameEnd(): void; onReady(fn: () => void): void };
  }
}
