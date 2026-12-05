import type { Metadata } from 'next';
import { BookOpen, GraduationCap } from 'lucide-react';
import { Timetable } from './timetable';
import styles from './university.module.css';

export const metadata: Metadata = { title: 'Università' };

const portals: {
  label: string;
  description: string;
  Icon: typeof BookOpen;
  href: string | null;
}[] = [
  {
    label: 'Portale studenti',
    description: 'Carriera, iscrizioni e servizi di ateneo.',
    Icon: GraduationCap,
    href: null,
  },
  {
    label: 'Studium',
    description: 'Materiali e avvisi degli insegnamenti.',
    Icon: BookOpen,
    href: null,
  },
];

export default function UniversityPage() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div>
          <h1>Università</h1>
          <p>Portali di ateneo, orario delle lezioni e aule.</p>
        </div>
        <GraduationCap className={styles.heroIcon} aria-hidden="true" size={76} strokeWidth={1.2} />
      </header>

      <section aria-labelledby="portali-universita">
        <h2 id="portali-universita" className={styles.sectionTitle}>
          Collegamenti rapidi
        </h2>
        <ul className={styles.portals}>
          {portals.map(({ label, description, Icon, href }) => {
            const content = (
              <>
                <span className={styles.portalIcon}>
                  <Icon size={22} aria-hidden="true" />
                </span>
                <span className={styles.portalCopy}>
                  <strong>{label}</strong>
                  <span>{description}</span>
                </span>
              </>
            );
            return (
              <li key={label}>
                {href ? (
                  <a
                    className={styles.portal}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {content}
                  </a>
                ) : (
                  <div className={styles.portal}>
                    {content}
                    <small className={styles.pending}>Link in attesa</small>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <Timetable />
    </div>
  );
}
