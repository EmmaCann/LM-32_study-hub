export type Algorithm = 'bellman' | 'dijkstra';
export const vertices = ['S', 'A', 'B'];
export const infinity = Number.POSITIVE_INFINITY;

export function shortestPaths(weight: number, algorithm: Algorithm) {
  const edges = [[2, 1, weight], [0, 1, 2], [0, 2, 5]];
  const distance = [0, infinity, infinity];
  const parent = [-1, -1, -1];
  const settled: number[] = [];
  const snapshot = (message: string) => ({
    message, distance: [...distance], parent: [...parent], settled: [...settled],
  });
  const steps = [snapshot('Inizializza la sorgente S a zero e gli altri vertici a infinito.')];

  function relax([u, v, w]: number[]) {
    const candidate = distance[u] + w;
    const edge = `${vertices[u]} → ${vertices[v]}`;
    if (candidate < distance[v] && settled.includes(v)) {
      steps.push(snapshot(`${edge}: il candidato ${candidate} migliorerebbe la stima, ma il vertice è già definitivo. Qui l’ipotesi sui pesi è violata.`));
    } else if (candidate < distance[v]) {
      distance[v] = candidate;
      parent[v] = u;
      steps.push(snapshot(`${edge}: aggiorna la distanza a ${candidate} e il predecessore a ${vertices[u]}.`));
    } else {
      steps.push(snapshot(`${edge}: la stima resta invariata.`));
    }
  }

  if (algorithm === 'bellman') {
    for (let pass = 1; pass < vertices.length; pass++) {
      steps.push(snapshot(`Scansione ${pass} degli archi.`));
      edges.forEach(relax);
    }
    steps.push(snapshot('Controllo finale: nessun arco migliorabile, quindi nessun ciclo negativo raggiungibile.'));
  } else {
    while (settled.length < vertices.length) {
      const u = [0, 1, 2].filter(v => !settled.includes(v)).sort((a, b) => distance[a] - distance[b])[0];
      settled.push(u);
      steps.push(snapshot(`Estrai ${vertices[u]} con la stima minima ${distance[u]}.`));
      edges.filter(([from]) => from === u).forEach(relax);
    }
  }
  return steps;
}

export function floydWarshall(weight: number) {
  const d = [[0, 2, 5], [infinity, 0, infinity], [infinity, weight, 0]];
  const p = [[-1, 0, 0], [-1, -1, -1], [-1, 2, -1]];
  const snapshot = (k: number, changes: string[]) => ({
    k, changes, d: d.map(row => [...row]), p: p.map(row => [...row]),
  });
  const steps = [snapshot(-1, [])];
  for (let k = 0; k < vertices.length; k++) {
    const changes: string[] = [];
    for (let i = 0; i < vertices.length; i++) {
      for (let j = 0; j < vertices.length; j++) {
        const candidate = d[i][k] + d[k][j];
        if (candidate < d[i][j]) {
          changes.push(`${vertices[i]}→${vertices[j]}`);
          d[i][j] = candidate;
          p[i][j] = p[k][j];
        }
      }
    }
    steps.push(snapshot(k, changes));
  }
  return steps;
}
