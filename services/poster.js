function fallback() {
  return {
    title: '',
    date: '',
    location: '',
    note: 'Poster details could not be analyzed. Enter the event details manually.',
  };
}

async function analyzePoster({
  posterImage,
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.MODEL_NAME || 'gemini-2.5-flash',
  fetchImpl = globalThis.fetch,
  timeoutMs = 15000,
} = {}) {
  if (!apiKey) {
    return fallback();
  }
  if (!posterImage || typeof fetchImpl !== 'function') {
    return fallback();
  }

  try {
    const response = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: 'Extract event title, date, and location as JSON.' },
              { inlineData: posterImage },
            ],
          }],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      }
    );
    if (!response.ok) {
      return fallback();
    }

    const payload = await response.json();
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      return fallback();
    }

    const parsed = JSON.parse(match[0]);
    return {
      title: typeof parsed.title === 'string' ? parsed.title : '',
      date: typeof parsed.date === 'string' ? parsed.date : '',
      location: typeof parsed.location === 'string' ? parsed.location : '',
      note: '',
    };
  } catch (_error) {
    return fallback();
  }
}

module.exports = { analyzePoster, fallback };
