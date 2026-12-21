export interface Env {
  OPENAI_API_KEY: string;
  OPENAI_MODEL?: string;
  ALLOWED_ORIGIN: string;
  CHAT_BEARER_TOKEN?: string;
  CHAT_LIMITER: { limit: (options: { key: string }) => Promise<{ success: boolean }> };
  MATCH_PRINTS_BUCKET: R2Bucket;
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

function extensionFor(bytes: Uint8Array): { ext: string; type: string } | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { ext: "png", type: "image/png" };
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

async function uploadMatchPrints(request: Request, env: Env, cors: Record<string, string>): Promise<Response> {
  if (!env.MATCH_PRINTS_BUCKET) return json({ error: "upload_storage_not_configured" }, 503, cors);
  const declaredLength = Number(request.headers.get("content-length") || "0");
  if (declaredLength > 26 * 1024 * 1024) return json({ error: "request_too_large", maxTotalBytes: 25 * 1024 * 1024 }, 413, cors);

  let form: FormData;
  try { form = await request.formData(); }
  catch { return json({ error: "invalid_multipart_form" }, 400, cors); }

  const files = form.getAll("prints").filter((entry): entry is File => entry instanceof File);
  if (files.length < 1 || files.length > 8) return json({ error: "select_between_1_and_8_images", maxFiles: 8 }, 400, cors);

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  if (totalBytes > 25 * 1024 * 1024) return json({ error: "request_too_large", maxTotalBytes: 25 * 1024 * 1024 }, 413, cors);

  const uploaded: Array<{ id: string; fileName: string; size: number; contentType: string; status: string }> = [];
  for (const file of files) {
    if (file.size < 1 || file.size > 8 * 1024 * 1024) return json({ error: "each_image_must_be_under_8mb", fileName: file.name }, 413, cors);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const detected = extensionFor(bytes);
    if (!detected) return json({ error: "unsupported_or_invalid_image", fileName: file.name, accepted: ["PNG", "JPEG", "WebP"] }, 415, cors);
    const id = crypto.randomUUID();
    const now = new Date();
    const key = `match-prints/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${id}.${detected.ext}`;
    await env.MATCH_PRINTS_BUCKET.put(key, bytes, {
      httpMetadata: { contentType: detected.type, cacheControl: "private, no-store" },
      customMetadata: {
        uploadId: id,
        originalName: file.name.slice(0, 180),
        uploadedAt: now.toISOString(),
        processingStatus: "pending_ocr"
      }
    });
    uploaded.push({ id, fileName: file.name.slice(0, 180), size: file.size, contentType: detected.type, status: "received_pending_ocr" });
  }
  return json({ ok: true, count: uploaded.length, totalBytes, items: uploaded, message: "Imagens recebidas e armazenadas. A leitura OCR e a identificação das partidas ainda não estão ativadas." }, 201, cors);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "";
    const cors = corsHeaders(origin, allowedOrigin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (origin !== allowedOrigin || !allowedOrigin) return json({ error: "forbidden_origin" }, 403, cors);
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, cors);

    const pathname = new URL(request.url).pathname;
    if (pathname === "/api/match-prints") {
      const clientKey = request.headers.get("cf-connecting-ip") || "unknown-client";
      const rate = await env.CHAT_LIMITER.limit({ key: `upload:${clientKey}` });
      if (!rate.success) return json({ error: "rate_limited" }, 429, cors);
      try { return await uploadMatchPrints(request, env, cors); }
      catch { return json({ error: "upload_failed" }, 500, cors); }
    }

    if (pathname !== "/api/chat") return json({ error: "not_found" }, 404, cors);
    if (!env.OPENAI_API_KEY) return json({ error: "chat_not_configured" }, 503, cors);
    if (env.CHAT_BEARER_TOKEN && request.headers.get("Authorization") !== `Bearer ${env.CHAT_BEARER_TOKEN}`) {
      return json({ error: "unauthorized" }, 401, cors);
    }
    const clientKey = request.headers.get("cf-connecting-ip") || "unknown-client";
    const rate = await env.CHAT_LIMITER.limit({ key: `chat:${clientKey}` });
    if (!rate.success) return json({ error: "rate_limited" }, 429, cors);
    const length = Number(request.headers.get("content-length") || "0");
    if (length > 32000) return json({ error: "request_too_large" }, 413, cors);

    let body: { messages?: Array<{ role: string; content: string }> };
    try { body = await request.json() as typeof body; }
    catch { return json({ error: "invalid_json" }, 400, cors); }
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 20) return json({ error: "messages_must_contain_1_to_20_items" }, 400, cors);
    const allowedRoles = new Set(["user", "assistant"]);
    const messages = body.messages.map(m => ({ role: m?.role, content: typeof m?.content === "string" ? m.content.slice(0, 6000) : "" }));
    if (messages.some(m => !allowedRoles.has(m.role) || !m.content.trim())) return json({ error: "invalid_message" }, 400, cors);
    if (messages[messages.length - 1].role !== "user") return json({ error: "last_message_must_be_user" }, 400, cors);

    try {
      const upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { authorization: `Bearer ${env.OPENAI_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ model: env.OPENAI_MODEL || "gpt-6.3-astra", instructions: SYSTEM_PROMPT, input: messages, max_output_tokens: 900, store: false })
      });
      const data = await upstream.json() as { output_text?: string; error?: { message?: string }; output?: Array<{ content?: Array<{ type?: string; text?: string }> }> };
      if (!upstream.ok) return json({ error: "openai_request_failed", detail: data?.error?.message || "Upstream API error" }, 502, cors);
      const answer = data.output_text || data.output?.flatMap(x => x.content || []).filter(x => x.type === "output_text").map(x => x.text || "").join("") || "";
      if (!answer) return json({ error: "empty_model_response" }, 502, cors);
      return json({ answer }, 200, cors);
    } catch { return json({ error: "upstream_unavailable" }, 502, cors); }
  }
};
