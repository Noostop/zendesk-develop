import type { TicketCreatePayload } from "@/types";

export type FormValues = Record<string, string | number | string[]>;

export function formValuesToPayload(values: FormValues): { ticket: TicketCreatePayload } {
  const ticket: TicketCreatePayload = {};

  for (const [key, value] of Object.entries(values)) {
    if (value === "" || value === undefined || value === null) continue;

    if (key === "comment.body") {
      ticket.comment = { body: String(value) };
    } else if (key === "custom_fields") {
      try {
        const parsed = typeof value === "string" ? JSON.parse(value) : value;
        ticket.custom_fields = Array.isArray(parsed)
          ? parsed
          : [{ id: 0, value: String(value) }];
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

  return { ticket };
}
