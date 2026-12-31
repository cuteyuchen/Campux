import { describe, expect, test } from "bun:test";

import { buildReviewQueueReminderMessages } from "../runtime/review-queue";
import {
  formatFirstPrivateMessageRegistrationNotice,
  appendPrivateAutoReply,
  formatConfiguredPrivateHelp,
  formatPrivateCommandHelp,
  formatPrivateHelp,
  formatPrivatePostAutoRegistrationNotice,
  formatPrivatePostAppendAck,
  formatPrivatePostBodyStart,
  formatPrivatePostCancelled,
  formatPrivatePostConfirmPrompt,
  formatPrivatePostContinuePrompt,
  formatPrivatePostDraftPrompt,
  formatPrivatePostHistory,
  formatPrivatePostModePrompt,
  formatPrivatePostPublishModePrompt,
  formatPendingPostLimitBlocked,
  formatPrivatePostWithdrawPrompt,
  formatRecallRequestNotification,
  formatPrivatePostModeSelected,
  formatPrivatePostDraftStarted,
  formatPublishSuccess,
  formatPublishRetryScheduled,
  formatNewPostReviewNotification,
  formatRecallSuccess,
  formatRegisterAlready,
  formatRegisterExtended,
  formatRegisterSuccess,
  formatReviewApproved,
  formatReviewQueue,
  formatReviewQueueMessages,
  formatReviewQueueReminder,
  formatReviewQueueReminderMessages,
  formatReviewRejected,
  formatSubmissionSuccess,
  type ReviewQueueItem,
} from "./bot-messages";

const loginUrl = "https://wall.campux.top/login";

function expectPostingEntryGuidance(message: string) {
  expect(message).toContain(loginUrl);
  expect(message).toContain("对话投稿");
  expect(message).toContain("也可以登录网站投稿");
  expect(message).toContain("账号是你的 QQ 号");
}

