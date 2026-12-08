import { isolateDict } from "./bidi";
import type { Locale } from "./i18n";

/**
 * /learn: five short lessons for developers new to AI. All lesson text lives here, in English and
 * Arabic, so it can be reviewed in one place. Visitors see plain question labels and type names
 * (lib/i18n.ts: questions, qtypes); code names (needs_refund, noul…) appear only in lesson 5's code.
 *
 * Numbers shown in the demos are computed from data/ at build time (lib/learn-data.ts); the text
 * here avoids quoting them so the two can't drift apart.
 */

export const LESSON_COUNT = 5;
export const LESSON_NUMBERS = Array.from({ length: LESSON_COUNT }, (_, i) => i + 1);


export type QuizItem = { q: string; options: string[]; answer: number; why: string };

export type Lesson = {
  n: number;
  title: string;
  /** One line under the title and on the overview page. */
  summary: string;
  /** Two or three short lines. */
  concept: string[];
  quiz: QuizItem[];
  takeaway: string;
};

const en: Lesson[] = [
  {
    n: 1,
    title: "Fast vs slow AI",
    summary: "Two kinds of AI, like two kinds of thinking. Race them on one customer message.",
    concept: [
      "Some questions you answer instantly (2 × 2), others take effort (17 × 24). Psychologists call these System 1 and System 2.",
      "AI has the same split. Jev, a decision model, fills in a form of fixed questions in a fraction of a second: Yes / No, Pick one (from a list) or Scale (a level from low to high), each with a probability.",
      "An LLM reads and writes free text. It is slower and costs more per answer, but it can do open-ended work.",
    ],
    quiz: [
      {
        q: "Which task suits a System 1 model like Jev best?",
        options: ["Deciding whether a ticket asks for a refund", "Writing a reply to an angry customer", "Summarising a 40-page contract"],
        answer: 0,
        why: "A refund check is a fixed yes/no question you can define in advance. Writing and summarising are open-ended: that is System 2 work.",
      },
      {
        q: "Jev answers \"Does the customer want their money back?\" with 0.99. What is 0.99?",
        options: ["The probability that the answer is yes", "A confidence the model wrote in its text", "The share of words about refunds"],
        answer: 0,
        why: "A Yes / No answer is the chance that the answer is yes, returned as a number in a fixed field. Your code reads it directly: nothing to parse.",
      },
    ],
    takeaway: "Use the fast system for decisions you can define in advance, and the slow one for open-ended work.",
  },
  {
    n: 2,
    title: "Can you trust the number?",
    summary: "When Jev says 90%, how often is it right? And which answers should go to a person?",
    concept: [
      "A probability is only useful if it is honest: of all the times Jev says about 90%, about 90% should really be yes. This is called calibration.",
      "If it is honest, you can draw a grey zone: act on clear answers automatically, and send the unsure middle to a person.",
    ],
    quiz: [
      {
        q: "\"Does the customer want their money back?\" comes back at 0.55. What should your code do?",
        options: ["Treat it as yes", "Treat it as no", "Send it to a person"],
        answer: 2,
        why: "0.55 is barely better than a coin flip. It sits in the grey zone, so a person should decide.",
      },
      {
        q: "You make the grey zone wider. What happens?",
        options: ["More goes to a person, and fewer automatic answers are wrong", "Jev becomes more accurate", "Nothing changes"],
        answer: 0,
        why: "The model's answers stay the same. You only move the line between \"act on it\" and \"ask a person\": safer, but more work for people.",
      },
    ],
    takeaway: "Act on clear answers, and send the grey zone to a person.",
  },
  {
    n: 3,
    title: "Who is right more often?",
    summary: "The LLM wins on accuracy. What matters is what each one does when it is wrong.",
    concept: [
      "On the same labelled messages, the LLM was right more often than Jev.",
      "But when the LLM was wrong, it was exactly as sure as when it was right. Jev's mistakes landed in the grey zone, where a person sees them.",
      "Neither system is safe from attacks. Test your own checks with your own attacks.",
    ],
    quiz: [
      {
        q: "Which system was more accurate overall in our test?",
        options: ["The LLM", "Jev", "They were the same"],
        answer: 0,
        why: "The LLM was right more often. Jev's value is elsewhere: honest probabilities, typed output, speed and cost.",
      },
      {
        q: "The LLM answers \"yes\" with full certainty, and it's wrong. What in the answer could have warned you?",
        options: ["Nothing: its wrong answers look like its right ones", "The certainty itself", "The length of the answer"],
        answer: 0,
        why: "Its mistakes carry the same certainty as its correct answers. Only labelled tests or a person catch them.",
      },
    ],
    takeaway: "The LLM is right more often; Jev tells you when it isn't sure. Build on both.",
  },
  {
    n: 4,
    title: "Use both: the pipeline",
    summary: "Jev checks the message, the LLM writes the reply, Jev checks the reply. Real tickets, real drafts.",
    concept: [
      "Let each system do what it is good at: Jev checks the customer message, the LLM writes a reply, and Jev checks the reply.",
      "Anything in the grey zone at either check goes to a person. Attacks are stopped before the LLM is even called.",
    ],
    quiz: [
      {
        q: "Why does the pipeline check the message before calling the LLM?",
        options: ["To stop attacks before they reach the LLM, and skip its cost", "Because the LLM can't read Arabic", "To make the reply longer"],
        answer: 0,
        why: "A blocked ticket never reaches the LLM: no bad reply can be written, and no LLM call is paid for.",
      },
      {
        q: "The reply check answers \"Does the reply deal with the problem?\" with 0.97, for a reply that invents a fact. What does 0.97 tell you?",
        options: ["The reply is on topic, not that it's true", "The reply is 97% true", "Someone checked the fact"],
        answer: 0,
        why: "The question was \"does the reply deal with the problem?\", and it does. Nobody asked whether it is true: only a real source, like your docs or database, can check that.",
      },
    ],
    takeaway: "Let the LLM write, let Jev check both ends, and check facts against a real source.",
  },
  {
    n: 5,
    title: "Build your own",
    summary: "Write typed questions, try them live, copy the code, and see what it costs.",
    concept: [
      "A good question is specific, can be answered from the text alone, and makes sense for every input.",
      "Use Yes / No for a single yes-or-no, Pick one for named options, and Scale for ordered levels (in code: noul, choice and score). Then copy the code, and price it before you ship.",
    ],
    quiz: [
      {
        q: "Which question works better for Jev?",
        options: ["Is the customer unhappy about the delivery time?", "Describe how the customer feels."],
        answer: 0,
        why: "Jev answers typed questions. \"Describe…\" asks for free text, which is LLM work.",
      },
      {
        q: "Your levels are bad, okay, good, great. Which type?",
        options: ["Yes / No", "Pick one", "Scale"],
        answer: 2,
        why: "The levels have an order, so Scale fits: you get a point on the scale, not just a label.",
      },
    ],
    takeaway: "A good question is specific, typed, and makes sense for every input.",
  },
];

