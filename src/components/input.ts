import { Container, Graphics, Ticker } from 'pixi.js';
import { FONT } from './button';
export interface InputOptions {width?:number;height?:number;value?:string;placeholder?:string;maxLength?:number;normalize?:(value:string)=>string;onSubmit?:()=>void;ariaLabel?:string;}
/** Native text entry over a Pixi field; supports keyboard, paste and IME. */
export class Input extends Container {
  readonly element:HTMLInputElement;
  private readonly fieldWidth:number;private readonly fieldHeight:number;
  private readonly background:Graphics;
  constructor(options:InputOptions={}){
    super();this.fieldWidth=options.width??240;this.fieldHeight=options.height??42;
    this.background=new Graphics();this.addChild(this.background);this.paint(false);
    const el=document.createElement('input');this.element=el;el.type='text';el.value=options.value??'';el.placeholder=options.placeholder??'';el.autocomplete='off';el.spellcheck=false;el.setAttribute('aria-label',options.ariaLabel??'Input');if(options.maxLength)el.maxLength=options.maxLength;
    Object.assign(el.style,{position:'fixed',zIndex:'1000',margin:'0',padding:'0 10px',boxSizing:'border-box',border:'0',outline:'none',background:'transparent',color:'#f6d49d',textAlign:'center',fontFamily:FONT});
    el.addEventListener('focus',()=>this.paint(true));el.addEventListener('blur',()=>this.paint(false));
    el.addEventListener('input',()=>{if(options.normalize)el.value=options.normalize(el.value);});
    el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();options.onSubmit?.();}});
    document.body.appendChild(el);Ticker.shared.add(this.sync,this);this.sync();
  }
  get value(){return this.element.value;}
  private paint(focus:boolean){this.background.clear().roundRect(0,0,this.fieldWidth,this.fieldHeight,7).fill(0x102b27).stroke({color:focus?0xf6d49d:0x9d8655,width:focus?2:1});}
  private sync(){
    let node:Container|null=this;let shown=true;while(node){if(!node.visible||!node.renderable)shown=false;node=node.parent;}
    const canvas=document.querySelector('canvas');if(!canvas||!this.parent||!shown){this.element.style.display='none';return;}
    const a=this.toGlobal({x:0,y:0}),b=this.toGlobal({x:this.fieldWidth,y:this.fieldHeight});const rect=canvas.getBoundingClientRect();
    // Pixi coordinates are logical CSS pixels for the existing resizeTo/window renderer.
    Object.assign(this.element.style,{display:'block',left:`${rect.left+a.x}px`,top:`${rect.top+a.y}px`,width:`${b.x-a.x}px`,height:`${b.y-a.y}px`,fontSize:`${20*(b.y-a.y)/this.fieldHeight}px`});
  }
  override destroy(options?:Parameters<Container['destroy']>[0]){Ticker.shared.remove(this.sync,this);this.element.remove();super.destroy(options);}
}
