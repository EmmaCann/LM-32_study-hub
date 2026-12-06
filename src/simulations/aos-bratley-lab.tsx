'use client';

import { useState } from 'react';
import {
  MovingToken,
  NodeBox,
  Scene,
  VisualPlayer,
  Wire,
  useLabTransport,
} from './aos-visual-player';

const jobs = [
  { id: 'A', release: 2, cost: 2, deadline: 6 },
  { id: 'B', release: 0, cost: 1, deadline: 2 },
  { id: 'C', release: 0, cost: 1, deadline: 4 },
] as const;
type Job = (typeof jobs)[number];
const finish = (t: number, job: Job) => Math.max(t, job.release) + job.cost;

function inspect(prefix: readonly Job[]) {
  const end = prefix.reduce(finish, 0);
  const remaining = jobs.filter((job) => !prefix.includes(job));
  return { end, remaining, failed: remaining.filter((job) => finish(end, job) > job.deadline) };
}

const root = { prefix: [], x: 437, y: 82 };
const left = { prefix: [jobs[0]], x: 155, y: 200 };
const middle = { prefix: [jobs[1]], x: 437, y: 200 };
const middleLeft = { prefix: [jobs[1], jobs[0]], x: 325, y: 318 };
const middleRight = { prefix: [jobs[1], jobs[2]], x: 550, y: 318 };
const result = { prefix: [jobs[1], jobs[2], jobs[0]], x: 550, y: 436 };
const series = [root, left, root, middle, middleLeft, middle, middleRight, result];
const nodes = [root, left, middle, middleLeft, middleRight, result];

export function AosBratleyLab({ id, title }: { id: string; title: string }) {
  const [step, setStep] = useState(0);
  const transport = useLabTransport(series.length, step, setStep);
  const node = series[step];
  const { end, remaining, failed } = inspect(node.prefix);
  const detail = failed.length
    ? failed
        .map(
          (job) =>
            `${job.id} finirebbe al più presto a ${finish(end, job)}, oltre ${job.deadline}.`,
        )
        .join(' ')
    : remaining.length
      ? 'Ogni job rimasto rispetterebbe la propria deadline se fosse aggiunto subito. Si può esplorare questo prefisso.'
      : 'Tutti i job sono stati collocati entro le deadline. La ricerca di una soluzione può fermarsi.';

  return (
    <VisualPlayer
      id={id}
      title={title}
      design="architecture"
      subjectLabel="AOS / REAL-TIME"
      frame={{
        title: failed.length
          ? 'Ramo potato'
          : remaining.length
            ? 'Esplora il prefisso'
            : 'Schedule fattibile',
        detail,
        active: step,
        values: { Fine: end, Prefisso: node.prefix.map((job) => job.id).join(' → ') || 'vuoto' },
      }}
      step={step}
      count={series.length}
      onStep={setStep}
      transport={transport}
      options={<span>A (2, 2, 6) · B (0, 1, 2) · C (0, 1, 4) — rilascio, costo, deadline</span>}
      scene={
        <Scene height={505} title="Prefissi di schedule visitati, potati o già completati">
          {step >= 1 && <Wire d="M398 98L194 150" active={node === left} />}
          {step >= 3 && <Wire d="M437 98V150" active={node === middle} />}
          {step >= 4 && <Wire d="M411 215L350 268" active={node === middleLeft} />}
          {step >= 6 && <Wire d="M466 215L525 268" active={node === middleRight} />}
          {step >= 7 && <Wire d="M550 333V386" active={node === result} />}
          {nodes.map((item) => {
            const position = series.indexOf(item);
            const seen = position <= step;
            const canContinue = inspect(item.prefix).failed.length === 0;
            return (
              seen && (
                <NodeBox
                  key={position}
                  x={item.x - 78}
                  y={item.y - 51}
                  w={156}
                  h={66}
                  title={item.prefix.map((job) => job.id).join(' → ') || 'Vuoto'}
                  active={item === node}
                  tone={canContinue ? 'teal' : 'red'}
                />
              )
            );
          })}
          <MovingToken
            x={node.x}
            y={node.y}
            label="DFS"
            shape="chip"
            small
            tone={failed.length ? 'red' : 'cyan'}
          />
        </Scene>
      }
      legend="Ogni nodo è l’ordine già scelto. Il cursore torna al padre quando un job residuo esclude tutte le estensioni."
      checks={remaining.map((job) => ({
        label: job.id,
        ok: finish(end, job) <= job.deadline,
        note: `Fine al più presto ${finish(end, job)} · deadline ${job.deadline}`,
      }))}
    />
  );
}