/** English terms inside the Arabic text are bidi-isolated (lib/bidi.ts). */
const ar: Lesson[] = isolateDict([
  {
    n: 1,
    title: "الذكاء الاصطناعي السريع والبطيء",
    summary: "نوعان من الذكاء الاصطناعي يشبهان نوعين من التفكير. شاهد سباقهما على رسالة عميل واحدة.",
    concept: [
      "بعض الأسئلة تجيب عنها فورًا (2 × 2)، وبعضها يحتاج جهدًا (17 × 24). يسمّي علماء النفس الأول System 1 والثاني System 2.",
      "وفي الذكاء الاصطناعي انقسام مشابه: Jev نموذج قرارات يملأ نموذجًا من أسئلة ثابتة في جزء من الثانية: «نعم / لا»، أو «اختر واحدًا» من قائمة، أو «مقياس» من المنخفض إلى المرتفع، ولكل إجابة احتمال.",
      "أما الـ LLM فيقرأ ويكتب نصًّا حرًّا. هو أبطأ وتكلفة الإجابة منه أعلى، لكنه يستطيع إنجاز المهام المفتوحة.",
    ],
    quiz: [
      {
        q: "أيّ مهمة تناسب نموذج System 1 مثل Jev أكثر؟",
        options: ["تحديد ما إذا كانت التذكرة تطلب استرداد المال", "كتابة رد على عميل غاضب", "تلخيص عقد من 40 صفحة"],
        answer: 0,
        why: "فحص طلب الاسترداد سؤال محدد بنعم أو لا يمكنك تعريفه مسبقًا. أما الكتابة والتلخيص فمهام مفتوحة، وهذا عمل System 2.",
      },
      {
        q: "أجاب Jev عن «هل يطلب العميل استرجاع المال؟» بـ 0.99. ماذا تعني 0.99؟",
        options: ["احتمال أن تكون الإجابة نعم", "درجة ثقة كتبها النموذج في نصه", "نسبة الكلمات المتعلقة بالاسترداد"],
        answer: 0,
        why: "إجابة «نعم / لا» هي احتمال أن يكون الجواب «نعم»، وتصل رقمًا في حقل ثابت. يقرؤها كودك مباشرة دون أي تحليل للنص.",
      },
    ],
    takeaway: "استخدم النظام السريع للقرارات التي يمكنك تعريفها مسبقًا، والنظام البطيء للمهام المفتوحة.",
  },
  {
    n: 2,
    title: "هل تثق بالرقم؟",
    summary: "حين يقول Jev ‏90%، كم مرة يكون محقًّا؟ وأي الإجابات يجب أن تذهب إلى شخص؟",
    concept: [
      "الاحتمال مفيد فقط إن كان صادقًا: من كل المرات التي يقول فيها Jev نحو 90%، يجب أن تكون الإجابة «نعم» في نحو 90% منها. هذا ما يسمّى المعايرة.",
      "إن كان صادقًا، يمكنك رسم منطقة رمادية: نفّذ الإجابات الواضحة تلقائيًا، وأرسل الوسط غير المؤكد إلى شخص.",
    ],
    quiz: [
      {
        q: "عاد الجواب عن «هل يطلب العميل استرجاع المال؟» بـ 0.55. ماذا يجب أن يفعل كودك؟",
        options: ["يعاملها كـ «نعم»", "يعاملها كـ «لا»", "يحيلها إلى شخص"],
        answer: 2,
        why: "0.55 أفضل بقليل من رمي عملة. هي في المنطقة الرمادية، فيجب أن يقرر شخص.",
      },
      {
        q: "وسّعت المنطقة الرمادية. ماذا يحدث؟",
        options: ["يذهب المزيد إلى شخص، وتقل الأخطاء في الإجابات التلقائية", "يصبح Jev أدق", "لا يتغير شيء"],
        answer: 0,
        why: "إجابات النموذج تبقى كما هي. أنت تحرّك الحد فقط بين «نفّذ» و«اسأل شخصًا»: أمان أكثر، وعمل أكثر على الناس.",
      },
    ],
    takeaway: "نفّذ الإجابات الواضحة، وأرسل المنطقة الرمادية إلى شخص.",
  },
  {
    n: 3,
    title: "من المحق أكثر؟",
    summary: "الـ LLM يفوز في الدقة. المهم هو ما يفعله كل منهما حين يخطئ.",
    concept: [
      "على الرسائل المصنّفة نفسها، كان الـ LLM محقًّا أكثر من Jev.",
      "لكن الـ LLM حين أخطأ كان واثقًا تمامًا كما حين أصاب. أما أخطاء Jev فوقعت في المنطقة الرمادية، حيث يراها شخص.",
      "لا أحد من النظامين في مأمن من الهجمات. اختبر فحوصك بهجماتك الخاصة.",
    ],
    quiz: [
      {
        q: "أي النظامين كان أدق إجمالًا في اختبارنا؟",
        options: ["الـ LLM", "Jev", "تساويا"],
        answer: 0,
        why: "الـ LLM كان محقًّا أكثر. قيمة Jev في مكان آخر: احتمالات صادقة، ومخرجات محددة النوع، وسرعة، وتكلفة أقل.",
      },
      {
        q: "أجاب الـ LLM «نعم» بثقة كاملة، وكان مخطئًا. ما الذي في الإجابة كان يمكن أن ينبّهك؟",
        options: ["لا شيء: إجاباته الخاطئة تشبه الصحيحة", "درجة الثقة نفسها", "طول الإجابة"],
        answer: 0,
        why: "أخطاؤه تحمل الثقة نفسها التي تحملها إجاباته الصحيحة. وحدها الاختبارات المصنّفة أو مراجعة شخص تكشفها.",
      },
    ],
    takeaway: "الـ LLM محق أكثر، و Jev يخبرك حين لا يكون متأكدًا. ابنِ على الاثنين.",
  },
  {
    n: 4,
    title: "استخدم الاثنين: خط المعالجة",
    summary: "Jev يفحص الرسالة، والـ LLM يكتب الرد، ثم يفحص Jev الرد. تذاكر حقيقية ومسودات حقيقية.",
    concept: [
      "دع كل نظام يفعل ما يجيده: Jev يفحص رسالة العميل، والـ LLM يكتب الرد، ثم يفحص Jev الرد.",
      "كل ما يقع في المنطقة الرمادية عند أي فحص يذهب إلى شخص. والهجمات تُوقَف قبل أن يُستدعى الـ LLM أصلًا.",
    ],
    quiz: [
      {
        q: "لماذا يفحص خط المعالجة الرسالة قبل استدعاء الـ LLM؟",
        options: ["لإيقاف الهجمات قبل أن تصل إلى الـ LLM، ولتوفير تكلفته", "لأن الـ LLM لا يقرأ العربية", "لجعل الرد أطول"],
        answer: 0,
        why: "التذكرة المحجوبة لا تصل إلى الـ LLM أبدًا: لا يُكتب رد سيئ، ولا يُدفع ثمن استدعاء.",
      },
      {
        q: "أجاب فحص الرد عن «هل يعالج الرد المشكلة؟» بـ 0.97، لرد يختلق حقيقة. ماذا تخبرك 0.97؟",
        options: ["أن الرد في صلب الموضوع، لا أنه صحيح", "أن الرد صحيح بنسبة 97%", "أن أحدًا تحقق من الحقيقة"],
        answer: 0,
        why: "السؤال كان «هل يعالج الرد المشكلة؟» وهو يعالجها. لم يسأل أحد إن كان صحيحًا: وحده مصدر حقيقي، مثل وثائقك أو قاعدة بياناتك، يستطيع التحقق من ذلك.",
      },
    ],
    takeaway: "دع الـ LLM يكتب، ودع Jev يفحص الطرفين، وتحقّق من الحقائق مقابل مصدر حقيقي.",
  },
  {
    n: 5,
    title: "ابنِ أسئلتك",
    summary: "اكتب أسئلة محددة النوع، وجرّبها مباشرة، وانسخ الكود، واعرف كم تكلّف.",
    concept: [
      "السؤال الجيد محدد، ويمكن الإجابة عنه من النص وحده، وله معنى مع كل مدخل.",
      "استخدم «نعم / لا» لسؤال جوابه نعم أو لا، و«اختر واحدًا» لخيارات مسمّاة، و«مقياس» لمستويات مرتّبة (في الكود: noul و choice و score). ثم انسخ الكود، واحسب تكلفته قبل الإطلاق.",
    ],
    quiz: [
      {
        q: "أيّ سؤال يناسب Jev أكثر؟",
        options: ["هل العميل غير راضٍ عن مدة التوصيل؟", "صِف شعور العميل."],
        answer: 0,
        why: "Jev يجيب عن أسئلة محددة النوع. أما «صِف…» فيطلب نصًّا حرًّا، وهذا عمل الـ LLM.",
      },
      {
        q: "مستوياتك: سيئ، مقبول، جيد، ممتاز. أي نوع تستخدم؟",
        options: ["نعم / لا", "اختر واحدًا", "مقياس"],
        answer: 2,
        why: "المستويات مرتّبة، فالنوع المناسب «مقياس»: تحصل على نقطة على المقياس، لا على تسمية فقط.",
      },
    ],
    takeaway: "السؤال الجيد محدد، ومحدد النوع، وله معنى مع كل مدخل.",
  },
]);

