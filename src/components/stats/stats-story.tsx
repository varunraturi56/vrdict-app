"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { buildStory, topTen, type Story, type Tally, type TitledTally } from "@/lib/stats-helpers";
import { posterUrl } from "@/lib/tmdb";
import type { Entry } from "@/lib/types";
import type { StatsFilter } from "./phone-stats";
import styles from "./stats-story.module.css";

const num = (value: number) => value.toLocaleString("en-GB");
const plural = (count: number, word: string) => `${num(count)} ${word}${count === 1 ? "" : "s"}`;
const length = (hours: number) => (hours < 48 ? plural(hours, "hour") : `${num(Math.round(hours / 24))} days`);
const most = <T extends Tally>(items: T[]) => items.reduce((a, b) => (b.count > a.count ? b : a));

const TEAL = "#2dd4bf", VIOLET = "#8b5cf6", BLUE = "#0ea5e9";

/** The user's viewing told one chapter at a time. Each headline says what its chart shows. */
export function StatsStory({ entries, filter, onGenre, onTopTens }: {
  entries: Entry[];
  filter: StatsFilter;
  onGenre: (genre: string) => void;
  onTopTens: () => void;
}) {
  const story = useMemo(() => buildStory(entries), [entries]);
  if (story.total === 0) return <p className={styles.empty}>{filter === "tv" ? "No shows yet" : "No films yet"}</p>;

  return (
    <>
      <Time story={story} entries={entries} filter={filter} />
      {story.genres.length > 0 && <Genres story={story} onGenre={onGenre} />}
      {story.years.length > 0 && <Years story={story} />}
      <Marks story={story} />
      {story.versus.higher + story.versus.similar + story.versus.lower > 0 && <Versus versus={story.versus} />}
      {story.decades.length > 0 && <Decades story={story} />}
      <div className={styles.end}>
        <h2>Now, your favourites</h2>
        <button onClick={onTopTens}>See your top tens</button>
      </div>
    </>
  );
}

