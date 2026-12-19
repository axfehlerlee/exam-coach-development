import { createMemoryService } from "./application.mjs";
import { MemoryError } from "./domain.mjs";
import { createD1Repository } from "./d1.mjs";
import { createSessionRepository } from "./session-repository.mjs";
import { createAttemptService } from "./attempts.mjs";
import { createAttemptRepository } from "./attempts-d1.mjs";
import { createPracticeCoach } from "./practice-coach.mjs";
import { createStudyService, studyReport } from "./study.mjs";
import { createCoachModel } from "./coach-model.mjs";
import { publicCatalog, loadCatalog } from "./practice-catalog.mjs";
import { createPracticeService, PracticeInputError } from "./practice.mjs";
import { renderDashboard, dashboardScript, dashboardStyles } from "./dashboard.mjs";

const roles = ["learner", "instructor", "admin"];
const basePractice = createPracticeService(publicCatalog);
const baseHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function response(body, type, status = 200, extra = {}) {
  return new Response(body, {
    status,
    headers: { ...baseHeaders, "Content-Type": type, ...extra },
  });
}
const json = (data, status, extra) => response(JSON.stringify(data), "application/json; charset=utf-8", status, extra);
const notFound = () => new HttpError(404, "페이지를 찾을 수 없습니다.");

