'use client';

import { useEffect, useRef, useState } from 'react';
import {
  MovingToken,
  NodeBox,
  Scene,
  VisualPlayer,
  Wire,
  useLabTransport,
} from './aos-visual-player';
import { inversionTrace, nestedTrace, type Protocol } from './aos-lock-model';

export function AosLockLab({ id, title }: { id: string; title: string }) {
  const nested = id === 'lock-annidati';
  const [protocol, setProtocol] = useState<Protocol>(nested ? 'PIP' : 'mutex');
  const [usesLock, setUsesLock] = useState(true);
  const [step, setStep] = useState(0);
  const frames = nested ? nestedTrace(protocol === 'PCP') : inversionTrace(protocol, usesLock);
  const transport = useLabTransport(frames.length, step, setStep);
  const state = frames[step];
  const tasks = nested ? ([1, 2] as const) : ([1, 2, 3] as const);
  const holder = nested ? 2 : 3;
  const priority = state.boost ?? holder;
  const deadlock = state.blocked.length === 2;
  const reset = () => {
    transport.stop();
    setStep(0);
  };
  const zones = [
    {
      title: 'In arrivo',
      items: tasks.filter(
        (task) =>
          task !== state.cpu &&
          !state.ready.includes(task) &&
          !state.blocked.includes(task) &&
          !state.done.includes(task),
      ),
    },
    { title: 'Pronti', items: state.ready },
    { title: 'CPU', items: state.cpu ? [state.cpu] : [] },
    { title: 'Sospesi', items: state.blocked },
    { title: 'Terminati', items: state.done },
  ];
  const scene = useRef<SVGGElement>(null);
  useEffect(() => {
    const viewport = scene.current?.closest('.theatre-viewport');
    if (!viewport || viewport.clientWidth >= viewport.scrollWidth) return;
    const center = state.blocked.length ? 0.62 : state.cpu ? 0.5 : 0.85;
    viewport.scrollLeft = viewport.scrollWidth * center - viewport.clientWidth / 2;
  }, [state.blocked.length, state.cpu, step]);
  const locks = nested ? ['A', 'B'] : ['A'];
  const owners = [state.ownerA, state.ownerB];

  return (
    <VisualPlayer
      id={id}
      title={title}
      subjectLabel="AOS / REAL-TIME"
      design="architecture"
      step={step}
      count={frames.length}
      onStep={setStep}
      transport={transport}
      guide={
        nested ? (
          <p>
            Con PIP segui le due richieste fino al ciclo. Ripeti con PCP e fermati alla prima
            richiesta di A. Controlla il titolare di B e spiega perché A resta libero.
          </p>
        ) : (
          <p>
            Parti dal mutex ordinario. Quando τ1 si sospende, osserva chi esegue all’arrivo di τ2.
            Ripeti con PIP e segui la priorità di τ3. Poi escludi τ1 dagli utenti di A e confronta
            NPP e HLP.
          </p>
        )
      }
      frame={{
        active: step,
        title: state.title,
        detail: state.detail,
        values: {
          CPU: state.cpu ? `τ${state.cpu}` : 'Inattiva',
          'Priorità del titolare iniziale': `P${priority}`,
          'Lock A': state.ownerA ? `τ${state.ownerA}` : 'Libero',
          ...(nested ? { 'Lock B': state.ownerB ? `τ${state.ownerB}` : 'Libero' } : {}),
        },
      }}
      options={
        <>
          <label>
            Protocollo
            <select
              value={protocol}
              onChange={(event) => {
                reset();
                setProtocol(event.target.value as Protocol);
              }}
            >
              {!nested && (
                <>
                  <option value="mutex">Mutex ordinario</option>
                  <option value="NPP">NPP</option>
                  <option value="HLP">HLP</option>
                </>
              )}
              <option value="PIP">PIP</option>
              <option value="PCP">PCP</option>
            </select>
          </label>
          {!nested && (
            <label>
              Utenti di A
              <select
                value={usesLock ? 'both' : 'low'}
                onChange={(event) => {
                  reset();
                  setUsesLock(event.target.value === 'both');
                }}
              >
                <option value="both">τ1 e τ3</option>
                <option value="low">Solo τ3</option>
              </select>
            </label>
          )}
        </>
      }
      checks={[
        nested
          ? {
              label: 'Assenza di attesa circolare',
              ok: !deadlock,
              note: deadlock ? 'τ1 attende B e τ2 attende A.' : 'Nessun ciclo.',
            }
          : {
              label: 'Priorità attiva di τ3',
              ok: true,
              note: state.boost ? 'P1, superiore alla nominale.' : 'P3, priorità nominale.',
            },
      ]}
      legend="I gettoni seguono lo stato dei task. Le risorse mostrano il titolare corrente. P1 è la priorità massima."
      scene={
        <Scene height={345} title="Stato dei task, proprietari dei lock e priorità attiva">
          <g ref={scene}>
            {zones.map((zone, i) => (
              <NodeBox
                key={zone.title}
                x={15 + i * 176}
                y={28}
                w={163}
                h={110}
                title={zone.title}
                active={zone.items.length > 0}
                shape={i === 2 ? 'chip' : 'module'}
              />
            ))}
            {tasks.map((task) => {
              const zone = zones.findIndex(({ items }) => items.includes(task));
              const position = zones[zone].items.indexOf(task);
              return (
                <MovingToken
                  key={task}
                  label={`τ${task}`}
                  x={49 + zone * 176 + position * 47}
                  y={105}
                  small
                  tone={zone === 3 ? 'amber' : 'cyan'}
                  shape="chip"
                />
              );
            })}
            {locks.map((lock, i) => (
              <NodeBox
                key={lock}
                x={24 + i * 215}
                y={232}
                w={196}
                h={88}
                shape="memory"
                title={`Lock ${lock} · ${owners[i] ? 'τ' + owners[i] : 'libero'}`}
                sub={`Tetto P${nested || usesLock ? 1 : 3}`}
                active={!!owners[i]}
              />
            ))}
            {state.blocked.map((task) => {
              const toB = nested && task === 1 && state.ownerA === 1;
              return (
                <Wire
                  key={task}
                  d={`M${595 + state.blocked.indexOf(task) * 47} 138V${toB ? 176 : 207}H${toB ? 337 : 122}V232`}
                  active
                  tone="amber"
                  label={`τ${task} chiede ${toB ? 'B' : 'A'}`}
                  x={toB ? 460 : 220}
                  y={toB ? 165 : 196}
                />
              );
            })}
            <NodeBox
              x={485}
              y={232}
              w={390}
              h={88}
              title={`τ${holder} · priorità attiva P${priority}`}
              sub={state.boost ? 'Priorità elevata' : 'Priorità nominale'}
              active={!!state.boost}
            />
          </g>
        </Scene>
      }
    />
  );
}
