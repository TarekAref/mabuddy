const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "granite4";

// UNTESTED — IBM Cloud account pending
let watsonxToken: string | null = null;
let watsonxTokenExpiry = 0;

async function getWatsonxToken(): Promise<string> {
  if (watsonxToken && Date.now() / 1000 < watsonxTokenExpiry - 60) {
    return watsonxToken;
  }
  const res = await fetch("https://iam.cloud.ibm.com/identity/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ibm:params:oauth:grant-type:apikey",
      apikey: process.env.WATSONX_API_KEY ?? "",
    }),
  });
  if (!res.ok) throw new Error("Failed to fetch watsonx IAM token");
  const data = await res.json();
  watsonxToken = data.access_token as string;
  watsonxTokenExpiry = data.expiration as number;
  return watsonxToken;
}

export async function askGranite(prompt: string): Promise<string> {
  const messages = [{ role: "user", content: prompt }];
  const provider = process.env.AI_PROVIDER ?? "ollama";

  if (provider === "ollama") {
    let res: Response;
    try {
      res = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: OLLAMA_MODEL, messages, stream: false }),
      });
    } catch {
      throw new Error("Can't reach Ollama — is it running?");
    }
    if (!res.ok) {
      throw new Error(`Ollama returned ${res.status}: ${await res.text()}`);
    }
    const json = await res.json();
    return json.message.content as string;
  }

  if (provider === "watsonx") {
    // UNTESTED
    const token = await getWatsonxToken();
    const watsonxUrl = process.env.WATSONX_URL ?? "";
    const res = await fetch(
      `${watsonxUrl}/ml/v1/text/chat?version=2024-05-01`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          model_id: process.env.WATSONX_MODEL_ID,
          project_id: process.env.WATSONX_PROJECT_ID,
          messages,
        }),
      }
    );
    if (!res.ok) {
      throw new Error(`watsonx returned ${res.status}: ${await res.text()}`);
    }
    const json = await res.json();
    return json.choices[0].message.content as string;
  }

  throw new Error(`Unknown AI_PROVIDER: ${provider}`);
}
