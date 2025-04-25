async function handler({ message }) {
  const options = {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PERPLEXITY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "sonar-pro",
      messages: [
        {
          role: "system",
          content:
            "You are an AI assistant that provides helpful, accurate, and relevant responses to your questions",
        },
        {
          role: "user",
          content: message || "How many stars are there in our galaxy?",
        },
      ],
      max_tokens: 123,
      temperature: 0.2,
      top_p: 0.9,
      stream: false,
      presence_penalty: 0,
      frequency_penalty: 1,
    }),
  };

  try {
    const response = await fetch(
      "https://api.perplexity.ai/chat/completions",
      options
    );

    if (!response.ok) {
      throw new Error(`API call failed with status: ${response.status}`);
    }

    const data = await response.json();
    return { response: data };
  } catch (error) {
    return {
      error: "Failed to get response from Perplexity AI",
      details: error.message,
    };
  }
}
export async function POST(request) {
  return handler(await request.json());
}