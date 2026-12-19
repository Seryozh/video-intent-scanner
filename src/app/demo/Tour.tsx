import { useLayoutEffect, useRef } from 'react';
import { baseline, video } from './review';
import s from './demo.module.css';

export const steps = [
  {
    target: 'score',
    title: 'Conversion score',
    body:
      'A booking question adds 10 points. A request for help adds 5. A thank-you adds 1. Across these ' +
      baseline.rows.length +
      ' comments the score is ' +
      baseline.rawScore +
      '. Use it to decide which video to review first.',
  },
  {
    target: 'density',
    title: 'Intent per 1,000 views',
    body:
      'This video had ' +
      video.viewCount.toLocaleString('en-US') +
      ' views. Dividing its score by views in thousands gives ' +
      baseline.densityScore.toFixed(1) +
      ' points per 1,000 views. This helps put smaller videos in context, even if a channel has millions of views.',
  },
  {
    target: 'freshness',
    title: 'Are people still commenting?',
    body: 'A video can keep bringing in questions years after it goes up. In this example, the last comment was 15 days old. A comment in the last week marks a thread active, and one in the last month keeps it warm.',
  },
  {
    target: 'comments',
    title: 'Read the comments behind the score',
    body: 'Four comments were flagged for booking. One viewer asked how to book from New York and got labeled Geographic. When you explore the results, open “Review booking questions” to correct that call.',
  },
  {
    target: 'pinned',
    title: 'Draft a pinned comment',
    body: 'One viewer asked whether insurance covers a virtual visit. A pinned reply can direct everyone with that question to the office. Check the link before sharing.',
  },
];

export function Intro({
  final,
  start,
  explore,
}: {
  final: boolean;
  start: () => void;
  explore: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = modal.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={modal}
      aria-labelledby="intro-title"
      className={s.intro}
      onCancel={(e) => {
        e.preventDefault();
        explore();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') (final ? explore : start)();
      }}
    >
      <h2 id="intro-title">{final ? 'Explore the results' : 'Video Intent Scanner'}</h2>
      {final ? (
        <>
          <p>
            Try filtering the comments by booking intent. One viewer has already booked, while
            another is just excited about the app.
          </p>
          <p>
            Open <strong>Review booking questions</strong> to adjust the labels and see how the
            score and pinned reply change.
          </p>
        </>
      ) : (
        <>
          <p className={s.subtitle}>Finding the videos where patients are already asking</p>
          <p>
            Dr. Usama Syed has 226,000 subscribers on YouTube. Some viewers are already asking to
            book a visit. Their questions are buried in the comments.
          </p>
          <p>
            The scanner finds those questions, shows which videos attract them and helps the doctor
            write a pinned reply.
          </p>
          <p className={s.note}>Follow a scan of his channel using saved sample data.</p>
        </>
      )}
      <button className={s.primary} onClick={final ? explore : start}>
        {final ? 'Explore the results' : 'Show me →'}
      </button>
      {!final && (
        <button className={s.skip} onClick={explore}>
          Skip tutorial
        </button>
      )}
    </dialog>
  );
}

export function Tour({
  index,
  move,
  skip,
}: {
  index: number;
  move: (index: number) => void;
  skip: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const step = steps[index];

  useLayoutEffect(() => {
    const el = modal.current!;
    el.showModal();
    return () => el.close();
  }, []);

  useLayoutEffect(() => {
    nextButton.current?.focus({ preventScroll: true });
    const target = document.getElementById(step.target)!;
    const card = panel.current!;
    const highlight = ring.current!;
    const el = modal.current!;
    const position = () => {
      const { width, height } = el.getBoundingClientRect();
      const box = target.getBoundingClientRect();
      const space = box.right + card.offsetWidth + 60 < width;
      // Stack the explanation below the highlight on narrow screens.
      card.style.maxHeight =
        (space ? height - 32 : Math.max(height * 0.45, height - box.height - 78)) + 'px';
      const available = space ? height : height - card.offsetHeight - 40;
      const y = Math.max(24, (available - box.height) / 2);
      window.scrollBy({ top: box.top - y, behavior: 'instant' });
      const rect = target.getBoundingClientRect();
      Object.assign(highlight.style, {
        top: rect.top - 8 + 'px',
        left: rect.left - 8 + 'px',
        width: rect.width + 16 + 'px',
        height: Math.min(rect.height + 16, available - 16) + 'px',
      });
      Object.assign(card.style, {
        top:
          (space
            ? (height - card.offsetHeight) / 2
            : Math.min(height - card.offsetHeight - 16, rect.bottom + 30)) + 'px',
        left: (space ? rect.right + 32 : (width - card.offsetWidth) / 2) + 'px',
      });
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(target);
    observer.observe(card);
    observer.observe(el);
    return () => observer.disconnect();
  }, [step]);

  const last = index === steps.length - 1;
  return (
    <dialog
      className={s.tour}
      ref={modal}
      aria-labelledby="step-title"
      onCancel={(e) => {
        e.preventDefault();
        skip();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') move(index + 1);
        if (e.key === 'ArrowLeft' && index > 0) move(index - 1);
      }}
    >
      <div className={s.spot} ref={ring} />
      <div className={s.panel} ref={panel}>
        <div className={s.progress}>
          <span>
            Step {index + 1} of {steps.length}
          </span>
          <div aria-hidden="true">
            {steps.map((item, i) => (
              <i key={item.target} data-active={i === index} />
            ))}
          </div>
        </div>
        <div aria-live="polite">
          <h2 id="step-title">{step.title}</h2>
          <p>{step.body}</p>
        </div>
        <div className={s.navigation}>
          <button className={s.skip} onClick={skip}>
            Skip tutorial
          </button>
          {index > 0 && <button onClick={() => move(index - 1)}>Back</button>}
          <button className={s.primary} ref={nextButton} onClick={() => move(index + 1)}>
            {last ? 'Finish' : 'Next →'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
