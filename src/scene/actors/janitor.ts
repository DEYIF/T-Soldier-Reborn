import * as THREE from 'three';
import { Sculpt } from './clay';

const coal = '#1b1b31', slate = '#243951', brass = '#ffac20', lemon = '#ffcf35';
const bib = '#0b9f9a', piping = '#42e4bd', scarf = '#fa4f37';
const sides = [-1, 1];

function head() {
  const face = new Sculpt(), eyes = new Sculpt(), helmet = new Sculpt();
  face.ball(coal, [0, 0, 0], [0.389, 0.339, 0.362], undefined, 32);
  face.line('#ffbaa2', 0.009, [[-0.044, -0.103, 0.344], [0, -0.125, 0.336], [0.045, -0.101, 0.345]]);
  for (const s of sides) {
    const angle = s * 0.32;
    eyes.ball('#fff0bd', [s * 0.137, 0, 0.337], [0.088, 0.118, 0.046], [0, angle, 0], 20);
    eyes.ball('#2d152e', [s * 0.143, 0.002, 0.372], [0.049, 0.079, 0.027], [0, angle, 0], 18);
    eyes.ball('#fffdfa', [s * 0.143 - 0.016, 0.039, 0.394 + s * 0.006], [0.019, 0.022, 0.011]);
    eyes.ball('#ffba5c', [s * 0.143 + 0.019, -0.037, 0.393 - s * 0.006], [0.009, 0.009, 0.006]);
    face.ball('#fb7566', [s * 0.25, -0.081, 0.266], [0.049, 0.022, 0.01], [0.24, s * 0.72, 0]);
    // Two curved little horns poke out under the rolled enamel rim.
    face.turn('#8c4c40', [[0, 0], [0.086, 0], [0.089, 0.04], [0.071, 0.103], [0.052, 0.141], [0, 0.168]],
      [s * 0.334, 0.028, -0.04], [0, 0, -s * 0.83]);
    face.turn('#ffe5ae', [[0.062, 0], [0.061, 0.03], [0.046, 0.081], [0.025, 0.121], [0.008, 0.137], [0, 0.138]],
      [s * 0.424, 0.109, -0.04], [0, 0, -s * 0.3]);
  }

  helmet.turn(brass, [[0, 0.157], [0.37, 0.157], [0.386, 0.175], [0.392, 0.202], [0.343, 0.477],
    [0.328, 0.493], [0, 0.493]]);
  helmet.turn(lemon, [[0.386, 0.185], [0.407, 0.196], [0.412, 0.211], [0.404, 0.225], [0.372, 0.231]]);
  helmet.turn(slate, [[0.378, 0.158], [0.406, 0.156], [0.414, 0.172], [0.409, 0.189], [0.381, 0.196]]);
  helmet.turn('#ffda51', [[0.33, 0.45], [0.355, 0.461], [0.354, 0.49], [0.339, 0.506], [0.312, 0.506], [0.3, 0.49]]);
  helmet.star('#fff4ac', [0, 0.495, 0], 0.202, [-Math.PI / 2, 0, 0]);
  helmet.star('#147779', [0, 0.508, 0], 0.145, [-Math.PI / 2, 0, 0]);
  // A steel bail with a wrapped grip and swivel pins on both sides.
  helmet.line('#475269', 0.023, [[-0.414, 0.304, 0], [-0.4, 0.474, -0.049], [-0.246, 0.627, -0.088],
    [0, 0.665, -0.096], [0.246, 0.627, -0.088], [0.4, 0.474, -0.049], [0.414, 0.304, 0]], 24);
  helmet.box('#683a34', [0, 0.661, -0.096], [0.274, 0.078, 0.076], 0.036);
  for (const s of sides) {
    helmet.ball(slate, [s * 0.376, 0.299, 0], [0.049, 0.068, 0.068]);
    helmet.ball('#c1e2e5', [s * 0.419, 0.299, 0], [0.024, 0.037, 0.037]);
    helmet.box('#bd7653', [s * 0.102, 0.661, -0.096], [0.016, 0.083, 0.084], 0.007);
    for (const angle of [0.63, 1.1, 2.13, 2.65]) {
      helmet.ball('#985128', [s * Math.sin(angle) * 0.373, 0.282, Math.cos(angle) * 0.373], [0.024, 0.024, 0.024]);
    }
  }
  // Mine lamp with a glazed honey-coloured lens.
  helmet.ball(slate, [0, 0.312, 0.373], [0.133, 0.133, 0.08], [0, 0, 0], 20);
  helmet.ball('#e47824', [0, 0.315, 0.414], [0.109, 0.109, 0.058], [0, 0, 0], 20);
  helmet.box('#326172', [0, 0.299, -0.368], [0.198, 0.097, 0.03], 0.015, [0.17, 0, 0]);
  for (const x of [-0.052, 0, 0.052]) {
    helmet.box('#fff5ae', [x, 0.298, -0.383], [0.027, 0.062, 0.01], 0.004, [0.17, 0, -0.37]);
  }
  return { face: face.bake(), eyes: eyes.bake(), helmet: helmet.bake() };
}

