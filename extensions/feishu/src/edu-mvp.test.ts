import { describe, expect, it, vi } from "vitest";
import { registerFeishuEduMvpTools } from "./edu-mvp.js";

describe("registerFeishuEduMvpTools", () => {
  it("registers tool and returns lesson plan payload", async () => {
    const registerTool = vi.fn();
    registerFeishuEduMvpTools({
      registerTool,
      logger: { info: vi.fn() },
    } as never);

    expect(registerTool).toHaveBeenCalledTimes(1);
    const tool = registerTool.mock.calls[0][0] as {
      name: string;
      execute: (
        toolCallId: string,
        params: Record<string, unknown>,
      ) => Promise<{ details: unknown }>;
    };
    expect(tool.name).toBe("feishu_edu_mvp");

    const result = await tool.execute("tool-call", {
      action: "lesson_plan",
      grade: "七年级",
      subject: "数学",
      goal: "一元一次方程",
      classDurationMinutes: 40,
    });

    expect(result.details).toMatchObject({
      module: "lesson_plan",
      title: "七年级数学备课单元",
      objective: "一元一次方程",
    });
  });

  it("returns class report payload for class_report action", async () => {
    const registerTool = vi.fn();
    registerFeishuEduMvpTools({
      registerTool,
      logger: { info: vi.fn() },
    } as never);

    const tool = registerTool.mock.calls[0][0] as {
      execute: (
        toolCallId: string,
        params: Record<string, unknown>,
      ) => Promise<{ details: { module: string } }>;
    };

    const result = await tool.execute("tool-call", {
      action: "class_report",
      grade: "八年级",
      subject: "英语",
      goal: "阅读理解",
    });

    expect(result.details.module).toBe("class_report");
  });
});
