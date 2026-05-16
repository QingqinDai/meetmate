"use client";

import { type ReactNode, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Archive,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Clipboard,
  Clock3,
  Copy,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  PanelLeft,
  PenLine,
  Sparkles,
  Target,
  Users,
} from "lucide-react";

type MeetingTemplate = {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  type: "daily_standup" | "weekly_sync" | "requirement_review" | "project_review";
};

type AgendaStep = {
  title: string;
  description: string;
  estimatedTime: string;
};

type AgendaOutput = {
  meetingGoal: string;
  preparationItems: string[];
  agendaSteps: AgendaStep[];
  questionsToConfirm: string[];
};

type ActionItem = {
  id: string;
  task: string;
  assignee: string;
  deadline: string;
  priority: "高" | "中" | "低";
  status: "未开始" | "进行中" | "已完成" | "已延期";
};

type MinutesOutput = {
  summary: string;
  keyDecisions: string[];
  risks: string[];
  actionItems: ActionItem[];
  tags: string[];
};

type MeetingForm = {
  title: string;
  project: string;
  time: string;
  attendees: string;
  background: string;
  meetingType: string;
};

type ActiveTab = "prepare" | "minutes";
type OutputState =
  | { kind: "empty" }
  | { kind: "agenda"; data: AgendaOutput }
  | { kind: "minutes"; data: MinutesOutput };

const templates: MeetingTemplate[] = [
  {
    id: "daily",
    name: "每日站会",
    nameEn: "Daily Standup",
    description: "同步进展、阻塞和今日计划",
    type: "daily_standup",
  },
  {
    id: "weekly",
    name: "周报同步",
    nameEn: "Weekly Sync",
    description: "回顾本周进展、风险和下周计划",
    type: "weekly_sync",
  },
  {
    id: "requirement",
    name: "需求评审",
    nameEn: "Requirement Review",
    description: "讨论需求背景、方案、排期与验收标准",
    type: "requirement_review",
  },
  {
    id: "review",
    name: "项目复盘",
    nameEn: "Project Review",
    description: "总结目标达成、问题和后续优化动作",
    type: "project_review",
  },
];

const templateLabels: Record<MeetingTemplate["type"], string> = {
  daily_standup: "每日站会 Daily Standup",
  weekly_sync: "周报同步 Weekly Sync",
  requirement_review: "需求评审 Requirement Review",
  project_review: "项目复盘 Project Review",
};

const templateIcons = {
  daily_standup: ListChecks,
  weekly_sync: CalendarClock,
  requirement_review: FileText,
  project_review: FolderKanban,
};

const statusStyles: Record<ActionItem["status"], string> = {
  未开始: "bg-slate-100 text-slate-700 ring-slate-200",
  进行中: "bg-blue-50 text-blue-700 ring-blue-200",
  已完成: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  已延期: "bg-red-50 text-red-700 ring-red-200",
};