function outfit() {
  const coat = new Sculpt(), tails = new Sculpt(), boot = new Sculpt();
  coat.ball(bib, [0, 0.384, 0], [0.261, 0.262, 0.236], undefined, 24);
  coat.box('#087573', [0, 0.372, 0.223], [0.188, 0.115, 0.045], 0.021);
  coat.box(piping, [0, 0.414, 0.237], [0.178, 0.019, 0.023], 0.008);
  coat.star(lemon, [0, 0.362, 0.245], 0.032);
  for (const s of sides) {
    coat.box('#095466', [s * 0.126, 0.523, 0.172], [0.068, 0.2, 0.035], 0.017, [-0.57, 0, -s * 0.15]);
    coat.ball(lemon, [s * 0.115, 0.461, 0.214], [0.03, 0.03, 0.018]);
  }
  // The satchel and scarf knot keep the back legible when facing away.
  coat.box('#733d34', [0, 0.396, -0.226], [0.338, 0.257, 0.141], 0.055);
  coat.box('#c4753e', [0, 0.445, -0.281], [0.334, 0.136, 0.072], 0.032);
  coat.box(lemon, [0, 0.391, -0.318], [0.057, 0.056, 0.016], 0.008);
  coat.ball('#bd2439', [0, 0.579, 0.012], [0.285, 0.103, 0.274], [0, 0, 0.08], 20);
  coat.ball(scarf, [0, 0.619, 0.022], [0.294, 0.088, 0.283], [0, 0, -0.09], 20);
  coat.ball('#ff6939', [-0.242, 0.596, -0.116], [0.094, 0.079, 0.111]);
  tails.ball(scarf, [-0.109, -0.049, -0.122], [0.079, 0.044, 0.222], [-0.36, 0.618, -0.1]);
  tails.ball('#ee3440', [-0.027, -0.102, -0.122], [0.07, 0.045, 0.204], [-0.65, 0.23, 0.1]);

  boot.ball(slate, [0, 0.037, 0.038], [0.123, 0.037, 0.166], undefined, 16);
  boot.ball(brass, [0, 0.092, 0.043], [0.123, 0.079, 0.161], undefined, 16);
  boot.ball(brass, [0, 0.162, 0], [0.105, 0.126, 0.111]);
  boot.ball(lemon, [0, 0.196, 0], [0.122, 0.039, 0.123]);
  return { coat: coat.bake(), tails: tails.bake(), boot: boot.bake() };
}

function mop() {
  const stick = new Sculpt(), cotton = new Sculpt(), glove = new Sculpt(), sleeve = new Sculpt();
  sleeve.ball('#077a7f', [0, 0, -0.126], [0.082, 0.083, 0.154], [-0.204, 0, 0]);
  sleeve.ball(piping, [0, 0, -0.091], [0.087, 0.086, 0.054]);
  glove.ball('#ff9620', [0, 0, 0], [0.092, 0.096, 0.099]);
  glove.ball(lemon, [-0.064, 0.028, 0.041], [0.054, 0.05, 0.057]);
  stick.add(new THREE.CylinderGeometry(0.033, 0.034, 1.21, 14), '#cb733c', [0, 0.375, 0]);
  stick.add(new THREE.CylinderGeometry(0.044, 0.045, 0.3, 14), '#814530', [0, -0.054, 0]);
  for (const y of [-0.218, 0.11, 0.723]) {
    stick.add(new THREE.CylinderGeometry(0.048, 0.048, 0.031, 12), lemon, [0, y, 0]);
  }
  stick.ball(slate, [0, 0.814, 0], [0.061, 0.09, 0.061]);
  stick.turn('#0db8aa', [[0.034, 0.786], [0.061, 0.793], [0.094, 0.896], [0.113, 0.923], [0.107, 0.97], [0, 0.978]]);
  stick.add(new THREE.CylinderGeometry(0.114, 0.106, 0.038, 20), '#ff684a', [0, 0.92, 0]);
  // Loops are independently kinked and rounded at the ends like twisted yarn.
  cotton.ball('#d2eeef', [0, 0.094, 0], [0.149, 0.181, 0.149]);
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 7;
    const l = 0.24 + Math.cos(i * 2.63) * 0.034;
    const r = 0.193 + Math.sin(i * 3.73) * 0.021;
    const tint = ['#f7fff7', '#a8d8e1', '#f4f9e6', '#d3eaf0'][i % 4];
    const end: [number, number, number] = [r * Math.sin(a), l, r * Math.cos(a)];
    cotton.line(tint, 0.045, [
      [0.029 * Math.sin(a), -0.062, 0.029 * Math.cos(a)],
      [0.087 * Math.sin(a), -0.034, 0.087 * Math.cos(a)],
      [0.122 * Math.sin(a + 0.23), 0.064, 0.122 * Math.cos(a + 0.23)],
      [0.158 * Math.sin(a - 0.08), 0.165, 0.158 * Math.cos(a - 0.08)],
      end,
    ], 7);
    cotton.ball(tint, end, [0.045, 0.046, 0.045], undefined, 8);
  }
  return { stick: stick.bake(), cotton: cotton.bake(), glove: glove.bake(), sleeve: sleeve.bake() };
}

export const janitor = { ...head(), ...outfit(), ...mop() };