describe("bot registration messages", () => {
  test("new-account notice only includes the initial password and two posting entries", () => {
    const originalRandom = Math.random;
    try {
      for (const stylishEnabled of [false, true]) {
        for (const randomValue of [0, 0.4, 0.8]) {
          Math.random = () => randomValue;
          const message = formatRegisterSuccess("InitPass9", loginUrl, stylishEnabled);

          expect(message).toContain("InitPass9");
          expect(message).toContain("已自动注册");
          expect(message).toContain("账号是你的 QQ 号");
          expect(message).toContain("不是 QQ 密码");
          expect(message).toContain("重置密码");
          expectPostingEntryGuidance(message);
        }
      }
    } finally {
      Math.random = originalRandom;
    }
  });

  test("existing account extended to this wall gets the login link without a new password", () => {
    const message = formatRegisterExtended(loginUrl, false);

    expect(message).toContain("沿用原账号");
    expectPostingEntryGuidance(message);
  });

  test("explicit registration command for an existing member still gives the login link", () => {
    expectPostingEntryGuidance(formatRegisterAlready(loginUrl, false));
  });

  test("default help only adds the command-menu entry", () => {
    const originalRandom = Math.random;
    try {
      for (const stylishEnabled of [false, true]) {
        for (const randomValue of [0, 0.5, 0.9]) {
          Math.random = () => randomValue;
          const message = formatPrivateHelp(stylishEnabled);

          expect(message).toContain("发送“投稿”开始对话投稿");
          expect(message).toContain("也可以登录网站投稿");
          expect(message).toContain("xxyg.cuteyuchen.top");
          expect(message).toContain("账号是你的 QQ 号");
          expect(message).toContain("发送“指令”查看全部功能");
          expect(message).not.toContain("稿件：");
          expect(message).not.toContain("撤回：");
          expect(message).not.toContain("自动注册");
          expect(message).not.toContain("#注册账号");
        }
      }
    } finally {
      Math.random = originalRandom;
    }
  });

  test("help lists commands with usage, including how to ask for help again", () => {
    const message = formatPrivateCommandHelp(false);

    expect(message).toContain("help");
    expect(message).toContain("墙墙投稿 / 投稿 / 墙墙 / 墙 等");
    expect(message).toContain("#取消 <稿件编号>");
    expect(message).toContain("#撤回 <稿件编号>");
    expect(message).toContain("#撤回 <理由> <稿件编号>");
    expect(message).toContain("确认发布");
  });

  test("help follows the keywords configured on the admin side", () => {
    const message = formatPrivateCommandHelp(false, {
      start: ["开个稿", "投个稿"],
      anonymous: ["别写我"],
      realname: ["写我"],
      cancel: ["不投了"],
      finish: ["就这样"],
      undo: ["上一句删掉"],
      confirm: ["发出去"],
    });

    expect(message).toContain("开个稿 / 投个稿");
    expect(message).toContain("匿名（别写我）");
    expect(message).toContain("实名（写我）");
    expect(message).toContain("不投了");
    expect(message).toContain("就这样");
    expect(message).toContain("上一句删掉");
    expect(message).toContain("发出去");
    expect(message).not.toContain("墙墙投稿");
  });

  test("first private message only announces registration when access was created", () => {
    expect(formatFirstPrivateMessageRegistrationNotice({ password: "InitPass9", alreadyHadTenantAccess: false }, loginUrl, false))
      .toContain("InitPass9");
    expect(formatFirstPrivateMessageRegistrationNotice({ password: null, alreadyHadTenantAccess: false }, loginUrl, false))
      .toContain("沿用原账号");
    expect(formatFirstPrivateMessageRegistrationNotice({ password: null, alreadyHadTenantAccess: true }, loginUrl, false))
      .toBeNull();
  });

  test("posting auto-registration notice only appends password", () => {
    const message = formatPrivatePostAutoRegistrationNotice({ password: "InitPass9", alreadyHadTenantAccess: false }, loginUrl);
    expect(message).toContain("账号是你的 QQ 号，初始密码：InitPass9");
    expect(message).not.toContain("登录网站投稿");
    expect(message).not.toContain("检测到当前账号未注册");
    expect(message).not.toContain("当前对话投稿流程已开始");
    expect(formatPrivatePostAutoRegistrationNotice({ password: null, alreadyHadTenantAccess: true }, loginUrl)).toBeNull();
  });

  test("auto-registration notice preserves the configured automatic reply", () => {
    const notice = formatPrivatePostAutoRegistrationNotice({ password: "InitPass9", alreadyHadTenantAccess: false }, loginUrl);
    expect(appendPrivateAutoReply(notice, "自定义自动回复")).toContain("初始密码：InitPass9");
    expect(appendPrivateAutoReply(notice, "自定义自动回复")).toContain("自定义自动回复");
  });

  test("legacy first-private auto-registration copy is replaced by the current help", () => {
    const legacy = "首次私聊会自动注册 Campux 账号。\n发送 #投稿 开始投稿。\n忘记密码时，请发送 #重置密码 获取新密码。";
    const compact = "发送“投稿”开始对话投稿。\n也可以登录网站投稿：https://xxyg.cuteyuchen.top";
    const websiteFirst = "发送“投稿”开始对话投稿。\n网站投稿：https://xxyg.cuteyuchen.top\n发送“指令”查看全部功能。";
    const verbose = "西峡一高表白墙自助投稿助手\n首次发送任意文字会自动注册当前墙，机器人会回复初始密码。\n发送“稿件”或“历史投稿”可查看最近 5 条投稿及状态。\n如有系统使用问题，请联系 QQ 1249882361。";
    expect(formatConfiguredPrivateHelp(legacy, false)).toBe(formatPrivateHelp(false));
    expect(formatConfiguredPrivateHelp(compact, false)).toBe(formatPrivateHelp(false));
    expect(formatConfiguredPrivateHelp(websiteFirst, false)).toBe(formatPrivateHelp(false));
    expect(formatConfiguredPrivateHelp(verbose, false)).toBe(formatPrivateHelp(false));
    expect(formatConfiguredPrivateHelp("自定义回复", false)).toBe("自定义回复");
  });

  test("command help lists global and in-flow commands", () => {
    const message = formatPrivateCommandHelp(false);

    expect(message).toContain("墙墙投稿 / 投稿 / 墙墙 / 墙 等：开始对话投稿");
    expect(message).toContain("稿件：查看最近 5 条投稿");
    expect(message).toContain("撤回：查看可处理稿件");
    expect(message).toContain("撤回 编号 [理由]");
    expect(message).toContain("撤回 12 内容有误");
    expect(message).not.toContain("撤回+编号+理由");
    expect(message).toContain("重置密码：重置登录密码");
    for (const command of ["匿名", "实名", "撤回", "结束", "确认", "取消", "单发", "批量"]) {
      expect(message).toContain(command);
    }
    expect(message).toContain("网页登录账号是你的 QQ 号");
    expect(message).not.toContain("所有指令均不需要 #");
  });
});