const priorityStyles: Record<ActionItem["priority"], string> = {
  高: "bg-red-50 text-red-700 ring-red-200",
  中: "bg-amber-50 text-amber-700 ring-amber-200",
  低: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const defaultForm: MeetingForm = {
  title: "",
  project: "",
  time: "",
  attendees: "",
  background: "",
  meetingType: "",
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function generateAgendaMock(
  template: MeetingTemplate | undefined,
  form: MeetingForm,
): AgendaOutput {
  const templateType = template?.type ?? "requirement_review";
  const projectName = form.project.trim() || "当前项目";

  const goals: Record<MeetingTemplate["type"], string> = {
    daily_standup: `同步 ${projectName} 的昨日进展、今日计划和需要协调的阻塞问题。`,
    weekly_sync: `对齐 ${projectName} 本周核心进展、风险状态和下周优先事项。`,
    requirement_review: `明确 ${projectName} 本次需求评审的核心范围、争议点和后续排期。`,
    project_review: `复盘 ${projectName} 的目标达成情况、关键问题和后续优化动作。`,
  };

  const preparation: Record<MeetingTemplate["type"], string[]> = {
    daily_standup: [
      "更新昨日已完成事项",
      "标记当前阻塞和所需支持",
      "准备今日计划的优先级说明",
      "同步需要跨团队确认的问题",
    ],
    weekly_sync: [
      "整理本周关键进展",
      "汇总核心数据指标",
      "标注风险和依赖项",
      "准备下周重点计划",
    ],
    requirement_review: [
      "准备当前版本的用户反馈",
      "整理核心数据指标",
      "确认设计稿和原型链接",
      "梳理待确认问题",
    ],
    project_review: [
      "回顾项目目标和交付范围",
      "整理里程碑完成情况",
      "汇总问题清单和根因",
      "准备后续优化建议",
    ],
  };

  const agendaSteps: Record<MeetingTemplate["type"], AgendaStep[]> = {
    daily_standup: [
      {
        title: "昨日进展同步",
        description: "每位成员快速说明已完成事项",
        estimatedTime: "8 min",
      },
      {
        title: "阻塞问题确认",
        description: "聚焦需要协调资源或决策的问题",
        estimatedTime: "7 min",
      },
      {
        title: "今日计划对齐",
        description: "确认当天优先级和协作边界",
        estimatedTime: "10 min",
      },
    ],
    weekly_sync: [
      {
        title: "本周目标回顾",
        description: "对齐计划完成度和偏差原因",
        estimatedTime: "10 min",
      },
      {
        title: "进展与数据同步",
        description: "查看关键数据、交付物和风险变化",
        estimatedTime: "15 min",
      },
      {
        title: "下周计划确认",
        description: "明确优先级、负责人和时间节点",
        estimatedTime: "15 min",
      },
    ],
    requirement_review: [
      {
        title: "会议背景说明",
        description: "对齐本次讨论的业务背景和目标",
        estimatedTime: "5 min",
      },
      {
        title: "当前问题与数据回顾",
        description: "基于用户反馈和指标确认问题范围",
        estimatedTime: "10 min",
      },
      {
        title: "方案讨论与分歧确认",
        description: "逐项讨论方案、约束和关键争议",
        estimatedTime: "20 min",
      },
      {
        title: "明确任务负责人和截止时间",
        description: "沉淀后续动作、责任人和验收口径",
        estimatedTime: "10 min",
      },
    ],
    project_review: [
      {
        title: "目标与结果回顾",
        description: "对照项目目标复盘完成情况",
        estimatedTime: "10 min",
      },
      {
        title: "问题和根因分析",
        description: "聚焦影响效率、质量和协作的问题",
        estimatedTime: "20 min",
      },
      {
        title: "经验沉淀",
        description: "总结可复用做法和需要避免的模式",
        estimatedTime: "10 min",
      },
      {
        title: "后续优化动作",
        description: "确认责任人、时间点和跟踪方式",
        estimatedTime: "10 min",
      },
    ],
  };

  const questions: Record<MeetingTemplate["type"], string[]> = {
    daily_standup: ["今日是否有关键阻塞？", "是否需要调整任务优先级？", "是否存在跨团队依赖？"],
    weekly_sync: ["本周目标是否按计划完成？", "下周重点是否已明确？", "风险是否需要升级处理？"],
    requirement_review: ["本次是否确认最终方案？", "开发排期是否已锁定？", "是否存在资源阻塞？"],
    project_review: ["目标偏差的主要原因是什么？", "哪些流程需要持续优化？", "后续动作是否有明确负责人？"],
  };

  return {
    meetingGoal: goals[templateType],
    preparationItems: preparation[templateType],
    agendaSteps: agendaSteps[templateType],
    questionsToConfirm: questions[templateType],
  };
}

function generateMinutesMock(style: "brief" | "formal"): MinutesOutput {
  return {
    summary:
      style === "brief"
        ? "本次会议围绕首页改版的优先级、原型推进和数据口径进行了同步。团队确认先解决首屏信息密度过高的问题，并在本周完成低保真原型。数据分析和埋点方案需要继续补齐，避免影响下周设计评审。"
        : "本次会议重点讨论了首页改版项目的核心问题、方案推进节奏以及数据口径统一方式。与会成员一致认为，当前首屏信息密度过高是影响用户理解效率的主要问题，因此短期内优先完成低保真原型并验证信息层级。会议同时明确，后续视觉设计、用户调研数据补充以及数据埋点确认需要并行推进，以保证下周评审材料完整。",
    keyDecisions: [
      "首页改版优先解决首屏信息密度过高的问题。",
      "本周先完成低保真原型，下周进入视觉设计。",
      "数据口径统一使用近 30 天访问数据。",
      "设计评审前需要补充用户调研样本和关键路径截图。",
    ],
    risks: [
      "设计资源本周较紧张，可能影响视觉稿交付。",
      "数据埋点方案仍需和研发确认。",
      "部分需求优先级尚未完全达成一致。",
    ],
    actionItems: [
      {
        id: "a1",
        task: "修改首页低保真原型",
        assignee: "小王",
        deadline: "本周五",
        priority: "高",
        status: "未开始",
      },
      {
        id: "a2",
        task: "补充用户调研数据",
        assignee: "小李",
        deadline: "下周一",
        priority: "中",
        status: "进行中",
      },
      {
        id: "a3",
        task: "确认数据埋点方案",
        assignee: "小陈",
        deadline: "本周四",
        priority: "高",
        status: "未开始",
      },
    ],
    tags: ["首页改版", "需求同步", "数据口径", "行动项"],
  };
}

function formatAgendaForCopy(data: AgendaOutput) {
  return [
    "【会议目标】",
    data.meetingGoal,
    "",
    "【会前准备清单】",
    ...data.preparationItems.map((item) => `- ${item}`),
    "",
    "【会议议程】",
    ...data.agendaSteps.map(
      (step, index) => `${index + 1}. ${step.title} ${step.estimatedTime}：${step.description}`,
    ),
    "",
    "【待确认问题】",
    ...data.questionsToConfirm.map((question) => `- ${question}`),
  ].join("\n");
}

function formatMinutesForCopy(data: MinutesOutput) {
  return [
    "【会议摘要】",
    data.summary,
    "",
    "【关键结论】",
    ...data.keyDecisions.map((item) => `- ${item}`),
    "",
    "【风险与分歧】",
    ...data.risks.map((item) => `- ${item}`),
    "",
    "【后续待办】",
    "任务 | 负责人 | 截止时间 | 优先级 | 状态",
    ...data.actionItems.map(
      (item) =>
        `${item.task} | ${item.assignee} | ${item.deadline} | ${item.priority} | ${item.status}`,
    ),
  ].join("\n");
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall back to a temporary textarea when browser permission is unavailable.
    }
  }

  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.style.position = "fixed";
  textArea.style.left = "-9999px";
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  document.execCommand("copy");
  textArea.remove();
}

