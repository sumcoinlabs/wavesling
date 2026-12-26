import type { SaveData } from "./types";
import { cloneSave } from "./evolution";

export const SHOP_ITEMS = {
  removeAds: { id: "removeAds", label: "Remove Ads", priceLabel: "$2.99" },
  starterPack: { id: "starterPack", label: "Starter Pack", priceLabel: "$3.99" },
  coinsSmall: { id: "coinsSmall", label: "Coin Pack S", priceLabel: "$0.99", coins: 400 },
  coinsMedium: { id: "coinsMedium", label: "Coin Pack M", priceLabel: "$2.99", coins: 1400 },
  coinsLarge: { id: "coinsLarge", label: "Coin Pack L", priceLabel: "$6.99", coins: 4200 },
} as const;

export function applyRemoveAds(save: SaveData): SaveData {
  const next = cloneSave(save);
  next.adsRemoved = true;
  return next;
}

export function applyStarterPack(save: SaveData): SaveData {
  const next = cloneSave(save);
  if (next.starterPackOwned) return next;
  next.starterPackOwned = true;
  next.coins += 800;
  next.slingshot += 2;
  next.income += 1;
  next.nitroLevel = Math.max(next.nitroLevel, 1);
  next.nitroCharges += 2;
  return next;
}

export function applyCoinPack(save: SaveData, coins: number): SaveData {
  const next = cloneSave(save);
  next.coins += Math.max(0, Math.floor(coins));
  return next;
}

export function grantNitroFromAd(save: SaveData): SaveData {
  const next = cloneSave(save);
  next.nitroLevel = Math.max(1, next.nitroLevel + (next.nitroLevel === 0 ? 1 : 1));
  next.nitroCharges += 3;
  return next;
}

export function grantDoubleCoins(save: SaveData, earned: number): SaveData {
  const next = cloneSave(save);
  next.coins += Math.max(0, Math.floor(earned));
  return next;
}