function Chapter({ title, colour, children }: { title: string; colour: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={styles.chapter} style={{ "--c": colour } as CSSProperties}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

/** Bars inside grow the first time they are scrolled to. Without JavaScript or motion they are simply there. */
function useGrowOnSight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    element.dataset.waiting = "";
    const observer = new IntersectionObserver(([seen]) => {
      if (!seen.isIntersecting) return;
      delete element.dataset.waiting;
      observer.disconnect();
    }, { threshold: 0.2 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return ref;
}

const Poster = ({ entry }: { entry: Entry }) => entry.poster
  ? <img src={posterUrl(entry.poster)} alt={entry.title} loading="lazy" decoding="async" />
  : <span className={styles.noPoster}>{entry.title}</span>;

function Time({ story, entries, filter }: { story: Story; entries: Entry[]; filter: StatsFilter }) {
  const grow = useGrowOnSight<HTMLDivElement>();
  const id = useId();
  const { films, shows, filmHours, tvHours } = story;
  const total = filmHours + tvHours;
  const posters = useMemo(() => topTen(entries.filter((entry) => entry.poster)).slice(0, 7), [entries]);
  const rows = [
    { name: "TV", hours: tvHours },
    { name: "Films", hours: filmHours },
  ];
  const longest = Math.max(tvHours, filmHours, 1);

  const title = filter === "movies" ? `${plural(films, "film")}, about ${length(filmHours)}`
    : filter === "tv" ? `${plural(shows, "show")}, about ${length(tvHours)}`
    : `${tvHours > filmHours ? "TV" : "Films"} took most of your time`;
  const say = filter === "movies" ? `That is about ${plural(Math.round(filmHours / films), "hour")} a film.`
    : filter === "tv" ? `That is about ${plural(Math.round(tvHours / shows), "hour")} a show. Where TMDB gives no episode length, each one counts as 45 minutes.`
    : `You have rated ${plural(films, "film")} and ${plural(shows, "show")}. Together that is about ${length(total)} without a break.`;

  return (
    <section aria-labelledby={id} className={`${styles.chapter} ${styles.time}`} style={{ "--c": TEAL } as CSSProperties}>
      <div className={styles.mosaic} aria-hidden="true">
        <div>{posters.map((entry) => <img key={entry.id} src={posterUrl(entry.poster)} alt="" decoding="async" />)}</div>
      </div>
      <p className={styles.figure}><strong>{num(total)}</strong> <span>hours on screen, roughly</span></p>
      <h2 id={id}>{title}</h2>
      <p className={styles.say}>{say}</p>
      {filter === "all" && (
        <>
          <h3>Hours watched</h3>
          <div ref={grow}>
            {rows.map((row) => (
              <div key={row.name} className={styles.hours} data-most={row.hours === longest || undefined}>
                <b>{row.name}</b>
                <span className={styles.track}><i style={{ width: `${(row.hours / longest) * 100}%` }} /></span>
                <small><strong>{num(row.hours)}</strong> hours</small>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Genres({ story, onGenre }: { story: Story; onGenre: (genre: string) => void }) {
  const grow = useGrowOnSight<HTMLDivElement>();
  const { genres, total } = story;
  const [first, second] = genres;
  const [picked, setPicked] = useState(first.label);
  const genre = genres.find((g) => g.label === picked) ?? first;
  const lead = second ? first.count - second.count : 0;

  return (
    <Chapter title={`You watch ${first.label.toLowerCase()} most`} colour={VIOLET}>
      <p className={styles.say}>
        {num(first.count)} of your {plural(total, "title")} {first.count === 1 ? "is" : "are"} {first.label.toLowerCase()}
        {lead > 0 && `, ${num(lead)} more than ${second.label.toLowerCase()} in second place`}. A title can have several genres.
      </p>
      <div className={styles.four}>{genre.titles.map((entry) => <Poster key={entry.id} entry={entry} />)}</div>
      <button className={styles.more} onClick={() => onGenre(genre.label)}>
        See your {num(genre.count)} {genre.label.toLowerCase()} title{genre.count === 1 ? "" : "s"}
      </button>
      <h3>Titles in each genre</h3>
      <div ref={grow}>
        {genres.map((g) => (
          <button key={g.label} className={styles.row} data-most={g.count === first.count || undefined}
            aria-pressed={g === genre} aria-label={`${g.label}, ${plural(g.count, "title")}`} onClick={() => setPicked(g.label)}>
            <span>{g.label}</span>
            <span className={styles.track}><i style={{ width: `${(g.count / first.count) * 100}%` }} /></span>
            <b>{num(g.count)}</b>
          </button>
        ))}
      </div>
    </Chapter>
  );
}

function Years({ story: { years, total } }: { story: Story }) {
  const ranked = [...years].sort((a, b) => b.count - a.count);
  const [best, next] = ranked;
  const dated = years.reduce((sum, year) => sum + year.count, 0);
  return (
    <Chapter title={`${best.label} was your biggest year`} colour={BLUE}>
      <p className={styles.say}>
        You watched {plural(best.count, "title")} in {best.label}
        {next && next.count > 0 && (next.count === best.count ? `, level with ${next.label}` : `, ahead of ${next.label} with ${num(next.count)}`)}.
        {dated < total && ` ${plural(total - dated, "title")} with no year set ${total - dated === 1 ? "is" : "are"} not shown.`}
      </p>
      <h3>Titles watched each year</h3>
      <Columns name="Year watched" items={years} tick={(year) => year.label} say={(year) => <>In {year.label} you watched <strong>{num(year.count)}</strong> title{year.count === 1 ? "" : "s"}</>} />
    </Chapter>
  );
}

function Marks({ story: { marks, average } }: { story: Story }) {
  const top = most(marks);
  const tied = marks.filter((mark) => mark.count === top.count).map((mark) => mark.label);
  const names = tied.length > 1 && tied.length < 4 ? `${tied.slice(0, -1).join(", ")} or ${tied[tied.length - 1]}` : top.label;
  return (
    <Chapter title={`You mostly give ${names}`} colour={TEAL}>
      <p className={styles.say}>Your average is {average} out of 10. The lowest mark you have given is {marks[0].label}, so the chart starts there.</p>
      <h3>How many titles got each mark</h3>
      <Columns name="Your mark" items={marks} tick={(mark) => mark.label} say={(mark) => <><strong>{num(mark.count)}</strong> title{mark.count === 1 ? "" : "s"} scored {mark.label} out of 10</>} />
    </Chapter>
  );
}

function Versus({ versus }: { versus: Story["versus"] }) {
  const { higher, similar, lower, likedMore, likedLess } = versus;
  const counts = [{ label: "Higher", count: higher }, { label: "Similar", count: similar }, { label: "Lower", count: lower }];
  const top = similar >= Math.max(higher, lower) ? counts[1] : most(counts);
  const differ = higher === lower ? "" : ` When you differ, you go ${higher > lower ? "higher" : "lower"} more often.`;
  return (
    <Chapter title={top.label === "Similar" ? "You mostly agree with everyone else" : `You often score ${top.label.toLowerCase()} than everyone else`} colour={VIOLET}>
      <p className={styles.say}>This is your mark next to the average from TMDB viewers. Within half a mark counts as similar.{differ}</p>
      <dl className={styles.counts}>
        {counts.map((item) => <div key={item.label} data-most={item === top || undefined}><dt>{item.label}</dt><dd>{num(item.count)}</dd></div>)}
      </dl>
      {likedMore.length > 0 && <><h3>You liked these more</h3><Compared entries={likedMore} /></>}
      {likedLess.length > 0 && <><h3>You liked these less</h3><Compared entries={likedLess} /></>}
    </Chapter>
  );
}

const Compared = ({ entries }: { entries: Entry[] }) => (
  <div className={styles.three}>
    {entries.map((entry) => (
      <div key={entry.id}>
        <Poster entry={entry} />
        <b>{entry.title}</b>
        <p><span>You <strong>{entry.my_rating}</strong></span><span>TMDB <em>{Number(entry.tmdb_rating).toFixed(1)}</em></span></p>
      </div>
    ))}
  </div>
);

function Decades({ story: { decades, total } }: { story: Story }) {
  const top = most(decades);
  const [picked, setPicked] = useState<TitledTally>(top);
  return (
    <Chapter title={`The ${top.label} lead your list`} colour={BLUE}>
      <p className={styles.say}>{num(top.count)} of your {plural(total, "title")} came out in the {top.label}.</p>
      <h3>Titles by the decade they came out</h3>
      <Columns name="Decade" items={decades} tick={(decade) => decade.label.slice(2)} onPick={setPicked}
        say={(decade) => <><strong>{num(decade.count)}</strong> title{decade.count === 1 ? "" : "s"} from the {decade.label}</>} />
      <h3>Your best from the {picked.label}</h3>
      <div className={styles.four}>
        {picked.titles.length > 0 ? picked.titles.map((entry) => <Poster key={entry.id} entry={entry} />) : <p>Nothing yet</p>}
      </div>
    </Chapter>
  );
}

const MAX_TICKS = 10;

/** A column chart read by tapping, by sliding a finger along it, or with the two buttons. */
function Columns<T extends Tally>({ name, items, tick, say, onPick }: {
  name: string;
  items: T[];
  tick: (item: T) => string;
  say: (item: T) => ReactNode;
  onPick?: (item: T) => void;
}) {
  const grow = useGrowOnSight<HTMLDivElement>();
  const highest = most(items);
  const [at, setAt] = useState(items.indexOf(highest));
  const pressedAt = useRef<number | null>(null);
  // Counted back from the newest, so the last column always has its label.
  const every = items.length > MAX_TICKS ? Math.ceil(items.length / 5) : 1;

  const pick = (index: number) => {
    const next = Math.max(0, Math.min(items.length - 1, index));
    if (next === at) return;
    setAt(next);
    onPick?.(items[next]);
  };
  const pickUnder = (event: PointerEvent | React.MouseEvent) => {
    const box = grow.current!.getBoundingClientRect();
    if (box.width > 0) pick(Math.floor(((event.clientX - box.left) / box.width) * items.length));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    pick(at + step);
  };
  const release = () => { pressedAt.current = null; };

  return (
    <>
      <div ref={grow} className={styles.columns} data-crowded={every > 1 || undefined} role="slider" tabIndex={0} aria-label={name}
        aria-valuemin={0} aria-valuemax={items.length - 1} aria-valuenow={at} aria-valuetext={`${items[at].label}, ${plural(items[at].count, "title")}`}
        onKeyDown={onKeyDown} onClick={pickUnder} onPointerDown={(event) => { pressedAt.current = event.clientX; }}
        onPointerMove={(event) => { if (pressedAt.current !== null && Math.abs(event.clientX - pressedAt.current) > 6) pickUnder(event); }}
        onPointerUp={release} onPointerCancel={release} onPointerLeave={release}>
        {items.map((item, i) => (
          <div key={item.label} data-most={item.count === highest.count || undefined} data-picked={i === at || undefined}>
            <div className={styles.plot}>
              <i style={{ height: `calc((100% - 24px) * ${item.count / highest.count})` }} />
              {item.count === highest.count && <b>{num(item.count)}</b>}
            </div>
            <small>{(items.length - 1 - i) % every === 0 && tick(item)}</small>
          </div>
        ))}
      </div>
      <div className={styles.stepper}>
        <button aria-label="Previous" disabled={at === 0} onClick={() => pick(at - 1)}>‹</button>
        <p aria-live="polite">{say(items[at])}</p>
        <button aria-label="Next" disabled={at === items.length - 1} onClick={() => pick(at + 1)}>›</button>
      </div>
    </>
  );
}
