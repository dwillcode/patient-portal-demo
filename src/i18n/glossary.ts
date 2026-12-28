import type { Lang } from '.'

/**
 * Every abbreviation and term the portal explains. To add one, add a line
 * here: it's then marked wherever it appears in <Terms> text and listed on the
 * Glossary page. Lab tests take their definition from the result notes
 * (`explain.measures`, by LOINC code), so the two always agree.
 *
 * Demo wording. A real clinic would have a clinician review the medical
 * entries and a medical translator review the Spanish.
 */
export type Group = 'results' | 'care' | 'billing' | 'tech'
type Text = { term: string; def: string; /** Other spellings to match. */ also?: string[] }
export interface Entry { id: string; group: Group; loinc?: string; en: Text; es: Text; /** Only marked by hand, because it's also an ordinary word. */ manual?: boolean }

const e = (id: string, group: Group, en: [string, string, ...string[]], es: [string, string, ...string[]], more: Partial<Entry> = {}): Entry => {
  const text = ([term, def, ...also]: [string, string, ...string[]]): Text => ({ term, def, also })
  return { id, group, en: text(en), es: text(es), ...more }
}
/** A lab test: named here, defined by its result note. */
const lab = (id: string, loinc: string, en: string[], es: string[]) =>
  e(id, 'results', [en[0], '', ...en.slice(1)], [es[0], '', ...es.slice(1)], { loinc })

