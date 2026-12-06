import { CourseOverview, StudyPortal } from '@/components/study-portal';
import { getCurriculum } from '@/lib/study-content';
import { studyTrackId, studyTrackPath } from '@/lib/study-schema';
import { StudyRoadmap } from '@/components/study-roadmap';
import { TheorySimulation } from '@/components/theory-simulation';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Download, FileText, Library, Play, PenLine } from 'lucide-react';
import { getTopics, subjects, headings, searchEntries } from '@/lib/content';
import { topicPath, assetPath, cppExercisePath } from '@/lib/schema';
import { CppNavigation } from '@/components/cpp-navigation';
import { EmptyState, PageHeading, TopicList } from '@/components/catalog';
import { Notes } from '@/components/markdown';
import { ExerciseCard } from '@/components/exercise';
import { SimulationPlayer } from '@/simulations/registry';
import { SearchBox } from '@/components/search';
export const dynamicParams = false;
export function generateStaticParams() {
  const topics = getTopics();
  return [
    ...['materie', 'argomenti', 'simulazioni', 'esercizi', 'ricerca'].map((s) => ({
      segments: [s],
    })),
    ...subjects.map((s) => ({ segments: [s.id] })),
    ...Array.from(new Set(topics.map((t) => `${t.manifest.subject}/${t.manifest.chapter.id}`))).map(
      (s) => ({ segments: s.split('/') }),
    ),
    ...topics.map((t) => ({ segments: topicPath(t.manifest).slice(1).split('/') })),
  ];
}
export async function generateMetadata({ params }: { params: Promise<{ segments: string[] }> }) {
  const { segments } = await params;
  const topic = getTopics().find((t) => topicPath(t.manifest) === '/' + segments.join('/'));
  return {
    title:
      topic?.manifest.title ??
      subjects.find((s) => s.id === segments[0])?.short ??
      segments[0].charAt(0).toUpperCase() + segments[0].slice(1),
  };
}
export default async function Page({ params }: { params: Promise<{ segments: string[] }> }) {
  const { segments } = await params,
    topics = getTopics(),
    [first, chapter] = segments;
  if (segments.length === 1) {
    if (first === 'materie') return <StudyPortal lessons={getCurriculum()} />;
    if (first === 'argomenti')
      return (
        <>
          <PageHeading
            eyebrow="ESPLORA LA RACCOLTA"
            title="Tutti gli argomenti"
            description="Appunti e percorsi di lettura, organizzati per capitolo."
          />
          {topics.length ? (
            <TopicList topics={topics} />
          ) : (
            <EmptyState
              icon={<FileText size={22} />}
              title="Gli appunti arriveranno qui"
              description="La raccolta si popolerà con gli argomenti approvati, ordinati per materia e capitolo."
              actionHref="/materie"
              actionLabel="Esplora le materie"
            />
          )}
        </>
      );
    if (first === 'ricerca')
      return (
        <>
          <PageHeading
            eyebrow="TROVA UN COLLEGAMENTO"
            title="Cosa vuoi approfondire?"
            description="Una ricerca in tutto il tuo spazio di studio."
          />
          <SearchBox
            entries={searchEntries()}
            lessons={getCurriculum().map((l) => ({
              id: l.id,
              title: l.title,
              subject: l.subject,
              description: l.description,
              documentId: l.document?.id,
            }))}
          />
        </>
      );
    if (first === 'simulazioni' || first === 'esercizi') {
      const simulation = first === 'simulazioni';
      const resources = topics.flatMap((t) =>
        (simulation ? t.simulations : t.exercises).map((resource) => ({ topic: t, resource })),
      );
      return (
        <>
          <PageHeading
            eyebrow={simulation ? 'IMPARA SPERIMENTANDO' : 'DALLA TEORIA ALLA PRATICA'}
            title={simulation ? 'Simulazioni interattive' : 'Esercizi'}
            description={
              simulation
                ? 'Osserva i passaggi. Fermati, torna indietro e ricomincia.'
                : 'Prova da sola, poi scopri suggerimenti e soluzioni.'
            }
          />
          {resources.length ? (
            <div className="resource-grid">
              {resources.map(({ topic, resource }) => (
                <Link
                  className="panel resource-card"
                  href={`${topicPath(topic.manifest)}#${resource.id}`}
                  key={`${topic.manifest.id}-${resource.id}`}
                >
                  {simulation ? <Play /> : <PenLine />}
                  <span className="eyebrow">
                    {subjects.find((s) => s.id === topic.manifest.subject)?.short}
                  </span>
                  <h2>{resource.title}</h2>
                  <p>{'description' in resource ? resource.description : resource.prompt}</p>
                  <span className="text-link">
                    {simulation ? 'Apri simulazione' : 'Prova l’esercizio'} <ArrowRight size={17} />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={simulation ? <Play size={22} /> : <PenLine size={22} />}
              title={simulation ? 'Nessuna simulazione per ora' : 'Nessun esercizio per ora'}
              description={
                simulation
                  ? 'Le simulazioni appariranno qui collegate ai rispettivi appunti.'
                  : 'Gli esercizi appariranno qui insieme alle spiegazioni e alle soluzioni.'
              }
              actionHref="/materie"
              actionLabel="Vai alle materie"
            />
          )}
        </>
      );
    }
  }
  const subject = subjects.find((s) => s.id === first);
  if (!subject) notFound();
  if (segments.length === 1)
    return (
      <CourseOverview
        trackId={first}
        lessons={getCurriculum().filter((l) => studyTrackId(l) === first)}
      />
    );
  const subjectTopics = topics.filter((t) => t.manifest.subject === first);
  const realtimeTopicIds = new Set(
    first === 'aos'
      ? getCurriculum()
          .filter((l) => studyTrackId(l) === 'realtime')
          .flatMap((l) => l.topicIds)
      : [],
  );
  const isRealtime = subjectTopics.some(
    ({ manifest }) => manifest.chapter.id === chapter && realtimeTopicIds.has(manifest.id),
  );
  const trackPath = studyTrackPath(isRealtime ? 'realtime' : first);
  const trackLabel = isRealtime ? 'Real-time' : subject.short;
  if (segments.length <= 2) {
    const filtered = chapter
      ? subjectTopics.filter((t) => t.manifest.chapter.id === chapter)
      : subjectTopics;
    if (chapter && !filtered.length) notFound();
    const chapters = Array.from(
      new Map(filtered.map((t) => [t.manifest.chapter.id, t.manifest.chapter])).values(),
    );
    return (
      <>
        <nav className="breadcrumbs" aria-label="Percorso">
          <Link href="/materie">Materie</Link>
          <span>/</span>
          {chapter ? <Link href={trackPath}>{trackLabel}</Link> : <span>{trackLabel}</span>}
          {chapter && (
            <>
              <span>/</span>
              <span>{filtered[0].manifest.chapter.title}</span>
            </>
          )}
        </nav>
        <PageHeading
          eyebrow={chapter ? subject.title : 'IL TUO PERCORSO DI STUDIO'}
          title={chapter ? filtered[0].manifest.chapter.title : subject.short}
          description={subject.description}
        />
        {subject.id === 'cpp' && <CppNavigation />}
        {!chapter && (
          <>
            <StudyRoadmap
              lessons={getCurriculum().filter((l) => l.subject === subject.id)}
              subjectTitle={subject.short}
            />
            {subject.id === 'aos' && (
              <Link className="button primary" href="/aos/playground">
                Esercitazioni di codice C
              </Link>
            )}
            <h2 className="study-existing-heading">Raccolta dei laboratori per argomento</h2>
          </>
        )}
        {!filtered.length ? (
          <EmptyState
            icon={<Library size={22} />}
            title="Questo spazio è pronto per i tuoi appunti"
            description="I capitoli verranno aggiunti a partire dai materiali del corso, dopo la revisione."
            actionHref="/materie"
            actionLabel="Torna alle materie"
          />
        ) : (
          chapters.map((c) => (
            <section key={c.id}>
              <div className="section-heading">
                <h2>{c.title}</h2>
                {!chapter && (
                  <Link href={`/${first}/${c.id}`}>
                    Apri capitolo <ArrowRight size={16} />
                  </Link>
                )}
              </div>
              <TopicList topics={filtered.filter((t) => t.manifest.chapter.id === c.id)} />
            </section>
          ))
        )}
      </>
    );
  }
  const topic = topics.find((t) => topicPath(t.manifest) === '/' + segments.join('/'));
  if (!topic) notFound();
  const trackTopics = subjectTopics.filter(
    ({ manifest }) => realtimeTopicIds.has(manifest.id) === isRealtime,
  );
  const m = topic.manifest,
    index = trackTopics.findIndex((t) => t.manifest.id === m.id),
    previous = trackTopics[index - 1],
    next = trackTopics[index + 1];
  return (
    <>
      <nav className="breadcrumbs" aria-label="Percorso">
        <Link href={trackPath}>{trackLabel}</Link>
        <span>/</span>
        <Link href={`/${first}/${chapter}`}>{m.chapter.title}</Link>
        <span>/</span>
        <span>{m.title}</span>
      </nav>
      <div className="article-layout">
        <article>
          <div className="article-header">
            <div className="eyebrow">{trackLabel}</div>
            <h1>{m.title}</h1>
            <p className="lead">{m.description}</p>
            <div className="article-meta">
              <span>
                Aggiornato il {new Date(m.updated).toLocaleDateString('it-IT', { timeZone: 'UTC' })}
              </span>
              <span>Revisione {m.revision}</span>
              {m.pdf && (
                <a
                  className="button secondary"
                  href={assetPath(m, m.pdf)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download size={17} />
                  Apri PDF
                </a>
              )}
            </div>
          </div>
          <Notes content={topic.content} manifest={m} />
          {topic.simulations.map((s) => {
            const lesson = getCurriculum().find((l) =>
              l.theory.some((r) => r.topicId === m.id && r.simulationId === s.id),
            );
            const ref = lesson?.theory.find((r) => r.topicId === m.id && r.simulationId === s.id);
            return lesson?.document && ref ? (
              <TheorySimulation
                key={s.id}
                reference={{
                  document: lesson.document,
                  page: ref.page,
                  section: ref.section,
                  lessonId: lesson.id,
                  key: `${m.id}/${s.id}`,
                }}
              >
                <SimulationPlayer simulation={s} />
              </TheorySimulation>
            ) : (
              <SimulationPlayer key={s.id} simulation={s} />
            );
          })}
          {topic.exercises.map((e) => (
            <ExerciseCard
              key={e.id}
              exercise={e}
              playgroundHref={e.type === 'cpp' ? cppExercisePath(m, e.id) : undefined}
              download={e.download ? assetPath(m, e.download) : undefined}
            />
          ))}
          <details className="sources">
            <summary>Fonti e revisione</summary>
            <p>Revisione: {m.review.reviewer}. </p>
            <ul>
              {m.review.sources.map((s) => (
                <li key={s}>
                  {s.startsWith('https://') ? (
                    <a href={s} rel="noreferrer">
                      {s}
                    </a>
                  ) : (
                    s
                  )}
                </li>
              ))}
            </ul>
          </details>
          <nav className="article-nav" aria-label="Argomenti adiacenti">
            {previous ? (
              <Link href={topicPath(previous.manifest)}>
                <ArrowLeft size={18} />
                <span>
                  <small>PRECEDENTE</small>
                  {previous.manifest.title}
                </span>
              </Link>
            ) : (
              <Link href={`/${first}`}>
                <ArrowLeft size={18} />
                Torna alla materia
              </Link>
            )}
            {next && (
              <Link href={topicPath(next.manifest)}>
                <span>
                  <small>SUCCESSIVO</small>
                  {next.manifest.title}
                </span>
                <ArrowRight size={18} />
              </Link>
            )}
          </nav>
        </article>
        <aside className="toc">
          <span className="eyebrow">IN QUESTA PAGINA</span>
          <nav aria-label="Indice dell’argomento">
            {headings(topic.content).map((h) => (
              <a key={h.id} href={`#${h.id}`}>
                {h.title}
              </a>
            ))}
            {topic.simulations.map((s) => (
              <a key={s.id} href={`#${s.id}`}>
                <Play size={14} />
                {s.title}
              </a>
            ))}
            {topic.exercises.map((e) => (
              <a key={e.id} href={`#${e.id}`}>
                <PenLine size={14} />
                {e.title}
              </a>
            ))}
          </nav>
          <div className="toc-note">
            Prenditi il tempo di capire.
            <br />
            Puoi tornare a ogni passaggio.
          </div>
        </aside>
      </div>
    </>
  );
}
