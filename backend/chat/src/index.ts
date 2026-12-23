export interface Env {
  AI: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> };
  ALLOWED_ORIGIN: string;
  CHAT_BEARER_TOKEN?: string;
  CHAT_LIMITER: { limit: (options: { key: string }) => Promise<{ success: boolean }> };
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
}

const AI_MODEL = "@cf/google/gemma-4-26b-a4b-it";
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
declare a limitação. Não altere pesos/limiares e não execute operações.
O estado operacional é OBSERVAR.
Quando a conversa trouxer um RELATÓRIO DO PRINT, explique os números e a sugestão
que ele contém. A sugestão vem de regras experimentais do painel, com acerto ainda
não medido: não crie outra entrada, não estime porcentagem de acerto e não a
apresente como certeza. Se pedirem entrada sem relatório, peça um print com placar,
minuto e estatísticas. Em conversa, use frases curtas e texto comum: nada de JSON,
código, tabelas ou marcação.`;

const MATCH_PROMPT = `Leia os prints de estatísticas de uma partida de futebol. Todos são da mesma partida.
Responda somente com um objeto JSON válido, exatamente neste formato:
{"image_type":"match_stats","competition":null,"home_team":null,"away_team":null,"minute":null,"home_goals":null,"away_goals":null,
"stats":{"attacks":{"home":null,"away":null},"dangerous_attacks":{"home":null,"away":null},"possession":{"home":null,"away":null},
"shots_total":{"home":null,"away":null},"shots_on_target":{"home":null,"away":null},"shots_off_target":{"home":null,"away":null},
"corners":{"home":null,"away":null},"yellow_cards":{"home":null,"away":null},"red_cards":{"home":null,"away":null},"xg":{"home":null,"away":null}},
"other_stats":[{"name":"","home":null,"away":null}],"unclear":[]}
Regras de leitura:
- home é a equipe da esquerda e away a da direita. Números sem unidade.
- "Chutes ao gol" ou "no alvo" é shots_on_target. "Remates fora do alvo/bloqueados" é shots_off_target. "Ataque perigoso" é dangerous_attacks.
- Escanteios e cartões podem aparecer só como ícones: bandeirinha de canto é corners, cartão amarelo é yellow_cards e cartão vermelho é red_cards. Leia o número logo abaixo de cada ícone. No lado direito a ordem dos ícones costuma ser espelhada; siga o ícone, não a posição.
- minute e gols só valem se o relógio e o placar estiverem escritos no print. Não deduza o minuto pelo gráfico nem os gols pelos ícones da linha do tempo. No intervalo, use "HT" em minute. Se o print disser que a partida terminou no tempo normal, use "FT"; se houve prorrogação ou pênaltis, use "AET".
- Dado ausente ou ilegível fica null. Liste em unclear, em português, somente o que aparece no print mas não dá para ler com segurança.
- Se a imagem for uma lista com vários jogos, use "match_list" em image_type. Se não for futebol, use "other".
Não calcule probabilidades e não sugira entradas. `;

const json = (data: unknown, status = 200, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-tnl-worker": "trader-no-live", ...extraHeaders }
  });

function corsHeaders(origin: string, allowed: string) {
  return {
    "access-control-allow-origin": origin === allowed ? origin : "null",
    "access-control-allow-methods": "GET, POST, OPTIONS",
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

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

async function callAI(env: Env, messages: Array<Record<string, unknown>>, maxTokens: number): Promise<{ ok: boolean; answer?: string; detail?: string }> {
  try {
    const raw = await env.AI.run(AI_MODEL, {
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      max_completion_tokens: maxTokens,
      temperature: 0.2,
      chat_template_kwargs: { enable_thinking: false }
    }) as {
      choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
      response?: string;
      error?: { message?: string };
    };
    const content = raw?.choices?.[0]?.message?.content;
    const answer = (typeof content === "string" ? content :
      Array.isArray(content) ? content.map(part => part.text || "").join("") : raw?.response || "").trim();
    if (answer) return { ok: true, answer };
    return { ok: false, detail: raw?.error?.message || "Workers AI não retornou texto." };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Falha ao chamar Workers AI.";
    return { ok: false, detail: detail.slice(0, 500) };
  }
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
  try { form = await request.formData(); } catch { return json({ error: "invalid_multipart_form" }, 400, cors); }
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
    if (!cloudResponse.ok || !cloudData.public_id) return json({ error: "cloudinary_upload_failed", detail: cloudData.error?.message || "O provedor recusou o arquivo." }, 502, cors);
    uploaded.push({ id: cloudData.asset_id || cloudData.public_id, fileName: file.name.slice(0, 180), size: file.size, status: "received_pending_ocr" });
  }
  return json({ ok: true, count: uploaded.length, totalBytes, items: uploaded, message: "Imagens recebidas no Cloudinary em modo autenticado. OCR e identificação das partidas ainda não estão ativados." }, 201, cors);
}

/* Compara hashes de tamanho fixo para não revelar o código pelo tempo de resposta. */
async function hasOperatorAccess(request: Request, secret: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [given, expected] = await Promise.all([request.headers.get("Authorization") || "", "Bearer " + secret]
    .map(async value => new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))));
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= given[i] ^ expected[i];
  return difference === 0;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = corsHeaders(request.headers.get("Origin") || "", env.ALLOWED_ORIGIN || "");
    try { return await handleRequest(request, env, cors); }
    catch (error) {
      console.error("unhandled_worker_error", error instanceof Error ? error.message : "unknown");
      return json({ error: "internal_error", detail: "Falha interna no serviço de leitura." }, 500, cors);
    }
  }
};

async function handleRequest(request: Request, env: Env, cors: Record<string, string>): Promise<Response> {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "";
    const pathname = new URL(request.url).pathname;
    if (request.method === "GET" && pathname === "/health") {
      return json({ ok: true, service: "trader-no-live", provider: "cloudflare-workers-ai", model: AI_MODEL, aiConfigured: Boolean(env.AI), accessCodeRequired: Boolean(env.CHAT_BEARER_TOKEN) }, 200, cors);
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (origin !== allowedOrigin || !allowedOrigin) return json({ error: "forbidden_origin" }, 403, cors);
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, cors);
    const clientKey = request.headers.get("cf-connecting-ip") || "unknown-client";

    if (env.CHAT_BEARER_TOKEN) {
      // O limite vem antes da comparação para conter tentativas de adivinhar o código.
      const attempts = await env.CHAT_LIMITER.limit({ key: `auth:${clientKey}` });
      if (!attempts.success) return json({ error: "rate_limited" }, 429, cors);
      if (!(await hasOperatorAccess(request, env.CHAT_BEARER_TOKEN))) return json({ error: "unauthorized" }, 401, cors);
    }

    if (pathname === "/api/identify-list" || pathname === "/api/analyze-prints") {
      const isList = pathname === "/api/identify-list";
      const rate = await env.CHAT_LIMITER.limit({ key: (isList ? "list-vision:" : "vision:") + clientKey });
      if (!rate.success) return json({ error: "rate_limited" }, 429, cors);
      let form: FormData;
      try { form = await request.formData(); } catch { return json({ error: "invalid_multipart_form" }, 400, cors); }
      const files = form.getAll("prints").filter((entry): entry is File => entry instanceof File);
      if (files.length < 1 || files.length > 8) return json({ error: "select_between_1_and_8_images" }, 400, cors);
      const note = String(form.get("note") || "").slice(0, 1000);
      const prompt = isList
        ? "Analise os prints de listas de jogos de futebol. Extraia apenas partidas legíveis e visíveis. Para cada partida, identifique competição/campeonato, equipe mandante, equipe visitante, data e horário exatamente como exibidos. Se algum campo não estiver visível, use null. Não complete nomes, datas ou horários por suposição. Remova duplicatas somente quando a mesma partida aparecer repetida nos prints. Responda em JSON válido com as chaves games (array de objetos com competition, home_team, away_team, date, time), unclear_fields (array), notes. Não consulte a internet, não adicione partidas e não inicie monitoramento. Todas as partidas extraídas são candidatas e exigem confirmação humana antes de qualquer monitoramento. "
        : MATCH_PROMPT;
      const contentParts: Array<Record<string, unknown>> = [{ type: "text", text: prompt + "Observação opcional do usuário: " + note }];
      let totalBytes = 0;
      for (const file of files) {
        if (file.size < 1 || file.size > 8 * 1024 * 1024) return json({ error: "each_image_must_be_under_8mb" }, 413, cors);
        totalBytes += file.size;
        if (totalBytes > 25 * 1024 * 1024) return json({ error: "request_too_large", maxTotalBytes: 25 * 1024 * 1024 }, 413, cors);
        const bytes = new Uint8Array(await file.arrayBuffer());
        const detected = extensionFor(bytes);
        if (!detected) return json({ error: "unsupported_or_invalid_image", accepted: ["PNG", "JPEG", "WebP"] }, 415, cors);
        const dataUrl = "data:" + detected.type + ";base64," + bytesToBase64(bytes);
        contentParts.push({ type: "image_url", image_url: { url: dataUrl, detail: "high" } });
      }
      const result = await callAI(env, [{ role: "user", content: contentParts }], isList ? 6000 : 2500);
      if (!result.ok) return json({ error: "workers_ai_request_failed", detail: result.detail }, 502, cors);
      return json({ ok: true, ...(isList ? { extracted: result.answer, status: "needs_human_confirmation" } : { extracted: result.answer, status: "needs_human_review" }) }, 200, cors);
    }

    if (pathname === "/api/match-prints") {
      const rate = await env.CHAT_LIMITER.limit({ key: `upload:${clientKey}` });
      if (!rate.success) return json({ error: "rate_limited" }, 429, cors);
      try { return await uploadMatchPrints(request, env, cors); }
      catch { return json({ error: "upload_failed" }, 500, cors); }
    }

    if (pathname !== "/api/chat") return json({ error: "not_found", path: pathname, method: request.method }, 404, cors);
    const rate = await env.CHAT_LIMITER.limit({ key: `chat:${clientKey}` });
    if (!rate.success) return json({ error: "rate_limited" }, 429, cors);
    const length = Number(request.headers.get("content-length") || "0");
    if (length > 32000) return json({ error: "request_too_large" }, 413, cors);
    let body: { messages?: Array<{ role: string; content: string }> };
    try { body = await request.json() as typeof body; } catch { return json({ error: "invalid_json" }, 400, cors); }
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 20) return json({ error: "messages_must_contain_1_to_20_items" }, 400, cors);
    const allowedRoles = new Set(["user", "assistant"]);
    const messages = body.messages.map(m => ({ role: m?.role, content: typeof m?.content === "string" ? m.content.slice(0, 6000) : "" }));
    if (messages.some(m => !allowedRoles.has(m.role) || !m.content.trim())) return json({ error: "invalid_message" }, 400, cors);
    if (messages[messages.length - 1].role !== "user") return json({ error: "last_message_must_be_user" }, 400, cors);
    const result = await callAI(env, messages, 900);
    if (!result.ok) return json({ error: "workers_ai_request_failed", detail: result.detail }, 502, cors);
    return json({ answer: result.answer }, 200, cors);
}
