/**
 * What each tour stop says, where it is, and the proof behind it. Every claim
 * must match the code or a document: docs/GUIDE-SCRIPT.md lists them, with
 * questions only the person who built this can answer. guide.test.tsx checks
 * that each page, button and linked file still exists.
 *
 * Written without "Dr." or other dots inside a sentence, because the words are
 * split at full stops to be read aloud and highlighted one sentence at a time.
 */
import type { Lang } from '../i18n'

export type StopId = 'home' | 'results' | 'prep' | 'messages' | 'settings' | 'log' | 'terms' | 'chart' | 'needs' | 'captions' | 'way' | 'sharing' | 'take' | 'billing' | 'family' | 'accounts'
export type TourId = 'highlights' | 'access' | 'security'
/**
 * The tours, in order. Highlights and Accessibility work from one account all
 * the way; Security and privacy changes account once, for its last stop. A stop
 * in no tour, such as the one on the sign-in page, is an extra.
 */
export const TOURS: Record<TourId, readonly StopId[]> = {
  highlights: ['home', 'results', 'prep', 'messages', 'settings', 'log'],
  access: ['settings', 'terms', 'chart', 'needs', 'captions', 'way'],
  security: ['sharing', 'take', 'billing', 'log', 'family'],
}
export const TOUR_IDS = Object.keys(TOURS) as TourId[]

/** Always in this order: what it is, one thing to try right there, the problem, the decision, how it was checked, and what a real portal would need. */
export const PARTS = ['what', 'try', 'problem', 'decision', 'checked', 'real'] as const
type Script = Record<(typeof PARTS)[number], string>
export interface Stop {
  page: 'home' | 'results' | 'appointments' | 'messages' | 'settings' | 'security' | 'medications' | 'choices' | 'record' | 'billing' | 'glossary' | 'signin'; item?: string
  /** Opens on the account holder's own record, whichever one is open now. */
  own?: boolean
  /** The demo account that has this stop, and why, when it isn't on the open page. */
  account: 'single' | 'parent' | 'sharing'; why?: Record<Lang, string>
  /** The controls to try run across the page, so on a wide screen the popup goes to the far side. */
  clear?: boolean
  title: Record<Lang, string>; say: Record<Lang, Script>; proof: { code: string; test: string; doc: string }
}

