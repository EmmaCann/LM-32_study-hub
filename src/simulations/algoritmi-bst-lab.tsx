'use client';

import { useState } from 'react';

type Node = { key: number; left: Tree; right: Tree };
type Tree = Node | null;

function insert(tree: Tree, key: number): Node {
  if (!tree) return { key, left: null, right: null };
  if (key < tree.key) return { ...tree, left: insert(tree.left, key) };
  if (key > tree.key) return { ...tree, right: insert(tree.right, key) };
  return tree;
}

function minimum(tree: Node): number {
  return tree.left ? minimum(tree.left) : tree.key;
}

function remove(tree: Tree, key: number): Tree {
  if (!tree) return null;
  if (key < tree.key) return { ...tree, left: remove(tree.left, key) };
  if (key > tree.key) return { ...tree, right: remove(tree.right, key) };
  if (!tree.left) return tree.right;
  if (!tree.right) return tree.left;
  const successor = minimum(tree.right);
  return { ...tree, key: successor, right: remove(tree.right, successor) };
}

function inorder(tree: Tree): number[] {
  return tree ? [...inorder(tree.left), tree.key, ...inorder(tree.right)] : [];
}

const initialTree = [15, 6, 18, 3, 7, 17, 20, 13].reduce<Tree>(insert, null);

function Branch({ tree, path }: { tree: Node; path: number[] }) {
  return (
    <>
      <strong className={path.includes(tree.key) ? 'rounded bg-sky-100 px-1 text-sky-950' : ''}>
        {tree.key}
      </strong>
      {(tree.left || tree.right) && (
        <ul className="ml-3 border-l pl-3">
          <li>Sinistra · {tree.left ? <Branch tree={tree.left} path={path} /> : '∅'}</li>
          <li>Destra · {tree.right ? <Branch tree={tree.right} path={path} /> : '∅'}</li>
        </ul>
      )}
    </>
  );
}

export function AlgoritmiBstLab({ title }: { title: string }) {
  const [tree, setTree] = useState(initialTree);
  const [key, setKey] = useState('15');
  const [path, setPath] = useState<number[]>([]);
  const [message, setMessage] = useState('');
  const value = Number(key);
  const valid = key.trim() !== '' && Number.isInteger(value) && value >= 0 && value <= 99;

  function apply(operation: 'search' | 'insert' | 'remove') {
    const visited: number[] = [];
    let current = tree;
    while (current) {
      visited.push(current.key);
      if (value === current.key) break;
      current = value < current.key ? current.left : current.right;
    }

    const trace = visited.length ? `Cammino: ${visited.join(' → ')}. ` : '';
    setPath(visited);
    if (operation === 'search') {
      setMessage(trace + (current ? 'Chiave trovata.' : 'Chiave assente.'));
    } else if (operation === 'insert') {
      setTree(insert(tree, value));
      setMessage(trace + (current ? 'La chiave è già presente.' : `Inserita la chiave ${value}.`));
    } else if (current) {
      const change =
        current.left && current.right
          ? `Due figli. Il successore ${minimum(current.right)} prende il posto di ${value}.`
          : current.left || current.right
            ? 'Un figlio. Il figlio prende il posto del nodo rimosso.'
            : 'Foglia. Il collegamento diventa vuoto.';
      setTree(remove(tree, value));
      setMessage(trace + change);
    } else {
      setMessage(trace + 'Chiave assente.');
    }
  }

  return (
    <section aria-label={title} className="space-y-4">
      <label className="flex flex-wrap items-center gap-2">
        Chiave (0–99)
        <input
          className="w-24 rounded border px-2 py-1"
          type="number"
          min="0"
          max="99"
          value={key}
          onChange={(event) => setKey(event.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="button" disabled={!valid} onClick={() => apply('search')}>
          Cerca
        </button>
        <button type="button" className="button" disabled={!valid} onClick={() => apply('insert')}>
          Inserisci
        </button>
        <button type="button" className="button" disabled={!valid} onClick={() => apply('remove')}>
          Cancella
        </button>
        <button
          type="button"
          className="button"
          onClick={() => {
            setTree(initialTree);
            setKey('15');
            setPath([]);
            setMessage('Albero iniziale ripristinato.');
          }}
        >
          Ripristina
        </button>
      </div>
      <p role="status">{message}</p>
      <div aria-label="Albero binario di ricerca">
        {tree ? <Branch tree={tree} path={path} /> : 'Albero vuoto'}
      </div>
      <p>
        <strong>Visita in ordine</strong> · {inorder(tree).join(', ') || '∅'}
      </p>
    </section>
  );
}
