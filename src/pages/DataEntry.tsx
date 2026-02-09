import { useState, useMemo, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { statusColorMap, getAggregatedStatus, getProjectAcceptanceStatus, acceptanceStatusConfig } from "@/utils/statusUtils";
import type { ProjectModule as Module } from "@/types/models";
import { operationStatusOptions, type OperationStatus, regionOptions } from "@/data/masterData";
import { apiClient } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { getProjectBugs, priorityLabels, bugStatusLabels } from "@/data/bugData";
import { ModuleDataEntry } from "@/components/projects/ModuleDataEntry";
import { TimeEntryForm } from "@/components/projects/TimeEntryForm";
import { Search, Building2, User, MapPin, TrendingUp, CheckCircle, Layers, AlertCircle, Clock, FileText, Bug, Plus, Pencil, ChevronRight, Calendar, ChevronDown, Check, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { format, startOfWeek, endOfWeek, isWithinInterval, isBefore, addDays, getDay } from "date-fns";
import { zhCN } from "date-fns/locale";
import { getPinyinInitials } from "@/utils/pinyin";

const healthConfig = {
  green: { label: "健康", bg: "bg-success/10", text: "text-success", border: "border-success/30" },
  yellow: { label: "关注", bg: "bg-warning/10", text: "text-warning", border: "border-warning/30" },
  red: { label: "风险", bg: "bg-destructive/10", text: "text-destructive", border: "border-destructive/30" },
};

// 获取医院拼音首字母
const getHospitalPinyin = (name: string) => {
  return getPinyinInitials(name);
};

// 获取当前周信息
function getCurrentWeekInfo() {
  const now = new Date();
  const start = startOfWeek(now, { weekStartsOn: 1 }); // 周一开始
  const end = endOfWeek(now, { weekStartsOn: 1 }); // 周日结束
  
  // 计算周数
  const firstDayOfYear = new Date(now.getFullYear(), 0, 1);
  const pastDaysOfYear = (now.getTime() - firstDayOfYear.getTime()) / 86400000;
  const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  
  return {
    year: now.getFullYear(),
    weekNumber,
    startDate: start,
    endDate: end,
    // 周六24点截止
    deadline: addDays(start, 5), // 周六
  };
}

// 检查是否可以编辑周报（周六24点前可编辑）
function canEditWeeklyReport() {
  const now = new Date();
  const { deadline } = getCurrentWeekInfo();
  // 周六24点 = 周日0点
  const deadlineTime = new Date(deadline);
  deadlineTime.setHours(24, 0, 0, 0);
  return isBefore(now, deadlineTime);
}

// 格式化周范围
function formatWeekRange(startDate: Date, endDate: Date) {
  return `${format(startDate, "MM月dd日", { locale: zhCN })} - ${format(endDate, "MM月dd日", { locale: zhCN })}`;
}

// 导航项类型
type NavItem = "modules" | "logs" | "weekly" | "bugs" | "timeentry";

// 模拟运营日志数据 - 按项目存储
const mockLogsData: Record<string, { id: string; date: string; content: string; operator: string; moduleName?: string }[]> = {
  "1": [
    { id: "l1", date: "2025-01-27", content: "完成智慧检验模块季度复盘，数据表现良好", operator: "李华", moduleName: "智慧检验" },
    { id: "l2", date: "2025-01-26", content: "协调IT部门解决预问诊接口响应慢问题", operator: "李华", moduleName: "预问诊" },
    { id: "l3", date: "2025-01-25", content: "用户培训完成，反馈良好", operator: "李华", moduleName: "智慧检验" },
    { id: "l4", date: "2025-01-24", content: "智慧检验报告模板更新上线", operator: "李华", moduleName: "智慧检验" },
    { id: "l5", date: "2025-01-23", content: "预问诊流程优化方案确定", operator: "李华", moduleName: "预问诊" },
  ],
  "2": [
    { id: "l6", date: "2025-01-26", content: "门诊病历生成模块使用培训完成", operator: "陈强", moduleName: "门诊病历生成" },
  ],
};

// 模拟周报数据
const mockWeeklyReportsData: Record<string, { id: string; weekNumber: number; year: number; content: string; createdAt: string; author: string; status: "draft" | "submitted"; logs: string[] }[]> = {
  "1": [
    { id: "w1", weekNumber: 3, year: 2025, content: "本周完成智慧检验模块优化，用户反馈良好。协调IT部门解决接口问题。", createdAt: "2025-01-19", author: "李华", status: "submitted", logs: ["l1", "l2"] },
    { id: "w2", weekNumber: 2, year: 2025, content: "协调IT部门解决接口问题，预问诊模块恢复正常", createdAt: "2025-01-12", author: "李华", status: "submitted", logs: [] },
  ],
};

export default function DataEntry() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const projectIdFromUrl = searchParams.get("project");

  const [selectedProjectId, setSelectedProjectId] = useState<string>(projectIdFromUrl || "");
  const [hospitalSearch, setHospitalSearch] = useState("");
  const [activeNavItem, setActiveNavItem] = useState<NavItem>("modules");
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [modulesExpanded, setModulesExpanded] = useState(true);

  // API 数据状态
  const [projects, setProjects] = useState<any[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  // 加载医院数据
  useEffect(() => {
    const loadProjects = async () => {
      try {
        setProjectsLoading(true);
        const response = await apiClient.getHospitalsWithModules({});
        const projectData = (response.data || response || []).map((h: any) => ({
          id: h.id,
          hospitalName: h.hospitalName || h.name,
          province: h.province,
          region: h.region,
          manager: h.manager || { name: '未分配' },
          healthLevel: h.healthLevel || h.health_level || 'green',
          operationStatus: h.operationStatus || h.operation_status,
          launchDate: h.launchDate || h.launch_date,
          modules: (h.modules || []).map((m: any) => ({
            id: m.id,
            name: m.name,
            status: m.status,
            rejectReason: m.reject_reason,
            startDate: m.start_date,
            yesterdayUsage: 0,
            lastWeekUsage: 0,
            acceptanceStatus: m.acceptance_status || m.acceptanceStatus || 'not_started',
          })),
          operationLogs: [],
        }));
        setProjects(projectData);
      } catch (error) {
        console.error("Failed to load projects for DataEntry:", error);
      } finally {
        setProjectsLoading(false);
      }
    };
    loadProjects();
  }, []);
  
  // 编辑状态弹窗
  const [editStatusDialog, setEditStatusDialog] = useState(false);
  const [operationStatus, setOperationStatus] = useState<OperationStatus>("运营中");
  const [editRegion, setEditRegion] = useState("");
  const [editManager, setEditManager] = useState("");
  
  // 模块验收状态编辑
  const [editAcceptanceDialog, setEditAcceptanceDialog] = useState(false);
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [moduleAcceptanceStatus, setModuleAcceptanceStatus] = useState<Record<string, "accepted" | "pending" | "not_started">>({});
  
  // 新建日志弹窗
  const [logDialog, setLogDialog] = useState(false);
  const [logForm, setLogForm] = useState({ content: "", module: "" });
  const [localLogs, setLocalLogs] = useState<{ id: string; date: string; content: string; operator: string; moduleName?: string }[]>([]);
  
  // 周报弹窗
  const [weeklyReportDialog, setWeeklyReportDialog] = useState(false);
  const [weeklyReportContent, setWeeklyReportContent] = useState("");
  
  // Bug弹窗
  const [bugDialog, setBugDialog] = useState(false);
  const [bugForm, setBugForm] = useState({
    module: "",
    title: "",
    priority: "medium" as "high" | "medium" | "low",
  });

  const currentProject = projects.find(p => p.id === selectedProjectId);
  const projectBugs = currentProject ? getProjectBugs(currentProject.id) : [];

  // 初始化日志数据和模块验收状态
  useEffect(() => {
    if (selectedProjectId) {
      setLocalLogs(mockLogsData[selectedProjectId] || []);
      // 初始化模块验收状态
      const project = projects.find(p => p.id === selectedProjectId);
      if (project) {
        const statuses: Record<string, "accepted" | "pending" | "not_started"> = {};
        project.modules.forEach(m => {
          statuses[m.id] = m.acceptanceStatus || "not_started";
        });
        setModuleAcceptanceStatus(statuses);
      }
    }
  }, [selectedProjectId, projects]);

  // 医院搜索过滤（支持拼音首字母）
  const filteredProjects = useMemo(() => {
    if (!hospitalSearch.trim()) return projects;

    const searchLower = hospitalSearch.toLowerCase();
    return projects.filter(p => {
      const nameMatch = p.hospitalName.toLowerCase().includes(searchLower);
      const pinyin = getHospitalPinyin(p.hospitalName);
      return nameMatch || pinyin.includes(searchLower);
    });
  }, [hospitalSearch, projects]);

  // 当搜索结果只有一个时，自动选中
  useEffect(() => {
    if (filteredProjects.length === 1 && hospitalSearch.trim()) {
      setSelectedProjectId(filteredProjects[0].id);
      const project = filteredProjects[0];
      const aggStatus = getAggregatedStatus(project.modules);
      setOperationStatus(aggStatus as OperationStatus);
      setEditRegion(project.region);
      setEditManager(project.manager.name);
    }
  }, [filteredProjects, hospitalSearch]);

  // 选择医院时更新状态
  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setSelectedModule(null);
    setActiveNavItem("modules");
    setHospitalSearch(""); // 清空搜索
    const project = projects.find(p => p.id === projectId);
    if (project) {
      const aggStatus = getAggregatedStatus(project.modules);
      setOperationStatus(aggStatus as OperationStatus);
      setEditRegion(project.region);
      setEditManager(project.manager.name);
    }
  };

  // 获取当前周的日志（周一到周五）
  const currentWeekLogs = useMemo(() => {
    const { startDate } = getCurrentWeekInfo();
    const friday = addDays(startDate, 4); // 周五
    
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

  const handleSaveStatus = () => {
    toast.success("状态已更新");
    setEditStatusDialog(false);
  };

  // 新建日志
  const handleAddLog = () => {
    setLogForm({ content: "", module: currentProject?.modules[0]?.name || "" });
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

  // 打开周报弹窗时自动汇总日志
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
    const { weekNumber } = getCurrentWeekInfo();
    toast.success(`第 ${weekNumber} 周周报已提交`);
    setWeeklyReportDialog(false);
    setWeeklyReportContent("");
  };

  const handleSubmitBug = () => {
    if (!bugForm.module || !bugForm.title.trim()) {
      toast.error("请填写完整信息");
      return;
    }
    toast.success("Bug已提交");
    setBugDialog(false);
    setBugForm({ module: "", title: "", priority: "medium" });
  };

  // 导航项配置
  const navItems: { key: NavItem; label: string; icon: React.ElementType }[] = [
    { key: "modules", label: "模块明细", icon: Layers },
    { key: "timeentry", label: "工时录入", icon: Timer },
    { key: "logs", label: "运营日志", icon: Clock },
    { key: "weekly", label: "周报", icon: FileText },
    { key: "bugs", label: "Bug列表", icon: Bug },
  ];

  if (!currentProject) {
    return (
      <DashboardLayout>
        <div className="space-y-6 pt-12 lg:pt-0">
          <div>
            <h1 className="text-2xl font-bold">运营数据录入</h1>
            <p className="text-muted-foreground text-base mt-1">选择医院后可查看和编辑运营数据</p>
          </div>

          {/* 医院选择 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">选择医院</CardTitle>
              <CardDescription className="text-base">支持医院名称和拼音首字母搜索，输入后自动过滤</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索医院（支持拼音首字母，如 shchyy = 上海长海医院）"
                    value={hospitalSearch}
                    onChange={(e) => setHospitalSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={selectedProjectId} onValueChange={handleSelectProject}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择医院..." />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredProjects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.hospitalName} - {project.region}
                      </SelectItem>
                    ))}
                    {filteredProjects.length === 0 && (
                      <div className="py-2 px-3 text-sm text-muted-foreground">
                        未找到匹配的医院
                      </div>
                    )}
                  </SelectContent>
                </Select>
                {hospitalSearch && filteredProjects.length > 0 && filteredProjects.length <= 5 && (
                  <div className="text-xs text-muted-foreground">
                    找到 {filteredProjects.length} 家医院匹配 "{hospitalSearch}"
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  const aggStatus = getAggregatedStatus(currentProject?.modules || []);
  const health = healthConfig[currentProject?.healthLevel || 'green'];
  const weekInfo = getCurrentWeekInfo();
  const canEdit = canEditWeeklyReport();
  const weeklyReports = mockWeeklyReportsData[currentProject.id] || [];

  // 为模块添加验收状态（使用本地状态）
  const modulesWithAcceptance = (currentProject?.modules || []).map((m: any) => ({
    ...m,
    acceptanceStatus: moduleAcceptanceStatus[m.id] || m.acceptanceStatus || "not_started" as "accepted" | "pending" | "not_started",
  }));

  // 计算项目验收状态（从模块聚合）
  const projectAcceptance = getProjectAcceptanceStatus(modulesWithAcceptance);
  const acceptanceConfig = acceptanceStatusConfig[projectAcceptance];

  // 处理模块验收状态变更
  const handleModuleAcceptanceChange = (moduleId: string, status: "accepted" | "pending" | "not_started") => {
    setModuleAcceptanceStatus(prev => ({
      ...prev,
      [moduleId]: status,
    }));
    toast.success(`验收状态已更新`);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0">
        {/* Header */}
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold">{currentProject.hospitalName}</h1>
              <Badge className={cn(health.bg, health.text, health.border, "border")}>
                {health.label}
              </Badge>
              {/* 搜索及选择医院框 - 显示在医院名称后面 */}
              <div className="flex items-center gap-2 ml-2">
                <div className="relative w-[140px]">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                  <Input
                    placeholder="拼音搜索..."
                    value={hospitalSearch}
                    onChange={(e) => setHospitalSearch(e.target.value)}
                    className="pl-7 h-8 text-xs"
                  />
                </div>
                <Select value={selectedProjectId} onValueChange={handleSelectProject}>
                  <SelectTrigger className="w-[180px] h-8 text-xs">
                    <SelectValue placeholder="切换医院" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredProjects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.hospitalName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-muted-foreground text-base mt-1">运营数据录入</p>
          </div>
        </div>

        {/* 基础档案 - 全宽 */}
        <Card className="p-5 animate-fade-in">
          <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            基础档案
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-2 text-base">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <span className="text-muted-foreground">区域：</span>
              <span>{editRegion || currentProject.region} · {currentProject.province}</span>
            </div>
            <div className="flex items-center gap-2 text-base">
              <User className="h-5 w-5 text-muted-foreground" />
              <span className="text-muted-foreground">负责人：</span>
              <span>{editManager || currentProject.manager.name}</span>
            </div>
            <div className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5 text-muted-foreground" />
              <span className="text-muted-foreground">运营状态：</span>
              <span className={cn(
                "status-badge",
                statusColorMap[aggStatus].bg,
                statusColorMap[aggStatus].text
              )}>
                {operationStatus}
              </span>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-6 w-6 p-0"
                onClick={() => setEditStatusDialog(true)}
              >
                <Pencil className="h-3 w-3" />
              </Button>
            </div>
            <div className="flex items-center gap-2 text-base">
              <CheckCircle className="h-5 w-5 text-muted-foreground" />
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
              <h3 className="font-semibold text-base mb-4 text-muted-foreground flex items-center gap-2">
                <Layers className="h-5 w-5" />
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
            {/* 模块数据录入 - 当选中模块时直接显示数据录入 */}
            {activeNavItem === "modules" && selectedModule && (
              <Card className="p-5 animate-fade-in">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary" />
                    {modulesWithAcceptance.find(m => m.id === selectedModule)?.name} - 运营数据录入
                  </h3>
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
                <ModuleDataEntry 
                  moduleName={modulesWithAcceptance.find(m => m.id === selectedModule)?.name || ""}
                  hospitalId={currentProject.id}
                  hospitalName={currentProject.hospitalName}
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
                    工时录入 - {currentProject.hospitalName}
                  </h3>
                </div>
                <TimeEntryForm 
                  modules={modulesWithAcceptance}
                  hospitalId={currentProject.id}
                  hospitalName={currentProject.hospitalName}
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
                  {weeklyReports.length > 0 ? (
                    weeklyReports.map((report) => (
                      <div key={report.id} className={cn(
                        "p-3 rounded-lg border",
                        report.status === "submitted" ? "bg-success/5 border-success/30" : "bg-warning/5 border-warning/30"
                      )}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">
                              {report.year}年 第{report.weekNumber}周
                            </Badge>
                            <Badge 
                              variant="outline" 
                              className={cn(
                                "text-xs",
                                report.status === "submitted" 
                                  ? "bg-success/10 text-success" 
                                  : "bg-warning/10 text-warning"
                              )}
                            >
                              {report.status === "submitted" ? "已提交" : "草稿"}
                            </Badge>
                          </div>
                          <span className="text-xs text-muted-foreground">{report.createdAt}</span>
                        </div>
                        <p className="text-sm whitespace-pre-line">{report.content}</p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-muted-foreground">
                            提交人：{report.author}
                          </span>
                          {report.logs.length > 0 && (
                            <span className="text-xs text-muted-foreground">
                              关联日志：{report.logs.length}条
                            </span>
                          )}
                        </div>
                      </div>
                    ))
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
                    <Badge variant="secondary">{projectBugs.length}</Badge>
                  </h3>
                  <Button size="sm" onClick={() => setBugDialog(true)} className="gap-1">
                    <Plus className="h-4 w-4" />
                    新增Bug
                  </Button>
                </div>
                <div className="space-y-3 max-h-[500px] overflow-y-auto">
                  {projectBugs.length > 0 ? (
                    projectBugs.map((bug) => (
                      <div key={bug.id} className="p-3 rounded-lg border bg-muted/20">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">{bug.title}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className={cn("text-xs", priorityLabels[bug.priority].class)}>
                              {priorityLabels[bug.priority].label}
                            </Badge>
                            <Badge variant="outline" className={cn("text-xs", bugStatusLabels[bug.status].class)}>
                              {bugStatusLabels[bug.status].label}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>模块：{bug.moduleName}</span>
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
              <Label>模块验收状态</Label>
              <div className="space-y-2">
                {modulesWithAcceptance.map((module) => (
                  <div key={module.id} className="flex items-center justify-between py-2 px-3 rounded-md bg-muted/30">
                    <span className="text-sm">{module.name}</span>
                    <Select 
                      value={moduleAcceptanceStatus[module.id] || module.acceptanceStatus} 
                      onValueChange={(v) => handleModuleAcceptanceChange(module.id, v as "accepted" | "pending" | "not_started")}
                    >
                      <SelectTrigger className="w-[120px] h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="accepted">已验收</SelectItem>
                        <SelectItem value="pending">待验收</SelectItem>
                        <SelectItem value="not_started">未开始</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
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
                  {(currentProject?.modules || []).map((m: any) => (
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
                  {(currentProject?.modules || []).map((m: any) => (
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
    </DashboardLayout>
  );
}
