import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electron", {
  accounts: {
    list: () => ipcRenderer.invoke("accounts:list"),
    add: (account: ZendeskAccount) => ipcRenderer.invoke("accounts:add", account),
    update: (id: string, account: Partial<ZendeskAccount>) =>
      ipcRenderer.invoke("accounts:update", id, account),
    remove: (id: string) => ipcRenderer.invoke("accounts:remove", id),
  },
  tickets: {
    create: (accountId: string, ticket: TicketCreatePayload) =>
      ipcRenderer.invoke("tickets:create", accountId, ticket),
  },
  history: {
    list: (options?: { limit?: number }) => ipcRenderer.invoke("history:list", options),
    get: (id: string) => ipcRenderer.invoke("history:get", id),
  },
  ticketFields: {
    fetch: (accountId: string) => ipcRenderer.invoke("ticket-fields:fetch", accountId),
  },
  lookupOptions: {
    fetch: (accountId: string, targetType: string, query?: string) =>
      ipcRenderer.invoke("lookup-options:fetch", accountId, targetType, query),
  },
  getAppPath: () => ipcRenderer.invoke("app:getPath"),
});

export interface ZendeskAccount {
  id: string;
  name: string;
  subdomain: string;
  username: string;
  token: string;
  oauth?: boolean;
  createdAt: number;
}

export interface TicketCreatePayload {
  subject?: string;
  comment?: { body: string };
  requester?: string;
  requester_id?: number;
  submitter_id?: number;
  priority?: "urgent" | "high" | "normal" | "low";
  type?: "problem" | "incident" | "question" | "task";
  status?: "new" | "open" | "pending" | "hold" | "solved" | "closed";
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
