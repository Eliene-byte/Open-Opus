'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  text: string;
  className?: string;
  startDelay?: number;
};

/**
 * Curva de velocidade profissional de digitação:
 * - mais lenta no início e no fim (easing nas bordas do texto);
 * - ritmo acelerado no meio;
 * - pausas naturais após pontuação e nos espaços entre palavras;
 * - leve variação aleatória, como uma pessoa digitando.
 */
function delayFor(nextIndex: number, full: string, prevChar: string): number {
  const t = nextIndex / Math.max(1, full.length - 1);
  const edge = Math.pow(Math.abs(t - 0.5) * 2, 1.5);
  let delay = 34 * (1 + 1.6 * edge);
  if ('.,;:!?'.includes(prevChar)) delay += 300;
  else if (prevChar === ' ') delay += 36;
  if (nextIndex % 5 === 0) delay += 14;
  return delay * (0.9 + Math.random() * 0.25);
}

export default function TypingText({ text, className, startDelay = 350 }: Props) {
  const [count, setCount] = useState(0);
  const [caretVisible, setCaretVisible] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const caretTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCount(0);
    setCaretVisible(true);
    let cancelled = false;
    let i = 0;

    function tick() {
      if (cancelled) return;
      i += 1;
      setCount(i);
      if (i >= text.length) {
        /* Ao terminar, o cursor pisca por um instante e depois some */
        caretTimer.current = setTimeout(() => {
          if (!cancelled) setCaretVisible(false);
        }, 1100);
        return;
      }
      timer.current = setTimeout(tick, delayFor(i, text, text[i - 1]));
    }

    timer.current = setTimeout(tick, startDelay);
    return () => {
      cancelled = true;
      if (timer.current) clearTimeout(timer.current);
      if (caretTimer.current) clearTimeout(caretTimer.current);
    };
  }, [text, startDelay]);

  return (
    <span className={className} aria-label={text} style={{ position: 'relative', display: 'inline-block' }}>
      {/* Texto invisível que reserva o espaço final e evita deslocamento do layout */}
      <span aria-hidden="true" style={{ visibility: 'hidden' }}>{text}</span>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, whiteSpace: 'pre-wrap' }}>
        {text.slice(0, count)}
        {caretVisible && <span className="type-caret" />}
      </span>
    </span>
  );
}
