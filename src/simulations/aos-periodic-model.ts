import type { Frame } from './aos-models';

export type Policy = 'rm' | 'dm' | 'edf';
export type Task = { name: string; cost: number; period: number; deadline: number; phase: number };
export type Job = { id: string; task: number; release: number; deadline: number; cost: number };
type PeriodicFrame = Frame & {
  running: string | null;
  ready: string[];
  missed: string[];
  remaining: Record<string, number>;
};

export function periodicTrace(tasks: Task[], policy: Policy, horizon: number) {
  const jobs = tasks.flatMap((task, row) =>
    Array.from(
      { length: Math.max(0, Math.ceil((horizon - task.phase) / task.period)) },
      (_, index) => {
        const release = task.phase + index * task.period;
        return {
          id: `${task.name}${index + 1}`,
          task: row,
          release,
          deadline: release + task.deadline,
          cost: task.cost,
        };
      },
    ),
  );
  const remaining = Object.fromEntries(jobs.map((job) => [job.id, job.cost]));
  const timeline: (string | null)[] = [];
  const frames: PeriodicFrame[] = [];
  const priority = (job: Job) =>
    policy === 'edf'
      ? job.deadline
      : policy === 'rm'
        ? tasks[job.task].period
        : tasks[job.task].deadline;

  for (let t = 0; t <= horizon; t++) {
    const previous = timeline[t - 1];
    const missed = jobs.filter((job) => job.deadline <= t && remaining[job.id] > 0);
    const freshMisses = missed.filter((job) => job.deadline === t);
    const ready = jobs
      .filter((job) => job.release <= t && remaining[job.id] > 0)
      .sort(
        (a, b) =>
          priority(a) - priority(b) ||
          Number(b.id === previous) - Number(a.id === previous) ||
          a.release - b.release ||
          a.task - b.task,
      );
    const running = t < horizon ? (ready[0]?.id ?? null) : null;
    const dispatch = running
      ? `${running} esegue in [${t}, ${t + 1}).`
      : t === horizon
        ? 'Fine della finestra osservata.'
        : 'La CPU resta inattiva.';
    frames.push({
      title: freshMisses.length ? 'Deadline mancata' : `Tempo ${t}`,
      detail: freshMisses.length
        ? `${freshMisses.map((job) => job.id).join(', ')} ha ancora lavoro residuo alla deadline. ${dispatch}`
        : dispatch,
      active: t,
      running,
      ready: ready.map((job) => job.id).filter((id) => id !== running),
      missed: [...new Set([...(frames[t - 1]?.missed ?? []), ...freshMisses.map((job) => job.id)])],
      remaining: { ...remaining },
      values: {
        CPU: running ?? '—',
        Rilasci:
          jobs
            .filter((job) => job.release === t)
            .map((job) => job.id)
            .join(', ') || '—',
      },
    });
    if (t < horizon) {
      timeline.push(running);
      if (running) remaining[running]--;
    }
  }
  return { jobs, frames, timeline };
}
