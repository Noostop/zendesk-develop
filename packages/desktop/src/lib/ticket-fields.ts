import type { RemoteTicketField } from "@/types";

export interface TicketFieldDef {
  key: string;
  label: string;
  inputType: "text" | "textarea" | "number" | "select" | "multiselect" | "tags" | "json" | "date" | "checkbox";
  required?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  helpText?: string;
  nestedKey?: string;
  /** Zendesk 原始类型，用于 form-to-payload 正确序列化 */
  zendeskType?: string;
  /** 需动态获取选项（lookup 类型），如 zen:user、zen:organization、zen:ticket */
  relationshipTargetType?: string;
}

/** 将 Zendesk 远程自定义字段转为 TicketFieldDef */
export function remoteFieldToDef(f: RemoteTicketField): TicketFieldDef {
  const key = `custom_field_${f.id}`;
  const options = f.options?.map((o) => ({ value: o.value, label: o.name }));
  let inputType: TicketFieldDef["inputType"] = "text";
  if (f.type === "dropdown" || f.type === "lookup" || f.type === "tagger") inputType = "select";
  else if (f.type === "multiselect") inputType = "multiselect";
  else if (f.type === "textarea") inputType = "textarea";
  else if (f.type === "decimal" || f.type === "integer") inputType = "number";
  else if (f.type === "date") inputType = "date";
  else if (f.type === "checkbox") inputType = "checkbox";
  else if (f.type === "regexp") inputType = "text";
  return {
    key,
    label: f.title,
    inputType,
    required: f.required,
    options,
    placeholder: options?.length ? "请选择" : f.type === "date" ? "YYYY-MM-DD" : undefined,
    zendeskType: f.type,
    relationshipTargetType: f.relationship_target_type,
  };
}

export const CUSTOM_FIELD_PREFIX = "custom_field_";

export const TICKET_FIELD_DEFS: TicketFieldDef[] = [
  {
    key: "subject",
    label: "主题",
    inputType: "text",
    required: true,
    placeholder: "工单主题",
    helpText: "API: subject",
  },
  {
    key: "comment.body",
    label: "描述 / 首条评论",
    inputType: "textarea",
    required: true,
    nestedKey: "comment.body",
    placeholder: "工单描述内容",
    helpText: "API: comment.body",
  },
  {
    key: "requester",
    label: "请求者",
    inputType: "text",
    placeholder: "邮箱或用户ID",
    helpText: "API: requester (email/userId)",
  },
  {
    key: "requester_id",
    label: "请求者 ID",
    inputType: "number",
    placeholder: "用户 ID",
  },
  {
    key: "submitter_id",
    label: "提交者 ID",
    inputType: "number",
    placeholder: "用户 ID",
  },
  {
    key: "priority",
    label: "优先级",
    inputType: "select",
    options: [
      { value: "urgent", label: "紧急" },
      { value: "high", label: "高" },
      { value: "normal", label: "普通" },
      { value: "low", label: "低" },
    ],
    helpText: "API: priority",
  },
  {
    key: "type",
    label: "工单类型",
    inputType: "select",
    options: [
      { value: "problem", label: "问题" },
      { value: "incident", label: "事件" },
      { value: "question", label: "咨询" },
      { value: "task", label: "任务" },
    ],
    helpText: "API: type",
  },
  {
    key: "status",
    label: "状态",
    inputType: "select",
    options: [
      { value: "new", label: "新建" },
      { value: "open", label: "处理中" },
      { value: "pending", label: "待处理" },
      { value: "hold", label: "暂停" },
      { value: "solved", label: "已解决" },
      { value: "closed", label: "已关闭" },
    ],
    helpText: "API: status",
  },
  {
    key: "assignee_id",
    label: "受理人 ID",
    inputType: "number",
    placeholder: "Agent ID",
  },
  {
    key: "assignee_email",
    label: "受理人邮箱",
    inputType: "text",
    placeholder: "agent@example.com",
  },
  {
    key: "group_id",
    label: "工单组 ID",
    inputType: "number",
    placeholder: "Group ID",
  },
  {
    key: "organization_id",
    label: "组织 ID",
    inputType: "number",
    placeholder: "Organization ID",
  },
  {
    key: "brand_id",
    label: "品牌 ID",
    inputType: "number",
    placeholder: "Brand ID",
  },
  {
    key: "ticket_form_id",
    label: "工单表单 ID",
    inputType: "number",
    placeholder: "Enterprise only",
  },
  {
    key: "tags",
    label: "标签",
    inputType: "tags",
    placeholder: "逗号或换行分隔",
    helpText: "API: tags[]",
  },
  {
    key: "external_id",
    label: "外部 ID",
    inputType: "text",
    placeholder: "关联本地记录",
  },
  {
    key: "due_at",
    label: "截止时间",
    inputType: "text",
    placeholder: "ISO 8601 格式",
  },
  {
    key: "custom_status_id",
    label: "自定义状态 ID",
    inputType: "number",
    placeholder: "Custom status ID",
  },
  {
    key: "custom_fields",
    label: "自定义字段",
    inputType: "json",
    placeholder: '[{"id": 123, "value": "xxx"}]',
    helpText: "API: custom_fields[]",
  },
  {
    key: "collaborator_ids",
    label: "协作者 ID 列表",
    inputType: "text",
    placeholder: "逗号分隔的 ID",
  },
  {
    key: "macro_id",
    label: "宏 ID",
    inputType: "number",
    placeholder: "Macro ID",
  },
  {
    key: "via_followup_source_id",
    label: "跟进源工单 ID",
    inputType: "number",
    placeholder: "创建跟进工单",
  },
];

export function getFieldDef(
  key: string,
  remoteFields?: RemoteTicketField[]
): TicketFieldDef | undefined {
  const builtIn = TICKET_FIELD_DEFS.find((f) => f.key === key);
  if (builtIn) return builtIn;
  if (key.startsWith(CUSTOM_FIELD_PREFIX) && remoteFields?.length) {
    const id = parseInt(key.slice(CUSTOM_FIELD_PREFIX.length), 10);
    const rf = remoteFields.find((f) => f.id === id);
    return rf ? remoteFieldToDef(rf) : undefined;
  }
  return undefined;
}