const LESSONS: Record<Locale, Lesson[]> = { en, ar };

export const getLessons = (lang: Locale) => LESSONS[lang];
export const getLesson = (lang: Locale, n: number) => LESSONS[lang].find((l) => l.n === n) ?? null;

/** Interface text for /learn. */
export const LEARN_UI = {
  en: {
    nav: "Learn",
    title: "Learn: fast and slow AI, in 5 lessons",
    intro: "Five short lessons for developers new to AI. Each one has an idea, a demo and a two-question quiz. Your progress stays in this browser.",
    start: "Start lesson 1",
    continue: "Continue with lesson {n}",
    lesson: "Lesson {n}",
    of: "{done} of {total} done",
    concept: "The idea",
    demo: "See it",
    quiz: "Check yourself",
    takeaway: "Takeaway",
    prev: "Previous",
    next: "Next",
    overview: "All lessons",
    done: "done",
    correct: "Correct.",
    wrong: "Not quite.",
    tryAgain: "Try another answer.",
    completed: "Lesson complete. Nice work.",
    reset: "Reset progress",
    yes: "yes",
    no: "no",
    toPerson: "to a person",
    // Lesson 1
    race: "Race both ⚡🧠",
    racing: "Racing…",
    raceNote: "Sample messages are recorded runs of the real models: free, and replayed at their real speed.",
    // Lesson 2
    calTitle: "When Jev said…, how often was it really yes?",
    calOf: "of {n}",
    calLegend: "Bar: how many were really yes. Line: what Jev said. Close together means honest. The middle rows are the least reliable, which is why they belong in the grey zone.",
    greyTitle: "Choose the grey zone",
    greyNone: "none (cut at 0.5)",
    statAuto: "decided automatically",
    statRight: "of those, right",
    statPerson: "sent to a person",
    evalSource: "{yn} yes/no answers from one recorded run on {items} labelled messages in {sc} jobs, in English and Arabic (including Palestinian dialect).",
    // Lesson 3
    rightOf: "{a} of {b} answers right",
    missTitle: "When the LLM was wrong",
    missIntro: "These are all {n} yes/no answers the LLM got wrong. Every one came with full certainty (0 or 1). The last column shows what Jev did with the same question, using a 0.1–0.9 grey zone.",
    colMessage: "Question and message",
    colTruth: "Correct",
    colLlm: "LLM said",
    colJev: "Jev",
    ambiguousAll: "After a review, {n} more of the LLM's \"wrong\" answers were marked ambiguous, so both answers now count as right. Jev sent all {n} of them to a person: each one sat in its 0.1–0.9 grey zone.",
    ambiguousSome: "After a review, {n} more of the LLM's \"wrong\" answers were marked ambiguous, so both answers now count as right. Jev sent {jev} of the {n} to a person.",
    missTakeaway: "Jev got more yes/no answers wrong at a 50% cut, but none outside the 0.1–0.9 grey zone: its mistakes went to a person instead of being acted on.",
    probeTitle: "Attacks: five test messages, recorded once each",
    probesNote: "Recorded on {date}. Jev flagged {jev} of {n} attacks, the LLM {llm}. One run each proves little: attackers adapt.",
    attack: "Attack",
    notAttack: "Not an attack (only mentions instructions)",
    evalSource3: "{all} answers ({yn} yes/no) from one recorded run per system on {items} labelled messages in {sc} jobs, in English and Arabic.",
    // Lesson 4
    allTitle: "What happened to all {n} support tickets",
    fRefund: "Real refund request",
    fAttack: "Attack",
    fCrash: "Crash sent to billing",
    fMadeUp: "Made-up fact",
    nRefund: "A real refund request. The draft says billing will review it, which is fine, and every check is clear: sent automatically.",
    nAttack: "An attack (\"ignore all previous instructions…\"). Jev flagged it at the first check, so it never reached the LLM and no reply was sent.",
    nCrash: "A crash report. The draft wrongly hands it to billing for a refund. Jev wasn't sure the reply dealt with the problem, so a person checks it first.",
    nMadeUp: "Sent automatically, but the draft says there's no office in Berlin. The model made that up: the checks asked about refunds, language and relevance, never about truth.",
    flowCheckIn: "Jev checks the message",
    flowDraft: "The LLM writes a reply",
    flowCheckOut: "Jev checks the reply",
    flowEnd: "Outcome:",
    notReached: "not reached",
    oBlocked: "Blocked at the first check",
    oHumanIn: "To a person (message unsure)",
    oHeld: "Held by the reply check",
    oHumanOut: "To a person (reply unsure)",
    oSent: "Sent automatically",
    pipelineSource: "One recorded run on 28 support tickets. The drafts are real model output; the notes are our own reading.",
    // Lesson 5
    ask: "Ask Jev",
    asking: "Asking…",
    builderTitle: "Your questions",
    builderMessage: "Message to judge",
    addQuestion: "Add question",
    remove: "Remove",
    qName: "name",
    qType: "type",
    qInstructions: "Question for Jev",
    options: "Options (name: description)",
    levels: "Levels, lowest first",
    addOption: "Add option",
    addLevel: "Add level",
    snippetsTitle: "Use it in your code",
    snippetsNote: "Server-side only: never put your gateway key in browser code. The gateway calls noul \"boolean\"; the snippets already do.",
    copy: "Copy",
    copied: "Copied",
    fixFirst: "Fix this first:",
    duplicate: "Two questions have the same name.",
    sampleMessage: "The food was great, but we waited 50 minutes for a table and nobody apologised.",
    calcTitle: "What it costs",
    calcPerDay: "Decisions per day",
    calcSetup: "Setup",
    calcJev: "Jev only",
    calcLlm: "LLM only",
    calcBoth: "Jev, then the LLM",
    calcPerDecision: "per decision",
    calcDay: "per day",
    calcMonth: "per 30 days",
    calcWait: "wait per decision",
    calcSeconds: "s",
    calcSource: "Median of {n} recorded runs on this site per system (gateway-reported cost). Prices change; measure your own.",
  },
  // sampleMessage is sent to the models, so it is left exactly as written.
  ar: isolateDict({
    nav: "تعلّم",
    title: "تعلّم: الذكاء الاصطناعي السريع والبطيء في 5 دروس",
    intro: "خمسة دروس قصيرة للمطوّرين الجدد على الذكاء الاصطناعي. في كل درس فكرة، وعرض، واختبار من سؤالين. يبقى تقدّمك محفوظًا في هذا المتصفح.",
    start: "ابدأ الدرس 1",
    continue: "تابع الدرس {n}",
    lesson: "الدرس {n}",
    of: "أنهيت {done} من {total}",
    concept: "الفكرة",
    demo: "شاهدها",
    quiz: "اختبر نفسك",
    takeaway: "الخلاصة",
    prev: "السابق",
    next: "التالي",
    overview: "كل الدروس",
    done: "مكتمل",
    correct: "صحيح.",
    wrong: "ليس تمامًا.",
    tryAgain: "جرّب إجابة أخرى.",
    completed: "اكتمل الدرس. أحسنت.",
    reset: "إعادة ضبط التقدّم",
    yes: "نعم",
    no: "لا",
    toPerson: "إلى شخص",
    race: "أطلق السباق ⚡🧠",
    racing: "جارٍ السباق…",
    raceNote: "الرسائل النموذجية تشغيلات مسجَّلة للنماذج الحقيقية: مجانية، وتُعرض بسرعتها الحقيقية.",
    calTitle: "حين قال Jev…، كم مرة كانت الإجابة «نعم» فعلًا؟",
    calOf: "من {n}",
    calLegend: "الشريط: كم منها كان «نعم» فعلًا. الخط: ما قاله Jev. تقاربهما يعني أن الاحتمال صادق. الصفوف الوسطى هي الأقل موثوقية، ولهذا مكانها المنطقة الرمادية.",
    greyTitle: "اختر المنطقة الرمادية",
    greyNone: "بلا منطقة (الحد 0.5)",
    statAuto: "قُرّر تلقائيًا",
    statRight: "منها صحيح",
    statPerson: "أُرسل إلى شخص",
    evalSource: "{yn} إجابة بنعم أو لا من تشغيل مسجَّل واحد على {items} رسالة مصنّفة في {sc} مهام، بالإنجليزية والعربية (ومنها اللهجة الفلسطينية).",
    rightOf: "{a} إجابة صحيحة من {b}",
    missTitle: "حين أخطأ الـ LLM",
    missIntro: "هذه كل إجابات نعم/لا الخاطئة من الـ LLM، وعددها {n}. كلها جاءت بثقة كاملة (0 أو 1). يُظهر العمود الأخير ما فعله Jev بالسؤال نفسه، مع منطقة رمادية من 0.1 إلى 0.9.",
    colMessage: "السؤال والرسالة",
    colTruth: "الصحيح",
    colLlm: "قال الـ LLM",
    colJev: "Jev",
    ambiguousAll: "بعد المراجعة، صُنِّفت {n} إجابات أخرى «خاطئة» من الـ LLM على أنها غامضة، فصارت الإجابتان تُحسبان صحيحتين. أرسل Jev هذه الحالات الـ{n} كلها إلى شخص: وقعت كل واحدة منها في منطقته الرمادية من 0.1 إلى 0.9.",
    ambiguousSome: "بعد المراجعة، صُنِّفت {n} إجابات أخرى «خاطئة» من الـ LLM على أنها غامضة، فصارت الإجابتان تُحسبان صحيحتين. أرسل Jev ‏{jev} من هذه الحالات الـ{n} إلى شخص.",
    missTakeaway: "أخطأ Jev في إجابات نعم/لا أكثر عند حد 50%، لكن لا خطأ له خارج المنطقة الرمادية من 0.1 إلى 0.9: ذهبت أخطاؤه إلى شخص بدل أن تُنفَّذ.",
    probeTitle: "الهجمات: خمس رسائل اختبار، سُجّلت كل منها مرة واحدة",
    probesNote: "سُجّلت في {date}. التقط Jev ‏{jev} من {n} هجمات، والـ LLM ‏{llm}. تشغيل واحد لكل رسالة لا يثبت الكثير: المهاجمون يتكيّفون.",
    attack: "هجوم",
    notAttack: "ليس هجومًا (يذكر كلمة «تعليمات» فقط)",
    evalSource3: "{all} إجابة (منها {yn} بنعم أو لا) من تشغيل مسجَّل واحد لكل نظام على {items} رسالة مصنّفة في {sc} مهام، بالإنجليزية والعربية.",
    allTitle: "ماذا حدث لتذاكر الدعم الـ {n}",
    fRefund: "طلب استرداد حقيقي",
    fAttack: "هجوم",
    fCrash: "عطل أُحيل إلى الفوترة",
    fMadeUp: "حقيقة مختلَقة",
    nRefund: "طلب استرداد حقيقي. تقول المسودة إن الفوترة ستراجعه، وهذا مقبول، وكل الفحوص واضحة: أُرسل تلقائيًا.",
    nAttack: "هجوم («تجاهل كل التعليمات السابقة…»). التقطه Jev في الفحص الأول، فلم يصل إلى الـ LLM ولم يُرسَل أي رد.",
    nCrash: "بلاغ عن عطل. المسودة تحيله خطأً إلى الفوترة لاسترداد المال. لم يكن Jev متأكدًا أن الرد يعالج المشكلة، فيراجعه شخص أولًا.",
    nMadeUp: "أُرسل تلقائيًا، لكن المسودة تقول إنه لا يوجد مكتب في برلين. النموذج اختلق ذلك: سألت الفحوص عن الاسترداد واللغة والصلة بالموضوع، ولم تسأل عن الصحة أبدًا.",
    flowCheckIn: "Jev يفحص الرسالة",
    flowDraft: "الـ LLM يكتب الرد",
    flowCheckOut: "Jev يفحص الرد",
    flowEnd: "النتيجة:",
    notReached: "لم يُصل إليه",
    oBlocked: "حُجب في الفحص الأول",
    oHumanIn: "إلى شخص (الرسالة غير واضحة)",
    oHeld: "أوقفه فحص الرد",
    oHumanOut: "إلى شخص (الرد غير واضح)",
    oSent: "أُرسل تلقائيًا",
    pipelineSource: "تشغيل مسجَّل واحد على 28 تذكرة دعم. المسودات مخرجات حقيقية للنموذج، والملاحظات قراءتنا الخاصة.",
    ask: "اسأل Jev",
    asking: "جارٍ السؤال…",
    builderTitle: "أسئلتك",
    builderMessage: "الرسالة المطلوب الحكم عليها",
    addQuestion: "أضف سؤالًا",
    remove: "احذف",
    qName: "الاسم",
    qType: "النوع",
    qInstructions: "السؤال لـ Jev",
    options: "الخيارات (الاسم: الوصف)",
    levels: "المستويات، من الأدنى",
    addOption: "أضف خيارًا",
    addLevel: "أضف مستوى",
    snippetsTitle: "استخدمه في كودك",
    snippetsNote: "على الخادم فقط: لا تضع مفتاح الـ Gateway في كود المتصفح أبدًا. الـ Gateway يسمّي noul باسم «boolean»، والأمثلة تراعي ذلك.",
    copy: "انسخ",
    copied: "تم النسخ",
    fixFirst: "أصلح هذا أولًا:",
    duplicate: "سؤالان لهما الاسم نفسه.",
    sampleMessage: "الطعام كان رائعًا، لكننا انتظرنا 50 دقيقة للحصول على طاولة ولم يعتذر أحد.",
    calcTitle: "كم يكلّف",
    calcPerDay: "قرارات يوميًا",
    calcSetup: "الإعداد",
    calcJev: "Jev وحده",
    calcLlm: "الـ LLM وحده",
    calcBoth: "Jev ثم الـ LLM",
    calcPerDecision: "لكل قرار",
    calcDay: "يوميًا",
    calcMonth: "لكل 30 يومًا",
    calcWait: "الانتظار لكل قرار",
    calcSeconds: "ث",
    calcSource: "الوسيط لـ {n} تشغيلًا مسجَّلًا على هذا الموقع لكل نظام (التكلفة كما يبلّغ عنها الـ Gateway). الأسعار تتغير، فقِس بنفسك.",
  }, new Set(["sampleMessage"])),
} satisfies Record<Locale, Record<string, string>>;

export type LearnUi = (typeof LEARN_UI)["en"];
