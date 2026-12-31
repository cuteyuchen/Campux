/**
 * Bot 反馈消息多风格语句模块
 *
 * 每种消息类型包含多个风格的变体，每次随机选取一条。
 * 可通过 stylishEnabled 参数控制是否启用多彩风格，
 * 关闭时使用原始的简洁默认消息。
 *
 * 风格倾向：简洁、优美、幽默、温暖、活泼。
 */

import { DEFAULT_PRIVATE_POST_KEYWORDS, type PrivatePostKeywords } from "./private-posting";

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

/**
 * 根据管理员在插件配置里保存的自定义语句生成消息池。
 * 支持占位符：{id}（稿件编号）、{reason}（原因/失败信息）、{target}（发布目标）、{externalId}（外部 ID）。
 * 未配置或全部为空时返回 null，调用方回退到内置默认池。
 */
function buildCustomTemplates(
  customMessages: string[] | undefined,
): Array<(vars?: Record<string, unknown>) => string> | null {
  const entries = (customMessages ?? []).map((item) => item.trim()).filter((item) => item.length > 0);
  if (entries.length === 0) return null;
  return entries.map((template) => (vars?: Record<string, unknown>) => {
    let output = template;
    for (const [key, value] of Object.entries(vars ?? {})) {
      output = output.split(`{${key}}`).join(String(value));
    }
    return output;
  });
}

function renderCustom(
  templates: Array<(vars?: Record<string, unknown>) => string> | null,
  fallback: () => string,
  vars?: Record<string, unknown>,
): string {
  if (templates && templates.length > 0) return pick(templates)(vars);
  return fallback();
}

/**
 * 自定义语句由调用方按租户显式传入（`customMessages` 参数），
 * 不再用模块级全局保存：同一进程里多个租户的消息会并发格式化，
 * 全局表会被相邻租户的读取覆盖，导致串用他人语句。
 */

/**
 * 转义 QQ/OneBot CQ 码，防止投稿文本中的 [CQ:...] 被解析为消息段。
 * OneBot 使用 XML/JSON 风格的消息段格式，将 [ 替换为全角即可破坏解析。
 */
export function escapeCqCode(text: string): string {
  return text.replace(/\[/g, "&#91;").replace(/\]/g, "&#93;");
}

// ── 投稿成功 ──────────────────────────────────────────

const submissionSuccessDefault = (id: number) => `投稿成功，稿件编号 #${id}，请等待审核。`;

const submissionSuccessStylish = [
  (id: number) => `✅ 投稿成功，稿件编号 #${id}，请等待审核。`,
  (id: number) => `📮 投稿已收到，稿件编号 #${id}，请等待审核。`,
  submissionSuccessDefault,
];

export function formatSubmissionSuccess(displayId: number, stylishEnabled = false, customMessages?: string[]): string {
  if (!stylishEnabled) return submissionSuccessDefault(displayId);
  const custom = buildCustomTemplates(customMessages);
  return renderCustom(custom, () => pick(submissionSuccessStylish)(displayId), { id: displayId });
}
// ── 审核通过 ──────────────────────────────────────────

const reviewApprovedDefault = (id: number) => `您的稿件 #${id} 已通过审核`;

const reviewApprovedStylish = [
  (id: number) => `🎉 恭喜！你的稿件 #${id} 成功过审，即将和大家见面~`,
  (id: number) => `🌟 审核官们一致表示：这篇稿子，行！编号 #${id} 准予放行~`,
  (id: number) => `✨ 噔噔噔噔~ 稿件 #${id} 审核通过，准备亮相吧！`,
  (id: number) => `🌸 稿件 #${id} 已通过审核，很快就能跟大家见面啦，期待~`,
  (id: number) => `✅ 审核通过！#${id} —— 审核员们给你点了个赞 👍`,
  reviewApprovedDefault,
];

export function formatReviewApproved(displayId: number, stylishEnabled = false, customMessages?: string[]): string {
  if (!stylishEnabled) return reviewApprovedDefault(displayId);
  const custom = buildCustomTemplates(customMessages);
  return renderCustom(custom, () => pick(reviewApprovedStylish)(displayId), { id: displayId });
}

// ── 审核拒绝 ──────────────────────────────────────────

const reviewRejectedDefault = (id: number, reason: string) => `您的稿件 #${id} 未通过审核，原因：${reason}`;

const reviewRejectedStylish = [
  (id: number, reason: string) => `📋 很抱歉，稿件 #${id} 暂未通过审核。原因：${reason}`,
  (id: number, reason: string) => `😅 审核官们挠了挠头，稿件 #${id} 这次没能过关。原因：${reason}`,
  (id: number, reason: string) => `💪 别灰心！稿件 #${id} 这次没能通过，调整一下再来试试~ 原因：${reason}`,
  (id: number, reason: string) => `🚫 稿件 #${id} 审核未通过。原因：${reason}`,
  (id: number, reason: string) => `📝 稿件 #${id} 被退回。审核员的意见是：${reason}\n修改后欢迎再来投稿~`,
  reviewRejectedDefault,
];

export function formatReviewRejected(displayId: number, reason = "审核拒绝", stylishEnabled = false, customMessages?: string[]): string {
  if (!stylishEnabled) return reviewRejectedDefault(displayId, reason);
  const custom = buildCustomTemplates(customMessages);
  return renderCustom(custom, () => pick(reviewRejectedStylish)(displayId, reason), { id: displayId, reason });
}

// ── 撤回成功（通知作者） ───────────────────────────────

const recallSuccessDefault = (id: number) => `您的稿件 #${id} 已撤回。`;

const recallSuccessStylish = [
  (id: number) => `🗑️ 稿件 #${id} 已成功撤回~`,
  (id: number) => `↩️ 已撤回！#${id} —— 这条稿子你已经拿回来啦。`,
  (id: number) => `稿件 #${id} 已撤回。世界安静了 😌`,
  (id: number) => `✅ 撤回成功！#${id} 相关内容已设为仅自己可见。`,
  recallSuccessDefault,
];

export function formatRecallSuccess(displayId: number, stylishEnabled = false, customMessages?: string[]): string {
  if (!stylishEnabled) return recallSuccessDefault(displayId);
  const custom = buildCustomTemplates(customMessages);
  return renderCustom(custom, () => pick(recallSuccessStylish)(displayId), { id: displayId });
}

// ── 撤回拒绝（通知作者） ───────────────────────────────

const recallRejectedDefault = (id: number, reason: string) => `您的稿件 #${id} 撤回申请未通过。\n理由：${reason}`;

const recallRejectedStylish = [
  (id: number, reason: string) => `😶 撤回申请被拒：#${id}。审核员认为：${reason}`,
  (id: number, reason: string) => `🚫 稿件 #${id} 暂时不能撤回哦。原因：${reason}`,
  (id: number, reason: string) => `🤔 撤回申请未通过：#${id}\n审核员的意见：${reason}`,
  recallRejectedDefault,
];

export function formatRecallRejected(displayId: number, reason: string, stylishEnabled = false): string {
  if (!stylishEnabled) return recallRejectedDefault(displayId, reason);
  return pick(recallRejectedStylish)(displayId, reason);
}

// ── 发布成功（审核群通知） ─────────────────────────────

const publishSuccessDefault = (id: number, externalId: string) => `已成功发表：#${id}\n外部 ID：${externalId}`;

const publishSuccessStylish = [
  (id: number, externalId: string) => `🚀 发射成功！#${id} 已发表（外部 ID：${externalId}）`,
  (id: number, externalId: string) => `🎯 稿件 #${id} 成功发布！外部 ID：${externalId}`,
  (id: number, externalId: string) => `✅ 发表完毕：#${id}\n外部编号：${externalId}`,
  publishSuccessDefault,
];

export function formatPublishSuccess(displayId: number, externalId: string, stylishEnabled = false, customMessages?: string[]): string {
  if (!stylishEnabled) return publishSuccessDefault(displayId, externalId);
  const custom = buildCustomTemplates(customMessages);
  return renderCustom(custom, () => pick(publishSuccessStylish)(displayId, externalId), { id: displayId, externalId });
}