export default function MeetingWorkspacePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("prepare");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [meetingForm, setMeetingForm] = useState<MeetingForm>(defaultForm);
  const [meetingText, setMeetingText] = useState("");
  const [minutesStyle, setMinutesStyle] = useState<"brief" | "formal">("brief");
  const [output, setOutput] = useState<OutputState>({ kind: "empty" });
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef<number | null>(null);

  const selectedTemplate = useMemo(
    () => templates.find((template) => template.id === selectedTemplateId),
    [selectedTemplateId],
  );

  function showToast(message: string) {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 2200);
  }

  function updateForm(field: keyof MeetingForm, value: string) {
    setMeetingForm((current) => ({ ...current, [field]: value }));
  }

  function selectTemplate(template: MeetingTemplate) {
    setSelectedTemplateId(template.id);
    setMeetingForm((current) => ({
      ...current,
      meetingType: templateLabels[template.type],
    }));
  }

  function handleGenerateAgenda() {
    const hasMeetingInfo =
      selectedTemplate ||
      meetingForm.title.trim() ||
      meetingForm.project.trim() ||
      meetingForm.background.trim();

    if (!hasMeetingInfo) {
      showToast("请先填写会议信息");
      return;
    }

    setOutput({ kind: "agenda", data: generateAgendaMock(selectedTemplate, meetingForm) });
    showToast("已生成会前议程");
  }

  function handleGenerateMinutes() {
    if (!meetingText.trim()) {
      showToast("请先粘贴会议文本");
      return;
    }

    setOutput({ kind: "minutes", data: generateMinutesMock(minutesStyle) });
    showToast("已生成结构化纪要");
  }

  async function handleCopy(text: string, message: string) {
    await copyText(text);
    showToast(message);
  }

  return (
    <main className="min-h-screen bg-background text-ink lg:h-screen lg:overflow-hidden">
      <div className="grid min-h-screen grid-cols-1 lg:h-screen lg:grid-cols-[220px_minmax(420px,1fr)_minmax(460px,0.92fr)]">
        <Sidebar />

        <section className="border-b border-line bg-background px-6 py-6 lg:h-screen lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-8">
          <header className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
              <Sparkles className="h-4 w-4" />
              AI Meeting Assistant
            </div>
            <h1 className="text-2xl font-semibold tracking-normal text-ink">Meeting Workspace</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Prepare, summarize and follow up your meetings in one place.
            </p>
          </header>

          <TabSwitch activeTab={activeTab} onChange={setActiveTab} />

          <div className="mt-6">
            {activeTab === "prepare" ? (
              <PreparePanel
                selectedTemplateId={selectedTemplateId}
                meetingForm={meetingForm}
                onSelectTemplate={selectTemplate}
                onUpdateForm={updateForm}
                onGenerate={handleGenerateAgenda}
              />
            ) : (
              <MinutesPanel
                meetingText={meetingText}
                style={minutesStyle}
                onChangeText={setMeetingText}
                onChangeStyle={setMinutesStyle}
                onGenerate={handleGenerateMinutes}
              />
            )}
          </div>
        </section>

        <section className="bg-[#F6F7F9] px-6 py-6 lg:h-screen lg:overflow-y-auto lg:px-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-normal text-ink">AI Output</h2>
              <p className="mt-2 text-sm text-muted">结构化结果会根据当前工作流实时更新。</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-primary shadow-subtle">
              <Bot className="h-5 w-5" />
            </div>
          </div>

          {output.kind === "empty" && <EmptyState />}
          {output.kind === "agenda" && (
            <AgendaOutputView
              data={output.data}
              onCopy={() => handleCopy(formatAgendaForCopy(output.data), "已复制会前议程")}
            />
          )}
          {output.kind === "minutes" && (
            <MinutesOutputView
              data={output.data}
              onCopyMinutes={() =>
                handleCopy(formatMinutesForCopy(output.data), "已复制完整纪要")
              }
              onCopyReminder={(item) =>
                handleCopy(
                  `Hi @${item.assignee}，想同步一下【${item.task}】的进度～这个任务${item.deadline}截止，目前有什么需要协助的地方吗？`,
                  "已复制跟进提醒",
                )
              }
            />
          )}
        </section>
      </div>

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-slate-200 bg-ink px-4 py-3 text-sm font-medium text-white shadow-subtle">
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          {toast}
        </div>
      ) : null}
    </main>
  );
}

