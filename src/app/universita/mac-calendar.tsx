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

const dayFormat = new Intl.DateTimeFormat('it-IT', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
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
        <CalendarDays size={21} aria-hidden="true" />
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
        <p className={styles.calendarMessage}>Per collegare Calendario, usa l’app Mac aggiornata.</p>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {agenda &&
        (agenda.length ? (
          <ul className={styles.calendarEvents}>
            {agenda.map((event) => (
              <li key={event.id}>
                <span className={styles.calendarDate}>
                  {dayFormat.format(new Date(event.start))}
                </span>
                <div>
                  <strong>{event.title}</strong>
                  <span>
                    {event.allDay
                      ? 'Tutto il giorno'
                      : `${timeFormat.format(new Date(event.start))}–${timeFormat.format(new Date(event.end))}`}
                  </span>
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
