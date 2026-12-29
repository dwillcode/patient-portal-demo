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

export type StopId = 'home' | 'results' | 'prep' | 'messages' | 'settings' | 'log'
/** The Highlights tour, in order. Every stop can be reached from Jordan's account. */
export const TOUR: readonly StopId[] = ['home', 'results', 'prep', 'messages', 'settings', 'log']

/** Always in this order: what it is, the problem, the decision, how it was checked, and what a real portal would need. */
export const PARTS = ['what', 'problem', 'decision', 'checked', 'real'] as const
type Script = Record<(typeof PARTS)[number], string>
export interface Stop { page: 'home' | 'results' | 'appointments' | 'messages' | 'settings' | 'security'; item?: string; title: Record<Lang, string>; say: Record<Lang, Script>; proof: { code: string; test: string; doc: string } }

export const STOPS: Record<StopId, Stop> = {
  home: {
    page: 'home',
    title: { en: 'One thing first', es: 'Primero, una sola cosa' },
    say: {
      en: {
        what: 'Home opens with one headline, then a short list of what is new or needs doing.',
        problem: 'A portal can show dozens of things at once, and a worried patient has to work out which one matters.',
        decision: 'So the page leads with one item and one button to act on it. Everything else is a bulleted list, with the most pressing first. Color is used with care too. When nothing is owed, the balance looks calm instead of like a warning.',
        checked: 'Tests check that each item appears once, in the right order, and goes away when it has been handled.',
        real: 'In this demo, the headline is written by hand for each made-up patient. A real portal would need rules for choosing it, agreed with clinicians and tested with patients.',
      },
      es: {
        what: 'La página de inicio abre con un titular y luego una lista corta de lo que es nuevo o está pendiente.',
        problem: 'Un portal puede mostrar decenas de cosas a la vez, y un paciente preocupado tiene que averiguar cuál importa.',
        decision: 'Por eso la página empieza con una sola cosa y un botón para actuar. Todo lo demás es una lista con viñetas, con lo más urgente primero. El color también se usa con cuidado. Cuando no se debe nada, el saldo se ve tranquilo y no como una alerta.',
        checked: 'Las pruebas comprueban que cada elemento aparece una vez, en el orden correcto, y desaparece cuando ya se atendió.',
        real: 'En esta demostración, el titular se escribe a mano para cada paciente inventado. Un portal real necesitaría reglas para elegirlo, acordadas con personal clínico y probadas con pacientes.',
      },
    },
    proof: { code: 'src/views/Home.tsx', test: 'src/home.test.tsx', doc: 'docs/superpowers/specs/2026-12-28-portal-features-plan.md' },
  },
  results: {
    page: 'results',
    title: { en: 'Easy-read notes', es: 'Notas de lectura fácil' },
    say: {
      en: {
        what: 'Every test result comes with a note in plain words, and this switch makes the notes even shorter.',
        problem: 'Patients often see a lab result before their doctor has called, as a report written for clinicians.',
        decision: 'Each note says what the test measures and where the number falls in the lab range. It does not diagnose, and it does not tell anyone to change a medicine. When a number is outside the range, the patient can book a follow-up right there. The note can also be read aloud.',
        checked: 'Tests check that every test in every demo record has an explanation, and that a test the portal does not know is never guessed at.',
        real: 'The notes are written for this demo. A real portal would have clinicians and patients review them.',
      },
      es: {
        what: 'Cada resultado viene con una nota en palabras sencillas, y este interruptor hace las notas aún más cortas.',
        problem: 'Los pacientes suelen ver un resultado antes de que su médico les llame, como un informe escrito para personal clínico.',
        decision: 'Cada nota dice qué mide la prueba y dónde cae el número en el rango del laboratorio. No diagnostica ni le dice a nadie que cambie una medicina. Cuando un número está fuera del rango, el paciente puede pedir una cita de seguimiento ahí mismo. La nota también se puede leer en voz alta.',
        checked: 'Las pruebas comprueban que cada análisis de cada expediente de demostración tiene una explicación, y que el portal nunca adivina sobre uno que no conoce.',
        real: 'Las notas se escribieron para esta demostración. En un portal real las revisarían personal clínico y pacientes.',
      },
    },
    proof: { code: 'src/fhir/explain.ts', test: 'src/fhir/fhir.test.ts', doc: 'docs/CASE-STUDY.md' },
  },
  prep: {
    page: 'appointments', item: 'prep-a1',
    title: { en: 'An AI helper with limits', es: 'Un ayudante de IA con límites' },
    say: {
      en: {
        what: 'This page helps a patient get ready for a visit, using a simulated AI.',
        problem: 'Visits are short, and it is easy to forget what you meant to ask.',
        decision: 'The AI gathers a short list from the record, and the patient edits it before anything is sent. The safety rules are fixed code, not left to the AI. The two notices never close and never move. Urgent words stop the AI and show how to reach 911. Questions about what a result means go to the practice.',
        checked: 'Tests try urgent phrases in English and Spanish, and a made-up medicine that has to be blocked.',
        real: 'No AI service is used here, so this does not show how well a real one performs. A live version would need a server, a privacy agreement and clinical review.',
      },
      es: {
        what: 'Esta página ayuda al paciente a prepararse para una cita, con una IA simulada.',
        problem: 'Las citas son cortas y es fácil olvidar lo que uno quería preguntar.',
        decision: 'La IA reúne una lista corta del expediente, y el paciente la edita antes de enviar nada. Las reglas de seguridad son código fijo y no dependen de la IA. Los dos avisos nunca se cierran ni se mueven. Las palabras urgentes detienen la IA y muestran cómo comunicarse con el 911. Las preguntas sobre lo que significa un resultado van al consultorio.',
        checked: 'Las pruebas usan frases urgentes en inglés y español, y una medicina inventada que se debe bloquear.',
        real: 'Aquí no se usa ningún servicio de IA, así que esto no muestra qué tan bien funciona uno real. Una versión real necesitaría un servidor, un acuerdo de privacidad y una revisión clínica.',
      },
    },
    proof: { code: 'src/assistant/guard.ts', test: 'src/visit-prep.test.tsx', doc: 'docs/superpowers/specs/2026-12-28-visit-prep-design.md' },
  },
  messages: {
    page: 'messages', item: 'new',
    title: { en: '911 comes first', es: 'Primero, el 911' },
    say: {
      en: {
        what: 'This is the form for writing to the care team, and the emergency notice sits above the first question.',
        problem: 'A message can wait hours for an answer, and someone with chest pain should not find that out after typing it.',
        decision: 'The notice comes before anything to fill in, so everyone meets it, including people using a screen reader. Then the patient picks a topic, and the form suggests who should get it. While someone types, the draft is encrypted on the device.',
        checked: 'A test checks that the 911 notice comes before the first question.',
        real: 'Messages go nowhere in this demo. A real portal would send them to a server and promise a reply time the clinic can keep.',
      },
      es: {
        what: 'Este es el formulario para escribir al equipo de atención, y el aviso de emergencia está encima de la primera pregunta.',
        problem: 'Un mensaje puede esperar horas por una respuesta, y alguien con dolor de pecho no debería enterarse después de escribirlo.',
        decision: 'El aviso está antes de cualquier campo, para que todos lo encuentren, también quienes usan un lector de pantalla. Luego el paciente elige un tema y el formulario sugiere quién debe recibirlo. Mientras alguien escribe, el borrador se cifra en el dispositivo.',
        checked: 'Una prueba comprueba que el aviso del 911 está antes de la primera pregunta.',
        real: 'En esta demostración los mensajes no van a ningún lado. Un portal real los enviaría a un servidor y prometería un plazo de respuesta que la clínica pueda cumplir.',
      },
    },
    proof: { code: 'src/views/Messages.tsx', test: 'src/choices.test.tsx', doc: 'docs/superpowers/specs/2026-12-28-portal-features-plan.md' },
  },
  settings: {
    page: 'settings',
    title: { en: 'Access for everyone', es: 'Acceso para todos' },
    say: {
      en: {
        what: 'Here patients set how the portal looks and reads, from text size and line spacing to high contrast and less motion.',
        problem: 'People who are older, disabled or unwell may depend on a portal and still find it the hardest site they use.',
        decision: 'Accessibility is part of every step, not a pass at the end. The same goes for calling. No page leaves a phone call as the only way to reach the clinic.',
        checked: 'Automated checks run on every screen in English and Spanish, and new features are also tried in a real browser and by keyboard alone.',
        real: 'Automated checks do not find everything. Testing with screen readers, and with people who have disabilities, has not been done yet.',
      },
      es: {
        what: 'Aquí los pacientes eligen cómo se ve y se lee el portal, desde el tamaño del texto y el espacio entre líneas hasta el alto contraste y menos movimiento.',
        problem: 'Las personas mayores, con discapacidad o enfermas pueden depender de un portal y aun así encontrarlo el sitio más difícil que usan.',
        decision: 'La accesibilidad es parte de cada paso, no una revisión al final. Lo mismo pasa con las llamadas. Ninguna página deja una llamada como la única forma de comunicarse con la clínica.',
        checked: 'Se hacen pruebas automáticas en cada pantalla, en inglés y español, y las funciones nuevas también se prueban en un navegador real y solo con el teclado.',
        real: 'Las pruebas automáticas no encuentran todo. Todavía no se ha probado con lectores de pantalla ni con personas con discapacidad.',
      },
    },
    proof: { code: 'src/views/Settings.tsx', test: 'src/a11y.test.tsx', doc: 'docs/ACCESSIBILITY.md' },
  },
  log: {
    page: 'security',
    title: { en: 'A log that shows tampering', es: 'Un registro que muestra alteraciones' },
    say: {
      en: {
        what: 'This log lists what was opened or changed in this session, by whom and when.',
        problem: 'Patients have good reason to ask who has looked at their record, and a log is only useful if nobody can quietly edit it.',
        decision: 'Each entry carries a fingerprint of the one before it. Change or remove an entry, and the fingerprints stop matching. Press "Try tampering" to see an edited copy get caught.',
        checked: 'Tests edit one entry and delete another, and the check has to find both.',
        real: 'Here the log lives in the browser and ends when the page closes. A real portal would write it on a server, in storage that cannot be rewritten.',
      },
      es: {
        what: 'Este registro muestra lo que se abrió o cambió en esta sesión, quién lo hizo y cuándo.',
        problem: 'Los pacientes tienen buenas razones para preguntar quién ha visto su expediente, y un registro solo sirve si nadie puede editarlo a escondidas.',
        decision: 'Cada entrada lleva una huella de la anterior. Si se cambia o se quita una entrada, las huellas dejan de coincidir. Pulse "Intentar alterarlo" para ver cómo se detecta una copia editada.',
        checked: 'Las pruebas editan una entrada y borran otra, y la comprobación tiene que encontrar las dos.',
        real: 'Aquí el registro vive en el navegador y termina cuando se cierra la página. Un portal real lo escribiría en un servidor, en un almacenamiento que no se puede reescribir.',
      },
    },
    proof: { code: 'src/security/audit.ts', test: 'src/security/security.test.ts', doc: 'docs/THREAT-MODEL.md' },
  },
}
/** Sentences, each one read aloud and highlighted by itself. */
export const sentences = (text: string) => text.split(/(?<=[.?!])\s+/)
export const REPO = 'https://github.com/dwillcode/patient-portal-demo/blob/main/'
