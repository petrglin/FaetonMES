import { systemModules } from "@/lib/modules";
import { parseQuoteRequest, quoteRecipient } from "@/lib/quote-request";
import { getQuoteMailConfig, sendQuoteRequest } from "@/lib/quote-mail";

export const runtime = "nodejs";

function getAllowedQuoteOrigins(requestUrl: string) {
  const origins = new Set<string>([
    new URL(requestUrl).origin,
    "https://faetonmes.ru",
    "https://www.faetonmes.ru",
  ]);

  for (const value of (process.env.QUOTE_ALLOWED_ORIGINS || "").split(",")) {
    const candidate = value.trim();
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (url.protocol === "https:" || url.hostname === "localhost" || url.hostname === "127.0.0.1") {
        origins.add(url.origin);
      }
    } catch {
      // Ignore malformed values so a typo cannot disable the built-in site origins.
    }
  }

  return origins;
}

export async function OPTIONS(request: Request) {
  const origin = request.headers.get("origin");
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store",
  };
  if (origin && getAllowedQuoteOrigins(request.url).has(new URL(origin).origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return new Response(null, { status: 204, headers });
}

export async function POST(request: Request) {
  const respond = (message: string, status: number) => Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
  const origin = request.headers.get("origin");
  if (origin) {
    let requestOrigin: string;
    try {
      requestOrigin = new URL(origin).origin;
    } catch {
      return respond("Запрос с этого сайта не разрешён.", 403);
    }
    if (!getAllowedQuoteOrigins(request.url).has(requestOrigin)) return respond("Запрос с этого сайта не разрешён.", 403);
  }
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return respond("Ожидаются данные формы.", 415);
  const reader = request.body?.getReader();
  if (!reader) return respond("Заполните форму запроса.", 400);
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 16384) { await reader.cancel(); return respond("Запрос слишком большой.", 413); }
    chunks.push(value);
  }
  let input: unknown;
  try { input = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { return respond("Не удалось прочитать данные формы.", 400); }
  const data = parseQuoteRequest(input, systemModules.map(({ id }) => id));
  if (!data) return respond("Проверьте контакты, количество пользователей и станков ЧПУ, способ внедрения и выбранные модули.", 400);
  const config = getQuoteMailConfig();
  if (!config) return respond(`Отправка писем пока не настроена. Можно скачать запрос файлом и отправить его на ${quoteRecipient}.`, 503);
  try {
    await sendQuoteRequest(data, config);
    return respond("Запрос отправлен. Мы свяжемся с вами по указанным контактам.", 200);
  } catch (error) {
    console.error("Quote email failed", error instanceof Error && "code" in error ? String(error.code) : "SMTP_ERROR");
    return respond("Не удалось отправить запрос. Попробуйте позже или скачайте его файлом. Данные формы сохранены в этом окне.", 502);
  }
}
