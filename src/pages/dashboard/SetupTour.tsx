import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/ui';

export type TourStep = {
  /** CSS selector of the element to spotlight. */
  target: string;
  /** Side of the target the coachmark sits on. */
  placement: 'top' | 'bottom' | 'left' | 'right';
  /** Corner radius of the spotlight (the target's own radius). */
  radius: number;
  /** Shift along the target's edge, from its top or left. */
  offset?: number;
  title: string;
  body: string;
};

type Rect = { top: number; left: number; width: number; height: number };

const ringGap = 6;
const viewportMargin = 16;
const gapFor = { top: 16, bottom: 16, left: 20, right: 20 };

function sameRect(a: Rect | null, b: Rect) {
  return !!a && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;
}

/** Spotlight tour: dims the page, rings one element per step and shows a coachmark beside it. */
export function SetupTour({ steps, onSkip, onFinish }: { steps: TourStep[]; onSkip: () => void; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [cardSize, setCardSize] = useState({ width: 340, height: 182 });
  const cardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const step = steps[index];
  const last = index === steps.length - 1;

  // Keep the focus where it was before the tour opened.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    return () => previous?.focus?.();
  }, []);

  // Bring the target into view, then follow it while the page scrolls or resizes.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(step.target);
    if (!el) return;
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    let frame = 0;
    const track = () => {
      const r = el.getBoundingClientRect();
      const next = { top: r.top, left: r.left, width: r.width, height: r.height };
      setRect((prev) => (sameRect(prev, next) ? prev : next));
      frame = requestAnimationFrame(track);
    };
    track();
    return () => cancelAnimationFrame(frame);
  }, [step.target]);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (card) setCardSize((prev) => (prev.width === card.offsetWidth && prev.height === card.offsetHeight ? prev : { width: card.offsetWidth, height: card.offsetHeight }));
    primaryRef.current?.focus({ preventScroll: true });
  }, [index, rect !== null]);

  const go = (to: number) => {
    if (to < 0) return;
    if (to >= steps.length) onFinish();
    else setIndex(to);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onSkip();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(index - 1);
    } else if (e.key === 'Tab') {
      // Keep focus inside the coachmark.
      const buttons = Array.from(cardRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      buttons[(at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
    }
  };

  let cardStyle: CSSProperties = { visibility: 'hidden' };
  if (rect) {
    const gap = gapFor[step.placement];
    const offset = step.offset ?? 0;
    let top = 0;
    let left = 0;
    if (step.placement === 'bottom') [top, left] = [rect.top + rect.height + gap, rect.left + offset];
    if (step.placement === 'top') [top, left] = [rect.top - gap - cardSize.height, rect.left + offset];
    if (step.placement === 'left') [top, left] = [rect.top + offset, rect.left - gap - cardSize.width];
    if (step.placement === 'right') [top, left] = [rect.top + offset, rect.left + rect.width + gap];
    const maxTop = window.innerHeight - cardSize.height - viewportMargin;
    const maxLeft = window.innerWidth - cardSize.width - viewportMargin;
    cardStyle = {
      top: Math.max(viewportMargin, Math.min(top, maxTop)),
      left: Math.max(viewportMargin, Math.min(left, maxLeft)),
    };
  }

  const titleId = 'setup-tour-title';
  return createPortal(
    <div className="tour" onKeyDown={onKeyDown}>
      {rect && (
        <>
          <div
            className="tour__hole"
            style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height, borderRadius: step.radius }}
          />
          <div
            className="tour__ring"
            style={{
              top: rect.top - ringGap,
              left: rect.left - ringGap,
              width: rect.width + ringGap * 2,
              height: rect.height + ringGap * 2,
              borderRadius: step.radius + 4,
            }}
          />
        </>
      )}
      <div
        ref={cardRef}
        className="tour__card"
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby="setup-tour-body"
      >
        <p className="tour__count t-label-sm">
          Tour · {index + 1} of {steps.length}
        </p>
        <h2 id={titleId} className="t-h5 c-primary">
          {step.title}
        </h2>
        <p id="setup-tour-body" className="t-body-sm c-secondary">
          {step.body}
        </p>
        <div className="tour__footer">
          <span className="tour__dots" aria-hidden="true">
            {steps.map((s, i) => (
              <Icon key={s.target} name={i === index ? 'gsDotActive' : 'gsDot'} size={6} />
            ))}
          </span>
          <button className="tour__btn tour__btn--ghost t-button" onClick={() => (index === 0 ? onSkip() : go(index - 1))}>
            {index === 0 ? 'Skip tour' : 'Back'}
          </button>
          <button ref={primaryRef} className="tour__btn tour__btn--primary t-button" onClick={() => go(index + 1)}>
            {last ? 'Finish tour' : 'Next'}
            {!last && <Icon name="arrowRightWhite" />}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
