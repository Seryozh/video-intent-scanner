import { useState } from 'react';
import {
  computeFreshness,
  computeGeoMentions,
  computeAverageIntentScore,
  getScoreLevel,
} from '@/lib/scoring';
import { CATEGORY_LABELS, CATEGORY_COLORS, type IntentCategory } from '@/lib/types';
import {
  baseline,
  booking,
  cases,
  comments,
  draftFor,
  suggestions,
  toggleBooking,
  type Decisions,
  type Report,
} from './review';
import s from './demo.module.css';

const snapshot = Date.parse('2025-02-22T10:30:00Z');
const freshness = computeFreshness(
  comments.map((row) => row.publishedAt),
  snapshot,
);
const locations = computeGeoMentions(comments.map((row) => row.location ?? null));
const average = computeAverageIntentScore(comments.map((row) => row.score));
const categories = Object.keys(CATEGORY_LABELS) as IntentCategory[];

export function Highlights({ report }: { report: Report }) {
  return (
    <div className={s.highlights}>
      <strong id="score">
        {report.rawScore} · {getScoreLevel(report.rawScore)} intent
      </strong>
      <span id="density">{report.densityScore.toFixed(1)} per 1K views</span>
      <b id="freshness">{freshness.badge}</b>
    </div>
  );
}

function CommentList({ report }: { report: Report }) {
  const [filter, setFilter] = useState<IntentCategory | ''>('');
  const [search, setSearch] = useState('');
  const matches = report.rows
    .filter(
      (row) =>
        (!filter || row.category === filter) &&
        row.text.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => b.score - a.score);
  return (
    <section>
      <div id="comments">
        <div className={s.listTitle}>
          <h3>All classified comments ({matches.length})</h3>
          <input
            type="search"
            placeholder="Search comments"
            aria-label="Search comments"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className={s.filters}>
          <button aria-pressed={!filter} onClick={() => setFilter('')}>
            All ({report.rows.length})
          </button>
          {categories.map((cat) => (
            <button key={cat} aria-pressed={filter === cat} onClick={() => setFilter(cat)}>
              <i className={CATEGORY_COLORS[cat]} />
              {CATEGORY_LABELS[cat]} ({report.counts[cat]})
            </button>
          ))}
        </div>
      </div>
      <div
        className={s.comments}
        key={filter + search}
        tabIndex={0}
        aria-label="Filtered sample comments"
      >
        {matches.map((row) => (
          <article key={row.id}>
            <div className={s.labels}>
              <b>
                <i className={CATEGORY_COLORS[row.category]} />
                {CATEGORY_LABELS[row.category]}
              </b>
              <span>Original score {row.score}/10</span>
              {row.location && <span>{row.location}</span>}
              {row.category !== row.original && <span>Reviewed</span>}
            </div>
            <p>“{row.text}”</p>
            <small>
              Comment #{row.id}
              {row.likeCount ? ' · ' + row.likeCount + ' likes' : ''}
            </small>
          </article>
        ))}
        {!matches.length && <p>No comments match this filter.</p>}
      </div>
    </section>
  );
}

interface ReviewProps {
  report: Report;
  decisions: Decisions;
  update: (value: Decisions) => void;
}

function Review({ report, decisions, update }: ReviewProps) {
  return (
    <details className={s.review}>
      <summary>Review booking questions</summary>
      <p>
        Check the comments that ask about arranging a visit. Your choices update the chart and the
        reply below.
      </p>
      <div className={s.actions}>
        <button onClick={() => update(suggestions)}>Apply suggested labels</button>
        <button onClick={() => update({})}>Restore original</button>
      </div>
      {cases.map((item) => {
        const row = report.rows.find((r) => r.id === item.id)!;
        return (
          <label key={row.id}>
            <input
              type="checkbox"
              checked={row.category === booking}
              onChange={() =>
                update({ ...decisions, [row.id]: toggleBooking(row, item.suggested) })
              }
            />
            <span>
              {row.text}
              <small>{item.reason}</small>
            </span>
          </label>
        );
      })}
      <p role="status">
        {report.counts[booking]} flagged now · {baseline.counts[booking]} originally ·{' '}
        {report.rawScore} points
      </p>
    </details>
  );
}

function PinnedReply({ report }: { report: Report }) {
  const reply = draftFor(report);
  const template = reply
    ? 'Thanks for sharing your experiences with dry, cracked lips. ' + reply
    : '';
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ draft: string; message: string }>();
  const text = edits[template] ?? template;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus({ draft: text, message: 'Copied' });
    } catch {
      setStatus({ draft: text, message: 'Select the draft and copy it manually.' });
    }
  }
  return (
    <section id="pinned">
      <h3>Pinned comment draft</h3>
      {template ? (
        <>
          <textarea
            aria-label="Pinned comment draft"
            rows={4}
            value={text}
            onChange={(e) => {
              setEdits({ ...edits, [template]: e.target.value });
              setStatus(undefined);
            }}
          />
          <div className={s.actions}>
            <small role="status">
              {status?.draft === text
                ? status.message
                : 'Sample draft · Confirm the clinic link before sharing.'}
            </small>
            <button
              onClick={() => {
                setEdits({ ...edits, [template]: template });
                setStatus(undefined);
              }}
            >
              Restore draft
            </button>
            <button disabled={!text.trim()} onClick={copy}>
              Copy
            </button>
          </div>
        </>
      ) : (
        <p>No booking questions selected. Review the labels above to include a question.</p>
      )}
    </section>
  );
}

export function Results(props: ReviewProps) {
  const { report } = props;
  return (
    <div className={s.results}>
      <div className={s.meta}>
        Example window ending Feb 22, 2025 · {freshness.commentsLast30Days} comments in the previous
        30 days · Average intent {average.toFixed(1)}/10
      </div>
      <div className={s.chart}>
        {categories.map((cat) => (
          <span
            key={cat}
            className={CATEGORY_COLORS[cat]}
            style={{ width: (report.counts[cat] / report.rows.length) * 100 + '%' }}
            title={CATEGORY_LABELS[cat] + ' · ' + report.counts[cat]}
          />
        ))}
      </div>
      <div className={s.legend}>
        {categories.map((cat) => (
          <div key={cat}>
            <i className={CATEGORY_COLORS[cat]} />
            {CATEGORY_LABELS[cat]}
            <span>
              {report.counts[cat]} ({Math.round((report.counts[cat] / report.rows.length) * 100)}%)
            </span>
          </div>
        ))}
      </div>
      <CommentList report={report} />
      <section>
        <h3>Geographic mentions</h3>
        <div className={s.locations}>
          {locations.map((item) => (
            <span key={item.location}>
              {item.location} ({item.count})
            </span>
          ))}
        </div>
      </section>
      <Review {...props} />
      <PinnedReply report={report} />
      <details className={s.about}>
        <summary>How this scan works</summary>
        <p>
          The live scanner collects up to 50 recent and 50 relevant comments, removes duplicates and
          sends the text to Gemini through OpenRouter. This demo replays {report.rows.length} saved
          examples.
        </p>
        <p>
          The score adds 10 points for booking, 7 for frustration, 5 for help, 3 for geography, 1
          for gratitude and 0 for general discussion. It ranks videos for review and cannot predict
          appointment counts.
        </p>
      </details>
    </div>
  );
}