function Sidebar() {
  const navItems = [
    { label: "Dashboard", icon: LayoutDashboard, active: false },
    { label: "Meeting Workspace", icon: PanelLeft, active: true },
    { label: "Tasks", icon: ListChecks, active: false },
    { label: "Archive", icon: Archive, active: false },
  ];

  return (
    <aside className="border-b border-line bg-white px-4 py-5 lg:h-screen lg:border-b-0 lg:border-r">
      <div className="mb-6 flex items-center gap-3 px-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
          <MessageSquareText className="h-5 w-5" />
        </div>
        <div>
          <p className="text-base font-semibold tracking-normal text-ink">MeetMate</p>
          <p className="text-xs text-muted">Meeting OS</p>
        </div>
      </div>

      <nav className="flex gap-2 overflow-x-auto lg:block lg:space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              className={cn(
                "flex min-w-fit items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                item.active
                  ? "bg-[#EEF2FF] text-primary"
                  : "text-slate-600 hover:bg-slate-50 hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function TabSwitch({
  activeTab,
  onChange,
}: {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}) {
  return (
    <div className="grid w-full grid-cols-2 rounded-lg border border-line bg-white p-1 shadow-subtle">
      <button
        onClick={() => onChange("prepare")}
        className={cn(
          "rounded-md px-4 py-2.5 text-sm font-semibold transition",
          activeTab === "prepare"
            ? "bg-primary text-white shadow-sm"
            : "text-slate-600 hover:bg-slate-50 hover:text-ink",
        )}
      >
        会前准备
      </button>
      <button
        onClick={() => onChange("minutes")}
        className={cn(
          "rounded-md px-4 py-2.5 text-sm font-semibold transition",
          activeTab === "minutes"
            ? "bg-primary text-white shadow-sm"
            : "text-slate-600 hover:bg-slate-50 hover:text-ink",
        )}
      >
        会后整理
      </button>
    </div>
  );
}

