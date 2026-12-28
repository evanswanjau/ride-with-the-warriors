/** Width of each character of Unbounded at its heaviest (900), in em: bib numbers are sized from it to fit their space. */
const EM: Record<string, number> = {
    0: 0.946, 1: 0.552, 2: 0.865, 3: 0.862, 4: 0.899, 5: 0.828, 6: 0.878, 7: 0.785, 8: 0.918, 9: 0.878, '-': 0.384,
    A: 0.996, B: 0.907, C: 0.949, D: 0.946, E: 0.812, F: 0.791, G: 0.976, H: 0.956, I: 0.378, J: 0.824, K: 0.895, L: 0.781, M: 1.275,
    N: 0.995, O: 0.976, P: 0.837, Q: 0.977, R: 0.876, S: 0.87, T: 0.84, U: 0.889, V: 0.968, W: 1.39, X: 0.922, Y: 0.957, Z: 0.83,
};

/** How wide a bib number is, in em. An unknown character counts as the widest. */
export const bibEms = (bib: string) => [...bib].reduce((w, c) => w + (EM[c] ?? 1.39), 0) || 1;

/** Font size of the number on an on-screen bib, in % of the bib's width: the printed bib's margins and height limit (server, bibPdfService.ts). */
export const bibNumberSize = (bib: string) => Math.min(100 * (190 / 210) / bibEms(bib), 100 * (90.5 * 0.8 / 210) / 0.75);
