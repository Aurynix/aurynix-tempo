import type { Locale } from "./i18n";

/**
 * /learn: a 10-lesson path for developers new to AI. All lesson text lives here, in English and
 * Arabic, so it can be reviewed in one place. Model-facing names (noul, choice, score, Jev,
 * System 1/2) stay in Latin script in both languages.
 *
 * Lessons 4–6 quote eval numbers; they stay behind SHOW_EVAL_NUMBERS until the labels are reviewed.
 */

export const LESSON_COUNT = 10;
export const LESSON_NUMBERS = Array.from({ length: LESSON_COUNT }, (_, i) => i + 1);

export type QuizItem = { q: string; options: string[]; answer: number; why: string };

export type Lesson = {
  n: number;
  title: string;
  /** One line for the overview page. */
  summary: string;
  /** False until the lesson is built: listed on the overview as "coming soon". */
  ready: boolean;
  concept?: string[];
  tryIt?: string;
  quiz?: QuizItem[];
  takeaway?: string;
};

const en: Lesson[] = [
  {
    n: 1,
    title: "Fast vs slow thinking",
    summary: "Two kinds of AI, like two kinds of thinking. Race them on one message.",
    ready: true,
    concept: [
      "Some questions you answer instantly: 2 × 2. Others take effort: 17 × 24.",
      "Psychologists call these System 1 (fast, automatic) and System 2 (slow, deliberate).",
      "AI has a similar split. A decision model like Jev answers fixed questions in a fraction of a second.",
      "A large language model (LLM) reads, reasons and writes, but it is slower and costs more per answer.",
      "This course shows where each one fits, and how to combine them safely.",
    ],
    tryIt:
      "Answer both sums and look at your own times. Then race the two systems on the same customer message. Which system behaved like your 2 × 2 answer?",
    quiz: [
      {
        q: "Which task suits a System 1 model best?",
        options: [
          "Deciding whether a ticket asks for a refund",
          "Writing a reply to an angry customer",
          "Summarising a 40-page contract",
        ],
        answer: 0,
        why: "A refund check is a fixed yes/no question you can define in advance. Writing and summarising are open-ended: that is System 2 work.",
      },
      {
        q: "System 1 finished the race first. Does that make it more accurate?",
        options: ["Yes: faster means better", "No: speed and accuracy are different things"],
        answer: 1,
        why: "Speed says nothing about correctness. In our tests the LLM was right more often overall. Jev's strengths are elsewhere: speed, cost, typed output, and saying how sure it is. Later lessons show each one.",
      },
    ],
    takeaway: "Use the fast system for decisions you can define in advance, and the slow one for open-ended work.",
  },
  {
    n: 2,
    title: "What Jev is",
    summary: "A state plus typed questions in, probabilities out. Watch the answers fill in.",
    ready: true,
    concept: [
      "Jev takes two things: a state (the text to judge) and a set of typed questions.",
      "Each question has a type: noul (yes or no), choice (one option from a list) or score (a level on a scale).",
      "Jev doesn't write a reply. It answers every question with probabilities.",
      "The answer always has the same shape, so your code can use it directly: no parsing, no surprises.",
    ],
    tryIt:
      "Before pressing Send, guess two answers: will needs_refund be above or below 50%, and which team will win? Then send and compare.",
    quiz: [
      {
        q: "What does Jev need for each request?",
        options: ["A state and typed questions", "A prompt and a temperature", "Only the message"],
        answer: 0,
        why: "The state is what to judge; the typed questions are what to decide. There is no free-form prompt.",
      },
      {
        q: "Jev returns needs_refund: 0.99. What is 0.99?",
        options: [
          "The probability that the answer is yes",
          "A confidence the model wrote in its text",
          "The share of words about refunds",
        ],
        answer: 0,
        why: "A noul answer is the probability of yes, returned as a number in a fixed field. Nothing to parse.",
      },
    ],
    takeaway: "Jev doesn't write answers. It fills in a form you designed, with a probability for every field.",
  },
  {
    n: 3,
    title: "Noul, choice and score",
    summary: "The three question types. Edit the message and watch the bars move.",
    ready: true,
    concept: [
      "noul: a yes/no question. You get P(yes), a number between 0 and 1.",
      "choice: one option from a list. You get a probability for every option; the highest one wins.",
      "score: a level on an ordered scale, like \"not urgent\" to \"critical\". You get a value on that scale and a probability for each level.",
      "Read the bars, not just the answer: 51% and 99% are both \"yes\", but they deserve different treatment.",
    ],
    tryIt:
      "Write a message where it's unclear whether the customer wants money back. Try to land needs_refund between 10% and 90%: the grey zone where a person should decide.",
    quiz: [
      {
        q: "You want to route each ticket to one of four teams. Which question type?",
        options: ["noul", "choice", "score"],
        answer: 1,
        why: "Four named options with no order between them is a choice. score is for ordered levels; noul is for a single yes/no.",
      },
      {
        q: "needs_refund comes back at 0.55. What should your code do?",
        options: ["Treat it as yes", "Treat it as no", "Send it to a person"],
        answer: 2,
        why: "0.55 is barely better than a coin flip. Lesson 5 shows how to choose the limits of this grey zone.",
      },
    ],
    takeaway: "Pick the question type that matches the decision, then read the probability, not just the answer.",
  },
  { n: 4, title: "Calibration", summary: "When Jev says 90%, how often is it right?", ready: false },
  { n: 5, title: "Thresholds and the grey zone", summary: "Two sliders decide what is automatic and what goes to a person.", ready: false },
  { n: 6, title: "System 2: confidence without proof", summary: "Confident LLM answers that were wrong, and output that needed cleanup.", ready: false },
  { n: 7, title: "The pipeline: Jev → LLM → Jev", summary: "Guard the input, draft with an LLM, check the draft. Real drafts from our runs.", ready: false },
  { n: 8, title: "The limits of trust", summary: "Confidence is not proof: poisoned input, weak questions, made-up facts.", ready: false },
  {
    n: 9,
    title: "Cost and reliability",
    summary: "What one decision costs, and what happens when a provider goes down.",
    ready: true,
    concept: [
      "Every answer has a price and a wait. One call costs a fraction of a cent; a million a month does not.",
      "Providers go down. A fallback chain tries the next provider when one fails.",
      "A timeout caps how long one stuck provider can make a visitor wait. A circuit breaker skips a provider that failed in the last minute, so the next visitors don't wait at all.",
      "A fallback must be honest: when the last resort is a simulator, the answer is labelled, never passed off as Jev.",
    ],
    tryIt:
      "Set 10,000 decisions a day and compare the three setups. Then make the first System 2 provider hang, and see how long a visitor waits. Tick \"a minute later\" to see what the circuit breaker saves.",
    quiz: [
      {
        q: "Your main provider hangs instead of failing. What limits how long this visitor waits?",
        options: ["The timeout per provider", "The circuit breaker", "The cache"],
        answer: 0,
        why: "The timeout caps each attempt, so a hung provider costs at most that long before the next one is tried. The circuit breaker helps the visitors who come after.",
      },
      {
        q: "Jev is down and the simulator answers instead. What should the screen show?",
        options: ["The answer, as if Jev gave it", "The answer, clearly labelled as simulated", "Nothing"],
        answer: 1,
        why: "A stand-in answer is useful only if people know it's a stand-in. Passing it off as the real model breaks trust.",
      },
    ],
    takeaway: "Price every decision, cap every wait, and label every fallback.",
  },
  {
    n: 10,
    title: "Build your own question",
    summary: "Design typed questions and copy working Python and TypeScript.",
    ready: true,
    concept: [
      "A good question is specific, can be answered from the text alone, and makes sense for every input.",
      "Use noul for one yes/no, choice for named options with no order, score for ordered levels.",
      "Name questions like variables (lowercase_with_underscores): your code reads them as fields.",
      "Limits on this site: up to 6 questions, 10 options, 2–10 levels and 200 characters per instruction.",
    ],
    tryIt:
      "Write a question that only makes sense for some inputs, like \"Is the refund amount correct?\", and send a message where it doesn't apply. Watch the probability drift towards 50%. Then rewrite the question so it makes sense for every message.",
    quiz: [
      {
        q: "Which question works better for Jev?",
        options: ["Is the customer unhappy about the delivery time?", "Describe how the customer feels."],
        answer: 0,
        why: "Jev answers typed questions. \"Describe…\" asks for free text, which is System 2 work.",
      },
      {
        q: "Your levels are bad, okay, good, great. Which type?",
        options: ["noul", "choice", "score"],
        answer: 2,
        why: "The levels have an order, so score fits: you get a value on the scale, not just a label.",
      },
    ],
    takeaway: "A good question is specific, typed, and makes sense for every input.",
  },
];

