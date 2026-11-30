import {baseDeck,standard,type Card,type Rules} from './rules';
import {baseStakeForLevel,PLAYER_HP,type Curse} from './campaign';
import {sellPrice,occupiedSlots,cruciblePool,randomItem,type Item} from './catalog';
import type {Voucher,VoucherId} from './vouchers';
export const PLAYER_TRUMP_LIMIT = 5;
export class RunState {
 vouchers=new Set<VoucherId>();
 voucherLevel=0; voucherOffer:Voucher|undefined=undefined;
 sell(item:Item,choice?:Item){const i=this.trump.indexOf(item);if(i<0)return false;if(item.id==='cocoon'&&(item.charges??0)>0){const pool=cruciblePool(item);if((item.charges??0)>=4&&!pool.some(t=>t.id===choice?.id))return false;const reward=choice?pool.find(t=>t.id===choice.id):pool.find(t=>t.id===item.rewardId)??randomItem(pool);if(!reward)return false;this.trump.splice(i,1,{...reward});this.gold+=sellPrice(item);return true;}this.trump.splice(i,1);this.gold+=sellPrice(item);return true;}
 get trumpUsed(){return occupiedSlots(this.trump);}
 get trumpLimit(){return PLAYER_TRUMP_LIMIT+(this.vouchers.has('logistics')?1:0)+(this.extra>0?1:0)+this.permSlots;}
 get maxHP(){return PLAYER_HP+(this.vouchers.has('medicine')?1:0);}
 get drawInterval(){return this.vouchers.has('hercules')?4:5;}
 price(base:number){return this.vouchers.has('merchant')?Math.max(1,Math.round(base*.70)):base;}
 buyVoucher(v:Voucher){const cost=this.price(v.price);if(this.vouchers.has(v.id)||this.gold<cost)return false;this.gold-=cost;this.vouchers.add(v.id);return true;}
 gold=5; deck=baseDeck(); trump:Item[]=[]; curse?:Curse; active:Item[]=[]; extra=0; permSlots=0; level=1;
 get rules():Rules {const r={...standard};for(const i of this.active){if(i.id==='heaven'||i.id==='tartarus'||i.id==='anubis'){r.target=i.id==='heaven'?26:i.id==='tartarus'?16:21;r.reverse=i.id==='anubis';r.blackjack=false;}if(i.id==='crown')r.crown=true;}return r;}
 get stake(){return this.active.reduce((n,i)=>i.id==='rubicon'?n*2:i.id==='trident'?n*3:i.id==='ares'?n+1:n,baseStakeForLevel(this.level)*(this.curse?.id==='stake'?2:1));}
 has(id:string){return this.active.some(i=>i.id===id);}
 add(i:Item){const a=this.trump;if(this.trumpUsed+1+(i.id==='cocoon'?(i.charges??0):0)>this.trumpLimit)return false;a.push({...i});return true;}
 buy(i:Item,cost:number){if(this.gold<cost||!this.add(i))return false;this.gold-=cost;return true;}
 resetRound(){this.active=[];this.extra=0;}
}
