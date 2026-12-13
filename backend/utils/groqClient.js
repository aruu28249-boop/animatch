// backend/utils/groqClient.js
// Shared Groq Chat Completions helper with timeout and model failover

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODELS = ['groq/compound-mini', 'groq/compound'];

export async function callGroqJSON({
  apiKey,
  prompt,
  models = DEFAULT_MODELS,
  temperature = 0.1,
  maxTokens = 1500,
  timeoutMs = 15000,
  fetchImpl = globalThis.fetch,
}) {
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
        }),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        console.error(`Groq API error with model ${model} (${response.status}):`, errText);
        continue;
      }

      const data = await response.json();
      const rawText = data?.choices?.[0]?.message?.content || '';
      const cleaned = rawText.replace(/```json|```/g, '').trim();

      try {
        const parsed = JSON.parse(cleaned);
        return { parsed, model };
      } catch {
        console.error(`Failed to parse AI JSON for model ${model}:`, cleaned.slice(0, 200));
      }
    } catch (err) {
      clearTimeout(timer);
      console.error(`Groq call error for model ${model}:`, err?.message || err);
    }
  }

  return null;
}
