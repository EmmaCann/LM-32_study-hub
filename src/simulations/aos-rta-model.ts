const interferers = [
  { id: 'A', cost: 1, period: 3 },
  { id: 'B', cost: 2, period: 5 },
];
const ownCost = 2;

export function responseSteps(deadline: number) {
  const jobs = interferers.flatMap((task, row) =>
    Array.from({ length: Math.ceil(deadline / task.period) }, (_, index) => ({
      id: `${task.id}${index + 1}`,
      row,
      release: index * task.period,
      cost: task.cost,
    })),
  );
  const steps = [];
  let window = ownCost;
  for (;;) {
    const contributions = interferers.map((task) => Math.ceil(window / task.period) * task.cost);
    const next = ownCost + contributions.reduce((sum, amount) => sum + amount, 0);
    steps.push({ window, next, contributions });
    if (next === window || next > deadline) break;
    window = next;
  }
  return { jobs, steps, ownCost };
}
