export type NetworkKey = 'applovin' | 'unity' | 'ironsource' | 'mintegral' | 'google' | 'meta' | 'tiktok' | 'liftoff' | 'moloco' | 'snapchat' | 'digitalturbine';
export type Orientation = 'both' | 'portrait' | 'landscape';

export interface Network {
  label: string;
  maxBytes: number;
  /** Set when the network also accepts a zip with a different limit. */
  maxZipBytes?: number;
  maxFiles?: number;
  format: 'html' | 'zip';
  /** Entry file inside the zip, default index.html. */
  entry?: string;
  api: 'mraid' | 'mintegral' | 'exitapi' | 'fb' | 'pangle' | 'liftoff';
  head: string;
  shim: string;
  /** The network's spec page, or null when none was found. */
  doc: string | null;
  /** Date the official spec was last read (YYYY-MM-DD), or null when unverified. */
  verified: string | null;
}
export const NETWORKS: Record<NetworkKey, Network>;

export interface Issue { level: 'error' | 'warn'; rule: string; message: string }
export interface PackResult { network: NetworkKey; format: 'html' | 'zip'; data: Uint8Array; bytes: number; maxBytes: number; issues: Issue[]; ok: boolean }

/** Inline a build given as path → bytes. `optimize` may return smaller bytes for a file. */
export function inlineFiles(files: Map<string, Uint8Array>, entry?: string, options?: { optimize?: (file: string, bytes: Uint8Array) => { bytes: Uint8Array; mime: string } | undefined }): string;
export function pack(html: string, network: NetworkKey, options?: { storeUrl?: string; orientation?: Orientation }): PackResult;
export function applyNetwork(html: string, network: NetworkKey, options?: { storeUrl?: string }): string;
export function validate(playable: { files: Map<string, Uint8Array>; bytes: number; format: 'html' | 'zip' }, network: NetworkKey): Issue[];
export function networkOf(file: string): NetworkKey | null;
export function zip(entries: { name: string; data: Uint8Array }[]): Uint8Array;
export function unzip(bytes: Uint8Array, inflateRaw?: (data: Uint8Array) => Uint8Array | Promise<Uint8Array>): Promise<Map<string, Uint8Array>>;

/** Screen position, in CSS pixels. */
export type Hint = { type: 'tap'; x: number; y: number } | { type: 'drag'; path: [number, number][] };

declare global {
  interface Window {
    /** Injected into every packaged playable. */
    Playable: { storeUrl: string; cta(): void; gameEnd(): void; onReady(fn: () => void): void };
    /** Optional: lets `playable-forge test` play your game to the end. */
    PlayableTest?: { ended(): boolean; progress(): number; hint(): Hint | null; cta(): [number, number] };
  }
}