export const glossary: Entry[] = [
  // Lab tests
  lab('a1c', '4548-4', ['A1c', 'Hemoglobin A1c'], ['A1c', 'Hemoglobina A1c']),
  lab('chol', '2093-3', ['Total cholesterol'], ['Colesterol total']),
  lab('ldl', '13457-7', ['LDL', 'LDL cholesterol'], ['LDL', 'Colesterol LDL']),
  lab('hdl', '2085-9', ['HDL', 'HDL cholesterol'], ['HDL', 'Colesterol HDL']),
  lab('trig', '2571-8', ['Triglycerides'], ['Triglicéridos']),
  lab('glucose', '1558-6', ['Glucose, fasting', 'Fasting glucose'], ['Glucosa en ayunas', 'glucosa en ayunas']),
  lab('creat', '2160-0', ['Creatinine', 'creatinine'], ['Creatinina', 'creatinina']),
  lab('egfr', '98979-8', ['eGFR'], ['TFGe']),
  lab('k', '2823-3', ['Potassium'], ['Potasio']),
  lab('na', '2951-2', ['Sodium'], ['Sodio']),
  lab('hgb', '718-7', ['Hemoglobin'], ['Hemoglobina']),
  lab('tsh', '3016-3', ['TSH'], ['TSH']),
  e('lipid', 'results', ['Lipid panel', 'A group of blood tests that measure cholesterol and other fats.', 'lipid panel'], ['Perfil de lípidos', 'Un grupo de análisis de sangre que miden el colesterol y otras grasas.', 'perfil de lípidos']),
  e('bmp', 'results', ['Basic metabolic panel', 'A group of blood tests that check blood sugar, kidney function and minerals such as sodium and potassium.'], ['Panel metabólico básico', 'Un grupo de análisis de sangre que revisan el azúcar, los riñones y minerales como el sodio y el potasio.']),
  e('albumin', 'results', ['Urine albumin test', 'Checks for a protein in the urine that can be an early sign of kidney strain.'], ['Prueba de albúmina en orina', 'Busca en la orina una proteína que puede ser una señal temprana de problemas en los riñones.']),
  // Units and measurements
  e('bmi', 'results', ['BMI', 'Body mass index. A number worked out from weight and height.'], ['IMC', 'Índice de masa corporal. Un número que se calcula con el peso y la estatura.']),
  e('mmhg', 'results', ['mmHg', 'Millimeters of mercury, the unit for blood pressure.'], ['mmHg', 'Milímetros de mercurio, la unidad de la presión arterial.']),
  e('bpm', 'results', ['bpm', 'Beats per minute, how fast the heart is beating.'], ['bpm', 'Latidos por minuto, la rapidez con que late el corazón.']),
  e('lb', 'results', ['lb', 'Pounds, a unit of weight.'], ['lb', 'Libras, una unidad de peso.']),
  e('in', 'results', ['in', 'Inches, a unit of length.'], ['in', 'Pulgadas, una unidad de longitud.'], { manual: true }),
  e('mgdl', 'results', ['mg/dL', 'Milligrams per deciliter. How much of something is in a small, set amount of blood.'], ['mg/dL', 'Miligramos por decilitro. Cuánto hay de algo en una cantidad pequeña y fija de sangre.']),
  e('gdl', 'results', ['g/dL', 'Grams per deciliter. How much of something is in a small, set amount of blood.'], ['g/dL', 'Gramos por decilitro. Cuánto hay de algo en una cantidad pequeña y fija de sangre.']),
  e('mmoll', 'results', ['mmol/L', 'Millimoles per liter. A way to count how much of a mineral is in the blood.'], ['mmol/L', 'Milimoles por litro. Una forma de contar cuánto hay de un mineral en la sangre.']),
  e('miul', 'results', ['mIU/L', 'Milli-international units per liter. A unit for hormone levels.'], ['mIU/L', 'Miliunidades internacionales por litro. Una unidad para medir hormonas.']),
  e('mlmin', 'results', ['mL/min/1.73m²', 'Milliliters of blood the kidneys clean each minute, adjusted to a standard body size.'], ['mL/min/1.73m²', 'Mililitros de sangre que los riñones limpian cada minuto, ajustados a un tamaño corporal estándar.']),
  // Care, medicines and vaccines
  e('mg', 'care', ['mg', 'Milligrams, a unit for the amount of medicine.'], ['mg', 'Miligramos, una unidad para la cantidad de medicamento.']),
  e('mcg', 'care', ['mcg', 'Micrograms, a very small unit for the amount of medicine. 1,000 mcg is 1 mg.'], ['mcg', 'Microgramos, una unidad muy pequeña para la cantidad de medicamento. 1,000 mcg son 1 mg.']),
  e('er', 'care', ['ER', 'Extended release. The medicine works slowly over several hours.'], ['ER', 'Liberación prolongada (del inglés "extended release"). El medicamento actúa poco a poco durante varias horas.']),
  e('endo', 'care', ['Endocrinology', 'Care for hormone conditions, such as diabetes and thyroid problems.', 'endocrinology'], ['Endocrinología', 'Atención de problemas de las hormonas, como la diabetes y la tiroides.', 'endocrinología']),
  e('asl', 'care', ['ASL', 'American Sign Language.'], ['ASL', 'Lengua de señas estadounidense.']),
  e('covid', 'care', ['COVID-19', 'An illness caused by a coronavirus. The vaccine helps prevent severe illness.'], ['COVID-19', 'Una enfermedad causada por un coronavirus. La vacuna ayuda a prevenir los casos graves.']),
  e('flu', 'care', ['Influenza', 'The flu. The vaccine is given every year.'], ['Influenza', 'La gripe. La vacuna se pone cada año.']),
  e('tdap', 'care', ['Tdap', 'A vaccine for older children and adults against tetanus, diphtheria and whooping cough.'], ['Tdap', 'Una vacuna para niños mayores y adultos contra el tétanos, la difteria y la tos ferina.']),
  e('dtap', 'care', ['DTaP', 'A vaccine for young children against diphtheria, tetanus and whooping cough.'], ['DTaP', 'Una vacuna para niños pequeños contra la difteria, el tétanos y la tos ferina.']),
  e('mmr', 'care', ['MMR', 'A vaccine against measles, mumps and rubella.'], ['MMR', 'La triple viral, una vacuna contra el sarampión, las paperas y la rubéola.', 'triple viral']),
  e('varicella', 'care', ['Varicella', 'Chickenpox. The vaccine helps prevent it.', 'varicella'], ['Varicela', 'Una infección viral con ronchas que pican. La vacuna ayuda a prevenirla.', 'varicela']),
  e('hpv', 'care', ['HPV', 'Human papillomavirus. The vaccine helps prevent several kinds of cancer.'], ['VPH', 'Virus del papiloma humano. La vacuna ayuda a prevenir varios tipos de cáncer.']),
  e('menacwy', 'care', ['MenACWY', 'A vaccine against four types of meningococcal disease, a serious infection that can cause meningitis.'], ['MenACWY', 'Una vacuna contra cuatro tipos de enfermedad meningocócica, una infección grave que puede causar meningitis.']),
  e('pcv20', 'care', ['PCV20', 'A vaccine against 20 types of pneumococcal bacteria, which can cause pneumonia.'], ['PCV20', 'Una vacuna contra 20 tipos de la bacteria neumococo, que puede causar neumonía.']),
  e('rzv', 'care', ['RZV', 'Recombinant zoster vaccine, given in two doses to prevent shingles.'], ['RZV', 'Vacuna recombinante contra el herpes zóster, que se pone en dos dosis.']),
  // Words doctors use in their notes. The notes stay in English, so the Spanish entries match the English words too.
  e('hypertension', 'care', ['Hypertension', 'High blood pressure.', 'hypertension'], ['Hipertensión', 'Presión arterial alta.', 'hipertensión', 'Hypertension', 'hypertension']),
  e('hypothyroidism', 'care', ['Hypothyroidism', 'An underactive thyroid. It makes too little of the hormone that controls how the body uses energy.', 'hypothyroidism'], ['Hipotiroidismo', 'Tiroides poco activa. Produce muy poca de la hormona que controla cómo el cuerpo usa la energía.', 'hipotiroidismo', 'Hypothyroidism', 'hypothyroidism']),
  e('hypoglycemia', 'care', ['Hypoglycemia', 'Low blood sugar.', 'hypoglycemia'], ['Hipoglucemia', 'Nivel bajo de azúcar en la sangre.', 'hipoglucemia', 'Hypoglycemia', 'hypoglycemia']),
  e('effusion', 'care', ['Middle ear effusion', 'Fluid behind the eardrum. It often follows a cold and usually clears by itself.', 'middle ear effusion'], ['Derrame del oído medio', 'Líquido detrás del tímpano. Suele aparecer después de un resfriado y casi siempre se quita solo.', 'middle ear effusion']),
  e('monofilament', 'care', ['Monofilament test', 'A thin nylon thread is touched to the foot to check for feeling.'], ['Prueba de monofilamento', 'Se toca el pie con un hilo fino de nailon para comprobar la sensibilidad.', 'Monofilament test']),
  e('watchful', 'care', ['Watchful waiting', 'Keeping an eye on a problem before treating it, because it may clear up by itself.', 'watchful waiting'], ['Espera vigilada', 'Observar un problema antes de tratarlo, porque puede quitarse solo.', 'Watchful waiting']),
  // Insurance and billing
  e('ppo', 'billing', ['PPO', 'Preferred provider organization. A health plan that usually costs less when you see doctors in its network.'], ['PPO', 'Organización de proveedores preferidos. Un plan de salud que suele costar menos si va a médicos de su red.']),
  e('adjust', 'billing', ['Adjustments', "The part of a charge that's taken off the bill, often because of the insurance company's agreed price."], ['Ajustes', 'La parte de un cargo que se descuenta de la factura, a menudo por el precio acordado con el seguro.']),
  e('copay', 'billing', ['Copay', 'A set amount you pay for a visit or medicine. Insurance covers the rest it allows.', 'copay'], ['Copago', 'Una cantidad fija que usted paga por una cita o un medicamento. El seguro cubre el resto que permite.', 'copago', 'copay']),
  e('pci', 'billing', ['PCI', 'The payment card industry, whose security rules protect card numbers.'], ['PCI', 'La industria de tarjetas de pago, cuyas reglas de seguridad protegen los números de tarjeta.']),
  // Security and technology
  e('hipaa', 'tech', ['HIPAA', 'The United States law that protects the privacy and security of health information.'], ['HIPAA', 'La ley de Estados Unidos que protege la privacidad y la seguridad de la información de salud.']),
  e('pdf', 'tech', ['PDF', 'A kind of file that looks the same on every device and is easy to print.'], ['PDF', 'Un tipo de archivo que se ve igual en todos los dispositivos y es fácil de imprimir.']),
  e('fhir', 'tech', ['FHIR', 'A standard way for health systems to share records. R4 is one version of it.', 'FHIR R4'], ['FHIR', 'Una forma estándar de compartir expedientes entre sistemas de salud. R4 es una de sus versiones.', 'FHIR R4']),
  e('smart', 'tech', ['SMART on FHIR', 'A standard way for apps to connect safely to health record systems.'], ['SMART on FHIR', 'Una forma estándar de conectar aplicaciones de manera segura con sistemas de expedientes de salud.']),
  e('loinc', 'tech', ['LOINC', 'A shared set of codes that names each lab test the same way everywhere.'], ['LOINC', 'Un conjunto de códigos que nombra cada análisis de laboratorio igual en todas partes.']),
  e('ai', 'tech', ['AI', 'Artificial intelligence. Software that can write, summarize or make pictures.'], ['IA', 'Inteligencia artificial. Programas que pueden escribir, resumir o crear imágenes.']),
  e('wcag', 'tech', ['WCAG', 'Web Content Accessibility Guidelines, the standard for making websites work for people with disabilities.'], ['WCAG', 'Pautas de accesibilidad para el contenido web, el estándar para que los sitios funcionen para personas con discapacidad.']),
  e('aa', 'tech', ['AA', 'The middle of three accessibility levels: A, AA and AAA. It is the usual goal for websites.'], ['AA', 'El nivel intermedio de los tres de accesibilidad: A, AA y AAA. Es la meta habitual de los sitios web.']),
  e('ui', 'tech', ['UI', 'User interface. The screens and buttons people use.'], ['UI', 'Interfaz de usuario. Las pantallas y los botones que usan las personas.']),
  e('api', 'tech', ['API', 'Application programming interface. The way one program asks another for information.'], ['API', 'Interfaz de programación de aplicaciones. La forma en que un programa le pide información a otro.']),
  e('oidc', 'tech', ['OIDC', 'OpenID Connect. A standard way to sign in through a trusted account.'], ['OIDC', 'OpenID Connect. Una forma estándar de iniciar sesión con una cuenta de confianza.']),
  e('pkce', 'tech', ['PKCE', 'Proof Key for Code Exchange. An extra check that stops someone from stealing a sign-in partway through.'], ['PKCE', 'Clave de prueba para el intercambio de códigos. Una verificación adicional que evita que alguien robe un inicio de sesión a medio camino.']),
  e('webauthn', 'tech', ['WebAuthn', 'The web standard behind passkeys, which let you sign in with a fingerprint, face or device passcode.'], ['WebAuthn', 'El estándar web de las llaves de acceso, que permiten iniciar sesión con la huella, la cara o el código del dispositivo.']),
  e('sha', 'tech', ['SHA-256', 'A method that turns data into a short fingerprint. If the data changes, so does the fingerprint.'], ['SHA-256', 'Un método que convierte los datos en una huella corta. Si los datos cambian, la huella también.']),
  e('aes', 'tech', ['AES-GCM', 'A widely used way to scramble data so only someone with the key can read it.'], ['AES-GCM', 'Una forma muy usada de cifrar datos para que solo quien tiene la clave pueda leerlos.']),
  e('iv', 'tech', ['IV', 'Initialization vector. A fresh random value, so the same text never looks the same twice when encrypted.'], ['IV', 'Vector de inicialización. Un valor aleatorio nuevo, para que el mismo texto nunca se vea igual dos veces al cifrarlo.']),
  e('https', 'tech', ['HTTPS', 'The secure way browsers connect to websites. It keeps others from reading what is sent.'], ['HTTPS', 'La forma segura en que los navegadores se conectan a los sitios web. Evita que otros lean lo que se envía.']),
  e('tls', 'tech', ['TLS', 'Transport Layer Security. The encryption that HTTPS uses.'], ['TLS', 'Seguridad de la capa de transporte. El cifrado que usa HTTPS.']),
  e('hsts', 'tech', ['HSTS', 'A setting that tells browsers to always use a secure connection to a website.'], ['HSTS', 'Un ajuste que indica a los navegadores que usen siempre una conexión segura con un sitio web.']),
  e('files', 'tech', ['PDF, JPG and PNG', 'Common kinds of files. PDF is for documents, and JPG and PNG are for pictures.', 'PDF, JPG or PNG'], ['PDF, JPG y PNG', 'Tipos comunes de archivo. PDF es para documentos, y JPG y PNG son para imágenes.', 'PDF, JPG o PNG']),
  e('mb', 'tech', ['MB', 'Megabytes, a unit for the size of a file.'], ['MB', 'Megabytes, una unidad para el tamaño de un archivo.']),
]

const byId = new Map(glossary.map(x => [x.id, x]))
export const entry = (id: string) => byId.get(id)

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
function matcher(lang: Lang) {
  const ids = new Map<string, string>()
  for (const g of glossary) if (!g.manual) for (const s of [g[lang].term, ...(g[lang].also ?? [])]) ids.set(s, g.id)
  // Longest first, so "Hemoglobin A1c" is A1c and not hemoglobin, and "mg/dL" is not "mg".
  const forms = [...ids.keys()].sort((a, b) => b.length - a.length).map(escape)
  return { ids, re: new RegExp(`(?<![\\p{L}\\p{N}])(${forms.join('|')})(?![\\p{L}\\p{N}]|/\\p{L})`, 'u') }
}
const matchers = { en: matcher('en'), es: matcher('es') }

/** Splits text into plain parts and terms, in order. */
export function findTerms(text: string, lang: Lang): { text: string; id?: string }[] {
  const { ids, re } = matchers[lang]
  return text.split(re).map((part, i) => (i % 2 ? { text: part, id: ids.get(part) } : { text: part })).filter(p => p.text)
}
