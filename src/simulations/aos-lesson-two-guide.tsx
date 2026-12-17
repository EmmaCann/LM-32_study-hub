const guides = {
  decode: [
    'Parti da 0x002080B3. All’opcode osserva 0x33. Il passo successivo sposta a destra il campo rd e la maschera lascia il valore 1.',
    'Passa a 0x003101B3 e segui gli stessi campi. Confronta rd, rs1 e rs2. Opcode, funct3 e funct7 identificano ancora ADD.',
  ],
  cache: [
    'Imposta n iniziale a 2. Con l’interprete, segui il salto da 0x0C a 0x04. Alla seconda visita il ramo prosegue a 0x10 perché x2 è sceso a zero.',
    'Ripeti con Cache e poi con Cache + block chaining. In tutte le prove x1 termina a 3. Confronta il numero di decodifiche e di ricerche del dispatcher.',
  ],
  timer: [
    'Parti da 100 MIPS e 1000 ms per TIM2. Avanza fino al primo update e segui l’evento che accende il LED. Il secondo update lo spegne.',
    'Imposta 50 MIPS lasciando TIM2 a 1000 ms. Il carico passa da 60 a 120 ms virtuali. Cambia poi il periodo a 500 ms e osserva che ora il ciclo del LED dura 1000 ms virtuali.',
  ],
};

export function LessonTwoGuide({ example }: { example: keyof typeof guides }) {
  return (
    <details open>
      <summary>Guida al laboratorio</summary>
      <ol>
        {guides[example].map((instruction) => <li key={instruction}>{instruction}</li>)}
      </ol>
    </details>
  );
}
