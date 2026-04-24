const DEFAULT_MODEL = 'qwen-plus';
const API_ENDPOINT = '/api/bailian/chat';

export function imageBlock(base64, mimeType) {
  return {
    type: 'image_url',
    image_url: {
      url: `data:${mimeType};base64,${base64}`
    }
  };
}

export function textBlock(text) {
  return {
    type: 'text',
    text
  };
}

export function buildChatPayload({
  system,
  userContent,
  maxTokens = 1200,
  model = DEFAULT_MODEL
}) {
  return {
    model,
    max_tokens: maxTokens,
    messages: [
      {
        role: 'system',
        content: system
      },
      {
        role: 'user',
        content: userContent
      }
    ]
  };
}

export async function askBailian({
  system,
  userContent,
  maxTokens = 1200,
  model = DEFAULT_MODEL,
  fetchImpl = fetch
}) {
  const response = await fetchImpl(API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(buildChatPayload({ system, userContent, maxTokens, model }))
  });

  const data = await response.json();
  if (!response.ok || data.error) {
    const message = data?.error?.message || data?.error || 'AI service request failed.';
    throw new Error(message);
  }

  return data?.choices?.[0]?.message?.content || '';
}

export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