/** 投稿人私聊：发布成功（不含外部 ID / 墙号细节） */
export function formatAuthorPublishSuccess(displayId: number, stylishEnabled = false): string {
  if (!stylishEnabled) {
    return `已成功发表：#${displayId}`;
  }
  return pick([
    (id: number) => `🚀 发射成功！#${id} 已上墙~`,
    (id: number) => `🎯 稿件 #${id} 发布成功！`,
    (id: number) => `✅ 发表完毕：#${id}`,
    (id: number) => `已成功发表：#${id}`,
  ])(displayId);
}

// ── 发布成功（含目标名称） ─────────────────────────────

const publishSuccessWithTargetDefault = (id: number, target: string, externalId: string) =>
  `已成功发表：#${id}\n目标：${target}\n外部 ID：${externalId}`;

const publishSuccessWithTargetStylish = [
  (id: number, target: string, externalId: string) => `🚀 #${id} 已成功发表至「${target}」\n外部 ID：${externalId}`,
  (id: number, target: string, externalId: string) => `✅ 稿件 #${id} → ${target} 发表成功！\n外部 ID：${externalId}`,
  publishSuccessWithTargetDefault,
];

export function formatPublishSuccessWithTarget(displayId: number, target: string, externalId: string, stylishEnabled = false): string {
  if (!stylishEnabled) return publishSuccessWithTargetDefault(displayId, target, externalId);
  return pick(publishSuccessWithTargetStylish)(displayId, target, externalId);
}

// ── 发布失败 ──────────────────────────────────────────

const publishFailedDefault = (id: number) => `发表失败：#${id}`;
const publishFailedNeedsLoginDefault = (id: number) => `发表失败：#${id}，QZone cookies 未登录或已失效。`;

const publishFailedStylish = [
  (id: number) => `❌ 稿件 #${id} 发表失败了……`,
  (id: number) => `😵 发表翻车了！#${id} 发布未成功。`,
  (id: number) => `🚫 #${id} 发表失败，请检查后重试。`,
  publishFailedDefault,
];

const publishFailedNeedsLoginStylish = [
  (id: number) => `🔑 #${id} 发表失败：QZone 登录态丢了，需要重新登录一下。`,
  (id: number) => `😅 稿件 #${id} 发布失败——QQ空间还没登录呢，先 #登录 吧~`,
  publishFailedNeedsLoginDefault,
];

export function formatPublishFailed(displayId: number, needsLogin: boolean, stylishEnabled = false): string {
  if (!stylishEnabled) {
    return needsLogin ? publishFailedNeedsLoginDefault(displayId) : publishFailedDefault(displayId);
  }
  const pool = needsLogin ? publishFailedNeedsLoginStylish : publishFailedStylish;
  return pick(pool)(displayId);
}

export const publishFailedLoginHint = "请在群内发送 #登录 或 #扫码登录 重新登录后，再重试发布。";

// ── 发布自动刷新后重试 ────────────────────────────────

const publishRetryScheduledDefault = (id: number) => `已自动刷新 QZone cookies，将自动重试发布：#${id}`;

const publishRetryScheduledStylish = [
  (id: number) => `🔄 稿件 #${id} 已自动刷新 QZone cookies，稍后自动重试。`,
  (id: number) => `♻️ #${id} 的 QZone cookies 已自动刷新，马上重新发布~`,
  publishRetryScheduledDefault,
];

export function formatPublishRetryScheduled(displayId: number, stylishEnabled = false): string {
  if (!stylishEnabled) return publishRetryScheduledDefault(displayId);
  return pick(publishRetryScheduledStylish)(displayId);
}

// ── 发布等待 cookies ──────────────────────────────────

const publishWaitingDefault = (id: number) => `发表等待：#${id}`;

const publishWaitingStylish = [
  (id: number) => `⏳ #${id} 正在等待 QZone 登录态恢复……`,
  (id: number) => `💤 稿件 #${id} 已排队，等 cookies 就绪后自动发布。`,
  publishWaitingDefault,
];

export function formatPublishWaiting(displayId: number, stylishEnabled = false): string {
  if (!stylishEnabled) return publishWaitingDefault(displayId);
  return pick(publishWaitingStylish)(displayId);
}

export const publishWaitingResumeHint = "系统不会继续发布这条稿件，直到 QZone cookies 检测可用；重新登录或自动刷新成功后会自动恢复队列。";

// ── 注册成功 ──────────────────────────────────────────

const formatPostingEntryGuidance = (loginUrl: string, trigger = "投稿") => [
  `发送“${trigger}”开始对话投稿。`,
  `也可以登录网站投稿：${loginUrl}`,
  "网页登录账号是你的 QQ 号，密码是机器人回复的密码，不是 QQ 密码。忘记密码请向机器人发送“重置密码”。",
].join("\n");

const registerSuccessDefault = (password: string, loginUrl: string) => [
  "检测到当前账号未注册，已自动注册。",
  "账号是你的 QQ 号。",
  `初始密码：${password}`,
  "",
  formatPostingEntryGuidance(loginUrl),
].join("\n");

const registerSuccessStylish = [
  (password: string, loginUrl: string) => [
    "🎉 检测到当前账号未注册，已自动注册。",
    "账号是你的 QQ 号。",
    `初始密码：${password}`,
    "",
    formatPostingEntryGuidance(loginUrl),
  ].join("\n"),
  (password: string, loginUrl: string) => [
    "✅ 检测到当前账号未注册，已自动注册。",
    "账号是你的 QQ 号。",
    `初始密码：${password}`,
    "",
    formatPostingEntryGuidance(loginUrl),
  ].join("\n"),
  registerSuccessDefault,
];

export function formatRegisterSuccess(password: string, loginUrl: string, stylishEnabled = false): string {
  if (!stylishEnabled) return registerSuccessDefault(password, loginUrl);
  return pick(registerSuccessStylish)(password, loginUrl);
}

const registerAlreadyDefault = (loginUrl: string) => [
  "当前账号已经注册。",
  formatPostingEntryGuidance(loginUrl),
].join("\n\n");

const registerAlreadyStylish = [
  (loginUrl: string) => `📌 当前账号已经注册。\n\n${formatPostingEntryGuidance(loginUrl)}`,
  registerAlreadyDefault,
];

export function formatRegisterAlready(loginUrl: string, stylishEnabled = false): string {
  if (!stylishEnabled) return registerAlreadyDefault(loginUrl);
  return pick(registerAlreadyStylish)(loginUrl);
}

const registerExtendedDefault = (loginUrl: string) => [
  "已自动开通当前墙权限，登录密码沿用原账号。",
  formatPostingEntryGuidance(loginUrl),
].join("\n\n");

const registerExtendedStylish = [
  (loginUrl: string) => `🔓 已自动开通当前墙权限，登录密码沿用原账号。\n\n${formatPostingEntryGuidance(loginUrl)}`,
  registerExtendedDefault,
];

export function formatRegisterExtended(loginUrl: string, stylishEnabled = false): string {
  if (!stylishEnabled) return registerExtendedDefault(loginUrl);
  return pick(registerExtendedStylish)(loginUrl);
}

export function formatFirstPrivateMessageRegistrationNotice(
  result: { password: string | null; alreadyHadTenantAccess: boolean },
  loginUrl: string,
  stylishEnabled = false,
): string | null {
  if (result.alreadyHadTenantAccess) return null;
  return result.password
    ? formatRegisterSuccess(result.password, loginUrl, stylishEnabled)
    : formatRegisterExtended(loginUrl, stylishEnabled);
}

export function formatPrivatePostAutoRegistrationNotice(
  result: { password: string | null; alreadyHadTenantAccess: boolean },
  _loginUrl: string,
): string | null {
  if (result.alreadyHadTenantAccess) return null;
  if (result.password) {
    return `账号是你的 QQ 号，初始密码：${result.password}`;
  }
  return "登录密码沿用原账号。网页登录账号是你的 QQ 号。";
}

