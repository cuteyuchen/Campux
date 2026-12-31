/** 仅匹配本墙审核通知的标题和编号行，正文、转发私信和发布回执里的编号不参与审核。 */
export function parseReviewNotification(text: string) {
  const header = text.trim().split(/\r?\n/, 2);
  const firstLine = header[0]?.trim() ?? "";
  const recall = firstLine.match(/^(?:↩️?\s*)?稿件申请撤回[：:]\s*#\s*(\d+)$/u);
  const numberLine = /^📮.*新稿件$/u.test(firstLine) ? header[1]?.trim() : firstLine;
  const post = numberLine?.match(/^编号[：:]\s*#\s*(\d+)$/);
  const displayId = Number(recall?.[1] ?? post?.[1]);
  if (!Number.isSafeInteger(displayId) || displayId <= 0) return null;
  return { displayId, recall: Boolean(recall) };
}

export function extractDisplayIdFromReviewText(text: string): number | null {
  return parseReviewNotification(text)?.displayId ?? null;
}

export type QuotedReplyPayload = {
  /** 被引用消息的发送者 QQ（无法识别时为 null） */
  senderId: string | null;
  /** 被引用消息的纯文本内容 */
  text: string;
};

/**
 * 从 get_msg 返回的数据中提取被引用消息的发送者与纯文本。
 * 兼容 message 为段数组 / 字符串、raw_message 兜底；reply/at 段不计入文本。
 */
export function readQuotedReplyPayload(data: unknown): QuotedReplyPayload | null {
  if (!data || typeof data !== "object") return null;
  const payload = data as Record<string, unknown>;

  const sender = (payload.sender ?? payload.user ?? null) as Record<string, unknown> | null;
  const senderId = sender
    ? normalizeQuotedSenderId(sender.user_id ?? sender.userId ?? sender.uin ?? sender.qq ?? sender.id)
    : null;

  let text = "";
  if (Array.isArray(payload.message)) {
    text = (payload.message as Array<Record<string, unknown>>)
      .map((seg) => {
        if (!seg || typeof seg !== "object") return "";
        if (seg.type === "reply" || seg.type === "at") return "";
        const segData = seg.data as Record<string, unknown> | undefined;
        return typeof segData?.text === "string" ? segData.text : "";
      })
      .join("");
  } else if (typeof payload.message === "string") {
    text = payload.message;
  }
  if (!text && typeof payload.raw_message === "string") {
    text = payload.raw_message;
  }

  return { senderId, text };
}

function normalizeQuotedSenderId(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(Math.trunc(value));
  }
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  return null;
}
