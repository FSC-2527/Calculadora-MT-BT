import { describe, expect, it } from 'vitest';
import { latexATexto } from './texto';

describe('LaTeX → texto', () => {
  it.each([
    ['\\sqrt{3}\\cdot U\\cdot I', '√3·U·I'],
    ['I_b \\le I_n', 'Ib ≤ In'],
    ['\\dfrac{P}{\\sqrt{3}\\cdot U}', 'P/(√3·U)'],
    ['1{,}45\\cdot I_z', '1,45·Iz'],
    ['\\sqrt{I^2\\cdot t}/k', '√(I²·t)/k'],
    ['\\max(S_{PE}/2;\\;6)', 'max(SPE/2; 6)'],
    ['\\Delta U = 2\\cdot\\rho\\cdot L', 'ΔU = 2·ρ·L'],
    ['\\cos\\varphi', 'cosφ'],
    ['\\text{tabla 1}', 'tabla 1'],
    ['\\bar P', 'P̄'],
    ['I\\text{"}_{k,max}', 'I"k,max'],
  ])('%s → %s', (tex, txt) => expect(latexATexto(tex)).toBe(txt));
});
