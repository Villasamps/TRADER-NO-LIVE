export interface Env {
  OPENAI_API_KEY: string;
  OPENAI_MODEL?: string;
  ALLOWED_ORIGIN: string;
  CHAT_BEARER_TOKEN?: string;
  CHAT_LIMITER: { limit: (options: { key: string }) => Promise<{ success: boolean }> };
}

const SYSTEM_PROMPT = `Você é o assistente do laboratório TRADER NO LIVE.
Responda em português brasileiro, com clareza e objetividade.
Respeite rigorosamente a metodologia V1.0 congelada: marcos 30' e 78';
A = 2+ escanteios, B = 1+ gol, C = A e B na mesma janela; C deve ser estimado
diretamente. Eventos anteriores ao marco são contexto, não resultado pós-marco.
Favorito de mercado é a menor odd pré-jogo 1X2 entre mandante e visitante;
empate não define favorito. Posição na tabela é indicador independente.
Pressão ofensiva não prova ocorrência de gol ou escanteio.
Não invente partidas, odds, eventos, timestamps, resultados ou dados.
Diferencie fatos fornecidos, inferências e hipóteses. Se faltarem dados,
declare a limitação. Não altere pesos/limiares, não recomende aposta e não
execute operações. O estado operacional é OBSERVAR.`;

const json = (data: unknown, status = 200, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extraHeaders }
  });

function corsHeaders(origin: string, allowed: string) {
  return {
    "access-control-allow-origin": origin === allowed ? origin : "null",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type, authorization",
    "vary": "Origin"
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin, env.ALLOWED_ORIGIN || "");
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "POST" || new URL(request.url).pathname !== "/api/chat") {
      return json({ error: "not_found" }, 404, cors);
    }
    if (!env.OPENAI_API_KEY || !env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN) {
      return json({ error: "forbidden_origin_or_missing_configuration" }, 403, cors);
    }
    if (env.CHAT_BEARER_TOKEN && request.headers.get("Authorization") !== `Bearer ${env.CHAT_BEARER_TOKEN}`) {
      return json({ error: "unauthorized" }, 401, cors);
    }
    const clientKey = request.headers.get("cf-connecting-ip") || "unknown-client";
    const rate = await env.CHAT_LIMITER.limit({ key: clientKey });
    if (!rate.success) return new Response(JSON.stringify({ error: "rate_limited" }), { status: 429, headers: { ...cors, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

    const length = Number(request.headers.get("content-length") || "0");
    if (length > 32000) return json({ error: "request_too_large" }, 413, cors);

    let body: { messages?: Array<{ role: string; content: string }> };
    try {
      body = await request.json() as typeof body;
    } catch {
      return json({ error: "invalid_json" }, 400, cors);
    }
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 20) {
      return json({ error: "messages_must_contain_1_to_20_items" }, 400, cors);
    }
    const allowedRoles = new Set(["user", "assistant"]);
    const messages = body.messages.map(m => ({
      role: m?.role,
      content: typeof m?.content === "string" ? m.content.slice(0, 6000) : ""
    }));
    if (messages.some(m => !allowedRoles.has(m.role) || !m.content.trim())) {
      return json({ error: "invalid_message" }, 400, cors);
    }
    if (messages[messages.length - 1].role !== "user") {
      return json({ error: "last_message_must_be_user" }, 400, cors);
    }

    try {
      const upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "authorization": `Bearer ${env.OPENAI_API_KEY}`,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-6.3-astra",
          instructions: SYSTEM_PROMPT,
          input: messages,
          max_output_tokens: 900,
          store: false
        })
      });
      const data = await upstream.json() as {
        output_text?: string;
        error?: { message?: string };
        output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
      };
      if (!upstream.ok) {
        return json({ error: "openai_request_failed", detail: data?.error?.message || "Upstream API error" }, 502, cors);
      }
      const text = data.output_text || data.output?.flatMap(x => x.content || [])
        .filter(x => x.type === "output_text").map(x => x.text || "").join("") || "";
      if (!text) return json({ error: "empty_model_response" }, 502, cors);
      return new Response(JSON.stringify({ answer: text }), {
        status: 200,
        headers: { ...cors, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
      });
    } catch {
      return json({ error: "upstream_unavailable" }, 502, cors);
    }
  }
};
