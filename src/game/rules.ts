import {random} from './random';
export const suits=['heart','diamond','club','spade'] as const;
export const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'] as const;
export type Suit=typeof suits[number]; export type Rank=typeof ranks[number];
export type Card={suit:Suit;rank:Rank;id?:string;buff?:'mirror'|'lucky'|'hologram';delta?:number;nullified?:boolean;aceOne?:boolean;owner?:'player'|'boss'};
export type Rules={target:number;reverse:boolean;blackjack:boolean;crown:boolean;crownSides?:Readonly<Partial<Record<'player'|'boss',boolean>>>};
export const standard:Rules={target:21,reverse:false,blackjack:true,crown:false};
export const key=(c:Card)=>c.id??`${c.suit}:${c.rank}`;
export function baseDeck():Card[]{return suits.flatMap(suit=>ranks.map(rank=>({suit,rank,id:`${suit}:${rank}`})));}
export function makeDeck(source=baseDeck()):Card[]{const d=source.map(c=>({...c}));for(let i=d.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}return d;}
export function hasCrown(c:Card,r:Rules):boolean{return !c.nullified&&['J','Q','K'].includes(c.rank)&&(r.crownSides?!!(c.owner&&r.crownSides[c.owner]):r.crown);}
function values(c:Card,r:Rules):number[]{if(c.nullified)return [0];if(c.rank==='A'&&c.aceOne)return [1];const a=c.rank==='A'?[1,10,11]:['J','Q','K'].includes(c.rank)?hasCrown(c,r)?[1,11]:[10]:[Number(c.rank)];return a.map(v=>Math.max(0,v+(c.owner==='boss'?0:c.delta??0)));}
export function evaluate(hand:Card[],r=standard){let totals=[0];let mirrors=0;for(const c of hand){if(c.buff==='mirror'&&c.owner!=='boss'&&!c.nullified){mirrors++;continue;}const n=mirrors+1;mirrors=0;totals=[...new Set(totals.flatMap(t=>values(c,r).map(v=>t+v*n)))];}const valid=totals.filter(n=>n<=r.target);const score=valid.length?Math.max(...valid):Math.min(...totals);const natural=hand.every(c=>!c.nullified&&!c.aceOne&&(!c.buff||c.owner==='boss')&&(!c.delta||c.owner==='boss'));const aces=hand.filter(c=>c.rank==='A').length;const kind:'xi-ban'|'xi-dach'|'bust'|'five'|'normal'=score>r.target?'bust':r.blackjack&&natural&&hand.length===2&&aces===2?'xi-ban':r.blackjack&&natural&&hand.length===2&&aces===1&&score===21?'xi-dach':hand.length>=5?'five':'normal';return {score,kind};}
export function compare(p:Card[],b:Card[],r=standard){const a=evaluate(p,r),z=evaluate(b,r);if(a.kind==='bust'&&z.kind==='bust')return r.reverse?Math.sign(a.score-z.score):0;if(a.kind==='bust'||z.kind==='bust')return a.kind==='bust'?-1:1;if(r.reverse)return Math.sign(z.score-a.score);const priority={bust:0,normal:1,five:2,'xi-dach':3,'xi-ban':4};if(priority[a.kind]!==priority[z.kind])return Math.sign(priority[a.kind]-priority[z.kind]);if(a.kind==='xi-ban'||a.kind==='xi-dach')return 0;return Math.sign(a.kind==='five'?z.score-a.score:a.score-z.score);}
export function label(hand:Card[],r=standard){const e=evaluate(hand,r);return `${e.score} points`;}
