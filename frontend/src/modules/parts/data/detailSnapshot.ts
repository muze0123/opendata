import { emptyPart, seedPart, toAttachments, toBrandItems, type Part } from './parts';

const prefix = 'opendata:part-detail:';

/** Preserve a read-only record across tabs until a detail API is available.
 *  File objects cannot be serialized; only the attachment names survive the cache. */
export function cachePartDetail(part: Part): void {
  const safe: Part = {
    ...part,
    certificateFiles: (part.certificateFiles ?? []).map(item => ({ name: item.name })),
    brand: toBrandItems(part.brand).map(item => ({
      ...item,
      image: item.image ? { name: item.image.name } : undefined,
    })),
  };
  localStorage.setItem(`${prefix}${part.id}`, JSON.stringify(safe));
}

export function readPartDetail(id: string): Part | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(`${prefix}${id}`) ?? 'null');
    if (!value || value.id !== id || typeof value.code !== 'string' || typeof value.name !== 'string') return;
    // 旧缓存可能只有单附件证书字段 certificateFile，读取时归一化为多文档列表。
    const certificateFiles = toAttachments(value.certificateFiles, value.certificateFiles?.length ? undefined : value.certificateFile);
    return { ...emptyPart(), ...seedPart(value), certificateFiles, brand: toBrandItems(value.brand) };
  } catch { return; }
}
