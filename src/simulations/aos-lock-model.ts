export type Protocol = 'mutex' | 'NPP' | 'HLP' | 'PIP' | 'PCP';
type Task = 1 | 2 | 3;
type State = {
  title: string;
  detail: string;
  cpu: Task | null;
  ready: Task[];
  blocked: Task[];
  done: Task[];
  ownerA: Task | null;
  ownerB: Task | null;
  boost: Task | null;
};

const initial: State = {
  title: '',
  detail: '',
  cpu: null,
  ready: [],
  blocked: [],
  done: [],
  ownerA: null,
  ownerB: null,
  boost: null,
};

export function inversionTrace(protocol: Protocol, usesLock: boolean) {
  const elevated = protocol === 'NPP' || (protocol === 'HLP' && usesLock);
  const inherits = protocol === 'PIP' || protocol === 'PCP';
  const frames: State[] = [];
  function event(title: string, detail: string, changes: Partial<State>) {
    frames.push({ ...(frames.at(-1) ?? initial), title, detail, ...changes });
  }

  event(
    'τ3 acquisisce A',
    elevated
      ? 'Il protocollo eleva subito τ3 a P1. τ3 esegue la prima unità della sezione critica.'
      : 'τ3 esegue la prima unità della sezione critica a priorità P3.',
    {
      cpu: 3,
      ownerA: 3,
      boost: elevated ? 1 : null,
    },
  );
  if (elevated) {
    event(
      'τ1 resta pronto',
      'A t = 1 la priorità attiva di τ3 è già P1. A parità di priorità continua il titolare.',
      {
        ready: [1],
      },
    );
    event(
      'A torna libero',
      'A t = 3 τ3 rilascia A. τ1 ha atteso due unità prima di iniziare il codice ordinario.',
      {
        cpu: 1,
        ready: [2],
        ownerA: null,
        boost: null,
        done: [3],
      },
    );
  } else {
    event(
      'τ1 interrompe τ3',
      'A t = 1 τ1 esegue il codice ordinario. τ3 resta pronto e conserva A.',
      {
        cpu: 1,
        ready: [3],
      },
    );
    if (usesLock) {
      event(
        'Blocco diretto',
        inherits
          ? 'A t = 2 τ1 chiede A e si sospende. τ3 eredita P1 e riprende la sezione critica.'
          : 'A t = 2 τ1 chiede A e si sospende. τ3 riprende a priorità P3.',
        {
          cpu: 3,
          ready: [],
          blocked: [1],
          boost: inherits ? 1 : null,
        },
      );
      if (inherits) {
        event(
          'Push-through',
          'A t = 3 τ2 arriva e resta pronto. τ3 esegue a P1 e completa la sezione.',
          {
            ready: [2],
          },
        );
      } else {
        event(
          'Inversione di priorità',
          'A t = 3 τ2 interrompe τ3 per quattro unità. τ1 aspetta ancora A.',
          {
            cpu: 2,
            ready: [3],
          },
        );
        event(
          'τ3 riprende',
          'A t = 7 τ2 ha finito. τ3 può eseguire l’ultima unità prima di liberare A.',
          {
            cpu: 3,
            ready: [],
            done: [2],
          },
        );
      }
      event(
        'A passa a τ1',
        inherits
          ? 'A t = 4 τ3 libera A e τ1 lo acquisisce. Il blocco è durato due unità.'
          : 'A t = 8 τ3 libera A e τ1 lo acquisisce. Il blocco è durato sei unità.',
        {
          cpu: 1,
          blocked: [],
          boost: null,
          ownerA: 1,
          done: inherits ? [3] : [2, 3],
        },
      );
    } else {
      event(
        'τ1 termina senza chiedere A',
        'A t = 3 τ1 ha completato il codice ordinario. τ2 può eseguire mentre τ3 detiene ancora A.',
        {
          cpu: 2,
          ready: [3],
          done: [1],
        },
      );
      event(
        'τ3 completa la sezione',
        'τ2 termina. τ3 riprende e libera A al termine della sezione critica.',
        {
          cpu: 3,
          ready: [],
          done: [1, 2],
        },
      );
    }
  }
  if (elevated && usesLock) {
    event(
      'τ1 acquisisce A',
      'Il codice ordinario è terminato. A è libero e τ1 può entrare subito nella sezione critica.',
      {
        ownerA: 1,
      },
    );
  }
  if (frames.at(-1)?.ready.includes(2)) {
    event('τ2 esegue', 'τ1 ha finito e non detiene più risorse. Lo scheduler seleziona τ2.', {
      ownerA: null,
      cpu: 2,
      ready: [],
      done: [1, 3],
    });
  }
  event(
    'Tutti i task sono terminati',
    'A è libero. Il ritardo di τ1 dipende dal protocollo e dall’uso della risorsa.',
    {
      cpu: null,
      ownerA: null,
      done: [1, 2, 3],
    },
  );
  return frames;
}

