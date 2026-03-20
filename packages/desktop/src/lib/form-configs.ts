import type { FormValues } from "./form-to-payload";

const STORAGE_KEY = "zendesk-debugger-form-configs";

export interface FormConfig {
  id: string;
  name: string;
  selectedKeys: string[];
  /** 测试数据，与 selectedKeys 对应 */
  formValues?: FormValues;
  createdAt: number;
  updatedAt: number;
}

function generateId(): string {
  return `cfg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function listFormConfigs(): FormConfig[] {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (!s) return [];
    const arr = JSON.parse(s);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveFormConfig(config: Omit<FormConfig, "createdAt" | "updatedAt"> & { createdAt?: number; updatedAt?: number }): FormConfig {
  const now = Date.now();
  const full: FormConfig = {
    ...config,
    createdAt: config.createdAt ?? now,
    updatedAt: now,
  };
  const list = listFormConfigs();
  const idx = list.findIndex((c) => c.id === full.id);
  let next: FormConfig[];
  if (idx >= 0) {
    next = [...list];
    next[idx] = { ...list[idx], ...full, updatedAt: now };
  } else {
    next = [...list, full].sort((a, b) => b.updatedAt - a.updatedAt);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return full;
}

export function createFormConfig(
  name: string,
  selectedKeys: string[],
  formValues?: FormValues,
): FormConfig {
  return saveFormConfig({
    id: generateId(),
    name,
    selectedKeys,
    formValues,
  });
}

export function updateFormConfig(
  id: string,
  updates: { name?: string; selectedKeys?: string[]; formValues?: FormValues },
): FormConfig | null {
  const list = listFormConfigs();
  const cfg = list.find((c) => c.id === id);
  if (!cfg) return null;
  return saveFormConfig({
    ...cfg,
    ...updates,
  });
}

export function deleteFormConfig(id: string): boolean {
  const list = listFormConfigs().filter((c) => c.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return true;
}
