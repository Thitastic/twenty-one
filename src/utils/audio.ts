export type Sound = 'bind-increase'|'broken-trump'|'cashing'|'damage'|'select'|'taking-card';
const voices = new Map<Sound, HTMLAudioElement[]>();
export function playSound(name:Sound){
  try {
    const pool=voices.get(name)??[];voices.set(name,pool);
    let audio=pool.find(a=>a.paused||a.ended);
    if(!audio){if(pool.length>=4)return;audio=new Audio(`/fx/${name}.mp3`);audio.preload='auto';pool.push(audio);}
    audio.currentTime=0;audio.volume=.65;void audio.play().catch(()=>{});
  } catch {} // Missing files or autoplay restrictions must not interrupt gameplay.
}
