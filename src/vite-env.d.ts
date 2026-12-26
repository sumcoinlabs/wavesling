/// <reference types="vite/client" />

interface WaveSlingDebug {
  ready: boolean;
  skipAge: (group?: "under16" | "16plus") => void;
  getState: () => Record<string, unknown>;
  buyBoat: () => boolean;
  buySlingshot: () => boolean;
  launch: (power?: number) => boolean;
  setInput: (steer: number, pitch: number, nitro?: boolean) => void;
  grantCoins: (amount: number) => void;
}

interface Window {
  __WS?: WaveSlingDebug;
}
