import {random} from './random';
import {compare,evaluate,standard,type Card,type Rules} from './rules';
export const PLAYER_HP=12,LEVELS=6,STAND_LIMIT=2,BASE_STAKE=2;
export const BINDS=[{name:'Small Bind'},{name:'Medium Bind'},{name:'Large Bind'}] as const;
export const BOSS_HP=[[4,6,8],[5,7,9],[6,9,12],[8,12,14],[10,14,18],[12,16,20]];
export const CURSES=[{id:'hidden',name:'Veiled Hand',effect:'All boss cards stay face down.'},{id:'double',name:'Double Draw',effect:'Each Hit has a 1/3 chance to draw twice.'},{id:'health',name:'Fortified Boss',effect:'Boss HP increases by 50%.'},{id:'stake',name:'Double Stakes',effect:'Base stake is doubled.'},{id:'nullify',name:'Broken Hand',effect:'One random card per side is nullified at settlement.'},{id:'stand',name:'Limited Stand',effect:'Player has only one Stand.'},{id:'gold',name:'Gold Tax',effect:'Lose one gold on a lost round.'}] as const;
export type Curse=typeof CURSES[number];
export function bossMaxHP(level:number,bind:number,curse?:Curse){return Math.ceil(BOSS_HP[level-1][bind]*(curse?.id==='health'?1.5:1));}
export function rollCurse(bind:number):Curse|undefined{return bind===2?CURSES[Math.floor(random()*CURSES.length)]:undefined;}
export function playerStandLimit(curse?:Curse){return curse?.id==='stand'?1:STAND_LIMIT;}
export function nullifyRandom(hand:Card[]){const eligible=hand.filter(c=>!c.nullified);if(eligible.length)eligible[Math.floor(random()*eligible.length)].nullified=true;}
export function roundDamage(p:Card[],b:Card[],rules:Rules=standard,stake=2,shield=false,tieWins=false){const a=evaluate(p,rules),z=evaluate(b,rules);let result=compare(p,b,rules);if(a.kind==='bust'&&z.kind==='bust'&&result===0&&!tieWins)return {result,playerDamage:Math.ceil(stake/2),bossDamage:Math.floor(stake/2)};if(result===0&&tieWins)result=1;if(result===0)return {result,playerDamage:0,bossDamage:0};const w=result>0?a:z,l=result>0?z:a;const damage=stake+(l.kind==='bust'?1:0)+(w.kind==='xi-dach'?3:w.kind==='five'?2:0);return {result,playerDamage:result<0?(shield?Math.ceil(damage/2):damage):0,bossDamage:result>0?damage:0};}
export function reward(stands:number,kind:string){return 3+stands+(kind==='five'?2:kind==='xi-dach'?3:0);}
