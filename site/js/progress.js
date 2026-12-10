const KEY = "fde-academy-v1";

function empty() {
  return { quizzes: {}, labs: {}, sims: {}, read: {}, checks: {}, drills: {} };
}

export function loadProgress() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "null");
    return parsed && typeof parsed === "object" ? { ...empty(), ...parsed } : empty();
  } catch {
    return empty();
  }
}

export function saveProgress(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function markRead(state, id) {
  state.read[id] = true;
  saveProgress(state);
}

export function recordQuiz(state, moduleId, index, choice) {
  state.quizzes[moduleId] = state.quizzes[moduleId] || {};
  state.quizzes[moduleId][index] = choice;
  saveProgress(state);
}

export function quizSummary(state, module) {
  const answers = state.quizzes[module.id] || {};
  const total = module.quiz.length;
  let correct = 0;
  let answered = 0;
  module.quiz.forEach((q, i) => {
    if (answers[i] === undefined) return;
    answered += 1;
    if (Number(answers[i]) === q.answer) correct += 1;
  });
  return { correct, answered, total, done: answered === total };
}

export function markLab(state, id) {
  state.labs[id] = true;
  saveProgress(state);
}

export function recordSim(state, id, score, max) {
  const prev = state.sims[id];
  if (!prev || score > prev.score) state.sims[id] = { score, max, done: true };
  saveProgress(state);
}

export function toggleCheck(state, id, on) {
  state.checks[id] = on;
  saveProgress(state);
}

export function saveDrill(state, id, text, revealed) {
  state.drills = state.drills || {};
  const prev = state.drills[id] || {};
  state.drills[id] = { text, revealed: Boolean(revealed || prev.revealed) };
  saveProgress(state);
}

export function resetProgress() {
  localStorage.removeItem(KEY);
}