export function appendPrivateAutoReply(notice: string | null, reply: string): string | null {
  if (!notice) return null;
  const configuredReply = reply.trim();
  return configuredReply ? `${notice}\n\n${configuredReply}` : notice;
}

export function formatPrivatePostPublishModePrompt(stylishEnabled = false): string {
  if (!stylishEnabled) return privatePostPublishModeDefault;
  return pick(privatePostPublishModeStylish);
}

export function formatPendingPostLimitBlocked(pendingCount: number, limit: number): string {
  return `你还有 ${pendingCount} 条稿件待审核，当前校园墙最多同时保留 ${limit} 条待审核稿件。请等待审核完成后再投稿。`;
}

const privatePostStatusLabels: Record<string, string> = {
  pending_approval: "待审核",
  approved: "审核通过，等待发布",
  rejected: "审核未通过",
  cancelled: "已取消",
  publishing: "发布中",
  partially_failed: "部分发布失败",
  failed: "发布失败",
  published: "已发布",
  pending_recall: "撤回申请处理中",
  recalled: "已撤回",
};

export function formatPrivatePostStatus(status: string): string {
  return privatePostStatusLabels[status] ?? status;
}

export function formatPrivatePostHistory(items: Array<{ displayId: number; text: string; status: string; createdAt: string }>): string {
  if (items.length === 0) {
    return "您还没有投稿记录。发送“投稿”即可开始投稿。";
  }
  const lines = ["您最近的投稿："];
  for (const item of items) {
    const preview = escapeCqCode(item.text).replace(/\s+/g, " ").trim();
    const shortPreview = preview ? (preview.length > 36 ? `${preview.slice(0, 36)}…` : preview) : "（仅图片投稿）";
    lines.push("", `#${item.displayId}｜${formatPrivatePostStatus(item.status)}｜${item.createdAt}`, shortPreview);
  }
  lines.push("", "发送“撤回 编号”可取消自己的待审核稿件，或申请撤回自己的已发布稿件；如需附加理由，请使用“撤回 编号 理由”，例如“撤回 12 内容有误”。前缀 # 可省略。");
  return lines.join("\n");
}

export function formatPrivatePostWithdrawPrompt(items: Array<{ displayId: number; text: string; status: string; createdAt: string }>): string {
  if (items.length === 0) {
    return "当前没有可以取消或申请撤回的稿件。";
  }
  const lines = ["您当前已投稿或已审核通过的稿件："];
  for (const item of items) {
    const preview = escapeCqCode(item.text).replace(/\s+/g, " ").trim();
    const shortPreview = preview ? (preview.length > 36 ? `${preview.slice(0, 36)}…` : preview) : "（仅图片投稿）";
    lines.push("", `#${item.displayId}｜${formatPrivatePostStatus(item.status)}｜${item.createdAt}`, shortPreview);
  }
  lines.push(
    "",
    "请输入“撤回 编号 [理由]”，例如：撤回 12 内容有误。待审核稿件会直接取消，已发布稿件会提交撤回申请；审核通过待发布或发布中的稿件请等待发布完成后再申请。",
  );
  return lines.join("\n");
}

// ── 对话投稿正文编辑引导（选择模式后一次性提示） ──────

const privatePostBodyStartDefault = "请发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。";
const privatePostBodyStartAiDefault =
  privatePostBodyStartDefault;

const privatePostBodyStartStylish = [
  "📝 请发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。",
  "✏️ 可以开始发送内容了，完成后说“结束”。发送“撤回”可撤回上一条。",
  privatePostBodyStartDefault,
];
const privatePostBodyStartAiStylish = [
  ...privatePostBodyStartStylish,
  privatePostBodyStartAiDefault,
];

export function formatPrivatePostBodyStart(stylishEnabled = false, aiIntakeEnabled = false): string {
  if (aiIntakeEnabled) {
    if (!stylishEnabled) return privatePostBodyStartAiDefault;
    return pick(privatePostBodyStartAiStylish);
  }
  if (!stylishEnabled) return privatePostBodyStartDefault;
  return pick(privatePostBodyStartStylish);
}

// ── 对话投稿直接开始（触发后不再追问匿名/实名） ──────

function privatePostModeWord(anonymous: boolean): string {
  return anonymous ? "匿名" : "实名";
}

const privatePostDraftStartedPlain = (anonymous: boolean) =>
  `已开始收集稿件，当前按${privatePostModeWord(anonymous)}发布。直接发文字或图片补充内容：发「结束」提交，发「撤回」删上一条，发「取消」放弃；发「${anonymous ? "实名" : "匿名"}」可以随时切换。`;

const privatePostDraftStartedStylish = (anonymous: boolean) => [
  `📝 开始啦，当前按${privatePostModeWord(anonymous)}投稿~ 直接发内容，发「结束」提交，发「${anonymous ? "实名" : "匿名"}」可切换。`,
  `✨ 已经在收稿了（${privatePostModeWord(anonymous)}）。发「结束」提交，发「撤回」删上一条，想换方式就发「${anonymous ? "实名" : "匿名"}」。`,
  privatePostDraftStartedPlain(anonymous),
];

export function formatPrivatePostDraftStarted(anonymous: boolean, stylishEnabled = false): string {
  if (!stylishEnabled) return privatePostDraftStartedPlain(anonymous);
  return pick(privatePostDraftStartedStylish(anonymous));
}

// ── 对话投稿追加确认（简短版，不重复完整内容） ────────

const privatePostAppendAckDefault = "已添加，完成后说“结束”。发送“撤回”可撤回上一条。";

const privatePostAppendAckStylish = [
  "✅ 已添加，完成后说“结束”。发送“撤回”可撤回上一条。",
  "📎 已加入稿件，完成后说“结束”。发送“撤回”可撤回上一条。",
  privatePostAppendAckDefault,
];

export function formatPrivatePostAppendAck(stylishEnabled = false): string {
  if (!stylishEnabled) return privatePostAppendAckDefault;
  return pick(privatePostAppendAckStylish);
}

// ── 重置密码 ──────────────────────────────────────────

const resetPasswordDefault = (password: string) => `已经重置好啦，新密码：\n${password}`;

const resetPasswordStylish = [
  (password: string) => `🔑 密码已重置！新密码：\n${password}\n记在小本本上哦~`,
  (password: string) => `✅ 重置成功，新密码请查收：\n${password}\n下次别忘啦 😄`,
  resetPasswordDefault,
];

export function formatResetPassword(password: string, stylishEnabled = false): string {
  if (!stylishEnabled) return resetPasswordDefault(password);
  return pick(resetPasswordStylish)(password);
}

// ── Cookies 刷新成功 ──────────────────────────────────

const cookiesRefreshedDefault = (count: number) => `QZone cookies 已刷新（${count} 项）。`;

const cookiesRefreshedStylish = [
  (count: number) => `🍪 QZone cookies 刷新成功！共 ${count} 项已更新。`,
  (count: number) => `✅ cookies 已刷新（${count} 项），QZone 连接已恢复~`,
  (count: number) => `🔄 刷新完成！${count} 项 cookies 已就绪，可以继续发布了。`,
  cookiesRefreshedDefault,
];

export function formatCookiesRefreshed(count: number, stylishEnabled = false): string {
  if (!stylishEnabled) return cookiesRefreshedDefault(count);
  return pick(cookiesRefreshedStylish)(count);
}

const cookiesRefreshedInvalidDefault = (count: number, reason: string) =>
  `QZone cookies 已刷新（${count} 项），但登录态检测仍未通过：${reason}。请尝试 #扫码登录 或检查墙号登录状态。`;

const cookiesRefreshedInvalidStylish = [
  (count: number, reason: string) => `😥 cookies 刷新了（${count} 项），但 QZone 那边还是说没登录（${reason}）。试试 #扫码登录 或检查墙号登录状态吧。`,
  cookiesRefreshedInvalidDefault,
];

export function formatCookiesRefreshedInvalid(count: number, reason: string, stylishEnabled = false): string {
  if (!stylishEnabled) return cookiesRefreshedInvalidDefault(count, reason);
  return pick(cookiesRefreshedInvalidStylish)(count, reason);
}

