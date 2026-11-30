'use client';

import { useCallback, useEffect, useId, useState, useSyncExternalStore } from 'react';
import { VisualPlayer, useLabTransport } from './aos-visual-player';
import { algorithmEase } from './algoritmi-motion';
import './algoritmi-l10.css';
import {
  treeCases,
  treeTrace,
  unionCases,
  unionTrace,
  type TreeCase,
  type UnionCase,
} from './algoritmi-l10-model';

type Point = { x: number; y: number };
type LabProps = { id: string; title: string };
const motionQuery = '(prefers-reduced-motion: reduce)';

function subscribeMotion(update: () => void) {
  const media = matchMedia(motionQuery);
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
}

function useLabSteps(count: number) {
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => matchMedia(motionQuery).matches,
    () => false,
  );
  const [step, setStep] = useState(0);
  const [from, setFrom] = useState(0);
  const [phase, setPhase] = useState(1);
  const [paused, setPaused] = useState(false);
  const move = useCallback(
    (next: number) => {
      if (next === step) return;
      setFrom(step);
      setStep(next);
      setPaused(false);
      setPhase(reduced || next === 0 ? 1 : 0);
    },
    [reduced, step],
  );
  function reset() {
    setStep(0);
    setFrom(0);
    setPhase(1);
    setPaused(false);
  }
  const transport = useLabTransport(count, step, move);
  const moving = phase < 1 && !paused && !reduced;
  useEffect(() => {
    if (!moving) return;
    let handle = 0;
    let previous = performance.now();
    function tick(now: number) {
      const amount = Math.max(0, Math.min(64, now - previous)) / 480;
      previous = now;
      setPhase((value) => Math.min(1, value + amount));
      handle = requestAnimationFrame(tick);
    }
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [moving]);
  return {
    step,
    from,
    move,
    reset,
    progress: reduced ? 1 : algorithmEase(phase),
    transport: {
      ...transport,
      toggle: () => {
        if (transport.playing || step < count - 1) setPaused(transport.playing);
        transport.toggle();
      },
    },
  };
}

function between(a: Point, b: Point, t: number) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

type TreeFrame = ReturnType<typeof treeTrace>[number];
function treeLayout(frame: TreeFrame) {
  const blocks = [
    { ...frame.root, x: 360, y: 65, leaf: false },
    ...frame.children.map((block, index) => ({
      ...block,
      x: 118 + (484 * index) / (frame.children.length - 1),
      y: 166,
      leaf: true,
    })),
  ];
  const keys = new Map<number, Point>();
  for (const block of blocks) {
    block.keys.forEach((key, index) => {
      keys.set(key, { x: block.x + (index - (block.keys.length - 1) / 2) * 34, y: block.y });
    });
  }
  if (frame.pending !== undefined) keys.set(frame.pending, { x: 360, y: 227 });
  return { blocks, keys };
}

