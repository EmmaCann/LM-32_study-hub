'use client';

import { useMemo, useState } from 'react';
import {
  MovingToken,
  NodeBox,
  Scene,
  VisualPlayer,
  Wire,
  useLabTransport,
} from './aos-visual-player';
import { periodicTrace, type Policy, type Task } from './aos-periodic-model';

const cases: Record<'implicit' | 'constrained', Task[]> = {
  implicit: [
    { name: 'A', cost: 2, period: 4, deadline: 4, phase: 0 },
    { name: 'B', cost: 3, period: 6, deadline: 6, phase: 0 },
  ],
  constrained: [
    { name: 'A', cost: 2, period: 5, deadline: 5, phase: 0 },
    { name: 'B', cost: 2, period: 8, deadline: 3, phase: 0 },
  ],
};
const horizon = 12;
const colors = ['#81d6ed', '#f4c985'];

export function AosPeriodicLab({ id, title }: { id: string; title: string }) {
  const [example, setExample] = useState<keyof typeof cases>('implicit');
  const [policy, setPolicy] = useState<Policy>('rm');
  const [phase, setPhase] = useState(0);
  const [step, setStep] = useState(0);
  const tasks = useMemo(
    () => cases[example].map((task, row) => ({ ...task, phase: row ? 0 : phase })),
    [example, phase],
  );
  const { jobs, frames, timeline } = useMemo(
    () => periodicTrace(tasks, policy, horizon),
    [tasks, policy],
  );
  const transport = useLabTransport(frames.length, step, setStep);
  const frame = frames[step];
  const x = (t: number) => 144 + t * 57;
  const reset = () => {
    transport.stop();
    setStep(0);
  };
  return (
    <VisualPlayer
      id={id}
      title={title}
      design="architecture"
      subjectLabel="AOS / REAL-TIME"
      frame={frame}
      step={step}
      count={frames.length}
      onStep={setStep}
      transport={transport}
      options={
        <>
          <label>
            Task set
            <select
              value={example}
              onChange={(event) => {
                reset();
                setExample(event.target.value as keyof typeof cases);
                setPhase(0);
              }}
            >
              <option value="implicit">Deadline implicite</option>
              <option value="constrained">Deadline vincolate</option>
            </select>
          </label>
          <label>
            Politica
            <select
              value={policy}
              onChange={(event) => {
                reset();
                setPolicy(event.target.value as Policy);
              }}
            >
              <option value="rm">Rate Monotonic</option>
              <option value="dm">Deadline Monotonic</option>
              <option value="edf">Earliest Deadline First</option>
            </select>
          </label>
          <label>
            Primo rilascio di A
            <select
              value={phase}
              onChange={(event) => {
                reset();
                setPhase(Number(event.target.value));
              }}
            >
              <option value={0}>t = 0</option>
              <option value={1}>t = 1</option>
            </select>
          </label>
        </>
      }
      scene={
        <Scene height={365} title="Job tra rilasci, coda pronta, CPU e completamenti con timeline">
          <NodeBox x={22} y={28} w={180} h={97} title="Rilasci futuri" />
          <NodeBox x={248} y={28} w={229} h={97} title="Pronti" active={frame.ready.length > 0} />
          <NodeBox
            x={527}
            y={28}
            w={136}
            h={97}
            shape="chip"
            title="CPU"
            active={frame.running !== null}
          />
          <NodeBox x={714} y={28} w={163} h={97} title="Completati" />
          <Wire d="M202 81H248" />
          <Wire d="M477 81H527" active={frame.running !== null} />
          <Wire d="M663 81H714" />
          <Wire d="M594 125V146H359V125" tone="amber" label="preemption" x={475} y={167} />
          {jobs.map((job, index) => {
            const ready = frame.ready.indexOf(job.id);
            const location =
              frame.remaining[job.id] === 0
                ? 735 + 28 * index
                : frame.running === job.id
                  ? 593
                  : ready !== -1
                    ? 276 + 49 * ready
                    : 48 + 28 * index;
            return (
              <MovingToken
                key={job.id}
                label={job.id}
                x={location}
                y={job.release > step || frame.remaining[job.id] === 0 ? 87 + 27 * (index % 2) : 90}
                shape="chip"
                small
                tone={frame.missed.includes(job.id) ? 'red' : job.task === 0 ? 'cyan' : 'amber'}
              />
            );
          })}
          <text x="24" y="200" className="scene-title">
            Tempo CPU
          </text>
          {frames.map((_, t) => (
            <g key={t}>
              <path d={`M${x(t)} 218V331`} stroke="#476784" />
              <text x={x(t)} y="351" textAnchor="middle" className="scene-small">
                {t}
              </text>
            </g>
          ))}
          {tasks.map((task, row) => {
            const y = 243 + row * 64;
            return (
              <g key={task.name}>
                <text x="24" y={y + 6} className="scene-title">
                  {task.name}
                </text>
                <text
                  x="24"
                  y={y + 24}
                  className="scene-small"
                >{`C ${task.cost} · T ${task.period} · D ${task.deadline}`}</text>
                {timeline
                  .slice(0, step)
                  .map((jobId, t) =>
                    jobId?.startsWith(task.name) ? (
                      <rect
                        key={t}
                        x={x(t) + 1}
                        y={y - 12}
                        width="55"
                        height="27"
                        rx="4"
                        fill={colors[row]}
                      />
                    ) : null,
                  )}
                {jobs
                  .filter((job) => job.task === row)
                  .map((job) => (
                    <g key={job.id}>
                      <path d={`M${x(job.release) + 3} ${y - 21} h10 l-5 -7 z`} fill="#e1edff" />
                      {job.deadline <= horizon && (
                        <path
                          d={`M${x(job.deadline)} ${y - 17}v35`}
                          stroke="#ff989d"
                          strokeWidth="3"
                        />
                      )}
                    </g>
                  ))}
              </g>
            );
          })}
          <path d={`M${x(step)} 207V334`} stroke="#9eebfa" strokeDasharray="4 4" strokeWidth="2" />
        </Scene>
      }
      legend="I gettoni seguono i job. I triangoli indicano i rilasci, le tacche rosa le deadline. Il limite della finestra non è una prova di fattibilità."
      checks={[
        {
          label: 'Deadline nella finestra',
          ok: frame.missed.length === 0,
          note: frame.missed.length
            ? `Miss: ${frame.missed.join(', ')}`
            : 'Nessun miss fino al cursore',
        },
        {
          label: 'Carico',
          ok: true,
          note: `U = ${tasks.reduce((sum, task) => sum + task.cost / task.period, 0).toFixed(3)}`,
        },
      ]}
    />
  );
}