function PreparePanel({
  selectedTemplateId,
  meetingForm,
  onSelectTemplate,
  onUpdateForm,
  onGenerate,
}: {
  selectedTemplateId: string;
  meetingForm: MeetingForm;
  onSelectTemplate: (template: MeetingTemplate) => void;
  onUpdateForm: (field: keyof MeetingForm, value: string) => void;
  onGenerate: () => void;
}) {
  return (
    <div className="space-y-7">
      <section>
        <SectionHeader
          icon={<Clipboard className="h-4 w-4" />}
          title="会议模板选择"
          actionText="选择后自动填入会议类型"
        />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {templates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              selected={template.id === selectedTemplateId}
              onClick={() => onSelectTemplate(template)}
            />
          ))}
        </div>
      </section>

      <section>
        <SectionHeader icon={<PenLine className="h-4 w-4" />} title="会议信息" />
        <div className="mt-3 grid gap-4 rounded-lg border border-line bg-white p-4 shadow-subtle">
          <FormField label="会议类型">
            <input
              value={meetingForm.meetingType}
              readOnly
              placeholder="请选择会议模板"
              className="h-10 w-full rounded-lg border border-line bg-slate-50 px-3 text-sm text-slate-700"
            />
          </FormField>

          <FormField label="会议标题">
            <input
              value={meetingForm.title}
              onChange={(event) => onUpdateForm("title", event.target.value)}
              placeholder="例如：首页改版需求评审"
              className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm transition placeholder:text-slate-400 hover:border-slate-300"
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="项目名称">
              <input
                value={meetingForm.project}
                onChange={(event) => onUpdateForm("project", event.target.value)}
                placeholder="例如：增长中台"
                className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm transition placeholder:text-slate-400 hover:border-slate-300"
              />
            </FormField>
            <FormField label="会议时间">
              <input
                type="datetime-local"
                value={meetingForm.time}
                onChange={(event) => onUpdateForm("time", event.target.value)}
                className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-slate-700 transition hover:border-slate-300"
              />
            </FormField>
          </div>

          <FormField label="参会人">
            <input
              value={meetingForm.attendees}
              onChange={(event) => onUpdateForm("attendees", event.target.value)}
              placeholder="小王，小李，小陈"
              className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm transition placeholder:text-slate-400 hover:border-slate-300"
            />
          </FormField>

          <FormField label="会议背景">
            <textarea
              value={meetingForm.background}
              onChange={(event) => onUpdateForm("background", event.target.value)}
              placeholder="简单说明本次会议要讨论的背景、目标或当前卡点"
              rows={4}
              className="w-full resize-none rounded-lg border border-line bg-white px-3 py-3 text-sm leading-6 transition placeholder:text-slate-400 hover:border-slate-300"
            />
          </FormField>
        </div>
      </section>

      <button
        onClick={onGenerate}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#263A98]"
      >
        <Sparkles className="h-4 w-4" />
        生成会前议程
      </button>
    </div>
  );
}

