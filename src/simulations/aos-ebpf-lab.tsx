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

const steps = {
  compiled: ['Oggetto compilato', 'Il bytecode è nella sezione programma del file ELF.'],
  open: [
    'Lettura dell’ELF',
    'libbpf apre l’oggetto in user space. Il kernel non ha ancora ricevuto il programma.',
  ],
  load: [
    'Verifica al load',
    'Il verifier ricava lo stato di R0 dopo la ricerca nella mappa: puntatore oppure NULL.',
  ],
  refine: [
    'Due cammini distinti',
    'Il controllo su R0 permette al verifier di dimostrare che solo il ramo con puntatore valido accede al valore.',
  ],
  reject: [
    'Caricamento rifiutato',
    'Senza controllo, la dereferenziazione è raggiungibile anche con R0 nullo. Non viene creato un programma utilizzabile.',
  ],
  jit: [
    'Programma caricato',
    'Il kernel ha verificato il programma e il JIT lo ha tradotto. Il programma è in memoria. Un evento che arriva ora non può eseguirlo.',
  ],
  attach: [
    'Aggancio all’evento',
    'Il loader crea il link fra il programma caricato e il tracepoint.',
  ],
  run: [
    'Esecuzione su evento',
    'Il tracepoint usa il link per invocare il programma con il contesto dell’evento.',
  ],
  update: [
    'Aggiornamento della mappa',
    'Il programma trova la chiave nella mappa e aggiorna il contatore. Il processo utente può leggere il nuovo valore.',
  ],
  detach: [
    'Rimozione del link',
    'Il loader chiude il link e rilascia i riferimenti. In questo scenario non ci sono pin né altri riferimenti.',
  ],
} as const;

const accepted = [
  'compiled',
  'open',
  'load',
  'refine',
  'jit',
  'attach',
  'run',
  'update',
  'detach',
] as const;
const rejected = ['compiled', 'open', 'load', 'reject'] as const;

const positions = {
  compiled: [115, 113],
  open: [335, 113],
  load: [335, 266],
  refine: [335, 266],
  jit: [575, 266],
  attach: [785, 266],
  run: [785, 266],
  update: [785, 266],
  detach: [351, 372],
  reject: [113, 372],
} as const;

export function AosEbpfLab({ id, title }: { id: string; title: string }) {
  const [checked, setChecked] = useState(true);
  const [step, setStep] = useState(0);
  const frames = checked ? accepted : rejected;
  const transport = useLabTransport(frames.length, step, setStep);
  const state = frames[step];
  const [label, detail] = steps[state];
  const [x, y] = positions[state];
  const attached = state === 'attach' || state === 'run' || state === 'update';
  const branch = state === 'refine' || state === 'reject';
  const updated = state === 'update';
  const delivered = state === 'run' || updated;

  return (
    <VisualPlayer
      id={id}
      title={title}
      design="architecture"
      subjectLabel="AOS / eBPF"
      frame={{
        title: label,
        detail,
        active: step,
        values: { Programma: label, Link: attached ? 'presente' : 'assente' },
      }}
      step={step}
      count={frames.length}
      onStep={setStep}
      transport={transport}
      options={
        <label>
          Controllo del puntatore
          <select
            value={checked ? 'presente' : 'assente'}
            onChange={(event) => {
              transport.stop();
              setStep(0);
              setChecked(event.target.value === 'presente');
            }}
          >
            <option value="presente">Con controllo NULL</option>
            <option value="assente">Senza controllo NULL</option>
          </select>
        </label>
      }
      scene={
        <Scene
          height={422}
          title="Il programma attraversa loader, verifier e JIT prima di collegarsi al tracepoint"
        >
          <text x="24" y="34" className="scene-title">
            User space
          </text>
          <path d="M24 153H876" stroke="#7193b4" strokeDasharray="5 6" />
          <text x="24" y="185" className="scene-title">
            Kernel
          </text>
          <NodeBox x={30} y={63} w={170} h={79} title="Oggetto ELF" />
          <NodeBox x={250} y={63} w={170} h={79} title="Loader libbpf" />
          <NodeBox
            x={250}
            y={213}
            w={170}
            h={83}
            title="Verifier"
            active={state === 'load' || branch}
          />
          <NodeBox
            x={490}
            y={213}
            w={170}
            h={83}
            title="JIT"
            shape="chip"
            active={state === 'jit'}
          />
          <NodeBox x={700} y={213} w={170} h={83} title="Tracepoint" active={attached} />
          <NodeBox x={700} y={63} w={170} h={79} title="Lettore" />
          <NodeBox x={700} y={339} w={170} h={72} title="Mappa" shape="memory" active={updated} />
          <Wire d="M200 107H250" />
          <Wire d="M335 142V213" label="bpf()" x={375} y={178} active={state === 'load'} />
          <Wire d="M420 264H490" active={state === 'jit'} />
          <Wire d="M420 104H679V247H700" label="attach" x={651} y={94} active={attached} />
          <Wire d="M511 326H675V282H700" label="evento" x={600} y={315} active={delivered} />
          <Wire d="M660 264H700" active={attached} />
          <Wire d="M785 296V339" active={updated} />
          <Wire d="M870 365H883V102H870" active={updated} />
          {branch && (
            <>
              <Wire d="M250 252H113V354" active tone={checked ? 'teal' : 'red'} />
              <Wire d="M335 296V367H507" active tone={checked ? 'teal' : 'red'} />
              <text x="40" y="315" className="scene-small">
                R0 = NULL
              </text>
              <text x="383" y="396" className="scene-small">
                {checked ? 'R0 valido → può aggiornare' : 'R0 forse nullo → accesso rifiutato'}
              </text>
            </>
          )}
          <MovingToken
            x={x}
            y={y}
            label="BPF"
            small
            tone={state === 'reject' ? 'red' : 'cyan'}
            shape="chip"
          />
          <MovingToken
            x={delivered ? 813 : 518}
            y={updated ? 389 : delivered ? 277 : 326}
            label="E1"
            small
            tone="amber"
          />
        </Scene>
      }
      legend="BPF segue il programma tra user space e kernel. E1 rappresenta un evento che raggiunge la mappa attraverso il programma agganciato."
      checks={[
        {
          label: 'Aggancio al tracepoint',
          ok: attached,
          note: attached ? 'Il link è attivo' : 'Il tracepoint non esegue il programma',
        },
        {
          label: 'Contatore aggiornato',
          ok: updated,
          note: updated
            ? 'Evento consegnato, chiave trovata'
            : 'Nessun aggiornamento in questo passaggio',
        },
      ]}
    />
  );
}
