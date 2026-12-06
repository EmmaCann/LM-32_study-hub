import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { StudyStorageNotice } from '@/components/study-roadmap';
import curriculum from '@/content/curriculum.json';
import { getTopics } from '@/lib/content';
import { studyTrackId } from '@/lib/study-schema';
import 'katex/dist/katex.min.css';
import './globals.css';
import './study.css';
import './cpp/playground/playground.css';
import '../simulations/aos-visual.css';
import '../simulations/algoritmi-sorting.css';
import './desk.css';

const realtimeLessons = curriculum.lessons.filter((lesson) => studyTrackId(lesson) === 'realtime');
const realtimeTopicIds = new Set(realtimeLessons.flatMap((lesson) => lesson.topicIds));
const realtimePaths = [
  ...realtimeLessons.map((lesson) => `/percorso/${lesson.id}`),
  ...getTopics()
    .filter(({ manifest }) => realtimeTopicIds.has(manifest.id))
    .map(({ manifest }) => `/${manifest.subject}/${manifest.chapter.id}`),
];

export const metadata: Metadata = {
  title: { default: 'LM·32 Study Hub', template: '%s · LM·32' },
  description:
    'Uno spazio personale per appunti, simulazioni ed esercizi di Ingegneria Informatica.',
  icons: {
    icon: '/study-hub-icon.png',
    apple: '/study-hub-icon.png',
  },
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var t;try{t=localStorage.getItem('lm32-theme')}catch(e){}document.documentElement.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})()`,
          }}
        />
      </head>
      <body>
        <Shell realtimePaths={realtimePaths}>
          <StudyStorageNotice />
          {children}
        </Shell>
      </body>
    </html>
  );
}
