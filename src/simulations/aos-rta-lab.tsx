'use client';

import { useState } from 'react';
import { MovingToken, NodeBox, Scene, VisualPlayer, useLabTransport } from './aos-visual-player';
import { responseSteps } from './aos-rta-model';

export function AosRtaLab({ id, title }: { id: string; title: string }) {
  const [deadline, setDeadline] = useState(9);
  const [step, setStep] = useState(0);
  const { jobs, steps, ownCost } = responseSteps(deadline);
  const transport = useLabTransport(steps.length, step, setStep);
  const { window, next, contributions } = steps[step];
  const fixed = window === next;
  const miss = next > deadline;
  const x = (time: number) => 164 + time * 69;

  return (
    <VisualPlayer
      id={id}
      title={title}
      subjectLabel="AOS / REAL-TIME"
      design="architecture"
      step={step}
      count={steps.length}
      onStep={setStep}
      transport={transport}
      guide={
        <p>Parti da D = 9 e avanza. Segui i rilasci che entrano nella finestra quando il cursore si sposta.
          Poi scegli D = 8. Confronta il passo conclusivo e spiega perché raggiungere 8 richiede ancora un ricalcolo.</p>
      }
      frame={{
        active: step,
        title: fixed ? 'Punto fisso' : miss ? 'Deadline superata' : `Finestra da 0 a ${window}`,
        detail: `Costo proprio ${ownCost} + interferenza A ${contributions[0]} + interferenza B ${contributions[1]} = ${next}. `
          + (fixed ? 'La finestra si conferma e il task rispetta la deadline.'
            : miss ? 'Anche questa stima minima supera la deadline.'
              : 'Il prossimo passo ricontrolla i rilasci prima del nuovo limite.'),
        values: { Finestra: window, 'Nuova stima': next, Deadline: deadline },
      }}
      options={
        <label>
          Deadline del task osservato
          <select value={deadline} onChange={(event) => {
            transport.stop();
            setDeadline(Number(event.target.value));
            setStep(0);
          }}>
            <option value={9}>D = 9</option>
            <option value={8}>D = 8</option>
          </select>
        </label>
      }
      checks={[
        { label: 'Stima entro la deadline', ok: !miss, note: `${next} ${miss ? '>' : '≤'} ${deadline}` },
      ]}
      legend="I gettoni nelle corsie colorate sono i job contati. Un rilascio sul bordo destro entra solo se la finestra si allunga."
      scene={
        <Scene height={350} title="Rilasci periodici e finestra di interferenza">
          <NodeBox x={25} y={38} w={126} h={77} title="Task A" sub="C = 1 · T = 3" />
          <NodeBox x={25} y={144} w={126} h={77} title="Task B" sub="C = 2 · T = 5" />
          <rect x={x(0)} y={35} width={x(window) - x(0)} height={198} fill="#81d6ed" opacity=".14"
            style={{ transition: 'width .35s ease' }} className="rta-window" />
          <path d={`M${x(deadline)} 32v206`} stroke="#f4c985" strokeDasharray="5 6" />
          <text x={x(deadline)} y={23} textAnchor="middle" className="scene-small">D = {deadline}</text>
          {[78, 184].map((y) => (
            <path key={y} d={`M164 ${y}H852`} stroke="#9ab4d1" strokeOpacity=".45" />
          ))}
          {jobs.map((job) => (
            <MovingToken key={job.id} label={job.id} x={x(job.release) + 22}
              y={78 + job.row * 106 + (job.release < window ? 0 : 37)}
              tone={job.release < window ? 'cyan' : 'blue'} small />
          ))}
          {Array.from({ length: 10 }, (_, tick) => (
            <text key={tick} x={x(tick)} y={255} textAnchor="middle" className="scene-small">{tick}</text>
          ))}
          <NodeBox x={25} y={273} w={850} h={62} title={`Costo proprio ${ownCost} + A:${contributions[0]} + B:${contributions[1]} = ${next}`} />
        </Scene>
      }
    />
  );
}
