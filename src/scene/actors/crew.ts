import { Sculpt } from './clay';

const navy = '#1c2846', gold = '#ffbf46', ivory = '#fff1c8';

function guard(senior: boolean) {
  const clay = new Sculpt(), eyes = new Sculpt();
  const coat = senior ? '#2e617a' : '#368b95';
  const trim = senior ? '#e65240' : '#55edbc';
  const coal = senior ? '#38273e' : '#422741';
  // Castle uniform, lanyard and brass identification tag.
  clay.ball(coat, [0, 0.347, 0], [0.281, 0.272, 0.249], undefined, 16);
  clay.ball(navy, [0, 0.515, 0], [0.29, 0.069, 0.263]);
  clay.line(trim, 0.018, [[-0.18, 0.547, 0.172], [0, 0.411, 0.252], [0.18, 0.547, 0.172]]);
  clay.box(gold, [0, 0.347, 0.25], [0.167, 0.142, 0.042], 0.021);
  for (const x of senior ? [-0.026, 0.026] : [0]) {
    clay.box('#75422a', [x, 0.348, 0.271], [0.023, 0.078, 0.013], 0.006);
  }
  clay.ball(coal, [0, 0.802, 0], [0.368, 0.348, 0.343], undefined, 24);
  clay.line('#f99f7c', 0.013, [[-0.063, 0.758, 0.337], [0, 0.717, 0.334], [0.063, 0.758, 0.337]]);
  for (const s of [-1, 1]) {
    clay.ball(navy, [s * 0.144, 0.085, 0.044], [0.14, 0.085, 0.183]);
    clay.ball(coat, [s * 0.275, 0.4, 0.022], [0.103, 0.155, 0.117], [0, 0, s * 0.29]);
    clay.ball(gold, [s * 0.257, 0.495, 0.021], [0.113, 0.053, 0.131], [0, 0, -s * 0.29]);
    clay.ball(ivory, [s * 0.309, 0.288, 0.075], [0.091, 0.093, 0.096]);
    clay.turn(ivory, [[0, 0], [0.089, 0], [0.084, 0.067], [0.045, 0.148], [0, 0.183]],
      [s * 0.316, 0.815, 0], [0, 0, -s * 0.693]);
    eyes.ball(ivory, [s * 0.133, 0, 0.325], [0.06, senior ? 0.059 : 0.085, 0.027], [0, s * 0.33, 0]);
    eyes.ball(coal, [s * 0.131, 0, 0.344], [0.028, 0.043, 0.016], [0, s * 0.33, 0]);
    clay.ball('#ff8269', [s * 0.226, 0.792, 0.273], [0.043, 0.02, 0.016], [0, s * 0.659, 0]);
    if (senior) {
      clay.ball('#d9dfef', [s * 0.081, 0.73, 0.34], [0.111, 0.046, 0.051], [0, 0, -s * 0.29]);
      clay.ball('#f9e3cf', [s * 0.13, 0.934, 0.299], [0.083, 0.025, 0.031], [0, s * 0.34, s * 0.17]);
    }
  }
  clay.turn(coat, [[0, 0.968], [0.346, 0.974], [0.381, 1.119], [0.363, 1.164], [0, 1.212]]);
  clay.ball(navy, [0, 0.995, 0.16], [0.368, 0.047, 0.27], [-0.1, 0, 0]);
  clay.turn(trim, [[0.34, 0.985], [0.363, 0.992], [0.375, 1.052], [0.36, 1.061]]);
  clay.star(gold, [0, 1.093, 0.377], 0.073);
  if (senior) {
    // The second guard's first request after coming back to life.
    clay.ball('#ff89ba', [0.134, 1.206, 0.032], [0.097, 0.052, 0.106]);
    clay.ball('#f775b2', [0.075, 1.197, -0.014], [0.126, 0.036, 0.064]);
  } else {
    clay.ball(gold, [0, 1.214, 0], [0.067, 0.038, 0.067]);
  }
  return { body: clay.bake(), eyes: eyes.bake(), eyeHeight: 0.853 };
}

function sludge() {
  const clay = new Sculpt(), eyes = new Sculpt();
  const skin = '#8c38cb';
  clay.ball(skin, [0, 0.373, 0], [0.406, 0.389, 0.392], undefined, 20);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    clay.ball('#7922bb', [0.313 * Math.sin(a), 0.1, 0.304 * Math.cos(a)], [0.162, 0.107, 0.153], undefined, 9);
  }
  clay.ball('#ac51de', [0.108, 0.692, -0.025], [0.18, 0.195, 0.175], [0, 0, -0.434]);
  clay.ball('#b058eb', [0.183, 0.823, -0.058], [0.092, 0.128, 0.101], [0, 0, -0.517]);
  clay.ball('#e196ff', [-0.172, 0.736, -0.11], [0.086, 0.085, 0.086]);
  clay.ball('#472151', [0, 0.339, 0.382], [0.126, 0.07, 0.028], undefined, 14);
  clay.ball('#f9548d', [0, 0.307, 0.4], [0.067, 0.029, 0.019]);
  for (const s of [-1, 1]) {
    clay.turn(ivory, [[0, 0], [0.021, 0.034], [0.024, 0.056], [0, 0.063]], [s * 0.076, 0.329, 0.403]);
    clay.ball('#d783ff', [s * 0.322, 0.573, 0.118], [0.062, 0.031, 0.046], [0, 0, -s * 0.711]);
    eyes.ball('#421148', [s * 0.146, 0, 0.327], [0.117, 0.089, 0.051], [-0.32, s * 0.364, s * 0.39]);
    eyes.ball('#ffe465', [s * 0.15, 0.006, 0.35], [0.089, 0.061, 0.045], [-0.32, s * 0.364, s * 0.39]);
    eyes.ball('#4c0d48', [s * 0.142, 0.003, 0.389], [0.023, 0.043, 0.018]);
  }
  return { body: clay.bake(), eyes: eyes.bake(), eyeHeight: 0.537 };
}

export const crew = { porter: guard(false), foreman: guard(true), sludge: sludge() };
