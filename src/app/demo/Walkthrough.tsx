'use client';

import { useRef, useState } from 'react';
import {
  analyze,
  baseline,
  booking,
  cases,
  draftFor,
  suggestions,
  toggleBooking,
  type Decisions,
  type Report,
} from './review';
import CommentMap from './CommentMap';
import s from './demo.module.css';

const source = 'https://github.com/Seryozh/video-intent-scanner';
const stages = ['Find a request', 'Review labels', 'Draft a reply'] as const;
const example = cases[0];
const featured = baseline.rows.find((row) => row.id === example.id)!;
const [before, phrase, after] = featured.text.split(/(book an appointment)/);

export default function Walkthrough() {
  const [step, setStep] = useState(0);
  const [decisions, setDecisions] = useState<Decisions>({});
  const [edits, setEdits] = useState<Record<string, string>>({});
  const title = useRef<HTMLHeadingElement>(null);
  const report = analyze(decisions);
  const count = report.counts[booking];
  const template = draftFor(report);
  const answer = decisions[featured.id];
  const instructions = [
    'The scanner flagged ' +
      baseline.counts[booking] +
      ' comments on a dermatologist’s video. Can you spot a request it missed?',
    'A viewer who just booked and a viewer trying to book need different answers.',
    'Use the questions you kept to write a reply the whole audience can see.',
  ];

  function go(next: number) {
    setStep(next);
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: 'start' });
  }
  function reset() {
    setDecisions({});
    setEdits({});
    go(0);
  }

  return (
    <div className={s.shell}>
      <header className={s.top}>
        <div className={s.brand}>
          <span aria-hidden="true" />
          Video Intent Scanner
        </div>
        <a href={source} target="_blank" rel="noreferrer">
          Source on GitHub ↗
        </a>
      </header>
      <main className={s.main}>
        <div className={s.intro}>
          <h1 tabIndex={-1} ref={title}>
            Who’s asking to book?
          </h1>
          <p>{instructions[step]}</p>
        </div>
        <div className={s.workspace}>
          <CommentMap report={report} activeId={step === 0 ? featured.id : undefined} />
          <section className={s.panel} aria-label="Guided demo">
            <nav className={s.steps} aria-label="Demo steps">
              {stages.map((label, i) => (
                <button
                  key={label}
                  aria-current={step === i ? 'step' : undefined}
                  onClick={() => go(i)}
                >
                  <b>{i + 1}</b>
                  {label}
                </button>
              ))}
            </nav>
            {step === 0 && (
              <div className={s.body}>
                <div className={s.row}>
                  <span>Sample comment #{featured.id}</span>
                  <span>Original label · Location</span>
                </div>
                <blockquote>
                  “{before}
                  <mark>{phrase}</mark>
                  {after}”
                </blockquote>
                <h2>Which label would you choose?</h2>
                <div className={s.choices}>
                  <button
                    aria-pressed={answer === featured.category}
                    onClick={() => setDecisions({ ...decisions, [featured.id]: featured.category })}
                  >
                    Location
                  </button>
                  <button
                    aria-pressed={answer === booking}
                    onClick={() => setDecisions({ ...decisions, [featured.id]: booking })}
                  >
                    Booking request
                  </button>
                </div>
                <div className={s.feedback} aria-live="polite">
                  {answer ? (
                    <>
                      <strong>
                        {answer === booking
                          ? 'Moved to booking. '
                          : 'You kept the original label. '}
                      </strong>
                      {example.reason} {count} {count === 1 ? 'comment is' : 'comments are'} now
                      flagged.
                    </>
                  ) : (
                    'The scanner picked up the city. What does the viewer want the doctor to do?'
                  )}
                </div>
                <button className={s.primary} onClick={() => go(1)}>
                  Review six comments
                </button>
              </div>
            )}
            {step === 1 && (
              <Review
                report={report}
                decisions={decisions}
                update={setDecisions}
                next={() => go(2)}
              />
            )}
            {step === 2 && (
              <Draft
                key={template}
                report={report}
                template={template}
                text={edits[template] ?? template}
                edit={(text) => setEdits({ ...edits, [template]: text })}
                back={() => go(1)}
                reset={reset}
              />
            )}
          </section>
        </div>
        <footer className={s.footer}>
          <div>
            Guided demo by <a href="https://sergeykudelin.com/">Sergey Kudelin</a> · Sample comments
            and saved labels · No live API calls
          </div>
          <a href={source + '/blob/main/src/app/demo/review.ts'} target="_blank" rel="noreferrer">
            See the review logic ↗
          </a>
        </footer>
      </main>
    </div>
  );
}