function TreeScene({
  frame,
  before,
  progress,
  title,
}: {
  frame: TreeFrame;
  before: TreeFrame;
  progress: number;
  title: string;
}) {
  const previous = treeLayout(before),
    current = treeLayout(frame);
  // A departing block fades as its keys travel into their destination.
  const retained = progress < 1 ? previous.blocks : [];
  const blockIds = new Set([...retained, ...current.blocks].map((block) => block.id));
  const keyIds = new Set([...(progress < 1 ? previous.keys.keys() : []), ...current.keys.keys()]);
  return (
    <svg
      className="aos-scene algoritmi-scene algoritmi-l10-scene"
      viewBox="0 0 720 255"
      role="img"
      aria-label={title}
    >
      <rect className="algorithm-backdrop" width="720" height="255" />
      <text x="24" y="28" fontWeight="700">
        B-albero · t = 3
      </text>
      <text x="24" y="51">
        Da 2 a 5 chiavi per foglia
      </text>
      {[...blockIds].map((id) => {
        const start = previous.blocks.find((block) => block.id === id);
        const end = current.blocks.find((block) => block.id === id);
        const block = end ?? start!;
        const { x, y } = between(start ?? block, end ?? block, progress);
        const width =
          (start?.keys.length ?? block.keys.length) * 34 +
          16 +
          ((end?.keys.length ?? block.keys.length) - (start?.keys.length ?? block.keys.length)) *
            34 *
            progress;
        const opacity = start && end ? 1 : end ? progress : 1 - progress;
        return (
          <g key={id} opacity={opacity}>
            {block.leaf && <path d={`M360 90 L${x} ${y - 24}`} stroke="#839bb2" strokeWidth="2" />}
            <rect
              x={x - width / 2}
              y={y - 23}
              width={width}
              height="46"
              rx="9"
              fill={block.leaf ? '#e4edf5' : '#d3e8e0'}
            />
            <text x={x} y={y - 32} fontSize="16" textAnchor="middle">
              {block.leaf ? 'Figlio' : 'Radice'}
            </text>
          </g>
        );
      })}
      {frame.pending !== undefined && (
        <text x="326" y="233" textAnchor="end" fontSize="17">
          Chiave da inserire
        </text>
      )}
      {[...keyIds].map((key) => {
        const start = previous.keys.get(key),
          end = current.keys.get(key);
        const point = end ?? start!;
        const { x, y } = between(start ?? point, end ?? point, progress);
        return (
          <g
            key={key}
            data-tree-key={key}
            transform={`translate(${x} ${y})`}
            opacity={end ? 1 : 1 - progress}
          >
            <rect
              x="-15"
              y="-16"
              width="30"
              height="32"
              rx="6"
              fill={frame.highlight.includes(key) ? '#ffdc8e' : '#fff'}
            />
            <text y="7" textAnchor="middle" fontSize="21" fontWeight="700">
              {key}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function BTreeOperationsLab({ id, title }: LabProps) {
  const [scenario, setScenario] = useState<TreeCase>('split');
  const frames = treeTrace(scenario);
  const player = useLabSteps(frames.length);
  const frame = frames[player.step];
  const validCounts = frame.children.every(
    (block) => block.keys.length >= 2 && block.keys.length <= 5,
  );
  const validRanges = frame.children.every((block, i) =>
    block.keys.every(
      (key, j) =>
        key > (frame.root.keys[i - 1] ?? -Infinity) &&
        key < (frame.root.keys[i] ?? Infinity) &&
        key > (block.keys[j - 1] ?? -Infinity),
    ),
  );

  return (
    <VisualPlayer
      id={id}
      title={title}
      subjectLabel="ALGORITMI / LEZIONE 10"
      frame={frame}
      step={player.step}
      count={frames.length}
      onStep={player.move}
      transport={player.transport}
      options={
        <label>
          Operazione{' '}
          <select
            value={scenario}
            onChange={(event) => {
              player.transport.stop();
              player.reset();
              setScenario(event.target.value as TreeCase);
            }}
          >
            {Object.entries(treeCases).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      }
      scene={
        <TreeScene
          frame={frame}
          before={frames[player.from]}
          progress={player.progress}
          title={title}
        />
      }
      checks={[
        { label: 'Da 2 a 5 chiavi per foglia', ok: validCounts },
        { label: 'Chiavi nei rispettivi intervalli', ok: validRanges },
      ]}
      legend="In oro le chiavi coinvolte nel passaggio. Segui il loro spostamento tra radice e figli."
    />
  );
}

type UnionFrame = ReturnType<typeof unionTrace>[number];
type Lists = UnionFrame['simple'];

function listLayout(state: Lists): Point[] {
  const positions: Point[] = [];
  let used = 0;
  state.sizes.forEach((size, rep) => {
    if (!size) return;
    const center = 38 + 80 * (used + size / 2);
    const radius = Math.min(80, 22 * size);
    let node = rep;
    for (let i = 0; i < size; i++) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / size;
      positions[node] =
        size === 1
          ? { x: center, y: 111 }
          : { x: center + radius * Math.cos(angle), y: 117 + 55 * Math.sin(angle) };
      node = state.next[node];
    }
    used += size;
  });
  return positions;
}

function successorPath(from: Point, to: Point, self: boolean) {
  if (self) {
    return `M${from.x - 11},${from.y - 14} c-18,-32 40,-32 23,-1`;
  }
  const dx = to.x - from.x,
    dy = to.y - from.y,
    length = Math.hypot(dx, dy);
  const radius = Math.min(25, length / 3),
    ux = dx / (length || 1),
    uy = dy / (length || 1);
  return `M${from.x + radius * ux},${from.y + radius * uy} Q${(from.x + to.x) / 2 - 15 * uy},${(from.y + to.y) / 2 + 15 * ux} ${to.x - radius * ux},${to.y - radius * uy}`;
}

function ListsPanel({
  title,
  state,
  before,
  progress,
  marker,
}: {
  title: string;
  state: Lists;
  before: Lists;
  progress: number;
  marker: string;
}) {
  const start = listLayout(before),
    end = listLayout(state);
  const positions = end.map((point, index) => between(start[index], point, progress));
  const connections = progress < 0.65 ? before.next : state.next;
  return (
    <>
      <text x="22" y="28" fontSize="21" fontWeight="700">
        {title}
      </text>
      <text x="698" y="28" textAnchor="end" fontSize="18">
        Aggiornamenti · +{state.changed.length} · totale {state.total}
      </text>
      {connections.map((next, node) => {
        const changed = progress >= 0.65 && state.splice?.includes(node);
        return (
          <path
            key={node}
            data-successor={`${node + 1}-${next + 1}`}
            d={successorPath(positions[node], positions[next], next === node)}
            stroke={changed ? '#9b6200' : '#607e99'}
            strokeWidth={changed ? 3 : 2}
            fill="none"
            markerEnd={`url(#${marker})`}
          />
        );
      })}
      {positions.map(({ x, y }, node) => {
        const rep = state.rep[node],
          changed = state.changed.includes(node);
        return (
          <g key={node} data-list-item={node + 1} transform={`translate(${x} ${y})`}>
            <circle
              r="21"
              fill={changed ? '#ffdc8e' : rep === node ? '#d3e8e0' : '#e4edf5'}
              stroke={rep === node ? '#187761' : '#6f8da9'}
              strokeWidth={rep === node ? 3 : 1.5}
            />
            <text y="5" textAnchor="middle" fontSize="19" fontWeight="700">
              {node + 1}
            </text>
            <text y="37" textAnchor="middle" fontSize="15">
              {rep === node ? `L=${state.sizes[rep]}` : `r=${rep + 1}`}
            </text>
          </g>
        );
      })}
    </>
  );
}

export function UnionFindLab({ id, title }: LabProps) {
  const [scenario, setScenario] = useState<UnionCase>('chain');
  const frames = unionTrace(scenario);
  const player = useLabSteps(frames.length);
  const frame = frames[player.step],
    before = frames[player.from];
  const marker = `alg10-arrow-${useId().replaceAll(':', '')}`;
  const samePartition = frame.simple.rep.every((a, i, reps) =>
    reps.every((b, j) => (a === b) === (frame.weighted.rep[i] === frame.weighted.rep[j])),
  );
  return (
    <VisualPlayer
      id={id}
      title={title}
      subjectLabel="ALGORITMI / LEZIONE 10"
      frame={frame}
      step={player.step}
      count={frames.length}
      onStep={player.move}
      transport={player.transport}
      options={
        <label>
          Sequenza di unioni{' '}
          <select
            value={scenario}
            onChange={(event) => {
              player.transport.stop();
              player.reset();
              setScenario(event.target.value as UnionCase);
            }}
          >
            {Object.entries(unionCases).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      }
      scene={
        <svg
          className="aos-scene algoritmi-scene algoritmi-l10-scene"
          viewBox="0 0 720 432"
          role="img"
          aria-label={title}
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
              <path d="M0 0L8 4L0 8Z" fill="#526c83" />
            </marker>
          </defs>
          <rect className="algorithm-backdrop" width="720" height="432" />
          <ListsPanel
            title="Unione semplice"
            state={frame.simple}
            before={before.simple}
            progress={player.progress}
            marker={marker}
          />
          <line x1="18" y1="216" x2="702" y2="216" stroke="#b4c6d6" strokeWidth="2" />
          <g transform="translate(0 216)">
            <ListsPanel
              title="Unione pesata"
              state={frame.weighted}
              before={before.weighted}
              progress={player.progress}
              marker={marker}
            />
          </g>
        </svg>
      }
      checks={[
        { label: 'Stessa partizione nelle due strategie', ok: samePartition },
        {
          label: 'La pesata aggiorna al massimo quanto la semplice nel passo',
          ok: frame.weighted.changed.length <= frame.simple.changed.length,
        },
      ]}
      legend="Le frecce indicano succ. L è la dimensione memorizzata dal rappresentante, r indica il rappresentante. In oro i riferimenti riscritti e i due collegamenti modificati."
    />
  );
}