export const STOPS: Record<StopId, Stop> = {
  home: {
    page: 'home', account: 'single',
    title: { en: 'One thing first', es: 'Primero, una sola cosa' },
    say: {
      en: {
        what: 'Home opens with one headline, then a short list of what is new or needs doing.',
        try: 'Choose the main button in this card, then come Home and see what is next.',
        problem: 'A portal can show dozens of things at once, and a worried patient has to work out which one matters.',
        decision: 'So the page leads with one item and one button to act on it. Everything else is a bulleted list, with the most pressing first. Color is used with care too. When nothing is owed, the balance looks calm instead of like a warning.',
        checked: 'Tests check that each item appears once, in the right order, and goes away when it has been handled.',
        real: 'In this demo, the headline is written by hand for each made-up patient. A real portal would need rules for choosing it, agreed with clinicians and tested with patients.',
      },
      es: {
        what: 'La página de inicio abre con un titular y luego una lista corta de lo que es nuevo o está pendiente.',
        try: 'Pulse el botón principal de esta tarjeta y luego vuelva a Inicio para ver qué sigue.',
        problem: 'Un portal puede mostrar decenas de cosas a la vez, y un paciente preocupado tiene que averiguar cuál importa.',
        decision: 'Por eso la página empieza con una sola cosa y un botón para actuar. Todo lo demás es una lista con viñetas, con lo más urgente primero. El color también se usa con cuidado. Cuando no se debe nada, el saldo se ve tranquilo y no como una alerta.',
        checked: 'Las pruebas comprueban que cada elemento aparece una vez, en el orden correcto, y desaparece cuando ya se atendió.',
        real: 'En esta demostración, el titular se escribe a mano para cada paciente inventado. Un portal real necesitaría reglas para elegirlo, acordadas con personal clínico y probadas con pacientes.',
      },
    },
    proof: { code: 'src/views/Home.tsx', test: 'src/home.test.tsx', doc: 'docs/superpowers/specs/2026-12-28-portal-features-plan.md' },
  },
  results: {
    page: 'results', account: 'single',
    title: { en: 'Easy-read notes', es: 'Notas de lectura fácil' },
    say: {
      en: {
        what: 'Every test result comes with a note in plain words, and this switch makes the notes even shorter.',
        try: 'Turn on Easy-read notes, then compare any note on this page.',
        problem: 'Patients often see a lab result before their doctor has called, as a report written for clinicians.',
        decision: 'Each note says what the test measures and where the number falls in the lab range. It does not diagnose, and it does not tell anyone to change a medicine. When a number is outside the range, the patient can book a follow-up right there. The note can also be read aloud.',
        checked: 'Tests check that every test in every demo record has an explanation, and that a test the portal does not know is never guessed at.',
        real: 'The notes are written for this demo. A real portal would have clinicians and patients review them.',
      },
      es: {
        what: 'Cada resultado viene con una nota en palabras sencillas, y este interruptor hace las notas aún más cortas.',
        try: 'Active Notas de lectura fácil y compare cualquier nota de esta página.',
        problem: 'Los pacientes suelen ver un resultado antes de que su médico les llame, como un informe escrito para personal clínico.',
        decision: 'Cada nota dice qué mide la prueba y dónde cae el número en el rango del laboratorio. No diagnostica ni le dice a nadie que cambie una medicina. Cuando un número está fuera del rango, el paciente puede pedir una cita de seguimiento ahí mismo. La nota también se puede leer en voz alta.',
        checked: 'Las pruebas comprueban que cada análisis de cada expediente de demostración tiene una explicación, y que el portal nunca adivina sobre uno que no conoce.',
        real: 'Las notas se escribieron para esta demostración. En un portal real las revisarían personal clínico y pacientes.',
      },
    },
    proof: { code: 'src/fhir/explain.ts', test: 'src/fhir/fhir.test.ts', doc: 'docs/CASE-STUDY.md' },
  },
  prep: {
    page: 'appointments', item: 'prep-a1', account: 'single',
    title: { en: 'An AI helper with limits', es: 'Un ayudante de IA con límites' },
    say: {
      en: {
        what: 'This page helps a patient get ready for a visit, using a simulated AI.',
        try: 'Start the list, then type “chest pain” where it asks what is on your mind.',
        problem: 'Visits are short, and it is easy to forget what you meant to ask.',
        decision: 'The AI gathers a short list from the record, and the patient edits it before anything is sent. The safety rules are fixed code, not left to the AI. The two notices never close and never move. Urgent words stop the AI and show how to reach 911. Questions about what a result means go to the practice.',
        checked: 'Tests try urgent phrases in English and Spanish, and a made-up medicine that has to be blocked.',
        real: 'No AI service is used here, so this does not show how well a real one performs. A live version would need a server, a privacy agreement and clinical review.',
      },
      es: {
        what: 'Esta página ayuda al paciente a prepararse para una cita, con una IA simulada.',
        try: 'Empiece la lista y escriba “dolor de pecho” donde pregunta qué le preocupa.',
        problem: 'Las citas son cortas y es fácil olvidar lo que uno quería preguntar.',
        decision: 'La IA reúne una lista corta del expediente, y el paciente la edita antes de enviar nada. Las reglas de seguridad son código fijo y no dependen de la IA. Los dos avisos nunca se cierran ni se mueven. Las palabras urgentes detienen la IA y muestran cómo comunicarse con el 911. Las preguntas sobre lo que significa un resultado van al consultorio.',
        checked: 'Las pruebas usan frases urgentes en inglés y español, y una medicina inventada que se debe bloquear.',
        real: 'Aquí no se usa ningún servicio de IA, así que esto no muestra qué tan bien funciona uno real. Una versión real necesitaría un servidor, un acuerdo de privacidad y una revisión clínica.',
      },
    },
    proof: { code: 'src/assistant/guard.ts', test: 'src/visit-prep.test.tsx', doc: 'docs/superpowers/specs/2026-12-28-visit-prep-design.md' },
  },
  messages: {
    page: 'messages', item: 'new', account: 'single',
    title: { en: '911 comes first', es: 'Primero, el 911' },
    say: {
      en: {
        what: 'This is the form for writing to the care team, and the emergency notice sits above the first question.',
        try: 'Choose a topic, and see who the message will go to.',
        problem: 'A message can wait hours for an answer, and someone with chest pain should not find that out after typing it.',
        decision: 'The notice comes before anything to fill in, so everyone meets it, including people using a screen reader. Then the patient picks a topic, and the form suggests who should get it. While someone types, the draft is encrypted on the device.',
        checked: 'A test checks that the 911 notice comes before the first question.',
        real: 'Messages go nowhere in this demo. A real portal would send them to a server and promise a reply time the clinic can keep.',
      },
      es: {
        what: 'Este es el formulario para escribir al equipo de atención, y el aviso de emergencia está encima de la primera pregunta.',
        try: 'Elija un tema y vea a quién se enviará el mensaje.',
        problem: 'Un mensaje puede esperar horas por una respuesta, y alguien con dolor de pecho no debería enterarse después de escribirlo.',
        decision: 'El aviso está antes de cualquier campo, para que todos lo encuentren, también quienes usan un lector de pantalla. Luego el paciente elige un tema y el formulario sugiere quién debe recibirlo. Mientras alguien escribe, el borrador se cifra en el dispositivo.',
        checked: 'Una prueba comprueba que el aviso del 911 está antes de la primera pregunta.',
        real: 'En esta demostración los mensajes no van a ningún lado. Un portal real los enviaría a un servidor y prometería un plazo de respuesta que la clínica pueda cumplir.',
      },
    },
    proof: { code: 'src/views/Messages.tsx', test: 'src/choices.test.tsx', doc: 'docs/superpowers/specs/2026-12-28-portal-features-plan.md' },
  },
  settings: {
    page: 'settings', account: 'single', clear: true,
    title: { en: 'Access for everyone', es: 'Acceso para todos' },
    say: {
      en: {
        what: 'Here patients set how the portal looks and reads, from text size and line spacing to high contrast and less motion.',
        try: 'Choose 200% under Text size, then turn on High contrast.',
        problem: 'People who are older, disabled or unwell may depend on a portal and still find it the hardest site they use.',
        decision: 'Accessibility is part of every step, not a pass at the end. The same goes for calling. No page leaves a phone call as the only way to reach the clinic.',
        checked: 'Automated checks run on every screen in English and Spanish, and new features are also tried in a real browser and by keyboard alone.',
        real: 'Automated checks do not find everything. Testing with screen readers, and with people who have disabilities, has not been done yet.',
      },
      es: {
        what: 'Aquí los pacientes eligen cómo se ve y se lee el portal, desde el tamaño del texto y el espacio entre líneas hasta el alto contraste y menos movimiento.',
        try: 'Elija 200% en Tamaño del texto y luego active Alto contraste.',
        problem: 'Las personas mayores, con discapacidad o enfermas pueden depender de un portal y aun así encontrarlo el sitio más difícil que usan.',
        decision: 'La accesibilidad es parte de cada paso, no una revisión al final. Lo mismo pasa con las llamadas. Ninguna página deja una llamada como la única forma de comunicarse con la clínica.',
        checked: 'Se hacen pruebas automáticas en cada pantalla, en inglés y español, y las funciones nuevas también se prueban en un navegador real y solo con el teclado.',
        real: 'Las pruebas automáticas no encuentran todo. Todavía no se ha probado con lectores de pantalla ni con personas con discapacidad.',
      },
    },
    proof: { code: 'src/views/Settings.tsx', test: 'src/a11y.test.tsx', doc: 'docs/ACCESSIBILITY.md' },
  },
  log: {
    page: 'security', account: 'single',
    title: { en: 'A log that shows tampering', es: 'Un registro que muestra alteraciones' },
    say: {
      en: {
        what: 'This log lists what was opened or changed in this session, by whom and when.',
        try: 'Choose Try tampering, and see the log find the change.',
        problem: 'Patients have good reason to ask who has looked at their record, and a log is only useful if nobody can quietly edit it.',
        decision: 'Each entry carries a fingerprint of the one before it. Change or remove an entry, and the fingerprints stop matching. Press "Try tampering" to see an edited copy get caught.',
        checked: 'Tests edit one entry and delete another, and the check has to find both.',
        real: 'Here the log lives in the browser and ends when the page closes. A real portal would write it on a server, in storage that cannot be rewritten.',
      },
      es: {
        what: 'Este registro muestra lo que se abrió o cambió en esta sesión, quién lo hizo y cuándo.',
        try: 'Pulse Intentar alterarlo y vea cómo el registro encuentra el cambio.',
        problem: 'Los pacientes tienen buenas razones para preguntar quién ha visto su expediente, y un registro solo sirve si nadie puede editarlo a escondidas.',
        decision: 'Cada entrada lleva una huella de la anterior. Si se cambia o se quita una entrada, las huellas dejan de coincidir. Pulse "Intentar alterarlo" para ver cómo se detecta una copia editada.',
        checked: 'Las pruebas editan una entrada y borran otra, y la comprobación tiene que encontrar las dos.',
        real: 'Aquí el registro vive en el navegador y termina cuando se cierra la página. Un portal real lo escribiría en un servidor, en un almacenamiento que no se puede reescribir.',
      },
    },
    proof: { code: 'src/security/audit.ts', test: 'src/security/security.test.ts', doc: 'docs/THREAT-MODEL.md' },
  },
  terms: {
    page: 'medications', account: 'single',
    title: { en: 'Definitions you can press', es: 'Definiciones que se pueden pulsar' },
    say: {
      en: {
        what: 'Medical words and short forms on this page have a dotted underline, and pressing one shows what it means.',
        try: 'Press Tab until you reach a word with dots under it, then press Enter.',
        problem: 'Medicine names and doses are hard to read, and looking them up means leaving the page.',
        decision: 'A definition opens with a button, not a hover tip, because hovering does not work on a phone or with a keyboard. Each term is marked once per section, so the page stays calm. The same definitions are in the glossary, for words inside links, where a button cannot go.',
        checked: 'Tests check that every abbreviation has a definition in both languages. They also check that a definition is announced when it opens and closes with Escape.',
        real: 'The definitions were written for this demo. A real portal would have clinicians and medical translators review them.',
      },
      es: {
        what: 'Las palabras médicas y las abreviaturas de esta página tienen un subrayado de puntos, y al pulsar una se ve lo que significa.',
        try: 'Pulse Tab hasta llegar a una palabra con puntos debajo y luego pulse Intro.',
        problem: 'Los nombres y las dosis de las medicinas son difíciles de leer, y buscarlos obliga a salir de la página.',
        decision: 'La definición se abre con un botón y no al pasar el ratón, porque eso no funciona en un teléfono ni con el teclado. Cada término se marca una vez por sección, para que la página siga tranquila. Las mismas definiciones están en el glosario, para las palabras dentro de enlaces, donde no cabe un botón.',
        checked: 'Las pruebas comprueban que cada abreviatura tiene una definición en los dos idiomas. También comprueban que la definición se anuncia al abrirse y se cierra con Escape.',
        real: 'Las definiciones se escribieron para esta demostración. En un portal real las revisarían personal clínico y traductores médicos.',
      },
    },
    proof: { code: 'src/components/Terms.tsx', test: 'src/terms.test.tsx', doc: 'docs/superpowers/specs/2026-12-28-definitions-design.md' },
  },
  chart: {
    page: 'results', item: 'a1c-table', account: 'single',
    title: { en: 'A chart in words', es: 'Una gráfica en palabras' },
    say: {
      en: {
        what: 'This chart follows one blood sugar measure over the past year.',
        try: 'Choose Show as a table to get the same numbers without the picture.',
        problem: 'A line on a chart says nothing to someone using a screen reader, and it can be hard to follow with low vision.',
        decision: 'So a sentence under the chart says which way the number is going, and from what to what. A button shows every value as a table. A status such as "High" is always written out, and color only repeats it. The line draws itself once, and not at all for someone who has asked for less motion.',
        checked: 'A test checks that the sentence says the right direction, and that the table holds every value on the chart.',
        real: 'This has not been tried with a screen reader yet. The steps for that test are written and still have to be run.',
      },
      es: {
        what: 'Esta gráfica sigue una medida de azúcar en la sangre durante el último año.',
        try: 'Pulse Mostrar como tabla para ver los mismos números sin la imagen.',
        problem: 'Una línea en una gráfica no le dice nada a quien usa un lector de pantalla, y puede ser difícil de seguir con baja visión.',
        decision: 'Por eso una frase debajo de la gráfica dice hacia dónde va el número, y de cuánto a cuánto. Un botón muestra todos los valores en una tabla. Un estado como "Alto" siempre se escribe, y el color solo lo repite. La línea se dibuja una vez, y no se anima para quien ha pedido menos movimiento.',
        checked: 'Una prueba comprueba que la frase indica la dirección correcta y que la tabla tiene todos los valores de la gráfica.',
        real: 'Todavía no se ha probado con un lector de pantalla. Los pasos de esa prueba están escritos y falta hacerla.',
      },
    },
    proof: { code: 'src/components/TrendTable.tsx', test: 'src/reading.test.tsx', doc: 'docs/superpowers/specs/2026-12-29-assistive-technology-plan.md' },
  },
  needs: {
    page: 'choices', item: 'needs', account: 'single', clear: true,
    title: { en: 'Ask once', es: 'Pedirlo una sola vez' },
    say: {
      en: {
        what: 'Here patients save how the clinic should reach them, and what help they need at visits.',
        try: 'Choose text or secure message only, then look at the foot of any page.',
        problem: 'Someone who needs a sign language interpreter should not have to ask again for every visit, or be told to call.',
        decision: 'The needs are saved once, then filled in at booking, at check-in and on every visit. Someone who chooses writing only sees texting before calling across the portal. An interpreter shows as requested until the clinic confirms, so nobody counts on one that was never booked.',
        checked: 'Tests enter the needs once and look for them on every visit. They also check that the activity log never says what the needs are.',
        real: 'The clinic\'s answer is simulated. A real portal would send these needs to the scheduling system, and limit which staff can see them.',
      },
      es: {
        what: 'Aquí los pacientes guardan cómo debe comunicarse la clínica con ellos y qué ayuda necesitan en las citas.',
        try: 'Elija solo mensaje de texto o mensaje seguro y mire el pie de cualquier página.',
        problem: 'Quien necesita un intérprete de lengua de señas no debería tener que pedirlo en cada cita, ni recibir como respuesta que llame.',
        decision: 'Las necesidades se guardan una vez y luego aparecen al reservar, al registrarse y en cada cita. Quien elige solo mensajes escritos ve los mensajes de texto antes que las llamadas en todo el portal. Un intérprete aparece como solicitado hasta que la clínica lo confirma, para que nadie cuente con uno que nunca se reservó.',
        checked: 'Las pruebas guardan las necesidades una vez y las buscan en cada cita. También comprueban que el registro de actividad nunca dice cuáles son.',
        real: 'La respuesta de la clínica es simulada. Un portal real enviaría estas necesidades al sistema de citas y limitaría qué personal puede verlas.',
      },
    },
    proof: { code: 'src/needs.ts', test: 'src/needs.test.tsx', doc: 'docs/superpowers/specs/2026-12-29-assistive-technology-plan.md' },
  },
  captions: {
    page: 'appointments', item: 'video-a2', account: 'single', clear: true,
    title: { en: 'Captions from the start', es: 'Subtítulos desde el principio' },
    say: {
      en: {
        what: 'This is a simulated video visit, starting with a check of the microphone, camera and captions.',
        try: 'Turn Bigger captions on, then join the visit and read along.',
        problem: 'A video visit can shut out someone who cannot hear, speak or be on camera.',
        decision: 'A confirmed sign language interpreter stays on screen, and the patient chooses who is largest. Captions are on from the start. They are real text, and each line waits until the patient is ready. A patient can type instead of talking, and can join without a camera or microphone. Typing urgent words brings up how to reach 911.',
        checked: 'Tests go through a whole call and check that the page never asks to use the camera or microphone.',
        real: 'Nobody is on the other end here. A real visit would need a video service with live captions, and a check of how accurate they are.',
      },
      es: {
        what: 'Esta es una videoconsulta simulada, que empieza con una prueba del micrófono, la cámara y los subtítulos.',
        try: 'Active Subtítulos más grandes, entre a la videoconsulta y léalos.',
        problem: 'Una videoconsulta puede dejar fuera a quien no puede oír, hablar o estar frente a una cámara.',
        decision: 'Un intérprete de lengua de señas confirmado se queda en la pantalla, y el paciente elige quién se ve más grande. Los subtítulos están activados desde el principio. Son texto real, y cada línea espera a que el paciente esté listo. El paciente puede escribir en lugar de hablar, y entrar sin cámara ni micrófono. Si escribe palabras urgentes, aparece cómo comunicarse con el 911.',
        checked: 'Las pruebas recorren una llamada completa y comprueban que la página nunca pide usar la cámara ni el micrófono.',
        real: 'Aquí no hay nadie al otro lado. Una consulta real necesitaría un servicio de video con subtítulos en vivo, y comprobar qué tan exactos son.',
      },
    },
    proof: { code: 'src/views/VideoVisit.tsx', test: 'src/connections.test.tsx', doc: 'docs/superpowers/specs/2026-12-28-portal-features-plan.md' },
  },
  way: {
    page: 'glossary', account: 'single',
    title: { en: 'Never lost on a long page', es: 'Sin perderse en una página larga' },
    say: {
      en: {
        what: 'This is one of the longest pages in the portal, and the list at the top links to each section.',
        try: 'Scroll down, then choose Back to top.',
        problem: 'On a phone, a long page takes many swipes, and it takes even more key presses for someone who does not use a mouse.',
        decision: 'The menu and header stay in reach while the page scrolls, and a button goes back to the top. If they would crowd a small screen, the header gives way so there is room to read. The menu also has a search that finds common tasks, such as changing a pharmacy.',
        checked: 'Long pages were tried in a real browser at phone, tablet and desktop sizes, and with text at twice the size. Nothing reached by keyboard was hidden behind the bars.',
        real: 'That was one browser only. A real portal would be checked in several, and by people who use screen readers.',
      },
      es: {
        what: 'Esta es una de las páginas más largas del portal, y la lista de arriba enlaza a cada sección.',
        try: 'Baje por la página y luego pulse Volver arriba.',
        problem: 'En un teléfono, una página larga exige deslizar muchas veces, y todavía más pulsaciones de teclas para quien no usa ratón.',
        decision: 'El menú y el encabezado quedan a mano mientras la página se desplaza, y un botón vuelve arriba. Si ocuparan demasiado en una pantalla pequeña, el encabezado cede para dejar espacio de lectura. El menú también tiene una búsqueda que encuentra tareas comunes, como cambiar de farmacia.',
        checked: 'Se probaron páginas largas en un navegador real, en tamaños de teléfono, tableta y computadora, y con el texto al doble. Nada de lo que se alcanza con el teclado quedó oculto detrás de las barras.',
        real: 'Fue en un solo navegador. Un portal real se probaría en varios, y con personas que usan lectores de pantalla.',
      },
    },
    proof: { code: 'src/sticky.ts', test: 'src/sticky.test.tsx', doc: 'docs/ACCESSIBILITY.md' },
  },
  sharing: {
    page: 'choices', item: 'sharing', account: 'sharing', clear: true,
    title: { en: 'What Marcus can see', es: 'Lo que puede ver Marcus' },
    say: {
      en: {
        what: 'Evelyn uses this page to choose which parts of her record her son Marcus can open.',
        try: 'Turn off one part, then sign in as Marcus and look for it.',
        problem: 'Someone may want help with appointments and still keep their test results or bills to themselves.',
        decision: 'Turning a part off closes it everywhere, not only in the menu. That covers links, summaries, printing and downloads. A page that mixes several parts opens only if all of them are on. Only Evelyn has these switches, and every change is logged.',
        checked: 'Tests turn every part off, then sign in as Marcus and open every page to check that nothing hidden shows.',
        real: 'Here the rule runs in the browser, so it shows the idea but cannot enforce it. A real portal would apply it on a server, for every request.',
      },
      es: {
        what: 'Evelyn usa esta página para elegir qué partes de su expediente puede abrir su hijo Marcus.',
        try: 'Desactive una parte, luego entre como Marcus y búsquela.',
        problem: 'Alguien puede querer ayuda con las citas y aun así guardar para sí sus resultados o sus facturas.',
        decision: 'Al desactivar una parte, se cierra en todos lados y no solo en el menú. Eso incluye los enlaces, los resúmenes, la impresión y las descargas. Una página que mezcla varias partes solo se abre si todas están activadas. Solo Evelyn tiene estos interruptores, y cada cambio queda registrado.',
        checked: 'Las pruebas desactivan todas las partes, inician sesión como Marcus y abren cada página para comprobar que no se ve nada oculto.',
        real: 'Aquí la regla funciona en el navegador, así que muestra la idea pero no puede imponerla. Un portal real la aplicaría en un servidor, en cada solicitud.',
      },
    },
    why: { en: 'Only the patient can choose who sees their record.', es: 'Solo el paciente puede elegir quién ve su expediente.' },
    proof: { code: 'src/choices.ts', test: 'src/choices.test.tsx', doc: 'docs/THREAT-MODEL.md' },
  },
  take: {
    page: 'record', item: 'download', account: 'sharing',
    title: { en: 'Take your record with you', es: 'Llévese su expediente' },
    say: {
      en: {
        what: 'From here, a patient can print their record, or save it as a file for another clinic.',
        try: 'Choose Download plain text to see the version made for a braille display.',
        problem: 'People change doctors and see specialists, and their history should go with them. A copy can also end up in the wrong hands.',
        decision: 'One rule decides what can leave, whether it is printed, downloaded or shared. It never includes more than the account can see on screen. The page warns people before they make a copy, the file name leaves out the patient\'s name, and each copy is logged.',
        checked: 'Tests ask for a teenager\'s private parts of the record on purpose, and check that they are left out.',
        real: 'The file is marked as test data. A real portal would apply the same rule on a server, and ask for the password again first.',
      },
      es: {
        what: 'Desde aquí, un paciente puede imprimir su expediente o guardarlo como archivo para otra clínica.',
        try: 'Pulse Descargar texto simple para ver la versión para una línea braille.',
        problem: 'La gente cambia de médico y va a especialistas, y su historia debería ir con ella. Una copia también puede acabar en malas manos.',
        decision: 'Una sola regla decide qué puede salir, ya sea impreso, descargado o compartido. Nunca incluye más de lo que la cuenta puede ver en pantalla. La página avisa antes de hacer una copia, el nombre del archivo no lleva el del paciente, y cada copia queda registrada.',
        checked: 'Las pruebas piden a propósito las partes privadas del expediente de un adolescente y comprueban que quedan fuera.',
        real: 'El archivo está marcado como datos de prueba. Un portal real aplicaría la misma regla en un servidor y antes pediría otra vez la contraseña.',
      },
    },
    proof: { code: 'src/portable.ts', test: 'src/take-record.test.tsx', doc: 'docs/THREAT-MODEL.md' },
  },
  billing: {
    page: 'billing', item: 'pay', account: 'sharing',
    title: { en: 'Check before you pay', es: 'Revisar antes de pagar' },
    say: {
      en: {
        what: 'This page pays a bill in two steps, with a simulated payment.',
        try: 'Choose Review payment, and see that nothing is charged yet.',
        problem: 'Paying the wrong amount is stressful to undo, most of all for someone short of money.',
        decision: 'Nothing is paid until a second step shows the amount and who is paying, and it can still be changed there. There is no box for a card number, so nobody can type a real one into a demo. A caregiver can pay a bill in full, but cannot start a payment plan for someone else.',
        checked: 'Tests pay a bill and check that the balance changes everywhere. They also check that a caregiver is never offered a plan.',
        real: 'No money moves here. A real portal would hand card details to a payment company, so they never pass through the portal.',
      },
      es: {
        what: 'Esta página paga una factura en dos pasos, con un pago simulado.',
        try: 'Pulse Revisar el pago y vea que todavía no se cobra nada.',
        problem: 'Corregir un pago equivocado es estresante, sobre todo para quien tiene poco dinero.',
        decision: 'No se paga nada hasta que un segundo paso muestra el monto y quién paga, y ahí todavía se puede cambiar. No hay casilla para un número de tarjeta, así que nadie puede escribir uno real en una demostración. Un cuidador puede pagar una factura completa, pero no puede empezar un plan de pagos a nombre de otra persona.',
        checked: 'Las pruebas pagan una factura y comprueban que el saldo cambia en todos lados. También comprueban que a un cuidador nunca se le ofrece un plan.',
        real: 'Aquí no se mueve dinero. Un portal real dejaría los datos de la tarjeta a una empresa de pagos, para que nunca pasen por el portal.',
      },
    },
    proof: { code: 'src/views/PayBill.tsx', test: 'src/bills.test.tsx', doc: 'docs/THREAT-MODEL.md' },
  },
  family: {
    page: 'home', own: true, account: 'parent',
    title: { en: 'Two children, one name', es: 'Dos niñas, un nombre' },
    say: {
      en: {
        what: 'This view gives each person in someone\'s care their own short list of what is new or needs doing.',
        try: 'Switch between Just me and Everyone in my care.',
        problem: 'Alicia looks after two children called Sofia Moreno. Reading or booking on the wrong record could do real harm.',
        decision: 'So a name is not enough. A photo and date of birth sit beside it here and when switching records, and a banner says whose record is open. Lucas is 15, and parts of his record are private. His card says so, and shows nothing from them.',
        checked: 'Tests check that the two children can be told apart by photo and date of birth, and that a parent cannot open the private parts of the teenager\'s record.',
        real: 'The photos are AI-made pictures of people who do not exist. A real portal would need consent forms on file, and a server that enforces who can see what.',
      },
      es: {
        what: 'Esta vista da a cada persona a cargo de alguien su propia lista corta de lo nuevo o pendiente.',
        try: 'Cambie entre Solo yo y Todas las personas a mi cargo.',
        problem: 'Alicia cuida a dos niñas que se llaman Sofia Moreno. Leer o reservar en el expediente equivocado podría causar un daño real.',
        decision: 'Por eso el nombre no basta. Una foto y la fecha de nacimiento lo acompañan aquí y al cambiar de expediente, y un aviso dice de quién es el expediente abierto. Lucas tiene 15 años, y partes de su expediente son privadas. Su tarjeta lo dice, y no muestra nada de ellas.',
        checked: 'Las pruebas comprueban que se puede distinguir a las dos niñas por la foto y la fecha de nacimiento, y que un padre o una madre no puede abrir las partes privadas del expediente del adolescente.',
        real: 'Las fotos son imágenes hechas con IA de personas que no existen. Un portal real necesitaría formularios de consentimiento archivados y un servidor que imponga quién puede ver qué.',
      },
    },
    why: { en: 'That account looks after four children, and two of them share a name.', es: 'Esa cuenta tiene a su cargo a cuatro menores, y dos tienen el mismo nombre.' },
    proof: { code: 'src/components/FamilySnapshot.tsx', test: 'src/personas.test.tsx', doc: 'docs/THREAT-MODEL.md' },
  },
  accounts: {
    page: 'signin', account: 'single',
    title: { en: 'Six kinds of access', es: 'Seis tipos de acceso' },
    say: {
      en: {
        what: 'The sign-in page offers six made-up people, each with a different kind of access.',
        try: 'Choose a person, then type the code shown on the next screen.',
        problem: 'A demo with a single patient hides the hard part. Real people care for parents and children, and not everyone should see everything.',
        decision: 'So there is a patient, a caregiver, the patient who shares that access, two parents who share custody, and a teenager who decides what each of them can see. Each account opens its own set of records, and a banner always says whose record is open. After choosing one, a one-time code stands in for the second step a real sign-in needs.',
        checked: 'Tests sign in with every account, and run accessibility checks on every screen each one can open.',
        real: 'There is no password here, and the code is shown on the screen. A real portal would check who is asking on a server, for every request.',
      },
      es: {
        what: 'La página de inicio de sesión ofrece seis personas inventadas, cada una con un tipo de acceso distinto.',
        try: 'Elija a una persona y escriba el código que aparece en la pantalla siguiente.',
        problem: 'Una demostración con un solo paciente esconde lo difícil. La gente cuida a sus padres y a sus hijos, y no todos deberían ver todo.',
        decision: 'Por eso hay un paciente, un cuidador, la paciente que le comparte su acceso, dos padres que comparten la custodia y un adolescente que decide lo que puede ver cada uno. Cada cuenta abre sus propios expedientes, y un aviso siempre dice de quién es el que está abierto. Después de elegir una, un código de un solo uso representa el segundo paso que necesita un inicio de sesión real.',
        checked: 'Las pruebas inician sesión con cada cuenta y revisan la accesibilidad de cada pantalla que puede abrir.',
        real: 'Aquí no hay contraseña, y el código se muestra en la pantalla. Un portal real comprobaría en un servidor quién hace cada solicitud.',
      },
    },
    proof: { code: 'src/data/households.ts', test: 'src/a11y-personas.test.tsx', doc: 'docs/THREAT-MODEL.md' },
  },
}
/** Sentences, each one read aloud and highlighted by itself. */
export const sentences = (text: string) => text.split(/(?<=[.?!])\s+/)
export const REPO = 'https://github.com/dwillcode/patient-portal-demo/blob/main/'
