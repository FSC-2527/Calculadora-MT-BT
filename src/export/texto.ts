/**
 * Conversión del LaTeX de las trazas a texto plano Unicode, para el PDF y el
 * Excel (que no renderizan LaTeX). Cubre el subconjunto que usa el motor.
 */

const SIMBOLOS: Record<string, string> = {
  cdot: '·', times: '×', varphi: 'φ', phi: 'φ', theta: 'θ', Delta: 'Δ', rho: 'ρ', pi: 'π', omega: 'ω', Omega: 'Ω',
  kappa: 'κ', alpha: 'α', sum: 'Σ', infty: '∞', circ: '°', varnothing: 'Ø', le: ' ≤ ', ge: ' ≥ ', leq: ' ≤ ', geq: ' ≥ ',
  cos: 'cos', sin: 'sin', tan: 'tan', arccos: 'arccos', max: 'max', min: 'min', ln: 'ln', log: 'log',
  left: '', right: '', quad: ' ', qquad: '  ', ',': ' ', ';': ' ', ':': ' ', '!': '', ' ': ' ', '%': '%', '{': '{', '}': '}',
};
const SUPER: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '+': '⁺' };

/** Lee un grupo `{...}` (o un único carácter/comando) desde la posición i. */
function grupo(s: string, i: number): [string, number] {
  while (s[i] === ' ') i++;
  if (s[i] === '{') {
    let prof = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === '\\') { j++; continue; }
      if (s[j] === '{') prof++;
      else if (s[j] === '}' && --prof === 0) return [s.slice(i + 1, j), j + 1];
    }
    return [s.slice(i + 1), s.length];
  }
  if (s[i] === '\\') {
    const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i));
    return [m![0], i + m![0].length];
  }
  return [s[i] ?? '', i + 1];
}

const necesitaParentesis = (x: string) => !/^[\w.,²³]+$/u.test(x);

export function latexATexto(s: string): string {
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i]!;
    if (c === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i))!;
      const cmd = m[1]!;
      i += m[0].length;
      // en LaTeX el espacio tras un comando alfabético solo lo termina
      if (/^[a-zA-Z]/.test(cmd)) while (s[i] === ' ') i++;
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
        const [a, j] = grupo(s, i);
        const [b, k] = grupo(s, j);
        i = k;
        const ta = latexATexto(a);
        const tb = latexATexto(b);
        out += `${necesitaParentesis(ta) ? `(${ta})` : ta}/${necesitaParentesis(tb) ? `(${tb})` : tb}`;
      } else if (cmd === 'sqrt') {
        const [a, j] = grupo(s, i);
        i = j;
        const ta = latexATexto(a);
        out += necesitaParentesis(ta) ? `√(${ta})` : `√${ta}`;
      } else if (cmd === 'text' || cmd === 'mathrm' || cmd === 'mathbf' || cmd === 'mathit' || cmd === 'operatorname') {
        const [a, j] = grupo(s, i);
        i = j;
        out += cmd === 'text' ? a.replace(/\\/g, '') : latexATexto(a);
      } else if (cmd === 'bar' || cmd === 'overline') {
        const [a, j] = grupo(s, i);
        i = j;
        out += latexATexto(a) + '\u0304';
      } else {
        out += SIMBOLOS[cmd] ?? cmd;
      }
    } else if (c === '^') {
      const [a, j] = grupo(s, i + 1);
      i = j;
      const t = latexATexto(a);
      out += [...t].every((ch) => ch in SUPER) ? [...t].map((ch) => SUPER[ch]).join('') : `^${necesitaParentesis(t) ? `(${t})` : t}`;
    } else if (c === '_') {
      const [a, j] = grupo(s, i + 1);
      i = j;
      out += latexATexto(a);
    } else if (c === '{' || c === '}') {
      i++;
    } else if (c === '~') {
      out += ' ';
      i++;
    } else {
      out += c;
      i++;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}
