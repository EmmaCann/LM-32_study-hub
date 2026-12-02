'use client';

import { useId, useMemo, useState } from 'react';
import { MovingToken, VisualPlayer, useLabTransport } from './aos-visual-player';
import { edges, graphTrace, vertices, type GraphMode } from './algoritmi-graphs-model';

const points = {
  A: { x: 75, y: 145 },
  B: { x: 230, y: 80 },
  C: { x: 230, y: 216 },
  D: { x: 395, y: 80 },
  E: { x: 550, y: 145 },
  F: { x: 715, y: 145 },
};

export function AlgoritmiGraphsLab({ id, title }: { id: string; title: string }) {
  const [mode, setMode] = useState<GraphMode>('bfs');
  const [source, setSource] = useState<(typeof vertices)[number]>('A');
  const [step, setStep] = useState(0);
  const frames = useMemo(() => graphTrace(mode, source), [mode, source]);
  const transport = useLabTransport(frames.length, step, setStep);
  const frame = frames[step];
  const marker = `graph-arrow-${useId().replaceAll(':', '')}`;
  const orderValid = edges.every(([a, b]) => frame.order.indexOf(a) < frame.order.indexOf(b));
  const done = step === frames.length - 1;
  return (
    <VisualPlayer
      id={id}
      title={title}
      subjectLabel="ALGORITMI / LEZIONE 11"
      frame={frame}
      step={step}
      count={frames.length}
      onStep={setStep}
      transport={transport}
      options={
        <>
          <label>
            Algoritmo{' '}
            <select
              value={mode}
              onChange={(event) => {
                transport.stop();
                setStep(0);
                setMode(event.target.value as GraphMode);
              }}
            >
              <option value="bfs">BFS</option>
              <option value="dfs">DFS</option>
              <option value="topological">Ordinamento topologico</option>
            </select>
          </label>
          <label>
            Vertice iniziale{' '}
            <select
              value={source}
              onChange={(event) => {
                transport.stop();
                setStep(0);
                setSource(event.target.value as typeof source);
              }}
            >
              {vertices.map((vertex) => (
                <option key={vertex}>{vertex}</option>
              ))}
            </select>
          </label>
        </>
      }
      scene={
        <svg
          className="aos-scene algoritmi-scene"
          viewBox="0 0 800 346"
          role="img"
          aria-label="Grafo orientato con vertici A–F e struttura ausiliaria della visita"
        >
          <defs>
            <marker
              id={marker}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M0 0L8 4L0 8Z" fill="#466a8a" />
            </marker>
          </defs>
          <rect className="algorithm-backdrop" width="800" height="346" />
          <text x="35" y="33">
            {mode === 'bfs' ? 'Distanza dalla sorgente' : 'Scoperta / completamento'}
          </text>
          {edges.map(([a, b]) => {
            const from = points[a],
              to = points[b];
            const dx = to.x - from.x,
              dy = to.y - from.y,
              length = Math.hypot(dx, dy);
            const active = frame.edge?.[0] === a && frame.edge[1] === b;
            return (
              <line
                key={a + b}
                x1={from.x + (dx * 23) / length}
                y1={from.y + (dy * 23) / length}
                x2={to.x - (dx * 25) / length}
                y2={to.y - (dy * 25) / length}
                markerEnd={`url(#${marker})`}
                stroke={active ? '#b76519' : frame.parents[b] === a ? '#286aa3' : '#8298ac'}
                strokeWidth={active ? 4 : frame.parents[b] === a ? 3 : 1.7}
              />
            );
          })}
          {vertices.map((v) => {
            const { x, y } = points[v];
            const state = frame.states[v];
            const label =
              mode === 'bfs'
                ? String(frame.distance[v] ?? '∞')
                : `${frame.discover[v] ?? '–'} / ${frame.finish[v] ?? '–'}`;
            return (
              <g key={v}>
                <circle
                  cx={x}
                  cy={y}
                  r={22}
                  fill={state === 'black' ? '#9ebddb' : state === 'gray' ? '#ffe0a6' : '#fff'}
                  stroke={frame.focus === v ? '#a8560d' : '#557898'}
                  strokeWidth={frame.focus === v ? 3 : 1.6}
                />
                <text x={x} y={y + 6} textAnchor="middle" fontSize="19" fontWeight="700">
                  {v}
                </text>
                <text x={x} y={y + 42} textAnchor="middle" fontSize="16">
                  {label}
                </text>
              </g>
            );
          })}
          <rect className="algorithm-lane" x="30" y="269" width="740" height="58" rx="8" />
          <text x="48" y="305" fontSize="18">
            {mode === 'bfs' ? 'Coda FIFO' : mode === 'dfs' ? 'Stack' : 'Lista dei completati'}
          </text>
          {vertices.map((v) => {
            const index = (mode === 'topological' ? frame.order : frame.frontier).indexOf(v);
            return (
              <g key={v} opacity={index >= 0 ? 1 : 0} pointerEvents="none">
                <MovingToken
                  x={220 + 77 * Math.max(0, index)}
                  y={298}
                  shape="chip"
                  tone="blue"
                  label={v}
                  small
                />
              </g>
            );
          })}
        </svg>
      }
      checks={
        done && mode === 'topological'
          ? [{ label: 'Per ogni arco, l’origine precede la destinazione', ok: orderValid }]
          : []
      }
      legend="Bianco: da scoprire. Oro: scoperto. Azzurro: completato. Gli archi blu formano la visita."
      detailPanel={
        <p>
          {mode === 'topological'
            ? `Stack attivo: ${frame.frontier.join(', ') || 'vuoto'}`
            : mode === 'bfs'
              ? `Coda: ${frame.frontier.join(', ') || 'vuota'}`
              : `Stack: ${frame.frontier.join(', ') || 'vuoto'}`}
        </p>
      }
    />
  );
}
