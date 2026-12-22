/// <reference types="vite/client" />
declare module "@web/powermap.js" {
  export interface PowerMap {
    root: HTMLElement;
    update(index: unknown, files: Record<string, unknown>): void;
    resize(): void;
    destroy(): void;
  }
  export function createPowerMap(opts: Record<string, unknown>): PowerMap;
  export function loadAll(base: string): Promise<{ index: unknown; files: Record<string, unknown> }>;
}
