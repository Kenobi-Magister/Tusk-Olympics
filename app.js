(() => {
  "use strict";

  const STORAGE_PROGRESS_KEY = "olimptest_progress_v1";
  const STORAGE_NAME_KEY = "olimptest_student_v1";
  const STORAGE_GROUP_KEY = "olimptest_group_v1";

  // Состояние приложения
  const state = {
    mode: "learning", // "learning" | "exam"
    activeQuiz: null,
    questions: [],
    currentIndex: 0,
    answers: [], // { question, selectedIndices, isCorrect }
    hasSubmittedCurrent: false,
    timerSeconds: 0,
    timerId: null,
    progress: loadProgress(),
    activeTheoryTab: "ancient",
    glossaryCategory: "Все"
  };

  // DOM-элементы
  const els = {
    navToggle: document.getElementById("navToggle"),
    mainNav: document.getElementById("mainNav"),
    statThemesCount: document.getElementById("statThemesCount"),
    statQuestionsCount: document.getElementById("statQuestionsCount"),

    theorySearch: document.getElementById("theorySearch"),
    theoryTabs: document.querySelectorAll("[data-theory-tab]"),
    theoryContent: document.getElementById("theoryContent"),

    timelineSearch: document.getElementById("timelineSearch"),
    timelineGrid: document.getElementById("timelineGrid"),

    modeBtns: document.querySelectorAll("[data-mode]"),
    studentNameInput: document.getElementById("studentNameInput"),
    studentGroupInput: document.getElementById("studentGroupInput"),
    quizCatalogView: document.getElementById("quizCatalogView"),
    quizCardsGrid: document.getElementById("quizCardsGrid"),

    quizRunnerView: document.getElementById("quizRunnerView"),
    quitQuizBtn: document.getElementById("quitQuizBtn"),
    activeQuizTitle: document.getElementById("activeQuizTitle"),
    quizModeBadge: document.getElementById("quizModeBadge"),
    quizTimerDisplay: document.getElementById("quizTimerDisplay"),
    quizCounterDisplay: document.getElementById("quizCounterDisplay"),
    quizProgressFill: document.getElementById("quizProgressFill"),
    questionTypeBadge: document.getElementById("questionTypeBadge"),
    questionText: document.getElementById("questionText"),
    optionsList: document.getElementById("optionsList"),
    learningFeedback: document.getElementById("learningFeedback"),
    learningFeedbackTitle: document.getElementById("learningFeedbackTitle"),
    learningFeedbackText: document.getElementById("learningFeedbackText"),
    submitAnswerBtn: document.getElementById("submitAnswerBtn"),
    nextQuestionBtn: document.getElementById("nextQuestionBtn"),

    quizResultView: document.getElementById("quizResultView"),
    resultPercent: document.getElementById("resultPercent"),
    resultGrade: document.getElementById("resultGrade"),
    resultBadge: document.getElementById("resultBadge"),
    resultHeadline: document.getElementById("resultHeadline"),
    resultSummaryText: document.getElementById("resultSummaryText"),
    resultCorrectCount: document.getElementById("resultCorrectCount"),
    resultTotalCount: document.getElementById("resultTotalCount"),
    resultTimeSpent: document.getElementById("resultTimeSpent"),
    retryQuizBtn: document.getElementById("retryQuizBtn"),
    openCertificateBtn: document.getElementById("openCertificateBtn"),
    backToCatalogBtn: document.getElementById("backToCatalogBtn"),
    resultReviewList: document.getElementById("resultReviewList"),

    certificateWrapper: document.getElementById("certificateWrapper"),
    printCertificateBtn: document.getElementById("printCertificateBtn"),
    certStudentName: document.getElementById("certStudentName"),
    certGroupText: document.getElementById("certGroupText"),
    certQuizTitle: document.getElementById("certQuizTitle"),
    certScoreText: document.getElementById("certScoreText"),
    certGradeText: document.getElementById("certGradeText"),
    certDateText: document.getElementById("certDateText"),
    certModeText: document.getElementById("certModeText"),

    progressOverview: document.getElementById("progressOverview"),
    resetProgressBtn: document.getElementById("resetProgressBtn")
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(state.progress));
    } catch {
      // Игнорируем ошибку, если localStorage недоступен
    }
  }

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // Перемешивает вопросы и варианты ответов с сохранением правильных индексов
  function prepareQuestion(q) {
    const indexedOptions = q.options.map((label, idx) => ({
      label,
      isCorrect: q.correct.includes(idx)
    }));
    const shuffledOptions = shuffleArray(indexedOptions);
    const newCorrect = [];
    shuffledOptions.forEach((opt, idx) => {
      if (opt.isCorrect) newCorrect.push(idx);
    });
    return {
      ...q,
      options: shuffledOptions.map((o) => o.label),
      correct: newCorrect
    };
  }

  function getAllQuizzes() {
    const allQuestions = QUIZZES.flatMap((q) => q.questions);
    const marathonQuiz = {
      id: "marathon",
      tag: "Итоговый микс",
      title: "Большой олимпийский марафон",
      image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Sochiolympicrings.jpg/960px-Sochiolympicrings.jpg",
      imageAlt: "Олимпийские кольца",
      description: "15 случайных вопросов со всех тем — отличная проверка готовности к олимпиаде.",
      questions: shuffleArray(allQuestions).slice(0, 15),
      isDynamicMarathon: true
    };
    return [...QUIZZES, marathonQuiz];
  }

  // 1. Навигация для мобильных устройств
  function initNavigation() {
    els.navToggle.addEventListener("click", () => {
      const isOpen = els.mainNav.classList.toggle("open");
      els.navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    els.mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        els.mainNav.classList.remove("open");
        els.navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 2. Теория: модули, таблицы, глоссарий, поиск и калькулятор ЧСС/ИМТ
  function renderTheoryBlock(block) {
    if (block.type === "text") {
      return `
        <div class="theory-block">
          ${block.title ? `<h4 class="theory-block-title">${escapeHtml(block.title)}</h4>` : ""}
          <p class="theory-block-text">${escapeHtml(block.text)}</p>
        </div>
      `;
    }

    if (block.type === "list") {
      const tag = block.ordered ? "ol" : "ul";
      return `
        <div class="theory-block">
          ${block.title ? `<h4 class="theory-block-title">${escapeHtml(block.title)}</h4>` : ""}
          <${tag} class="theory-list">
            ${block.items
              .map(
                (item) => `
              <li>
                ${item.term ? `<strong>${escapeHtml(item.term)}:</strong> ` : ""}${escapeHtml(item.text)}
              </li>
            `
              )
              .join("")}
          </${tag}>
        </div>
      `;
    }

    if (block.type === "callout") {
      const variant = block.variant || "important";
      const iconMap = {
        important: "Важно на олимпиаде",
        formula: "Формулы",
        fact: "Факт"
      };
      return `
        <div class="theory-callout theory-callout-${escapeHtml(variant)}">
          <div class="theory-callout-head">
            <span class="theory-callout-tag">${escapeHtml(iconMap[variant] || "Заметка")}</span>
            <strong>${escapeHtml(block.title)}</strong>
          </div>
          <p>${escapeHtml(block.text)}</p>
        </div>
      `;
    }

    if (block.type === "table") {
      return `
        <div class="theory-block">
          ${block.title ? `<h4 class="theory-block-title">${escapeHtml(block.title)}</h4>` : ""}
          <div class="theory-table-wrap">
            <table class="theory-table">
              <thead>
                <tr>
                  ${block.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                ${block.rows
                  .map(
                    (row) => `
                  <tr>
                    ${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (block.type === "accordion") {
      return `
        <details class="theory-accordion">
          <summary>${escapeHtml(block.title)}</summary>
          <div class="theory-accordion-body">
            ${block.text ? `<p>${escapeHtml(block.text)}</p>` : ""}
            ${
              block.items
                ? `<ul class="theory-list">
                    ${block.items
                      .map(
                        (item) => `
                      <li>
                        ${item.term ? `<strong>${escapeHtml(item.term)}:</strong> ` : ""}${escapeHtml(item.text)}
                      </li>
                    `
                      )
                      .join("")}
                  </ul>`
                : ""
            }
          </div>
        </details>
      `;
    }

    if (block.type === "calculator") {
      return `
        <div class="theory-calc" id="hrBmiCalculator">
          <div class="theory-calc-head">
            <span class="theory-card-badge">Интерактивный практикум</span>
            <h4>Калькулятор пульсовых зон (ЧСС) и индекса массы тела (ИМТ)</h4>
            <p>Введите свои данные, чтобы рассчитать границы нагрузок и ИМТ по олимпиадным формулам.</p>
          </div>
          <div class="theory-calc-inputs">
            <label>
              <span>Возраст (лет)</span>
              <input type="number" id="calcAge" min="7" max="90" value="16" class="text-input">
            </label>
            <label>
              <span>Пульс в покое (уд/мин)</span>
              <input type="number" id="calcRestHr" min="35" max="120" value="68" class="text-input">
            </label>
            <label>
              <span>Рост (см)</span>
              <input type="number" id="calcHeight" min="100" max="230" value="172" class="text-input">
            </label>
            <label>
              <span>Вес (кг)</span>
              <input type="number" id="calcWeight" min="25" max="200" value="62" class="text-input">
            </label>
          </div>
          <div class="theory-calc-results" id="calcResultsOutput"></div>
        </div>
      `;
    }

    return "";
  }

  function updateCalculatorResults() {
    const ageEl = document.getElementById("calcAge");
    const restEl = document.getElementById("calcRestHr");
    const heightEl = document.getElementById("calcHeight");
    const weightEl = document.getElementById("calcWeight");
    const outEl = document.getElementById("calcResultsOutput");
    if (!ageEl || !restEl || !heightEl || !weightEl || !outEl) return;

    const age = Math.min(90, Math.max(7, Number(ageEl.value) || 16));
    const restHr = Math.min(120, Math.max(35, Number(restEl.value) || 68));
    const heightCm = Math.min(230, Math.max(100, Number(heightEl.value) || 172));
    const weightKg = Math.min(200, Math.max(25, Number(weightEl.value) || 62));

    const maxHr = 220 - age;
    const aeroLow = Math.round(maxHr * 0.6);
    const aeroHigh = Math.round(maxHr * 0.75);
    const devHigh = Math.round(maxHr * 0.85);
    const karvonen70 = Math.round(restHr + 0.7 * (maxHr - restHr));

    const heightM = heightCm / 100;
    const bmi = weightKg / (heightM * heightM);
    let bmiLabel = "Норма";
    if (bmi < 18.5) bmiLabel = "Дефицит массы";
    else if (bmi >= 25 && bmi < 30) bmiLabel = "Избыточная масса";
    else if (bmi >= 30) bmiLabel = "Ожирение";

    outEl.innerHTML = `
      <div class="calc-stat">
        <span>ЧССmax (220 − возраст)</span>
        <strong>${maxHr} уд/мин</strong>
      </div>
      <div class="calc-stat">
        <span>Аэробная зона (60–75%)</span>
        <strong>${aeroLow}–${aeroHigh} уд/мин</strong>
      </div>
      <div class="calc-stat">
        <span>Развивающая зона (75–85%)</span>
        <strong>${aeroHigh + 1}–${devHigh} уд/мин</strong>
      </div>
      <div class="calc-stat">
        <span>По Карвонену (70%)</span>
        <strong>${karvonen70} уд/мин</strong>
      </div>
      <div class="calc-stat">
        <span>ИМТ (Индекс Кетле)</span>
        <strong>${bmi.toFixed(1)} кг/м² <small>(${bmiLabel})</small></strong>
      </div>
    `;
  }

  function bindCalculatorEvents() {
    const calcRoot = document.getElementById("hrBmiCalculator");
    if (!calcRoot) return;
    calcRoot.querySelectorAll("input").forEach((input) => {
      input.addEventListener("input", updateCalculatorResults);
    });
    updateCalculatorResults();
  }

  function renderTheoryModule(mod, extraTag = "") {
    return `
      <article class="theory-module" id="mod-${escapeHtml(mod.id)}">
        <div class="theory-module-head">
          <div class="theory-module-badges">
            ${extraTag ? `<span class="theory-topic-chip">${escapeHtml(extraTag)}</span>` : ""}
            <span class="theory-card-badge">${escapeHtml(mod.badge)}</span>
          </div>
          <h3>${escapeHtml(mod.title)}</h3>
          <p class="theory-module-lead">${escapeHtml(mod.lead)}</p>
        </div>
        <div class="theory-module-body">
          ${mod.blocks.map(renderTheoryBlock).join("")}
        </div>
      </article>
    `;
  }

  function renderGlossaryContent() {
    const categories = ["Все", "История", "Олимпизм", "ТМФК", "Физиология"];
    const filtered = GLOSSARY_DATA.filter(
      (item) => state.glossaryCategory === "Все" || item.category === state.glossaryCategory
    );

    return `
      <div class="glossary-toolbar">
        <div class="glossary-filters" role="group" aria-label="Фильтр терминов по категориям">
          ${categories
            .map(
              (cat) => `
            <button type="button" class="glossary-filter-btn ${state.glossaryCategory === cat ? "active" : ""}" data-glossary-cat="${escapeHtml(cat)}">
              ${escapeHtml(cat)}
            </button>
          `
            )
            .join("")}
        </div>
        <span class="glossary-count">Показано терминов: ${filtered.length}</span>
      </div>
      <div class="glossary-grid">
        ${filtered
          .map(
            (item) => `
          <article class="glossary-card">
            <div class="glossary-card-top">
              <h4>${escapeHtml(item.term)}</h4>
              <span class="theory-card-badge">${escapeHtml(item.category)}</span>
            </div>
            <p>${escapeHtml(item.def)}</p>
          </article>
        `
          )
          .join("")}
      </div>
    `;
  }

  function bindTheoryInteractions() {
    els.theoryContent.querySelectorAll("[data-jump-quiz]").forEach((btn) => {
      btn.addEventListener("click", () => {
        startQuiz(btn.dataset.jumpQuiz);
      });
    });

    els.theoryContent.querySelectorAll("[data-anchor-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.anchorTarget);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    els.theoryContent.querySelectorAll("[data-glossary-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.glossaryCategory = btn.dataset.glossaryCat;
        renderTheoryTab("glossary");
      });
    });

    els.theoryContent.querySelectorAll("[data-open-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.openTopic;
        if (els.theorySearch) els.theorySearch.value = "";
        selectTheoryTab(key);
      });
    });

    bindCalculatorEvents();
  }

  function renderTheoryTab(tabKey) {
    state.activeTheoryTab = tabKey;
    const topic = THEORY_TOPICS[tabKey];
    if (!topic) return;

    const moduleNav =
      topic.modules.length > 1
        ? `
        <div class="theory-anchor-nav">
          <span>Разделы темы:</span>
          ${topic.modules
            .map(
              (m) => `
            <button type="button" class="theory-anchor-pill" data-anchor-target="mod-${escapeHtml(m.id)}">
              ${escapeHtml(m.title)}
            </button>
          `
            )
            .join("")}
        </div>
      `
        : "";

    const bannerHtml = `
      <div class="theory-topic-banner">
        <div class="theory-topic-banner-info">
          <h3>${escapeHtml(topic.title)}</h3>
          <p>${escapeHtml(topic.subtitle)}</p>
          ${moduleNav}
        </div>
        ${
          topic.quizId
            ? `<button type="button" class="btn btn-primary theory-quiz-cta" data-jump-quiz="${escapeHtml(topic.quizId)}">
                ${escapeHtml(topic.quizLabel || "Проверить знания")} →
              </button>`
            : ""
        }
      </div>
    `;

    const bodyHtml =
      tabKey === "glossary"
        ? renderGlossaryContent()
        : `<div class="theory-modules">${topic.modules.map((m) => renderTheoryModule(m)).join("")}</div>`;

    els.theoryContent.innerHTML = bannerHtml + bodyHtml;
    bindTheoryInteractions();
  }

  function moduleMatchesQuery(mod, q) {
    if (
      mod.title.toLowerCase().includes(q) ||
      mod.badge.toLowerCase().includes(q) ||
      mod.lead.toLowerCase().includes(q)
    ) {
      return true;
    }
    return mod.blocks.some((b) => {
      if (b.title && b.title.toLowerCase().includes(q)) return true;
      if (b.text && b.text.toLowerCase().includes(q)) return true;
      if (b.items && b.items.some((i) => (i.term || "").toLowerCase().includes(q) || i.text.toLowerCase().includes(q))) {
        return true;
      }
      if (b.headers && b.headers.some((h) => h.toLowerCase().includes(q))) return true;
      if (b.rows && b.rows.some((r) => r.some((cell) => cell.toLowerCase().includes(q)))) return true;
      return false;
    });
  }

  function renderTheorySearchResults(rawQuery) {
    const q = rawQuery.trim().toLowerCase();
    if (!q) {
      renderTheoryTab(state.activeTheoryTab);
      return;
    }

    const matchedModules = [];
    Object.values(THEORY_TOPICS).forEach((topic) => {
      topic.modules.forEach((mod) => {
        if (moduleMatchesQuery(mod, q)) {
          matchedModules.push({ topic, mod });
        }
      });
    });

    const matchedTerms = GLOSSARY_DATA.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.def.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );

    if (matchedModules.length === 0 && matchedTerms.length === 0) {
      els.theoryContent.innerHTML = `
        <div class="theory-empty-search">
          <p>По запросу «<strong>${escapeHtml(rawQuery)}</strong>» в теоретическом курсе ничего не найдено.</p>
          <button type="button" class="btn btn-secondary" id="clearTheorySearchBtn">Сбросить поиск</button>
        </div>
      `;
      const clearBtn = document.getElementById("clearTheorySearchBtn");
      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          els.theorySearch.value = "";
          renderTheoryTab(state.activeTheoryTab);
        });
      }
      return;
    }

    const termsHtml =
      matchedTerms.length > 0
        ? `
        <div class="theory-search-group">
          <h4>Найденные термины в словаре (${matchedTerms.length})</h4>
          <div class="glossary-grid">
            ${matchedTerms
              .map(
                (item) => `
              <article class="glossary-card">
                <div class="glossary-card-top">
                  <h4>${escapeHtml(item.term)}</h4>
                  <span class="theory-card-badge">${escapeHtml(item.category)}</span>
                </div>
                <p>${escapeHtml(item.def)}</p>
              </article>
            `
              )
              .join("")}
          </div>
        </div>
      `
        : "";

    const modulesHtml =
      matchedModules.length > 0
        ? `
        <div class="theory-search-group">
          <h4>Найденные разделы теории (${matchedModules.length})</h4>
          <div class="theory-modules">
            ${matchedModules
              .map(
                ({ topic, mod }) => `
              <div class="theory-search-module-wrap">
                ${renderTheoryModule(mod, topic.tabTitle)}
                <div class="theory-search-jump">
                  <button type="button" class="btn-link" data-open-topic="${escapeHtml(topic.id)}">
                    Открыть весь раздел «${escapeHtml(topic.tabTitle)}» →
                  </button>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `
        : "";

    els.theoryContent.innerHTML = `
      <div class="theory-search-status">
        <span>Результаты поиска по запросу «<strong>${escapeHtml(rawQuery)}</strong>»</span>
        <button type="button" class="btn-link" id="clearTheorySearchBtn">Вернуться к темам</button>
      </div>
      ${termsHtml}
      ${modulesHtml}
    `;

    const clearBtn = document.getElementById("clearTheorySearchBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        els.theorySearch.value = "";
        renderTheoryTab(state.activeTheoryTab);
      });
    }
    bindTheoryInteractions();
  }

  function selectTheoryTab(key) {
    els.theoryTabs.forEach((b) => {
      const active = b.dataset.theoryTab === key;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderTheoryTab(key);
  }

  function initTheoryTabs() {
    els.theoryTabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (els.theorySearch) els.theorySearch.value = "";
        selectTheoryTab(btn.dataset.theoryTab);
      });
    });

    if (els.theorySearch) {
      els.theorySearch.addEventListener("input", (e) => {
        renderTheorySearchResults(e.target.value);
      });
    }

    selectTheoryTab("ancient");
  }

  // 3. Хронология
  function renderTimeline(query = "") {
    const q = query.trim().toLowerCase();
    const filtered = TIMELINE_DATA.filter(
      (item) =>
        !q ||
        item.year.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
      els.timelineGrid.innerHTML = `<p class="section-desc">По запросу «${escapeHtml(query)}» событий не найдено.</p>`;
      return;
    }

    els.timelineGrid.innerHTML = filtered
      .map(
        (item) => `
      <article class="timeline-item">
        <div class="timeline-year">${escapeHtml(item.year)}</div>
        <div class="timeline-title">${escapeHtml(item.title)}</div>
        <p class="timeline-desc">${escapeHtml(item.desc)}</p>
      </article>
    `
      )
      .join("");
  }

  function initTimeline() {
    renderTimeline();
    els.timelineSearch.addEventListener("input", (e) => {
      renderTimeline(e.target.value);
    });
  }

  // 4. Каталог тестов и выбор режима
  function renderQuizCatalog() {
    const quizzes = getAllQuizzes();
    const totalQuestions = QUIZZES.reduce((acc, q) => acc + q.questions.length, 0);
    els.statThemesCount.textContent = String(quizzes.length);
    els.statQuestionsCount.textContent = String(totalQuestions);

    els.quizCardsGrid.innerHTML = quizzes
      .map((quiz) => {
        const saved = state.progress[quiz.id];
        const count = quiz.isDynamicMarathon ? 15 : quiz.questions.length;
        const bestBadge = saved
          ? `<span class="quiz-best-badge">Лучший: ${saved.bestPercent}%</span>`
          : "";
        return `
        <article class="quiz-card">
          ${
            quiz.image
              ? `<img class="quiz-card-media" src="${escapeHtml(quiz.image)}" alt="${escapeHtml(quiz.imageAlt || quiz.title)}" loading="lazy" onerror="this.style.display='none'">`
              : ""
          }
          <div class="quiz-card-inner">
            <div>
              <div class="quiz-card-top">
                <span class="quiz-tag">${escapeHtml(quiz.tag)}</span>
                ${bestBadge}
              </div>
              <h3>${escapeHtml(quiz.title)}</h3>
              <p>${escapeHtml(quiz.description)}</p>
            </div>
            <div class="quiz-card-footer">
              <span class="quiz-meta-count">${count} вопросов</span>
              <button type="button" class="btn btn-primary" data-start-quiz="${escapeHtml(quiz.id)}">
                Начать тест
              </button>
            </div>
          </div>
        </article>
      `;
      })
      .join("");

    els.quizCardsGrid.querySelectorAll("[data-start-quiz]").forEach((btn) => {
      btn.addEventListener("click", () => {
        startQuiz(btn.dataset.startQuiz);
      });
    });
  }

  function initModeAndStudent() {
    try {
      const savedName = localStorage.getItem(STORAGE_NAME_KEY);
      if (savedName) els.studentNameInput.value = savedName;
      const savedGroup = localStorage.getItem(STORAGE_GROUP_KEY);
      if (savedGroup) els.studentGroupInput.value = savedGroup;
    } catch {
      // Игнорируем ошибку
    }

    els.studentNameInput.addEventListener("input", () => {
      try {
        localStorage.setItem(STORAGE_NAME_KEY, els.studentNameInput.value.trim());
      } catch {
        // Игнорируем ошибку
      }
    });

    els.studentGroupInput.addEventListener("input", () => {
      try {
        localStorage.setItem(STORAGE_GROUP_KEY, els.studentGroupInput.value.trim());
      } catch {
        // Игнорируем ошибку
      }
    });

    els.modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        els.modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      });
    });
  }

  // 5. Запуск и прохождение теста
  function startTimer() {
    stopTimer();
    state.timerSeconds = 0;
    els.quizTimerDisplay.textContent = "00:00";
    state.timerId = window.setInterval(() => {
      state.timerSeconds += 1;
      els.quizTimerDisplay.textContent = formatTime(state.timerSeconds);
    }, 1000);
  }

  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startQuiz(quizId) {
    const quizzes = getAllQuizzes();
    const quiz = quizzes.find((q) => q.id === quizId);
    if (!quiz) return;

    state.activeQuiz = quiz;
    state.questions = shuffleArray(quiz.questions).map(prepareQuestion);
    state.currentIndex = 0;
    state.answers = [];
    state.hasSubmittedCurrent = false;

    els.activeQuizTitle.textContent = quiz.title;
    els.quizModeBadge.textContent = state.mode === "learning" ? "Обучение" : "Экзамен";

    els.quizCatalogView.classList.add("hidden");
    els.quizResultView.classList.add("hidden");
    els.certificateWrapper.classList.add("hidden");
    els.quizRunnerView.classList.remove("hidden");

    startTimer();
    renderCurrentQuestion();
    els.quizRunnerView.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderCurrentQuestion() {
    const q = state.questions[state.currentIndex];
    const total = state.questions.length;
    state.hasSubmittedCurrent = false;

    els.quizCounterDisplay.textContent = `${state.currentIndex + 1} / ${total}`;
    els.quizProgressFill.style.width = `${Math.round((state.currentIndex / total) * 100)}%`;

    els.questionTypeBadge.textContent =
      q.type === "multi"
        ? "Несколько вариантов ответа (отметьте все подходящие)"
        : "Один правильный вариант";
    els.questionText.textContent = q.text;

    const inputType = q.type === "multi" ? "checkbox" : "radio";
    els.optionsList.innerHTML = q.options
      .map(
        (opt, idx) => `
      <label class="option-item" data-option-idx="${idx}">
        <input type="${inputType}" name="quizOption" value="${idx}">
        <span>${escapeHtml(opt)}</span>
        <span class="option-key">${idx + 1}</span>
      </label>
    `
      )
      .join("");

    els.optionsList.querySelectorAll(".option-item").forEach((item) => {
      const input = item.querySelector("input");
      input.addEventListener("change", () => {
        if (state.hasSubmittedCurrent) return;
        syncSelectedStyles();
      });
    });

    els.learningFeedback.classList.add("hidden");
    els.learningFeedback.classList.remove("is-correct", "is-wrong");
    els.submitAnswerBtn.classList.remove("hidden");
    els.nextQuestionBtn.classList.add("hidden");
  }

  function syncSelectedStyles() {
    els.optionsList.querySelectorAll(".option-item").forEach((item) => {
      const input = item.querySelector("input");
      item.classList.toggle("selected", input.checked);
    });
  }

  function getSelectedIndices() {
    const selected = [];
    els.optionsList.querySelectorAll("input").forEach((input) => {
      if (input.checked) selected.push(Number(input.value));
    });
    return selected.sort((a, b) => a - b);
  }

  function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    return a.every((val, i) => val === b[i]);
  }

  function handleSubmitAnswer() {
    if (state.hasSubmittedCurrent) return;
    const selected = getSelectedIndices();
    if (selected.length === 0) {
      els.learningFeedback.classList.remove("hidden", "is-correct");
      els.learningFeedback.classList.add("is-wrong");
      els.learningFeedbackTitle.textContent = "Выберите ответ";
      els.learningFeedbackText.textContent = "Пожалуйста, отметьте хотя бы один вариант перед проверкой.";
      return;
    }

    const q = state.questions[state.currentIndex];
    const expected = q.correct.slice().sort((a, b) => a - b);
    const isCorrect = arraysEqual(selected, expected);

    state.answers.push({
      question: q,
      selectedIndices: selected,
      isCorrect
    });

    if (state.mode === "exam") {
      advanceOrFinish();
      return;
    }

    // Режим обучения: показываем подсветку и объяснение
    state.hasSubmittedCurrent = true;
    els.optionsList.querySelectorAll(".option-item").forEach((item) => {
      const idx = Number(item.dataset.optionIdx);
      const input = item.querySelector("input");
      input.disabled = true;
      item.classList.add("locked");
      item.classList.remove("selected");

      if (expected.includes(idx)) {
        item.classList.add("correct");
      } else if (selected.includes(idx)) {
        item.classList.add("wrong");
      }
    });

    els.learningFeedback.classList.remove("hidden", "is-correct", "is-wrong");
    els.learningFeedback.classList.add(isCorrect ? "is-correct" : "is-wrong");
    els.learningFeedbackTitle.textContent = isCorrect ? "Верно!" : "Неверно";
    els.learningFeedbackText.textContent = q.explanation;

    els.submitAnswerBtn.classList.add("hidden");
    els.nextQuestionBtn.textContent =
      state.currentIndex + 1 < state.questions.length ? "Следующий вопрос →" : "Показать результат →";
    els.nextQuestionBtn.classList.remove("hidden");
  }

  function advanceOrFinish() {
    if (state.currentIndex + 1 < state.questions.length) {
      state.currentIndex += 1;
      renderCurrentQuestion();
    } else {
      finishQuiz();
    }
  }

  function calculateGrade(percent) {
    if (percent >= 85) return { num: 5, label: "5 (Отлично)" };
    if (percent >= 70) return { num: 4, label: "4 (Хорошо)" };
    if (percent >= 50) return { num: 3, label: "3 (Удовлетворительно)" };
    return { num: 2, label: "2 (Нужно повторить)" };
  }

  function finishQuiz() {
    stopTimer();
    const total = state.questions.length;
    const correctCount = state.answers.filter((a) => a.isCorrect).length;
    const percent = Math.round((correctCount / total) * 100);
    const grade = calculateGrade(percent);

    // Сохраняем статистику
    const quizId = state.activeQuiz.id;
    const prev = state.progress[quizId] || { attempts: 0, bestPercent: 0, lastPercent: 0 };
    state.progress[quizId] = {
      title: state.activeQuiz.title,
      attempts: prev.attempts + 1,
      bestPercent: Math.max(prev.bestPercent, percent),
      lastPercent: percent,
      lastDate: new Date().toLocaleDateString("ru-RU")
    };
    saveProgress();
    renderQuizCatalog();
    renderProgressOverview();

    // Показываем результаты
    els.quizProgressFill.style.width = "100%";
    els.quizRunnerView.classList.add("hidden");
    els.quizResultView.classList.remove("hidden");

    els.resultPercent.textContent = `${percent}%`;
    els.resultGrade.textContent = `Оценка: ${grade.num}`;
    els.resultCorrectCount.textContent = String(correctCount);
    els.resultTotalCount.textContent = String(total);
    els.resultTimeSpent.textContent = formatTime(state.timerSeconds);

    if (percent >= 85) {
      els.resultBadge.textContent = "Золотой результат";
      els.resultHeadline.textContent = "Блестящая подготовка к олимпиаде!";
      els.resultSummaryText.textContent = "Вы отлично знаете олимпийскую историю, правила и теорию физкультуры.";
    } else if (percent >= 70) {
      els.resultBadge.textContent = "Хороший результат";
      els.resultHeadline.textContent = "Достойный уровень знаний!";
      els.resultSummaryText.textContent = "Осталось закрепить несколько деталей — загляните в разбор ошибок ниже.";
    } else if (percent >= 50) {
      els.resultBadge.textContent = "Базовый уровень";
      els.resultHeadline.textContent = "Неплохо, но можно лучше!";
      els.resultSummaryText.textContent = "Повторите конспект в разделе «Теория» и попробуйте пройти тест ещё раз.";
    } else {
      els.resultBadge.textContent = "Тренировка";
      els.resultHeadline.textContent = "Есть над чем поработать!";
      els.resultSummaryText.textContent = "Изучите разбор ответов ниже и конспект, а затем пройдите тест заново.";
    }

    // Данные диплома
    const studentName = els.studentNameInput.value.trim() || "Участник олимпиады";
    const studentGroup = els.studentGroupInput.value.trim() || "Не указана";
    els.certStudentName.textContent = studentName;
    els.certGroupText.textContent = studentGroup;
    els.certQuizTitle.textContent = state.activeQuiz.title;
    els.certScoreText.textContent = `${correctCount} из ${total} (${percent}%)`;
    els.certGradeText.textContent = grade.label;
    els.certDateText.textContent = new Date().toLocaleDateString("ru-RU");
    els.certModeText.textContent = state.mode === "learning" ? "Обучение" : "Экзамен";

    // Разбор ответов
    els.resultReviewList.innerHTML = state.answers
      .map((entry, idx) => {
        const { question, selectedIndices, isCorrect } = entry;
        const userText = selectedIndices.map((i) => question.options[i]).join(", ");
        const rightText = question.correct.map((i) => question.options[i]).join(", ");
        return `
        <article class="review-item ${isCorrect ? "" : "wrong"}">
          <h4>${idx + 1}. ${escapeHtml(question.text)}</h4>
          <div class="review-meta">
            <strong>Ваш ответ:</strong> ${escapeHtml(userText)}
            ${isCorrect ? " — ✅ Верно" : ` — ❌ Неверно<br><strong>Правильный ответ:</strong> ${escapeHtml(rightText)}`}
          </div>
          <p class="review-explain">${escapeHtml(question.explanation)}</p>
        </article>
      `;
      })
      .join("");

    els.quizResultView.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function quitToCatalog() {
    stopTimer();
    els.quizRunnerView.classList.add("hidden");
    els.quizResultView.classList.add("hidden");
    els.quizCatalogView.classList.remove("hidden");
  }

  function initQuizControls() {
    els.submitAnswerBtn.addEventListener("click", handleSubmitAnswer);
    els.nextQuestionBtn.addEventListener("click", advanceOrFinish);
    els.quitQuizBtn.addEventListener("click", quitToCatalog);
    els.backToCatalogBtn.addEventListener("click", quitToCatalog);
    els.retryQuizBtn.addEventListener("click", () => {
      if (state.activeQuiz) startQuiz(state.activeQuiz.id);
    });

    els.openCertificateBtn.addEventListener("click", () => {
      els.certificateWrapper.classList.toggle("hidden");
      if (!els.certificateWrapper.classList.contains("hidden")) {
        els.certificateWrapper.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });

    els.printCertificateBtn.addEventListener("click", () => {
      window.print();
    });

    // Горячие клавиши 1-6 и Enter во время теста
    document.addEventListener("keydown", (e) => {
      if (els.quizRunnerView.classList.contains("hidden")) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" && document.activeElement.type === "text") return;

      if (e.key >= "1" && e.key <= "6" && !state.hasSubmittedCurrent) {
        const idx = Number(e.key) - 1;
        const item = els.optionsList.querySelector(`[data-option-idx="${idx}"]`);
        if (item) {
          const input = item.querySelector("input");
          if (input.type === "radio") {
            input.checked = true;
          } else {
            input.checked = !input.checked;
          }
          syncSelectedStyles();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (!state.hasSubmittedCurrent) {
          handleSubmitAnswer();
        } else {
          advanceOrFinish();
        }
      }
    });
  }

  // 6. Раздел «Мой прогресс»
  function renderProgressOverview() {
    const quizzes = getAllQuizzes();
    const cardsHtml = quizzes
      .map((quiz) => {
        const stat = state.progress[quiz.id];
        if (!stat) {
          return `
          <div class="progress-stat-card">
            <h4>${escapeHtml(quiz.title)}</h4>
            <div class="progress-score">—</div>
            <div class="progress-sub">Ещё не пройден</div>
          </div>
        `;
        }
        return `
        <div class="progress-stat-card">
          <h4>${escapeHtml(quiz.title)}</h4>
          <div class="progress-score">${stat.bestPercent}%</div>
          <div class="progress-sub">Попыток: ${stat.attempts} · Последний: ${stat.lastPercent}% (${escapeHtml(stat.lastDate)})</div>
        </div>
      `;
      })
      .join("");

    els.progressOverview.innerHTML = cardsHtml;
  }

  function initProgressSection() {
    renderProgressOverview();
    els.resetProgressBtn.addEventListener("click", () => {
      state.progress = {};
      saveProgress();
      renderQuizCatalog();
      renderProgressOverview();
    });
  }

  // Инициализация
  initNavigation();
  initTheoryTabs();
  initTimeline();
  initModeAndStudent();
  renderQuizCatalog();
  initQuizControls();
  initProgressSection();
})();
