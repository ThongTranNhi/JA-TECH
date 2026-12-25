/** Checks whether a value is a non-null serializable object (plain object or class instance DTO). */
function isSerializableObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (value instanceof RegExp || value instanceof Map || value instanceof Set || ArrayBuffer.isView(value)) {
    return false;
  }
  return true;
}

/**
 * Recursively converts BigInt values into decimal strings so JSON serialization
 * preserves exact integer precision in nested objects, class DTO instances, and arrays.
 */
export function serializeBigInt(value: unknown): unknown {
  if (typeof value === 'bigint') {
    return value.toString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeBigInt(item));
  }
  if (isSerializableObject(value)) {
    if (typeof value.toJSON === 'function') {
      return serializeBigInt((value.toJSON as () => unknown)());
    }
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      result[key] = serializeBigInt(entry);
    }
    return result;
  }
  return value;
}
