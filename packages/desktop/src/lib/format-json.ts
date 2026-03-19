/** 递归解析对象中可能为 JSON 字符串的字段 */
function parseNestedJson(obj: unknown): unknown {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === "string") {
    const trimmed = obj.trim();
    if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
      try {
        return parseNestedJson(JSON.parse(obj));
      } catch {
        return obj;
      }
    }
    return obj;
  }
  if (Array.isArray(obj)) return obj.map(parseNestedJson);
  if (typeof obj === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      result[k] = parseNestedJson(v);
    }
    return result;
  }
  return obj;
}

/** 统一格式化 JSON 输出，支持对象或字符串 */
export function formatJson(value: unknown): string {
  if (value === null || value === undefined) return "null";
  try {
    const obj = typeof value === "string" ? JSON.parse(value) : value;
    const parsed = parseNestedJson(obj);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return String(value);
  }
}