describe("bot private post messages", () => {
  test("explains the next action for non-AI intake", () => {
    const message = formatPrivatePostBodyStart(false, false);

    expect(message).toBe("请发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。");
    expect(message).toContain("撤回");
    expect(message).not.toContain("取消");
    expect(message).not.toContain("默认文字");
    expect(message).not.toContain("#");
  });

  test("uses semantic edit-state copy for AI intake", () => {
    const message = formatPrivatePostBodyStart(false, true);

    expect(message).toBe("请发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。");
  });

  test("uses semantic stylish edit-state copy for AI intake", () => {
    const originalRandom = Math.random;
    try {
      for (const value of [0, 0.3, 0.6, 0.9]) {
        Math.random = () => value;
        const message = formatPrivatePostBodyStart(true, true);

        expect(message).toContain("结束");
        expect(message).toContain("撤回");
        expect(message).not.toContain("取消");
        expect(message).not.toContain("默认文字");
      }
    } finally {
      Math.random = originalRandom;
    }
  });

  test("uses semantic draft copy for AI intake", () => {
    const message = formatPrivatePostDraftPrompt(false, true);

    expect(message).toBe("请继续发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。");
  });

  test("uses semantic stylish draft copy for AI intake", () => {
    const originalRandom = Math.random;
    try {
      for (const value of [0, 0.45, 0.9]) {
        Math.random = () => value;
        const message = formatPrivatePostDraftPrompt(true, true);

        expect(message).toContain("结束");
        expect(message).toContain("撤回");
        expect(message).not.toContain("取消");
        expect(message).not.toContain("默认文字");
      }
    } finally {
      Math.random = originalRandom;
    }
  });

  test("uses semantic confirmation copy for AI intake", () => {
    const message = formatPrivatePostConfirmPrompt("正文", 0, true);

    expect(message).toContain("回复“确认”提交");
    expect(message).toContain("回复“取消”放弃");
    expect(message).toContain("需要修改可继续发送内容");
  });

  test("only shows the required command for each posting stage", () => {
    expect(formatPrivatePostPublishModePrompt(false)).toContain("单发");
    expect(formatPrivatePostModePrompt(false, false)).toBe("请选择“匿名”或“实名”。");
    expect(formatPrivatePostAppendAck(false)).toBe("已添加，完成后说“结束”。发送“撤回”可撤回上一条。");
    expect(formatPrivatePostContinuePrompt(false)).toBe("请继续发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。");
    expect(formatPrivatePostCancelled(false)).toBe("已取消本次投稿。");
    expect(formatSubmissionSuccess(123, false)).toBe("投稿成功，稿件编号 #123，请等待审核。");
    expect(formatPendingPostLimitBlocked(1, 1)).toContain("待审核");
  });

  test("formats the latest five post states and withdrawal hint", () => {
    const message = formatPrivatePostHistory([
      { displayId: 12, text: "已经发布的内容", status: "published", createdAt: "2026/7/18 10:00" },
      { displayId: 11, text: "等待审核", status: "pending_approval", createdAt: "2026/7/18 09:00" },
    ]);
    expect(message).toContain("#12｜已发布");
    expect(message).toContain("#11｜待审核");
    expect(message).toContain("撤回 编号");
    expect(message).toContain("撤回 12 内容有误");
    expect(message).not.toContain("撤回123");
  });

  test("formats withdrawal candidates and asks for an id plus reason", () => {
    const message = formatPrivatePostWithdrawPrompt([
      { displayId: 12, text: "已经发布的内容", status: "published", createdAt: "2026/7/18 10:00" },
      { displayId: 11, text: "等待审核", status: "pending_approval", createdAt: "2026/7/18 09:00" },
    ]);
    expect(message).toContain("#12｜已发布");
    expect(message).toContain("#11｜待审核");
    expect(message).toContain("撤回 编号 [理由]");
    expect(message).toContain("撤回 12 内容有误");
    expect(message).not.toContain("撤回+编号+理由");
  });

  test("recall request notification explains quoted approve and reject commands", () => {
    const message = formatRecallRequestNotification(12, "张三", "10001", "内容有误");
    expect(message).toContain("引用本消息");
    expect(message).toContain("过/通过");
    expect(message).toContain("拒/拒绝");
  });
});