const cookiesRefreshedUnverifiedDefault = (count: number) =>
  `QZone cookies 已刷新（${count} 项），但登录态检测暂时没有给出明确结果，系统会继续自动复查。`;

const cookiesRefreshedUnverifiedStylish = [
  (count: number) => `🍪 cookies 已刷新（${count} 项），不过检测接口这次没给出明确结果，稍后会继续自动复查~`,
  cookiesRefreshedUnverifiedDefault,
];

export function formatCookiesRefreshedUnverified(count: number, stylishEnabled = false): string {
  if (!stylishEnabled) return cookiesRefreshedUnverifiedDefault(count);
  return pick(cookiesRefreshedUnverifiedStylish)(count);
}

const cookiesAutoRefreshedDefault = () => `QZone cookies 已通过协议自动刷新。`;

const cookiesAutoRefreshedStylish = [
  () => `🤖 协议自动刷新完成，cookies 已更新~`,
  () => `🔄 系统已悄悄帮你刷新了 QZone cookies，后台一切正常~`,
  () => `✅ 自动刷新成功，QZone 的钥匙又到手了 🔑`,
  cookiesAutoRefreshedDefault,
];

export function formatCookiesAutoRefreshed(stylishEnabled = false): string {
  if (!stylishEnabled) return cookiesAutoRefreshedDefault();
  return pick(cookiesAutoRefreshedStylish)();
}

// ── Cookies 失效 ──────────────────────────────────────

const cookiesInvalidDefault = () =>
  `QQ空间cookies已失效，请 @ 并发送 #登录 或 #扫码登录 命令进行重新登录。`;

const cookiesInvalidStylish = [
  () => `🍪 不好了，QZone cookies 过期了……请 @ 我发 #登录 或 #扫码登录 续个命~`,
  () => `🔒 QZone 登录态已失效，发 #登录 或 #扫码登录 重新连一下吧。`,
  cookiesInvalidDefault,
];

const cookiesInvalidWithAutoRefreshFailedDefault = () =>
  `QQ空间cookies已失效，协议自动刷新也失败了，请 @ 并发送 #登录 或 #扫码登录 命令进行重新登录。`;

const cookiesInvalidWithAutoRefreshFailedStylish = [
  () => `😰 QZone cookies 挂了，连自动刷新都没救回来……麻烦 @ 我发 #登录 或 #扫码登录 手动抢救一下。`,
  () => `🚨 cookies 失效且自动刷新失败！请 @ 我发送 #登录 或 #扫码登录 手动处理。`,
  cookiesInvalidWithAutoRefreshFailedDefault,
];

export function formatCookiesInvalid(autoRefreshError?: string | null, stylishEnabled = false): string {
  if (autoRefreshError) return stylishEnabled ? pick(cookiesInvalidWithAutoRefreshFailedStylish)() : cookiesInvalidWithAutoRefreshFailedDefault();
  return stylishEnabled ? pick(cookiesInvalidStylish)() : cookiesInvalidDefault();
}

// ── 审核群操作反馈 ────────────────────────────────────

const reviewApprovedGroupDefault = (id: number) => `已通过 #${id}`;

const reviewApprovedGroupStylish = [
  (id: number) => `✅ 已通过 #${id}`,
  (id: number) => `👍 通过！#${id}`,
  reviewApprovedGroupDefault,
];

const reviewRejectedGroupDefault = (id: number, reason: string) => `已拒绝 #${id}，原因：${reason}`;

const reviewRejectedGroupStylish = [
  (id: number, reason: string) => `❌ 已拒绝 #${id}，原因：${reason}`,
  (id: number, reason: string) => `🚫 #${id} 未通过。原因：${reason}`,
  reviewRejectedGroupDefault,
];

export function formatReviewApprovedGroup(displayId: number, stylishEnabled = false): string {
  if (!stylishEnabled) return reviewApprovedGroupDefault(displayId);
  return pick(reviewApprovedGroupStylish)(displayId);
}

export function formatReviewRejectedGroup(displayId: number, reason: string, stylishEnabled = false): string {
  if (!stylishEnabled) return reviewRejectedGroupDefault(displayId, reason);
  return pick(reviewRejectedGroupStylish)(displayId, reason);
}

// ── 审核群新稿件通知 ──────────────────────────────────

export function formatNewPostReviewNotification(
  tenantName: string,
  displayId: number,
  authorDisplay: string,
  anonymous: boolean,
  qqUin: bigint | string,
  text: string,
  imageCount: number,
  channel: "web" | "private" = "web",
  publishMode: "single" | "accumulate" = "single",
  publishImmediately = false,
): string[] {
  const attachmentSummary = imageCount > 0 ? `图片：${imageCount} 张` : "图片：0 张";
  const channelLabel = channel === "private" ? "对话投稿" : "网页投稿";
  const publishLabel = publishMode === "accumulate"
    ? (publishImmediately ? "单发" : "批量")
    : "单发";
  const authorLine = anonymous
    ? `投稿人：匿名（QQ ${qqUin.toString()}）`
    : `投稿人：${escapeCqCode(authorDisplay)}（QQ ${qqUin.toString()}）`;

  return [
    `📮 ${escapeCqCode(tenantName)} 新稿件`,
    `编号：#${displayId}`,
    authorLine,
    `来源：${channelLabel}`,
    `发布：${publishLabel}`,
    attachmentSummary,
    "",
    escapeCqCode(text),
    "",
    `通过：#通过 ${displayId}`,
    `拒绝：#拒绝 <理由> ${displayId}`,
  ];
}

// ── 撤回请求审核群通知 ────────────────────────────────

export function formatRecallRequestNotification(
  displayId: number,
  authorName: string,
  qqUin: bigint | string,
  reason: string,
  stylishEnabled = false,
): string {
  const prefix = stylishEnabled ? "↩️ " : "";
  return [
    `${prefix}稿件申请撤回：#${displayId}`,
    `申请人：${escapeCqCode(authorName)}（QQ ${qqUin.toString()}）`,
    `理由：${escapeCqCode(reason)}`,
    `同意撤回：#撤回通过 ${displayId}`,
    `拒绝撤回：#撤回拒绝 <理由> ${displayId}`,
    "引用本消息回复“过/通过”可同意撤回，回复“拒/拒绝”可拒绝；也可以在稿件页面处理。",
    "同意后系统会把每个 QZone 发布目标设置为仅自己可见。",
  ].join("\n");
}

// ── 撤回完成审核群通知 ────────────────────────────────

const postRecalledGroupDefault = (id: number, count: number) =>
  `稿件已撤回：#${id}\n已处理发布目标：${count} 个`;

const postRecalledGroupStylish = [
  (id: number, count: number) => `🗑️ #${id} 已撤回，处理了 ${count} 个发布目标。`,
  (id: number, count: number) => `✅ 撤回完成：#${id}，共 ${count} 个目标已处理。`,
  postRecalledGroupDefault,
];

export function formatPostRecalledGroup(displayId: number, targetCount: number, stylishEnabled = false): string {
  if (!stylishEnabled) return postRecalledGroupDefault(displayId, targetCount);
  return pick(postRecalledGroupStylish)(displayId, targetCount);
}

// ── 撤回申请拒绝（审核群通知） ─────────────────────────

export function formatRecallRejectedNotification(displayId: number, reason: string, stylishEnabled = false): string {
  const prefix = stylishEnabled ? "🚫 " : "";
  return [
    `${prefix}撤回申请已拒绝：#${displayId}`,
    `状态已恢复为已发表。`,
    `理由：${reason}`,
  ].join("\n");
}

// ── 撤回失败（审核群通知） ────────────────────────────

export function formatRecallFailedNotification(
  displayId: number,
  failedResults: Array<{ targetName: string; qzoneTid: string | null; message: string }>,
  stylishEnabled = false,
): string {
  const prefix = stylishEnabled ? "❌ " : "";
  const lines = [
    `${prefix}稿件撤回失败：#${displayId}`,
    ...failedResults.map((r) => `${r.targetName}${r.qzoneTid ? ` / ${r.qzoneTid}` : ""}：${r.message}`),
  ];
  return lines.join("\n");
}

