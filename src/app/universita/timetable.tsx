'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { CalendarDays, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { MacCalendar } from './mac-calendar';
import styles from './university.module.css';

const days = [
  'Lunedì',
  'Martedì',
  'Mercoledì',
  'Giovedì',
  'Venerdì',
  'Sabato',
  'Domenica',
] as const;
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const lessonSchema = z
  .object({
    id: z.string().min(1),
    course: z.string().trim().min(1).max(100),
    day: z.enum(days),
    start: time,
    end: time,
    room: z.string().trim().min(1).max(100),
  })
  .refine((lesson) => lesson.start < lesson.end);
const timetableSchema = z.array(lessonSchema);
type Lesson = z.infer<typeof lessonSchema>;

const storageKey = 'lm32-university-timetable';
const updateEvent = 'lm32-university-timetable-change';

function getSnapshot() {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) onChange();
  }
  window.addEventListener('storage', onStorage);
  window.addEventListener(updateEvent, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(updateEvent, onChange);
  };
}

function readTimetable(snapshot: string | null): Lesson[] {
  try {
    return timetableSchema.safeParse(JSON.parse(snapshot ?? '[]')).data ?? [];
  } catch {
    return [];
  }
}

export function Timetable() {
  const saved = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const lessons = readTimetable(saved);
  const [editor, setEditor] = useState<Lesson | 'new' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const selectedLesson = editor === 'new' ? null : editor;
  const courseField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editor) courseField.current?.focus();
  }, [editor]);

  function openEditor(lesson: Lesson | 'new' | null) {
    setError('');
    setMessage('');
    setEditor(lesson);
  }

  function persist(updated: Lesson[], feedback: string) {
    setError('');
    setMessage('');
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(updated));
      window.dispatchEvent(new Event(updateEvent));
      setEditor(null);
      setMessage(feedback);
    } catch {
      setError(
        'Salvataggio non riuscito. Controlla se l’app o il browser consentono di salvare dati locali.',
      );
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = lessonSchema.safeParse({
      id: selectedLesson?.id ?? crypto.randomUUID(),
      course: form.get('course'),
      day: form.get('day'),
      start: form.get('start'),
      end: form.get('end'),
      room: form.get('room'),
    });
    if (!result.success) {
      setError('Compila insegnamento e aula e scegli un orario di fine successivo all’inizio.');
      return;
    }
    const current = readTimetable(getSnapshot());
    const updated = current.filter((lesson) => lesson.id !== result.data.id);
    persist(
      [...updated, result.data],
      selectedLesson ? 'Lezione aggiornata.' : 'Lezione aggiunta.',
    );
  }

  return (
    <section className={styles.schedule} aria-labelledby="orario-universita">
      <div className={styles.scheduleHeader}>
        <div>
          <h2 id="orario-universita" className={styles.sectionTitle}>
            Orario e aule
          </h2>
          <p>Calendario del Mac e lezioni aggiunte a mano.</p>
        </div>
        <button type="button" className={styles.primary} onClick={() => openEditor('new')}>
          <Plus size={18} aria-hidden="true" /> Aggiungi lezione
        </button>
      </div>

      <MacCalendar />

      {editor && (
        <form className={styles.editor} key={selectedLesson?.id ?? 'new'} onSubmit={save}>
          <h3>{selectedLesson ? 'Modifica lezione' : 'Nuova lezione'}</h3>
          <div className={styles.fields}>
            <label>
              Insegnamento
              <input
                ref={courseField}
                name="course"
                required
                maxLength={100}
                defaultValue={selectedLesson?.course}
              />
            </label>
            <label>
              Aula
              <input name="room" required maxLength={100} defaultValue={selectedLesson?.room} />
            </label>
            <label>
              Giorno
              <select name="day" defaultValue={selectedLesson?.day ?? days[0]}>
                {days.map((day) => (
                  <option key={day}>{day}</option>
                ))}
              </select>
            </label>
            <label>
              Inizio
              <input name="start" type="time" required defaultValue={selectedLesson?.start} />
            </label>
            <label>
              Fine
              <input name="end" type="time" required defaultValue={selectedLesson?.end} />
            </label>
          </div>
          <div className={styles.actions}>
            <button type="submit" className={styles.primary}>
              Salva lezione
            </button>
            <button type="button" className={styles.secondary} onClick={() => openEditor(null)}>
              Annulla
            </button>
          </div>
        </form>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className={styles.feedback} role="status">
          {message}
        </p>
      )}

      {lessons.length ? (
        <div className={styles.week}>
          {days.map((day) => {
            const daily = lessons
              .filter((lesson) => lesson.day === day)
              .sort(
                (a, b) => a.start.localeCompare(b.start) || a.course.localeCompare(b.course, 'it'),
              );
            if (!daily.length) return null;
            return (
              <div className={styles.day} key={day}>
                <h3>{day}</h3>
                <ul>
                  {daily.map((lesson) => (
                    <li key={lesson.id} className={styles.lesson}>
                      <span className={styles.hours}>
                        <time>{lesson.start}</time>–<time>{lesson.end}</time>
                      </span>
                      <strong>{lesson.course}</strong>
                      <span className={styles.room}>
                        <MapPin size={16} aria-hidden="true" />
                        {lesson.room}
                      </span>
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          aria-label={`Modifica ${lesson.course}, ${lesson.day} alle ${lesson.start}`}
                          onClick={() => openEditor(lesson)}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Rimuovi ${lesson.course}, ${lesson.day} alle ${lesson.start}`}
                          onClick={() =>
                            persist(
                              readTimetable(getSnapshot()).filter(({ id }) => id !== lesson.id),
                              'Lezione rimossa.',
                            )
                          }
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={styles.empty}>
          <span className={styles.portalIcon}>
            <CalendarDays size={23} aria-hidden="true" />
          </span>
          <h3>Nessuna lezione aggiunta a mano</h3>
          <p>Aggiungi un insegnamento con giorno, orario e aula.</p>
        </div>
      )}
      <p className={styles.storage}>L’orario viene salvato in questa app o in questo browser.</p>
    </section>
  );
}
