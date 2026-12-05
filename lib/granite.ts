const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "granite4";

// UNTESTED — IBM Cloud account pending
let watsonxToken: string | null = null;
let watsonxTokenExpiry = 0;

async function getWatsonxToken(): Promise<string> {
  if (watsonxToken && Date.now() / 1000 < watsonxTokenExpiry - 60) {
    return watsonxToken;
  }
  if (!process.env.WATSONX_API_KEY) {
    throw new Error("WATSONX_API_KEY is not set");
  }
  const res = await fetch("https://iam.cloud.ibm.com/identity/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ibm:params:oauth:grant-type:apikey",
      apikey: process.env.WATSONX_API_KEY,
    }),
  });
  if (!res.ok) throw new Error("Failed to fetch watsonx IAM token");
  const data = await res.json();
  watsonxToken = data.access_token as string;
  watsonxTokenExpiry = data.expiration as number;
  return watsonxToken;
}

export interface GraniteOptions {
  /** Optional system message prepended before the user prompt. */
  system?: string;
  /**
   * JSON Schema object for the expected response.
   * Ollama: passed as `format`. watsonx: appended to system message as instruction.
   */
  jsonSchema?: object;
}

export async function askGranite(
  prompt: string,
  options?: GraniteOptions
): Promise<string> {
  const provider = process.env.AI_PROVIDER ?? "ollama";

  const messages: { role: string; content: string }[] = [];
  if (options?.system) {
    messages.push({ role: "system", content: options.system });
  }
  messages.push({ role: "user", content: prompt });

  if (provider === "ollama") {
    let res: Response;
    try {
      const body: Record<string, unknown> = {
        model: OLLAMA_MODEL,
        messages,
        stream: true,
        keep_alive: "30m",
        options: { temperature: 0, seed: 42 },
      };
      if (options?.jsonSchema) {
        body.format = options.jsonSchema;
      }
      res = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("ECONNREFUSED") || msg.includes("fetch failed") || msg.includes("ENOENT")) {
        throw new Error("Can't reach Ollama — is it running?");
      }
      if (msg.includes("timed out") || msg.includes("timeout") || msg.includes("UND_ERR_CONNECT_TIMEOUT")) {
        throw new Error("Granite took too long — please try again.");
      }
      throw new Error(`Can't reach Ollama — is it running? (${msg})`);
    }
    if (!res.ok) {
      throw new Error(`Ollama returned ${res.status}: ${await res.text()}`);
    }
    if (!res.body) {
      throw new Error("Ollama reply had no body");
    }
    // Read the NDJSON stream, accumulating message.content until done is true
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let content = "";
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        let chunk: Record<string, unknown>;
        try {
          chunk = JSON.parse(trimmed);
        } catch {
          continue;
        }
        const msg = chunk.message as { content?: string } | undefined;
        if (msg?.content) {
          content += msg.content;
        }
        if (chunk.done === true) {
          return content;
        }
      }
    }
    if (!content) {
      throw new Error("Ollama reply had no message.content");
    }
    return content;
  }

  if (provider === "watsonx") {
    // UNTESTED
    const token = await getWatsonxToken();
    const watsonxUrl = process.env.WATSONX_URL ?? "";

    // Inject JSON schema instruction into system message for watsonx
    if (options?.jsonSchema) {
      const schemaInstruction = `Respond with a JSON array matching this schema:\n${JSON.stringify(options.jsonSchema, null, 2)}`;
      const sysMsg = messages.find((m) => m.role === "system");
      if (sysMsg) {
        sysMsg.content = `${sysMsg.content}\n\n${schemaInstruction}`;
      } else {
        messages.unshift({ role: "system", content: schemaInstruction });
      }
    }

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
          // UNTESTED
          parameters: { decoding_method: "greedy" },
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
