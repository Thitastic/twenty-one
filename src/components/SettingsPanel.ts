import {Container,Graphics,Rectangle} from 'pixi.js';
import {createButton,createText} from './ui';
import {gameSpeed,setGameSpeed,SPEEDS} from '../game/settings';
import {clearChildren} from '../utils/display';
export function openSettings(parent:Container){
  const root=new Container();parent.addChild(root);root.eventMode='static';root.hitArea=new Rectangle(0,0,1280,720);
  function render(){clearChildren(root);root.addChild(new Graphics().rect(0,0,1280,720).fill({color:0x061511,alpha:.9}),new Graphics().roundRect(330,210,620,300,18).fill(0x173730).stroke({color:0xc9a66c,width:2}));createText(root,'Settings',640,250,32);createText(root,'Game speed',640,310,22);SPEEDS.forEach((speed,i)=>{const button=createButton(root,`${speed}×`,408+i*116,370,()=>{setGameSpeed(speed);render();},{size:'sm',width:65});if(gameSpeed()===speed)root.addChild(new Graphics().roundRect(button.x-42,button.y-29,84,57,7).stroke({color:0xf6d49d,width:2}));});createButton(root,'Close',640,455,()=>root.destroy({children:true}),{size:'sm'});}
  render();return root;
}