describe("私聊投稿的 #撤回 提示", () => {
  const originalRandom = Math.random;

  test("选完匿名/实名后的第一句要讲清怎么撤回，并保持简短", () => {
    try {
      for (const value of [0, 0.2, 0.45, 0.7, 0.95]) {
        Math.random = () => value;
        const message = formatPrivatePostBodyStart(true, false);
        expect(message).toContain("撤回");
        expect(message.length).toBeLessThanOrEqual(50);
      }
    } finally {
      Math.random = originalRandom;
    }
    const plain = formatPrivatePostBodyStart(false, false);
    expect(plain).toBe("请发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。");
  });
});

describe("对话投稿直接开始", () => {
  test("默认匿名，并说明怎么改成实名", () => {
    const message = formatPrivatePostDraftStarted(true);

    expect(message).toContain("匿名");
    expect(message).toContain("发「实名」可以随时切换");
    expect(message).toContain("「结束」");
    expect(message).toContain("「撤回」");
    expect(message).toContain("「取消」");
  });

  test("指定实名时反过来提示可以改回匿名", () => {
    const message = formatPrivatePostDraftStarted(false);

    expect(message).toContain("实名");
    expect(message).toContain("发「匿名」可以随时切换");
  });

  test("多彩模式下同样写明当前投稿方式", () => {
    const originalRandom = Math.random;
    try {
      for (const value of [0, 0.3, 0.6, 0.9]) {
        Math.random = () => value;
        const anonymous = formatPrivatePostDraftStarted(true, true);
        const realname = formatPrivatePostDraftStarted(false, true);

        expect(anonymous).toContain("匿名");
        expect(realname).toContain("实名");
        expect(anonymous.length).toBeLessThanOrEqual(80);
      }
    } finally {
      Math.random = originalRandom;
    }
  });
});

