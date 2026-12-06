import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, Library } from 'lucide-react';
import { Timetable } from './universita/timetable';
import styles from './universita/university.module.css';

export const metadata: Metadata = { title: 'Università' };

const portals = [
  {
    label: 'Portale studenti',
    description: 'Carriera, iscrizioni e servizi di ateneo.',
    image: '/universita/portale-studenti.png',
    href: 'https://studenti.smartedu.unict.it/Login?ReturnUrl=%2f',
  },
  {
    label: 'Studium',
    description: 'Materiali e avvisi degli insegnamenti.',
    image: '/universita/studium.png',
    href: 'https://elearning.unict.it/login/index.php?loginredirect=1',
  },
];

export default function UniversityPage() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div>
          <p className={styles.institution}>Università di Catania</p>
          <h1>Università</h1>
          <p>Apri i portali, consulta l’orario e riprendi lo studio.</p>
        </div>
        <nav className={styles.heroActions} aria-label="Accedi allo studio">
          <Link href="/studio" className={styles.primary}>
            <BookOpen size={18} aria-hidden="true" /> Il mio studio
          </Link>
          <Link href="/percorso" className={styles.secondary}>
            <Library size={18} aria-hidden="true" /> Le lezioni
          </Link>
        </nav>
      </header>

      <section className={styles.links} aria-labelledby="portali-universita">
        <h2 id="portali-universita" className={styles.sectionTitle}>
          Collegamenti rapidi
        </h2>
        <ul className={styles.portals}>
          {portals.map(({ label, description, image, href }) => (
            <li key={label}>
              <a className={styles.portal} href={href} target="_blank" rel="noopener noreferrer">
                <span className={styles.portalLogo}>
                  <Image src={image} alt="" width={36} height={36} unoptimized />
                </span>
                <span className={styles.portalCopy}>
                  <strong>{label}</strong>
                  <span>{description}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <Timetable />
    </div>
  );
}
