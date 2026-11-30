export const vouchers = [
 {id:'logistics',name:'Logistics',effect:'+1 Trump Card inventory slot.',asset:'logistic.png',price:10},
 {id:'medicine',name:'Medicine',effect:'+1 maximum HP. Restore 1 HP after defeating a Large Bind.',asset:'medicine.png',price:10},
 {id:'merchant',name:'Merchant',effect:'All shop item prices are reduced by 30%.',asset:'merchant.png',price:10},
 {id:'jester',name:'Jester',effect:'At Bind clear, earn 1 interest per 5 gold held (maximum 5 interest).',asset:'jester.png',price:10},
 {id:'hercules',name:"Hercules' Wrath",effect:'Receive a Trump Card every 4 cards drawn instead of 5.',asset:'hecules.png',price:10},
] as const;
export type Voucher=typeof vouchers[number];
export type VoucherId=Voucher['id'];
export function jesterInterest(gold:number):number{return Math.min(5,Math.max(0,Math.floor(gold/5)));}
