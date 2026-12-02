import type { Frame } from './aos-models';

export const vertices = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
type Vertex = (typeof vertices)[number];
export type GraphMode = 'bfs' | 'dfs' | 'topological';
type Edge = readonly [Vertex, Vertex];

export const edges: readonly Edge[] = [
  ['A', 'B'],
  ['A', 'C'],
  ['B', 'D'],
  ['D', 'E'],
  ['C', 'E'],
];

type GraphFrame = Frame & {
  focus: Vertex | null;
  edge: Edge | null;
  frontier: Vertex[];
  states: Record<Vertex, 'white' | 'gray' | 'black'>;
  distance: Partial<Record<Vertex, number>>;
  discover: Partial<Record<Vertex, number>>;
  finish: Partial<Record<Vertex, number>>;
  parents: Partial<Record<Vertex, Vertex>>;
  order: Vertex[];
};

export function graphTrace(mode: GraphMode, source: Vertex) {
  const states = Object.fromEntries(vertices.map((v) => [v, 'white'])) as GraphFrame['states'];
  const distance: GraphFrame['distance'] = {},
    discover: GraphFrame['discover'] = {};
  const finish: GraphFrame['finish'] = {},
    parents: GraphFrame['parents'] = {};
  const frontier: Vertex[] = [],
    order: Vertex[] = [],
    frames: GraphFrame[] = [];
  let time = 0;
  function record(title: string, detail: string, focus: Vertex | null, edge: Edge | null = null) {
    frames.push({
      title,
      detail,
      focus,
      edge,
      active: frames.length,
      states: { ...states },
      frontier: [...frontier],
      distance: { ...distance },
      discover: { ...discover },
      finish: { ...finish },
      parents: { ...parents },
      order: [...order],
      values: {
        'Vertici scoperti': vertices.filter((v) => states[v] !== 'white').length,
        'Vertici completati': vertices.filter((v) => states[v] === 'black').length,
      },
    });
  }
  record('Vertici bianchi', 'La visita parte dal vertice selezionato. F è isolato.', null);

  if (mode === 'bfs') {
    states[source] = 'gray';
    distance[source] = 0;
    frontier.push(source);
    record(`Accoda ${source}`, 'La sorgente ha distanza zero.', source);
    while (frontier.length > 0) {
      const current = frontier.shift()!;
      record(`Estrai ${current}`, 'La coda FIFO conserva l’ordine dei livelli.', current);
      for (const edge of edges.filter(([from]) => from === current)) {
        const [, next] = edge;
        if (states[next] === 'white') {
          states[next] = 'gray';
          distance[next] = distance[current]! + 1;
          parents[next] = current;
          frontier.push(next);
          record(
            `Scopri e accoda ${next}`,
            `La distanza di ${next} è ${distance[next]} e il padre è ${current}.`,
            current,
            edge,
          );
        } else {
          record(
            `Esamina ${current} → ${next}`,
            `${next} è già stato scoperto. Distanza e padre restano invariati.`,
            current,
            edge,
          );
        }
      }
      states[current] = 'black';
      record(
        `Completa ${current}`,
        'Tutte le adiacenze uscenti del vertice sono state esaminate.',
        current,
      );
    }
  } else {
    function visit(current: Vertex, entry: Edge | null = null) {
      states[current] = 'gray';
      discover[current] = ++time;
      frontier.push(current);
      record(
        `Scopri ${current}`,
        `La chiamata apre l’intervallo al tempo ${time}.`,
        current,
        entry,
      );
      for (const edge of edges.filter(([from]) => from === current)) {
        const [, next] = edge;
        if (states[next] === 'white') {
          parents[next] = current;
          visit(next, edge);
        } else {
          record(
            `Esamina ${current} → ${next}`,
            `${next} è già stato scoperto. Nessuna nuova chiamata.`,
            current,
            edge,
          );
        }
      }
      states[current] = 'black';
      finish[current] = ++time;
      frontier.pop();
      if (mode === 'topological') order.unshift(current);
      record(
        `Completa ${current}`,
        mode === 'topological'
          ? `${current} termina al tempo ${time} ed entra in testa alla lista.`
          : `Chiudi l’intervallo di ${current} al tempo ${time} e torna al chiamante.`,
        current,
      );
    }
    for (const v of [source, ...vertices.filter((item) => item !== source)]) {
      if (states[v] === 'white') visit(v);
    }
  }
  record(
    'Visita completata',
    mode === 'bfs'
      ? 'I vertici ancora bianchi sono irraggiungibili dalla sorgente.'
      : mode === 'dfs'
        ? 'I tempi sono unici e gli intervalli sono annidati o disgiunti.'
        : 'La lista contiene i vertici in ordine decrescente di fine.',
    null,
  );
  return frames;
}
