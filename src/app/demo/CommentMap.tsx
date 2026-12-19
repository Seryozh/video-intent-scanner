import Image from 'next/image';
import { useRef, useState } from 'react';
import { INTENT_WEIGHTS, type IntentCategory } from '@/lib/types';
import { baseline, video, type Report } from './review';
import s from './demo.module.css';

const groups: Record<IntentCategory, string> = {
  BOOKING_INTENT: 'Booking',
  GEOGRAPHIC_MENTION: 'Location',
  MEDICAL_HELP_SEEKING: 'Asking for help',
  FRUSTRATION_WITH_SYSTEM: 'Frustration',
  GRATITUDE_ENGAGEMENT: 'Appreciation',
  GENERAL: 'General',
};
const categories = Object.keys(groups) as IntentCategory[];

export default function CommentMap({ report, activeId }: { report: Report; activeId?: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState<IntentCategory | ''>('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<number>();
  const [thumbnail, setThumbnail] = useState(true);
  const [hovered, setHovered] = useState<IntentCategory>();

  function open(category: IntentCategory | '' = '', id?: number) {
    setSearch('');
    setSelected(id);
    setFilter(category);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }

  const results = report.rows.filter(
    (row) =>
      (!selected || row.id === selected) &&
      (!filter || row.category === filter) &&
      row.text.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <aside className={s.map} aria-label="Video and comment breakdown">
      <a
        className={s.video}
        href={'https://www.youtube.com/watch?v=' + video.id}
        target="_blank"
        rel="noreferrer"
      >
        {thumbnail && (
          <Image
            src={'https://i.ytimg.com/vi/' + video.id + '/mqdefault.jpg'}
            width={96}
            height={54}
            unoptimized
            alt=""
            onError={() => setThumbnail(false)}
          />
        )}
        <div>
          <strong>{video.title}</strong>
          <small>
            {video.channel} · {video.commentCount} comments
          </small>
        </div>
      </a>
      <div className={s.mapTitle}>
        <strong>{report.rows.length} sample comments</strong>
        <button onClick={() => open()}>Explore all ↗</button>
      </div>
      <div className={s.grid} aria-hidden="true">
        {report.rows.map((row) => (
          <button
            key={row.id}
            tabIndex={-1}
            data-category={row.category}
            data-active={row.id === activeId}
            data-muted={!!hovered && hovered !== row.category}
            title={'#' + row.id + ' · ' + groups[row.category] + ' — ' + row.text}
            onClick={() => open('', row.id)}
          >
            <span />
          </button>
        ))}
      </div>
      <div className={s.legend}>
        {categories.map((category) => (
          <button
            key={category}
            data-category={category}
            onClick={() => open(category)}
            onMouseEnter={() => setHovered(category)}
            onMouseLeave={() => setHovered(undefined)}
            onFocus={() => setHovered(category)}
            onBlur={() => setHovered(undefined)}
          >
            <i />
            {groups[category]}
            <b>{report.counts[category]}</b>
          </button>
        ))}
      </div>
      <details className={s.score}>
        <summary>How the score works · {report.rawScore} points</summary>
        <p>
          Each label adds a fixed weight. This is a way to rank videos for review. It cannot predict
          how many viewers will book.
        </p>
        {categories.map((category) => (
          <div key={category}>
            <span>{groups[category]}</span>
            <span>
              {report.counts[category]} × {INTENT_WEIGHTS[category]} ={' '}
              {report.counts[category] * INTENT_WEIGHTS[category]}
            </span>
          </div>
        ))}
        <p>
          Original score {baseline.rawScore}. Current density {report.densityScore.toFixed(2)}{' '}
          points per 1,000 views, using {video.views.toLocaleString('en-US')} views from the
          snapshot.
        </p>
      </details>
      <dialog ref={dialog} className={s.dialog} aria-label="Sample comments">
        <div className={s.tools}>
          <div className={s.row}>
            <h2>{selected ? 'Comment #' + selected : 'All comments'}</h2>
            <button onClick={() => dialog.current?.close()}>Close ✕</button>
          </div>
          {selected ? (
            <button onClick={() => setSelected(undefined)}>Show all comments</button>
          ) : (
            <div className={s.controls}>
              <input
                type="search"
                placeholder="Search comments"
                aria-label="Search comments"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                aria-label="Filter by label"
                value={filter}
                onChange={(e) => setFilter(e.target.value as IntentCategory | '')}
              >
                <option value="">All labels</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {groups[c]} ({report.counts[c]})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        {!results.length && (
          <p className={s.result}>No matches. Try another label or search term.</p>
        )}
        {results.map((row) => (
          <div key={row.id} className={s.result}>
            <small data-category={row.category}>
              <i />#{row.id} · {groups[row.category]}
              {row.category !== row.original && ' (was ' + groups[row.original] + ')'}
              {row.location && ' · ' + row.location}
            </small>
            <p>{row.text}</p>
          </div>
        ))}
      </dialog>
    </aside>
  );
}
