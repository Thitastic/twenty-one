import {random} from './random';
import {trump,type Item} from './catalog';
export const vouchers = [
 {id:'logistics',name:'Logistics',effect:'+1 Trump Card inventory slot.',asset:'logistic.png',price:10},
 {id:'medicine',name:'Medicine',effect:'+1 maximum HP. Restore 1 HP after defeating a Large Bind.',asset:'medicine.png',price:10},
 {id:'merchant',name:'Merchant',effect:'All shop item prices are reduced by 25%.',asset:'merchant.png',price:10},
 {id:'jester',name:'Jester',effect:'At the start of each Bind, a 10% chance to upgrade a random Trump Card to the next rarity.',asset:'jester.png',price:10},
 {id:'hercules',name:"Hercules' Wrath",effect:'Receive a Trump Card every 4 cards drawn instead of 5.',asset:'hecules.png',price:10},
] as const;
export type Voucher=typeof vouchers[number];
export type VoucherId=Voucher['id'];
export function upgradeTrump(bag:Item[]):{index:number;item:Item}|undefined{
 const tiers=['Common','Rare','Epic','Legendary'];
 const eligible=bag.map((item,index)=>({item,index})).filter(x=>tiers.indexOf(x.item.rarity)<3);
 if(!eligible.length||random()>=.1)return;
 const chosen=eligible[Math.floor(random()*eligible.length)];
 const pool=trump.filter(t=>t.rarity===tiers[tiers.indexOf(chosen.item.rarity)+1]);
 if(!pool.length)return;
 const item=pool[Math.floor(random()*pool.length)];bag[chosen.index]=item;return {index:chosen.index,item};
}