function MinutesPanel({
  meetingText,
  style,
  onChangeText,
  onChangeStyle,
  onGenerate,
}: {
  meetingText: string;
  style: "brief" | "formal";
  onChangeText: (value: string) => void;
  onChangeStyle: (style: "brief" | "formal") => void;
  onGenerate: () => void;
}) {
  return (
    <div className="space-y-7">
      <section>
        <SectionHeader icon={<FileText className="h-4 w-4" />} title="会议文本输入" />
        <textarea
          value={meetingText}
          onChange={(event) => onChangeText(event.target.value)}
          placeholder="请粘贴会议转写文本，AI 将自动提取会议摘要、关键结论、风险点和后续待办。"
          rows={13}
          className="mt-3 w-full resize-none rounded-lg border border-line bg-white px-4 py-4 text-sm leading-6 shadow-subtle transition placeholder:text-slate-400 hover:border-slate-300"
        />
      </section>

      <section>
        <SectionHeader icon={<PanelLeft className="h-4 w-4" />} title="纪要风格选择" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <button
            onClick={() => onChangeStyle("brief")}
            className={cn(
              "rounded-lg border bg-white p-4 text-left shadow-subtle transition",
              style === "brief"
                ? "border-primary bg-[#F4F6FF] ring-2 ring-primary/15"
                : "border-line hover:border-slate-300",
            )}
          >
            <span className="block text-sm font-semibold text-ink">简洁版</span>
            <span className="mt-1 block text-xs leading-5 text-muted">适合发到群里</span>
          </button>
          <button
            onClick={() => onChangeStyle("formal")}
            className={cn(
              "rounded-lg border bg-white p-4 text-left shadow-subtle transition",
              style === "formal"
                ? "border-primary bg-[#F4F6FF] ring-2 ring-primary/15"
                : "border-line hover:border-slate-300",
            )}
          >
            <span className="block text-sm font-semibold text-ink">正式版</span>
            <span className="mt-1 block text-xs leading-5 text-muted">适合发给领导或归档</span>
          </button>
        </div>
      </section>

      <button
        onClick={onGenerate}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#263A98]"
      >
        <Sparkles className="h-4 w-4" />
        生成结构化纪要
      </button>
    </div>
  );
}

