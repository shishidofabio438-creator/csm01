import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Building2, User, MapPin, AlertCircle, TrendingUp, Clock, Plus, Bug, FileText, Layers, CheckCircle, Pencil, ChevronRight, Calendar, ChevronDown, Check, X, MessageSquare, Timer } from "lucide-react";
import { getAggregatedStatus, getProjectAcceptanceStatus, statusColorMap, acceptanceStatusConfig } from "@/utils/statusUtils";
import type { ProjectModule as Module, ModuleStatus } from "@/types/models";
import { operationStatusOptions, type OperationStatus, regionOptions } from "@/data/masterData";
import { weeklyReportStatusConfig, type WeeklyReportStatus } from "@/data/logsAndReports";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useState, useMemo, useEffect } from "react";
import { ModuleDataEntry } from "@/components/projects/ModuleDataEntry";
import { TimeEntryForm } from "@/components/projects/TimeEntryForm";
import { apiClient } from "@/services/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { format, startOfWeek, endOfWeek, isWithinInterval, isBefore, addDays } from "date-fns";
import { zhCN } from "date-fns/locale";

const healthConfig = {
  green: { label: "健康", bg: "bg-success/10", text: "text-success", border: "border-success/30" },
  yellow: { label: "关注", bg: "bg-warning/10", text: "text-warning", border: "border-warning/30" },
  red: { label: "风险", bg: "bg-destructive/10", text: "text-destructive", border: "border-destructive/30" },
};

const priorityLabels = {
  high: { label: "高", class: "bg-destructive/10 text-destructive border-destructive/30" },
  medium: { label: "中", class: "bg-warning/10 text-warning border-warning/30" },
  low: { label: "低", class: "bg-muted text-muted-foreground border-border" },
};

const statusLabels = {
  open: { label: "待处理", class: "bg-destructive/10 text-destructive" },
  in_progress: { label: "处理中", class: "bg-primary/10 text-primary" },
  resolved: { label: "已解决", class: "bg-success/10 text-success" },
};

// 获取当前周信息
function getCurrentWeekInfo() {
  const now = new Date();
  const start = startOfWeek(now, { weekStartsOn: 1 });
  const end = endOfWeek(now, { weekStartsOn: 1 });
  
  const firstDayOfYear = new Date(now.getFullYear(), 0, 1);
  const pastDaysOfYear = (now.getTime() - firstDayOfYear.getTime()) / 86400000;
  const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  
  return {
    year: now.getFullYear(),
    weekNumber,
    startDate: start,
    endDate: end,
    deadline: addDays(start, 5),
  };
}

function canEditWeeklyReport() {
  const now = new Date();
  const { deadline } = getCurrentWeekInfo();
  const deadlineTime = new Date(deadline);
  deadlineTime.setHours(24, 0, 0, 0);
  return isBefore(now, deadlineTime);
}

function formatWeekRange(startDate: Date, endDate: Date) {
  return `${format(startDate, "MM月dd日", { locale: zhCN })} - ${format(endDate, "MM月dd日", { locale: zhCN })}`;
}

// 导航项类型
type NavItem = "modules" | "logs" | "weekly" | "bugs" | "timeentry";

// 模拟运营日志数据
const mockLogsData: Record<string, { id: string; date: string; content: string; operator: string; moduleName?: string }[]> = {
  "1": [
    { id: "l1", date: "2025-01-27", content: "完成慧检模块季度复盘，数据表现良好", operator: "李华", moduleName: "慧检" },
    { id: "l2", date: "2025-01-26", content: "协调IT部门解决预问诊接口响应慢问题", operator: "李华", moduleName: "预问诊" },
    { id: "l3", date: "2025-01-25", content: "用户培训完成，反馈良好", operator: "李华", moduleName: "慧检" },
    { id: "l4", date: "2025-01-24", content: "慧检报告模板更新上线", operator: "李华", moduleName: "慧检" },
    { id: "l5", date: "2025-01-23", content: "预问诊流程优化方案确定", operator: "李华", moduleName: "预问诊" },
  ],
};

