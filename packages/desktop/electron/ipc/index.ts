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

function getClient(account: ZendeskAccount): Client {
  let client = clients.get(account.id);
  if (!client) {
    client = createClient({
      username: account.username,
      token: account.token,
      subdomain: account.subdomain,
      oauth: account.oauth ?? false,
    });
    clients.set(account.id, client);
  }
  return client;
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
    accounts[idx] = { ...accounts[idx], ...updates };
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
          ticketId: (result as { ticket: { id: number } }).ticket?.id,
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
        ticketId: (result as { ticket: { id: number } }).ticket?.id,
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

  // History
  ipcMain.handle("history:list", async (_, options?: { limit?: number }) => {
    const history = loadHistory();
    const limit = options?.limit ?? 100;
    return history.slice(0, limit);
  });

  ipcMain.handle("history:get", async (_, id: string) => {
    const history = loadHistory();
    return history.find((r) => r.id === id) ?? null;
  });

  // App
  ipcMain.handle("app:getPath", () => getDataPath());
}
