import {
  LONG_LIMIT, MemoryError, SHORT_LIFETIME_MS, SHORT_LIMIT,
  memoryKey, memoryScope, memoryText, presentEntry,
} from './domain.mjs';

// Inbound port. The repository is an injected outbound port. It accepts domain
// keys and epoch milliseconds, and enforces insert/limit/read as one transaction.
export function createMemoryService({ repository, now = () => new Date() }) {
  return {
    async read(input) {
      const scope = memoryScope(input);
      const { short, long } = await repository.list(scope, now().getTime());
      return { short: short.map(presentEntry), long: long.map(presentEntry) };
    },

    async write(input) {
      const key = memoryKey(input);
      const text = memoryText(input.text);
      const createdAt = now().getTime();
      const expiresAt = key.kind === 'short' ? createdAt + SHORT_LIFETIME_MS : null;
      const entry = await repository.insert(
        { ...key, text, createdAt, expiresAt },
        key.kind === 'short' ? SHORT_LIMIT : LONG_LIMIT,
      );
      if (!entry) {
        throw new MemoryError(409, 'memory_full', '장기 기억이 가득 찼어요. 기존 기억을 삭제한 뒤 다시 저장해 주세요.');
      }
      if (entry.text !== text) {
        throw new MemoryError(409, 'id_conflict', '이미 사용한 기억 식별자예요.');
      }
      return presentEntry(entry);
    },

    async remove(input) {
      return repository.remove(memoryKey(input));
    },

    async purgeExpired() {
      return repository.purgeExpired(now().getTime());
    },
  };
}