// ── 稿件取消通知 ──────────────────────────────────────

const postCancelledDefault = (id: number) => `稿件已取消：#${id}`;

const postCancelledStylish = [
  (id: number) => `🚫 稿件 #${id} 已取消。`,
  (id: number) => `已取消：#${id}`,
  postCancelledDefault,
];

export function formatPostCancelled(displayId: number, stylishEnabled = false): string {
  if (!stylishEnabled) return postCancelledDefault(displayId);
  return pick(postCancelledStylish)(displayId);
}

// ── 撤回私聊追加 ──────────────────────────────────────

const undoTextDefault = () => `已撤回最近追加的一段文字。`;

const undoTextStylish = [
  () => `↩️ 刚刚追加的文字已撤回~`,
  () => `已撤销上一段文字 ✅`,
  undoTextDefault,
];

const undoImageDefault = (count: number) => `已撤回最近追加的 ${count} 张图片。`;

const undoImageStylish = [
  (count: number) => `↩️ 已撤回刚才加的 ${count} 张图片~`,
  (count: number) => `🖼️ 已撤销 ${count} 张图片。`,
  undoImageDefault,
];

export function formatUndoText(stylishEnabled = false): string {
  if (!stylishEnabled) return undoTextDefault();
  return pick(undoTextStylish)();
}

export function formatUndoImages(count: number, stylishEnabled = false): string {
  if (!stylishEnabled) return undoImageDefault(count);
  return pick(undoImageStylish)(count);
}

// ── 重发入队 ──────────────────────────────────────────

const requeueDefault = (id: number) => `已重新加入发布队列：#${id}`;

const requeueStylish = [
  (id: number) => `🔄 #${id} 已重新入队，马上安排发布~`,
  (id: number) => `✅ 已重新加入队列：#${id}`,
  requeueDefault,
];

export function formatRequeue(displayId: number, stylishEnabled = false): string {
  if (!stylishEnabled) return requeueDefault(displayId);
  return pick(requeueStylish)(displayId);
}

// ── 扫码登录 ──────────────────────────────────────────

const qrLoginSuccessDefault = (count: number) => `扫码登录完成，QZone cookies 已刷新（${count} 项）。`;

const qrLoginSuccessStylish = [
  (count: number) => `✅ 扫码成功！QZone cookies 已刷新（${count} 项），又可以愉快地发稿了~`,
  (count: number) => `🎉 扫码登录完成！${count} 项 cookies 已更新，满血复活~`,
  qrLoginSuccessDefault,
];

export function formatQrLoginSuccess(count: number, stylishEnabled = false): string {
  if (!stylishEnabled) return qrLoginSuccessDefault(count);
  return pick(qrLoginSuccessStylish)(count);
}

const qrLoginTimeoutDefault = () => `扫码登录超时，请重新发送 #扫码登录。`;

const qrLoginTimeoutStylish = [
  () => `⏰ 二维码过期了……重新发一次 #扫码登录 试试~`,
  () => `😴 等了好久没扫上，再发一次 #扫码登录 吧。`,
  qrLoginTimeoutDefault,
];

export function formatQrLoginTimeout(stylishEnabled = false): string {
  if (!stylishEnabled) return qrLoginTimeoutDefault();
  return pick(qrLoginTimeoutStylish)();
}

// ── QZone 自动刷新原因 ────────────────────────────────

export function formatQZoneAutoRefreshReason(reason: string): string {
  if (reason === "publish_login_required") {
    return "发布时检测到登录态失效";
  }
  if (reason === "publish_preflight_invalid") {
    return "发布前发现登录态不可用";
  }
  if (reason === "admin_check") {
    return "后台手动检测发现登录态不可用";
  }
  if (reason === "review_group_refresh") {
    return "审核群刷新后检测登录态";
  }
  return "定时检测发现登录态失效";
}

// ── 对话投稿提示 ──────────────────────────────────────

const privatePostPublishModeDefault = "是否单发？回复“单发”立即单独发布，或“批量”等待与其他稿件合并发布。";
const privatePostPublishModeStylish = [
  "⚡ 是否单发？回复“单发”或“批量”。",
  "📦 请选择“单发”或“批量”。",
  privatePostPublishModeDefault,
];

const privatePostModeDefault = "请选择“匿名”或“实名”。";
const privatePostModeAiDefault =
  privatePostModeDefault;

const privatePostModeStylish = [
  "✨ 请选择“匿名”或“实名”。",
  "📝 请回复“匿名”或“实名”。",
  privatePostModeDefault,
];
const privatePostModeAiStylish = [
  ...privatePostModeStylish,
  privatePostModeAiDefault,
];

export function formatPrivatePostModePrompt(stylishEnabled = false, aiIntakeEnabled = false): string {
  if (aiIntakeEnabled) {
    if (!stylishEnabled) return privatePostModeAiDefault;
    return pick(privatePostModeAiStylish);
  }
  if (!stylishEnabled) return privatePostModeDefault;
  return pick(privatePostModeStylish);
}

// ── 对话投稿草稿提示 ──────────────────────────────────

const privatePostDraftDefault = "请继续发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。";
const privatePostDraftAiDefault =
  privatePostDraftDefault;

const privatePostDraftStylish = [
  "📎 请继续发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。",
  "还可以继续补充，完成后说“结束”。发送“撤回”可撤回上一条。",
  privatePostDraftDefault,
];
const privatePostDraftAiStylish = [
  ...privatePostDraftStylish,
  privatePostDraftAiDefault,
];

export function formatPrivatePostDraftPrompt(stylishEnabled = false, aiIntakeEnabled = false): string {
  if (aiIntakeEnabled) {
    if (!stylishEnabled) return privatePostDraftAiDefault;
    return pick(privatePostDraftAiStylish);
  }
  if (!stylishEnabled) return privatePostDraftDefault;
  return pick(privatePostDraftStylish);
}

// ── 对话投稿继续编辑提示 ──────────────────────────────

const privatePostContinueDefault = "请继续发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。";

const privatePostContinueStylish = [
  "📝 请继续发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。",
  "还可以继续补充，完成后说“结束”。发送“撤回”可撤回上一条。",
  privatePostContinueDefault,
];

export function formatPrivatePostContinuePrompt(stylishEnabled = false): string {
  if (!stylishEnabled) return privatePostContinueDefault;
  return pick(privatePostContinueStylish);
}

// ── 对话投稿最终确认 ──────────────────────────────────

function formatPrivatePostPreview(text: string, attachmentCount: number, anonymous?: boolean) {
  const trimmed = text.trim();
  const parts = ["请确认投稿内容："];
  if (trimmed) {
    parts.push("", trimmed);
  }
  if (attachmentCount > 0) {
    parts.push("", `图片：${attachmentCount} 张`);
  }
  if (anonymous !== undefined) {
    parts.push("", `投稿方式：${anonymous ? "匿名" : "实名"}`);
  }
  return parts.join("\n");
}

/** 二次确认提示：显示当前是匿名还是实名，避免用户到最后一步才发现投错身份。 */
export function formatPrivatePostConfirmPrompt(
  text: string,
  attachmentCount: number,
  aiIntakeEnabled = false,
  anonymous?: boolean,
): string {
  const actionHint = [
    "回复“确认”提交，回复“取消”放弃。",
    "需要修改可继续发送内容；发送“撤回”可撤回上一条。",
    ...(aiIntakeEnabled ? ["回复“修改”可以返回草稿。"] : []),
  ].join("\n");
  return [formatPrivatePostPreview(text, attachmentCount, anonymous), "", actionHint].join("\n");
}

// ── 对话投稿模式切换回执（关键词切换匿名/实名）──────────

const privatePostModeSelectedPlain = (anonymous: boolean) =>
  `已切换为${anonymous ? "匿名" : "实名"}投稿，继续发送正文或图片即可。`;

