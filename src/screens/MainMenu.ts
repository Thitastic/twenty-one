import {openTrumpCollection} from './TrumpCollection';
import {Input} from '../components/input';
import {openSettings} from '../components/SettingsPanel';
import { Container, Graphics } from 'pixi.js';
import { screenPanel } from '../components/ScreenPanel';
import { createButton, createText, createGoldText } from '../components/ui';
import { clearChildren } from '../utils/display';
import { getLanguage,setLanguage,tr } from '../game/i18n';
import { normalizeSeed,validSeed } from '../game/random';
import type { GameSave } from '../game/save';
export function mainMenu(parent:Container, saved:GameSave|undefined, resume:()=>void, start:(seed:string)=>void, storageFailed=false) {
  const root=new Container();parent.addChild(root);
  function render(){
    clearChildren(root);screenPanel(root,true);
    root.addChild(new Graphics().roundRect(390,195,500,420,22).fill(0x102b27).stroke({color:0x9d8655,width:1}));
    createText(root,'♠     ♥     ♣     ♦',640,75,24,0xc9a66c);
    createText(root,'TWENTY ONE',640,135,58);
    createButton(root,getLanguage()==='en'?'Tiếng Việt':'English',1120,65,()=>{setLanguage(getLanguage()==='en'?'vi':'en');render();},{size:'sm'});
    const go=(seed:string)=>{if(saved&&!window.confirm(tr('Start a new run? Current progress will be lost.')))return;start(seed);};
    if(saved){
      createText(root,`Level ${saved.level} / 6 · ${['Small Bind','Medium Bind','Large Bind'][saved.bind]}`,640,235,22);
      createText(root,`HP: ${saved.playerHP}`,565,272,20);createGoldText(root,String(saved.run.gold),720,272,20);
      createText(root,`Seed: ${saved.seed}`,640,306,16);
      createButton(root,'Continue Run',640,365,resume,{size:'md'});
    }else createText(root,'No saved run',640,290,22);
    createButton(root,'New Run',640,445,()=>go(''),{size:'md'});
    const submit=()=>{const seed=normalizeSeed(input.value);if(!validSeed(seed)){error.text=tr('Seed must contain exactly 8 characters (A-Z, 0-9).');return;}go(seed);};
    const input=new Input({width:200,height:40,maxLength:8,placeholder:'XXXXXXXX',ariaLabel:'Seed',normalize:v=>v.toUpperCase().replace(/[^A-Z0-9]/g,''),onSubmit:submit});input.position.set(415,510);root.addChild(input);
    createButton(root,'Enter Seed',755,530,submit,{size:'sm'});const error=createText(root,'',640,580,15,0xf09282);
    createButton(root,'Settings',125,65,()=>{input.visible=false;const panel=openSettings(root);panel.once('destroyed',()=>{if(!input.destroyed)input.visible=true;});},{size:'sm'});
    createButton(root,'Trump Collection',640,642,()=>{input.visible=false;const panel=openTrumpCollection(root);panel.once('destroyed',()=>{if(!input.destroyed)input.visible=true;});},{size:'md',width:240});
    if(storageFailed)createText(root,'Unable to save progress on this device',640,690,15,0xf09282);
  }
  render();return root;
}
