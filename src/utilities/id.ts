export function generateId(prefix?: string): string {
  const randomPart = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(
    /[xy]/g,
    (char) => {
      const rand = (Math.random() * 16) | 0;
      const val = char === 'x' ? rand : (rand & 0x3) | 0x8;
      return val.toString(16);
    },
  );
  return prefix ? `${prefix}_${randomPart}` : randomPart;
}

export function buildIdempotencyKey(
  namespace: string,
  entityId: string,
  bucket: string,
): string {
  return `${namespace}:${entityId}:${bucket}`;
}