const privatePostModeSelectedStylish = [
  (anonymous: boolean) => `✨ 收到，已经切成${anonymous ? "匿名" : "实名"}投稿啦~ 继续发正文或图片就行`,
  (anonymous: boolean) => `✅ 已改为${anonymous ? "匿名" : "实名"}投稿，接着发内容吧`,
];

export function formatPrivatePostModeSelected(anonymous: boolean, stylishEnabled = false): string {
  if (!stylishEnabled) return privatePostModeSelectedPlain(anonymous);
  return pick(privatePostModeSelectedStylish)(anonymous);
}

/** 二次确认阶段补充正文/图片后的回执：既确认「真的收到了」，也给下一步。 */
export function formatPrivatePostConfirmAppendAck(text: string, attachmentCount: number, aiIntakeEnabled = false): string {
  const trimmed = text.trim();
  const summary = [
    trimmed ? `正文 ${trimmed.length} 字` : null,
    attachmentCount > 0 ? `图片 ${attachmentCount} 张` : null,
  ].filter(Boolean).join(" · ");
  const actionHint = aiIntakeEnabled
    ? "确认无误直接跟我说发布就行；还要改就继续发。"
    : "确认发布请发「确认」；还要改就继续发。";
  if (!trimmed && attachmentCount === 0) {
    return [`已补充：${summary || "内容已更新"}`, "", "请发送正文或图片。"].join("\n");
  }
  return [`已补充：${summary || "内容已更新"}`, "", actionHint].join("\n");
}

// ── 对话投稿取消提示 ──────────────────────────────────

const privatePostCancelledDefault = "已取消本次投稿。";

const privatePostCancelledStylish = [
  "🗑️ 已取消本次投稿。",
  "✅ 已取消本次投稿。",
  privatePostCancelledDefault,
];

export function formatPrivatePostCancelled(stylishEnabled = false): string {
  if (!stylishEnabled) return privatePostCancelledDefault;
  return pick(privatePostCancelledStylish);
}

// ── 对话投稿帮助 ──────────────────────────────────────

/** 关键词太长时只列前几个，避免一条私信长得没法读。 */
function describeKeywords(keywords: string[] | undefined, fallback: string[], limit = 4): string {
  const cleaned = (keywords ?? fallback)
    .map((keyword) => keyword.trim())
    .filter(Boolean);
  if (cleaned.length === 0) return "";
  const shown = cleaned.slice(0, limit).join(" / ");
  return cleaned.length > limit ? `${shown} 等` : shown;
}

function privateHelpLines(keywords: PrivatePostKeywords): string[] {
  const start = describeKeywords(keywords.start, DEFAULT_PRIVATE_POST_KEYWORDS.start);
  const anonymous = describeKeywords(keywords.anonymous, DEFAULT_PRIVATE_POST_KEYWORDS.anonymous, 3);
  const realname = describeKeywords(keywords.realname, DEFAULT_PRIVATE_POST_KEYWORDS.realname, 3);
  const undo = describeKeywords(keywords.undo, DEFAULT_PRIVATE_POST_KEYWORDS.undo, 3);
  const finish = describeKeywords(keywords.finish, DEFAULT_PRIVATE_POST_KEYWORDS.finish, 3);
  const cancel = describeKeywords(keywords.cancel, DEFAULT_PRIVATE_POST_KEYWORDS.cancel, 3);
  const confirm = describeKeywords(keywords.confirm, DEFAULT_PRIVATE_POST_KEYWORDS.confirm, 4);

  const lines: string[] = ["可用指令：", ""];
  lines.push("【投稿】");
  if (start) lines.push(`· ${start}：开始对话投稿，下一句发正文或图片`);
  lines.push("· 单发 / 批量 —— 按提示选择发布方式");
  const modeWords = [anonymous && `匿名（${anonymous}）`, realname && `实名（${realname}）`].filter(Boolean).join(" / ");
  if (modeWords) lines.push(`· ${modeWords} —— 选择投稿方式，默认匿名`);
  if (undo) lines.push(`· ${undo} —— 删掉上一条内容`);
  if (finish) lines.push(`· ${finish} —— 提交稿件，发出前会先请你确认`);
  if (cancel) lines.push(`· ${cancel} —— 放弃这次投稿`);
  if (confirm) lines.push(`· ${confirm} —— 确认发布`);

  lines.push("", "【自己的稿件】");
  lines.push("· 稿件：查看最近 5 条投稿");
  lines.push("· 撤回：查看可处理稿件");
  lines.push("· 撤回 编号 [理由]：取消或申请撤回自己的稿件，例如“撤回 12 内容有误”");
  lines.push("· #取消 <稿件编号> —— 取消还在审核中的稿件");
  lines.push("· #撤回 <稿件编号> —— 申请撤回已发布的稿件，审核通过后设为仅自己可见");
  lines.push("· #撤回 <理由> <稿件编号> —— 连同理由一起申请，例如「#撤回 发错图了 42」");

  lines.push("", "【账号】");
  lines.push("· 首次给墙号发私聊消息时，系统会自动注册本校园墙的 Campux 账号");
  lines.push("· 重置密码：重置登录密码");
  lines.push("· 也可以登录网站投稿：https://xxyg.cuteyuchen.top");
  lines.push("· 网页登录账号是你的 QQ 号，密码是机器人回复的密码，不是 QQ 密码。");

  lines.push("", "【提示】");
  lines.push("· 不带 # 的关键词可以在管理端的对话投稿设置里改成你们墙习惯的说法");
  lines.push("· 稿件编号就是稿件列表里显示的编号；想再看这份说明，发送「指令」「帮助」或 help");
  return lines;
}

export function formatPrivateHelp(stylishEnabled = false, keywords: PrivatePostKeywords = DEFAULT_PRIVATE_POST_KEYWORDS): string {
  const trigger = keywords.start.includes("投稿") ? "投稿" : keywords.start[0] ?? "#投稿";
  const guidance = formatPostingEntryGuidance("https://xxyg.cuteyuchen.top", trigger);
  return `${stylishEnabled ? "📮 " : ""}${guidance}\n发送“指令”查看全部功能。`;
}

export function formatPrivateCommandHelp(stylishEnabled = false, keywords: PrivatePostKeywords = DEFAULT_PRIVATE_POST_KEYWORDS): string {
  const menu = privateHelpLines(keywords).join("\n");
  return stylishEnabled ? `📋 ${menu}` : menu;
}

const legacyPrivateAutoRegistrationReply = "首次私聊会自动注册 Campux 账号。\n发送 #投稿 开始投稿。\n忘记密码时，请发送 #重置密码 获取新密码。";
const compactPrivateHelpReply = "发送“投稿”开始对话投稿。\n也可以登录网站投稿：https://xxyg.cuteyuchen.top";
const websiteFirstPrivateHelpReply = [
  "发送“投稿”开始对话投稿。",
  "网站投稿：https://xxyg.cuteyuchen.top",
  "发送“指令”查看全部功能。",
].join("\n");
const verbosePrivateHelpMarkers = [
  "西峡一高表白墙自助投稿助手",
  "首次发送任意文字会自动注册当前墙",
  "发送“稿件”或“历史投稿”",
  "如有系统使用问题，请联系 QQ 1249882361",
];

export function formatConfiguredPrivateHelp(
  configured: string | null | undefined,
  stylishEnabled = false,
  keywords?: PrivatePostKeywords,
): string {
  const normalized = configured?.trim();
  if (!normalized
    || normalized === legacyPrivateAutoRegistrationReply
    || normalized === compactPrivateHelpReply
    || normalized === websiteFirstPrivateHelpReply
    || verbosePrivateHelpMarkers.every((marker) => normalized.includes(marker))) {
    return formatPrivateHelp(stylishEnabled, keywords);
  }
  return normalized;
}

// ── 私信回复 ──────────────────────────────────────────

const privateReplySentDefault = (nickname: string, qqUin: string) =>
  `已回复 ${nickname}（${qqUin}）`;

const privateReplySentStylish = [
  (nickname: string, qqUin: string) => `✅ 已回复 ${nickname}（${qqUin}）`,
  (nickname: string, qqUin: string) => `💬 回复已送达 ${nickname}（${qqUin}）`,
  privateReplySentDefault,
];

