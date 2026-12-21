'use client';
import { useState } from 'react';
import { floydWarshall, shortestPaths, vertices, type Algorithm } from './algoritmi-paths-model';

const value = (n: number) => Number.isFinite(n) ? n : '∞';

export function AlgoritmiPathsLab({ matrix }: { matrix: boolean }) {
  const [algorithm, setAlgorithm] = useState<Algorithm>('bellman');
  const [weight, setWeight] = useState(-4);
  const [step, setStep] = useState(0);
  const scans = shortestPaths(weight, algorithm);
  const phases = floydWarshall(weight);
  const last = (matrix ? phases : scans).length - 1;
  const stage = phases[Math.min(step, phases.length - 1)];
  const scan = scans[Math.min(step, scans.length - 1)];
  return <section className="space-y-4">
    <p>Archi del grafo: S → A (2), S → B (5), B → A ({weight}).</p>
    <div className="flex flex-wrap gap-4">
      {!matrix && <label>Algoritmo {' '}
        <select value={algorithm} onChange={event => { setAlgorithm(event.target.value as Algorithm); setStep(0); }}>
          <option value="bellman">Bellman–Ford</option><option value="dijkstra">Dijkstra</option>
        </select>
      </label>}
      <label>Peso B → A {' '}
        <select value={weight} onChange={event => { setWeight(Number(event.target.value)); setStep(0); }}>
          <option value={-4}>−4</option><option value={1}>+1</option>
        </select>
      </label>
    </div>
    <div className="flex flex-wrap gap-3">
      <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)}>Indietro</button>
      <button type="button" disabled={step === last} onClick={() => setStep(step + 1)}>Avanti</button>
      <button type="button" onClick={() => setStep(0)}>Ricomincia</button>
      {matrix && <label>Fase {' '}<select value={step} onChange={event => setStep(Number(event.target.value))}>
        {phases.map(({k}, i) => <option key={i} value={i}>{k < 0 ? 'Inizializzazione' : `Intermedio ${vertices[k]}`}</option>)}
      </select></label>}
    </div>
    <p aria-live="polite">{step} / {last} · {matrix
      ? stage.k < 0 ? 'Solo archi diretti e diagonale a zero.' : `Intermedio ${vertices[stage.k]}. ${stage.changes.length ? 'Celle aggiornate: ' + stage.changes.join(', ') : 'Nessun aggiornamento.'}`
      : scan.message}</p>
    {matrix ? <>
      <table className="w-full text-center">
        <caption>Distanza / predecessore immediato</caption>
        <thead><tr><th>Da / a</th>{vertices.map(v => <th key={v} scope="col">{v}</th>)}</tr></thead>
        <tbody>{stage.d.map((row, i) => <tr key={i}><th scope="row">{vertices[i]}</th>{row.map((d, j) =>
          <td key={j} className={stage.changes.includes(`${vertices[i]}→${vertices[j]}`) ? 'bg-amber-100 font-bold text-slate-900' : ''}>
            {value(d)} / {vertices[stage.p[i][j]] ?? '—'}</td>)}</tr>)}</tbody>
      </table>
      <p>Cammino S → A nella fase corrente: {stage.p[0][1] === 2 ? 'S → B → A' : 'S → A'}.</p>
    </> : <table className="w-full text-center">
      <thead><tr><th>Vertice</th><th>Stima</th><th>Predecessore</th><th>Estratto</th></tr></thead>
      <tbody>{vertices.map((v, i) => <tr key={v}><th scope="row">{v}</th><td>{value(scan.distance[i])}</td>
        <td>{vertices[scan.parent[i]] ?? '—'}</td><td>{scan.settled.includes(i) ? 'Sì' : '—'}</td></tr>)}</tbody>
    </table>}
  </section>;
}
