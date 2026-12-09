const CONTEXT_REFERENCE =
  /\b(?:it|its|they|them|their|this|that|these|those|one|ones|former|latter|above|previous|earlier|same|your answer|what you said|you mentioned|last response)\b/i;

const SHORT_FOLLOW_UP =
  /^(?:(?:and|also|then|okay|ok|now|please|just)\s+)*(?:why|how|what|when|where|which)\s*[?.!]*$/i;

const FOLLOW_UP_PHRASE =
  /^(?:(?:and|also|then|okay|ok|now|please|just)\s+)*(?:what|how)\s+about\b|^(?:can|could|would)\s+you\s+(?:elaborate|expand|clarify|explain\s+more)\b|\b(?:give|show|provide)\s+(?:me\s+)?(?:an?\s+)?example\b/i;

const PROGRAMMING_LANGUAGE_ONLY =
  /^(?:(?:in|using|with)\s+)?(?:c\+\+|c#|c|python|java|javascript|typescript|go|golang|rust|ruby|php|kotlin|swift|r|sql)(?:\s+(?:please|only|version|code|implementation))?[.!?]*$/i;

const VAGUE_CONTINUATION =
  /^(?:(?:okay|ok|now|please|just|also)\s+)*(?:(?:give|show|write|make|do|send|provide)\s+(?:me\s+)?(?:(?:a|an|the)\s+)?(?:demo|example|code|solution|implementation|version|one|it|that|this)?|(?:demo|example|code|solution|implementation|continue|more|shorter|simpler))(?:\s+(?:please|only))?[.!?]*$/i;

const SUBJECTLESS_DEMO =
  /^(?:(?:okay|ok|now|please|just|also)\s+)*(?:give|show|write|send|provide)\s+(?:me\s+)?(?:(?:a|an|the)\s+)?(?:demo|example|sample|code)(?:\s+code)?(?:\s+for explanation)?[.!?]*$/i;

export function isContextDependentQuestion(question, conversationHistory = []) {
  if (!Array.isArray(conversationHistory) || conversationHistory.length === 0) {
    return false;
  }

  const normalized = String(question || "").trim().replace(/\s+/g, " ");
  if (!normalized) return false;

  return (
    CONTEXT_REFERENCE.test(normalized) ||
    SHORT_FOLLOW_UP.test(normalized) ||
    FOLLOW_UP_PHRASE.test(normalized) ||
    PROGRAMMING_LANGUAGE_ONLY.test(normalized) ||
    VAGUE_CONTINUATION.test(normalized) ||
    SUBJECTLESS_DEMO.test(normalized)
  );
}
