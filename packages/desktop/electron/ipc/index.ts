import { ipcMain, app } from "electron";
import Store from "electron-store";
import { createClient, type Client } from "node-zendesk";
import path from "path";
import fs from "fs";
const store = new Store<{ accounts: ZendeskAccount[] }>({ name: "zendesk-debugger" });

interface ZendeskAccount {
  id: string;
  name: string;
  subdomain: string;
  username: string;
  token: string;
  oauth?: boolean;
  createdAt: number;
}

interface TicketCreatePayload {
  subject?: string;
  comment?: { body: string };
  requester?: string;
  requester_id?: number;
  submitter_id?: number;
  priority?: string;
  type?: string;
  status?: string;
  assignee_id?: number;
  assignee_email?: string;
  group_id?: number;
  organization_id?: number;
  brand_id?: number;
  ticket_form_id?: number;
  tags?: string[];
  external_id?: string;
  due_at?: string;
  custom_status_id?: number;
  custom_fields?: { id: number; value: string }[];
  collaborator_ids?: number[];
  macro_id?: number;
  via_followup_source_id?: number;
}

interface HistoryRecord {
  id: string;
  accountId: string;
  accountName: string;
  subdomain: string;
  selectedFields: string[];
  request: TicketCreatePayload;
  response: {
    success: boolean;
    statusCode?: number;
    ticketId?: number;
    body?: object;
    error?: string;
    zendeskError?: object;
  };
  duration?: number;
  createdAt: number;
}

const clients = new Map<string, Client>();

/** 从 URL 或完整域名中提取纯 subdomain，如 xxx（对应 xxx.zendesk.com） */
function normalizeSubdomain(input: string): string {
  let s = input.trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "");
  s = s.replace(/\.zendesk\.com.*$/, "");
  return s;
}

function getClient(account: ZendeskAccount): Client {
  let client = clients.get(account.id);
  if (!client) {
    const subdomain = normalizeSubdomain(account.subdomain);
    client = createClient({
      username: account.username,
      token: account.token,
      subdomain,
      oauth: account.oauth ?? false,
    });
    clients.set(account.id, client);
  }
  return client;
}

/** 从 API 返回值中提取工单 ID。支持：result.id、result.body.id、result.ticket.id */
function getTicketId(result: unknown): number | undefined {
  if (result == null) return undefined;
  const r = result as Record<string, unknown>;
  if (typeof r.id === "number") return r.id;
  const body = r.body as Record<string, unknown> | undefined;
  if (typeof body?.id === "number") return body.id as number;
  const ticket = r.ticket as Record<string, unknown> | undefined;
  return typeof ticket?.id === "number" ? (ticket.id as number) : undefined;
}

