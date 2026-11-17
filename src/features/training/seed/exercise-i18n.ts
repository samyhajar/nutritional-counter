/**
 * German and Arabic versions of every exercise's name, cues and mistakes.
 * Written for this app (not machine-translated). The English text lives in
 * program.ts; free-exercise-db's long instructions stay English.
 */
export interface ExerciseTranslation {
  name: string;
  cues: string[];
  mistakes: string[];
}

export type ExerciseI18n = { de: ExerciseTranslation; ar: ExerciseTranslation };

export const EXERCISE_I18N: Record<string, ExerciseI18n> = {
  // ---- Upper A
  "machine-chest-press": {
    de: {
      name: "Brustpresse (Maschine)",
      cues: ["Sitz so einstellen, dass die Griffe auf Brustmitte sind.", "Schulterblätter nach hinten unten gegen das Polster.", "Gleichmäßig drücken; kurz vor dem Durchstrecken der Ellbogen stoppen.", "Zwei Sekunden kontrolliert ablassen."],
      mistakes: ["Schultern zu den Ohren hochziehen.", "Aus der unteren Position herausfedern."],
    },
    ar: {
      name: "ضغط صدر على الجهاز",
      cues: ["اضبط المقعد بحيث تكون المقابض عند منتصف الصدر.", "لوحا الكتف للخلف وللأسفل ملتصقان بالمسند.", "ادفع بسلاسة وتوقّف قبل قفل المرفقين.", "أنزل بتحكّم خلال ثانيتين."],
      mistakes: ["رفع الكتفين نحو الأذنين.", "الارتداد من الوضع السفلي."],
    },
  },
  "lat-pulldown": {
    de: {
      name: "Latzug",
      cues: ["Griff etwas breiter als schulterbreit, Oberschenkel unter dem Polster fixiert.", "Die Ellbogen nach unten Richtung Gesäßtaschen führen.", "Stange zur oberen Brust, Brust raus, nur leicht zurücklehnen.", "Oben die Arme jede Wiederholung ganz strecken."],
      mistakes: ["Mit dem Oberkörper schwingen, um Schwung zu holen.", "Die Stange hinter den Nacken ziehen."],
    },
    ar: {
      name: "سحب علوي",
      cues: ["قبضة أعرض قليلًا من الكتفين، والفخذان مثبّتان تحت المسند.", "قُد الحركة بالمرفقين نزولًا نحو الجيوب الخلفية.", "البار إلى أعلى الصدر، الصدر مرفوع، وميل خفيف للخلف فقط.", "دع الذراعين تمتدّان بالكامل في الأعلى مع كل تكرار."],
      mistakes: ["هزّ الجذع لتوليد زخم.", "سحب البار خلف الرقبة."],
    },
  },
  "seated-shoulder-press": {
    de: {
      name: "Schulterpresse sitzend",
      cues: ["Die Griffe starten etwa auf Ohrhöhe.", "Rippen runter, unterer Rücken leicht am Polster.", "Nach oben und leicht nach innen drücken; oben nicht anschlagen.", "Kurzhanteln sind eine gute Alternative."],
      mistakes: ["Den unteren Rücken stark ins Hohlkreuz drücken.", "Die Ellbogen gerade zur Seite abspreizen."],
    },
    ar: {
      name: "ضغط كتف جالسًا",
      cues: ["تبدأ المقابض عند مستوى الأذنين تقريبًا.", "الأضلاع للأسفل، وأسفل الظهر ملامس للمسند برفق.", "ادفع للأعلى وقليلًا للداخل؛ لا تصدم في الأعلى.", "الدمبل بديل جيد."],
      mistakes: ["تقويس أسفل الظهر بشدة.", "فتح المرفقين بالكامل إلى الجانبين."],
    },
  },
  "seated-cable-row": {
    de: {
      name: "Kabelrudern sitzend",
      cues: ["Neutrale Wirbelsäule, Knie leicht gebeugt.", "Den Griff zu den unteren Rippen ziehen, Ellbogen nah am Körper.", "Die Schulterblätter einen Moment zusammenziehen.", "Auf dem Rückweg mit den Schulterblättern nach vorn greifen."],
      mistakes: ["Zurücklehnen, um die Wiederholung zu beenden.", "Den unteren Rücken in der Dehnung runden."],
    },
    ar: {
      name: "تجديف بالكابل جالسًا",
      cues: ["عمود فقري محايد، والركبتان مثنيتان قليلًا.", "اسحب المقبض نحو الأضلاع السفلية والمرفقان قريبان من الجسم.", "اضغط لوحي الكتف معًا للحظة.", "مدّ لوحي الكتف للأمام في طريق العودة."],
      mistakes: ["الميل للخلف لإنهاء التكرار.", "تقويس أسفل الظهر عند التمدّد."],
    },
  },
  "dumbbell-biceps-curl": {
    de: {
      name: "Bizepscurl mit Kurzhanteln",
      cues: ["Ellbogen fest neben den Rippen.", "Ohne Schwung curlen; langsam ablassen.", "Oben Handflächen nach oben, unten ganz strecken.", "Etwa 8 kg nur, wenn die Wiederholungen sauber bleiben."],
      mistakes: ["Mit dem Oberkörper schwingen.", "Halbe Wiederholungen unten."],
    },
    ar: {
      name: "ثني البايسبس بالدمبل",
      cues: ["المرفقان مثبّتان بجانب الأضلاع.", "اثنِ دون تأرجح؛ وأنزل ببطء.", "راحتا اليدين للأعلى في القمة، وتمدّد كامل في الأسفل.", "جرّب نحو 8 كغ فقط إن بقيت التكرارات منضبطة."],
      mistakes: ["تأرجح الجذع.", "نصف تكرارات في الأسفل."],
    },
  },
  "cable-triceps-pushdown": {
    de: {
      name: "Trizepsdrücken am Kabel",
      cues: ["Ellbogen angelegt und ruhig.", "Bis zur vollen Streckung drücken, unten das Seil auseinanderziehen.", "Die Unterarme vor der nächsten Wiederholung bis etwa 90° kommen lassen."],
      mistakes: ["Ellbogen wandern nach vorn.", "Mit dem Körpergewicht auf den Zug drücken."],
    },
    ar: {
      name: "دفع الترايسبس بالكابل",
      cues: ["المرفقان ملتصقان بالجسم وثابتان.", "ادفع حتى التمدّد الكامل وافصل الحبل في الأسفل.", "دع الساعدين يرتفعان إلى نحو 90° قبل التكرار التالي."],
      mistakes: ["انزلاق المرفقين للأمام.", "استخدام وزن الجسم لدفع الكابل."],
    },
  },
  // ---- Lower A
  "leg-press": {
    de: {
      name: "Beinpresse",
      cues: ["Füße schulterbreit, in der Mitte der Plattform.", "Absenken, bis die Knie etwa 90° erreichen, ohne dass die Hüfte abhebt.", "Durch den ganzen Fuß drücken; die Knie nicht hart durchstrecken."],
      mistakes: ["Der untere Rücken rundet sich unten vom Polster ab.", "Die Knie kippen nach innen."],
    },
    ar: {
      name: "ضغط الأرجل",
      cues: ["القدمان بعرض الكتفين في منتصف المنصّة.", "أنزل حتى تصل الركبتان إلى نحو 90° دون أن يرتفع الوركان.", "ادفع بكامل القدم؛ ولا تقفل الركبتين بقوة."],
      mistakes: ["تقوّس أسفل الظهر وابتعاده عن المسند في الأسفل.", "انهيار الركبتين للداخل."],
    },
  },
  "seated-leg-curl": {
    de: {
      name: "Beinbeuger sitzend",
      cues: ["Polster knapp über den Fersen, Oberschenkelpolster eng.", "Ganz nach unten beugen, kurz halten.", "Langsam in die volle Dehnung zurück."],
      mistakes: ["Die Hüfte anheben, um das Gewicht herunterzuschummeln.", "Das Gewicht zurückfallen lassen."],
    },
    ar: {
      name: "ثني الساق جالسًا",
      cues: ["المسند فوق الكعبين مباشرة، ومسند الفخذ محكم.", "اثنِ حتى النهاية وتوقّف لحظة.", "عُد ببطء إلى التمدّد الكامل."],
      mistakes: ["رفع الوركين للغشّ في إنزال الوزن.", "ترك الوزن يرتدّ للأعلى."],
    },
  },
  "leg-extension": {
    de: {
      name: "Beinstrecker",
      cues: ["Kniegelenk auf Höhe der Drehachse der Maschine.", "Ganz strecken und kurz anspannen.", "Kontrolliert ablassen."],
      mistakes: ["Das Gewicht mit Schwung hochkicken."],
    },
    ar: {
      name: "مدّ الساق",
      cues: ["مفصل الركبة محاذٍ لمحور الجهاز.", "مدّ بالكامل واضغط للحظة.", "أنزل بتحكّم."],
      mistakes: ["ركل الوزن للأعلى بالزخم."],
    },
  },
  "standing-calf-raise": {
    de: {
      name: "Wadenheben stehend",
      cues: ["Fußballen auf der Kante, Fersen frei.", "Unten volle Dehnung, kurz halten.", "So hoch wie möglich; oben kurz halten."],
      mistakes: ["Aus der Dehnung herausfedern."],
    },
    ar: {
      name: "رفع السمانة واقفًا",
      cues: ["مقدّمتا القدمين على الحافة والكعبان حرّان.", "تمدّد كامل في الأسفل مع توقّف.", "ارتفع إلى أقصى حدّ؛ وتوقّف في الأعلى."],
      mistakes: ["الارتداد من وضع التمدّد."],
    },
  },
  "cable-crunch": {
    de: {
      name: "Kabel-Crunch",
      cues: ["Knien, Seil neben dem Kopf halten.", "Die Rippen zur Hüfte einrollen; die Hüfte bleibt still.", "Den Weg nach oben kontrollieren."],
      mistakes: ["Mit den Armen ziehen.", "In der Hüfte statt in der Wirbelsäule beugen."],
    },
    ar: {
      name: "كرنش بالكابل",
      cues: ["اركع وأمسك الحبل بجانب الرأس.", "لفّ الأضلاع نحو الوركين؛ والوركان ثابتان.", "تحكّم في طريق العودة للأعلى."],
      mistakes: ["السحب بالذراعين.", "الثني من الوركين بدل العمود الفقري."],
    },
  },
  // ---- Upper B
  "incline-dumbbell-press": {
    de: {
      name: "Schrägbankdrücken mit Kurzhanteln",
      cues: ["Bank auf etwa 30°.", "Kurzhanteln starten auf Brusthöhe, Ellbogen etwa 45° vom Körper.", "Nach oben und leicht zusammen drücken.", "Zwei Sekunden ablassen."],
      mistakes: ["Ellbogen auf 90° abgespreizt.", "Die Hüfte von der Bank heben."],
    },
    ar: {
      name: "ضغط مائل بالدمبل",
      cues: ["المقعد بزاوية 30° تقريبًا.", "يبدأ الدمبل عند مستوى الصدر والمرفقان بزاوية 45° تقريبًا عن الجسم.", "ادفع للأعلى وقليلًا نحو بعضهما.", "أنزل خلال ثانيتين."],
      mistakes: ["فتح المرفقين إلى 90°.", "رفع الوركين عن المقعد."],
    },
  },
  "chest-supported-row": {
    de: {
      name: "Brustgestütztes Rudern",
      cues: ["Brust auf einer Schrägbank, Arme hängen.", "Die Ellbogen nach oben und hinten Richtung Hüfte rudern.", "Schulterblätter zusammenziehen, dann ganz ablassen."],
      mistakes: ["Die Brust von der Bank heben.", "Schulterheben statt Rudern."],
    },
    ar: {
      name: "تجديف مسنود بالصدر",
      cues: ["الصدر على مقعد مائل والذراعان متدلّيتان.", "جدّف بالمرفقين للأعلى وللخلف نحو الوركين.", "اضغط لوحي الكتف ثم أنزل بالكامل."],
      mistakes: ["رفع الصدر عن المقعد.", "رفع الكتفين بدل التجديف."],
    },
  },
  "dumbbell-lateral-raise": {
    de: {
      name: "Seitheben mit Kurzhanteln",
      cues: ["Leicht nach vorn geneigt, Ellbogen locker.", "Bis auf Schulterhöhe heben, die Ellbogen führen.", "Langsam ablassen; leicht und sauber bleiben."],
      mistakes: ["Die Gewichte hochschwingen.", "Mit dem Trapez schulterheben."],
    },
    ar: {
      name: "رفرفة جانبية بالدمبل",
      cues: ["ميل خفيف للأمام والمرفقان مرنان.", "ارفع إلى مستوى الكتف مع قيادة المرفقين.", "أنزل ببطء؛ حافظ على الوزن خفيفًا والحركة منضبطة."],
      mistakes: ["تأرجح الأوزان للأعلى.", "رفع الكتفين بالعضلة شبه المنحرفة."],
    },
  },
  "pec-deck-fly": {
    de: {
      name: "Butterfly",
      cues: ["Griffe auf Brusthöhe, Ellbogen leicht gebeugt.", "Die Arme in einem weiten Bogen zusammenführen.", "Nur so weit öffnen, wie es für die Schultern angenehm ist."],
      mistakes: ["In der offenen Position überdehnen."],
    },
    ar: {
      name: "تفتيح صدر على الجهاز",
      cues: ["المقابض عند مستوى الصدر مع ثنية خفيفة في المرفقين.", "اجمع الذراعين في قوس واسع.", "افتح فقط بقدر ما يكون مريحًا للكتفين."],
      mistakes: ["الإفراط في التمدّد عند الوضع المفتوح."],
    },
  },
  "hammer-curl": {
    de: {
      name: "Hammercurls",
      cues: ["Neutraler Griff, Daumen nach oben.", "Ohne Schwung curlen; langsam ablassen."],
      mistakes: ["Mit dem Oberkörper schwingen."],
    },
    ar: {
      name: "ثني المطرقة",
      cues: ["قبضة محايدة والإبهامان للأعلى.", "اثنِ دون تأرجح؛ وأنزل ببطء."],
      mistakes: ["تأرجح الجذع."],
    },
  },
  "overhead-cable-triceps-extension": {
    de: {
      name: "Trizepsdrücken über Kopf am Kabel",
      cues: ["Mit dem Rücken zum Turm, Seil hinter dem Kopf.", "Die Arme nach vorn oben strecken; Ellbogen bleiben nah an den Ohren.", "Auf dem Rückweg den Trizeps dehnen."],
      mistakes: ["Die Ellbogen weit abspreizen.", "Den Rücken ins Hohlkreuz drücken."],
    },
    ar: {
      name: "مدّ الترايسبس فوق الرأس بالكابل",
      cues: ["اعطِ ظهرك لجهاز الكابل والحبل خلف الرأس.", "مدّ الذراعين للأمام وللأعلى؛ والمرفقان قريبان من الأذنين.", "مدّد الترايسبس في طريق العودة."],
      mistakes: ["فتح المرفقين بشكل واسع.", "تقويس الظهر للدفع."],
    },
  },
  // ---- Lower B
  "goblet-squat": {
    de: {
      name: "Goblet Squat",
      cues: ["Eine Kurzhantel (oder Kettlebell) vor der Brust halten.", "Zwischen die Fersen setzen, Brust hoch.", "Knie über die Zehen; durch den ganzen Fuß hochdrücken."],
      mistakes: ["Fersen heben ab.", "Oberen Rücken runden."],
    },
    ar: {
      name: "قرفصاء الكأس",
      cues: ["أمسك دمبل واحدًا (أو كيتل بيل) أمام الصدر.", "اجلس بين الكعبين والصدر مرفوع.", "الركبتان في اتجاه أصابع القدمين؛ وادفع بكامل القدم للأعلى."],
      mistakes: ["ارتفاع الكعبين.", "تقويس أعلى الظهر."],
    },
  },
  "dumbbell-romanian-deadlift": {
    de: {
      name: "Rumänisches Kreuzheben mit Kurzhanteln",
      cues: ["Knie locker, Kurzhanteln nah an den Oberschenkeln.", "Die Hüfte nach hinten schieben; der Rücken bleibt gerade.", "Absenken, bis die hintere Oberschenkelmuskulatur dehnt, dann aufrichten."],
      mistakes: ["Den unteren Rücken runden.", "Daraus eine Kniebeuge machen."],
    },
    ar: {
      name: "رفعة رومانية بالدمبل",
      cues: ["الركبتان مرنتان والدمبل قريب من الفخذين.", "ادفع الوركين للخلف؛ ويبقى الظهر مستويًا.", "أنزل حتى تتمدّد أوتار الركبة، ثم قف منتصبًا."],
      mistakes: ["تقويس أسفل الظهر.", "تحويلها إلى قرفصاء."],
    },
  },
  "hip-thrust": {
    de: {
      name: "Hip Thrust (Maschine)",
      cues: ["Oberer Rücken am Polster, Füße flach.", "Die Hüfte nach oben drücken, bis der Oberkörper waagerecht ist; Kinn leicht eingezogen.", "Oben das Gesäß anspannen, kontrolliert ablassen."],
      mistakes: ["Oben den unteren Rücken überstrecken."],
    },
    ar: {
      name: "دفع الورك (جهاز)",
      cues: ["أعلى الظهر على المسند والقدمان مستويتان.", "ادفع الوركين للأعلى حتى يصبح الجذع مستويًا؛ والذقن مضمومة.", "اضغط عضلات المؤخرة في الأعلى وأنزل بتحكّم."],
      mistakes: ["فرط تمدّد أسفل الظهر في الأعلى."],
    },
  },
  "seated-calf-raise": {
    de: {
      name: "Wadenheben sitzend",
      cues: ["Polster quer über den unteren Oberschenkeln.", "Unten volle Dehnung, kurz halten.", "Hoch rauf und oben kurz halten."],
      mistakes: ["Federn."],
    },
    ar: {
      name: "رفع السمانة جالسًا",
      cues: ["المسند عبر أسفل الفخذين.", "تمدّد كامل في الأسفل مع توقّف.", "ارتفع عاليًا وتوقّف في الأعلى."],
      mistakes: ["الارتداد."],
    },
  },
  plank: {
    de: {
      name: "Unterarmstütz (Plank)",
      cues: ["Unterarme am Boden, Ellbogen unter den Schultern.", "Gesäß anspannen, Rippen runter, eine gerade Linie.", "Normal atmen; aufhören, wenn die Hüfte absinkt."],
      mistakes: ["Hüfte sinkt ab oder geht nach oben."],
    },
    ar: {
      name: "بلانك",
      cues: ["الساعدان على الأرض والمرفقان تحت الكتفين.", "اضغط المؤخرة، الأضلاع للأسفل، وخط واحد مستقيم.", "تنفّس بشكل طبيعي؛ وتوقّف عندما يهبط الوركان."],
      mistakes: ["هبوط الوركين أو ارتفاعهما."],
    },
  },
  // ---- Substitutions
  "cable-chest-press": {
    de: {
      name: "Brustpresse am Kabel",
      cues: ["In Schrittstellung stehen, Griffe auf Brusthöhe.", "Nach vorn und zusammen drücken; den Rückweg kontrollieren."],
      mistakes: ["Zu weit nach vorn lehnen."],
    },
    ar: {
      name: "ضغط صدر بالكابل",
      cues: ["قف بوضع الخطوة والمقابض عند مستوى الصدر.", "ادفع للأمام ونحو بعضهما؛ وتحكّم في العودة."],
      mistakes: ["الميل للأمام أكثر من اللازم."],
    },
  },
  "dumbbell-shoulder-press": {
    de: {
      name: "Schulterdrücken mit Kurzhanteln",
      cues: ["Sitzend mit Rückenlehne, Kurzhanteln auf Ohrhöhe.", "Nach oben drücken, ohne die Ellbogen ganz abzuspreizen; Rippen runter."],
      mistakes: ["Den unteren Rücken ins Hohlkreuz drücken."],
    },
    ar: {
      name: "ضغط كتف بالدمبل",
      cues: ["جالسًا بمسند للظهر والدمبل عند مستوى الأذنين.", "ادفع للأعلى دون فتح المرفقين بالكامل؛ والأضلاع للأسفل."],
      mistakes: ["تقويس أسفل الظهر."],
    },
  },
  "machine-biceps-curl": {
    de: {
      name: "Bizepscurl (Maschine)",
      cues: ["Ellbogen auf dem Polster, in Linie mit der Drehachse.", "Ganz curlen, langsam ablassen."],
      mistakes: ["Die Ellbogen vom Polster heben."],
    },
    ar: {
      name: "ثني البايسبس على الجهاز",
      cues: ["المرفقان على المسند في محاذاة المحور.", "اثنِ بالكامل وأنزل ببطء."],
      mistakes: ["رفع المرفقين عن المسند."],
    },
  },
  // ---- Library: chest
  "barbell-bench-press": {
    de: {
      name: "Bankdrücken mit der Langhantel",
      cues: ["Schulterblätter zusammen und nach unten, Füße fest am Boden.", "Stange zur unteren Brust, Ellbogen etwa 45° vom Körper.", "Hochdrücken, kurz vor dem Durchstrecken stoppen."],
      mistakes: ["Die Stange von der Brust abprallen lassen.", "Das Gesäß von der Bank heben."],
    },
    ar: {
      name: "ضغط بنش بالبار",
      cues: ["لوحا الكتف مضمومان وللأسفل، والقدمان ثابتتان على الأرض.", "البار إلى أسفل الصدر والمرفقان بزاوية 45° تقريبًا عن الجسم.", "ادفع للأعلى وتوقّف قبل قفل المرفقين."],
      mistakes: ["ارتداد البار عن الصدر.", "رفع المؤخرة عن المقعد."],
    },
  },
  "dumbbell-bench-press": {
    de: {
      name: "Bankdrücken mit Kurzhanteln",
      cues: ["Kurzhanteln auf Brusthöhe, Handgelenke gerade.", "Nach oben und leicht zusammen drücken.", "Langsam bis zur Dehnung ablassen."],
      mistakes: ["Ellbogen auf 90° abgespreizt."],
    },
    ar: {
      name: "ضغط بنش بالدمبل",
      cues: ["الدمبل عند مستوى الصدر والمعصمان مستقيمان.", "ادفع للأعلى وقليلًا نحو بعضهما.", "أنزل ببطء حتى التمدّد."],
      mistakes: ["فتح المرفقين إلى 90°."],
    },
  },
  "cable-crossover": {
    de: {
      name: "Cable Crossover",
      cues: ["Schrittstellung, leichter Vorwärtsneigung.", "Die Hände in einem Bogen vor dem Körper zusammenführen.", "Die Dehnung oben kontrollieren."],
      mistakes: ["Die Arme ganz strecken und aus den Schultern drücken."],
    },
    ar: {
      name: "تقاطع الكابل",
      cues: ["وضع الخطوة مع ميل خفيف للأمام.", "اجمع اليدين في قوس أمام الجسم.", "تحكّم في التمدّد في الأعلى."],
      mistakes: ["مدّ الذراعين بالكامل والدفع من الكتفين."],
    },
  },
  "push-up": {
    de: {
      name: "Liegestütz",
      cues: ["Hände etwas breiter als die Schultern, Körper eine gerade Linie.", "Brust bis knapp über den Boden, Ellbogen etwa 45°.", "Gesäß und Bauch anspannen."],
      mistakes: ["Hüfte hängt durch.", "Ellbogen weit abgespreizt."],
    },
    ar: {
      name: "ضغط (بوش أب)",
      cues: ["اليدان أعرض قليلًا من الكتفين والجسم خط مستقيم.", "الصدر حتى يقترب من الأرض والمرفقان بزاوية 45° تقريبًا.", "اضغط المؤخرة والبطن."],
      mistakes: ["هبوط الوركين.", "فتح المرفقين بشكل واسع."],
    },
  },
  "machine-incline-press": {
    de: {
      name: "Schrägbankdrücken (Maschine)",
      cues: ["Griffe auf Höhe der oberen Brust.", "Nach oben und vorn drücken, Schulterblätter am Polster.", "Kontrolliert ablassen."],
      mistakes: ["Schultern nach vorn rollen."],
    },
    ar: {
      name: "ضغط مائل على الجهاز",
      cues: ["المقابض عند مستوى أعلى الصدر.", "ادفع للأعلى وللأمام ولوحا الكتف على المسند.", "أنزل بتحكّم."],
      mistakes: ["تدوير الكتفين للأمام."],
    },
  },
  // ---- Library: back
  "pull-up": {
    de: {
      name: "Klimmzug",
      cues: ["Obergriff etwas breiter als die Schultern.", "Die Ellbogen nach unten ziehen, Brust zur Stange.", "Unten die Arme ganz strecken."],
      mistakes: ["Mit den Beinen Schwung holen.", "Halbe Wiederholungen."],
    },
    ar: {
      name: "عقلة",
      cues: ["قبضة علوية أعرض قليلًا من الكتفين.", "اسحب المرفقين للأسفل والصدر نحو البار.", "مدّ الذراعين بالكامل في الأسفل."],
      mistakes: ["استخدام الساقين للزخم.", "نصف تكرارات."],
    },
  },
  "chin-up": {
    de: {
      name: "Klimmzug im Untergriff",
      cues: ["Untergriff schulterbreit.", "Ziehen, bis das Kinn über der Stange ist.", "Kontrolliert in den Hang zurück."],
      mistakes: ["Oben das Kinn zur Stange recken statt den Körper zu heben."],
    },
    ar: {
      name: "عقلة بقبضة سفلية",
      cues: ["قبضة سفلية بعرض الكتفين.", "اسحب حتى يتجاوز الذقن البار.", "عُد إلى التعلّق بتحكّم."],
      mistakes: ["مدّ الذقن نحو البار بدل رفع الجسم."],
    },
  },
  "barbell-row": {
    de: {
      name: "Langhantelrudern",
      cues: ["Oberkörper etwa 45° nach vorn, Rücken gerade.", "Die Stange zum unteren Bauch ziehen, Ellbogen nach hinten.", "Oben kurz halten, dann langsam ablassen."],
      mistakes: ["Den Oberkörper hochreißen.", "Den unteren Rücken runden."],
    },
    ar: {
      name: "تجديف بالبار",
      cues: ["الجذع مائل للأمام نحو 45° والظهر مستقيم.", "اسحب البار نحو أسفل البطن والمرفقان للخلف.", "توقّف لحظة في الأعلى ثم أنزل ببطء."],
      mistakes: ["رفع الجذع بعنف.", "تقويس أسفل الظهر."],
    },
  },
  "one-arm-dumbbell-row": {
    de: {
      name: "Einarmiges Kurzhantelrudern",
      cues: ["Eine Hand und ein Knie auf der Bank, Rücken flach.", "Den Ellbogen nach hinten zur Hüfte ziehen.", "Unten die Schulter nach vorn sinken lassen."],
      mistakes: ["Den Oberkörper aufdrehen."],
    },
    ar: {
      name: "تجديف بدمبل بذراع واحدة",
      cues: ["يد وركبة على المقعد والظهر مستوٍ.", "اسحب المرفق للخلف نحو الورك.", "دع الكتف ينزل للأمام في الأسفل."],
      mistakes: ["تدوير الجذع."],
    },
  },
  "straight-arm-pulldown": {
    de: {
      name: "Überzüge am Kabel (gestreckte Arme)",
      cues: ["Arme fast gestreckt, leichte Vorneigung.", "Die Stange im Bogen zu den Oberschenkeln ziehen.", "Oben den Lat dehnen."],
      mistakes: ["Die Ellbogen beugen und zum Trizepsdrücken machen."],
    },
    ar: {
      name: "سحب بالذراعين المستقيمتين",
      cues: ["الذراعان شبه ممدودتين مع ميل خفيف للأمام.", "اسحب البار في قوس نحو الفخذين.", "مدّد العضلة الظهرية في الأعلى."],
      mistakes: ["ثني المرفقين وتحويلها إلى دفع ترايسبس."],
    },
  },
  "face-pull": {
    de: {
      name: "Face Pull",
      cues: ["Seil auf Augenhöhe, Daumen zeigen zu dir.", "Zum Gesicht ziehen, Ellbogen hoch und weit.", "Hinten die Schulterblätter zusammenziehen."],
      mistakes: ["Zu schwer und mit dem Rücken ziehen."],
    },
    ar: {
      name: "سحب الوجه",
      cues: ["الحبل عند مستوى العينين والإبهامان نحوك.", "اسحب نحو الوجه والمرفقان عاليان وواسعان.", "اضغط لوحي الكتف معًا في الخلف."],
      mistakes: ["وزن ثقيل جدًا والسحب بالظهر."],
    },
  },
  "back-extension": {
    de: {
      name: "Rückenstrecker (Hyperextension)",
      cues: ["Polster auf Höhe der Hüftbeuge.", "Mit geradem Rücken absenken, dann aufrichten, bis der Körper eine Linie ist.", "Gesäß oben anspannen."],
      mistakes: ["Über die Linie hinaus ins Hohlkreuz."],
    },
    ar: {
      name: "مدّ الظهر",
      cues: ["المسند عند ثنية الورك.", "انزل بظهر مستقيم ثم ارتفع حتى يصبح الجسم خطًا واحدًا.", "اضغط المؤخرة في الأعلى."],
      mistakes: ["تجاوز الخط إلى فرط التمدّد."],
    },
  },
  "barbell-deadlift": {
    de: {
      name: "Kreuzheben mit der Langhantel",
      cues: ["Stange über der Fußmitte, Schienbeine nah dran.", "Brust raus, Rücken gerade, durch den Boden drücken.", "Hüfte und Schultern gemeinsam hochbringen; oben nicht überstrecken."],
      mistakes: ["Den Rücken runden.", "Die Hüfte zuerst hochschießen lassen."],
    },
    ar: {
      name: "رفعة أرضية بالبار",
      cues: ["البار فوق منتصف القدم والساقان قريبتان منه.", "الصدر مرفوع والظهر مستقيم وادفع الأرض.", "ارفع الوركين والكتفين معًا؛ ولا تفرط في التمدّد في الأعلى."],
      mistakes: ["تقويس الظهر.", "ارتفاع الوركين أولًا."],
    },
  },
  "dumbbell-shrug": {
    de: {
      name: "Schulterheben mit Kurzhanteln",
      cues: ["Arme hängen locker, Kurzhanteln seitlich.", "Die Schultern gerade nach oben zu den Ohren ziehen.", "Oben kurz halten, langsam ablassen."],
      mistakes: ["Die Schultern kreisen."],
    },
    ar: {
      name: "هزّ الكتفين بالدمبل",
      cues: ["الذراعان متدلّيتان والدمبل بجانب الجسم.", "ارفع الكتفين مباشرة نحو الأذنين.", "توقّف في الأعلى وأنزل ببطء."],
      mistakes: ["تدوير الكتفين."],
    },
  },
  // ---- Library: shoulders
  "arnold-press": {
    de: {
      name: "Arnold-Press",
      cues: ["Start mit Handflächen zu dir auf Brusthöhe.", "Beim Drücken die Hände nach außen drehen.", "Auf dem Rückweg wieder eindrehen."],
      mistakes: ["Den unteren Rücken ins Hohlkreuz drücken."],
    },
    ar: {
      name: "ضغط أرنولد",
      cues: ["ابدأ وراحتا اليدين نحوك عند مستوى الصدر.", "أدر اليدين للخارج أثناء الدفع.", "أعد تدويرهما في طريق العودة."],
      mistakes: ["تقويس أسفل الظهر."],
    },
  },
  "front-raise": {
    de: {
      name: "Frontheben",
      cues: ["Leichtes Gewicht, Arme fast gestreckt.", "Bis auf Schulterhöhe heben, nicht höher.", "Langsam ablassen."],
      mistakes: ["Mit dem Oberkörper schwingen."],
    },
    ar: {
      name: "رفرفة أمامية",
      cues: ["وزن خفيف والذراعان شبه ممدودتين.", "ارفع إلى مستوى الكتف وليس أعلى.", "أنزل ببطء."],
      mistakes: ["تأرجح الجذع."],
    },
  },
  "rear-delt-fly": {
    de: {
      name: "Reverse Flys",
      cues: ["Oberkörper nach vorn, Rücken flach.", "Die Arme leicht gebeugt nach außen heben.", "Hintere Schulter anspannen, langsam zurück."],
      mistakes: ["Zu schwer und mit Schwung."],
    },
    ar: {
      name: "رفرفة الكتف الخلفي",
      cues: ["الجذع مائل للأمام والظهر مستوٍ.", "ارفع الذراعين للخارج مع ثنية خفيفة.", "اضغط الكتف الخلفي وعُد ببطء."],
      mistakes: ["وزن ثقيل جدًا مع زخم."],
    },
  },
  "upright-row": {
    de: {
      name: "Aufrechtes Rudern",
      cues: ["Griff etwas breiter als die Schultern.", "Die Ellbogen hoch und nach außen führen, Stange nah am Körper.", "Nur bis Brusthöhe ziehen."],
      mistakes: ["Zu eng greifen und zu hoch ziehen."],
    },
    ar: {
      name: "تجديف عمودي",
      cues: ["قبضة أعرض قليلًا من الكتفين.", "قُد الحركة بالمرفقين للأعلى وللخارج والبار قريب من الجسم.", "اسحب حتى مستوى الصدر فقط."],
      mistakes: ["قبضة ضيّقة جدًا وسحب أعلى من اللازم."],
    },
  },
  // ---- Library: legs
  "barbell-squat": {
    de: {
      name: "Kniebeuge mit der Langhantel",
      cues: ["Stange auf dem oberen Rücken, Füße schulterbreit.", "Hüfte und Knie zugleich beugen, Brust hoch.", "So tief, wie der Rücken gerade bleibt; durch den ganzen Fuß hoch."],
      mistakes: ["Knie kippen nach innen.", "Fersen heben ab."],
    },
    ar: {
      name: "قرفصاء بالبار",
      cues: ["البار على أعلى الظهر والقدمان بعرض الكتفين.", "اثنِ الوركين والركبتين معًا والصدر مرفوع.", "انزل بقدر ما يبقى الظهر مستقيمًا؛ وادفع بكامل القدم للأعلى."],
      mistakes: ["انهيار الركبتين للداخل.", "ارتفاع الكعبين."],
    },
  },
  "hack-squat": {
    de: {
      name: "Hackenschmidt-Kniebeuge (Maschine)",
      cues: ["Rücken und Schultern fest am Polster.", "Bis etwa 90° im Knie absenken.", "Durch den ganzen Fuß hochdrücken, nicht durchstrecken."],
      mistakes: ["Die Fersen abheben."],
    },
    ar: {
      name: "هاك سكوات على الجهاز",
      cues: ["الظهر والكتفان ثابتان على المسند.", "انزل حتى نحو 90° في الركبة.", "ادفع بكامل القدم للأعلى دون قفل الركبتين."],
      mistakes: ["ارتفاع الكعبين."],
    },
  },
  "dumbbell-lunge": {
    de: {
      name: "Ausfallschritte mit Kurzhanteln",
      cues: ["Großer Schritt nach vorn, Oberkörper aufrecht.", "Hinteres Knie Richtung Boden, vorderes Knie über dem Fuß.", "Über die vordere Ferse zurückdrücken."],
      mistakes: ["Zu kurzer Schritt, Knie weit vor den Zehen."],
    },
    ar: {
      name: "طعنات بالدمبل",
      cues: ["خطوة كبيرة للأمام والجذع منتصب.", "الركبة الخلفية نحو الأرض والركبة الأمامية فوق القدم.", "ادفع عبر الكعب الأمامي للعودة."],
      mistakes: ["خطوة قصيرة جدًا والركبة متقدّمة كثيرًا عن أصابع القدم."],
    },
  },
  "dumbbell-split-squat": {
    de: {
      name: "Split Squat mit Kurzhanteln",
      cues: ["Schrittstellung halten, Gewichte seitlich.", "Gerade nach unten absenken, Oberkörper aufrecht.", "Durch das vordere Bein hochdrücken."],
      mistakes: ["Das Becken kippt zur Seite."],
    },
    ar: {
      name: "قرفصاء منفصلة بالدمبل",
      cues: ["حافظ على وضع الخطوة والأوزان بجانب الجسم.", "انزل عموديًا والجذع منتصب.", "ادفع بالساق الأمامية للأعلى."],
      mistakes: ["ميل الحوض إلى الجانب."],
    },
  },
  "barbell-romanian-deadlift": {
    de: {
      name: "Rumänisches Kreuzheben mit der Langhantel",
      cues: ["Stange nah an den Oberschenkeln, Knie locker.", "Hüfte nach hinten, Rücken gerade, bis die Rückseite dehnt.", "Hüfte nach vorn drücken, um aufzurichten."],
      mistakes: ["Den Rücken runden.", "Die Stange vom Körper weg lassen."],
    },
    ar: {
      name: "رفعة رومانية بالبار",
      cues: ["البار قريب من الفخذين والركبتان مرنتان.", "الوركان للخلف والظهر مستقيم حتى تتمدّد الخلفية.", "ادفع الوركين للأمام للوقوف."],
      mistakes: ["تقويس الظهر.", "ابتعاد البار عن الجسم."],
    },
  },
  "lying-leg-curl": {
    de: {
      name: "Beinbeuger liegend",
      cues: ["Polster knapp über den Fersen, Hüfte am Polster.", "Ganz beugen, kurz halten.", "Langsam in die Dehnung zurück."],
      mistakes: ["Die Hüfte anheben."],
    },
    ar: {
      name: "ثني الساق مستلقيًا",
      cues: ["المسند فوق الكعبين مباشرة والوركان على المسند.", "اثنِ بالكامل وتوقّف لحظة.", "عُد ببطء إلى التمدّد."],
      mistakes: ["رفع الوركين."],
    },
  },
  "hip-abduction": {
    de: {
      name: "Abduktoren-Maschine",
      cues: ["Aufrecht sitzen, Polster außen an den Knien.", "Die Beine kontrolliert nach außen drücken.", "Langsam zurück."],
      mistakes: ["Mit Schwung arbeiten."],
    },
    ar: {
      name: "جهاز تبعيد الورك",
      cues: ["اجلس منتصبًا والمساند خارج الركبتين.", "ادفع الساقين للخارج بتحكّم.", "عُد ببطء."],
      mistakes: ["استخدام الزخم."],
    },
  },
  "hip-adduction": {
    de: {
      name: "Adduktoren-Maschine",
      cues: ["Aufrecht sitzen, Polster innen an den Knien.", "Die Beine kontrolliert zusammenführen.", "Langsam öffnen, nur so weit wie angenehm."],
      mistakes: ["Zu weit öffnen."],
    },
    ar: {
      name: "جهاز تقريب الورك",
      cues: ["اجلس منتصبًا والمساند داخل الركبتين.", "اجمع الساقين بتحكّم.", "افتح ببطء وبقدر ما يكون مريحًا."],
      mistakes: ["الفتح أكثر من اللازم."],
    },
  },
  "single-leg-glute-bridge": {
    de: {
      name: "Einbeinige Glute Bridge",
      cues: ["Rückenlage, ein Fuß am Boden, das andere Bein gestreckt.", "Die Hüfte hochdrücken, bis der Körper eine Linie ist.", "Oben das Gesäß anspannen."],
      mistakes: ["Das Becken kippt zur Seite."],
    },
    ar: {
      name: "جسر المؤخرة بساق واحدة",
      cues: ["استلقِ على الظهر، قدم على الأرض والساق الأخرى ممدودة.", "ادفع الوركين للأعلى حتى يصبح الجسم خطًا واحدًا.", "اضغط المؤخرة في الأعلى."],
      mistakes: ["ميل الحوض إلى الجانب."],
    },
  },
  "dumbbell-step-up": {
    de: {
      name: "Step-ups mit Kurzhanteln",
      cues: ["Ganzer Fuß auf der Box.", "Über das obere Bein hochdrücken, nicht abstoßen.", "Kontrolliert absteigen."],
      mistakes: ["Mit dem unteren Bein abspringen."],
    },
    ar: {
      name: "صعود الصندوق بالدمبل",
      cues: ["القدم كاملة على الصندوق.", "ادفع بالساق العليا للأعلى دون القفز.", "انزل بتحكّم."],
      mistakes: ["القفز بالساق السفلى."],
    },
  },
  // ---- Library: arms
  "barbell-curl": {
    de: {
      name: "Langhantelcurls",
      cues: ["Griff schulterbreit, Ellbogen an den Seiten.", "Ohne Schwung curlen.", "Langsam ganz strecken."],
      mistakes: ["Mit dem Rücken schwingen."],
    },
    ar: {
      name: "ثني البايسبس بالبار",
      cues: ["قبضة بعرض الكتفين والمرفقان بجانب الجسم.", "اثنِ دون تأرجح.", "مدّ ببطء حتى النهاية."],
      mistakes: ["التأرجح بالظهر."],
    },
  },
  "preacher-curl": {
    de: {
      name: "Scott-Curls",
      cues: ["Oberarme flach auf dem Polster.", "Curlen, bis die Unterarme senkrecht sind.", "Langsam ablassen, nicht ganz entspannen."],
      mistakes: ["Unten das Gewicht fallen lassen."],
    },
    ar: {
      name: "ثني الواعظ",
      cues: ["العضدان مستويان على المسند.", "اثنِ حتى يصبح الساعدان عموديين.", "أنزل ببطء دون الاسترخاء التام."],
      mistakes: ["إسقاط الوزن في الأسفل."],
    },
  },
  "incline-dumbbell-curl": {
    de: {
      name: "Schrägbank-Curls",
      cues: ["Bank etwa 45°, Arme hängen hinter dem Körper.", "Curlen ohne die Ellbogen nach vorn zu bringen.", "Langsam in die Dehnung."],
      mistakes: ["Die Ellbogen nach vorn ziehen."],
    },
    ar: {
      name: "ثني البايسبس على مقعد مائل",
      cues: ["المقعد بزاوية 45° تقريبًا والذراعان متدلّيتان خلف الجسم.", "اثنِ دون تقديم المرفقين للأمام.", "انزل ببطء إلى التمدّد."],
      mistakes: ["سحب المرفقين للأمام."],
    },
  },
  "concentration-curl": {
    de: {
      name: "Konzentrationscurls",
      cues: ["Ellbogen an der Innenseite des Oberschenkels.", "Langsam curlen, oben anspannen.", "Kontrolliert strecken."],
      mistakes: ["Den Ellbogen vom Bein lösen."],
    },
    ar: {
      name: "ثني التركيز",
      cues: ["المرفق على الجهة الداخلية للفخذ.", "اثنِ ببطء واضغط في الأعلى.", "مدّ بتحكّم."],
      mistakes: ["رفع المرفق عن الساق."],
    },
  },
  "skull-crusher": {
    de: {
      name: "Skull Crusher (SZ-Stange)",
      cues: ["Rückenlage, Arme senkrecht, Ellbogen zeigen zur Decke.", "Die Stange zur Stirn absenken, nur die Ellbogen beugen.", "Nach oben strecken, Ellbogen bleiben still."],
      mistakes: ["Die Ellbogen nach außen wandern lassen."],
    },
    ar: {
      name: "كسارة الجمجمة",
      cues: ["استلقِ على الظهر والذراعان عموديتان والمرفقان نحو السقف.", "أنزل البار نحو الجبهة بثني المرفقين فقط.", "مدّ للأعلى والمرفقان ثابتان."],
      mistakes: ["انزلاق المرفقين للخارج."],
    },
  },
  "triceps-dips": {
    de: {
      name: "Dips",
      cues: ["Aufrecht bleiben, Ellbogen nach hinten.", "Bis etwa 90° im Ellbogen absenken.", "Hochdrücken, ohne die Schultern nach vorn zu rollen."],
      mistakes: ["Zu tief gehen und die Schultern belasten."],
    },
    ar: {
      name: "غطس الترايسبس",
      cues: ["ابقَ منتصبًا والمرفقان للخلف.", "انزل حتى نحو 90° في المرفق.", "ادفع للأعلى دون تدوير الكتفين للأمام."],
      mistakes: ["النزول عميقًا جدًا وإجهاد الكتفين."],
    },
  },
  "close-grip-bench-press": {
    de: {
      name: "Enges Bankdrücken",
      cues: ["Griff etwa schulterbreit, Ellbogen nah am Körper.", "Stange zur unteren Brust.", "Hochdrücken, Trizeps anspannen."],
      mistakes: ["Zu eng greifen und die Handgelenke belasten."],
    },
    ar: {
      name: "ضغط بنش بقبضة ضيّقة",
      cues: ["قبضة بعرض الكتفين تقريبًا والمرفقان قريبان من الجسم.", "البار إلى أسفل الصدر.", "ادفع للأعلى مع شدّ الترايسبس."],
      mistakes: ["قبضة ضيّقة جدًا تجهد المعصمين."],
    },
  },
  "machine-triceps-extension": {
    de: {
      name: "Trizepsstrecken (Maschine)",
      cues: ["Ellbogen auf dem Polster, in Linie mit der Achse.", "Ganz strecken, kurz anspannen.", "Langsam zurück."],
      mistakes: ["Die Ellbogen vom Polster heben."],
    },
    ar: {
      name: "مدّ الترايسبس على الجهاز",
      cues: ["المرفقان على المسند في محاذاة المحور.", "مدّ بالكامل واضغط لحظة.", "عُد ببطء."],
      mistakes: ["رفع المرفقين عن المسند."],
    },
  },
  // ---- Library: core
  crunch: {
    de: {
      name: "Crunches",
      cues: ["Rückenlage, Knie gebeugt, Hände an den Schläfen.", "Rippen zur Hüfte einrollen, unterer Rücken bleibt am Boden.", "Langsam ablegen."],
      mistakes: ["Am Nacken ziehen."],
    },
    ar: {
      name: "كرنش",
      cues: ["استلقِ على الظهر والركبتان مثنيتان واليدان عند الصدغين.", "لفّ الأضلاع نحو الوركين وأسفل الظهر على الأرض.", "انزل ببطء."],
      mistakes: ["شدّ الرقبة."],
    },
  },
  "hanging-leg-raise": {
    de: {
      name: "Beinheben hängend",
      cues: ["An der Stange hängen, Schultern aktiv.", "Die Beine kontrolliert heben, Becken einrollen.", "Langsam ablassen, nicht schwingen."],
      mistakes: ["Schwung holen."],
    },
    ar: {
      name: "رفع الساقين معلّقًا",
      cues: ["تعلّق بالبار والكتفان نشطان.", "ارفع الساقين بتحكّم مع لفّ الحوض.", "أنزل ببطء دون تأرجح."],
      mistakes: ["استخدام الزخم."],
    },
  },
  "russian-twist": {
    de: {
      name: "Russian Twist",
      cues: ["Sitzend, Oberkörper leicht zurück, Rücken gerade.", "Den Oberkörper von Seite zu Seite drehen.", "Die Bewegung aus dem Rumpf, nicht aus den Armen."],
      mistakes: ["Den Rücken runden."],
    },
    ar: {
      name: "الالتفاف الروسي",
      cues: ["اجلس والجذع مائل قليلًا للخلف والظهر مستقيم.", "أدر الجذع من جانب إلى آخر.", "الحركة من الجذع لا من الذراعين."],
      mistakes: ["تقويس الظهر."],
    },
  },
  "side-plank": {
    de: {
      name: "Seitstütz",
      cues: ["Ellbogen unter der Schulter, Füße gestapelt.", "Die Hüfte heben, bis der Körper eine Linie ist.", "Ruhig atmen, nicht nach vorn kippen."],
      mistakes: ["Die Hüfte sinkt ab."],
    },
    ar: {
      name: "بلانك جانبي",
      cues: ["المرفق تحت الكتف والقدمان متراكبتان.", "ارفع الوركين حتى يصبح الجسم خطًا واحدًا.", "تنفّس بهدوء ولا تمِل للأمام."],
      mistakes: ["هبوط الوركين."],
    },
  },
};
