import { test, expect } from '@playwright/test';
import { getTopics } from '../src/lib/content';

test('lezione: PDF automatico, indice e cambio lezione senza caricamenti manuali', async ({
  page,
  request,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/percorso/aos-lezione-01');
  await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible({ timeout: 30000 });
  await expect(
    page.locator('.desk-panel:not([hidden])').getByLabel('Pagina PDF', { exact: true }),
  ).toHaveValue('1');
  await expect(page.locator('.lesson-desk input[type=file]')).toHaveCount(0);
  const source = await request.get('/notes/aos-lezione-01-appunti.pdf');
  expect(source.status()).toBe(200);
  expect(source.headers()['content-type']).toContain('application/pdf');
  const index = await request.get('/notes/index.json');
  expect((await index.json()).documents).toHaveLength(33);
  if (testInfo.project.name === 'webkit-ipad')
    await page.getByRole('button', { name: 'Indice della lezione', exact: true }).click();
  await page
    .locator('.desk-outline-scroll')
    .getByRole('button', { name: /POPF e il limite di x86 classico/ })
    .click();
  await expect(
    page.locator('.desk-panel:not([hidden])').getByLabel('Pagina PDF', { exact: true }),
  ).toHaveValue('9');
  await page.getByLabel('Cambia lezione', { exact: true }).selectOption('aos-lezione-12');
  await expect(page).toHaveURL(/aos-lezione-12$/);
  await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Lezione 12 - Driver mailbox', exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath('lesson-workspace.png'), fullPage: false });
});

test('comprensione conservata: errori, frammento C, completamento, persistenza e backup', async ({
  page,
}) => {
  await page.goto('/percorso/aos-lezione-01?view=check');
  const section = page.locator('.study-activity');
  await section.nth(0).getByLabel('Vero', { exact: true }).check();
  await section.nth(0).getByRole('button', { name: 'Verifica attività' }).click();
  await expect(section.nth(0).getByRole('status')).toContainText('Da rivedere');
  await section.nth(0).getByLabel('Falso', { exact: true }).check();
  await section.nth(0).getByRole('button', { name: 'Verifica attività' }).click();
  await section.nth(1).getByLabel('KVM', { exact: true }).check();
  await section.nth(1).getByRole('button', { name: 'Verifica attività' }).click();
  await section.nth(2).locator('.cm-content').fill('virtual_if=(flags >> 9) & 1u;');
  await section.nth(2).getByRole('button', { name: 'Verifica attività' }).click();
  await expect(
    page.getByRole('heading', { name: 'Lezione completata', exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Lezione completata', exact: true }),
  ).toBeVisible();
  await page.goto('/percorso');
  await page.getByText('Gestisci backup e progressi', { exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Esporta progressi', exact: true }).click();
  const file = await download;
  expect(await file.path()).toBeTruthy();
  await page.getByLabel('Importa backup progressi').setInputFiles({
    name: 'invalido.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"schemaVersion":50}'),
  });
  await expect(
    page.getByText('Backup non valido o troppo grande.', { exact: false }),
  ).toBeVisible();
});

test('car: codice e animazione nella lezione, teoria caricata al punto giusto', async ({
  page,
}, testInfo) => {
  await page.goto('/percorso/aos-lezioni-09-10?view=code');
  const completion = page.locator('#car-clone');
  await expect(completion.getByLabel('Namespace PID', { exact: true })).toBeEnabled();
  await completion.getByRole('button', { name: 'Correggi i campi', exact: true }).click();
  await expect(completion.getByRole('status')).toContainText('0/3 campi corretti');
  await completion.getByLabel('Namespace PID', { exact: true }).fill('CLONE_NEWPID');
  await completion.getByLabel('Namespace mount', { exact: true }).fill('CLONE_NEWNS');
  await completion.getByLabel('Segnale al padre', { exact: true }).fill('SIGCHLD');
  await completion.getByRole('button', { name: 'Correggi i campi', exact: true }).click();
  await expect(completion.getByRole('status')).toContainText('3/3 campi corretti');
  await page.locator('.desk-tabs button').filter({ hasText: 'Laboratori' }).click();
  await expect(page.locator('.desk-live-lab .aos-lab')).toBeVisible();
  await expect(page.locator('.desk-context canvas')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.desk-context').getByLabel('Pagina PDF', { exact: true })).toHaveValue(
    '8',
  );
  await page.locator('.desk-live-lab button[aria-label="Avanti"]').click();
  await expect(page.locator('.desk-live-lab button[aria-label="Indietro"]')).toBeEnabled();
  await page.getByRole('button', { name: 'Nascondi teoria affiancata', exact: true }).click();
  await expect(page.locator('.desk-context')).toHaveCount(0);
  await page.getByRole('button', { name: 'Mostra teoria affiancata', exact: true }).click();
  await expect(page.locator('.desk-context canvas')).toBeVisible();
  expect(page.url()).toContain('/percorso/aos-lezioni-09-10');
  await expect(page.locator('.desk-context').getByRole('status')).toContainText('Pagina 8 di');
  await page.screenshot({ path: testInfo.outputPath('car-integrated.png'), fullPage: false });
});

test('C++ reale integrato: soluzione verificata, bozza salvata e attività registrata', async ({
  page,
}) => {
  const topic = getTopics().find((t) => t.manifest.id === 'cpp-l01-tipi-memoria')!;
  const exercise = topic.exercises[0];
  await page.goto('/percorso/cpp-lezione-01?view=code');
  await expect(page.locator('.desk-code .cm-content')).toBeVisible();
  await page.locator('.desk-code .cm-content').fill(exercise.solution);
  await page.getByRole('button', { name: 'Verifica esercizio', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Esercizio superato', exact: true })).toBeVisible({
    timeout: 110000,
  });
  await page.locator('.desk-tabs button').filter({ hasText: 'Verifica' }).click();
  await expect(page.locator(`#${exercise.id}`)).toContainText('Superata');
  await expect(page.getByRole('heading', { name: 'Lezione completata', exact: true })).toHaveCount(
    0,
  );
  await page.reload();
  await page.locator('.desk-tabs button').filter({ hasText: 'Codice' }).click();
  await expect(page.locator('.desk-code .cm-content')).toContainText('void aumenta');
});

test('ricerca negli appunti inclusi: dal concetto alla pagina, nessuna selezione di file', async ({
  page,
}) => {
  await page.goto('/ricerca');
  await page.getByLabel('Cerca in tutti i contenuti').fill('POPF');
  await page.getByLabel('Filtra ricerca per tipo').selectOption('PDF');
  await page.getByLabel('Filtra ricerca per materia').selectOption('aos');
  await expect(page.locator('.list-row').first()).toBeVisible();
  await page.locator('.list-row').first().click();
  await expect(page).toHaveURL(/\/percorso\/aos-/);
  await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible();
  await expect(page.locator('.lesson-desk input[type=file]')).toHaveCount(0);
});

test('home, tema e spazi di studio responsive: desktop, iPad e telefono', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.getByRole('main').getByRole('link', { name: 'Il mio studio', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Il mio studio' })).toBeVisible();
  await expect(page.locator('.portal-course')).toHaveCount(5);
  await page.screenshot({ path: testInfo.outputPath('portal-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Tema scuro', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({ path: testInfo.outputPath('portal-dark.png'), fullPage: false });
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 1024 });
    for (const route of [
      '/',
      '/aos',
      '/percorso/aos-lezione-01',
      '/percorso/cpp-lezione-01?view=code',
    ]) {
      await page.goto(route);
      // Let Next prefetch finish before the next full-document navigation.
      // WebKit reports canceled document fetches as access-control page errors.
      await page.waitForLoadState('networkidle');
      if (route === '/percorso/aos-lezione-01')
        await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible();
      else if (route.includes('view=code'))
        await expect(page.locator('.desk-code .cm-content')).toBeVisible();
      else await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `${route} ${width}`,
      ).toBeTruthy();
    }
  }
  await page.goto('/percorso/aos-lezione-01');
  await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('lesson-mobile.png'), fullPage: false });
  expect(errors).toEqual([]);
});

test('Algoritmi 11: PDF affiancato, BFS, DFS e ordinamento topologico', async ({ page }) => {
  await page.goto('/percorso/algoritmi-lezione-11');
  await expect(page.getByRole('heading', { name: /Foreste Union–Find e visite dei grafi/ })).toBeVisible();
  await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible();
  await page.locator('.desk-tabs button').filter({ hasText: 'Laboratori' }).click();
  const lab = page.locator('.desk-live-lab #visite');
  await expect(lab.getByRole('heading', { name: 'Coda, stack e ordine topologico' })).toBeVisible();
  await expect(page.locator('.desk-context').getByLabel('Pagina PDF')).toHaveValue('5');

  const next = lab.getByRole('button', { name: 'Avanti', exact: true });
  await next.click();
  await expect(lab.getByText('Coda: A', { exact: true })).toBeVisible();

  await lab.getByLabel('Vertice iniziale').selectOption('F');
  await next.click();
  await expect(lab.getByText('Coda: F', { exact: true })).toBeVisible();

  const algorithm = lab.getByLabel('Algoritmo');
  await algorithm.selectOption('dfs');
  await next.click();
  await expect(lab.getByText('Stack: F', { exact: true })).toBeVisible();

  await algorithm.selectOption('topological');
  const timeline = lab.getByRole('slider', { name: 'Passaggio' });
  await timeline.focus();
  await timeline.press('End');
  await expect(lab.getByRole('heading', { name: 'Visita completata' })).toBeVisible();
  await expect(lab.getByText('Per ogni arco, l’origine precede la destinazione')).toBeVisible();
  await expect(lab.locator('.theatre-checks').getByLabel('Rispettata')).toBeVisible();
});

test('AOS eBPF: appunti affiancati e due esiti del verifier', async ({ page }) => {
  await page.goto('/percorso/aos-lezione-15-ebpf');
  await expect(page.getByRole('heading', { name: /Introduzione a eBPF/ })).toBeVisible();
  await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible();
  await page.locator('.desk-tabs button').filter({ hasText: 'Laboratori' }).click();
  const lab = page.locator('.desk-live-lab #ciclo-ebpf');
  await expect(lab.getByRole('heading', { name: 'eBPF: dal load al tracepoint' })).toBeVisible();
  await expect(page.locator('.desk-context').getByLabel('Pagina PDF')).toHaveValue('2');

  const next = lab.getByRole('button', { name: 'Avanti', exact: true });
  for (let step = 0; step < 4; step++) await next.click();
  await expect(lab.getByRole('heading', { name: 'Programma caricato' })).toBeVisible();
  await expect(lab.getByText('Il tracepoint non esegue il programma')).toBeVisible();
  await next.click();
  await expect(lab.getByText('Il link è attivo')).toBeVisible();
  await next.click();
  await next.click();
  await expect(lab.getByRole('heading', { name: 'Aggiornamento della mappa' })).toBeVisible();

  await lab.getByLabel('Controllo del puntatore').selectOption('assente');
  for (let step = 0; step < 3; step++) await next.click();
  await expect(lab.getByRole('heading', { name: 'Caricamento rifiutato' })).toBeVisible();
  await expect(next).toBeDisabled();
});

test('AOS e Real-time hanno elenchi e navigazione tra lezioni separati', async ({ page }) => {
  await page.goto('/aos');
  const map = page.getByRole('region', { name: 'Mappa del percorso' });
  await expect(map.getByRole('link', { name: /Introduzione a eBPF/ })).toBeVisible();
  await expect(map.locator('[data-lesson="aos-lezione-15-ebpf"] .map-node')).toHaveText('15');
  await expect(map.getByRole('link', { name: /Real-time/ })).toHaveCount(0);

  await page
    .getByRole('navigation', { name: 'Navigazione principale' })
    .getByRole('link', { name: 'Real-time', exact: true })
    .click();
  await expect(page).toHaveURL(/\/aos\/realtime$/);
  await expect(map.locator('.map-node')).toHaveText(['01', '03', '04', '05', '06']);
  await map.getByRole('link', { name: /Lezione 3 Real-time/ }).click();
  const select = page.getByLabel('Cambia lezione');
  await expect(select.locator('option')).toHaveCount(5);
  await expect(page.getByRole('link', { name: 'Il percorso', exact: true })).toHaveAttribute(
    'href',
    '/aos/realtime',
  );
  await expect(page.getByRole('link', { name: 'Prossima lezione' })).toHaveAttribute(
    'href',
    '/percorso/aos-lezione-4-realtime',
  );
  await expect(page.getByRole('link', { name: 'Real-time', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await page.goto('/percorso/aos-lezione-15-ebpf');
  await expect(
    page.getByLabel('Cambia lezione').locator('option', { hasText: 'Real-time' }),
  ).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Prossima lezione' })).toHaveCount(0);

  await page.goto('/percorso');
  await page.getByRole('button', { name: 'Real-time', exact: true }).click();
  await expect(map.locator('.map-node')).toHaveText(['01', '03', '04', '05', '06']);
});

test('AOS Realtime 4: appunti, confronto RM/DM/EDF e potatura di Bratley', async ({ page }) => {
  await page.goto('/percorso/aos-lezione-4-realtime');
  await expect(page.getByRole('heading', { name: /Scheduling periodico/ })).toBeVisible();
  await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible();
  await page.locator('.desk-tabs button').filter({ hasText: 'Laboratori' }).click();
  const context = page.locator('.desk-context').getByLabel('Pagina PDF');
  await expect(context).toHaveValue('4');

  const periodic = page.locator('.desk-live-lab #periodici');
  const next = periodic.getByRole('button', { name: 'Avanti', exact: true });
  for (let step = 0; step < 6; step++) await next.click();
  await expect(periodic.getByRole('heading', { name: 'Deadline mancata' })).toBeVisible();
  await expect(periodic.getByText('Miss: B1')).toBeVisible();

  const policy = periodic.getByLabel('Politica');
  await policy.selectOption('edf');
  await periodic.getByRole('slider', { name: 'Passaggio' }).press('End');
  await expect(periodic.getByText('Nessun miss fino al cursore')).toBeVisible();
  await periodic.getByLabel('Task set').selectOption('constrained');
  await policy.selectOption('dm');
  await expect(periodic.getByText('B1 esegue in [0, 1).')).toBeVisible();

  await page.getByRole('button', { name: 'Bratley e potatura' }).click();
  await expect(context).toHaveValue('1');
  const bratley = page.locator('.desk-live-lab #bratley');
  await bratley.getByRole('button', { name: 'Avanti', exact: true }).click();
  await expect(bratley.getByRole('heading', { name: 'Ramo potato' })).toBeVisible();
  await bratley.getByRole('slider', { name: 'Passaggio' }).press('End');
  await expect(bratley.getByRole('heading', { name: 'Schedule fattibile' })).toBeVisible();
});

test('AOS Realtime 3: PDF affiancato ed EDF con attesa pianificata', async ({ page }) => {
  await page.goto('/percorso/aos-lezione-15');
  await expect(page.getByRole('heading', { name: /Lezione 3 Real-time/ })).toBeVisible();
  await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible();
  await page.locator('.desk-tabs button').filter({ hasText: 'Laboratori' }).click();
  const lab = page.locator('.desk-live-lab #edf');
  await expect(lab.getByRole('heading', { name: 'EDF, preemption e CPU idle' })).toBeVisible();
  await expect(page.locator('.desk-context').getByLabel('Pagina PDF')).toHaveValue('7');

  const next = lab.getByRole('button', { name: 'Avanti', exact: true });
  await next.click();
  await expect(lab.getByText(/J1 torna in coda/)).toBeVisible();

  await lab.getByLabel('Scenario').selectOption('idle');
  const strategy = lab.getByLabel('Strategia');
  await strategy.selectOption('non-preemptive');
  for (let step = 0; step < 5; step++) await next.click();
  await expect(lab.getByText('Deadline 5 superata', { exact: true })).toBeVisible();

  await strategy.selectOption('planned-idle');
  await expect(lab.getByText(/lascia la CPU libera anche se J1 è pronto/)).toBeVisible();
  for (let step = 0; step < 9; step++) await next.click();
  await expect(lab.getByText('Fine a 4 · deadline 5', { exact: true })).toBeVisible();
  await expect(lab.getByText('Fine a 9 · deadline 10', { exact: true })).toBeVisible();
});

test('nuove lezioni AOS: appunti, sequenza IRQ e confronto delle deadline', async ({ page }) => {
  for (const lesson of [13, 14]) {
    await page.goto(`/percorso/aos-lezione-${lesson}`);
    await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible({ timeout: 30000 });
    if (lesson === 14) {
      await expect(page.getByRole('heading', { name: /Lezione 1-2 Real-time/ })).toBeVisible();
      const index = await page.request.get('/notes/index.json');
      expect(
        (await index.json()).documents.find(
          (entry: { lessonId: string }) => entry.lessonId === 'aos-lezione-14',
        ).pages,
      ).toHaveLength(13);
    }
    await page.locator('.desk-tabs button').filter({ hasText: 'Laboratori' }).click();
    const lab = page.getByRole('region', { name: 'Laboratori della lezione' });

    if (lesson === 13) {
      const next = lab.getByRole('button', { name: 'Avanza' });
      await next.click();
      await expect(
        lab.getByRole('heading', { name: 'Il sensore segnala una misura pronta' }),
      ).toBeVisible();
      await lab.getByRole('button', { name: 'Ricomincia' }).click();
      await expect(lab.getByRole('button', { name: 'Indietro' })).toBeDisabled();
    } else {
      await expect(lab.locator('.desk-context').getByLabel('Pagina PDF')).toHaveValue('11');
      await expect(lab.getByText(/τ₁ rispetta la deadline/)).toBeVisible();
      await lab.getByRole('button', { name: 'Velocità doppia' }).click();
      await expect(lab.getByText(/τ₁ manca la deadline/)).toBeVisible();
      await expect(lab.getByText(/Completa a t = 10,5/)).toBeVisible();
    }
  }
});

test('Algoritmi 6: appunti BST e cancellazione di un nodo con due figli', async ({ page }) => {
  await page.goto('/percorso/algoritmi-lezione-06');
  await expect(page.locator('.desk-panel:not([hidden]) canvas')).toBeVisible({ timeout: 30000 });
  await page.locator('.desk-tabs button').filter({ hasText: 'Laboratori' }).click();
  await page.getByRole('button', { name: 'BST: ricerca, inserimento e cancellazione' }).click();
  const lab = page.getByRole('region', { name: 'BST: ricerca, inserimento e cancellazione' });
  await lab.getByRole('button', { name: 'Cancella' }).click();
  await expect(lab.getByRole('status')).toContainText('Il successore 17 prende il posto di 15');
  await expect(lab.getByText('3, 6, 7, 13, 17, 18, 20')).toBeVisible();
  await lab.getByRole('spinbutton').fill('9');
  await lab.getByRole('button', { name: 'Inserisci' }).click();
  await lab.getByRole('button', { name: 'Cerca' }).click();
  await expect(lab.getByRole('status')).toContainText('17 → 6 → 7 → 13 → 9');
});
