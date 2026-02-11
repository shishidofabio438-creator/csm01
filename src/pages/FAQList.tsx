import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  ThumbsUp, 
  ThumbsDown, 
  Star, 
  Eye, 
  Share2,
  Filter,
  ArrowUpDown,
  MessageSquareText,
  BookOpen,
  Bug,
  ArrowRight,
  Pencil,
  CheckCircle,
  XCircle,
  Download,
  Upload
} from "lucide-react";
import { 
  mockFAQs, 
  FAQItem, 
  FAQStatus, 
  FAQCategory, 
  faqStatusColorMap,
  searchFAQs,
  sortByUsefulness,
  getFAQStats 
} from "@/data/faqData";
import {
  priorityLabels,
  bugStatusLabels,
  type Bug as BugType,
  type BugStatus as BugStatusType,
  type BugPriority
} from "@/data/bugData";
import { useBugs } from "@/hooks/useDataService";
import { mockModuleDefinitions } from "@/data/masterData";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { exportToExcel, type ExportColumn } from "@/lib/exportExcel";
import { FAQExcelImport } from "@/components/faq/FAQExcelImport";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const categories: FAQCategory[] = ["门诊", "住院", "检验", "系统操作", "其他"];
const statuses: FAQStatus[] = ["草稿", "待审核", "已发布", "已驳回"];

