// API Client - replaces Supabase Edge Functions with Vercel Serverless Functions

export async function invokeFunction(functionName: string, body: Record<string, unknown>) {
  const response = await fetch(`/api/${functionName}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `API error: ${response.status}`);
  }

  if (data.error) {
    throw new Error(data.error);
  }

  return data;
}