function TemplateCard({
  template,
  selected,
  onClick,
}: {
  template: MeetingTemplate;
  selected: boolean;
  onClick: () => void;
}) {
  const Icon = templateIcons[template.type];

  return (
    <button
      onClick={onClick}
      className={cn(
        "group min-h-[132px] rounded-lg border bg-white p-4 text-left shadow-subtle transition",
        selected
          ? "border-primary bg-[#F4F6FF] ring-2 ring-primary/15"
          : "border-line hover:-translate-y-0.5 hover:border-slate-300",
      )}
    >
      <span
        className={cn(
          "mb-4 flex h-9 w-9 items-center justify-center rounded-lg transition",
          selected ? "bg-primary text-white" : "bg-slate-100 text-slate-600 group-hover:bg-slate-200",
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="block text-sm font-semibold text-ink">{template.name}</span>
      <span className="mt-0.5 block text-xs font-medium text-primary">{template.nameEn}</span>
      <span className="mt-2 block text-xs leading-5 text-muted">{template.description}</span>
    </button>
  );
}

function SectionHeader({
  icon,
  title,
  actionText,
}: {
  icon: ReactNode;
  title: string;
  actionText?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-primary ring-1 ring-line">
          {icon}
        </span>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
      </div>
      {actionText ? <p className="text-xs text-muted">{actionText}</p> : null}
    </div>
  );
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-[520px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-8 text-center shadow-subtle">
      <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#EEF2FF] text-primary">
        <Sparkles className="h-7 w-7" />
      </div>
      <h3 className="mt-5 text-lg font-semibold text-ink">等待生成会议内容</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
        选择会议模板或粘贴会议文本后，AI 将在这里生成结构化结果。
      </p>
    </div>
  );
}

function AgendaOutputView({ data, onCopy }: { data: AgendaOutput; onCopy: () => void }) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-primary/20 bg-[#F4F6FF] p-5 shadow-subtle">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary">
          <Target className="h-4 w-4" />
          会议目标
        </div>
        <p className="mt-3 text-base font-semibold leading-7 text-ink">{data.meetingGoal}</p>
      </div>

      <OutputBlock title="会前准备清单" icon={<CheckCircle2 className="h-4 w-4" />}>
        <div className="space-y-3">
          {data.preparationItems.map((item) => (
            <div key={item} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                <Check className="h-3.5 w-3.5" />
              </span>
              <span className="text-sm leading-6 text-slate-700">{item}</span>
            </div>
          ))}
        </div>
      </OutputBlock>

      <OutputBlock title="会议议程" icon={<Clock3 className="h-4 w-4" />}>
        <div className="space-y-4">
          {data.agendaSteps.map((step, index) => (
            <div key={step.title} className="grid grid-cols-[32px_1fr_auto] gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700">
                {index + 1}
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">{step.title}</p>
                <p className="mt-1 text-xs leading-5 text-muted">{step.description}</p>
              </div>
              <span className="h-fit rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                {step.estimatedTime}
              </span>
            </div>
          ))}
        </div>
      </OutputBlock>

      <OutputBlock title="待确认问题" icon={<MessageSquareText className="h-4 w-4" />}>
        <div className="flex flex-wrap gap-2">
          {data.questionsToConfirm.map((question) => (
            <span
              key={question}
              className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-line"
            >
              {question}
            </span>
          ))}
        </div>
      </OutputBlock>

      <button
        onClick={onCopy}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        <Copy className="h-4 w-4" />
        复制会前议程
      </button>
    </div>
  );
}

function MinutesOutputView({
  data,
  onCopyMinutes,
  onCopyReminder,
}: {
  data: MinutesOutput;
  onCopyMinutes: () => void;
  onCopyReminder: (item: ActionItem) => void;
}) {
  return (
    <div className="space-y-5">
      <OutputBlock title="会议摘要" icon={<FileText className="h-4 w-4" />}>
        <p className="text-sm leading-7 text-slate-700">{data.summary}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {data.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-medium text-primary"
            >
              {tag}
            </span>
          ))}
        </div>
      </OutputBlock>

      <OutputBlock title="关键结论" icon={<CheckCircle2 className="h-4 w-4" />}>
        <div className="space-y-3">
          {data.keyDecisions.map((decision) => (
            <div key={decision} className="flex items-start gap-3">
              <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-primary" />
              <p className="text-sm leading-6 text-slate-700">{decision}</p>
            </div>
          ))}
        </div>
      </OutputBlock>

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 shadow-subtle">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
          <AlertTriangle className="h-4 w-4" />
          风险与分歧
        </div>
        <div className="mt-4 space-y-3">
          {data.risks.map((risk) => (
            <p key={risk} className="text-sm leading-6 text-amber-900">
              {risk}
            </p>
          ))}
        </div>
      </div>

      <OutputBlock title="后续待办 Action Items" icon={<ListChecks className="h-4 w-4" />}>
        <div className="overflow-hidden rounded-lg border border-line">
          <div className="overflow-x-auto">
            <table className="min-w-[760px] w-full border-collapse bg-white text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-3">任务</th>
                  <th className="px-4 py-3">负责人</th>
                  <th className="px-4 py-3">截止时间</th>
                  <th className="px-4 py-3">优先级</th>
                  <th className="px-4 py-3">状态</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.actionItems.map((item) => (
                  <tr key={item.id} className="text-slate-700">
                    <td className="max-w-[220px] px-4 py-4 font-medium text-ink">{item.task}</td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {item.assignee}
                      </span>
                    </td>
                    <td className="px-4 py-4">{item.deadline}</td>
                    <td className="px-4 py-4">
                      <Badge className={priorityStyles[item.priority]}>{item.priority}</Badge>
                    </td>
                    <td className="px-4 py-4">
                      <Badge className={statusStyles[item.status]}>{item.status}</Badge>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => onCopyReminder(item)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-primary hover:text-primary"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        复制提醒
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </OutputBlock>

      <button
        onClick={onCopyMinutes}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        <Copy className="h-4 w-4" />
        复制完整纪要
      </button>
    </div>
  );
}

function OutputBlock({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-line bg-white p-5 shadow-subtle">
      <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
        <span className="text-primary">{icon}</span>
        {title}
      </div>
      {children}
    </section>
  );
}

function Badge({ children, className }: { children: ReactNode; className: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-[52px] items-center justify-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
        className,
      )}
    >
      {children}
    </span>
  );
}
