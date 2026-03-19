import type { TicketCreatePayload } from "@/types";
import { CUSTOM_FIELD_PREFIX, getFieldDef } from "@/lib/ticket-fields";
import type { RemoteTicketField } from "@/types";

export type FormValues = Record<string, string | number | string[] | boolean>;

/** 校验必填字段，返回未填写的必填字段标签列表 */
export function validateRequiredFields(
  selectedKeys: string[],
  values: FormValues,
  remoteFields?: RemoteTicketField[]
): string[] {
  const missing: string[] = [];
  for (const key of selectedKeys) {
    const def = getFieldDef(key, remoteFields);
    if (!def?.required) continue;
    const value = values[key];
    if (def.inputType === "checkbox") {
      if (value !== true && value !== "true") missing.push(def.label);
    } else if (def.inputType === "multiselect" || def.inputType === "tags") {
      const arr = Array.isArray(value) ? value : (value ? String(value).split(/[,\n]/).map((s) => s.trim()).filter(Boolean) : []);
      if (arr.length === 0) missing.push(def.label);
    } else {
      const str = value === undefined || value === null ? "" : String(value).trim();
      if (!str) missing.push(def.label);
    }
  }
  return missing;
}

export function formValuesToPayload(
  values: FormValues,
  remoteFields?: RemoteTicketField[]
): { ticket: TicketCreatePayload } {
  const ticket: TicketCreatePayload = {};
  const customFields: { id: number; value: string | boolean | string[] }[] = [];

  for (const [key, value] of Object.entries(values)) {
    if (value === "" || value === undefined || value === null) {
      const def = key.startsWith(CUSTOM_FIELD_PREFIX) ? getFieldDef(key, remoteFields) : undefined;
      if (def?.zendeskType !== "checkbox") continue;
    }

    if (key === "comment.body") {
      ticket.comment = { body: String(value) };
    } else if (key.startsWith(CUSTOM_FIELD_PREFIX)) {
      const id = parseInt(key.slice(CUSTOM_FIELD_PREFIX.length), 10);
      if (!Number.isNaN(id)) {
        const fieldDef = getFieldDef(key, remoteFields);
        const zendeskType = fieldDef?.zendeskType;
        let val: string | boolean | string[];
        if (zendeskType === "checkbox") {
          val = value === true || value === "true";
        } else if (zendeskType === "multiselect") {
          val = Array.isArray(value) ? value : String(value).split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
        } else if (zendeskType === "tagger") {
          val = String(value);
        } else {
          val = Array.isArray(value) ? value.join(", ") : String(value);
        }
        customFields.push({ id, value: val });
      }
    } else if (key === "custom_fields") {
      try {
        const parsed = typeof value === "string" ? JSON.parse(value) : value;
        const arr = Array.isArray(parsed) ? parsed : [{ id: 0, value: String(value) }];
        customFields.push(...arr.map((x: { id?: number; value?: string }) => ({ id: x.id ?? 0, value: String(x.value ?? "") })));
      } catch {
        // 忽略非法 JSON
      }
    } else if (key === "tags") {
      const tags = Array.isArray(value)
        ? value
        : String(value)
            .split(/[,\n]/)
            .map((s) => s.trim())
            .filter(Boolean);
      if (tags.length) ticket.tags = tags;
    } else if (key === "collaborator_ids") {
      const ids = String(value)
        .split(",")
        .map((s) => parseInt(s.trim(), 10))
        .filter((n) => !Number.isNaN(n));
      if (ids.length) ticket.collaborator_ids = ids;
    } else if (
      [
        "requester_id",
        "submitter_id",
        "assignee_id",
        "group_id",
        "organization_id",
        "brand_id",
        "ticket_form_id",
        "custom_status_id",
        "macro_id",
        "via_followup_source_id",
      ].includes(key)
    ) {
      const num = typeof value === "number" ? value : parseInt(String(value), 10);
      if (!Number.isNaN(num)) {
        (ticket as Record<string, unknown>)[key] = num;
      }
    } else {
      (ticket as Record<string, unknown>)[key] = value;
    }
  }

  if (customFields.length) ticket.custom_fields = customFields;
  return { ticket };
}