describe("review queue messages", () => {
  const now = new Date("2026-07-05T12:00:00.000Z");
  const item = (overrides: Partial<ReviewQueueItem> = {}): ReviewQueueItem => ({
    displayId: 123,
    authorName: "张三",
    authorQqUin: "10001",
    anonymous: true,
    text: "今天食堂的番茄炒蛋很好吃，想问问大家还有什么推荐窗口",
    imageCount: 2,
    createdAt: new Date("2026-07-05T09:45:00.000Z"),
    ...overrides,
  });

  test("shows empty review queue", () => {
    expect(formatReviewQueue([], now)).toEqual(["当前没有待审核稿件"]);
  });

  test("escapes CQ codes in review queue content and author names", () => {
    const lines = formatReviewQueue(
      [item({ authorName: "[CQ:at,qq=all]", text: "```\n[CQ:at,qq=all]\n```" })],
      now,
    );

    expect(lines[1]).toContain("&#91;CQ:at,qq=all&#93;");
    expect(lines[1]).not.toContain("[CQ:at,qq=all]");
  });

  test("escapes CQ codes in review group and recall request notifications", () => {
    const newPostLines = formatNewPostReviewNotification(
      "[CQ:at,qq=all]",
      1,
      "[CQ:at,qq=all]",
      false,
      "10001",
      "正文",
      0,
    );
    expect(newPostLines.join("\n")).not.toContain("[CQ:at,qq=all]");
    expect(newPostLines.join("\n")).toContain("&#91;CQ:at,qq=all&#93;");

    const recall = formatRecallRequestNotification(1, "[CQ:at,qq=all]", "10001", "[CQ:at,qq=all]");
    expect(recall).not.toContain("[CQ:at,qq=all]");
    expect(recall).toContain("&#91;CQ:at,qq=all&#93;");
  });

  test("formats review queue summary without truncating post content", () => {
    const longText = "第一行很长很长很长很长很长很长很长很长很长很长，第二行也必须完整展示，不能被省略或截断。";
    const lines = formatReviewQueue([item({ text: longText })], now, 3);

    expect(lines[0]).toBe("当前待审核队列：4 条");
    expect(lines[1]).toContain("#123 等待 2小时15分");
    expect(lines[1]).toContain("张三(10001)");
    expect(lines[1]).toContain("匿名");
    expect(lines[1]).toContain("图 2");
    expect(lines[1]).toContain(longText);
    expect(lines[1]).not.toContain("...");
    expect(lines).toContain("还有 3 条未展示，请到后台审核页查看完整队列。");
    expect(lines.at(-1)).toBe("操作：#通过 <稿件id> / #拒绝 <理由> <稿件id>");
  });

  test("splits long review queue messages", () => {
    const messages = formatReviewQueueMessages(
      [item({ displayId: 1 }), item({ displayId: 2 }), item({ displayId: 3 })],
      now,
      0,
      90,
    );

    expect(messages.length).toBeGreaterThan(1);
    expect(messages[0]).toContain("（1/");
    expect(messages.join("\n")).toContain("#1");
    expect(messages.join("\n")).toContain("#3");
  });

  test("formats overdue review queue reminder", () => {
    const lines = formatReviewQueueReminder([item({ displayId: 456, anonymous: false, imageCount: 0 })], 6, now);

    expect(lines[0]).toBe("审核队列提醒：有 1 条稿件已等待超过 6 小时，请尽快处理。");
    expect(lines[1]).toContain("#456");
    expect(lines[1]).toContain("实名");
    expect(lines[1]).toContain("无图");
    expect(lines.at(-1)).toBe("操作：#审核队列 查看全部待审核稿件。");
  });

  test("formats hidden overdue reminder count", () => {
    const lines = formatReviewQueueReminder([item()], 6, now, 5);

    expect(lines[0]).toBe("审核队列提醒：有 6 条稿件已等待超过 6 小时，请尽快处理。");
    expect(lines).toContain("还有 5 条未展示，请到后台审核页查看完整队列。");
  });

  test("splits overdue reminder messages", () => {
    const messages = formatReviewQueueReminderMessages(
      [item({ displayId: 1 }), item({ displayId: 2 }), item({ displayId: 3 })],
      6,
      now,
      2,
      100,
    );

    expect(messages.length).toBeGreaterThan(1);
    expect(messages[0]).toContain("审核队列提醒：有 5 条稿件已等待超过 6 小时");
    expect(messages.join("\n")).toContain("还有 2 条未展示，请到后台审核页查看完整队列。");
  });

  test("mentions all only in the first overdue reminder chunk", () => {
    const messages = buildReviewQueueReminderMessages(
      [item({ displayId: 1 }), item({ displayId: 2 }), item({ displayId: 3 })],
      6,
      now,
      2,
      100,
      true,
    );

    expect(messages.length).toBeGreaterThan(1);
    expect(messages[0]).toEqual(expect.arrayContaining([{ type: "at", data: { qq: "all" } }]));
    expect(messages.slice(1).every((message) => typeof message === "string")).toBe(true);
  });
});

