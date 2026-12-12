/** How long a done state stays before the screen moves on. */
export const HOLD = 600;
export const pause = () => new Promise((resolve) => { setTimeout(resolve, HOLD); });
