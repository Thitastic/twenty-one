export const SPEEDS = [0.5, 1, 1.5, 2, 3] as const;
export type GameSpeed = typeof SPEEDS[number];
let speed: GameSpeed = 1;
try { const n=Number(localStorage.getItem('twenty-one-speed')); if(SPEEDS.includes(n as GameSpeed))speed=n as GameSpeed; } catch {}
export const gameSpeed=()=>speed;
export function setGameSpeed(value:GameSpeed){if(!SPEEDS.includes(value))return;speed=value;try{localStorage.setItem('twenty-one-speed',String(value));}catch{}}
