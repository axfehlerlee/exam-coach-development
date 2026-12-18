export const SHORT_LIFETIME_MS = 24 * 60 * 60 * 1000;
export const SHORT_LIMIT = 80;
export const LONG_LIMIT = 100;
export const TEXT_LIMIT = 2000;

export class MemoryError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'MemoryError';
    this.status = status;
    this.code = code;
  }
}

// The HTTP adapter supplies opaque account and session keys after authentication.
export function memoryScope(input) {
  const { owner, session } = input ?? {};
  for (const value of [owner, session]) {
    if (typeof value !== 'string' || !value.trim() || value.length > 256 || /[\u0000-\u001f\u007f]/u.test(value)) {
      throw new MemoryError(400, 'invalid_scope', '로그인 세션을 확인해 주세요.');
    }
  }
  return { owner, session };
}

export function memoryKey(input) {
  const { owner, session } = memoryScope(input);
  const { kind, id } = input;
  if (kind !== 'short' && kind !== 'long') {
    throw new MemoryError(400, 'invalid_kind', '기억의 저장 기간을 선택해 주세요.');
  }
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/u.test(id)) {
    throw new MemoryError(400, 'invalid_id', '기억 식별자가 올바르지 않아요.');
  }
  return { owner, session: kind === 'long' ? '' : session, kind, id };
}

export function memoryText(input) {
  if (typeof input !== 'string' || input.includes('\0')) {
    throw new MemoryError(400, 'invalid_text', '기억할 내용을 1 ~ 2,000자로 입력해 주세요.');
  }
  const text = input.trim();
  if (!text || text.length > TEXT_LIMIT * 2 || [...text].length > TEXT_LIMIT) {
    throw new MemoryError(400, 'invalid_text', '기억할 내용을 1 ~ 2,000자로 입력해 주세요.');
  }
  return text;
}

export function presentEntry(entry) {
  return {
    id: entry.id,
    text: entry.text,
    createdAt: new Date(entry.createdAt).toISOString(),
    expiresAt: entry.expiresAt === null ? null : new Date(entry.expiresAt).toISOString(),
  };
}