describe("bot stylish message switch", () => {
  const adminTemplates = ["✨ 自定义语句 {id}"];

  test("switch off always yields the built-in plain copy, even with admin templates present", () => {
    expect(formatSubmissionSuccess(42, false, adminTemplates)).toBe("投稿成功，稿件编号 #42，请等待审核。");
    expect(formatReviewApproved(42, false, adminTemplates)).toBe("您的稿件 #42 已通过审核");
    expect(formatReviewRejected(42, "图片不清晰", false, adminTemplates)).toBe("您的稿件 #42 未通过审核，原因：图片不清晰");
    expect(formatRecallSuccess(42, false, adminTemplates)).toBe("您的稿件 #42 已撤回。");
    expect(formatPublishSuccess(42, "ext-1", false, adminTemplates)).toBe("已成功发表：#42\n外部 ID：ext-1");
  });

  test("switch on lets admin templates replace the built-in pool", () => {
    expect(formatSubmissionSuccess(7, true, ["✨ 自定义语句 {id}"])).toBe("✨ 自定义语句 7");
    expect(formatReviewRejected(7, "太短了", true, ["📋 自定义拒绝 {id}：{reason}"]))
      .toBe("📋 自定义拒绝 7：太短了");
  });

  test("private post copy follows the same switch as the rest of the bot messages", () => {
    expect(formatPrivatePostModePrompt(false, false))
      .toBe("请选择“匿名”或“实名”。");
    expect(formatPrivatePostModePrompt(false, true))
      .toBe("请选择“匿名”或“实名”。");
    expect(formatPrivatePostDraftPrompt(false, false))
      .toBe("请继续发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。");
    expect(formatPrivatePostDraftPrompt(false, true))
      .toBe("请继续发送投稿内容，完成后说“结束”。发送“撤回”可撤回上一条。");
    expect(formatPrivatePostAppendAck(false)).toBe("已添加，完成后说“结束”。发送“撤回”可撤回上一条。");
    expect(formatPrivatePostCancelled(false)).toBe("已取消本次投稿。");
  });
});

describe("私聊投稿确认提示", () => {
  test("shows the current anonymity choice so users notice it before submitting", () => {
    const anonymous = formatPrivatePostConfirmPrompt("今天食堂的番茄炒蛋", 2, false, true);
    expect(anonymous).toContain("投稿方式：匿名");
    expect(anonymous).toContain("图片：2 张");

    const realname = formatPrivatePostConfirmPrompt("今天食堂的番茄炒蛋", 0, false, false);
    expect(realname).toContain("投稿方式：实名");
    expect(realname).not.toContain("图片：");
  });

  test("keeps the old shape when the caller does not pass the anonymity flag", () => {
    expect(formatPrivatePostConfirmPrompt("你好", 0, false)).not.toContain("投稿方式");
  });

  test("mode switch receipt states the new choice", () => {
    expect(formatPrivatePostModeSelected(true)).toBe("已切换为匿名投稿，继续发送正文或图片即可。");
    expect(formatPrivatePostModeSelected(false)).toBe("已切换为实名投稿，继续发送正文或图片即可。");
    const originalRandom = Math.random;
    try {
      for (const value of [0, 0.5, 0.95]) {
        Math.random = () => value;
        expect(formatPrivatePostModeSelected(true, true)).toContain("匿名");
      }
    } finally {
      Math.random = originalRandom;
    }
  });
});

describe("撤回申请审核群通知", () => {
  test("带上可直接回复的同意与拒绝指令", () => {
    const message = formatRecallRequestNotification(42, "小明", "10001", "发错图了");
    expect(message).toContain("稿件申请撤回：#42");
    expect(message).toContain("理由：发错图了");
    expect(message).toContain("#撤回通过 42");
    expect(message).toContain("#撤回拒绝 <理由> 42");
  });
});

describe("发布自动刷新后的重试通知", () => {
  test("文案表达的是“已自动刷新、稍后重试”，不能出现失败字样", () => {
    const originalRandom = Math.random;
    try {
      for (const stylishEnabled of [false, true]) {
        for (const randomValue of [0, 0.4, 0.8, 0.99]) {
          Math.random = () => randomValue;
          const message = formatPublishRetryScheduled(7079, stylishEnabled);
          expect(message).toContain("7079");
          expect(message).toContain("自动刷新");
          expect(message).not.toContain("失败");
        }
      }
    } finally {
      Math.random = originalRandom;
    }
  });
});
