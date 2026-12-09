const CLARIFICATION_ANSWER =
  /\bcould you (?:please )?(?:let me know|tell me|specify|clarify)\b|\bpreferred (?:programming )?language\b|\bwhich problem would you like to solve\b/i;

function requestIntents(question) {
  const text = String(question || "").toLowerCase();
  const intents = new Set();

  if (/\b(?:code|coding|program|programming|implement(?:ation)?|function|snippet)\b/.test(text)) {
    intents.add("code");
  }
  if (/\b(?:demo|example|sample)\b/.test(text)) {
    intents.add("example");
  }
  if (/\b(?:meaning|define|definition|explain|explanation|describe|concept|what is|how does|how do)\b/.test(text)) {
    intents.add("explanation");
  }

  return intents;
}

export function isReusableCacheAnswer(answer) {
  return (
    typeof answer === "string" &&
    answer.trim().length > 0 &&
    !CLARIFICATION_ANSWER.test(answer)
  );
}

function hasCompatibleIntent(question, candidateQuestion) {
  const requested = requestIntents(question);
  const cached = requestIntents(candidateQuestion);

  if (requested.size === 0 || cached.size === 0) return true;

  return [...requested].some((intent) => cached.has(intent));
}

export function selectCacheCandidate(candidates, threshold, question = "") {
  if (!candidates || candidates.length === 0) return null;

  const eligible = candidates.filter(
    (candidate) =>
      isReusableCacheAnswer(candidate.answer) &&
      hasCompatibleIntent(question, candidate.question),
  );
  if (eligible.length === 0) return null;

  const bestCandidate = eligible.reduce((best, current) =>
    Number(current.similarity) > Number(best.similarity) ? current : best,
  );
  return Number(bestCandidate.similarity) >= threshold ? bestCandidate : null;
}
