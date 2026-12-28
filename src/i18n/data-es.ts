/**
 * Spanish for the synthetic demo data (visit types, medicines, conditions,
 * test names and so on). DEMO TRANSLATION, not reviewed by medical
 * translators. Keys are the English text exactly as it appears in src/data.
 * A test checks that every displayed data string has an entry here.
 * Messages from the care team are not translated: like a real portal, they
 * show in the language they were written in.
 */
export const dataEs: Record<string, string> = {
  // Accounts
  'Single patient': 'Paciente individual',
  'Jordan manages their own care: diabetes follow-ups, results and refills.': 'Jordan maneja su propia atención: seguimiento de la diabetes, resultados y resurtidos.',
  'Caregiver with proxy access': 'Cuidador con acceso de representante',
  'Marcus helps his mother Evelyn with appointments, results and medicines.': 'Marcus ayuda a su madre, Evelyn, con las citas, los resultados y los medicamentos.',
  'Parent of three': 'Madre de tres',
  'Alicia manages care for Sofia (9), Mateo (6) and Lucas (15), whose record is partly private, and for her niece, also named Sofia (4).': 'Alicia maneja la atención de Sofia (9), Mateo (6) y Lucas (15), cuyo expediente es en parte privado, y de su sobrina, que también se llama Sofia (4).',
  'You': 'Usted', 'Your mother': 'Su madre', 'Daughter, 9': 'Hija, 9', 'Son, 6': 'Hijo, 6', 'Son, 15': 'Hijo, 15', 'Niece, 4, legal guardian': 'Sobrina, 4, tutora legal',
  'Parent or guardian': 'Padre, madre o tutor', 'Guardianship papers on file': 'Documentos de tutela registrados',
  "Lucas is 15. Under the clinic's teen privacy policy, parents can see visits, bills and immunizations, while messages, results and medications stay between Lucas and the care team.":
    'Lucas tiene 15 años. Según la política de privacidad de la clínica para adolescentes, los padres pueden ver las citas, las facturas y las vacunas, mientras que los mensajes, los resultados y los medicamentos quedan entre Lucas y el equipo de atención.',
  // Home highlights
  'Your annual physical is on February 9': 'Su examen físico anual es el 9 de febrero',
  'Nothing needs you on your own record.': 'No hay nada pendiente en su propio expediente.',
  "Evelyn's record has new results.": 'El expediente de Evelyn tiene resultados nuevos.',
  "Switch to Evelyn's record from the record menu at the top.": 'Abra el expediente de Evelyn desde el menú de expedientes de arriba.',
  "Evelyn has new results that Dr. Okafor hasn't reviewed yet": 'Evelyn tiene resultados nuevos que la Dra. Okafor aún no ha revisado',
  'Her blood count and thyroid results came back on December 14.': 'Sus resultados de hemograma y tiroides llegaron el 14 de diciembre.',
  'Each one has a plain-language note, and you can book a follow-up from there.': 'Cada uno tiene una nota en lenguaje sencillo, y desde ahí puede hacer una cita de seguimiento.',
  'Nothing is due on your own record': 'No hay nada pendiente en su propio expediente',
  "Sofia's school asthma plan is due January 6.": 'El plan escolar para el asma de Sofia vence el 6 de enero.',
  "Switch to a child's record from the record menu at the top.": 'Abra el expediente de un hijo desde el menú de expedientes de arriba.',
  "Sofia's school asthma plan is due January 6": 'El plan escolar para el asma de Sofia vence el 6 de enero',
  'Dr. Shah will fill it in after the video check-in on January 4 and post it in Messages.': 'La Dra. Shah lo llenará después de la videoconsulta del 4 de enero y lo publicará en Mensajes.',
  "Mateo's flu shot is up to date": 'La vacuna contra la gripe de Mateo está al día',
  'His next well-child visit is due by March.': 'Su próximo control de niño sano debe hacerse antes de marzo.',
  'You can book it now.': 'Puede hacer la cita ahora.',
  "Lucas's sports physical is on January 13": 'El examen físico deportivo de Lucas es el 13 de enero',
  "Some parts of a teen's record stay private between the teen and the care team.": 'Algunas partes del expediente de un adolescente quedan en privado entre el adolescente y el equipo de atención.',
  'Sofia (age 4) has a well-child visit on February 17': 'Sofia (4 años) tiene un control de niño sano el 17 de febrero',
  "This is your niece's record, not your daughter's.": 'Este es el expediente de su sobrina, no el de su hija.',
  'Check the photo and date of birth at the top before you act.': 'Revise la foto y la fecha de nacimiento arriba antes de hacer algo.',
  'Your A1c is down to 6.6%': 'Su A1c bajó a 6.6 %',
  "That's your lowest result in a year.": 'Es su resultado más bajo en un año.',
  'Dr. Okafor left you a note about it.': 'La Dra. Okafor le dejó una nota al respecto.',
  'See appointments': 'Ver citas', 'See results': 'Ver resultados', 'See your visits': 'Ver sus citas', 'Open the message': 'Abrir el mensaje', 'Book a visit': 'Hacer una cita', 'Read the note': 'Leer la nota',
  // Visit types
  'Annual physical': 'Examen físico anual', 'Blood pressure and thyroid check': 'Control de presión arterial y tiroides', 'Medicare annual wellness visit': 'Visita anual de bienestar de Medicare',
  'Asthma check-in': 'Control del asma', 'Well-child visit': 'Control de niño sano', 'Ear check': 'Revisión de oídos', 'Sports physical': 'Examen físico deportivo', 'New-patient visit': 'Primera cita como paciente nuevo',
  'Diabetes follow-up': 'Seguimiento de la diabetes', 'Endocrinology check-in': 'Control de endocrinología', 'Endocrinology consult': 'Consulta de endocrinología',
  'Follow-up visit': 'Cita de seguimiento', 'Results follow-up': 'Seguimiento de resultados', 'Sick visit': 'Consulta por enfermedad', 'Medication review': 'Revisión de medicamentos', 'Endocrinology follow-up': 'Seguimiento de endocrinología',
  // Places and visit notes
  'Oakridge Family Medicine, suite 210': 'Oakridge Family Medicine, consultorio 210', 'Oakridge Pediatrics, suite 120': 'Oakridge Pediatrics, consultorio 120', 'Oakridge Specialty Center': 'Oakridge Specialty Center',
  'Video link opens 15 minutes before': 'El enlace de video se abre 15 minutos antes',
  'Bring all medicine bottles, including vitamins.': 'Traiga todos los frascos de medicamentos, incluidas las vitaminas.',
  'Have her inhaler and spacer handy so Dr. Shah can check the technique.': 'Tenga a mano su inhalador y su espaciador para que la Dra. Shah revise la técnica.',
  'Bring the school athletic form.': 'Traiga el formulario deportivo de la escuela.',
  'Fast for 8 hours before your lab draw.': 'No coma durante 8 horas antes de su análisis de sangre.',
  // Providers
  'Family medicine, primary care': 'Medicina familiar, atención primaria', 'Endocrinology': 'Endocrinología', 'Pediatrics': 'Pediatría',
  'Nurse triage team': 'Equipo de enfermería', 'Questions, refills, forms': 'Preguntas, resurtidos, formularios', 'Billing office': 'Oficina de facturación', 'Statements and insurance': 'Estados de cuenta y seguro',
  // Medicines (names stay; doses, directions and conditions translate)
  '5 mg tablet': 'tableta de 5 mg', '50 mcg tablet': 'tableta de 50 mcg', '70 mg tablet': 'tableta de 70 mg', '500 mg tablet': 'tableta de 500 mg', '10 mg tablet': 'tableta de 10 mg', '20 mg tablet': 'tableta de 20 mg',
  '90 mcg per puff': '90 mcg por inhalación', '0.15 mg': '0.15 mg',
  'Albuterol inhaler': 'Inhalador de albuterol', 'Epinephrine auto-injector': 'Autoinyector de epinefrina',
  'Take 1 tablet by mouth every morning': 'Tome 1 tableta por boca cada mañana', 'Take 1 tablet by mouth before breakfast': 'Tome 1 tableta por boca antes del desayuno',
  'Take 1 tablet once a week with a full glass of water': 'Tome 1 tableta una vez por semana con un vaso lleno de agua',
  '2 puffs with spacer every 4 hours as needed for wheezing': '2 inhalaciones con espaciador cada 4 horas si tiene silbido al respirar',
  'Use right away for a severe allergic reaction, then call 911': 'Úselo de inmediato ante una reacción alérgica grave y luego llame al 911',
  'Take 2 tablets by mouth with dinner': 'Tome 2 tabletas por boca con la cena', 'Take 1 tablet by mouth at bedtime': 'Tome 1 tableta por boca al acostarse',
  // Conditions
  'High blood pressure': 'Presión arterial alta', 'Underactive thyroid': 'Tiroides poco activa', 'Bone thinning': 'Pérdida de densidad ósea', 'Bone thinning (osteoporosis)': 'Pérdida de densidad ósea (osteoporosis)',
  'Asthma': 'Asma', 'Peanut allergy': 'Alergia al cacahuate', 'Mild persistent asthma': 'Asma persistente leve', 'Type 2 diabetes': 'Diabetes tipo 2', 'Type 2 diabetes, diagnosed 2023': 'Diabetes tipo 2, diagnosticada en 2023', 'High cholesterol': 'Colesterol alto',
  // Allergies
  'Sulfa drugs': 'Sulfas', 'Rash': 'Sarpullido', 'Moderate': 'Moderada', 'Peanuts': 'Cacahuates', 'Hives and swelling': 'Ronchas e hinchazón', 'Severe': 'Grave',
  'Amoxicillin': 'Amoxicilina', 'Mild': 'Leve', 'Penicillin': 'Penicilina', 'Hives': 'Ronchas',
  // Immunizations
  'Influenza': 'Influenza (gripe)', 'Influenza, high dose': 'Influenza (gripe), dosis alta', 'Shingles (RZV), dose 2': 'Herpes zóster (RZV), dosis 2', 'Pneumococcal (PCV20)': 'Neumococo (PCV20)',
  'Tdap': 'Tdap', 'MMR, dose 2': 'Triple viral (MMR), dosis 2', 'Varicella, dose 2': 'Varicela, dosis 2', 'DTaP, dose 5': 'DTaP, dosis 5', 'DTaP, dose 4': 'DTaP, dosis 4',
  'HPV, dose 2': 'VPH, dosis 2', 'MenACWY': 'MenACWY', 'COVID-19 updated dose': 'COVID-19, dosis actualizada',
  // Vitals
  'Blood pressure': 'Presión arterial', 'Weight': 'Peso', 'Pulse': 'Pulso', 'Height': 'Estatura', 'BMI': 'IMC',
  // Care reminders
  'Bone density scan': 'Densitometría ósea', 'Due by March 2027': 'Vence en marzo de 2027', 'School asthma action plan': 'Plan escolar de acción para el asma', 'Due before January 6': 'Vence antes del 6 de enero',
  'Kindergarten shots (DTaP, polio, MMR, varicella)': 'Vacunas para el kínder (DTaP, polio, triple viral, varicela)', 'Due before August 2027': 'Vence antes de agosto de 2027',
  'Diabetic eye exam': 'Examen de la vista por diabetes', 'Overdue since November 2026': 'Atrasado desde noviembre de 2026', 'Urine albumin test': 'Prueba de albúmina en orina', 'Due at your January visit': 'En su cita de enero',
  // Statements
  'Medicare annual wellness visit and labs': 'Visita anual de bienestar de Medicare y análisis', 'Sick visit, ear check': 'Consulta por enfermedad, revisión de oídos',
  'Annual physical with diabetes management': 'Examen físico anual con manejo de la diabetes', 'Lab work, A1c and lipid panel': 'Análisis de laboratorio, A1c y perfil de lípidos',
  // Lab reports and tests
  'Blood count and thyroid': 'Hemograma y tiroides', 'Kidney function panel': 'Panel de función renal', 'Hemoglobin check': 'Revisión de hemoglobina', 'Hemoglobin A1c': 'Hemoglobina A1c',
  'Lipid panel': 'Perfil de lípidos', 'Basic metabolic panel': 'Panel metabólico básico',
  'Creatinine': 'Creatinina', 'eGFR': 'TFGe', 'Potassium': 'Potasio', 'Hemoglobin': 'Hemoglobina', 'TSH': 'TSH', 'Total cholesterol': 'Colesterol total',
  'LDL cholesterol': 'Colesterol LDL', 'HDL cholesterol': 'Colesterol HDL', 'Triglycerides': 'Triglicéridos', 'Glucose, fasting': 'Glucosa en ayunas', 'Sodium': 'Sodio',
  'Kidney function is a little lower than last year, which is common at this age. We will recheck in three months and keep her blood pressure medicine the same.':
    'La función renal está un poco más baja que el año pasado, algo común a esta edad. La volveremos a revisar en tres meses y mantendremos igual su medicamento para la presión.',
  'Normal for her age. No iron supplement needed.': 'Normal para su edad. No necesita suplemento de hierro.',
  'Improving steadily, and under the goal of 7% we set together. Keep the evening walks going.': 'Mejora de forma constante y está por debajo de la meta de 7 % que fijamos juntos. Siga con las caminatas por la tarde.',
  'Kidney function is normal. Fasting glucose fits with where your A1c was at the time.': 'La función renal es normal. La glucosa en ayunas concuerda con su A1c de ese momento.',
}
