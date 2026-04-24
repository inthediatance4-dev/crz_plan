function extractJsonCandidate(rawText) {
  const fencedMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }

  const firstBrace = rawText.indexOf('{');
  const lastBrace = rawText.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return rawText.slice(firstBrace, lastBrace + 1);
  }

  return rawText.trim();
}

export function safeParseJson(rawText, fallbackShape) {
  try {
    const parsed = JSON.parse(extractJsonCandidate(rawText));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { ...fallbackShape, ...parsed };
    }
  } catch (error) {
    return {
      ...fallbackShape,
      _raw: rawText,
      _error: error.message
    };
  }

  return { ...fallbackShape, _raw: rawText };
}
