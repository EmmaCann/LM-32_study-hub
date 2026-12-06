'use client';
import { CourseMap } from './course-map';
import { CppNavigation } from './cpp-navigation';
import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Check,
  Code2,
  Cpu,
  GitBranch,
  Layers3,
  MoveUpRight,
  Play,
  Route,
  Search,
  Timer,
} from 'lucide-react';
import {
  lessonStatus,
  recommendedLesson,
  studyTrackId,
  studyTrackPath,
  type StudyLesson,
} from '@/lib/study-schema';
import { useStudyProgress } from '@/lib/study-store';
import subjects from '@/content/subjects.json';
const tracks = subjects.flatMap((subject) =>
  subject.id === 'aos' ? [subject, { id: 'realtime', short: 'Real-time' }] : [subject],
);
const icons = { aos: Cpu, realtime: Timer, algoritmi: GitBranch, cpp: Code2, ottimizzazione: Route };
const summaries = {
  aos: 'Dal processore al kernel. Guarda cosa succede, poi mettilo alla prova.',
  realtime: 'Scheduling, deadline e garanzie temporali. Confronta le politiche sulle timeline.',
  algoritmi: 'Rendi visibile il ragionamento. Esplora strutture, costi e dipendenze.',
  cpp: 'Dai concetti al codice. Scrivi, compila e verifica il tuo programma.',
  ottimizzazione: 'Modelli, metodi e scelte. Il prossimo percorso da costruire.',
};
function CourseCard({
  subject,
  lessons,
  index,
}: {
  subject: (typeof tracks)[number];
  lessons: StudyLesson[];
  index: number;
}) {
  const { progress } = useStudyProgress();
  const Icon = icons[subject.id as keyof typeof icons] ?? BookOpen;
  const ready = lessons.filter((l) => l.availability === 'ready');
  const complete = ready.filter((l) => lessonStatus(l, progress) === 'Completata').length;
  return (
    <Link href={studyTrackPath(subject.id)} className={`portal-course course-${subject.id}`}>
      <div className="portal-course-top">
        <span className="portal-course-icon">
          <Icon size={25} strokeWidth={1.5} />
        </span>
        <span className="portal-course-number">0{index + 1}</span>
        <MoveUpRight size={19} />
      </div>
      <div className="portal-course-art" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} style={{ '--i': i } as React.CSSProperties} />
        ))}
        <span>
          {subject.id === 'cpp'
            ? 'C++'
            : subject.id === 'aos'
              ? 'OS'
              : subject.id === 'realtime'
                ? 'RT'
                : subject.id === 'algoritmi'
                  ? 'ƒ(n)'
                  : '∇'}
        </span>
      </div>
      <span className="portal-overline">
        {subject.id === 'cpp'
          ? 'SCRIVI E SPERIMENTA'
          : subject.id === 'aos'
            ? 'ESPLORA IL SISTEMA'
            : subject.id === 'realtime'
              ? 'SEGUI LE DEADLINE'
              : subject.id === 'algoritmi'
                ? 'SEGUI IL RAGIONAMENTO'
                : 'COSTRUISCI IL MODELLO'}
      </span>
      <h2>{subject.short}</h2>
      <p>{summaries[subject.id as keyof typeof summaries]}</p>
      <div className="portal-course-bottom">
        <div>
          <span>
            {ready.length
              ? `${complete} / ${ready.length} lezioni completate`
              : 'Percorso in preparazione'}
          </span>
          <div className="portal-meter">
            <i style={{ width: `${ready.length ? (complete / ready.length) * 100 : 0}%` }} />
          </div>
        </div>
        <span className="portal-course-go">
          <ArrowRight size={18} />
        </span>
      </div>
    </Link>
  );
}
export function StudyPortal({ lessons }: { lessons: StudyLesson[] }) {
  const { progress } = useStudyProgress();
  const next = recommendedLesson(lessons, progress);
  return (
    <div className="study-portal">
      <h1 className="portal-heading">Il mio studio</h1>
      <section className="portal-resume">
        <div className="portal-resume-art" aria-hidden="true">
          <div className="portal-orbit one" />
          <div className="portal-orbit two" />
          <div className="portal-orbit three" />
          <span>
            <Layers3 size={48} strokeWidth={1} />
          </span>
          <i className="portal-orbit-point a" />
          <i className="portal-orbit-point b" />
        </div>
        <div className="portal-resume-copy">
          <span className="portal-overline">
            {progress.lastLesson ? 'RIPRENDI IL FILO' : 'IL PRIMO PASSO'} <span>↗</span>
          </span>
          <h2>{next?.title ?? 'Il percorso è tuo.'}</h2>
          <p>
            {next?.description ?? 'Esplora le materie e torna sulle idee che vuoi approfondire.'}
          </p>
          <Link className="portal-primary" href={next ? `/percorso/${next.id}` : '/percorso'}>
            {progress.lastLesson === next?.id ? 'Continua a studiare' : 'Entra nella lezione'}
            <ArrowRight size={18} />
          </Link>
        </div>
        <div className="portal-study-sequence">
          <span>
            <BookOpen size={17} />
            <b>01</b> Leggi la teoria
          </span>
          <span>
            <Play size={17} />
            <b>02</b> Esplora il meccanismo
          </span>
          <span>
            <Check size={17} />
            <b>03</b> Verifica le idee
          </span>
        </div>
      </section>
      <div className="portal-section-label">
        <div>
          <span className="portal-overline">SCEGLI UNA DIREZIONE</span>
          <h2>Le tue materie</h2>
        </div>
        <Link href="/percorso">
          Il percorso completo <ArrowDownRight size={17} />
        </Link>
      </div>
      <div className="portal-courses">
        {tracks.map((s, i) => (
          <CourseCard
            key={s.id}
            subject={s}
            index={i}
            lessons={lessons.filter((l) => studyTrackId(l) === s.id)}
          />
        ))}
      </div>
      <Link className="portal-search-callout" href="/ricerca">
        <span className="portal-search-icon">
          <Search size={24} />
        </span>
        <div>
          <h3>Hai un concetto in mente?</h3>
          <p>Cerca negli appunti, nelle lezioni e nei laboratori. Ti portiamo al punto giusto.</p>
        </div>
        <ArrowRight size={23} />
      </Link>
    </div>
  );
}
export function CourseOverview({
  lessons,
  trackId,
  embedded = false,
}: {
  lessons: StudyLesson[];
  trackId: string;
  embedded?: boolean;
}) {
  const { progress } = useStudyProgress();
  const subject = tracks.find((s) => s.id === trackId)!;
  const Heading = embedded ? 'h2' : 'h1';
  const Icon = icons[trackId as keyof typeof icons] ?? BookOpen;
  const next = recommendedLesson(lessons, progress);
  const ready = lessons.filter((l) => l.availability === 'ready');
  const complete = ready.filter((l) => lessonStatus(l, progress) === 'Completata').length;
  return (
    <div className={`course-overview course-${trackId}`}>
      <header className="course-cover">
        <span className="course-cover-symbol" aria-hidden="true">
          <Icon size={130} strokeWidth={0.7} />
        </span>
        <Link className="course-back" href="/studio">
          ← Il mio studio
        </Link>
        <span className="portal-overline">
          IL PERCORSO · {String(ready.length).padStart(2, '0')} LEZIONI
        </span>
        <Heading>{subject.short}</Heading>
        <p>{summaries[trackId as keyof typeof summaries]}</p>
        {next && (
          <Link className="portal-primary" href={`/percorso/${next.id}`}>
            Continua il percorso <ArrowRight size={17} />
          </Link>
        )}
        <div className="course-cover-progress">
          <span>
            {complete} di {ready.length} completate
          </span>
          <div className="portal-meter">
            <i style={{ width: `${ready.length ? (complete / ready.length) * 100 : 0}%` }} />
          </div>
        </div>
      </header>
      {trackId === 'cpp' && <CppNavigation />}
      <div className="portal-section-label">
        <div>
          <span className="portal-overline">LA STRADA, UN PASSO ALLA VOLTA</span>
          <h2>Il programma di studio</h2>
        </div>
        <span className="course-free-access">Ordine consigliato · accesso libero</span>
      </div>
      <CourseMap lessons={lessons} />
    </div>
  );
}
export function AllCourses({ lessons }: { lessons: StudyLesson[] }) {
  const [subject, setSubject] = useState('aos');
  return (
    <>
      <div className="portal-section-label">
        <div>
          <span className="portal-overline">LA MAPPA COMPLETA</span>
          <h1>Il tuo percorso</h1>
        </div>
        <Link href="/studio">
          Il mio studio <ArrowRight size={16} />
        </Link>
      </div>
      <div className="portal-subject-tabs" role="group" aria-label="Scegli materia">
        {tracks.map((s) => (
          <button
            key={s.id}
            className={subject === s.id ? 'is-active' : ''}
            aria-pressed={subject === s.id}
            onClick={() => setSubject(s.id)}
          >
            {s.short}
          </button>
        ))}
      </div>
      <CourseOverview
        key={subject}
        trackId={subject}
        embedded
        lessons={lessons.filter((l) => studyTrackId(l) === subject)}
      />
    </>
  );
}
