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

export interface HistoryRecord {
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

declare global {
  interface Window {
    electron: {
      accounts: {
        list: () => Promise<ZendeskAccount[]>;
        add: (account: Omit<ZendeskAccount, "id" | "createdAt">) => Promise<ZendeskAccount>;
        update: (id: string, account: Partial<ZendeskAccount>) => Promise<ZendeskAccount>;
        remove: (id: string) => Promise<{ ok: boolean }>;
      };
      tickets: {
        create: (
          accountId: string,
          ticket: TicketCreatePayload
        ) => Promise<{
          success: boolean;
          ticketId?: number;
          body?: object;
          duration?: number;
          record?: HistoryRecord;
        }>;
      };
      history: {
        list: (options?: { limit?: number }) => Promise<HistoryRecord[]>;
        get: (id: string) => Promise<HistoryRecord | null>;
      };
      getAppPath: () => Promise<string>;
    };
  }
}