export function formatPrivateReplySent(nickname: string, qqUin: string, stylishEnabled = false): string {
  if (!stylishEnabled) return privateReplySentDefault(nickname, qqUin);
  return pick(privateReplySentStylish)(nickname, qqUin);
}

const privateReplyReceivedDefault = (text: string) =>
  `📩 管理员回复：\n${text}`;

const privateReplyReceivedStylish = [
  (text: string) => `📬 管理员给你回信啦：\n${text}`,
  (text: string) => `💬 来自管理员的回复：\n${text}`,
  privateReplyReceivedDefault,
];

export function formatPrivateReplyReceived(text: string, stylishEnabled = false): string {
  if (!stylishEnabled) return privateReplyReceivedDefault(text);
  return pick(privateReplyReceivedStylish)(text);
}

const privateReplyNoTargetDefault = () => `请引用转发的私信消息后发送 #回复 <内容> 来回复用户。`;

const privateReplyNoTargetStylish = [
  () => `🤔 请先引用转发的私信消息，再发 #回复 <内容> 来回复对方~`,
  () => `💡 引用一条转发的私信消息，发送 #回复 <内容> 即可回复用户。`,
  privateReplyNoTargetDefault,
];

export function formatPrivateReplyNoTarget(stylishEnabled = false): string {
  if (!stylishEnabled) return privateReplyNoTargetDefault();
  return pick(privateReplyNoTargetStylish)();
}

// ── 意见反馈回复（站内回复 → 审核群提醒） ─────────────

export function formatFeedbackUserReplyNotice(input: {
  feedbackContent: string;
  userNickname: string;
  qqUin: string;
  recentMessages: Array<{ role: "user" | "admin"; content: string }>;
}): string {
  const nickname = escapeCqCode(input.userNickname);
  const feedbackContent = escapeCqCode(input.feedbackContent);
  const lines = [
    `【意见有新回复】${nickname}（QQ ${input.qqUin}）`,
    `意见：${feedbackContent}`,
    "最近对话：",
  ];
  const recent = input.recentMessages.slice(-5);
  if (recent.length === 0) {
    lines.push("（暂无对话记录）");
  } else {
    recent.forEach((message, index) => {
      const who = message.role === "admin" ? "管理员" : "用户";
      lines.push(`${index + 1}. ${who}: ${escapeCqCode(message.content)}`);
    });
  }
  return lines.join("\n");
}

// ── 好友数量查询 ──────────────────────────────────────

const friendCountDefault = (displayName: string, count: number) =>
  `📊 ${displayName} 当前好友数量：${count}`;

const friendCountStylish = [
  (displayName: string, count: number) => `👥 ${displayName} 的好友列表：共 ${count} 位好友`,
  (displayName: string, count: number) => `🤝 ${displayName} 当前有 ${count} 位好友~`,
  friendCountDefault,
];

export function formatFriendCount(displayName: string, count: number, stylishEnabled = false): string {
  if (!stylishEnabled) return friendCountDefault(displayName, count);
  return pick(friendCountStylish)(displayName, count);
}

// ── 直接发布成功（审核群 #发布 命令） ──────────────────

const botPublishSuccessDefault = (qzoneTid?: string) =>
  qzoneTid ? `✅ 已发布到 QQ 空间！(tid:${qzoneTid})` : `✅ 已发布到 QQ 空间！`;

const botPublishSuccessStylish = [
  (qzoneTid?: string) => qzoneTid ? `📢 发布成功！内容已推送至 QQ 空间~ (tid:${qzoneTid})` : `📢 发布成功！内容已推送至 QQ 空间~`,
  (qzoneTid?: string) => qzoneTid ? `✍️ 内容已经发出去啦，回复 #撤回 可以撤回这条说说~ (tid:${qzoneTid})` : `✍️ 内容已经发出去啦，等着大家围观吧~`,
  (qzoneTid?: string) => qzoneTid ? `📯 号外号外！已发布到 QQ 空间~ (tid:${qzoneTid})` : `📯 号外号外！已发布到 QQ 空间~`,
  botPublishSuccessDefault,
];

export function formatBotPublishSuccess(stylishEnabled = false, qzoneTid?: string): string {
  if (!stylishEnabled) return botPublishSuccessDefault(qzoneTid);
  return pick(botPublishSuccessStylish)(qzoneTid);
}

// ── 直接发布撤回成功（审核群 #撤回 命令） ─────────────

const botRecallSuccessDefault = () =>
  `✅ 已撤回，QQ 空间说说已设为仅自己可见。`;

const botRecallSuccessStylish = [
  () => `🗑️ 已撤回！说说已从空间隐藏~`,
  () => `↩️ 撤回成功，相关内容已设为仅自己可见。`,
  () => `✅ 搞定！那条说说已经安静地藏起来啦~`,
  botRecallSuccessDefault,
];

export function formatBotRecallSuccess(stylishEnabled = false): string {
  if (!stylishEnabled) return botRecallSuccessDefault();
  return pick(botRecallSuccessStylish)();
}

// ── 直接发布撤回失败 ─────────────────────────────────

const botRecallFailedDefault = (reason: string) =>
  `❌ 撤回失败：${reason}`;

const botRecallFailedStylish = [
  (reason: string) => `😵 撤回翻车了…… ${reason}`,
  (reason: string) => `🚫 撤回失败：${reason}`,
  botRecallFailedDefault,
];

export function formatBotRecallFailed(reason: string, stylishEnabled = false): string {
  if (!stylishEnabled) return botRecallFailedDefault(reason);
  return pick(botRecallFailedStylish)(reason);
}

// ── 直接发布帮助提示（审核群 #发布 命令） ───────────────

const botPublishHelpDefault = () =>
  `发送 #发布 <内容> 来直接发布文字到 QQ 空间，图文一起发送时图片也会一起发布。`;

const botPublishHelpStylish = [
  () => `📝 想发点东西？试试 #发布 今天天气真不错~ 带上图片也能一起发~`,
  () => `💡 用 #发布 <内容> 可以直接发布文字和图片到 QQ 空间哦~`,
  botPublishHelpDefault,
];

export function formatBotPublishHelp(stylishEnabled = false): string {
  if (!stylishEnabled) return botPublishHelpDefault();
  return pick(botPublishHelpStylish)();
}

// ── 解封 ──────────────────────────────────────────

const unbanSuccessDefault = (qqUin: string) => `已解封 QQ ${qqUin}`;

const unbanSuccessStylish = [
  (qqUin: string) => `🔓 已为 QQ ${qqUin} 解除封禁，欢迎回来~`,
  (qqUin: string) => `✅ 解封成功！QQ ${qqUin} 现在可以正常使用啦~`,
  (qqUin: string) => `🎉 QQ ${qqUin} 已解封，自由啦~`,
  unbanSuccessDefault,
];

const unbanNotFoundDefault = (qqUin: string) => `未找到 QQ ${qqUin} 的封禁记录`;

const unbanNotFoundStylish = [
  (qqUin: string) => `🔍 没有找到 QQ ${qqUin} 的封禁记录，可能是没有被封禁哦~`,
  (qqUin: string) => `🤔 QQ ${qqUin} 似乎没有被封禁，无需解封~`,
  unbanNotFoundDefault,
];

export function formatUnbanSuccess(qqUin: string, stylishEnabled = false): string {
  if (!stylishEnabled) return unbanSuccessDefault(qqUin);
  return pick(unbanSuccessStylish)(qqUin);
}

export function formatUnbanNotFound(qqUin: string, stylishEnabled = false): string {
  if (!stylishEnabled) return unbanNotFoundDefault(qqUin);
  return pick(unbanNotFoundStylish)(qqUin);
}

// ── 封禁/解封通知（发给用户的私信）────────────────────

export function formatBanNotify(tenantName: string, reason: string, endsAt: Date): string {
  const remaining = Math.ceil((endsAt.getTime() - Date.now()) / (60 * 60 * 1000));
  if (remaining > 1) {
    return `你的账号在「${tenantName}」中被封禁，原因：${reason}，预计 ${remaining} 小时后解封。`;
  }
  return `你的账号在「${tenantName}」中被封禁，原因：${reason}，预计 1 小时内解封。`;
}

