import { renderToString } from 'katex';
import { useMemo } from 'react';

/** Renderiza LaTeX con KaTeX (sin conexión). */
export function Formula({ tex, bloque = false, className = '' }: { tex: string; bloque?: boolean; className?: string }) {
  const html = useMemo(
    () => renderToString(tex, { throwOnError: false, displayMode: bloque, strict: 'ignore', output: 'html' }),
    [tex, bloque],
  );
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
