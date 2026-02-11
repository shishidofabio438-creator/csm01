import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Building2, User, MapPin, AlertCircle, TrendingUp, Clock, Plus, Bug, FileText, Layers, CheckCircle, Pencil, ChevronRight, Calendar, ChevronDown, Check, X, MessageSquare, Timer, Loader2, Settings, ClipboardEdit, Trash2, Info } from "lucide-react";
import { statusColorMap, getAggregatedStatus, getProjectAcceptanceStatus, acceptanceStatusConfig } from "@/utils/statusUtils";
import { regionOptions } from "@/data/masterData";
import { weeklyReportStatusConfig, type WeeklyReportStatus } from "@/data/logsAndReports";
import { apiClient, ModuleFieldConfig, HospitalBaselineConfig } from "@/services/api";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import type { Module, HospitalWithModules, Bug as BugType, OperationLog } from "@/types/models";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useState, useMemo, useEffect } from "react";
import { ModuleDataEntry } from "@/components/projects/ModuleDataEntry";
import { TimeEntryForm } from "@/components/projects/TimeEntryForm";
import { ModuleTimeStats } from "@/components/projects/ModuleTimeStats";
import { TimeEntryList } from "@/components/projects/TimeEntryList";
import { ConfigureModulesDialog } from "@/components/projects/ConfigureModulesDialog";
import { HealthScoreDialog } from "@/components/health/HealthScoreDialog";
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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

// 检查内容是否可以编辑（创建后一周内可编辑）
function canEditContent(createdAt: string): boolean {
  const now = new Date();
  const created = new Date(createdAt);
  const oneWeekLater = new Date(created);
  oneWeekLater.setDate(oneWeekLater.getDate() + 7);
  return isBefore(now, oneWeekLater);
}

// 导航项类型
type NavItem = "modules" | "logs" | "weekly" | "bugs" | "timeentry";

// 周报类型
interface WeeklyReport {
  id: string;
  weekNumber: number;
  year: number;
  content: string;
  createdAt: string;
  authorName: string;
  status: WeeklyReportStatus;
  reviewerName?: string;
  reviewedAt?: string;
  reviewComment?: string;
}

// Bug类型
interface BugItem {
  id: string;
  title: string;
  priority: "high" | "medium" | "low";
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
  moduleName?: string;
  description?: string;
  images?: string[];
  faqId?: string;
}