const ar: Lesson[] = [
  {
    n: 1,
    title: "التفكير السريع والتفكير البطيء",
    summary: "نوعان من الذكاء الاصطناعي يشبهان نوعين من التفكير. شاهد سباقهما على رسالة واحدة.",
    ready: true,
    concept: [
      "بعض الأسئلة تجيب عنها فورًا: 2 × 2. وبعضها يحتاج جهدًا: 17 × 24.",
      "يسمّي علماء النفس الأول System 1 (سريع وتلقائي)، والثاني System 2 (بطيء ومتأنٍّ).",
      "وفي الذكاء الاصطناعي انقسام مشابه: نموذج قرارات مثل Jev يجيب عن أسئلة محددة في جزء من الثانية.",
      "أما النموذج اللغوي الكبير (LLM) فيقرأ ويستنتج ويكتب، لكنه أبطأ وتكلفة كل إجابة منه أعلى.",
      "يوضّح هذا المسار متى تستخدم كلًّا منهما، وكيف تجمع بينهما بأمان.",
    ],
    tryIt:
      "أجب عن المسألتين وانظر إلى الوقت الذي استغرقته في كل منهما. ثم أطلق السباق بين النظامين على رسالة العميل نفسها. أيّ النظامين تصرّف مثل إجابتك عن 2 × 2؟",
    quiz: [
      {
        q: "أيّ مهمة تناسب نموذج System 1 أكثر؟",
        options: ["تحديد ما إذا كانت التذكرة تطلب استرداد المال", "كتابة رد على عميل غاضب", "تلخيص عقد من 40 صفحة"],
        answer: 0,
        why: "فحص طلب الاسترداد سؤال محدد بنعم أو لا يمكنك تعريفه مسبقًا. أما الكتابة والتلخيص فمهام مفتوحة، وهذا عمل System 2.",
      },
      {
        q: "أنهى System 1 السباق أولًا. هل يعني ذلك أنه أدق؟",
        options: ["نعم: الأسرع هو الأفضل", "لا: السرعة والدقة أمران مختلفان"],
        answer: 1,
        why: "السرعة لا تقول شيئًا عن الصحة. في اختباراتنا كان الـ LLM أدق إجمالًا. نقاط قوة Jev في مكان آخر: السرعة والتكلفة والمخرجات محددة النوع، وأنه يخبرك بمدى ثقته. ستراها في الدروس القادمة.",
      },
    ],
    takeaway: "استخدم النظام السريع للقرارات التي يمكنك تعريفها مسبقًا، والنظام البطيء للمهام المفتوحة.",
  },
  {
    n: 2,
    title: "ما هو Jev؟",
    summary: "حالة وأسئلة محددة النوع تدخل، واحتمالات تخرج. شاهد الإجابات وهي تمتلئ.",
    ready: true,
    concept: [
      "يأخذ Jev شيئين: حالة (النص المطلوب الحكم عليه) ومجموعة أسئلة محددة النوع.",
      "لكل سؤال نوع: noul (نعم أو لا)، أو choice (خيار واحد من قائمة)، أو score (مستوى على مقياس).",
      "لا يكتب Jev ردًّا، بل يجيب عن كل سؤال باحتمالات.",
      "شكل الإجابة ثابت دائمًا، فيستطيع كودك استخدامها مباشرة: لا تحليل نصوص ولا مفاجآت.",
    ],
    tryIt: "قبل الضغط على «أرسل»، خمّن إجابتين: هل سيكون needs_refund فوق 50% أم تحتها؟ وأي فريق سيفوز؟ ثم أرسل وقارن.",
    quiz: [
      {
        q: "ماذا يحتاج Jev في كل طلب؟",
        options: ["حالة وأسئلة محددة النوع", "موجّه (prompt) ودرجة حرارة", "الرسالة فقط"],
        answer: 0,
        why: "الحالة هي ما يُحكم عليه، والأسئلة محددة النوع هي ما يجب تقريره. لا يوجد موجّه حر.",
      },
      {
        q: "أعاد Jev القيمة needs_refund: 0.99. ماذا تعني 0.99؟",
        options: ["احتمال أن تكون الإجابة نعم", "درجة ثقة كتبها النموذج في نصه", "نسبة الكلمات المتعلقة بالاسترداد"],
        answer: 0,
        why: "إجابة noul هي احتمال «نعم»، وتصل رقمًا في حقل ثابت. لا شيء يحتاج إلى تحليل.",
      },
    ],
    takeaway: "Jev لا يكتب إجابات، بل يملأ نموذجًا صممته أنت، مع احتمال لكل حقل.",
  },
  {
    n: 3,
    title: "أنواع الأسئلة: noul وchoice وscore",
    summary: "الأنواع الثلاثة للأسئلة. عدّل الرسالة وشاهد الأشرطة تتحرك.",
    ready: true,
    concept: [
      "noul: سؤال بنعم أو لا. تحصل على P(yes)، أي رقم بين 0 و1.",
      "choice: خيار واحد من قائمة. تحصل على احتمال لكل خيار، والأعلى هو الفائز.",
      "score: مستوى على مقياس مرتّب، مثل «غير عاجل» حتى «حرج». تحصل على قيمة على هذا المقياس واحتمال لكل مستوى.",
      "اقرأ الأشرطة لا الإجابة فقط: 51% و99% كلاهما «نعم»، لكنهما لا يستحقان المعاملة نفسها.",
    ],
    tryIt:
      "اكتب رسالة لا يتضح فيها إن كان العميل يريد استرداد ماله. حاول أن تجعل needs_refund بين 10% و90%: المنطقة الرمادية التي يجب أن يقرر فيها إنسان.",
    quiz: [
      {
        q: "تريد توجيه كل تذكرة إلى واحد من أربعة فرق. أي نوع سؤال تستخدم؟",
        options: ["noul", "choice", "score"],
        answer: 1,
        why: "أربعة خيارات مسمّاة لا ترتيب بينها هي choice. أما score فللمستويات المرتّبة، وnoul لسؤال واحد بنعم أو لا.",
      },
      {
        q: "عادت قيمة needs_refund بـ 0.55. ماذا يجب أن يفعل كودك؟",
        options: ["يعاملها كـ «نعم»", "يعاملها كـ «لا»", "يحيلها إلى شخص"],
        answer: 2,
        why: "0.55 أفضل بقليل من رمي عملة. يوضّح الدرس الخامس كيف تختار حدود هذه المنطقة الرمادية.",
      },
    ],
    takeaway: "اختر نوع السؤال الذي يناسب القرار، ثم اقرأ الاحتمال لا الإجابة وحدها.",
  },
  { n: 4, title: "المعايرة", summary: "حين يقول Jev ‏90%، كم مرة يكون محقًّا؟", ready: false },
  { n: 5, title: "العتبات والمنطقة الرمادية", summary: "منزلقان يحددان ما يُنفَّذ تلقائيًا وما يذهب إلى إنسان.", ready: false },
  { n: 6, title: "System 2: ثقة بلا دليل", summary: "إجابات واثقة من الـ LLM كانت خاطئة، ومخرجات احتاجت تنظيفًا.", ready: false },
  { n: 7, title: "خط المعالجة: Jev ← LLM ← Jev", summary: "احمِ المدخل، واكتب المسودة بنموذج لغوي، ثم افحصها. مسودات حقيقية من تجاربنا.", ready: false },
  { n: 8, title: "حدود الثقة", summary: "الثقة ليست دليلًا: مدخلات مسمومة، وأسئلة ضعيفة، وحقائق مختلَقة.", ready: false },
  {
    n: 9,
    title: "التكلفة والموثوقية",
    summary: "كم يكلّف القرار الواحد، وماذا يحدث حين يتعطل مزوّد.",
    ready: true,
    concept: [
      "لكل إجابة ثمن ووقت انتظار. الاستدعاء الواحد يكلّف جزءًا من السنت، أما مليون استدعاء في الشهر فلا.",
      "المزوّدون يتعطلون. سلسلة البدائل تجرّب المزوّد التالي حين يفشل أحدهم.",
      "المهلة (timeout) تحدّ من مدة انتظار الزائر بسبب مزوّد عالق. وقاطع الدائرة (circuit breaker) يتخطى مزوّدًا فشل خلال الدقيقة الأخيرة، فلا ينتظر الزوار التالون أصلًا.",
      "البديل يجب أن يكون صادقًا: حين يكون الحل الأخير محاكيًا، تُوسَم الإجابة بذلك ولا تُقدَّم على أنها من Jev.",
    ],
    tryIt:
      "اضبط 10,000 قرار يوميًا وقارن بين الإعدادات الثلاثة. ثم اجعل أول مزوّد لـ System 2 عالقًا، وانظر كم ينتظر الزائر. فعّل «بعد دقيقة» لترى ما يوفّره قاطع الدائرة.",
    quiz: [
      {
        q: "مزوّدك الأساسي عالق بدل أن يفشل. ما الذي يحدّ من مدة انتظار هذا الزائر؟",
        options: ["المهلة لكل مزوّد", "قاطع الدائرة", "الذاكرة المؤقتة"],
        answer: 0,
        why: "المهلة تحدّ من كل محاولة، فالمزوّد العالق لا يكلّف أكثر منها قبل تجربة التالي. أما قاطع الدائرة فيفيد الزوار الذين يأتون بعده.",
      },
      {
        q: "Jev متوقف، والمحاكي أجاب بدلًا منه. ماذا يجب أن تعرض الشاشة؟",
        options: ["الإجابة كأنها من Jev", "الإجابة موسومة بوضوح بأنها محاكاة", "لا شيء"],
        answer: 1,
        why: "الإجابة البديلة مفيدة فقط إن عرف الناس أنها بديلة. تقديمها على أنها من النموذج الحقيقي يهدم الثقة.",
      },
    ],
    takeaway: "سعّر كل قرار، وضع حدًّا لكل انتظار، ووسِم كل بديل.",
  },
  {
    n: 10,
    title: "ابنِ سؤالك الخاص",
    summary: "صمّم أسئلة محددة النوع وانسخ كود Python وTypeScript جاهزًا.",
    ready: true,
    concept: [
      "السؤال الجيد محدد، ويمكن الإجابة عنه من النص وحده، وله معنى مع كل مدخل.",
      "استخدم noul لسؤال واحد بنعم أو لا، وchoice لخيارات مسمّاة لا ترتيب بينها، وscore لمستويات مرتّبة.",
      "سمِّ الأسئلة كما تسمّي المتغيرات (lowercase_with_underscores): كودك يقرؤها كحقول.",
      "الحدود في هذا الموقع: حتى 6 أسئلة، و10 خيارات، ومن 2 إلى 10 مستويات، و200 حرف لكل تعليمات.",
    ],
    tryIt:
      "اكتب سؤالًا له معنى مع بعض المدخلات فقط، مثل «هل مبلغ الاسترداد صحيح؟»، وأرسل رسالة لا ينطبق عليها. لاحظ كيف يقترب الاحتمال من 50%. ثم أعد صياغة السؤال ليكون له معنى مع كل رسالة.",
    quiz: [
      {
        q: "أيّ سؤال يناسب Jev أكثر؟",
        options: ["هل العميل غير راضٍ عن مدة التوصيل؟", "صِف شعور العميل."],
        answer: 0,
        why: "Jev يجيب عن أسئلة محددة النوع. أما «صِف…» فيطلب نصًّا حرًّا، وهذا عمل System 2.",
      },
      {
        q: "مستوياتك: سيئ، مقبول، جيد، ممتاز. أي نوع تستخدم؟",
        options: ["noul", "choice", "score"],
        answer: 2,
        why: "المستويات مرتّبة، فالنوع المناسب score: تحصل على قيمة على المقياس، لا على تسمية فقط.",
      },
    ],
    takeaway: "السؤال الجيد محدد، ومحدد النوع، وله معنى مع كل مدخل.",
  },
];