export function formatUnbanNotify(tenantName: string): string {
  return `你的账号在「${tenantName}」中已被解封，现在可以正常使用。`;
}

// ── Bot 连接 / QZone 登录态监控 ───────────────────────

type BotHealthMessageInput = {
  botName: string;
  botQqUin: string;
  reason: string;
  startedAt: Date;
  endedAt?: Date;
  durationMs?: number;
  pendingMessageCount: number;
  combined?: boolean;
};

export function formatBotConnectionOffline(input: BotHealthMessageInput): string {
  return [
    "OneBot 连接故障告警",
    `机器人：${input.botName} / QQ ${input.botQqUin}`,
    `故障开始：${formatHealthDate(input.startedAt)}`,
    `原因：${input.reason}`,
    `待处理消息：${input.pendingMessageCount} 条`,
    "系统将在连接恢复后自动补偿离线消息。",
  ].join("\n");
}

export function formatBotConnectionRecovered(input: BotHealthMessageInput): string {
  return [
    input.combined ? "OneBot 连接故障已恢复" : "OneBot 连接恢复通知",
    `机器人：${input.botName} / QQ ${input.botQqUin}`,
    `故障时间段：${formatHealthDate(input.startedAt)} ${input.endedAt ? `至 ${formatHealthDate(input.endedAt)}` : "至今"}`,
    `持续时长：${formatHealthDuration(input.durationMs ?? 0)}`,
    `待处理消息：${input.pendingMessageCount} 条`,
    "已恢复接收，正在按顺序补偿处理消息。",
  ].join("\n");
}

export function formatQZoneSessionInvalid(input: BotHealthMessageInput): string {
  return [
    "QZone 登录态不可用告警",
    `机器人：${input.botName} / QQ ${input.botQqUin}`,
    `首次发现：${formatHealthDate(input.startedAt)}`,
    `原因：${input.reason}`,
    `待处理消息：${input.pendingMessageCount} 条`,
    "请重新登录或等待协议自动刷新。",
  ].join("\n");
}

export function formatQZoneSessionRecovered(input: BotHealthMessageInput): string {
  return [
    input.combined ? "QZone 登录态故障已恢复" : "QZone 登录态恢复通知",
    `机器人：${input.botName} / QQ ${input.botQqUin}`,
    `故障时间段：${formatHealthDate(input.startedAt)} ${input.endedAt ? `至 ${formatHealthDate(input.endedAt)}` : "至今"}`,
    `持续时长：${formatHealthDuration(input.durationMs ?? 0)}`,
    `待处理消息：${input.pendingMessageCount} 条`,
    "等待中的发布任务会自动恢复。",
  ].join("\n");
}

export function formatBotMessageReplayFailed(input: { botName: string; botQqUin: string; error: string; pendingMessageCount: number }): string {
  return [
    "OneBot 离线消息补偿失败",
    `机器人：${input.botName} / QQ ${input.botQqUin}`,
    `错误：${input.error}`,
    `待处理/失败消息：${input.pendingMessageCount} 条`,
    "请到管理后台点击“重试失败消息”。",
  ].join("\n");
}

function formatHealthDate(value: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(value);
}

function formatHealthDuration(durationMs: number) {
  const totalMinutes = Math.max(0, Math.floor(durationMs / 60_000));
  if (totalMinutes < 60) {
    return `${Math.max(1, totalMinutes)} 分钟`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes > 0 ? `${hours} 小时 ${minutes} 分钟` : `${hours} 小时`;
}

// ── 审核队列 ──────────────────────────────────────────

export type ReviewQueueItem = {
  displayId: number;
  authorName: string;
  authorQqUin: string;
  anonymous: boolean;
  text: string;
  imageCount: number;
  createdAt: Date;
};

export const reviewQueueDefaultDisplayLimit = 100;
export const reviewQueueMessageMaxChars = 2500;

function formatReviewQueueDuration(createdAt: Date, now: Date) {
  const minutes = Math.max(0, Math.floor((now.getTime() - createdAt.getTime()) / 60_000));
  if (minutes < 60) {
    return `${Math.max(1, minutes)}分`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes > 0 ? `${hours}小时${remainingMinutes}分` : `${hours}小时`;
}

function formatReviewQueueContent(text: string) {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "（无文字）";
  }
  // 审核队列消息会直接发到 QQ 群或私聊，投稿正文里的 [CQ:...] 必须转义，
  // 否则代码区内被放行的 CQ 码会被 OneBot 解析成真实消息段。
  return escapeCqCode(normalized);
}

function formatReviewQueueLine(item: ReviewQueueItem, index: number, now: Date) {
  const authorName = escapeCqCode(item.authorName || "未命名");
  const imageLabel = item.imageCount > 0 ? `图 ${item.imageCount}` : "无图";
  const anonymousLabel = item.anonymous ? "匿名" : "实名";
  return `${index + 1}. #${item.displayId} 等待 ${formatReviewQueueDuration(item.createdAt, now)}｜${authorName}(${item.authorQqUin})｜${anonymousLabel}｜${imageLabel}｜${formatReviewQueueContent(item.text)}`;
}

export function formatReviewQueue(items: ReviewQueueItem[], now = new Date(), hiddenCount = 0): string[] {
  if (items.length === 0 && hiddenCount <= 0) {
    return ["当前没有待审核稿件"];
  }
  const total = items.length + Math.max(0, hiddenCount);
  const lines = [`当前待审核队列：${total} 条`];
  lines.push(...items.map((item, index) => formatReviewQueueLine(item, index, now)));
  if (hiddenCount > 0) {
    lines.push(`还有 ${hiddenCount} 条未展示，请到后台审核页查看完整队列。`);
  }
  lines.push("", "操作：#通过 <稿件id> / #拒绝 <理由> <稿件id>");
  return lines;
}

export function formatReviewQueueMessages(items: ReviewQueueItem[], now = new Date(), hiddenCount = 0, maxChars = reviewQueueMessageMaxChars): string[] {
  return chunkReviewQueueLines(formatReviewQueue(items, now, hiddenCount), maxChars);
}

export function formatReviewQueueReminder(items: ReviewQueueItem[], thresholdHours: number, now = new Date(), hiddenCount = 0): string[] {
  if (items.length === 0 && hiddenCount <= 0) {
    return ["审核队列提醒：当前没有超时待审核稿件。"];
  }
  const total = items.length + Math.max(0, hiddenCount);
  const lines = [
    `审核队列提醒：有 ${total} 条稿件已等待超过 ${thresholdHours} 小时，请尽快处理。`,
    ...items.map((item, index) => formatReviewQueueLine(item, index, now)),
  ];
  if (hiddenCount > 0) {
    lines.push(`还有 ${hiddenCount} 条未展示，请到后台审核页查看完整队列。`);
  }
  lines.push("", "操作：#审核队列 查看全部待审核稿件。");
  return lines;
}

export function formatReviewQueueReminderMessages(items: ReviewQueueItem[], thresholdHours: number, now = new Date(), hiddenCount = 0, maxChars = reviewQueueMessageMaxChars): string[] {
  return chunkReviewQueueLines(formatReviewQueueReminder(items, thresholdHours, now, hiddenCount), maxChars);
}

function chunkReviewQueueLines(lines: string[], maxChars: number): string[] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let currentLength = 0;
  for (const line of lines) {
    const nextLength = currentLength + line.length + (current.length > 0 ? 1 : 0);
    if (current.length > 0 && nextLength > maxChars) {
      chunks.push(current);
      current = [];
      currentLength = 0;
    }
    current.push(line);
    currentLength += line.length + (current.length > 1 ? 1 : 0);
  }
  if (current.length > 0) {
    chunks.push(current);
  }
  if (chunks.length <= 1) {
    return [lines.join("\n")];
  }
  return chunks.map((chunk, index) => [`（${index + 1}/${chunks.length}）`, ...chunk].join("\n"));
}