export default function FAQList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = user || { id: '', name: '游客', roles: [] };
  const [activeTab, setActiveTab] = useState("bugs"); // 默认显示Bug问题看板
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [moduleFilter, setModuleFilter] = useState<string>("all"); // 新增模块筛选
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [faqs, setFaqs] = useState<FAQItem[]>(mockFAQs);

  // 使用 useBugs hook 获取 Bug 数据
  const { data: bugsData } = useBugs();
  const [bugs, setBugs] = useState<BugType[]>([]);

  // 当 API 数据加载完成时，同步到本地状态
  useEffect(() => {
    if (Array.isArray(bugsData)) {
      setBugs(bugsData);
    }
  }, [bugsData]);
  
  // Bug筛选状态
  const [bugHospitalFilter, setBugHospitalFilter] = useState<string>("all");
  const [bugModuleFilter, setBugModuleFilter] = useState<string>("all");
  const [bugStatusFilter, setBugStatusFilter] = useState<string>("all");
  
  // Bug编辑弹窗
  const [editBugDialog, setEditBugDialog] = useState(false);
  const [editingBug, setEditingBug] = useState<BugType | null>(null);
  
  // Bug转FAQ弹窗（现改为FAQ审核流程）
  const [convertDialog, setConvertDialog] = useState(false);
  const [convertingBug, setConvertingBug] = useState<BugType | null>(null);
  const [faqTitle, setFaqTitle] = useState("");
  const [faqContent, setFaqContent] = useState("");
  const [faqCategory, setFaqCategory] = useState<FAQCategory>("其他");
  const [faqModule, setFaqModule] = useState<string>("");

  const stats = useMemo(() => getFAQStats(faqs), [faqs]);
  const bugStats = useMemo(() => ({
    total: bugs.length,
    open: bugs.filter(b => b.status === 'open').length,
    inProgress: bugs.filter(b => b.status === 'in_progress').length,
    resolved: bugs.filter(b => b.status === 'resolved').length,
    convertedToFaq: bugs.filter(b => b.status === 'converted_to_faq').length,
  }), [bugs]);

  // 获取模块名称列表
  const moduleNames = useMemo(() => mockModuleDefinitions.map(m => m.name), []);

  // FAQ筛选增加模块筛选
  const filteredFAQs = useMemo(() => {
    let result = searchFAQs(faqs, searchQuery, {
      category: categoryFilter !== "all" ? categoryFilter as FAQCategory : undefined,
      status: statusFilter !== "all" ? statusFilter as FAQStatus : undefined,
    });
    // 模块筛选
    if (moduleFilter !== "all") {
      result = result.filter(faq => faq.moduleName === moduleFilter);
    }
    return sortByUsefulness(result, sortOrder === "asc");
  }, [faqs, searchQuery, categoryFilter, statusFilter, moduleFilter, sortOrder]);

  // 过滤Bug列表
  const filteredBugs = useMemo(() => {
    return bugs.filter(bug => {
      if (bugHospitalFilter !== "all" && bug.hospitalName !== bugHospitalFilter) return false;
      if (bugModuleFilter !== "all" && bug.moduleName !== bugModuleFilter) return false;
      if (bugStatusFilter !== "all" && bug.status !== bugStatusFilter) return false;
      return true;
    });
  }, [bugs, bugHospitalFilter, bugModuleFilter, bugStatusFilter]);

  // 获取唯一的医院和模块列表
  const uniqueHospitals = useMemo(() => [...new Set(bugs.map(b => b.hospitalName))], [bugs]);
  const uniqueModules = useMemo(() => [...new Set(bugs.map(b => b.moduleName))], [bugs]);

  const handleLike = (id: string, isLike: boolean) => {
    setFaqs(prev => prev.map(faq => {
      if (faq.id === id) {
        return {
          ...faq,
          likes: isLike ? faq.likes + 1 : faq.likes,
          dislikes: !isLike ? faq.dislikes + 1 : faq.dislikes,
        };
      }
      return faq;
    }));
    toast({
      title: isLike ? "已点赞" : "已标记为无用",
      description: "感谢您的反馈！",
    });
  };

  const handleFavorite = (id: string) => {
    setFaqs(prev => prev.map(faq => {
      if (faq.id === id) {
        return { ...faq, favorites: faq.favorites + 1 };
      }
      return faq;
    }));
    toast({ title: "已收藏", description: "可在收藏夹中查看" });
  };

  const handleShare = (faq: FAQItem) => {
    navigator.clipboard.writeText(`${window.location.origin}/faq/${faq.id}`);
    toast({ title: "链接已复制", description: "可以分享给同事了" });
  };

  // 打开编辑Bug弹窗
  const openEditBug = (bug: BugType) => {
    // 如果处理人为空，自动填充当前登录用户的名称
    const bugWithAssignee = {
      ...bug,
      assignee: bug.assignee || currentUser.name
    };
    setEditingBug(bugWithAssignee);
    setEditBugDialog(true);
  };

  // 保存Bug编辑
  const handleSaveBug = () => {
    if (!editingBug) return;
    setBugs(prev => prev.map(b => b.id === editingBug.id ? editingBug : b));
    toast({ title: "Bug已更新" });
    setEditBugDialog(false);
    setEditingBug(null);
  };

  // 打开FAQ审核弹窗
  const openFAQReviewDialog = (bug: BugType) => {
    setConvertingBug(bug);
    setFaqTitle(bug.title);
    setFaqContent(`问题描述：${bug.description || bug.title}\n\n解决方案：\n\n注意事项：`);
    setFaqCategory("其他");
    setFaqModule(bug.moduleName);
    setConvertDialog(true);
  };

  // 确认FAQ审核通过并转入FAQ列表
  const handleFAQApprove = () => {
    if (!convertingBug || !faqTitle.trim() || !faqContent.trim()) {
      toast({ title: "请填写完整信息", variant: "destructive" });
      return;
    }
    
    // 创建新的FAQ条目
    const newFAQ: FAQItem = {
      id: `faq_${Date.now()}`,
      category: faqCategory,
      moduleName: faqModule,
      title: faqTitle,
      content: faqContent,
      status: "已发布",
      reviewer: currentUser.name,
      reviewerId: currentUser.id,
      createdBy: convertingBug.reporter,
      createdAt: new Date().toISOString().split("T")[0],
      updatedAt: new Date().toISOString().split("T")[0],
      publishedAt: new Date().toISOString().split("T")[0],
      relatedBugId: convertingBug.id,
      likes: 0,
      dislikes: 0,
      favorites: 0,
      views: 0,
      tags: [faqModule],
    };
    
    // 添加到FAQ列表
    setFaqs(prev => [newFAQ, ...prev]);
    
    // 更新Bug状态
    setBugs(prev => prev.map(b => 
      b.id === convertingBug.id 
        ? { ...b, status: "converted_to_faq" as BugStatusType, convertedFaqId: newFAQ.id }
        : b
    ));
    
    toast({ 
      title: "FAQ审核通过", 
      description: `问题 "${convertingBug.title}" 已同步至FAQ列表` 
    });
    
    setConvertDialog(false);
    setConvertingBug(null);
    setFaqTitle("");
    setFaqContent("");
    setFaqCategory("其他");
    setFaqModule("");
  };

  // 检查是否可以审核FAQ（faq_reviewer或admin角色）
  const canReviewFAQ = currentUser.roles.includes("faq_reviewer") || currentUser.roles.includes("admin") || currentUser.roles.includes("manager");

  // 导出FAQ列表
  const handleExportFAQs = () => {
    const columns: ExportColumn[] = [
      { key: "id", header: "ID" },
      { key: "category", header: "分类" },
      { key: "moduleName", header: "关联模块" },
      { key: "title", header: "标题" },
      { key: "status", header: "状态" },
      { key: "reviewer", header: "审核人" },
      { key: "createdBy", header: "创建人" },
      { key: "createdAt", header: "创建日期" },
      { key: "publishedAt", header: "发布日期" },
      { key: "likes", header: "点赞数" },
      { key: "dislikes", header: "踩数" },
      { key: "views", header: "浏览数" },
      { key: "favorites", header: "收藏数" },
      { key: "tags", header: "标签", transform: (val) => (val as string[] || []).join(", ") },
    ];
    exportToExcel(filteredFAQs, columns, "FAQ知识库");
    toast({ title: "导出成功", description: "FAQ列表已导出为Excel文件" });
  };
  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BookOpen className="h-7 w-7 text-primary" />
              FAQ知识库
            </h1>
            <p className="text-muted-foreground text-base mt-1">
              标准化医生问答库 · 支持关键词和拼音首字母搜索
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <FAQExcelImport onImport={(newFaqs) => setFaqs(prev => [...newFaqs, ...prev])} />
            <Button variant="outline" onClick={handleExportFAQs} className="gap-2 text-base">
              <Download className="h-5 w-5" />
              导出Excel
            </Button>
            <Button onClick={() => navigate("/faq/new")} className="gap-2 text-base">
              <Plus className="h-5 w-5" />
              新增FAQ
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="h-12">
            <TabsTrigger value="bugs" className="gap-2 text-base px-4 py-2">
              <Bug className="h-5 w-5" />
              Bug问题看板
              <Badge variant="secondary" className="ml-1">{bugStats.total}</Badge>
            </TabsTrigger>
            <TabsTrigger value="faq" className="gap-2 text-base px-4 py-2">
              <BookOpen className="h-5 w-5" />
              FAQ列表
            </TabsTrigger>
          </TabsList>

          {/* Bug问题看板 - 放在第一位 */}
          <TabsContent value="bugs" className="space-y-6">
            {/* Bug Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-card rounded-lg border border-border/50 p-3 text-center">
                <p className="text-2xl font-bold">{bugStats.total}</p>
                <p className="text-sm text-muted-foreground">总数</p>
              </div>
              <div className="bg-destructive/10 rounded-lg border border-destructive/20 p-3 text-center">
                <p className="text-2xl font-bold text-destructive">{bugStats.open}</p>
                <p className="text-sm text-muted-foreground">待处理</p>
              </div>
              <div className="bg-primary/10 rounded-lg border border-primary/20 p-3 text-center">
                <p className="text-2xl font-bold text-primary">{bugStats.inProgress}</p>
                <p className="text-sm text-muted-foreground">处理中</p>
              </div>
              <div className="bg-success/10 rounded-lg border border-success/20 p-3 text-center">
                <p className="text-2xl font-bold text-success">{bugStats.resolved}</p>
                <p className="text-sm text-muted-foreground">已解决</p>
              </div>
              <div className="bg-purple-500/10 rounded-lg border border-purple-500/20 p-3 text-center">
                <p className="text-2xl font-bold text-purple-600">{bugStats.convertedToFaq}</p>
                <p className="text-sm text-muted-foreground">已转FAQ</p>
              </div>
            </div>

            {/* Bug Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Select value={bugHospitalFilter} onValueChange={setBugHospitalFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="选择医院" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem key="all-hospitals" value="all">全部医院</SelectItem>
                  {uniqueHospitals.map((h, index) => (
                    <SelectItem key={`hospital-${index}-${h}`} value={h}>{h}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={bugModuleFilter} onValueChange={setBugModuleFilter}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="选择模块" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem key="all-modules" value="all">全部模块</SelectItem>
                  {uniqueModules.map((m, index) => (
                    <SelectItem key={`module-${index}-${m}`} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={bugStatusFilter} onValueChange={setBugStatusFilter}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="状态" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem key="all-status" value="all">全部状态</SelectItem>
                  <SelectItem key="open" value="open">待处理</SelectItem>
                  <SelectItem key="in_progress" value="in_progress">处理中</SelectItem>
                  <SelectItem key="resolved" value="resolved">已解决</SelectItem>
                  <SelectItem key="converted_to_faq" value="converted_to_faq">已转FAQ</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Bug List */}
            <div className="space-y-3">
              {filteredBugs.length === 0 ? (
                <div className="bg-card rounded-xl border border-border/50 p-12 text-center">
                  <Bug className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">暂无匹配的Bug</p>
                </div>
              ) : (
                filteredBugs.map((bug) => (
                  <div 
                    key={bug.id}
                    className="bg-card rounded-xl border border-border/50 p-4 hover:shadow-md transition-shadow animate-fade-in"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <Badge variant="outline" className="text-xs">
                            {bug.hospitalName}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {bug.moduleName}
                          </Badge>
                          <Badge variant="outline" className={cn("text-xs", priorityLabels[bug.priority].class)}>
                            {priorityLabels[bug.priority].label}优先级
                          </Badge>
                          <Badge className={cn("text-xs", bugStatusLabels[bug.status].class)}>
                            {bugStatusLabels[bug.status].label}
                          </Badge>
                        </div>
                        
                        <h3 className="font-medium text-base mb-2">{bug.title}</h3>
                        
                        {bug.description && (
                          <p className="text-sm text-muted-foreground mb-2">{bug.description}</p>
                        )}
                        
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>录入人: {bug.reporter}</span>
                          {bug.assignee && <span>处理人: {bug.assignee}</span>}
                          <span>创建: {bug.createdAt}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => openEditBug(bug)}
                        >
                          <Pencil className="h-3 w-3" />
                          修改
                        </Button>
                        {/* FAQ审核按钮 - 只对已解决的Bug显示 */}
                        {bug.status === "resolved" && !bug.convertedFaqId && canReviewFAQ && (
                          <Button
                            size="sm"
                            className="gap-1 bg-success hover:bg-success/90"
                            onClick={() => openFAQReviewDialog(bug)}
                          >
                            <CheckCircle className="h-3 w-3" />
                            FAQ审核
                          </Button>
                        )}
                        {bug.convertedFaqId && (
                          <Badge variant="secondary" className="text-xs bg-purple-500/10 text-purple-600">
                            已转FAQ
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* FAQ列表 */}
          <TabsContent value="faq" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-card rounded-lg border border-border/50 p-3 text-center">
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">总数</p>
              </div>
              <div className="bg-muted/30 rounded-lg border border-border/50 p-3 text-center">
                <p className="text-2xl font-bold text-muted-foreground">{stats.draft}</p>
                <p className="text-sm text-muted-foreground">草稿</p>
              </div>
              <div className="bg-warning/10 rounded-lg border border-warning/20 p-3 text-center">
                <p className="text-2xl font-bold text-warning">{stats.pending}</p>
                <p className="text-sm text-muted-foreground">待审核</p>
              </div>
              <div className="bg-success/10 rounded-lg border border-success/20 p-3 text-center">
                <p className="text-2xl font-bold text-success">{stats.published}</p>
                <p className="text-sm text-muted-foreground">已发布</p>
              </div>
              <div className="bg-destructive/10 rounded-lg border border-destructive/20 p-3 text-center">
                <p className="text-2xl font-bold text-destructive">{stats.rejected}</p>
                <p className="text-sm text-muted-foreground">已驳回</p>
              </div>
            </div>

            {/* Search & Filters - 增加模块筛选 */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索问题标题、标签（支持拼音首字母，如 ywz = 预问诊）"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                <Select value={moduleFilter} onValueChange={setModuleFilter}>
                  <SelectTrigger className="w-[120px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="模块" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem key="all-modules-faq" value="all">全部模块</SelectItem>
                    {moduleNames.map((mod, index) => (
                      <SelectItem key={`faq-module-${index}-${mod}`} value={mod}>{mod}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="分类" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem key="all-categories" value="all">全部分类</SelectItem>
                    {categories.map((cat, index) => (
                      <SelectItem key={`category-${index}-${cat}`} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="状态" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem key="all-statuses" value="all">全部状态</SelectItem>
                    {statuses.map((status, index) => (
                      <SelectItem key={`status-${index}-${status}`} value={status}>{status}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={() => setSortOrder(prev => prev === "desc" ? "asc" : "desc")}
                  title="按有用性排序"
                >
                  <ArrowUpDown className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* FAQ List */}
            <div className="space-y-3">
              {filteredFAQs.length === 0 ? (
                <div className="bg-card rounded-xl border border-border/50 p-12 text-center">
                  <MessageSquareText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">暂无匹配的FAQ</p>
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => navigate("/faq/new")}
                  >
                    创建第一个FAQ
                  </Button>
                </div>
              ) : (
                filteredFAQs.map((faq) => {
                  const statusColors = faqStatusColorMap[faq.status];
                  const usefulness = faq.likes - faq.dislikes;
                  
                  return (
                    <div 
                      key={faq.id} 
                      className="bg-card rounded-xl border border-border/50 p-4 hover:shadow-md transition-shadow animate-fade-in"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                        {/* Main Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            {faq.moduleName && (
                              <Badge variant="outline" className="text-xs bg-primary/5">
                                {faq.moduleName}
                              </Badge>
                            )}
                            <Badge variant="outline" className="text-xs">
                              {faq.category}
                            </Badge>
                            <span className={cn(
                              "status-badge text-xs",
                              statusColors.bg,
                              statusColors.text
                            )}>
                              <span className={cn("w-1.5 h-1.5 rounded-full", statusColors.dot)} />
                              {faq.status}
                            </span>
                            {faq.relatedBugId && (
                              <Badge variant="secondary" className="text-xs">
                                关联: {faq.relatedBugId}
                              </Badge>
                            )}
                          </div>
                          
                          <h3 
                            className="font-medium text-base mb-2 cursor-pointer hover:text-primary transition-colors"
                            onClick={() => navigate(`/faq/${faq.id}`)}
                          >
                            {faq.title}
                          </h3>
                          
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span>创建者: {faq.createdBy}</span>
                            <span>审核人: {faq.reviewer}</span>
                            <span>{faq.createdAt}</span>
                          </div>
                          
                          {faq.tags && faq.tags.length > 0 && (
                            <div className="flex gap-1 mt-2 flex-wrap">
                              {faq.tags.map(tag => (
                                <span 
                                  key={tag} 
                                  className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}

                          {faq.status === "已驳回" && faq.rejectReason && (
                            <div className="mt-2 p-2 bg-destructive/10 rounded-lg text-xs text-destructive">
                              驳回原因: {faq.rejectReason}
                            </div>
                          )}
                        </div>
                        
                        {/* Stats & Actions */}
                        <div className="flex sm:flex-col items-center gap-3 sm:gap-2 sm:min-w-[100px]">
                          <div className="flex items-center gap-1 text-sm">
                            <Eye className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">{faq.views}</span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 px-2 gap-1"
                              onClick={() => handleLike(faq.id, true)}
                            >
                              <ThumbsUp className="h-4 w-4" />
                              <span className="text-xs">{faq.likes}</span>
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 px-2 gap-1"
                              onClick={() => handleLike(faq.id, false)}
                            >
                              <ThumbsDown className="h-4 w-4" />
                              <span className="text-xs">{faq.dislikes}</span>
                            </Button>
                          </div>
                          
                          <div className="flex items-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8"
                              onClick={() => handleFavorite(faq.id)}
                            >
                              <Star className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8"
                              onClick={() => handleShare(faq)}
                            >
                              <Share2 className="h-4 w-4" />
                            </Button>
                          </div>
                          
                          <div className={cn(
                            "text-xs font-medium px-2 py-1 rounded",
                            usefulness > 0 ? "bg-success/10 text-success" : 
                            usefulness < 0 ? "bg-destructive/10 text-destructive" : 
                            "bg-muted text-muted-foreground"
                          )}>
                            有用性: {usefulness > 0 ? `+${usefulness}` : usefulness}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* 编辑Bug弹窗 */}
      <Dialog open={editBugDialog} onOpenChange={setEditBugDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑Bug</DialogTitle>
            <DialogDescription>修改Bug信息</DialogDescription>
          </DialogHeader>
          {editingBug && (
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>问题标题</Label>
                <Input
                  value={editingBug.title}
                  onChange={(e) => setEditingBug({ ...editingBug, title: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label>问题描述</Label>
                <Textarea
                  value={editingBug.description || ""}
                  onChange={(e) => setEditingBug({ ...editingBug, description: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>优先级</Label>
                  <Select
                    value={editingBug.priority}
                    onValueChange={(value: BugPriority) => setEditingBug({ ...editingBug, priority: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem key="fatal" value="fatal">致命</SelectItem>
                      <SelectItem key="high" value="high">高</SelectItem>
                      <SelectItem key="medium" value="medium">中</SelectItem>
                      <SelectItem key="low" value="low">低</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>状态</Label>
                  <Select
                    value={editingBug.status}
                    onValueChange={(value: BugStatusType) => setEditingBug({ ...editingBug, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem key="open-edit" value="open">待处理</SelectItem>
                      <SelectItem key="in_progress-edit" value="in_progress">处理中</SelectItem>
                      <SelectItem key="resolved-edit" value="resolved">已解决</SelectItem>
                      <SelectItem key="closed-edit" value="closed">已关闭</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-2">
                <Label>处理人</Label>
                <Input
                  value={editingBug.assignee || ""}
                  onChange={(e) => setEditingBug({ ...editingBug, assignee: e.target.value })}
                  placeholder="输入处理人姓名"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditBugDialog(false)}>取消</Button>
            <Button onClick={handleSaveBug}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* FAQ审核弹窗 */}
      <Dialog open={convertDialog} onOpenChange={setConvertDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-success" />
              FAQ审核
            </DialogTitle>
            <DialogDescription>
              审核通过后，该问题将同步至FAQ知识库列表
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {convertingBug && (
              <div className="bg-muted/50 rounded-lg p-3 text-sm">
                <p className="font-medium">原Bug信息</p>
                <p className="text-muted-foreground mt-1">
                  {convertingBug.hospitalName} · {convertingBug.moduleName} · {convertingBug.title}
                </p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>所属模块 *</Label>
                <Select value={faqModule} onValueChange={setFaqModule}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择模块" />
                  </SelectTrigger>
                  <SelectContent>
                    {moduleNames.map((mod, index) => (
                      <SelectItem key={`convert-module-${index}-${mod}`} value={mod}>{mod}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>分类 *</Label>
                <Select value={faqCategory} onValueChange={(v) => setFaqCategory(v as FAQCategory)}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择分类" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat, index) => (
                      <SelectItem key={`convert-category-${index}-${cat}`} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label>FAQ标题 *</Label>
              <Input
                value={faqTitle}
                onChange={(e) => setFaqTitle(e.target.value)}
                placeholder="输入FAQ标题"
              />
            </div>
            <div className="grid gap-2">
              <Label>FAQ内容 *</Label>
              <Textarea
                value={faqContent}
                onChange={(e) => setFaqContent(e.target.value)}
                placeholder="输入FAQ内容，包含问题描述、解决方案和注意事项"
                rows={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConvertDialog(false)}>
              <XCircle className="h-4 w-4 mr-2" />
              取消
            </Button>
            <Button onClick={handleFAQApprove} className="bg-success hover:bg-success/90">
              <CheckCircle className="h-4 w-4 mr-2" />
              审核通过
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