function Review({
  report,
  decisions,
  update,
  next,
}: {
  report: Report;
  decisions: Decisions;
  update: (next: Decisions) => void;
  next: () => void;
}) {
  const added = report.rows.filter((r) => r.original !== booking && r.category === booking).length;
  const removed = report.rows.filter(
    (r) => r.original === booking && r.category !== booking,
  ).length;
  return (
    <div className={s.body}>
      <h2>Who still needs an answer?</h2>
      <p>
        Check questions about arranging a visit, including availability and insurance. Try the
        suggested labels or make your own calls.
      </p>
      <div className={s.actions}>
        <button onClick={() => update(suggestions)}>Apply suggested labels</button>
        <button onClick={() => update({})}>Restore original</button>
      </div>
      <div className={s.cases}>
        {cases.map((item) => {
          const row = report.rows.find((r) => r.id === item.id)!;
          const checked = row.category === booking;
          return (
            <div className={s.case} key={row.id}>
              <label>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    update({
                      ...decisions,
                      [row.id]: toggleBooking(row, item.suggested),
                    })
                  }
                />
                <span>{row.text}</span>
              </label>
              <small>{item.reason}</small>
            </div>
          );
        })}
      </div>
      <div className={s.tally} aria-live="polite">
        {baseline.counts[booking]} original + {added} added − {removed} removed ={' '}
        <b>{report.counts[booking]} flagged</b>
      </div>
      <button className={s.primary} onClick={next}>
        Preview pinned reply
      </button>
    </div>
  );
}

function Draft({
  report,
  template,
  text,
  edit,
  back,
  reset,
}: {
  report: Report;
  template: string;
  text: string;
  edit: (text: string) => void;
  back: () => void;
  reset: () => void;
}) {
  const [status, setStatus] = useState('');
  const selected = report.rows.filter((row) => row.category === booking);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied');
    } catch {
      setStatus('Select the text and copy it manually.');
    }
  }
  return (
    <div className={s.body}>
      <h2>
        {selected.length ? 'One reply for the whole thread' : 'No booking questions selected'}
      </h2>
      {selected.length ? (
        <>
          <p>
            This editable template reflects the questions you kept. Confirm the contact link before
            sharing.
          </p>
          <details className={s.evidence}>
            <summary>
              View {selected.length} selected {selected.length === 1 ? 'comment' : 'comments'}
            </summary>
            {selected.map((row) => (
              <p key={row.id}>
                #{row.id} · {row.text}
              </p>
            ))}
          </details>
          <textarea
            aria-label="Pinned reply"
            rows={6}
            value={text}
            onChange={(e) => {
              edit(e.target.value);
              setStatus('');
            }}
          />
          <div className={s.row}>
            <button
              onClick={() => {
                edit(template);
                setStatus('');
              }}
            >
              Restore draft
            </button>
            <span role="status">{status}</span>
          </div>
          <button className={s.primary} disabled={!text.trim()} onClick={copy}>
            Copy reply
          </button>
        </>
      ) : (
        <p>There’s no reason to pin a booking reply based on this selection.</p>
      )}
      <div className={s.actions}>
        <button onClick={back}>Review labels</button>
        <button onClick={reset}>Start over</button>
      </div>
    </div>
  );
}
