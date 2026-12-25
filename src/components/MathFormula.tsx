import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathFormula({ latex, displayMode = false, className = '' }: MathFormulaProps) {
  const html = useMemo(() => {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  }, [latex, displayMode]);

  return (
    <bdi
      dir="ltr"
      className={displayMode ? `block ${className}` : `inline-block ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
