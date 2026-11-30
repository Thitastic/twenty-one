import { RunState } from './state';
import type { Card } from './rules';
import { trump, type Item } from './catalog';
import { CURSES, type Curse } from './campaign';
import { vouchers } from './vouchers';
import type { ShopSave } from '../screens/ShopScreen';
export type SaveScreen = 'bind' | 'round' | 'nextRound' | 'shop' | 'reward';
type Sides<T> = {player:T;boss:T};
export interface GameSave {
  version: 1; screen: SaveScreen; seed: string; rng: number; level: number; bind: number;
  playerHP: number; bossHP: number; levelCurse?: Curse;
  run: Pick<RunState,'gold'|'deck'|'trump'|'curse'|'active'|'extra'|'permSlots'|'voucherLevel'|'voucherOffer'> & {vouchers: Array<RunState['vouchers'] extends Set<infer V> ? V : never>};
  starterPending: boolean; bindStarted: boolean; rewardPaid: boolean;
  bindStats: {wins:number;blackjacks:number;five:number;noDamage?:boolean;faustGold?:number;interest?:number}; bossTrump: Item[];
  drawCount: Sides<number>; pending: Sides<Item[]>; bossEffects: number[];
  oracleRevealed?: string[]; lastUsedTrump?: Partial<Sides<Item>>; bossExtraRounds?: number;
  deck: Card[]; player: Card[]; boss: Card[]; discarded: Card[]; hidden: string[]; lastDrawIndex: number;
  drawingClosed: boolean; bossDrawingClosed: boolean; playerEndConfirmed?: boolean; bossEndConfirmed?: boolean; playerStands: number; bossStands: number;
  outcome: 'playing'|'cleared'|'victory'|'defeat'; shop?: ShopSave;
}
const KEY='twenty-one-save-v1';
export function readSave(): GameSave | undefined {
  try {
    const s=JSON.parse(localStorage.getItem(KEY) || 'null') as GameSave|null;
    if(!s || s.version!==1 || !['bind','round','nextRound','shop','reward'].includes(s.screen) || !/^[A-Z0-9]{8}$/.test(s.seed) || !Number.isInteger(s.rng) || s.rng<0 || s.rng>0xffffffff || !Number.isInteger(s.level) || s.level<1 || s.level>6 || !Number.isInteger(s.bind) || s.bind<0 || s.bind>2 || !s.run || !Array.isArray(s.run.vouchers) || !Array.isArray(s.run.deck) || !Array.isArray(s.run.trump) || !Array.isArray(s.run.active) || !Array.isArray(s.player) || !Array.isArray(s.boss) || !Array.isArray(s.deck) || !Array.isArray(s.hidden) || !Array.isArray(s.bossEffects) || !Array.isArray(s.discarded) || !Array.isArray(s.bossTrump) || !s.pending || !s.drawCount || !s.bindStats || !Number.isFinite(s.playerHP) || !Number.isFinite(s.bossHP) || !Number.isFinite(s.run.gold) || (s.screen==='shop'&&!s.shop)) return undefined;
    // Saved inventories store full item objects. Refresh only the display name by ID.
    const rename=(item:Item|null|undefined)=>{if(!item)return;const current=trump.find(t=>t.id===item.id);if(current)Object.assign(item,current);};
    for(const items of [s.run.trump,s.run.active,s.bossTrump,s.pending.player,s.pending.boss,s.shop?.offers,s.shop?.choices]){if(Array.isArray(items))items.forEach(rename);}
    rename(s.lastUsedTrump?.player);rename(s.lastUsedTrump?.boss);
    s.levelCurse=CURSES.find(c=>c.id===s.levelCurse?.id);
    s.run.curse=CURSES.find(c=>c.id===s.run.curse?.id);
    s.run.voucherOffer=vouchers.find(v=>v.id===s.run.voucherOffer?.id);
    return s;
  } catch { return undefined; }
}
export function writeSave(s: GameSave): boolean { try { localStorage.setItem(KEY,JSON.stringify(s)); return true; } catch { return false; } }
export function deleteSave(): void { try { localStorage.removeItem(KEY); } catch {} }