// 模拟周报数据（含审核状态）
const mockWeeklyReportsData: Record<string, { 
  id: string; 
  weekNumber: number; 
  year: number; 
  content: string; 
  createdAt: string; 
  author: string; 
  status: WeeklyReportStatus; 
  logs: string[];
  reviewerName?: string;
  reviewedAt?: string;
  reviewComment?: string;
}[]> = {
  "1": [
    { id: "w1", weekNumber: 4, year: 2025, content: "本周完成慧检模块季度复盘，数据表现良好。协调IT部门解决预问诊接口响应慢问题。", createdAt: "2025-01-26", author: "李华", status: "submitted", logs: ["l1", "l2", "l3"] },
    { id: "w2", weekNumber: 3, year: 2025, content: "本周完成慧检模块优化，用户反馈良好。", createdAt: "2025-01-19", author: "李华", status: "approved", logs: ["l1"], reviewerName: "陈强", reviewedAt: "2025-01-20 09:00", reviewComment: "工作内容详实，继续保持" },
    { id: "w3", weekNumber: 2, year: 2025, content: "协调IT部门解决接口问题，预问诊模块恢复正常", createdAt: "2025-01-12", author: "李华", status: "rejected", logs: [], reviewerName: "陈强", reviewedAt: "2025-01-13 10:00", reviewComment: "请补充具体的数据指标和下周计划" },
  ],
};

// 模拟Bug数据
const mockBugsData: Record<string, { id: string; title: string; priority: "high" | "medium" | "low"; status: "open" | "in_progress" | "resolved"; createdAt: string; moduleName?: string }[]> = {
  "1": [
    { id: "b1", title: "报告生成偶发超时", priority: "high", status: "open", createdAt: "2025-01-18", moduleName: "慧检" },
    { id: "b2", title: "部分图片显示异常", priority: "medium", status: "in_progress", createdAt: "2025-01-10", moduleName: "慧检" },
    { id: "b3", title: "流程中断问题", priority: "high", status: "resolved", createdAt: "2025-01-15", moduleName: "预问诊" },
  ],
};

