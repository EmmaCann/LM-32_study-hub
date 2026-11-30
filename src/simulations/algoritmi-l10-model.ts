import type { Frame } from './aos-models';

export const treeCases = {
  split: 'Inserimento con split',
  borrow: 'Cancellazione con prestito',
  merge: 'Cancellazione con fusione',
} as const;
export type TreeCase = keyof typeof treeCases;

type Block = { id: string; keys: number[] };
type TreeFrame = Frame & { root: Block; children: Block[]; highlight: number[]; pending?: number };

export function treeTrace(scenario: TreeCase): TreeFrame[] {
  const frames: TreeFrame[] = [];
  const root = { id: 'root', keys: scenario === 'split' ? [30] : [20, 40] };
  const children =
    scenario === 'split'
      ? [
          { id: 'left', keys: [2, 5, 8, 12, 16] },
          { id: 'right', keys: [35, 42] },
        ]
      : [
          { id: 'left', keys: [4, 11] },
          { id: 'middle', keys: scenario === 'borrow' ? [24, 31, 36] : [24, 31] },
          { id: 'right', keys: [44, 51] },
        ];

  function record(title: string, detail: string, highlight: number[], pending?: number) {
    frames.push({
      title,
      detail,
      active: frames.length,
      highlight,
      pending,
      root: { ...root, keys: [...root.keys] },
      children: children.map((block) => ({ ...block, keys: [...block.keys] })),
      values: {
        'Grado minimo': 3,
        'Chiavi nella radice': root.keys.join(', '),
        'Chiavi per figlio': children.map((child) => child.keys.length).join(' / '),
      },
    });
  }

  const left = children[0].keys;
  if (scenario === 'split') {
    record(
      'Individua il figlio pieno',
      'Per inserire 13 occorre scendere a sinistra di 30. Quel figlio ha già 2t − 1 = 5 chiavi.',
      [8],
      13,
    );
    const rightHalf = left.splice(3);
    const median = left.pop()!;
    root.keys.unshift(median);
    children.splice(1, 0, { id: 'middle', keys: rightHalf });
    record(
      'Promuovi la mediana',
      '8 sale nella radice. Le due metà conservano due chiavi ciascuna. Ora 8 < 13 < 30, quindi il percorso passa per il nuovo figlio centrale.',
      [8],
      13,
    );
    rightHalf.splice(1, 0, 13);
    record(
      'Inserisci nella foglia',
      'Nella foglia scelta, 13 entra tra 12 e 16. Le foglie sono ancora tutte alla stessa profondità.',
      [13],
    );
    return frames;
  }

  const sibling = children[1].keys;
  record(
    'Prepara la discesa',
    'Per cancellare 11 devi scendere nel figlio sinistro, che ha solo t − 1 = 2 chiavi.',
    [11],
  );
  if (scenario === 'borrow') {
    record(
      'Individua il separatore e il donatore',
      'Il fratello destro ha tre chiavi. Può cedere il proprio minimo, 24, attraverso il separatore 20 del padre.',
      [20, 24],
    );
    left.push(root.keys[0]);
    root.keys[0] = sibling.shift()!;
    record(
      'Ruota le chiavi attraverso il padre',
      '20 scende nel figlio sinistro e 24 sale al suo posto. Il destinatario ha tre chiavi e il donatore ne conserva due.',
      [20, 24],
    );
  } else {
    record(
      'Individua i due blocchi minimi',
      'Il fratello adiacente ha anch’esso due chiavi. Per preparare la discesa, unisci i due blocchi con il separatore 20.',
      [20],
    );
    left.push(root.keys.shift()!, ...sibling);
    children.splice(1, 1);
    record(
      'Fondi figlio, separatore e fratello',
      'Il blocco unito ha cinque chiavi. Il padre perde il separatore 20 e il puntatore al fratello assorbito.',
      [20],
    );
  }
  left.splice(left.indexOf(11), 1);
  record(
    'Cancella 11 dalla foglia',
    'Tolto 11, il blocco conserva almeno due chiavi. Gli intervalli dei figli restano delimitati dalle chiavi del padre.',
    [],
  );
  return frames;
}

export const unionCases = {
  chain: 'La lista grande come secondo argomento',
  balanced: 'Fusioni tra liste della stessa dimensione',
} as const;
export type UnionCase = keyof typeof unionCases;
const elements = 8;
type Pair = [number, number];
type Lists = {
  next: number[];
  rep: number[];
  sizes: number[];
  total: number;
  changed: number[];
  splice: Pair | null;
};
type UnionFrame = Frame & { simple: Lists; weighted: Lists };

const singletonLists = (): Lists => ({
  next: Array.from({ length: elements }, (_, i) => i),
  rep: Array.from({ length: elements }, (_, i) => i),
  sizes: Array<number>(elements).fill(1),
  total: 0,
  changed: [],
  splice: null,
});

function unite(state: Lists, [x, y]: Pair, weighted: boolean): Lists {
  let a = state.rep[x],
    b = state.rep[y];
  if (a === b) return { ...state, changed: [], splice: null };

  // Weighted union splices at the representatives, as in the flag variant.
  if (weighted) {
    if (state.sizes[a] < state.sizes[b]) [a, b] = [b, a];
    [x, y] = [a, b];
  }

  const rep = [...state.rep],
    next = [...state.next],
    sizes = [...state.sizes];
  const changed = [];
  let node = y;
  do {
    changed.push(node);
    rep[node] = a;
    node = next[node];
  } while (node !== y);

  [next[x], next[y]] = [next[y], next[x]];
  sizes[a] += sizes[b];
  sizes[b] = 0;
  return { next, rep, sizes, total: state.total + changed.length, changed, splice: [x, y] };
}

export function unionTrace(scenario: UnionCase): UnionFrame[] {
  const pairs: Pair[] =
    scenario === 'chain'
      ? [
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
          [5, 0],
          [6, 0],
          [7, 0],
        ]
      : [
          [0, 1],
          [2, 3],
          [4, 5],
          [6, 7],
          [0, 2],
          [4, 6],
          [0, 4],
        ];
  let simple = singletonLists(),
    weighted = singletonLists();
  const frames: UnionFrame[] = [];
  function record(title: string, detail: string) {
    frames.push({
      title,
      detail,
      simple,
      weighted,
      active: frames.length,
      values: {
        'Semplice · aggiornamenti del passo': simple.changed.length,
        'Pesata · aggiornamenti del passo': weighted.changed.length,
        'Semplice · aggiornamenti totali': simple.total,
        'Pesata · aggiornamenti totali': weighted.total,
        'Insiemi rimasti': simple.sizes.filter(Boolean).length,
      },
    });
  }
  record(
    'Otto liste circolari',
    'MAKE-SET crea otto singoletti. In ciascuno, l’elemento è rappresentante e successore di sé stesso.',
  );
  for (const pair of [...pairs, [0, 7] as Pair]) {
    const [x, y] = pair;
    const sizeX = simple.sizes[simple.rep[x]],
      sizeY = simple.sizes[simple.rep[y]];
    simple = unite(simple, pair, false);
    weighted = unite(weighted, pair, true);
    const detail = simple.splice
      ? `Le liste hanno ${sizeX} e ${sizeY} elementi. La semplice riscrive ${simple.changed.length} riferimenti nella seconda lista, la pesata ${weighted.changed.length} nella lista assorbita. Ciascuna scambia poi due collegamenti successore.`
      : 'I due elementi appartengono già allo stesso insieme. La guardia lascia intatti i puntatori e il contatore rimane fermo.';
    record(`UNION(${x + 1}, ${y + 1})`, detail);
  }
  return frames;
}