const LESSONS: Record<Locale, Lesson[]> = { en, ar };

export const getLessons = (lang: Locale) => LESSONS[lang];
export const getLesson = (lang: Locale, n: number) => LESSONS[lang].find((l) => l.n === n) ?? null;

/** Interface text for /learn. */
export const LEARN_UI = {
  en: {
    nav: "Learn",
    title: "Learn: fast and slow AI, in 10 lessons",
    intro:
      "A short path for developers new to AI. Each lesson has a concept, a live or recorded demo, an exercise and a two-question quiz. Your progress stays in this browser.",
    start: "Start lesson 1",
    continue: "Continue with lesson {n}",
    lesson: "Lesson {n}",
    of: "{done} of {total} done",
    concept: "The idea",
    demo: "See it",
    tryIt: "Try it",
    quiz: "Check yourself",
    takeaway: "Takeaway",
    prev: "Previous",
    next: "Next",
    overview: "All lessons",
    done: "done",
    comingSoon: "coming soon",
    comingSoonBody: "This lesson is being written. Lessons 1–3, 9 and 10 are ready.",
    correct: "Correct.",
    wrong: "Not quite.",
    tryAgain: "Try another answer.",
    completed: "Lesson complete. Nice work.",
    reset: "Reset progress",
    sumStart: "Start the clock",
    sumAnswer: "Your answer",
    sumTime: "You took {s} s",
    sumReveal: "Show the answer",
    sumHint: "Click start, then type the answer. The clock stops when it's right.",
    raceTitle: "Now the machines: one customer message, both systems",
    race: "Race both ⚡🧠",
    racing: "Racing…",
    stateLabel: "State: the text to judge",
    questionsLabel: "Typed questions",
    send: "Send to Jev",
    sending: "Jev is answering…",
    answersLabel: "Jev's answers, field by field",
    rawLabel: "What your code receives",
    recordedRun: "Recorded run of the real model · no live call · $0",
    ask: "Ask Jev",
    asking: "Asking…",
    messageLabel: "Customer message",
    freeNote: "Sample messages are answered from recordings, for free. Your own messages are live runs and count toward your limit.",
    legendNoul: "yes or no → P(yes)",
    legendChoice: "one option from a list → a probability per option",
    legendScore: "a level on a scale → a value plus a probability per level",
    calcTitle: "Cost per decision",
    calcPerDay: "Decisions per day",
    calcSetup: "Setup",
    calcJev: "Jev only",
    calcLlm: "LLM only",
    calcBoth: "Jev, then the LLM",
    calcPerDecision: "per decision",
    calcDay: "per day",
    calcMonth: "per 30 days",
    calcWait: "wait per decision",
    calcSource: "Median of {n} recorded runs on this site per system (gateway-reported cost). Prices change; measure your own.",
    chainTitle: "Fallback chains",
    chainIntro: "Click a provider to change its state. Nothing is called: this is a simulation of the site's real chains and timeouts.",
    stUp: "up",
    stFail: "fails fast",
    stHang: "hangs",
    stOff: "not configured",
    later: "A minute later (circuit breaker remembers failures)",
    servedBy: "Served by {p}",
    waited: "The visitor waits {s} s",
    allDown: "Every provider failed: the visitor gets an error.",
    simulatedNote: "The simulator answered: shown with a \"simulated\" label.",
    skipped: "skipped (failed recently)",
    timedOut: "timed out after {s} s",
    failed: "failed",
    estimate: "estimate",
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
  },
  ar: {
    nav: "تعلّم",
    title: "تعلّم: الذكاء الاصطناعي السريع والبطيء في 10 دروس",
    intro:
      "مسار قصير للمطوّرين الجدد على الذكاء الاصطناعي. في كل درس فكرة، وعرض حي أو مسجَّل، وتمرين، واختبار من سؤالين. يبقى تقدّمك محفوظًا في هذا المتصفح.",
    start: "ابدأ الدرس 1",
    continue: "تابع الدرس {n}",
    lesson: "الدرس {n}",
    of: "أنهيت {done} من {total}",
    concept: "الفكرة",
    demo: "شاهدها",
    tryIt: "جرّب بنفسك",
    quiz: "اختبر نفسك",
    takeaway: "الخلاصة",
    prev: "السابق",
    next: "التالي",
    overview: "كل الدروس",
    done: "مكتمل",
    comingSoon: "قريبًا",
    comingSoonBody: "هذا الدرس قيد الكتابة. الدروس من 1 إلى 3، و9 و10 جاهزة.",
    correct: "صحيح.",
    wrong: "ليس تمامًا.",
    tryAgain: "جرّب إجابة أخرى.",
    completed: "اكتمل الدرس. أحسنت.",
    reset: "إعادة ضبط التقدّم",
    sumStart: "ابدأ المؤقّت",
    sumAnswer: "إجابتك",
    sumTime: "استغرقت {s} ثانية",
    sumReveal: "أظهر الإجابة",
    sumHint: "اضغط «ابدأ» ثم اكتب الإجابة. يتوقف المؤقّت حين تكون صحيحة.",
    raceTitle: "والآن دور الآلات: رسالة عميل واحدة، ونظامان",
    race: "أطلق السباق ⚡🧠",
    racing: "جارٍ السباق…",
    stateLabel: "الحالة: النص المطلوب الحكم عليه",
    questionsLabel: "الأسئلة محددة النوع",
    send: "أرسل إلى Jev",
    sending: "Jev يجيب…",
    answersLabel: "إجابات Jev، حقلًا حقلًا",
    rawLabel: "ما يستلمه كودك",
    recordedRun: "تشغيل مسجَّل للنموذج الحقيقي · بلا استدعاء مباشر · $0",
    ask: "اسأل Jev",
    asking: "جارٍ السؤال…",
    messageLabel: "رسالة العميل",
    freeNote: "الرسائل النموذجية تُجاب من تسجيلات مجانًا. رسائلك الخاصة تشغيل مباشر يُحتسب من حدّك.",
    legendNoul: "نعم أو لا ← P(yes)",
    legendChoice: "خيار واحد من قائمة ← احتمال لكل خيار",
    legendScore: "مستوى على مقياس ← قيمة واحتمال لكل مستوى",
    calcTitle: "تكلفة القرار الواحد",
    calcPerDay: "قرارات يوميًا",
    calcSetup: "الإعداد",
    calcJev: "Jev وحده",
    calcLlm: "الـ LLM وحده",
    calcBoth: "Jev ثم الـ LLM",
    calcPerDecision: "لكل قرار",
    calcDay: "يوميًا",
    calcMonth: "لكل 30 يومًا",
    calcWait: "الانتظار لكل قرار",
    calcSource: "الوسيط لـ {n} تشغيلًا مسجَّلًا على هذا الموقع لكل نظام (التكلفة كما يبلّغ عنها الـ Gateway). الأسعار تتغير، فقِس بنفسك.",
    chainTitle: "سلاسل البدائل",
    chainIntro: "اضغط على مزوّد لتغيير حالته. لا يُستدعى أي شيء: هذه محاكاة لسلاسل الموقع الحقيقية ومهلها.",
    stUp: "يعمل",
    stFail: "يفشل سريعًا",
    stHang: "عالق",
    stOff: "غير مُعدّ",
    later: "بعد دقيقة (قاطع الدائرة يتذكّر الأعطال)",
    servedBy: "قدّمه {p}",
    waited: "ينتظر الزائر {s} ثانية",
    allDown: "فشل كل المزوّدين: يحصل الزائر على رسالة خطأ.",
    simulatedNote: "أجاب المحاكي: تُعرض الإجابة موسومة بأنها «محاكاة».",
    skipped: "تم تخطّيه (فشل مؤخرًا)",
    timedOut: "انتهت المهلة بعد {s} ثانية",
    failed: "فشل",
    estimate: "تقدير",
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
  },
} satisfies Record<Locale, Record<string, string>>;

export type LearnUi = (typeof LEARN_UI)["en"];