function getOwner(role, headers, env) {
  const principal = headers.get("oai-authenticated-user-id");
  if (!principal || principal.length > 200 || /[\s,\u0000-\u001F\u007F]/u.test(principal)) return null;
  if (role !== "learner") {
    const email = headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
    const allowedIds = (env.ROLE_ALLOWED_IDS ?? "").split(",").map(id => id.trim()).filter(Boolean);
    const allowedEmails = (env.ROLE_ALLOWED_EMAILS ?? "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean);
    if (!allowedIds.includes(principal) && !(email && allowedEmails.includes(email))) {
      throw new HttpError(403, "이 대시보드에 등록된 계정으로 로그인해 주세요.");
    }
  }
  return role + ":" + principal;
}

function readCookie(headers, name) {
  for (const part of (headers.get("Cookie") || "").split(";")) {
    const raw = part.trim();
    if (raw.startsWith(name + "=")) return raw.slice(name.length + 1);
  }
  return null;
}

async function readBody(request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new HttpError(415, "JSON 형식으로 보내 주세요.");
  }
  const maximum = 16 * 1024;
  const tooLarge = () => new HttpError(413, "요청이 너무 큽니다.");
  if (Number(request.headers.get("content-length")) > maximum) throw tooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "입력값을 확인해 주세요.");
  const bytes = new Uint8Array(maximum);
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > maximum) {
        await reader.cancel();
        throw tooLarge();
      }
      bytes.set(value, length);
      length += value.length;
    }
  } finally {
    reader.releaseLock();
  }
  let body;
  try {
    body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length)));
  } catch {
    throw new HttpError(400, "JSON 입력값을 확인해 주세요.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "입력값을 확인해 주세요.");
  return body;
}

export function createRoleWorker(role) {
  if (!roles.includes(role)) throw new TypeError("Unknown deployment role.");
  const cookieName = "__Host-eco_" + role;
  const practiceRoutes = {
    "/api/practice/drafts": ["GET","POST","DELETE"],
    "/api/practice/retry": ["POST"],
    "/api/practice/get": ["GET"],
    "/api/practice/grade": ["POST"],
    "/api/practice/chat": ["POST"],
    "/api/practice/history": ["GET", "DELETE"],
  };
  const routes = {
    "/": ["GET"],
    "/ui/dashboard.js": ["GET"],
    "/ui/dashboard.css": ["GET"],
    "/api/session/reset": ["POST"],
    "/api/memory": ["GET", "POST", "DELETE"],
    "/api/catalog/summary": ["GET"],
    ...(role === "learner" ? practiceRoutes : {}),
  };

  async function handle(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (!Object.hasOwn(routes, path)) throw notFound();
    if (!routes[path].includes(request.method)) {
      return json({ error: "이 요청 방식은 사용할 수 없습니다." }, 405, { Allow: routes[path].join(", ") });
    }
    const owner = getOwner(role, request.headers, env);
    if (!owner) {
      if (path === "/") return response(null, "text/plain", 302, { Location: "/signin-with-chatgpt?return_to=%2F" });
      throw new HttpError(401, "ChatGPT 계정으로 로그인해 주세요.");
    }
    if (path === "/ui/dashboard.js") return response(dashboardScript, "text/javascript; charset=utf-8");
    if (path === "/ui/dashboard.css") return response(dashboardStyles, "text/css; charset=utf-8");
    const write = request.method !== "GET";
    if (write && request.headers.get("Origin") !== url.origin) {
      throw new HttpError(403, "이 대시보드에서 다시 시도해 주세요.");
    }
    let body;
    if (write) body = await readBody(request);
    const practice = env.DB && role==="learner" && (path==="/api/catalog/summary" ||
      path==="/api/practice/get" || path==="/api/practice/grade" || path==="/api/practice/chat" ||
      path==="/api/practice/retry" || (path==="/api/practice/drafts" && request.method==="POST") ||
      (path==="/api/practice/history" && url.searchParams.has("id")))
      ? createPracticeService(await loadCatalog(env.DB)) : basePractice;
    if (path === "/api/catalog/summary") return json({...practice.summary(),modelConfigured:Boolean(createCoachModel(env))});
    if (path === "/api/practice/get") return json(practice.read(Number(url.searchParams.get("set")), url.searchParams.get("subject")));
    if (!env.DB) throw new HttpError(503, "저장소 연결을 확인하고 있습니다. 잠시 후 다시 시도해 주세요.");
    const sessions = createSessionRepository(env.DB);
    let session = await sessions.resolve(owner, readCookie(request.headers, cookieName));
    const headers = {};
    if (!session || path === "/api/session/reset") {
      if (!session && write) throw new HttpError(409, "세션이 만료됐어요. 페이지를 새로고침해 주세요.");
      const issued = await sessions.issue(owner, session);
      headers["Set-Cookie"] = cookieName + "=" + issued.token + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + issued.maxAge;
      session = issued.digest;
    }
    if (path === "/") return response(renderDashboard(role), "text/html; charset=utf-8", 200, headers);
    if (path === "/api/session/reset") return json({ ok: true }, 200, headers);

    const memory = createMemoryService({ repository: createD1Repository(env.DB) });
    if (path.startsWith("/api/practice/")) {
      const repository=createAttemptRepository(env.DB);
      const attempts=createAttemptService({repository,practice});
      const study=createStudyService({repository,practice,attempts});
      if(path==="/api/practice/drafts") {
        if(!write) return json({drafts:await study.drafts(owner)},200,headers);
        if(request.method==="DELETE") {
          if(typeof body.attemptId!=="string") throw new PracticeInputError("풀이를 선택해 주세요.");
          await repository.dropDraft(owner,body.attemptId);
        } else await study.save(owner,body);
        return json({ok:true},200,headers);
      }
      if(path==="/api/practice/retry") return json(await study.retry(owner,body),200,headers);
      if (path === "/api/practice/grade") return json(await attempts.submit(owner, body), 200, headers);
      if (path === "/api/practice/history") {
        if (!write) {
          const id = url.searchParams.get("id");
          if (!id) return json(await attempts.history(owner,studyReport), 200, headers);
          const saved = await attempts.get(owner, id);
          return json({ ...practice.read(saved.setNo, saved.subject), answers: saved.answers, grade: saved.result, attemptId: id }, 200, headers);
        }
        await attempts.remove(owner, body.attemptId);
        return json({ ok: true }, 200, headers);
      }
      if (path === "/api/practice/chat") {
        const saved = await attempts.get(owner, body.attemptId);
        const coach = createPracticeCoach({ practice, memory, model:createCoachModel(env) });
        const retried=body.retry===true && typeof body.questionId==="string" && Object.hasOwn(saved.retries,body.questionId)
          ? saved.retries[body.questionId] : null;
        const feedback = await coach.reply({ owner, session }, { ...body, setNo: saved.setNo, subject: saved.subject, answers: retried ? {...saved.answers,[body.questionId]:retried.selected} : saved.answers });
        return json(feedback, 200, headers);
      }
    }

    if (path === "/api/memory") {
      if (!write) return json(await memory.read({ owner, session }), 200, headers);
      const { kind, id, text } = body;
      if (request.method === "POST") await memory.write({ owner, session, kind, id, text });
      else await memory.remove({ owner, session, kind, id });
      return json({ ok: true }, 200, headers);
    }
    throw notFound();
  }

  return {
    async fetch(request, env) {
      try {
        return await handle(request, env);
      } catch (error) {
        if (error instanceof PracticeInputError) return json({ error: error.message }, 400);
        if (error instanceof HttpError || error instanceof MemoryError) return json({ error: error.message }, error.status);
        return json({ error: "작업을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요." }, 503);
      }
    },
  };
}
