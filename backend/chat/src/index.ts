export interface Env {
  OPENAI_API_KEY: string;
  OPENAI_MODEL?: string;
  ALLOWED_ORIGIN: string;
  CHAT_BEARER_TOKEN?: string;
  CHAT_LIMITER: { limit: (options: { key: string }) => Promise<{ success: boolean }> };
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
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

async function cloudinarySignature(params: Record<string, string>, apiSecret: string): Promise<string> {
  const canonical = Object.keys(params).sort().map(key => key + "=" + params[key]).join("&") + apiSecret;
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, "0")).join("");
}

async function uploadMatchPrints(request: Request, env: Env, cors: Record<string, string>): Promise<Response> {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    return json({ error: "cloudinary_not_configured", message: "Credenciais do Cloudinary ainda não foram configuradas no Worker." }, 503, cors);
  }
  const declaredLength = Number(request.headers.get("content-length") || "0");
  if (declaredLength > 26 * 1024 * 1024) return json({ error: "request_too_large", maxTotalBytes: 25 * 1024 * 1024 }, 413, cors);

  let form: FormData;
  try { form = await request.formData(); }
  catch { return json({ error: "invalid_multipart_form" }, 400, cors); }

  const files = form.getAll("prints").filter((entry): entry is File => entry instanceof File);
  if (files.length < 1 || files.length > 8) return json({ error: "select_between_1_and_8_images", maxFiles: 8 }, 400, cors);
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  if (totalBytes > 25 * 1024 * 1024) return json({ error: "request_too_large", maxTotalBytes: 25 * 1024 * 1024 }, 413, cors);

  const uploaded: Array<{ id: string; fileName: string; size: number; status: string }> = [];
  for (const file of files) {
    if (file.size < 1 || file.size > 8 * 1024 * 1024) return json({ error: "each_image_must_be_under_8mb", fileName: file.name }, 413, cors);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const detected = extensionFor(bytes);
    if (!detected) return json({ error: "unsupported_or_invalid_image", fileName: file.name, accepted: ["PNG", "JPEG", "WebP"] }, 415, cors);

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const publicId = "tnl_match_prints/" + crypto.randomUUID();
    const signatureParams = { folder: "tnl_match_prints", public_id: publicId.split("/").pop()!, timestamp, type: "authenticated" };
    const signature = await cloudinarySignature(signatureParams, env.CLOUDINARY_API_SECRET);
    const cloudForm = new FormData();
    cloudForm.set("file", new Blob([bytes], { type: detected.type }), file.name.slice(0, 180));
    cloudForm.set("api_key", env.CLOUDINARY_API_KEY);
    cloudForm.set("timestamp", timestamp);
    cloudForm.set("folder", signatureParams.folder);
    cloudForm.set("public_id", signatureParams.public_id);
    cloudForm.set("type", "authenticated");
    cloudForm.set("signature", signature);

    const cloudResponse = await fetch("https://api.cloudinary.com/v1_1/" + encodeURIComponent(env.CLOUDINARY_CLOUD_NAME) + "/image/upload", { method: "POST", body: cloudForm });
    const cloudData = await cloudResponse.json() as { public_id?: string; asset_id?: string; error?: { message?: string } };
    if (!cloudResponse.ok || !cloudData.public_id) {
      return json({ error: "cloudinary_upload_failed", detail: cloudData.error?.message || "O provedor recusou o arquivo." }, 502, cors);
    }
    uploaded.push({ id: cloudData.asset_id || cloudData.public_id, fileName: file.name.slice(0, 180), size: file.size, status: "received_pending_ocr" });
  }
  return json({ ok: true, count: uploaded.length, totalBytes, items: uploaded, message: "Imagens recebidas no Cloudinary em modo autenticado. OCR e identificação das partidas ainda não estão ativados." }, 201, cors);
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
    const clientKey = request.headers.get("cf-connecting-ip") || "unknown-client";
    if (pathname === "/api/analyze-prints") {
      if (!env.OPENAI_API_KEY) return json({ error: "vision_not_configured", message: "A chave de IA ainda não foi configurada no Worker." }, 503, cors);
      const rate = await env.CHAT_LIMITER.limit({ key: `vision:${clientKey}` });
      if (!rate.success) return json({ error: "rate_limited" }, 429, cors);
      let form: FormData;
      try { form = await request.formData(); } catch { return json({ error: "invalid_multipart_form" }, 400, cors); }
      const files = form.getAll("prints").filter((entry): entry is File => entry instanceof File);
      if (files.length < 1 || files.length > 8) return json({ error: "select_between_1_and_8_images" }, 400, cors);
      const note = String(form.get("note") || "").slice(0, 1000);
      const content: Array<Record<string, unknown>> = [{ type: "input_text", text: "Leia as imagens de estatísticas de uma partida de futebol. Extraia somente dados claramente visíveis: competição, equipes, minuto, placar, chutes totais, chutes no alvo, escanteios, faltas, cartões, posse e outros campos visíveis. Responda em português, em JSON válido com as chaves match, minute, score, teams, statistics, unclear_fields, confidence, notes. Para qualquer dado ausente ou ilegível use null e liste em unclear_fields. Não deduza valores, não invente eventos nem timestamps. Não calcule probabilidades nem recomende apostas. Observação opcional do usuário: " + note }];
      for (const file of files) {
        if (file.size < 1 || file.size > 8 * 1024 * 1024) return json({ error: "each_image_must_be_under_8mb" }, 413, cors);
        const bytes = new Uint8Array(await file.arrayBuffer());
        const detected = extensionFor(bytes);
        if (!detected) return json({ error: "unsupported_or_invalid_image", accepted: ["PNG", "JPEG", "WebP"] }, 415, cors);
        let binary = "";
        for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        const dataUrl = "data:" + detected.type + ";base64," + btoa(binary);
        content.push({ type: "input_image", image_url: dataUrl, detail: "high" });
      }
      try {
        const upstream = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: { authorization: `Bearer ${env.OPENAI_API_KEY}`, "content-type": "application/json" },
          body: JSON.stringify({ model: env.OPENAI_MODEL || "gpt-6.3-astra", instructions: SYSTEM_PROMPT, input: [{ role: "user", content }], max_output_tokens: 1400, store: false })
        });
        const data = await upstream.json() as { output_text?: string; error?: { message?: string }; output?: Array<{ content?: Array<{ type?: string; text?: string }> }> };
        if (!upstream.ok) return json({ error: "openai_request_failed", detail: data?.error?.message || "Upstream API error" }, 502, cors);
        const answer = data.output_text || data.output?.flatMap(x => x.content || []).filter(x => x.type === "output_text").map(x => x.text || "").join("") || "";
        if (!answer) return json({ error: "empty_model_response" }, 502, cors);
        return json({ ok: true, extracted: answer, status: "needs_human_review" }, 200, cors);
      } catch { return json({ error: "vision_upstream_unavailable" }, 502, cors); }
    }

    if (pathname === "/api/match-prints") {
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
