const WORD_DICT_STORAGE_KEY = "ecoas-standard-word-dict-v1";
const WORD_DICT_SEED_VERSION = "C-03-08-01";

const WORD_FIELD_LABELS = {
  wordName: "단어명",
  engAbbr: "영문약어",
  engName: "영문 전체명",
  description: "단어 설명",
  formatWordYn: "형식단어 여부",
  domainClass: "출처",
  remark: "비고",
  govReflectYn: "범정부반영",
};

function createWordRecord(fields, overrides = {}) {
  const now = Date.now();
  return {
    id: overrides.id || crypto.randomUUID(),
    wordName: (fields.wordName || "").trim(),
    engAbbr: (fields.engAbbr || "").trim().toUpperCase(),
    engName: (fields.engName || "").trim().toUpperCase(),
    description: (fields.description || "").trim(),
    formatWordYn: normalizeYn(fields.formatWordYn),
    domainClass: (fields.domainClass || "").trim(),
    remark: (fields.remark || "").trim(),
    govReflectYn: normalizeYn(fields.govReflectYn),
    source: overrides.source || "seed",
    createdAt: overrides.createdAt || now,
    updatedAt: overrides.updatedAt || now,
  };
}

function normalizeYn(value) {
  const v = String(value || "N").trim().toUpperCase();
  return v === "Y" ? "Y" : "N";
}

function seedWordsFromBootstrap() {
  const bootstrap = window.STANDARD_WORDS_BOOTSTRAP;
  if (!bootstrap || !Array.isArray(bootstrap.words)) {
    return [];
  }
  return bootstrap.words.map((row) =>
    createWordRecord(row, { source: "seed", id: crypto.randomUUID() })
  );
}

function loadWordDictState() {
  try {
    const raw = localStorage.getItem(WORD_DICT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.words) && parsed.words.length) {
        return parsed;
      }
    }
  } catch {
    /* fall through to seed */
  }

  const words = seedWordsFromBootstrap();
  const state = {
    seedVersion: WORD_DICT_SEED_VERSION,
    importedAt: Date.now(),
    words,
  };
  saveWordDictState(state);
  return state;
}

function saveWordDictState(state) {
  localStorage.setItem(WORD_DICT_STORAGE_KEY, JSON.stringify(state));
}

function resetWordDictToSeed() {
  const words = seedWordsFromBootstrap();
  const state = {
    seedVersion: WORD_DICT_SEED_VERSION,
    importedAt: Date.now(),
    words,
  };
  saveWordDictState(state);
  return state;
}

function findWordByName(words, wordName, excludeId = null) {
  const key = wordName.trim();
  return words.find(
    (w) => w.wordName === key && (!excludeId || w.id !== excludeId)
  );
}

function addWord(state, fields) {
  if (!fields.wordName.trim()) {
    return { ok: false, error: "단어명을 입력하세요." };
  }
  if (findWordByName(state.words, fields.wordName)) {
    return { ok: false, error: "이미 등록된 단어명입니다." };
  }
  const word = createWordRecord(fields, { source: "user" });
  state.words.unshift(word);
  saveWordDictState(state);
  return { ok: true, word };
}

function updateWord(state, id, fields) {
  const index = state.words.findIndex((w) => w.id === id);
  if (index === -1) {
    return { ok: false, error: "항목을 찾을 수 없습니다." };
  }
  if (!fields.wordName.trim()) {
    return { ok: false, error: "단어명을 입력하세요." };
  }
  const duplicate = findWordByName(state.words, fields.wordName, id);
  if (duplicate) {
    return { ok: false, error: "이미 등록된 단어명입니다." };
  }
  const prev = state.words[index];
  state.words[index] = createWordRecord(fields, {
    id: prev.id,
    source: prev.source === "seed" ? "seed-edited" : prev.source,
    createdAt: prev.createdAt,
    updatedAt: Date.now(),
  });
  saveWordDictState(state);
  return { ok: true, word: state.words[index] };
}

function deleteWord(state, id) {
  const before = state.words.length;
  state.words = state.words.filter((w) => w.id !== id);
  if (state.words.length === before) {
    return { ok: false, error: "항목을 찾을 수 없습니다." };
  }
  saveWordDictState(state);
  return { ok: true };
}

function filterWords(words, options) {
  const q = (options.query || "").trim().toLowerCase();
  const formatYn = options.formatYn || "all";
  const govYn = options.govYn || "all";
  const domain = (options.domain || "").trim();

  return words.filter((w) => {
    if (formatYn !== "all" && w.formatWordYn !== formatYn) return false;
    if (govYn !== "all" && w.govReflectYn !== govYn) return false;
    if (domain && w.domainClass !== domain) return false;
    if (!q) return true;
    const haystack = [
      w.wordName,
      w.engAbbr,
      w.engName,
      w.description,
      w.remark,
      w.domainClass,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

function getWordDictStats(words) {
  const total = words.length;
  const formatCount = words.filter((w) => w.formatWordYn === "Y").length;
  const govCount = words.filter((w) => w.govReflectYn === "Y").length;
  const userAdded = words.filter((w) => w.source === "user").length;
  return { total, formatCount, govCount, userAdded };
}

function getDomainOptions(words) {
  const set = new Set();
  words.forEach((w) => {
    if (w.domainClass) set.add(w.domainClass);
  });
  return [...set].sort((a, b) => a.localeCompare(b, "ko"));
}

function paginate(items, page, pageSize) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    totalPages,
    total,
    pageSize,
  };
}

function exportWordDictJson(state) {
  const payload = {
    exportedAt: new Date().toISOString(),
    seedVersion: state.seedVersion,
    words: state.words,
  };
  return JSON.stringify(payload, null, 2);
}
