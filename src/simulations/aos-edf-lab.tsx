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
import { edfTrace, type EdfCase, type EdfMode } from './aos-edf-model';

const tone = ['cyan', 'amber', 'violet'];

export function AosEdfLab({ id, title }: { id: string; title: string }) {
  const [example, setExample] = useState<EdfCase>('preemption');
  const [mode, setMode] = useState<EdfMode>('preemptive');
  const [step, setStep] = useState(0);
  const { jobs, frames, timeline } = useMemo(() => edfTrace(example, mode), [example, mode]);
  const transport = useLabTransport(frames.length, step, setStep);
  const frame = frames[step];
  const limit = Math.max(timeline.length, ...jobs.map((job) => job.deadline));
  const x = (time: number) => 150 + (690 * time) / limit;
  const linkLabel = frame.running === null ? 'CPU idle' : `CPU: ${frame.running}`;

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
            Scenario
            <select
              value={example}
              onChange={(event) => {
                transport.stop();
                setStep(0);
                setMode('preemptive');
                setExample(event.target.value as EdfCase);
              }}
            >
              <option value="preemption">Arrivi e interruzioni</option>
              <option value="idle">Idle intenzionale</option>
            </select>
          </label>
          <label>
            Strategia
            <select
              value={mode}
              onChange={(event) => {
                transport.stop();
                setStep(0);
                setMode(event.target.value as EdfMode);
              }}
            >
              <option value="preemptive">EDF con preemption</option>
              <option value="non-preemptive">EDF senza preemption</option>
              {example === 'idle' && (
                <option value="planned-idle">Pianificazione con idle iniziale</option>
              )}
            </select>
          </label>
        </>
      }
      scene={
        <Scene title="Arrivi, coda pronta, CPU, completamenti e traccia temporale" height={395}>
          <NodeBox x={26} y={38} w={150} h={110} title="Attesi" />
          <NodeBox
            x={228}
            y={38}
            w={200}
            h={110}
            title="Ready"
            tone="blue"
            active={frame.ready.length > 0}
          />
          <NodeBox
            x={480}
            y={38}
            w={150}
            h={110}
            title="CPU"
            shape="chip"
            tone="teal"
            active={frame.running !== null}
          />
          <NodeBox x={680} y={38} w={194} h={110} title="Completati" />
          <Wire d="M176 93H227" />
          <Wire d="M428 93H479" active={frame.running !== null} />
          <Wire d="M630 93H679" />
          <Wire d="M553 150V166H329V150" tone="amber" />
          <text x="440" y="188" textAnchor="middle" className="scene-small">
            Preemption: torna in ready
          </text>
          {jobs.map((job, index) => {
            const done = frame.completion[index] !== null;
            const readySlot = frame.ready.indexOf(job.id);
            const tokenX = done
              ? 721 + 53 * index
              : job.id === frame.running
                ? 555
                : readySlot >= 0
                  ? 265 + 59 * readySlot
                  : 54 + 47 * index;
            return (
              <MovingToken
                key={job.id}
                shape="chip"
                x={tokenX}
                y={112}
                label={job.id}
                tone={frame.misses.includes(job.id) ? 'red' : tone[index]}
                small
              />
            );
          })}
          <text x="30" y="222" className="scene-title">
            Tempo CPU
          </text>
          <text x="850" y="222" textAnchor="end" className="scene-small">
            {linkLabel} · t = {step}
          </text>
          {Array.from({ length: limit + 1 }, (_, time) => (
            <g key={time}>
              <line x1={x(time)} x2={x(time)} y1="235" y2="355" stroke="#3b5572" strokeWidth="1" />
              <text x={x(time)} y="374" textAnchor="middle" className="scene-small">
                {time}
              </text>
            </g>
          ))}
          <path d={`M${x(step)} 228V355`} stroke="#8ef0fa" strokeDasharray="4 4" strokeWidth="2" />
          {jobs.map((job, row) => {
            const y = 247 + 39 * row;
            return (
              <g key={job.id}>
                <text x="30" y={y + 15} className="scene-small">
                  {job.id} · r {job.release} · d {job.deadline}
                </text>
                <path d={`M${x(job.deadline)} ${y - 7}v30`} stroke="#ff989d" strokeWidth="3" />
                {timeline
                  .slice(0, step)
                  .map((id, time) =>
                    id === job.id ? (
                      <rect
                        key={time}
                        x={x(time) + 1}
                        y={y}
                        width={x(1) - x(0) - 2}
                        height="20"
                        rx="3"
                        fill={['#70c8e8', '#e6b870', '#c5a6eb'][row]}
                      />
                    ) : null,
                  )}
              </g>
            );
          })}
        </Scene>
      }
      legend="I gettoni seguono i job tra coda e CPU. Le tacche rosa indicano le deadline assolute."
      checks={jobs.map((job, i) => ({
        label: job.id,
        ok: !frame.misses.includes(job.id),
        note:
          frame.completion[i] !== null
            ? `Fine a ${frame.completion[i]} · deadline ${job.deadline}`
            : frame.misses.includes(job.id)
              ? `Deadline ${job.deadline} superata`
              : `Residuo ${frame.residual[i]} · deadline ${job.deadline}`,
      }))}
    />
  );
}