function getDataPath(): string {
  const userData = app.getPath("userData");
  const dataDir = path.join(userData, "zendesk-debugger-data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return dataDir;
}

function getHistoryPath(): string {
  return path.join(getDataPath(), "history.json");
}

function loadHistory(): HistoryRecord[] {
  const p = getHistoryPath();
  if (!fs.existsSync(p)) return [];
  try {
    const data = fs.readFileSync(p, "utf-8");
    return JSON.parse(data);
  } catch {
    return [];
  }
}

function saveHistory(records: HistoryRecord[]) {
  fs.writeFileSync(getHistoryPath(), JSON.stringify(records, null, 2), "utf-8");
}

export function registerIpcHandlers() {
  // Accounts
  ipcMain.handle("accounts:list", async () => {
    const accounts = (store.get("accounts") ?? []) as ZendeskAccount[];
    return accounts;
  });

  ipcMain.handle("accounts:add", async (_, account: Omit<ZendeskAccount, "id" | "createdAt">) => {
    const accounts = (store.get("accounts") ?? []) as ZendeskAccount[];
    const newAccount: ZendeskAccount = {
      ...account,
      subdomain: normalizeSubdomain(account.subdomain),
      id: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      createdAt: Date.now(),
    };
    accounts.push(newAccount);
    store.set("accounts", accounts);
    clients.delete(newAccount.id);
    return newAccount;
  });

  ipcMain.handle("accounts:update", async (_, id: string, updates: Partial<ZendeskAccount>) => {
    const accounts = (store.get("accounts") ?? []) as ZendeskAccount[];
    const idx = accounts.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error("Account not found");
    const merged = { ...accounts[idx], ...updates };
    if (updates.subdomain) merged.subdomain = normalizeSubdomain(updates.subdomain);
    accounts[idx] = merged;
    store.set("accounts", accounts);
    clients.delete(id);
    return accounts[idx];
  });

  ipcMain.handle("accounts:remove", async (_, id: string) => {
    const accounts = (store.get("accounts") ?? []) as ZendeskAccount[];
    const filtered = accounts.filter((a) => a.id !== id);
    store.set("accounts", filtered);
    clients.delete(id);
    return { ok: true };
  });

  // Tickets
  ipcMain.handle("tickets:create", async (_, accountId: string, payload: TicketCreatePayload) => {
    const accounts = (store.get("accounts") ?? []) as ZendeskAccount[];
    const account = accounts.find((a) => a.id === accountId);
    if (!account) throw new Error("Account not found");

    const client = getClient(account);
    const ticket: Record<string, unknown> = {};

    if (payload.subject) ticket.subject = payload.subject;
    if (payload.comment?.body) ticket.comment = payload.comment;
    if (payload.requester) ticket.requester = payload.requester;
    if (payload.requester_id) ticket.requester_id = payload.requester_id;
    if (payload.submitter_id) ticket.submitter_id = payload.submitter_id;
    if (payload.priority) ticket.priority = payload.priority;
    if (payload.type) ticket.type = payload.type;
    if (payload.status) ticket.status = payload.status;
    if (payload.assignee_id) ticket.assignee_id = payload.assignee_id;
    if (payload.assignee_email) ticket.assignee_email = payload.assignee_email;
    if (payload.group_id) ticket.group_id = payload.group_id;
    if (payload.organization_id) ticket.organization_id = payload.organization_id;
    if (payload.brand_id) ticket.brand_id = payload.brand_id;
    if (payload.ticket_form_id) ticket.ticket_form_id = payload.ticket_form_id;
    if (payload.tags?.length) ticket.tags = payload.tags;
    if (payload.external_id) ticket.external_id = payload.external_id;
    if (payload.due_at) ticket.due_at = payload.due_at;
    if (payload.custom_status_id) ticket.custom_status_id = payload.custom_status_id;
    if (payload.custom_fields?.length) ticket.custom_fields = payload.custom_fields;
    if (payload.collaborator_ids?.length) ticket.collaborator_ids = payload.collaborator_ids;
    if (payload.macro_id) ticket.macro_id = payload.macro_id;
    if (payload.via_followup_source_id)
      ticket.via_followup_source_id = payload.via_followup_source_id;

    const start = Date.now();
    try {
      const result = await client.tickets.create({ ticket });
      const duration = Date.now() - start;

      const record: HistoryRecord = {
        id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        accountId: account.id,
        accountName: account.name,
        subdomain: account.subdomain,
        selectedFields: Object.keys(payload),
        request: payload,
        response: {
          success: true,
          statusCode: 201,
          ticketId: getTicketId(result),
          body: result as object,
        },
        duration,
        createdAt: Date.now(),
      };
      const history = loadHistory();
      history.unshift(record);
      saveHistory(history.slice(0, 500));

      return {
        success: true,
        ticketId: getTicketId(result),
        body: result,
        duration,
        record,
      };
    } catch (err: unknown) {
      const duration = Date.now() - start;
      const error = err as { status?: number; message?: string; response?: { body?: object } };

      const record: HistoryRecord = {
        id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        accountId: account.id,
        accountName: account.name,
        subdomain: account.subdomain,
        selectedFields: Object.keys(payload),
        request: payload,
        response: {
          success: false,
          statusCode: error.status,
          error: error.message,
          zendeskError: error.response?.body as object | undefined,
        },
        duration,
        createdAt: Date.now(),
      };
      const history = loadHistory();
      history.unshift(record);
      saveHistory(history.slice(0, 500));

      throw err;
    }
  });

  // History（按 accountId 过滤，仅返回该账号的记录）
  ipcMain.handle("history:list", async (_, options?: { limit?: number; accountId?: string }) => {
    const history = loadHistory();
    const limit = options?.limit ?? 100;
    const accountId = options?.accountId;
    const filtered = accountId
      ? history.filter((r) => r.accountId === accountId)
      : history;
    return filtered.slice(0, limit);
  });

  ipcMain.handle("history:get", async (_, id: string) => {
    const history = loadHistory();
    return history.find((r) => r.id === id) ?? null;
  });

  // Ticket Fields (remote)
  ipcMain.handle(
    "ticket-fields:fetch",
    async (_, accountId: string): Promise<{ id: number; title: string; type: string; options?: { value: string; name: string }[]; relationship_target_type?: string }[]> => {
      const accounts = (store.get("accounts") ?? []) as ZendeskAccount[];
      const account = accounts.find((a) => a.id === accountId);
      if (!account) throw new Error("Account not found");

      const client = getClient(account);
      const ticketfields = (client as { ticketfields?: { list: () => Promise<unknown[]> } }).ticketfields;
      if (!ticketfields?.list) throw new Error("ticketfields not available");

      const listResult = await ticketfields.list();
      const raw = Array.isArray(listResult) ? listResult : [];
      type ZendeskField = {
        id: number;
        title?: string;
        type: string;
        removable?: boolean;
        required?: boolean;
        custom_field_options?: Array<{ value: string; name?: string; raw_name?: string }>;
        relationship_target_type?: string;
      };
      const fields = raw as ZendeskField[];

      return fields
        .filter((f) => f.removable === true)
        .map((f) => ({
          id: f.id,
          title: f.title || `字段 ${f.id}`,
          type: f.type,
          required: f.required ?? false,
          options: f.custom_field_options?.map((o) => ({
            value: o.value,
            name: o.name ?? o.raw_name ?? o.value,
          })),
          relationship_target_type: f.relationship_target_type,
        }));
    }
  );

  // Lookup options (dynamic fetch for lookup/multiselect)
  ipcMain.handle(
    "lookup-options:fetch",
    async (
      _,
      accountId: string,
      targetType: string,
      query?: string
    ): Promise<{ value: string; name: string }[]> => {
      const accounts = (store.get("accounts") ?? []) as ZendeskAccount[];
      const account = accounts.find((a) => a.id === accountId);
      if (!account) throw new Error("Account not found");

      const client = getClient(account) as Record<string, unknown>;
      const limit = 100;

      if (targetType === "zen:user") {
        const users = client.users as { list: () => Promise<unknown[]>; search: (p: { query?: string }) => Promise<unknown[]> } | undefined;
        if (!users) return [];
        const list = query?.trim()
          ? await users.search({ query: query.trim() })
          : await users.list();
        const arr = Array.isArray(list) ? list : [];
        return arr.slice(0, limit).map((u: unknown) => {
          const x = u as { id?: number; name?: string; email?: string };
          return {
            value: String(x.id ?? ""),
            name: [x.name, x.email].filter(Boolean).join(" - ") || String(x.id),
          };
        });
      }
      if (targetType === "zen:organization") {
        const orgs = client.organizations as { list: () => Promise<unknown[]>; autocomplete: (p: { name?: string }) => Promise<unknown[]> } | undefined;
        if (!orgs) return [];
        const list = query?.trim()
          ? await orgs.autocomplete({ name: query.trim() })
          : await orgs.list();
        const arr = Array.isArray(list) ? list : [];
        return arr.slice(0, limit).map((o: unknown) => {
          const x = o as { id?: number; name?: string };
          return { value: String(x.id ?? ""), name: x.name || String(x.id) };
        });
      }
      if (targetType === "zen:ticket") {
        const search = client.search as { query: (q: string) => Promise<unknown> } | undefined;
        if (!search) return [];
        const q = query?.trim() ? `type:ticket ${query}` : "type:ticket";
        const results = (await search.query(q)) as Array<{ id?: number; subject?: string; result_type?: string }>;
        const arr = Array.isArray(results) ? results : [];
        return arr
          .filter((r) => r?.result_type === "ticket")
          .slice(0, limit)
          .map((t) => ({ value: String(t.id ?? ""), name: t.subject || `#${t.id}` }));
      }
      return [];
    }
  );

  // App
  ipcMain.handle("app:getPath", () => getDataPath());
}
