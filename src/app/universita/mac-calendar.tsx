'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CalendarDays, MapPin, RefreshCw } from 'lucide-react';
import { z } from 'zod';
import styles from './university.module.css';

const calendarSchema = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    start: z.iso.datetime(),
    end: z.iso.datetime(),
    room: z.string(),
    allDay: z.boolean(),
  }),
);
type CalendarEvent = z.infer<typeof calendarSchema>[number];

const weekdayFormat = new Intl.DateTimeFormat('it-IT', { weekday: 'long' });
const monthFormat = new Intl.DateTimeFormat('it-IT', { month: 'long' });
const timeFormat = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });
const preferenceKey = 'lm32-mac-calendar-connected';

function bridge() {
  const nativeWindow = window as Window & {
    webkit?: {
      messageHandlers?: {
        studyHubCalendar?: { postMessage: (action: string) => Promise<unknown> };
      };
    };
  };
  return nativeWindow.webkit?.messageHandlers?.studyHubCalendar;
}

function readPreference() {
  try {
    return window.localStorage.getItem(preferenceKey) === '1';
  } catch {
    return false;
  }
}

function storePreference(connected: boolean) {
  try {
    if (connected) window.localStorage.setItem(preferenceKey, '1');
    else window.localStorage.removeItem(preferenceKey);
  } catch {
    // The connection stays available for this page when local storage is unavailable.
  }
}

function AgendaDays({ events }: { events: CalendarEvent[] }) {
  const grouped = new Map<string, CalendarEvent[]>();
  const ordered = [...events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  for (const event of ordered) {
    const key = new Date(event.start).toDateString();
    const daily = grouped.get(key);
    if (daily) daily.push(event);
    else grouped.set(key, [event]);
  }

  return (
    <ol className={styles.agendaDays} aria-label="Lezioni per giorno">
      {Array.from(grouped, ([key, daily]) => {
        const date = new Date(daily[0].start);
        return (
          <li className={styles.agendaDay} key={key}>
            <h3 className={styles.agendaDate}>
              <span className={styles.agendaDayNumber}>{date.getDate()}</span>
              <span className={styles.agendaDayLabel}>
                <strong>{weekdayFormat.format(date)}</strong>
                <span>{monthFormat.format(date)}</span>
              </span>
            </h3>
            <ul className={styles.calendarEvents}>
              {daily.map((event) => (
                <li key={event.id}>
                  <span className={styles.calendarTime}>
                    {event.allDay ? (
                      'Tutto il giorno'
                    ) : (
                      <>
                        <time dateTime={event.start}>
                          {timeFormat.format(new Date(event.start))}
                        </time>
                        <span aria-hidden="true">–</span>
                        <time dateTime={event.end}>{timeFormat.format(new Date(event.end))}</time>
                      </>
                    )}
                  </span>
                  <div className={styles.calendarEventCopy}>
                    <strong>{event.title}</strong>
                    {event.room && (
                      <span>
                        <MapPin size={14} aria-hidden="true" />
                        {event.room}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}

export function MacCalendar() {
  const supported = useSyncExternalStore(
    () => () => {},
    () => Boolean(bridge()),
    () => false,
  );
  const [agenda, setAgenda] = useState<CalendarEvent[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(0);
  const connected = useRef(false);
  const invalidateRequest = useCallback(() => {
    request.current++;
  }, []);

  const refresh = useCallback(async (action: 'connect' | 'read') => {
    const handler = bridge();
    if (!handler) return;
    const current = ++request.current;
    try {
      const data = await handler.postMessage(action);
      if (current !== request.current) return;
      setAgenda(calendarSchema.parse(data));
      setError('');
      connected.current = true;
      storePreference(true);
    } catch (problem) {
      if (current !== request.current) return;
      setAgenda(null);
      const message = problem instanceof Error ? problem.message : String(problem);
      setError(message || 'Impossibile leggere il calendario.');
    } finally {
      if (current === request.current) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!supported) return;
    connected.current = readPreference();
    function update() {
      if (connected.current && !document.hidden) void refresh('read');
    }
    update();
    document.addEventListener('visibilitychange', update);
    window.addEventListener('studyhub-calendar-change', update);
    return () => {
      invalidateRequest();
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('studyhub-calendar-change', update);
    };
  }, [supported, refresh, invalidateRequest]);

  return (
    <div className={styles.calendar}>
      <div className={styles.calendarHeader}>
        <span className={styles.calendarIcon}>
          <CalendarDays size={21} aria-hidden="true" />
        </span>
        <div>
          <strong>Lezioni università</strong>
          <p>{agenda ? 'Prossimi 7 giorni' : 'Calendario del Mac'}</p>
        </div>
        {supported && (
          <button
            type="button"
            className={styles.secondary}
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void refresh(agenda ? 'read' : 'connect');
            }}
          >
            {agenda && <RefreshCw size={15} aria-hidden="true" />}
            {busy ? 'Caricamento…' : agenda ? 'Aggiorna' : 'Collega calendario'}
          </button>
        )}
      </div>
      {!supported && (
        <p className={styles.calendarMessage}>
          Per collegare Calendario, usa l’app Mac aggiornata.
        </p>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {agenda &&
        (agenda.length ? (
          <AgendaDays events={agenda} />
        ) : (
          <p className={styles.calendarMessage}>Nessun appuntamento nei prossimi 7 giorni.</p>
        ))}
      {agenda && (
        <button
          type="button"
          className={styles.disconnect}
          onClick={() => {
            invalidateRequest();
            connected.current = false;
            storePreference(false);
            setBusy(false);
            setError('');
            setAgenda(null);
          }}
        >
          Scollega calendario
        </button>
      )}
    </div>
  );
}
