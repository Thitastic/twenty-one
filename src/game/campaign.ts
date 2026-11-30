import {random} from './random';
import {compare,evaluate,hasCrown,standard,type Card,type Rules} from './rules';
export const PLAYER_HP=12,LEVELS=6,STAND_LIMIT=2,BASE_STAKE=1;
export const BINDS=[{name:'Small Bind'},{name:'Medium Bind'},{name:'Large Bind'}] as const;
export const BOSS_HP=[[3,4,6],[4,6,8],[5,8,10],[7,10,12],[9,12,16],[10,14,18]];
export const baseStakeForLevel=(level:number)=>level>=4?3:level>=2?2:1;
export const CURSES=[{id:'hidden',name:'Veiled Hand',effect:'All boss cards stay face down.'},{id:'double',name:'Double Draw',effect:'Each player Hit has a 1/4 chance to draw twice.'},{id:'health',name:'Fortified Boss',effect:'Boss HP increases by 50%.'},{id:'stake',name:'Double Stakes',effect:'Base stake is doubled.'},{id:'nullify',name:'Broken Hand',effect:'The highest-scoring card on each side is nullified at settlement.'},{id:'stand',name:'Limited Stand',effect:'Player has only one Stand.'},{id:'gold',name:'Gold Tax',effect:'Lose one gold on a lost round.'}] as const;
export type Curse=typeof CURSES[number];
export function bossMaxHP(level:number,bind:number,curse?:Curse){return Math.ceil(BOSS_HP[level-1][bind]*(curse?.id==='health'?1.5:1));}
export function rollCurse(bind:number):Curse|undefined{return bind===2?CURSES[Math.floor(random()*CURSES.length)]:undefined;}
export function playerStandLimit(curse?:Curse){return curse?.id==='stand'?1:STAND_LIMIT;}
/** Resolve the same point total as evaluate(), then nullify the highest contribution. Ties use hand order. */
export function nullifyHighest(hand:Card[],rules:Rules=standard){
 const score=evaluate(hand,rules).score;
 let combinations:{total:number;points:number[]}[]=[{total:0,points:[]}];
 let mirrors=0;
 for(const c of hand){
  if(c.buff==='mirror'&&c.owner!=='boss'&&!c.nullified){mirrors++;combinations=combinations.map(x=>({...x,points:[...x.points,0]}));continue;}
  const n=mirrors+1;mirrors=0;
  const values=c.nullified?[0]:c.rank==='A'&&c.aceOne?[1]:(c.rank==='A'?[1,10,11]:['J','Q','K'].includes(c.rank)?hasCrown(c,rules)?[1,11]:[10]:[Number(c.rank)]).map(v=>Math.max(0,v+(c.owner==='boss'?0:c.delta??0)));
  combinations=combinations.flatMap(x=>values.map(v=>({total:x.total+v*n,points:[...x.points,v*n]})));
 }
 const points=combinations.find(x=>x.total===score)?.points;
 if(!points)return;
 let best=-1;
 for(let i=0;i<hand.length;i++)if(!hand[i].nullified&&(best<0||points[i]>points[best]))best=i;
 if(best>=0)hand[best].nullified=true;
}
// Compatibility for any older callers.
export const nullifyRandom=nullifyHighest;
export function roundDamage(p:Card[],b:Card[],rules:Rules=standard,stake=2,shield=false,tieWins=false){const a=evaluate(p,rules),z=evaluate(b,rules);let result=compare(p,b,rules);if(a.kind==='bust'&&z.kind==='bust'&&result===0&&!tieWins)return {result,playerDamage:Math.ceil(stake/2),bossDamage:Math.ceil(stake/2)};if(result===0&&tieWins)result=1;if(result===0)return {result,playerDamage:0,bossDamage:0};const w=result>0?a:z,l=result>0?z:a;const damage=stake+(l.kind==='bust'?1:0)+(w.kind==='xi-dach'||w.kind==='five'?2:0);return {result,playerDamage:result<0?(shield?shieldDamage(damage):damage):0,bossDamage:result>0?damage:0};}
export function reward(stands:number,kind:string){return 3+stands+(kind==='five'?2:kind==='xi-dach'?3:0);}

export const shieldDamage=(damage:number)=>Math.max(0,damage-Math.max(1,Math.floor(damage/2)));
