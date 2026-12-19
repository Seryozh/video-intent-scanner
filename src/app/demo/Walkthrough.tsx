'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import channel from './channel.json';
import { analyze, video, type Decisions } from './review';
import { Intro, Tour, steps } from './Tour';
import { Highlights, Results } from './Results';
import s from './demo.module.css';

type Phase =
  | 'welcome'
  | 'typing'
  | 'scanning'
  | 'videos'
  | 'fetching'
  | 'classifying'
  | 'tutorial'
  | 'final'
  | 'exploring';
const handle = '@usamasyed';
const transitions = {
  scanning: ['videos', 620],
  fetching: ['classifying', 550],
  classifying: ['tutorial', 720],
} as const;

const views = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const published = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function Thumbnail({ src, avatar = false }: { src: string; avatar?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={avatar ? s.avatar : s.thumb}>
      {failed ? (
        avatar ? (
          'US'
        ) : (
          '▶'
        )
      ) : (
        <Image
          src={src}
          alt=""
          fill
          sizes={avatar ? '60px' : '128px'}
          unoptimized
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

export default function Walkthrough() {
  const [phase, setPhase] = useState<Phase>('welcome');
  const [typed, setTyped] = useState('');
  const [step, setStep] = useState(0);
  const [decisions, setDecisions] = useState<Decisions>({});
  const report = analyze(decisions);
  const scanning = phase === 'typing' || phase === 'scanning';
  const analyzing = phase === 'fetching' || phase === 'classifying';
  const expanded = phase === 'tutorial' || phase === 'final' || phase === 'exploring';

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (phase === 'typing') {
      let length = 0;
      const id = setInterval(() => {
        length = reduced ? handle.length : length + 1;
        setTyped(handle.slice(0, length));
        if (length === handle.length) setPhase('scanning');
      }, 65);
      return () => clearInterval(id);
    }
    if (phase === 'scanning' || phase === 'fetching' || phase === 'classifying') {
      const [next, duration] = transitions[phase];
      const id = setTimeout(() => setPhase(next), reduced ? 0 : duration);
      return () => clearTimeout(id);
    }
  }, [phase]);

  function explore() {
    setPhase('exploring');
    window.scrollTo(0, 0);
  }

  function restart() {
    setStep(0);
    setTyped('');
    setDecisions({});
    setPhase('welcome');
    window.scrollTo(0, 0);
  }

  return (
    <div className={s.shell}>
      <header className={s.header}>
        <div className={s.wrap}>
          <div className={s.brand}>
            <Image src="/icon.svg" alt="" width={38} height={38} unoptimized />
            <div>
              <h1>Video Intent Scanner</h1>
              <p>Finding the videos where patients are already asking</p>
            </div>
          </div>
          <div className={s.tools}>
            {phase === 'exploring' && <button onClick={restart}>Restart tutorial</button>}
            <span>Demo</span>
          </div>
        </div>
      </header>
      <main className={s.wrap}>
        <div className={s.search}>
          <input aria-label="Demo channel" readOnly value={phase === 'typing' ? typed : handle} />
          <button disabled className={s.primary}>
            {scanning ? 'Scanning…' : 'Scan'}
          </button>
        </div>
        {scanning ? (
          <div className={s.loading} role="status">
            Loading channel preview…
          </div>
        ) : (
          <>
            <section className={s.channel}>
              <Thumbnail src={channel.thumbnail} avatar />
              <div>
                <h2>{channel.title}</h2>
                <p>
                  {views.format(channel.subscriberCount)} subscribers · {channel.videoCount} videos
                </p>
              </div>
            </section>
            <div className={s.listTitle}>
              <h2>Channel videos</h2>
              <span>
                {channel.videos.length} of {channel.videoCount} videos
              </span>
            </div>
            <div className={s.videos}>
              {channel.videos.map((item) => {
                const target = item.videoId === video.videoId;
                return (
                  <article
                    key={item.videoId}
                    className={s.video}
                    data-featured={target && phase === 'videos'}
                  >
                    <div className={s.videoRow}>
                      <Thumbnail src={item.thumbnail} />
                      <div className={s.videoName}>
                        <h3>{item.title}</h3>
                        <p>
                          {views.format(item.viewCount)} views ·{' '}
                          {published.format(new Date(item.publishedAt))} ·{' '}
                          {item.commentCount.toLocaleString('en-US')} comments
                        </p>
                      </div>
                      {target ? (
                        expanded ? (
                          <span className={s.done}>✓ Analyzed</span>
                        ) : (
                          <button
                            className={s.primary}
                            disabled={analyzing}
                            onClick={() => setPhase('fetching')}
                          >
                            {analyzing ? 'Analyzing…' : 'Analyze'}
                          </button>
                        )
                      ) : (
                        <a
                          className={s.watch}
                          href={'https://www.youtube.com/watch?v=' + item.videoId}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={'Watch ' + item.title + ' on YouTube'}
                        >
                          Watch ↗
                        </a>
                      )}
                      {target && expanded && <Highlights report={report} />}
                    </div>
                    {target && analyzing && (
                      <div className={s.status} role="status">
                        <span className={s.spinner} />
                        {phase === 'fetching'
                          ? 'Loading sample comments…'
                          : 'Grouping ' + report.rows.length + ' comments by intent…'}
                      </div>
                    )}
                    {target && expanded && (
                      <Results report={report} decisions={decisions} update={setDecisions} />
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </main>
      <footer className={s.wrap}>
        <span>
          Built for FutureClinic by <a href="https://sergeykudelin.com/">Sergey Kudelin</a>
        </span>
        <a href="https://github.com/Seryozh/video-intent-scanner">View source on GitHub ↗</a>
      </footer>
      {phase === 'videos' && (
        <div role="status" className={s.hint}>
          <strong>Choose a video to analyze</strong>
          <p>
            Select <b>Analyze</b> on the highlighted video to see the comments behind it.
          </p>
        </div>
      )}
      {(phase === 'welcome' || phase === 'final') && (
        <Intro final={phase === 'final'} start={() => setPhase('typing')} explore={explore} />
      )}
      {phase === 'tutorial' && (
        <Tour
          index={step}
          skip={explore}
          move={(next) => {
            if (next === steps.length) setPhase('final');
            else setStep(next);
          }}
        />
      )}
    </div>
  );
}