export function nestedTrace(pcp: boolean): State[] {
  const first: State = {
    ...initial,
    title: 'τ2 acquisisce B',
    detail: 'Entrambi i task usano A e B. I due tetti valgono P1.',
    cpu: 2,
    ownerB: 2,
  };
  const second: State = {
    ...first,
    title: 'τ1 interrompe τ2',
    detail: 'τ1 esegue il codice ordinario. τ2 resta pronto con B.',
    cpu: 1,
    ready: [2],
  };
  if (!pcp) {
    const third: State = {
      ...second,
      title: 'τ1 acquisisce A',
      detail: 'A è libero. Con PIP la richiesta è ammessa.',
      ownerA: 1,
    };
    const fourth: State = {
      ...third,
      title: 'τ1 attende B',
      detail: 'τ1 conserva A. τ2 eredita P1 e riprende con B.',
      cpu: 2,
      ready: [],
      blocked: [1],
      boost: 1,
    };
    return [
      first,
      second,
      third,
      fourth,
      {
        ...fourth,
        title: 'Deadlock',
        detail: 'τ2 chiede A. Entrambi sono sospesi e nessuno può raggiungere il rilascio.',
        cpu: null,
        blocked: [1, 2],
      },
    ];
  }
  const third: State = {
    ...second,
    title: 'Blocco per tetto',
    detail:
      'A è libero, ma P1 non supera il tetto di B. τ1 si sospende senza prendere A. τ2 eredita P1.',
    cpu: 2,
    ready: [],
    blocked: [1],
    boost: 1,
  };
  return [
    first,
    second,
    third,
    {
      ...third,
      title: 'τ2 acquisisce A',
      detail:
        'B è un lock proprio e viene escluso dal confronto. Nessun altro task detiene risorse.',
      ownerA: 2,
    },
    {
      ...third,
      title: 'τ2 rilascia A',
      detail: 'τ2 mantiene B e la priorità ereditata. τ1 deve attendere ancora.',
    },
    {
      ...initial,
      title: 'τ1 acquisisce A',
      detail: 'τ2 ha rilasciato B. Il tetto ostativo è scomparso e τ1 può entrare.',
      cpu: 1,
      ready: [2],
      ownerA: 1,
    },
    {
      ...initial,
      title: 'τ1 acquisisce B',
      detail: 'τ1 possiede anche A. Le due sezioni possono essere completate in ordine inverso.',
      cpu: 1,
      ready: [2],
      ownerA: 1,
      ownerB: 1,
    },
    {
      ...initial,
      title: 'τ2 riprende',
      detail: 'τ1 ha rilasciato B e poi A. τ2 può completare il codice ordinario.',
      cpu: 2,
      done: [1],
    },
    {
      ...initial,
      title: 'Tutti i task sono terminati',
      detail: 'Entrambe le risorse sono libere. Il controllo del tetto ha impedito il ciclo.',
      done: [1, 2],
    },
  ];
}
