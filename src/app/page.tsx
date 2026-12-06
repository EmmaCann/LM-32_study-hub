import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, GraduationCap, Library } from 'lucide-react';
import { Timetable } from './universita/timetable';
import styles from './universita/university.module.css';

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
          <p>Il tuo punto di partenza per studiare e organizzare le lezioni.</p>
          <nav className={styles.heroActions} aria-label="Accedi allo studio">
            <Link href="/studio" className={styles.primary}>
              <BookOpen size={18} aria-hidden="true" /> Il mio studio
            </Link>
            <Link href="/percorso" className={styles.secondary}>
              <Library size={18} aria-hidden="true" /> Le lezioni
            </Link>
          </nav>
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