// 检查当前用户是否可以审核周报（区域负责人或管理员）
function canReviewWeeklyReport(): boolean {
  return currentUser.roles.includes("manager") || currentUser.roles.includes("admin");
}

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultNav = searchParams.get("nav") as NavItem || "modules";
  
  const project = mockProjects.find(p => p.id === id);
  const [activeNavItem, setActiveNavItem] = useState<NavItem>(defaultNav);
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [modulesExpanded, setModulesExpanded] = useState(true);

  // 运营状态编辑
  const [operationStatus, setOperationStatus] = useState<OperationStatus>(
    project ? getAggregatedStatus(project.modules) as OperationStatus : "运营中"
  );
  const [acceptanceStatus, setAcceptanceStatus] = useState<"accepted" | "pending">("pending");
  const [editStatusDialog, setEditStatusDialog] = useState(false);
  const [editRegion, setEditRegion] = useState(project?.region || "");
  const [editManager, setEditManager] = useState(project?.manager.name || "");

  // 日志弹窗
  const [logDialog, setLogDialog] = useState(false);
  const [logForm, setLogForm] = useState({ content: "", module: "" });
  const [localLogs, setLocalLogs] = useState<{ id: string; date: string; content: string; operator: string; moduleName?: string }[]>([]);

  // 周报弹窗
  const [weeklyReportDialog, setWeeklyReportDialog] = useState(false);
  const [weeklyReportContent, setWeeklyReportContent] = useState("");

  // 周报审核弹窗
  const [reviewDialog, setReviewDialog] = useState(false);
  const [reviewingReport, setReviewingReport] = useState<{ id: string; content: string; author: string; weekNumber: number; year: number } | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [localWeeklyReports, setLocalWeeklyReports] = useState<typeof mockWeeklyReportsData["1"]>([]);

  // Bug弹窗
  const [bugDialog, setBugDialog] = useState(false);
  const [bugForm, setBugForm] = useState({
    title: "",
    module: "",
    priority: "medium" as "high" | "medium" | "low",
  });

  // 模块状态（本地状态，用于实时更新）
  const [localModules, setLocalModules] = useState<Module[]>(project?.modules || []);

  // 模块状态选项
  const moduleStatusOptions: { value: ModuleStatus; label: string; color: string }[] = [
    { value: "运营中", label: "运营中", color: "bg-success/10 text-success border-success/30" },
    { value: "试运营", label: "试运营", color: "bg-success/10 text-success border-success/30" },
    { value: "运营调试", label: "运营调试", color: "bg-primary/10 text-primary border-primary/30" },
    { value: "期初排查", label: "期初排查", color: "bg-primary/10 text-primary border-primary/30" },
    { value: "实施交付", label: "实施交付", color: "bg-primary/10 text-primary border-primary/30" },
    { value: "已立项", label: "已立项", color: "bg-muted text-muted-foreground border-border" },
    { value: "暂停", label: "暂停", color: "bg-warning/10 text-warning border-warning/30" },
    { value: "挂起", label: "挂起", color: "bg-warning/10 text-warning border-warning/30" },
    { value: "运营回复-回复商务", label: "运营回复-回复商务", color: "bg-destructive/10 text-destructive border-destructive/30" },
    { value: "运营回复-回复实施", label: "运营回复-回复实施", color: "bg-destructive/10 text-destructive border-destructive/30" },
  ];

  // 修改模块状态
  const handleModuleStatusChange = async (moduleId: string, newStatus: ModuleStatus) => {
    try {
      // 调用后端 API 更新模块状态
      await apiClient.updateModule(moduleId, { status: newStatus });

      // 更新本地状态
      setLocalModules(prev => prev.map(m =>
        m.id === moduleId ? { ...m, status: newStatus } : m
      ));
      // 同步更新 mockProjects 中的数据（保持前端数据一致性）
      if (project) {
        const projectIndex = mockProjects.findIndex(p => p.id === project.id);
        if (projectIndex !== -1) {
          const moduleIndex = mockProjects[projectIndex].modules.findIndex(m => m.id === moduleId);
          if (moduleIndex !== -1) {
            mockProjects[projectIndex].modules[moduleIndex].status = newStatus;
          }
        }
      }
      toast.success("模块状态已更新");
    } catch (error: any) {
      console.error('[ProjectDetail] Failed to update module status:', error);
      toast.error(error.response?.data?.error || "更新模块状态失败");
    }
  };

  // 初始化日志和周报数据
  useEffect(() => {
    if (id) {
      setLocalLogs(mockLogsData[id] || []);
      setLocalWeeklyReports(mockWeeklyReportsData[id] || []);
    }
  }, [id]);

  // 获取当前周的日志（周一到周五）
  const currentWeekLogs = useMemo(() => {
    const { startDate } = getCurrentWeekInfo();
    const friday = addDays(startDate, 4);
    
    return localLogs.filter(log => {
      const logDate = new Date(log.date);
      return isWithinInterval(logDate, { start: startDate, end: friday });
    });
  }, [localLogs]);

  // 自动生成周报汇总内容
  const generateWeeklySummary = () => {
    if (currentWeekLogs.length === 0) return "";
    return currentWeekLogs.map(log => `• ${log.content}`).join("\n");
  };

  const handleAddLog = () => {
    setLogForm({ content: "", module: project?.modules[0]?.name || "" });
    setLogDialog(true);
  };

  const handleSubmitLog = () => {
    if (!logForm.content.trim()) {
      toast.error("请输入日志内容");
      return;
    }
    
    const newLog = {
      id: `l_${Date.now()}`,
      date: format(new Date(), "yyyy-MM-dd"),
      content: logForm.content,
      operator: "当前用户",
      moduleName: logForm.module,
    };
    
    setLocalLogs(prev => [newLog, ...prev]);
    toast.success("日志已添加");
    setLogDialog(false);
    setLogForm({ content: "", module: "" });
  };

  const handleOpenWeeklyReport = () => {
    if (!canEditWeeklyReport()) {
      toast.error("已过周六24点，本周周报不可编辑");
      return;
    }
    setWeeklyReportContent(generateWeeklySummary());
    setWeeklyReportDialog(true);
  };

  const handleSubmitWeeklyReport = () => {
    if (!weeklyReportContent.trim()) {
      toast.error("请输入周报内容");
      return;
    }
    const { weekNumber, year } = getCurrentWeekInfo();
    
    // 添加到本地周报列表，状态为待审核
    const newReport = {
      id: `w_${Date.now()}`,
      weekNumber,
      year,
      content: weeklyReportContent,
      createdAt: format(new Date(), "yyyy-MM-dd"),
      author: currentUser.name,
      status: "submitted" as WeeklyReportStatus,
      logs: currentWeekLogs.map(l => l.id),
    };
    
    setLocalWeeklyReports(prev => [newReport, ...prev]);
    toast.success(`第 ${weekNumber} 周周报已提交，等待区域负责人审核`);
    setWeeklyReportDialog(false);
    setWeeklyReportContent("");
  };

  // 打开审核弹窗
  const handleOpenReview = (report: typeof localWeeklyReports[0]) => {
    setReviewingReport({
      id: report.id,
      content: report.content,
      author: report.author,
      weekNumber: report.weekNumber,
      year: report.year,
    });
    setReviewComment("");
    setReviewDialog(true);
  };

  // 审核通过
  const handleApproveReport = () => {
    if (!reviewingReport) return;
    
    setLocalWeeklyReports(prev => prev.map(r => 
      r.id === reviewingReport.id 
        ? { 
            ...r, 
            status: "approved" as WeeklyReportStatus,
            reviewerName: currentUser.name,
            reviewedAt: format(new Date(), "yyyy-MM-dd HH:mm"),
            reviewComment: reviewComment || "审核通过",
          } 
        : r
    ));
    
    toast.success("周报已审核通过");
    setReviewDialog(false);
    setReviewingReport(null);
    setReviewComment("");
  };

  // 审核驳回
  const handleRejectReport = () => {
    if (!reviewingReport) return;
    if (!reviewComment.trim()) {
      toast.error("请填写驳回原因");
      return;
    }
    
    setLocalWeeklyReports(prev => prev.map(r => 
      r.id === reviewingReport.id 
        ? { 
            ...r, 
            status: "rejected" as WeeklyReportStatus,
            reviewerName: currentUser.name,
            reviewedAt: format(new Date(), "yyyy-MM-dd HH:mm"),
            reviewComment,
          } 
        : r
    ));
    
    toast.success("周报已驳回");
    setReviewDialog(false);
    setReviewingReport(null);
    setReviewComment("");
  };

  const handleSubmitBug = () => {
    if (!bugForm.title.trim() || !bugForm.module) {
      toast.error("请填写完整信息");
      return;
    }
    toast.success("Bug已提交");
    setBugDialog(false);
    setBugForm({ title: "", module: "", priority: "medium" });
  };

  const handleSaveStatus = () => {
    toast.success("状态已更新");
    setEditStatusDialog(false);
  };

  // 导航项配置
  const navItems: { key: NavItem; label: string; icon: React.ElementType }[] = [
    { key: "modules", label: "模块明细", icon: Layers },
    { key: "timeentry", label: "工时录入", icon: Timer },
    { key: "logs", label: "运营日志", icon: Clock },
    { key: "weekly", label: "周报", icon: FileText },
    { key: "bugs", label: "Bug列表", icon: Bug },
  ];

  if (!project) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-96">
          <p className="text-muted-foreground">项目不存在</p>
          <Button variant="link" onClick={() => navigate("/projects")}>
            返回项目列表
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const aggStatus = getAggregatedStatus(localModules);
  const health = healthConfig[project.healthLevel];
  const weekInfo = getCurrentWeekInfo();
  const canEdit = canEditWeeklyReport();
  // weeklyReports变量已被localWeeklyReports替代
  const bugs = mockBugsData[project.id] || [];

  // 为模块添加验收状态（使用localModules以支持状态更新）
  const modulesWithAcceptance = localModules.map((m) => ({
    ...m,
    acceptanceStatus: m.acceptanceStatus || "not_started" as "accepted" | "pending" | "not_started",
  }));

  // 计算项目验收状态（从模块聚合）
  const projectAcceptance = getProjectAcceptanceStatus(localModules);
  const acceptanceConfig = acceptanceStatusConfig[projectAcceptance];

  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0">
        {/* Header */}
        <div className="flex items-start gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/projects")}
            className="mt-1"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold">{project.hospitalName}</h1>
              <Badge className={cn(health.bg, health.text, health.border, "border")}>
                {health.label}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm mt-1">L3 执行层 · 项目详情</p>
          </div>
        </div>

        {/* 基础档案 - 全宽 */}
        <Card className="p-5 animate-fade-in">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" />
            基础档案
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 ml-2"
              onClick={() => setEditStatusDialog(true)}
            >
              <Pencil className="h-3 w-3 mr-1" />
              编辑
            </Button>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">区域：</span>
              <span>{editRegion || project.region} · {project.province}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">负责人：</span>
              <span>{editManager || project.manager.name}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">运营状态：</span>
              <span className={cn(
                "status-badge",
                statusColorMap[aggStatus].bg,
                statusColorMap[aggStatus].text
              )}>
                {operationStatus}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">验收状态：</span>
              <Badge 
                variant="outline" 
                className={cn(
                  "text-xs",
                  acceptanceConfig.bg,
                  acceptanceConfig.text,
                  acceptanceConfig.border
                )}
              >
                {acceptanceConfig.label}
              </Badge>
            </div>
          </div>
        </Card>

        {/* 左右布局区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 左侧 - 导航列表 */}
          <div className="lg:col-span-3">
            <Card className="p-4 sticky top-4">
              <h3 className="font-semibold mb-4 text-sm text-muted-foreground flex items-center gap-2">
                <Layers className="h-4 w-4" />
                内容导航
              </h3>
              <div className="space-y-1">
                {/* 模块明细 - 可展开的二级目录 */}
                <Collapsible open={modulesExpanded} onOpenChange={setModulesExpanded}>
                  <CollapsibleTrigger asChild>
                    <button
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                        "bg-gradient-to-r from-primary/5 to-transparent",
                        "hover:from-primary/10 hover:to-primary/5",
                        "border border-transparent hover:border-primary/20"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-md bg-primary/10">
                          <Layers className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <span>模块明细</span>
                        <Badge variant="secondary" className="text-xs h-5 px-1.5">
                          {modulesWithAcceptance.length}
                        </Badge>
                      </div>
                      <ChevronDown className={cn(
                        "h-4 w-4 text-muted-foreground transition-transform duration-200",
                        modulesExpanded && "rotate-180"
                      )} />
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-1 ml-2 pl-3 border-l-2 border-primary/20 space-y-0.5">
                    {modulesWithAcceptance.map((module) => {
                      const isSelected = selectedModule === module.id;
                      const isRejected = module.status.includes("运营回复");
                      return (
                        <button
                          key={module.id}
                          onClick={() => {
                            setActiveNavItem("modules");
                            setSelectedModule(module.id);
                          }}
                          className={cn(
                            "w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-all",
                            isSelected 
                              ? "bg-primary text-primary-foreground font-medium shadow-sm" 
                              : isRejected
                                ? "hover:bg-destructive/10 text-destructive"
                                : "hover:bg-muted/60 text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <span className="truncate">{module.name}</span>
                          {isSelected ? (
                            <Check className="h-3.5 w-3.5 flex-shrink-0" />
                          ) : isRejected ? (
                            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </CollapsibleContent>
                </Collapsible>

                {/* 分隔线 */}
                <div className="my-2 border-t border-border/50" />

                {/* 其他导航项 */}
                {navItems.filter(item => item.key !== "modules").map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNavItem === item.key && !selectedModule;
                  const iconBgColors: Record<string, string> = {
                    timeentry: "bg-purple-500/10",
                    logs: "bg-blue-500/10",
                    weekly: "bg-green-500/10",
                    bugs: "bg-orange-500/10",
                  };
                  const iconColors: Record<string, string> = {
                    timeentry: "text-purple-500",
                    logs: "text-blue-500",
                    weekly: "text-green-500",
                    bugs: "text-orange-500",
                  };
                  return (
                    <button
                      key={item.key}
                      onClick={() => {
                        setActiveNavItem(item.key);
                        setSelectedModule(null);
                      }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all",
                        isActive 
                          ? "bg-primary/10 text-primary font-medium border border-primary/20" 
                          : "hover:bg-muted/60 text-muted-foreground hover:text-foreground border border-transparent"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <div className={cn("p-1.5 rounded-md", iconBgColors[item.key] || "bg-muted")}>
                          <Icon className={cn("h-3.5 w-3.5", isActive ? "text-primary" : iconColors[item.key] || "text-muted-foreground")} />
                        </div>
                        <span>{item.label}</span>
                      </div>
                      <ChevronRight className={cn(
                        "h-4 w-4 text-muted-foreground transition-transform",
                        isActive && "text-primary rotate-90"
                      )} />
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* 右侧 - 内容区域 */}
          <div className="lg:col-span-9">
            {/* 模块数据录入 - 当选中模块时直接显示数据录入，不再显示重复的模块列表 */}
            {activeNavItem === "modules" && selectedModule && (
              <Card className="p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary" />
                    {modulesWithAcceptance.find(m => m.id === selectedModule)?.name} - 运营数据录入
                  </h3>
                  <div className="flex items-center gap-2">
                    {/* 模块状态选择 */}
                    <Select
                      value={modulesWithAcceptance.find(m => m.id === selectedModule)?.status}
                      onValueChange={(value) => handleModuleStatusChange(selectedModule, value as ModuleStatus)}
                    >
                      <SelectTrigger className="w-[160px] h-8">
                        <SelectValue>
                          {(() => {
                            const currentModule = modulesWithAcceptance.find(m => m.id === selectedModule);
                            const statusConfig = moduleStatusOptions.find(s => s.value === currentModule?.status);
                            return statusConfig ? (
                              <Badge variant="outline" className={cn("text-xs", statusConfig.color)}>
                                {statusConfig.label}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">{currentModule?.status}</span>
                            );
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {moduleStatusOptions.map((status) => (
                          <SelectItem key={status.value} value={status.value}>
                            <Badge variant="outline" className={cn("text-xs", status.color)}>
                              {status.label}
                            </Badge>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-xs",
                        modulesWithAcceptance.find(m => m.id === selectedModule)?.acceptanceStatus === "accepted"
                          ? "bg-success/10 text-success border-success/30"
                          : "bg-warning/10 text-warning border-warning/30"
                      )}
                    >
                      {modulesWithAcceptance.find(m => m.id === selectedModule)?.acceptanceStatus === "accepted" ? "已验收" : "待验收"}
                    </Badge>
                  </div>
                </div>
                <ModuleDataEntry
                  moduleName={modulesWithAcceptance.find(m => m.id === selectedModule)?.name || ""}
                  hospitalId={id}
                  hospitalName={project.hospitalName}
                  preselectedHospital={true}
                />
              </Card>
            )}

            {/* 未选中模块时的提示 */}
            {activeNavItem === "modules" && !selectedModule && (
              <Card className="p-8 animate-fade-in text-center">
                <Layers className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="font-semibold mb-2">请选择模块</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  在左侧导航中展开"模块明细"，点击具体模块查看运营数据录入
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {modulesWithAcceptance.map((module) => (
                    <Button
                      key={module.id}
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedModule(module.id)}
                      className="gap-1"
                    >
                      {module.name}
                      <ChevronRight className="h-3 w-3" />
                    </Button>
                  ))}
                </div>
              </Card>
            )}

            {/* 工时录入 */}
            {activeNavItem === "timeentry" && (
              <Card className="p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Timer className="h-4 w-4 text-primary" />
                    工时录入 - {project.hospitalName}
                  </h3>
                </div>
                <TimeEntryForm 
                  modules={modulesWithAcceptance}
                  hospitalId={project.id}
                  hospitalName={project.hospitalName}
                />
              </Card>
            )}

            {/* 运营日志 */}
            {activeNavItem === "logs" && (
              <Card className="p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    运营日志
                  </h3>
                  <Button size="sm" className="gap-1" onClick={handleAddLog}>
                    <Plus className="h-4 w-4" />
                    新建日志
                  </Button>
                </div>
                <div className="relative max-h-[500px] overflow-y-auto">
                  {localLogs.length > 0 ? (
                    <>
                      <div className="absolute left-2 top-0 bottom-0 w-px bg-border" />
                      <div className="space-y-4 pl-8">
                        {localLogs.map((log) => (
                          <div key={log.id} className="relative">
                            <div className="absolute -left-6 top-1.5 w-2 h-2 rounded-full bg-primary" />
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span>{log.date}</span>
                                <span>·</span>
                                <span>{log.operator}</span>
                                {log.moduleName && (
                                  <>
                                    <span>·</span>
                                    <Badge variant="secondary" className="text-xs h-5">
                                      {log.moduleName}
                                    </Badge>
                                  </>
                                )}
                              </div>
                              <p className="text-sm">{log.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      暂无日志记录
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* 周报 */}
            {activeNavItem === "weekly" && (
              <Card className="p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      周报
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        <Calendar className="h-3 w-3 mr-1" />
                        {weekInfo.year}年 第{weekInfo.weekNumber}周
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatWeekRange(weekInfo.startDate, weekInfo.endDate)}
                      </span>
                      {!canEdit && (
                        <Badge variant="destructive" className="text-xs">已截止</Badge>
                      )}
                    </div>
                  </div>
                  <Button size="sm" onClick={handleOpenWeeklyReport} className="gap-1" disabled={!canEdit}>
                    <Plus className="h-4 w-4" />
                    新增周报
                  </Button>
                </div>

                {/* 本周日志汇总 */}
                {currentWeekLogs.length > 0 && (
                  <div className="mb-4 p-3 rounded-lg bg-muted/30 border border-dashed">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">本周日志汇总（周一至周五）</span>
                      <Badge variant="secondary" className="text-xs">{currentWeekLogs.length}条</Badge>
                    </div>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      {currentWeekLogs.slice(0, 5).map(log => (
                        <li key={log.id} className="flex items-start gap-2">
                          <span className="text-primary">•</span>
                          <span>{log.content}</span>
                        </li>
                      ))}
                      {currentWeekLogs.length > 5 && (
                        <li className="text-xs">... 共 {currentWeekLogs.length} 条日志</li>
                      )}
                    </ul>
                  </div>
                )}

                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {localWeeklyReports.length > 0 ? (
                    localWeeklyReports.map((report) => {
                      const statusConfig = weeklyReportStatusConfig[report.status];
                      const canReview = canReviewWeeklyReport() && report.status === "submitted";
                      
                      return (
                        <div key={report.id} className={cn(
                          "p-4 rounded-lg border",
                          statusConfig.bgClass,
                          statusConfig.borderClass
                        )}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline">
                                {report.year}年 第{report.weekNumber}周
                              </Badge>
                              <Badge 
                                variant="outline" 
                                className={cn("text-xs", statusConfig.bgClass, statusConfig.textClass)}
                              >
                                {statusConfig.label}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">{report.createdAt}</span>
                              {canReview && (
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  className="h-7 text-xs gap-1"
                                  onClick={() => handleOpenReview(report)}
                                >
                                  <CheckCircle className="h-3 w-3" />
                                  审核
                                </Button>
                              )}
                            </div>
                          </div>
                          
                          <p className="text-sm whitespace-pre-line mb-3">{report.content}</p>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              提交人：{report.author}
                            </span>
                            {report.logs.length > 0 && (
                              <span className="text-xs text-muted-foreground">
                                关联日志：{report.logs.length}条
                              </span>
                            )}
                          </div>

                          {/* 审核信息 */}
                          {(report.status === "approved" || report.status === "rejected") && report.reviewerName && (
                            <div className={cn(
                              "mt-3 pt-3 border-t",
                              report.status === "approved" ? "border-success/30" : "border-destructive/30"
                            )}>
                              <div className="flex items-start gap-2">
                                <MessageSquare className={cn(
                                  "h-4 w-4 mt-0.5",
                                  report.status === "approved" ? "text-success" : "text-destructive"
                                )} />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                                    <span>审核人：{report.reviewerName}</span>
                                    <span>·</span>
                                    <span>{report.reviewedAt}</span>
                                  </div>
                                  <p className={cn(
                                    "text-sm",
                                    report.status === "approved" ? "text-success" : "text-destructive"
                                  )}>
                                    {report.reviewComment}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      暂无周报记录
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* Bug列表 */}
            {activeNavItem === "bugs" && (
              <Card className="p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Bug className="h-4 w-4 text-primary" />
                    Bug列表
                    <Badge variant="secondary">{bugs.length}</Badge>
                  </h3>
                  <Button size="sm" onClick={() => setBugDialog(true)} className="gap-1">
                    <Plus className="h-4 w-4" />
                    新增Bug
                  </Button>
                </div>
                <div className="space-y-3 max-h-[500px] overflow-y-auto">
                  {bugs.length > 0 ? (
                    bugs.map((bug) => (
                      <div key={bug.id} className="p-3 rounded-lg border bg-muted/20">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">{bug.title}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className={cn("text-xs", priorityLabels[bug.priority].class)}>
                              {priorityLabels[bug.priority].label}
                            </Badge>
                            <Badge variant="outline" className={cn("text-xs", statusLabels[bug.status].class)}>
                              {statusLabels[bug.status].label}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          {bug.moduleName && <span>模块：{bug.moduleName}</span>}
                          <span>创建：{bug.createdAt}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      暂无Bug记录
                    </div>
                  )}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* 编辑状态弹窗 */}
      <Dialog open={editStatusDialog} onOpenChange={setEditStatusDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑项目信息</DialogTitle>
            <DialogDescription>修改区域、负责人、运营状态和验收状态</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>区域</Label>
              <Select value={editRegion} onValueChange={setEditRegion}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {regionOptions.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>负责人</Label>
              <Input 
                value={editManager} 
                onChange={(e) => setEditManager(e.target.value)}
                placeholder="输入负责人姓名"
              />
            </div>
            <div className="grid gap-2">
              <Label>运营状态</Label>
              <Select value={operationStatus} onValueChange={(v) => setOperationStatus(v as OperationStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {operationStatusOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>验收状态</Label>
              <Select value={acceptanceStatus} onValueChange={(v) => setAcceptanceStatus(v as "accepted" | "pending")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="accepted">已验收</SelectItem>
                  <SelectItem value="pending">未验收</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditStatusDialog(false)}>取消</Button>
            <Button onClick={handleSaveStatus}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新建日志弹窗 */}
      <Dialog open={logDialog} onOpenChange={setLogDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建运营日志</DialogTitle>
            <DialogDescription>记录今日运营工作内容</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>关联模块</Label>
              <Select value={logForm.module} onValueChange={(v) => setLogForm({ ...logForm, module: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="选择模块（可选）" />
                </SelectTrigger>
                <SelectContent>
                  {project.modules.map((m) => (
                    <SelectItem key={m.id} value={m.name}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>日志内容 *</Label>
              <Textarea
                value={logForm.content}
                onChange={(e) => setLogForm({ ...logForm, content: e.target.value })}
                placeholder="请输入今日运营工作内容..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLogDialog(false)}>取消</Button>
            <Button onClick={handleSubmitLog}>保存日志</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 周报弹窗 */}
      <Dialog open={weeklyReportDialog} onOpenChange={setWeeklyReportDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>新增周报</DialogTitle>
            <DialogDescription>
              {weekInfo.year}年 第{weekInfo.weekNumber}周（{formatWeekRange(weekInfo.startDate, weekInfo.endDate)}）
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {currentWeekLogs.length > 0 && (
              <div className="p-3 rounded-lg bg-muted/30 border border-dashed">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">已自动汇总本周日志（{currentWeekLogs.length}条）</span>
                </div>
              </div>
            )}
            <div className="grid gap-2">
              <Label>周报内容</Label>
              <Textarea
                value={weeklyReportContent}
                onChange={(e) => setWeeklyReportContent(e.target.value)}
                placeholder="请输入本周工作总结..."
                rows={8}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWeeklyReportDialog(false)}>取消</Button>
            <Button onClick={handleSubmitWeeklyReport}>提交周报</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bug弹窗 */}
      <Dialog open={bugDialog} onOpenChange={setBugDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新增Bug</DialogTitle>
            <DialogDescription>提交新的Bug记录</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>所属模块 *</Label>
              <Select value={bugForm.module} onValueChange={(v) => setBugForm({ ...bugForm, module: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="选择模块" />
                </SelectTrigger>
                <SelectContent>
                  {project.modules.map((m) => (
                    <SelectItem key={m.id} value={m.name}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Bug标题 *</Label>
              <Input
                value={bugForm.title}
                onChange={(e) => setBugForm({ ...bugForm, title: e.target.value })}
                placeholder="请简要描述Bug"
              />
            </div>
            <div className="grid gap-2">
              <Label>优先级</Label>
              <Select 
                value={bugForm.priority} 
                onValueChange={(v) => setBugForm({ ...bugForm, priority: v as "high" | "medium" | "low" })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">高</SelectItem>
                  <SelectItem value="medium">中</SelectItem>
                  <SelectItem value="low">低</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBugDialog(false)}>取消</Button>
            <Button onClick={handleSubmitBug}>提交</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 周报审核弹窗 */}
      <Dialog open={reviewDialog} onOpenChange={setReviewDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-primary" />
              审核周报
            </DialogTitle>
            <DialogDescription>
              {reviewingReport && `${reviewingReport.year}年 第${reviewingReport.weekNumber}周 · 提交人：${reviewingReport.author}`}
            </DialogDescription>
          </DialogHeader>
          
          {reviewingReport && (
            <div className="py-4">
              <div className="p-3 rounded-lg bg-muted/30 border mb-4">
                <p className="text-sm whitespace-pre-line">{reviewingReport.content}</p>
              </div>
              
              <div className="grid gap-2">
                <Label>审核意见</Label>
                <Textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="请输入审核意见（驳回时必填）..."
                  rows={3}
                />
              </div>
            </div>
          )}
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setReviewDialog(false)}>
              取消
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleRejectReport}
              className="gap-1"
            >
              <X className="h-4 w-4" />
              驳回
            </Button>
            <Button 
              variant="default" 
              onClick={handleApproveReport}
              className="gap-1 bg-success hover:bg-success/90"
            >
              <Check className="h-4 w-4" />
              通过
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
