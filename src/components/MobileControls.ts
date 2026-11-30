// Device detection only; the entire game UI is rendered on the main PixiJS canvas.
export const mobileMode = () => matchMedia('(pointer: coarse), (max-width: 850px)').matches;
