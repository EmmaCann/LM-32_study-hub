import type { Frame } from './aos-models';

export type EdfCase = 'preemption' | 'idle';
export type EdfMode = 'preemptive' | 'non-preemptive' | 'planned-idle';

export const examples = {
  preemption: [
    { id: 'J1', release: 0, cost: 3, deadline: 9 },
    { id: 'J2', release: 1, cost: 2, deadline: 4 },
    { id: 'J3', release: 2, cost: 1, deadline: 6 },
  ],
  idle: [
    { id: 'J1', release: 0, cost: 5, deadline: 10 },
    { id: 'J2', release: 2, cost: 2, deadline: 5 },
  ],
} as const;

export type EdfJob = { id: string; release: number; cost: number; deadline: number };
export type EdfFrame = Frame & {
  running: string | null;
  ready: string[];
  residual: number[];
  completion: (number | null)[];
  misses: string[];
};

export function edfTrace(example: EdfCase, mode: EdfMode) {
  const jobs: readonly EdfJob[] = examples[example];
  const residual = jobs.map((job) => job.cost);
  const completion = jobs.map((): number | null => null);
  const timeline: (string | null)[] = [];
  const frames: EdfFrame[] = [];
  let previous: number | null = null;
  const waitUntil = mode === 'planned-idle' && example === 'idle' ? jobs[1].release : 0;

  for (let time = 0; ; time++) {
    const ready = jobs
      .map((_, index) => index)
      .filter((index) => jobs[index].release <= time && residual[index] > 0)
      .sort((a, b) => jobs[a].deadline - jobs[b].deadline || a - b);
    const keepRunning: boolean =
      previous !== null && residual[previous] > 0 && mode !== 'preemptive';
    const intentional = time < waitUntil;
    const running: number | null = intentional ? null : keepRunning ? previous : (ready[0] ?? null);
    const done = residual.every((units) => units === 0);
    const misses = jobs
      .filter(
        (job, i) =>
          time >= job.deadline && (completion[i] === null || completion[i]! > job.deadline),
      )
      .map((job) => job.id);
    const preempted = previous !== null && residual[previous] > 0 && running !== previous;
    const active = running !== null ? jobs[running] : null;
    const finished = jobs.filter((_, i) => completion[i] === time).map((job) => job.id);

    let detail = intentional
      ? 'Il pianificatore conosce l’arrivo di J2 e lascia la CPU libera anche se J1 è pronto.'
      : 'La CPU resta libera perché non ci sono job pronti.';
    if (active) {
      detail = keepRunning
        ? `${active.id} conserva la CPU perché l’esecuzione non è interrompibile.`
        : `${active.id} ha la deadline assoluta più vicina tra i job pronti.`;
    }
    if (preempted && previous !== null) {
      detail += ` ${jobs[previous].id} torna in coda con ${residual[previous]} unità residue.`;
    }
    if (finished.length > 0)
      detail = `Completato: ${finished.join(', ')}. ${done ? '' : detail}`.trimEnd();

    frames.push({
      title: done ? 'Completamenti finali' : `Intervallo [${time}, ${time + 1})`,
      detail,
      active: time,
      running: active?.id ?? null,
      ready: ready.filter((index) => index !== running).map((index) => jobs[index].id),
      residual: [...residual],
      completion: [...completion],
      misses,
      values: {
        Istante: time,
        CPU: active?.id ?? 'Idle',
        'Scadenze mancate': misses.join(', ') || 'Nessuna',
      },
    });
    if (done) break;
    timeline.push(active?.id ?? null);
    if (running !== null) {
      residual[running]--;
      if (residual[running] === 0) completion[running] = time + 1;
    }
    previous = running;
  }
  return { jobs, frames, timeline };
}