// 运营日志类型
interface OperationLogItem {
  id: string;
  date: string;
  content: string;
  operator: string;
  moduleName?: string;
}

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultNav = searchParams.get("nav") as NavItem || "modules";
  const actionParam = searchParams.get("action");
  const { currentUser } = useCurrentUser();

  // 从API加载项目数据
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // 运营日志（从API加载）
  const [localLogs, setLocalLogs] = useState<OperationLogItem[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  // 周报（从API加载）
  const [localWeeklyReports, setLocalWeeklyReports] = useState<WeeklyReport[]>([]);
  const [weeklyLoading, setWeeklyLoading] = useState(false);

  // Bug列表（从API加载）
  const [bugs, setBugs] = useState<BugItem[]>([]);
  const [bugsLoading, setBugsLoading] = useState(false);

  // 加载项目数据
  const loadProject = async (silent = false) => {
    if (!id) return;
    try {
      if (!silent) {
        setLoading(true);
      }
      const response = await apiClient.getHospitalsWithModules();
      const hospitals = response?.data || [];
      const hospital = hospitals.find((h: any) => h.id === id);
      if (hospital) {
        setProject({
          id: hospital.id,
          hospitalName: hospital.name,
          province: hospital.province,
          region: hospital.region,
          manager: hospital.manager,
          healthLevel: hospital.healthLevel || 'green',
          healthScore: hospital.healthScore,
          operationStatus: hospital.operationStatus,
          launchDate: hospital.launchDate,
          modules: hospital.modules?.map((m: any) => ({
            id: m.id,
            name: m.name,
            status: m.status,
            rejectReason: m.rejectReason,
            startDate: m.startDate,
            acceptanceStatus: m.acceptanceStatus,
          })) || [],
        });
      }
    } catch (error) {
      console.error('Failed to load project:', error);
      if (!silent) {
        toast.error('加载项目数据失败');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  // 模块状态选项（从数据维护的运营状态API加载）
  const [moduleStatusOptions, setModuleStatusOptions] = useState<Array<{
    id: string;
    value: string;
    label: string;
    color: string;
    colorKey: string;
  }>>([]);

  // 加载模块状态选项（从数据维护的运营状态获取）
  useEffect(() => {
    const loadModuleStatuses = async () => {
      try {
        const statuses = await apiClient.getOperationStatuses();
        setModuleStatusOptions(statuses);
      } catch (error) {
        console.error('Failed to load module statuses:', error);
        // 如果加载失败，使用默认值
        setModuleStatusOptions([
          { id: '1', value: '运营中', label: '运营中', color: 'bg-success/20 text-success border-success/50', colorKey: 'success' },
          { id: '2', value: '试运营', label: '试运营', color: 'bg-success/20 text-success border-success/50', colorKey: 'success' },
          { id: '3', value: '运营调试', label: '运营调试', color: 'bg-success/20 text-success border-success/50', colorKey: 'success' },
          { id: '4', value: '期初排查', label: '期初排查', color: 'bg-primary/20 text-primary border-primary/50', colorKey: 'primary' },
          { id: '5', value: '实施交付', label: '实施交付', color: 'bg-primary/20 text-primary border-primary/50', colorKey: 'primary' },
          { id: '6', value: '已立项', label: '已立项', color: 'bg-muted text-muted-foreground border-border', colorKey: 'muted' },
          { id: '7', value: '暂停', label: '暂停', color: 'bg-warning/20 text-warning border-warning/50', colorKey: 'warning' },
          { id: '8', value: '挂起', label: '挂起', color: 'bg-warning/20 text-warning border-warning/50', colorKey: 'warning' },
          { id: '9', value: '运营回复-回复商务', label: '运营回复-回复商务', color: 'bg-destructive/20 text-destructive border-destructive/50', colorKey: 'destructive' },
          { id: '10', value: '运营回复-回复实施', label: '运营回复-回复实施', color: 'bg-destructive/20 text-destructive border-destructive/50', colorKey: 'destructive' },
        ]);
      }
    };
    loadModuleStatuses();
  }, []);

  // 加载项目数据
  useEffect(() => {
    loadProject();
  }, [id]);

  // 加载运营日志
  useEffect(() => {
    const loadLogs = async () => {
      if (!id) return;
      try {
        setLogsLoading(true);
        const response = await apiClient.getOperationLogs(id);
        const logs = (response.data || []).map((log: any) => ({
          id: log.id,
          date: log.date || log.createdAt?.split('T')[0],
          content: log.content,
          operator: log.operatorName || log.operator || '未知',
          moduleName: log.moduleName,
        }));
        setLocalLogs(logs);
      } catch (error) {
        console.error('Failed to load operation logs:', error);
      } finally {
        setLogsLoading(false);
      }
    };
    loadLogs();
  }, [id]);

  // 加载周报
  useEffect(() => {
    const loadWeeklyReports = async () => {
      if (!id) return;
      try {
        setWeeklyLoading(true);
        const response = await apiClient.getWeeklyReports(id);
        const reports = (response.data || []).map((r: any) => ({
          id: r.id,
          weekNumber: r.weekNumber,
          year: r.year,
          content: r.content,
          createdAt: r.createdAt?.split('T')[0] || r.createdAt,
          authorName: r.authorName || '未知',
          status: r.status as WeeklyReportStatus,
          reviewerName: r.reviewerName,
          reviewedAt: r.reviewedAt,
          reviewComment: r.reviewComment,
        }));
        setLocalWeeklyReports(reports);
      } catch (error) {
        console.error('Failed to load weekly reports:', error);
      } finally {
        setWeeklyLoading(false);
      }
    };
    loadWeeklyReports();
  }, [id]);

  // 加载Bug列表
  useEffect(() => {
    const loadBugs = async () => {
      if (!id) return;
      try {
        setBugsLoading(true);
        const response = await apiClient.getBugsByHospital(id);
        const bugList = (response.data || []).map((b: any) => ({
          id: b.id,
          title: b.title,
          priority: b.priority || 'medium',
          status: b.status || 'open',
          createdAt: b.createdAt?.split('T')[0] || b.createdAt,
          moduleName: b.moduleName,
        }));
        setBugs(bugList);
      } catch (error) {
        console.error('Failed to load bugs:', error);
      } finally {
        setBugsLoading(false);
      }
    };
    loadBugs();
  }, [id]);

  const [activeNavItem, setActiveNavItem] = useState<NavItem>(defaultNav);
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [modulesExpanded, setModulesExpanded] = useState(true);

  // 医院信息编辑
  const [editStatusDialog, setEditStatusDialog] = useState(false);
  const [editRegion, setEditRegion] = useState(project?.region || "");
  const [editManager, setEditManager] = useState(project?.manager.name || "");

  // 健康度对话框
  const [healthScoreDialog, setHealthScoreDialog] = useState(false);
  const [healthScoreData, setHealthScoreData] = useState<any>(null);
  const [healthScoreLoading, setHealthScoreLoading] = useState(false);

  // 当 project 加载后更新编辑状态
  useEffect(() => {
    if (project) {
      setEditRegion(project.region || "");
      setEditManager(project.manager?.name || "");
    }
  }, [project]);

  // 日志弹窗
  const [logDialog, setLogDialog] = useState(false);
  const [logForm, setLogForm] = useState({ content: "", module: "" });
  const [editingLog, setEditingLog] = useState<OperationLogItem | null>(null);
  const [deleteLogDialog, setDeleteLogDialog] = useState<OperationLogItem | null>(null);

  // 周报弹窗
  const [weeklyReportDialog, setWeeklyReportDialog] = useState(false);
  const [weeklyReportContent, setWeeklyReportContent] = useState("");
  const [editingReport, setEditingReport] = useState<WeeklyReport | null>(null);
  const [deleteReportDialog, setDeleteReportDialog] = useState<WeeklyReport | null>(null);

  // Bug弹窗
  const [bugDialog, setBugDialog] = useState(false);
  const [editingBug, setEditingBug] = useState<BugItem | null>(null);
  const [bugForm, setBugForm] = useState({
    title: "",
    module: "",
    priority: "medium" as "high" | "medium" | "low",
    description: "",
    images: [] as string[],
  });

  // 配置模块弹窗
  const [configureModulesDialog, setConfigureModulesDialog] = useState(false);
  const [shouldRefreshAfterConfigure, setShouldRefreshAfterConfigure] = useState(false);

  // 工时统计刷新触发器
  const [timeStatsRefresh, setTimeStatsRefresh] = useState(0);

  // 数据初始化显示状态（使用医院基线数据）
  const [showDataInit, setShowDataInit] = useState(false);
  const [baselineData, setBaselineData] = useState<Record<string, any>>({});
  const [fieldConfigsByCategory, setFieldConfigsByCategory] = useState<Record<string, HospitalBaselineConfig[]>>({});
  const [baselineLoading, setBaselineLoading] = useState(false);
  const [baselineSaving, setBaselineSaving] = useState(false);

  // 加载医院基线数据和字段配置
  const loadBaselineData = async () => {
    if (!id) return;
    setBaselineLoading(true);
    try {
      // 加载医院基线数据
      const hospitalBaseline = await apiClient.getHospitalBaselineData(id);
      const savedData = hospitalBaseline?.data || {};

      // 尝试从 localStorage 恢复草稿
      const draftKey = `baseline_draft_${id}`;
      const draftData = localStorage.getItem(draftKey);
      if (draftData) {
        try {
          const draft = JSON.parse(draftData);
          // 如果有草稿，询问用户是否恢复
          const hasDraft = Object.keys(draft).length > 0;
          if (hasDraft) {
            // 合并草稿数据（草稿优先）
            setBaselineData({ ...savedData, ...draft });
            toast.info("已恢复未保存的草稿数据", { duration: 3000 });
          } else {
            setBaselineData(savedData);
          }
        } catch (e) {
          console.error('Failed to parse draft:', e);
          setBaselineData(savedData);
        }
      } else {
        setBaselineData(savedData);
      }

      // 加载按分类分组的字段配置
      const configs = await apiClient.getHospitalBaselineConfigsGrouped();
      console.log('[ProjectDetail] Loaded baseline configs:', {
        totalCategories: Object.keys(configs).length,
        categories: Object.keys(configs),
        details: Object.entries(configs).map(([cat, fields]) => ({
          category: cat,
          label: fields[0]?.categoryLabel,
          fieldCount: fields.length
        }))
      });
      setFieldConfigsByCategory(configs);
    } catch (error) {
      console.error('Failed to load baseline data:', error);
      toast.error("加载基线数据失败");
    } finally {
      setBaselineLoading(false);
    }
  };

  // 保存医院基线数据
  const saveBaselineData = async () => {
    if (!id) return;
    setBaselineSaving(true);
    try {
      // 检查是否有任何非空值
      const hasValue = Object.values(baselineData).some(v => v !== undefined && v !== null && v !== '' && v !== 0);
      if (hasValue) {
        await apiClient.saveHospitalBaselineData(id, baselineData);

        // 保存成功后清除草稿
        const draftKey = `baseline_draft_${id}`;
        localStorage.removeItem(draftKey);

        toast.success("基线数据已保存");
        setShowDataInit(false);
      } else {
        toast.warning("请至少填写一个字段");
      }
    } catch (error) {
      console.error('Failed to save baseline data:', error);
      toast.error("保存失败");
    } finally {
      setBaselineSaving(false);
    }
  };

  // 当显示数据初始化时加载数据
  useEffect(() => {
    if (showDataInit && id) {
      loadBaselineData();
    }
  }, [showDataInit, id]);

  // 自动保存草稿到 localStorage
  useEffect(() => {
    if (!id || !showDataInit) return;

    // 防抖：延迟保存，避免频繁写入
    const timer = setTimeout(() => {
      const draftKey = `baseline_draft_${id}`;
      // 只保存有值的字段
      const draftData: Record<string, any> = {};
      Object.entries(baselineData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          draftData[key] = value;
        }
      });

      if (Object.keys(draftData).length > 0) {
        localStorage.setItem(draftKey, JSON.stringify(draftData));
        console.log('Draft auto-saved:', Object.keys(draftData).length, 'fields');
      }
    }, 1000); // 1秒防抖

    return () => clearTimeout(timer);
  }, [baselineData, id, showDataInit]);

  // 响应 URL 参数打开模块配置对话框
  useEffect(() => {
    if (actionParam === 'configure-modules' && project) {
      setConfigureModulesDialog(true);
      // 打开对话框后，清除 URL 参数，避免刷新时重复打开
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete('action');
      window.history.replaceState({}, '', newUrl.toString());
    }
  }, [actionParam, project]);

  // 监听对话框关闭，如果需要刷新则刷新数据
  useEffect(() => {
    if (!configureModulesDialog && shouldRefreshAfterConfigure) {
      console.log('[ProjectDetail] Dialog closed, refreshing project data');
      refreshProject();
      setShouldRefreshAfterConfigure(false);
    }
  }, [configureModulesDialog, shouldRefreshAfterConfigure]);

  // 刷新项目数据
  const refreshProject = async () => {
    if (!id) return;
    try {
      const response = await apiClient.getHospitalsWithModules();
      const hospitals = response?.data || [];
      const hospital = hospitals.find((h: any) => h.id === id);
      if (hospital) {
        setProject({
          id: hospital.id,
          hospitalName: hospital.name,
          province: hospital.province,
          region: hospital.region,
          manager: hospital.manager,
          healthLevel: hospital.healthLevel || 'green',
          operationStatus: hospital.operationStatus,
          launchDate: hospital.launchDate,
          modules: hospital.modules?.map((m: any) => ({
            id: m.id,
            name: m.name,
            status: m.status,
            rejectReason: m.rejectReason,
            startDate: m.startDate,
            acceptanceStatus: m.acceptanceStatus,
          })) || [],
        });
      }
    } catch (error) {
      console.error('Failed to refresh project:', error);
    }
  };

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
    setEditingLog(null);
    setLogForm({ content: "", module: project?.modules[0]?.name || "" });
    setLogDialog(true);
  };

  const handleEditLog = (log: OperationLogItem) => {
    if (!canEditContent(log.date)) {
      toast.error("日志创建已超过一周，不可编辑");
      return;
    }
    setEditingLog(log);
    setLogForm({ content: log.content, module: log.moduleName || "" });
    setLogDialog(true);
  };

  const handleDeleteLog = async () => {
    if (!deleteLogDialog) return;

    try {
      // TODO: 调用删除API
      // await apiClient.deleteOperationLog(deleteLogDialog.id);

      setLocalLogs(prev => prev.filter(l => l.id !== deleteLogDialog.id));
      toast.success("日志已删除");
      setDeleteLogDialog(null);
    } catch (error) {
      console.error('Failed to delete log:', error);
      toast.error("删除日志失败");
    }
  };

  const handleSubmitLog = async () => {
    if (!logForm.content.trim()) {
      toast.error("请输入日志内容");
      return;
    }
    if (!id) return;

    try {
      if (editingLog) {
        // 编辑现有日志
        // TODO: 调用更新API
        // await apiClient.updateOperationLog(editingLog.id, {
        //   content: logForm.content,
        //   module_name: logForm.module || null,
        // });

        setLocalLogs(prev => prev.map(l =>
          l.id === editingLog.id
            ? { ...l, content: logForm.content, moduleName: logForm.module }
            : l
        ));
        toast.success("日志已更新");
      } else {
        // 创建新日志
        const response = await apiClient.createOperationLog(id, {
          content: logForm.content,
          module_name: logForm.module || null,
          date: format(new Date(), "yyyy-MM-dd"),
        });

        const newLog: OperationLogItem = {
          id: response.data?.id || `l_${Date.now()}`,
          date: format(new Date(), "yyyy-MM-dd"),
          content: logForm.content,
          operator: currentUser?.name || "当前用户",
          moduleName: logForm.module,
        };

        setLocalLogs(prev => [newLog, ...prev]);
        toast.success("日志已添加");
      }

      setLogDialog(false);
      setLogForm({ content: "", module: "" });
      setEditingLog(null);
    } catch (error: any) {
      console.error('Failed to save operation log:', error);
      const errorMessage = error.response?.data?.error || error.response?.data?.details?.[0]?.message || "保存日志失败";
      toast.error(errorMessage);
    }
  };

  const handleOpenWeeklyReport = () => {
    if (!canEditWeeklyReport()) {
      toast.error("已过周六24点，本周周报不可编辑");
      return;
    }
    setEditingReport(null);
    setWeeklyReportContent(generateWeeklySummary());
    setWeeklyReportDialog(true);
  };

  const handleEditReport = (report: WeeklyReport) => {
    if (!canEditContent(report.createdAt)) {
      toast.error("周报创建已超过一周，不可编辑");
      return;
    }
    setEditingReport(report);
    setWeeklyReportContent(report.content);
    setWeeklyReportDialog(true);
  };

  const handleDeleteReport = async () => {
    if (!deleteReportDialog) return;

    try {
      // TODO: 调用删除API
      // await apiClient.deleteWeeklyReport(deleteReportDialog.id);

      setLocalWeeklyReports(prev => prev.filter(r => r.id !== deleteReportDialog.id));
      toast.success("周报已删除");
      setDeleteReportDialog(null);
    } catch (error) {
      console.error('Failed to delete report:', error);
      toast.error("删除周报失败");
    }
  };

  const handleSubmitWeeklyReport = async () => {
    if (!weeklyReportContent.trim()) {
      toast.error("请输入周报内容");
      return;
    }
    if (!id) return;

    const { weekNumber, year } = getCurrentWeekInfo();

    try {
      if (editingReport) {
        // 编辑现有周报
        // TODO: 调用更新API
        // await apiClient.updateWeeklyReport(editingReport.id, {
        //   content: weeklyReportContent,
        // });

        setLocalWeeklyReports(prev => prev.map(r =>
          r.id === editingReport.id
            ? { ...r, content: weeklyReportContent }
            : r
        ));
        toast.success("周报已更新");
      } else {
        // 创建新周报
        const response = await apiClient.createWeeklyReport(id, {
          year,
          week_number: weekNumber,
          content: weeklyReportContent,
          status: 'submitted',
        });

        const newReport: WeeklyReport = {
          id: response.id || `w_${Date.now()}`,
          weekNumber,
          year,
          content: weeklyReportContent,
          createdAt: format(new Date(), "yyyy-MM-dd"),
          authorName: currentUser?.name || "当前用户",
          status: "submitted" as WeeklyReportStatus,
        };

        setLocalWeeklyReports(prev => [newReport, ...prev]);
        toast.success(`第 ${weekNumber} 周周报已提交`);
      }

      setWeeklyReportDialog(false);
      setWeeklyReportContent("");
      setEditingReport(null);
    } catch (error: any) {
      console.error('Failed to save weekly report:', error);
      toast.error(error.response?.data?.error || "保存周报失败");
    }
  };

  const handleEditBug = (bug: BugItem) => {
    // 检查是否超过7天
    if (!canEditContent(bug.createdAt)) {
      toast.error("Bug创建已超过7天，不可编辑");
      return;
    }

    // 检查是否已纳入FAQ
    if (bug.faqId) {
      toast.error("该Bug已纳入FAQ，不可编辑");
      return;
    }

    setEditingBug(bug);
    setBugForm({
      title: bug.title,
      module: bug.moduleName || "",
      priority: bug.priority,
      description: bug.description || "",
      images: bug.images || [],
    });
    setBugDialog(true);
  };

  const handleSubmitBug = async () => {
    if (!bugForm.title.trim() || !bugForm.module) {
      toast.error("请填写完整信息");
      return;
    }
    if (!id) return;

    try {
      if (editingBug) {
        // 更新Bug
        await apiClient.updateBug(editingBug.id, {
          title: bugForm.title,
          module_name: bugForm.module,
          priority: bugForm.priority,
          description: bugForm.description,
          // images: bugForm.images, // TODO: 实现图片上传
        });

        setBugs(prev => prev.map(b =>
          b.id === editingBug.id
            ? { ...b, title: bugForm.title, priority: bugForm.priority, moduleName: bugForm.module }
            : b
        ));
        toast.success("Bug已更新");
      } else {
        // 创建新Bug
        const response = await apiClient.createBug({
          hospital_id: id,
          title: bugForm.title,
          module_name: bugForm.module,
          priority: bugForm.priority,
          status: 'open',
          description: bugForm.description,
          // images: bugForm.images, // TODO: 实现图片上传
        });

        const newBug: BugItem = {
          id: response.data?.id || `b_${Date.now()}`,
          title: bugForm.title,
          priority: bugForm.priority,
          status: 'open',
          createdAt: format(new Date(), "yyyy-MM-dd"),
          moduleName: bugForm.module,
        };

        setBugs(prev => [newBug, ...prev]);
        toast.success("Bug已提交");
      }

      setBugDialog(false);
      setEditingBug(null);
      setBugForm({ title: "", module: "", priority: "medium", description: "", images: [] });
    } catch (error) {
      console.error('Failed to submit bug:', error);
      toast.error(editingBug ? "更新Bug失败" : "提交Bug失败");
    }
  };

  const handleSubmitTimeEntry = async (data: {
    moduleId: string;
    moduleName: string;
    hours: number;
    isPostAcceptance: boolean;
    description: string;
    date: string;
  }) => {
    if (!id) return;

    try {
      // 计算年份和周数
      const entryDate = new Date(data.date);
      const year = entryDate.getFullYear();
      const firstDayOfYear = new Date(year, 0, 1);
      const pastDaysOfYear = (entryDate.getTime() - firstDayOfYear.getTime()) / 86400000;
      const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);

      // 检查该模块当周已有的工时
      const weeklyStats = await apiClient.getTimeStatistics({
        hospital_id: id,
        module_id: data.moduleId,
        year,
        week_number: weekNumber,
      });

      const currentWeekHours = weeklyStats?.data?.reduce((sum: number, item: any) => {
        return sum + (typeof item.time_spent_hours === 'number' ? item.time_spent_hours : parseFloat(item.time_spent_hours) || 0);
      }, 0) || 0;

      const totalHours = currentWeekHours + data.hours;

      // 验证单模块当周不超过40小时
      if (totalHours > 40) {
        toast.error(`该模块本周已录入 ${currentWeekHours.toFixed(1)} 小时，加上本次 ${data.hours.toFixed(1)} 小时将超过40小时上限（共 ${totalHours.toFixed(1)} 小时）`);
        return;
      }

      const payload = {
        hospital_id: id,
        module_id: data.moduleId,
        year,
        week_number: weekNumber,
        time_spent_hours: data.hours,
        is_post_acceptance: data.isPostAcceptance,
        description: data.description || `${data.moduleName} - ${data.isPostAcceptance ? "验收后" : "验收前"}工时`,
      };

      console.log('提交工时数据:', {
        ...payload,
        types: {
          hospital_id: typeof id,
          module_id: typeof data.moduleId,
          year: typeof year,
          week_number: typeof weekNumber,
          time_spent_hours: typeof data.hours,
          is_post_acceptance: typeof data.isPostAcceptance,
        }
      });

      await apiClient.createTimeStatistics(payload);

      toast.success(`工时已录入：${data.moduleName} ${data.hours.toFixed(1)}小时（本周累计：${totalHours.toFixed(1)}小时）`);

      // 触发工时统计刷新
      setTimeStatsRefresh(prev => prev + 1);
    } catch (error: any) {
      console.error('Failed to submit time entry:', error);
      console.error('Error response:', error.response?.data);

      // 显示详细错误信息
      if (error.response?.data?.details) {
        const details = error.response.data.details;
        console.error('Validation details:', details);
        toast.error(`提交失败: ${details.map((d: any) => d.message).join(', ')}`);
      } else {
        toast.error(error.response?.data?.error || "提交工时失败");
      }

      // 显示详细错误信息
      if (error.response?.data?.details) {
        const details = error.response.data.details;
        const errorMessages = details.map((d: any) => `${d.path.join('.')}: ${d.message}`).join(', ');
        toast.error(`工时录入失败: ${errorMessages}`);
      } else if (error.response?.data?.error) {
        toast.error(`工时录入失败: ${error.response.data.error}`);
      } else {
        toast.error("工时录入失败");
      }
    }
  };

  const handleSaveStatus = () => {
    toast.success("状态已更新");
    setEditStatusDialog(false);
  };

  // 获取健康度详情
  const handleShowHealthScore = async () => {
    if (!id) return;

    setHealthScoreDialog(true);
    setHealthScoreLoading(true);

    try {
      const data = await apiClient.getHospitalHealthScore(id);
      setHealthScoreData(data);
    } catch (error) {
      console.error('Failed to fetch health score:', error);
      toast.error('获取健康度详情失败');
    } finally {
      setHealthScoreLoading(false);
    }
  };

  // 导航项配置
  const navItems: { key: NavItem; label: string; icon: React.ElementType }[] = [
    { key: "modules", label: "模块明细", icon: Layers },
    { key: "timeentry", label: "工时录入", icon: Timer },
    { key: "logs", label: "运营日志", icon: Clock },
    { key: "weekly", label: "周报", icon: FileText },
    { key: "bugs", label: "Bug列表", icon: Bug },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground mt-2">加载中...</p>
        </div>
      </DashboardLayout>
    );
  }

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

  const aggStatus = getAggregatedStatus(project.modules || []);
  const health = healthConfig[project.healthLevel] || healthConfig.green;
  const weekInfo = getCurrentWeekInfo();
  const canEdit = canEditWeeklyReport();

  // 为模块添加验收状态
  const modulesWithAcceptance = (project.modules || []).map((m: any) => ({
    ...m,
    acceptanceStatus: m.acceptanceStatus || "not_started" as "accepted" | "pending" | "not_started",
  }));

  // 计算项目验收状态（从模块聚合）
  const projectAcceptance = getProjectAcceptanceStatus(project.modules || []);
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
              <div className="flex items-center gap-2">
                <Badge className={cn(health.bg, health.text, health.border, "border flex items-center gap-1.5")}>
                  {health.label}
                  {project.healthScore !== undefined && project.healthScore !== null && (
                    <span className="font-semibold">· {project.healthScore}分</span>
                  )}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={handleShowHealthScore}
                  title="查看健康度详情"
                >
                  <Info className="h-4 w-4" />
                </Button>
              </div>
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
            <Button
              variant="ghost"
              size="sm"
              className="h-6"
              onClick={() => setConfigureModulesDialog(true)}
            >
              <Settings className="h-3 w-3 mr-1" />
              配置模块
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
              {(() => {
                const statusConfig = statusColorMap[aggStatus];
                return (
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs",
                      statusConfig.bg,
                      statusConfig.text
                    )}
                  >
                    {aggStatus}
                  </Badge>
                );
              })()}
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
              <h3 className="font-semibold mb-4 text-base text-muted-foreground flex items-center gap-2">
                <Layers className="h-4 w-4" />
                内容导航
              </h3>
              <div className="space-y-1">
                {/* 模块明细 - 可展开的二级目录 */}
                <Collapsible open={modulesExpanded} onOpenChange={setModulesExpanded}>
                  <CollapsibleTrigger asChild>
                    <button
                      className={cn(
                        "w-full flex items-center justify-between px-2 py-2.5 rounded-lg text-sm font-medium transition-all",
                        "bg-gradient-to-r from-primary/5 to-transparent",
                        "hover:from-primary/10 hover:to-primary/5",
                        "border border-transparent hover:border-primary/20"
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <div className="p-1 rounded-md bg-primary/10">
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
                    {/* 数据初始化按钮 */}
                    <button
                      onClick={() => {
                        setActiveNavItem("modules");
                        setSelectedModule(null);
                        setShowDataInit(true);
                      }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-all mb-1",
                        showDataInit && !selectedModule
                          ? "bg-warning/20 text-warning font-medium"
                          : "hover:bg-warning/10 text-muted-foreground hover:text-warning"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Settings className="h-3.5 w-3.5" />
                        数据初始化
                      </span>
                      {showDataInit && !selectedModule && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <div className="border-b border-border/30 mb-1" />
                    {modulesWithAcceptance.map((module) => {
                      const isSelected = selectedModule === module.id;
                      const isRejected = module.status.includes("运营回复");
                      return (
                        <button
                          key={module.id}
                          onClick={() => {
                            setActiveNavItem("modules");
                            setSelectedModule(module.id);
                            setShowDataInit(false);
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
                          <span className="flex items-center gap-2 truncate">
                            <Layers className="h-3.5 w-3.5 flex-shrink-0" />
                            <span className="truncate">{module.name}</span>
                          </span>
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
                        "w-full flex items-center justify-between px-2 py-2.5 rounded-lg text-sm transition-all",
                        isActive
                          ? "bg-primary/10 text-primary font-medium border border-primary/20"
                          : "hover:bg-muted/60 text-muted-foreground hover:text-foreground border border-transparent"
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <div className={cn("p-1 rounded-md", iconBgColors[item.key] || "bg-muted")}>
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
            {activeNavItem === "modules" && selectedModule && (() => {
              const currentModule = modulesWithAcceptance.find(m => m.id === selectedModule);
              if (!currentModule) return null;

              return (
                <div className="space-y-4">
                  {/* 运营数据录入 */}
                  <Card className="p-5 animate-fade-in">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                      <h3 className="font-semibold flex items-center gap-2">
                        <ClipboardEdit className="h-4 w-4 text-primary" />
                        运营数据录入 - {currentModule.name}
                      </h3>
                      {/* 状态选择器 */}
                      <div className="flex flex-wrap items-center gap-3">
                        {/* 运营状态 */}
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground whitespace-nowrap">运营状态:</span>
                          <Select
                            value={currentModule.status}
                            onValueChange={async (value) => {
                              try {
                                await apiClient.updateModule(currentModule.id, { status: value });
                                await refreshProject();
                                toast.success("运营状态已更新");
                              } catch (error) {
                                console.error('Failed to update module status:', error);
                                toast.error("更新失败");
                              }
                            }}
                          >
                            <SelectTrigger className="w-[130px] h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {moduleStatusOptions.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {/* 验收状态 */}
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground whitespace-nowrap">验收状态:</span>
                          <Select
                            value={currentModule.acceptanceStatus || "not_started"}
                            onValueChange={async (value) => {
                              try {
                                await apiClient.updateModule(currentModule.id, { acceptance_status: value });
                                await refreshProject();
                                toast.success("验收状态已更新");
                              } catch (error) {
                                console.error('Failed to update acceptance status:', error);
                                toast.error("更新失败");
                              }
                            }}
                          >
                            <SelectTrigger className={cn(
                              "w-[100px] h-8 text-xs",
                              currentModule.acceptanceStatus === "accepted"
                                ? "border-success/50 text-success"
                                : "border-warning/50 text-warning"
                            )}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="not_started" className="text-xs">未开始</SelectItem>
                              <SelectItem value="pending" className="text-xs">待验收</SelectItem>
                              <SelectItem value="accepted" className="text-xs">已验收</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                    <ModuleDataEntry
                      moduleName={currentModule.name}
                      hospitalId={id}
                      hospitalName={project.hospitalName}
                      preselectedHospital={true}
                    />
                  </Card>
                </div>
              );
            })()}

            {/* 数据初始化界面（医院基线数据） */}
            {activeNavItem === "modules" && !selectedModule && showDataInit && (
              <Card className="p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Settings className="h-4 w-4 text-warning" />
                    数据初始化 - {project.hospitalName}
                  </h3>
                  <Badge variant="outline" className="text-xs bg-warning/10 text-warning border-warning/30">
                    仅首次录入
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  请为医院设置基线数据，这些数据用于计算各模块的使用率等指标。初始化数据通常只需要在首次配置时录入。
                </p>
                {baselineLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground">加载中...</span>
                  </div>
                ) : (
                  <Accordion type="multiple" className="space-y-2">
                    {Object.entries(fieldConfigsByCategory).map(([category, configs]) => {
                      // 动态图标映射（如果数据库中有新分类，会使用默认图标）
                      const categoryIcons: Record<string, any> = {
                        outpatient: "📊",
                        inpatient: "🏥",
                        laboratory: "🧪",
                        physical_exam: "💉",
                        pharmacy: "💊",
                        imaging: "📷",
                        surgery: "🔪",
                        nursing: "👩‍⚕️",
                      };

                      // 使用数据库中的 category_label，如果没有则使用映射表
                      const icon = categoryIcons[category] || "📋";
                      const label = configs[0]?.categoryLabel || category;
                      const hasData = configs.some(config => baselineData[config.fieldKey] !== undefined && baselineData[config.fieldKey] !== null && baselineData[config.fieldKey] !== '');

                      return (
                        <AccordionItem key={category} value={category} className="border rounded-lg px-4">
                          <AccordionTrigger className="hover:no-underline py-3">
                            <div className="flex items-center justify-between w-full pr-4">
                              <div className="flex items-center gap-2">
                                <span className="text-lg">{icon}</span>
                                <span className="font-medium">{label}</span>
                                <Badge variant="outline" className="text-xs">
                                  {configs.length}个字段
                                </Badge>
                              </div>
                              {hasData && (
                                <Badge variant="outline" className="text-xs bg-success/10 text-success border-success/30">
                                  已填写
                                </Badge>
                              )}
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pb-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                              {configs
                                .sort((a, b) => a.sortOrder - b.sortOrder)
                                .map((config) => (
                                  <div key={config.id} className="space-y-1.5">
                                    <Label className="text-xs text-muted-foreground">
                                      {config.fieldLabel}
                                      {config.isRequired && <span className="text-destructive ml-1">*</span>}
                                      {config.unit && <span className="ml-1">({config.unit})</span>}
                                    </Label>
                                    <Input
                                      type={config.dataType === 'number' || config.dataType === 'percentage' ? 'number' : 'text'}
                                      placeholder={config.placeholder || `请输入${config.fieldLabel}`}
                                      className="h-9"
                                      value={baselineData[config.fieldKey] ?? ""}
                                      onChange={(e) => {
                                        const value = config.dataType === 'number' || config.dataType === 'percentage'
                                          ? (e.target.value === '' ? undefined : Number(e.target.value))
                                          : e.target.value;
                                        setBaselineData(prev => ({
                                          ...prev,
                                          [config.fieldKey]: value,
                                        }));
                                      }}
                                    />
                                    {config.description && (
                                      <p className="text-xs text-muted-foreground">{config.description}</p>
                                    )}
                                  </div>
                                ))}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                )}
                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                  <div className="text-xs text-muted-foreground">
                    💾 数据会自动保存为草稿，切换页面不会丢失
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (id) {
                          const draftKey = `baseline_draft_${id}`;
                          localStorage.removeItem(draftKey);
                          toast.success("草稿已清除");
                          // 重新加载服务器数据
                          loadBaselineData();
                        }
                      }}
                      disabled={baselineSaving}
                    >
                      清除草稿
                    </Button>
                    <Button variant="outline" onClick={() => setShowDataInit(false)} disabled={baselineSaving}>
                      取消
                    </Button>
                    <Button onClick={saveBaselineData} disabled={baselineSaving || baselineLoading}>
                      {baselineSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      保存初始化数据
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            {/* 未选中模块时的提示 */}
            {activeNavItem === "modules" && !selectedModule && !showDataInit && (
              <Card className="p-10 animate-fade-in">
                <div className="text-center max-w-md mx-auto">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Layers className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold mb-2">请选择模块</h3>
                  <p className="text-sm text-muted-foreground mb-6">
                    在左侧导航中展开"模块明细"，点击具体模块查看运营数据录入
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    {modulesWithAcceptance.map((module) => (
                      <Button
                        key={module.id}
                        variant="outline"
                        onClick={() => setSelectedModule(module.id)}
                        className="h-12 px-6 text-base gap-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
                      >
                        <Layers className="h-4 w-4" />
                        {module.name}
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    ))}
                  </div>
                </div>
              </Card>
            )}

            {/* 工时录入 */}
            {activeNavItem === "timeentry" && (
              <div className="space-y-4 animate-fade-in">
                <Card className="p-5">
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
                    onSubmit={handleSubmitTimeEntry}
                    onModuleUpdate={() => loadProject(true)}
                  />
                </Card>

                {/* 模块工时统计 */}
                <ModuleTimeStats
                  hospitalId={project.id}
                  modules={modulesWithAcceptance}
                  refreshTrigger={timeStatsRefresh}
                />

                {/* 工时记录明细 */}
                <TimeEntryList
                  hospitalId={project.id}
                  refreshTrigger={timeStatsRefresh}
                  onUpdate={() => setTimeStatsRefresh(prev => prev + 1)}
                />
              </div>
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
                        {localLogs.map((log) => {
                          const canEdit = canEditContent(log.date);
                          return (
                            <div key={log.id} className="relative group">
                              <div className="absolute -left-6 top-1.5 w-2 h-2 rounded-full bg-primary" />
                              <div className="space-y-1">
                                <div className="flex items-center justify-between">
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
                                  {canEdit && (
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 px-2 text-xs"
                                        onClick={() => handleEditLog(log)}
                                      >
                                        <Pencil className="h-3 w-3" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 px-2 text-xs text-destructive"
                                        onClick={() => setDeleteLogDialog(log)}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  )}
                                </div>
                                <p className="text-sm">{log.content}</p>
                              </div>
                            </div>
                          );
                        })}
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
                      const canEdit = canEditContent(report.createdAt);

                      return (
                        <div key={report.id} className={cn(
                          "p-4 rounded-lg border group",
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
                              {canEdit && (
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 px-2 text-xs"
                                    onClick={() => handleEditReport(report)}
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 px-2 text-xs text-destructive"
                                    onClick={() => setDeleteReportDialog(report)}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>

                          <p className="text-sm whitespace-pre-line mb-3">{report.content}</p>

                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              提交人：{report.authorName}
                            </span>
                          </div>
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
                    bugs.map((bug) => {
                      const canEdit = canEditContent(bug.createdAt) && !bug.faqId;
                      const lockReason = bug.faqId
                        ? "已纳入FAQ"
                        : !canEditContent(bug.createdAt)
                        ? "创建超过7天"
                        : "";
                      return (
                        <div key={bug.id} className="p-3 rounded-lg border bg-muted/20">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-sm">{bug.title}</span>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={cn("text-xs", priorityLabels[bug.priority].class)}>
                                {priorityLabels[bug.priority].label}
                              </Badge>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-xs cursor-pointer hover:opacity-80 transition-opacity",
                                  statusLabels[bug.status].class,
                                  canEdit && "hover:ring-2 hover:ring-primary/50"
                                )}
                                onClick={() => canEdit && handleEditBug(bug)}
                                title={canEdit ? "点击编辑" : `${lockReason}，不可编辑`}
                              >
                                {statusLabels[bug.status].label}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            {bug.moduleName && <span>模块：{bug.moduleName}</span>}
                            <span>创建：{bug.createdAt}</span>
                            {lockReason && (
                              <span className="text-warning">（{lockReason}，已锁定）</span>
                            )}
                            {bug.faqId && (
                              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200">
                                已关联FAQ
                              </Badge>
                            )}
                          </div>
                        </div>
                      );
                    })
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
            <DialogDescription>修改区域和负责人</DialogDescription>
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
            <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md space-y-2">
              <div>
                <p className="font-medium mb-1">💡 关于运营状态</p>
                <p>医院的运营状态由所有模块的运营状态自动计算。请在模块详情中修改各模块的运营状态。</p>
              </div>
              <div>
                <p className="font-medium mb-1">💡 关于验收状态</p>
                <p>医院的验收状态由所有模块的验收状态自动计算。请在模块详情中修改各模块的验收状态。</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditStatusDialog(false)}>取消</Button>
            <Button onClick={handleSaveStatus}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新建/编辑日志弹窗 */}
      <Dialog open={logDialog} onOpenChange={setLogDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingLog ? "编辑运营日志" : "新建运营日志"}</DialogTitle>
            <DialogDescription>
              {editingLog ? "修改运营日志内容" : "记录今日运营工作内容"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>关联模块</Label>
              <Select value={logForm.module} onValueChange={(v) => setLogForm({ ...logForm, module: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="选择模块（可选）" />
                </SelectTrigger>
                <SelectContent>
                  {(project.modules || []).map((m: any) => (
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
            <DialogTitle>{editingReport ? "编辑周报" : "新增周报"}</DialogTitle>
            <DialogDescription>
              {weekInfo.year}年 第{weekInfo.weekNumber}周（{formatWeekRange(weekInfo.startDate, weekInfo.endDate)}）
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {currentWeekLogs.length > 0 && (
              <div className="p-3 rounded-lg bg-muted/30 border border-dashed">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">本周日志（{currentWeekLogs.length}条）</span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const summary = generateWeeklySummary();
                      if (weeklyReportContent.trim()) {
                        // 如果已有内容，追加到末尾
                        setWeeklyReportContent(weeklyReportContent + "\n\n" + summary);
                      } else {
                        // 如果没有内容，直接设置
                        setWeeklyReportContent(summary);
                      }
                      toast.success("已汇总日志内容");
                    }}
                    className="h-7 text-xs"
                  >
                    <Clock className="h-3 w-3 mr-1" />
                    {weeklyReportContent.trim() ? "追加日志" : "汇总日志"}
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground">
                  点击右侧按钮可将本周日志{weeklyReportContent.trim() ? "追加" : "汇总"}到周报内容中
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
            <Button onClick={handleSubmitWeeklyReport}>{editingReport ? "保存" : "提交周报"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bug弹窗 */}
      <Dialog open={bugDialog} onOpenChange={(open) => {
        setBugDialog(open);
        if (!open) {
          setEditingBug(null);
          setBugForm({ title: "", module: "", priority: "medium", description: "", images: [] });
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingBug ? "编辑Bug" : "新增Bug"}</DialogTitle>
            <DialogDescription>
              {editingBug ? "修改Bug信息" : "提交新的Bug记录"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>所属模块 *</Label>
              <Select value={bugForm.module} onValueChange={(v) => setBugForm({ ...bugForm, module: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="选择模块" />
                </SelectTrigger>
                <SelectContent>
                  {(project.modules || []).map((m: any) => (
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
            <div className="grid gap-2">
              <Label>详细描述</Label>
              <Textarea
                value={bugForm.description}
                onChange={(e) => setBugForm({ ...bugForm, description: e.target.value })}
                placeholder="请详细描述Bug的现象、复现步骤等..."
                rows={4}
              />
            </div>
            <div className="grid gap-2">
              <Label>截图上传</Label>
              <div className="border-2 border-dashed rounded-lg p-4 text-center">
                <Input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  id="bug-image-upload"
                  onChange={(e) => {
                    // TODO: 实现图片上传逻辑
                    toast.info("图片上传功能开发中...");
                  }}
                />
                <label htmlFor="bug-image-upload" className="cursor-pointer">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
                    <Plus className="h-8 w-8" />
                    <span className="text-sm">点击上传截图（支持多张）</span>
                    <span className="text-xs">支持 JPG、PNG 格式</span>
                  </div>
                </label>
                {bugForm.images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {bugForm.images.map((img, idx) => (
                      <div key={idx} className="relative w-20 h-20 border rounded">
                        <img src={img} alt={`截图${idx + 1}`} className="w-full h-full object-cover rounded" />
                        <button
                          className="absolute -top-2 -right-2 bg-destructive text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                          onClick={() => setBugForm({ ...bugForm, images: bugForm.images.filter((_, i) => i !== idx) })}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBugDialog(false)}>取消</Button>
            <Button onClick={handleSubmitBug}>{editingBug ? "保存" : "提交"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除日志确认对话框 */}
      <AlertDialog open={!!deleteLogDialog} onOpenChange={(open) => !open && setDeleteLogDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除日志</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条运营日志吗？此操作不可撤销。
              {deleteLogDialog && (
                <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                  <p><strong>日期：</strong>{deleteLogDialog.date}</p>
                  <p><strong>内容：</strong>{deleteLogDialog.content}</p>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteLog} className="bg-destructive hover:bg-destructive/90">
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 删除周报确认对话框 */}
      <AlertDialog open={!!deleteReportDialog} onOpenChange={(open) => !open && setDeleteReportDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除周报</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这份周报吗？此操作不可撤销。
              {deleteReportDialog && (
                <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                  <p><strong>周次：</strong>{deleteReportDialog.year}年 第{deleteReportDialog.weekNumber}周</p>
                  <p><strong>提交人：</strong>{deleteReportDialog.authorName}</p>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteReport} className="bg-destructive hover:bg-destructive/90">
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 配置模块弹窗 */}
      <ConfigureModulesDialog
        open={configureModulesDialog}
        onOpenChange={setConfigureModulesDialog}
        hospitalId={id || ""}
        hospitalName={project?.hospitalName || ""}
        currentModules={project?.modules || []}
        onModulesUpdated={() => setShouldRefreshAfterConfigure(true)}
      />

      {/* 健康度详情对话框 */}
      <HealthScoreDialog
        open={healthScoreDialog}
        onOpenChange={setHealthScoreDialog}
        hospitalName={project?.hospitalName || ""}
        healthData={healthScoreData}
        loading={healthScoreLoading}
      />
    </DashboardLayout>
  );
}
