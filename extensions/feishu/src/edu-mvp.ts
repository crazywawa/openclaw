import { Type, type Static } from "@sinclair/typebox";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk";

function json(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
    details: data,
  };
}

const EduMvpSchema = Type.Object({
  action: Type.String({
    enum: ["lesson_plan", "classroom_interaction", "assignment_review", "class_report"],
  }),
  grade: Type.String({ minLength: 1 }),
  subject: Type.String({ minLength: 1 }),
  goal: Type.String({ minLength: 1 }),
  classDurationMinutes: Type.Optional(Type.Integer({ minimum: 10, maximum: 180, default: 45 })),
  studentInput: Type.Optional(Type.String()),
  maxQuestions: Type.Optional(Type.Integer({ minimum: 1, maximum: 20, default: 6 })),
});

type EduMvpParams = Static<typeof EduMvpSchema>;

function lessonPlan(params: EduMvpParams) {
  const duration = params.classDurationMinutes ?? 45;
  return {
    module: "lesson_plan",
    title: `${params.grade}${params.subject}备课单元`,
    objective: params.goal,
    timeline: [
      {
        stage: "导入",
        minutes: Math.max(5, Math.floor(duration * 0.2)),
        activity: "情境引入与目标说明",
      },
      {
        stage: "讲解",
        minutes: Math.max(15, Math.floor(duration * 0.35)),
        activity: "核心知识点讲授",
      },
      {
        stage: "练习",
        minutes: Math.max(10, Math.floor(duration * 0.3)),
        activity: "分层练习与即时反馈",
      },
      {
        stage: "总结",
        minutes: Math.max(5, duration - Math.floor(duration * 0.85)),
        activity: "Exit Ticket 与作业布置",
      },
    ],
    differentiatedQuestions: {
      basic: `${params.subject}基础巩固题 2 题`,
      intermediate: `${params.subject}迁移应用题 2 题`,
      advanced: `${params.subject}挑战拓展题 1 题`,
    },
  };
}

function classroomInteraction(params: EduMvpParams) {
  const count = params.maxQuestions ?? 6;
  return {
    module: "classroom_interaction",
    format: ["随堂提问", "抢答", "exit_ticket"],
    prompts: Array.from({ length: count }).map((_, idx) => ({
      id: `q${idx + 1}`,
      type: idx % 3 === 0 ? "随堂提问" : idx % 3 === 1 ? "抢答" : "exit_ticket",
      question: `${params.grade}${params.subject}：围绕“${params.goal}”的课堂问题 ${idx + 1}`,
    })),
  };
}

function assignmentReview(params: EduMvpParams) {
  const input = params.studentInput?.trim() || "（未提供学生答案，生成通用批改模板）";
  return {
    module: "assignment_review",
    rubric: ["知识准确性", "解题过程", "表达清晰度"],
    firstPassFeedback: `针对“${params.goal}”，已完成初评。`,
    strengths: ["覆盖关键知识点", "结构基本完整"],
    improvements: ["补充关键步骤说明", "增加结论与反思"],
    studentInputSnippet: input.slice(0, 200),
  };
}

function classReport(params: EduMvpParams) {
  return {
    module: "class_report",
    topic: `${params.grade}${params.subject} - ${params.goal}`,
    masteryHeatmap: [
      { point: "基础概念", level: "high" },
      { point: "综合应用", level: "medium" },
      { point: "迁移拓展", level: "low" },
    ],
    atRiskStudents: [
      { studentId: "student_placeholder_1", risk: "medium", reason: "作业正确率连续下降" },
      { studentId: "student_placeholder_2", risk: "high", reason: "课堂互动参与度较低" },
    ],
    recommendation: "建议下节课加入 10 分钟分层巩固，并对高风险学生进行课后 1v1 跟进。",
  };
}

export function registerFeishuEduMvpTools(api: OpenClawPluginApi) {
  api.registerTool(
    {
      name: "feishu_edu_mvp",
      label: "Feishu Edu MVP",
      description:
        "教学 MVP 工具。支持: 备课 lesson_plan、课堂互动 classroom_interaction、作业初评 assignment_review、学情汇总 class_report。",
      parameters: EduMvpSchema,
      async execute(_toolCallId, rawParams) {
        const params = rawParams as EduMvpParams;
        switch (params.action) {
          case "lesson_plan":
            return json(lessonPlan(params));
          case "classroom_interaction":
            return json(classroomInteraction(params));
          case "assignment_review":
            return json(assignmentReview(params));
          case "class_report":
            return json(classReport(params));
          default:
            return json({ error: "Unsupported action" });
        }
      },
    },
    { name: "feishu_edu_mvp" },
  );

  api.logger.info?.("feishu_edu_mvp: Registered feishu_edu_mvp tool");
}
