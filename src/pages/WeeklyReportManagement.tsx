import { useState, useMemo, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Search, Calendar, Building2, User, Download, Eye, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { weeklyReportStatusConfig, type WeeklyReportStatus } from "@/data/logsAndReports";
import { format, startOfWeek, endOfWeek } from "date-fns";
import { zhCN } from "date-fns/locale";
import { apiClient } from "@/services/api";

// 周报数据类型
interface WeeklyReportData {
  id: string;
  hospitalId: string;
  hospitalName: string;
  year: number;
  weekNumber: number;
  content: string;
  authorName: string;
  createdAt: string;
  status: WeeklyReportStatus;
}

// 医院数据类型
interface HospitalData {
  id: string;
  name: string;
  region?: string;
  manager?: {
    name: string;
  };
}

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
  };
}

function formatWeekRange(year: number, weekNumber: number) {
  // 简化的周范围计算
  const firstDayOfYear = new Date(year, 0, 1);
  const daysOffset = (weekNumber - 1) * 7;
  const weekStart = new Date(firstDayOfYear.getTime() + daysOffset * 24 * 60 * 60 * 1000);
  const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);

  return `${format(weekStart, "MM月dd日", { locale: zhCN })} - ${format(weekEnd, "MM月dd日", { locale: zhCN })}`;
}

export default function WeeklyReportManagement() {
  const [reports, setReports] = useState<WeeklyReportData[]>([]);
  const [hospitals, setHospitals] = useState<HospitalData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWeek, setSelectedWeek] = useState<string>("current");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [viewDialog, setViewDialog] = useState(false);
  const [viewingReport, setViewingReport] = useState<WeeklyReportData | null>(null);
  const [activeTab, setActiveTab] = useState<"submitted" | "notSubmitted">("submitted");

  const currentWeek = getCurrentWeekInfo();

  // 加载医院列表和周报数据
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        // 加载医院列表
        const hospitalsResponse = await apiClient.getHospitalsWithModules({});
        const hospitalList = hospitalsResponse?.data || [];
        const hospitalsData = hospitalList.map((h: any) => ({
          id: h.id,
          name: h.name,
          region: h.region,
          manager: h.manager,
        }));
        setHospitals(hospitalsData);

        // 加载所有医院的周报数据
        const allReports: WeeklyReportData[] = [];
        for (const hospital of hospitalsData) {
          try {
            const reportsResponse = await apiClient.getWeeklyReports(hospital.id, {
              year: currentWeek.year,
            });
            const hospitalReports = reportsResponse?.data || [];
            hospitalReports.forEach((report: any) => {
              allReports.push({
                id: report.id,
                hospitalId: hospital.id,
                hospitalName: hospital.name,
                year: report.year,
                weekNumber: report.week_number || report.weekNumber,
                content: report.content,
                authorName: report.author_name || report.authorName || "未知",
                createdAt: report.created_at || report.createdAt,
                status: report.status,
              });
            });
          } catch (error) {
            console.error(`Failed to load reports for hospital ${hospital.name}:`, error);
          }
        }
        setReports(allReports);

      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [currentWeek.year]);

  // 获取未提交周报的医院列表
  const notSubmittedHospitals = useMemo(() => {
    const submittedHospitalIds = new Set(
      reports
        .filter(r => r.year === currentWeek.year && r.weekNumber === currentWeek.weekNumber)
        .map(r => r.hospitalId)
    );

    return hospitals.filter(h => !submittedHospitalIds.has(h.id));
  }, [hospitals, reports, currentWeek]);

  // 获取所有周次选项
  const weekOptions = useMemo(() => {
    const weeks = new Set<string>();
    reports.forEach(r => {
      weeks.add(`${r.year}-W${r.weekNumber}`);
    });
    return Array.from(weeks).sort().reverse();
  }, [reports]);

  // 筛选报告
  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      const matchSearch = r.hospitalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         r.authorName.toLowerCase().includes(searchQuery.toLowerCase());

      // 周次筛选逻辑
      let matchWeek = false;
      if (selectedWeek === "all") {
        matchWeek = true;
      } else if (selectedWeek === "current") {
        matchWeek = r.year === currentWeek.year && r.weekNumber === currentWeek.weekNumber;
      } else {
        matchWeek = `${r.year}-W${r.weekNumber}` === selectedWeek;
      }

      const matchStatus = selectedStatus === "all" || r.status === selectedStatus;
      return matchSearch && matchWeek && matchStatus;
    });
  }, [reports, searchQuery, selectedWeek, selectedStatus, currentWeek]);

  // 统计数据
  const stats = useMemo(() => {
    const currentWeekReports = reports.filter(
      r => r.year === currentWeek.year && r.weekNumber === currentWeek.weekNumber
    );

    return {
      total: reports.length,
      currentWeek: currentWeekReports.length,
      notSubmitted: notSubmittedHospitals.length,
      totalHospitals: hospitals.length,
    };
  }, [reports, currentWeek, notSubmittedHospitals, hospitals]);

  const handleViewReport = (report: WeeklyReportData) => {
    setViewingReport(report);
    setViewDialog(true);
  };

  const handleExport = () => {
    // TODO: 实现导出功能
    console.log("Export reports");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-7 w-7 text-primary" />
            周报管理
          </h1>
          <p className="text-muted-foreground text-base mt-1">
            查看和管理所有医院的周报提交情况
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
              <p className="mt-2 text-muted-foreground">加载中...</p>
            </div>
          </div>
        ) : (
          <>
            {/* 统计卡片 */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Building2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalHospitals}</p>
                <p className="text-sm text-muted-foreground">医院总数</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10">
                <FileText className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.currentWeek}</p>
                <p className="text-sm text-muted-foreground">本周已提交</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <AlertCircle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.notSubmitted}</p>
                <p className="text-sm text-muted-foreground">本周未提交</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-warning/10">
                <Calendar className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">历史周报数</p>
              </div>
            </div>
          </Card>
        </div>

        {/* 筛选和操作栏 */}
        <Card className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex items-center gap-2 flex-1">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索医院或提交人..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-xs"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                <SelectTrigger className="w-[140px]">
                  <Calendar className="h-4 w-4 mr-1" />
                  <SelectValue placeholder="选择周次" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部周次</SelectItem>
                  <SelectItem value="current">
                    本周 (第{currentWeek.weekNumber}周)
                  </SelectItem>
                  {weekOptions.map((week) => {
                    const [year, weekNum] = week.split('-W');
                    return (
                      <SelectItem key={week} value={week}>
                        {year}年 第{weekNum}周
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>

              <Button variant="outline" size="sm" onClick={handleExport} className="gap-1">
                <Download className="h-4 w-4" />
                导出
              </Button>
            </div>
          </div>
        </Card>

        {/* 周报列表 */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "submitted" | "notSubmitted")}>
          <TabsList>
            <TabsTrigger value="submitted" className="gap-2">
              <FileText className="h-4 w-4" />
              已提交 ({stats.currentWeek})
            </TabsTrigger>
            <TabsTrigger value="notSubmitted" className="gap-2">
              <AlertCircle className="h-4 w-4" />
              未提交 ({stats.notSubmitted})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="submitted" className="mt-4">
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>医院</TableHead>
                    <TableHead>周次</TableHead>
                    <TableHead>提交人</TableHead>
                    <TableHead>提交时间</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-center">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.length > 0 ? (
                    filteredReports.map((report) => {
                      const statusConfig = weeklyReportStatusConfig[report.status];
                      return (
                        <TableRow key={report.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-muted-foreground" />
                              {report.hospitalName}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">{report.year}年 第{report.weekNumber}周</span>
                              <span className="text-xs text-muted-foreground">
                                {formatWeekRange(report.year, report.weekNumber)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              {report.authorName}
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {report.createdAt}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn("text-xs", statusConfig.bgClass, statusConfig.textClass)}
                            >
                              {statusConfig.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 gap-1"
                                onClick={() => handleViewReport(report)}
                              >
                                <Eye className="h-4 w-4" />
                                查看
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        暂无周报记录
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="notSubmitted" className="mt-4">
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>医院</TableHead>
                    <TableHead>区域</TableHead>
                    <TableHead>负责人</TableHead>
                    <TableHead>状态</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notSubmittedHospitals.length > 0 ? (
                    notSubmittedHospitals
                      .filter(h =>
                        searchQuery === "" ||
                        h.name.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map((hospital) => (
                        <TableRow key={hospital.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-muted-foreground" />
                              {hospital.name}
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {hospital.region || "-"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              {hospital.manager?.name || "-"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs bg-destructive/10 text-destructive border-destructive/30">
                              未提交
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        所有医院都已提交周报
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
          </>
        )}
      </div>

      {/* 查看周报弹窗 */}
      <Dialog open={viewDialog} onOpenChange={setViewDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              周报详情
            </DialogTitle>
            <DialogDescription>
              {viewingReport && `${viewingReport.hospitalName} · ${viewingReport.year}年 第${viewingReport.weekNumber}周`}
            </DialogDescription>
          </DialogHeader>

          {viewingReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">提交人：</span>
                  <span className="font-medium">{viewingReport.authorName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">提交时间：</span>
                  <span className="font-medium">{viewingReport.createdAt}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">周次：</span>
                  <span className="font-medium">
                    {viewingReport.year}年 第{viewingReport.weekNumber}周
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">状态：</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs ml-2",
                      weeklyReportStatusConfig[viewingReport.status].bgClass,
                      weeklyReportStatusConfig[viewingReport.status].textClass
                    )}
                  >
                    {weeklyReportStatusConfig[viewingReport.status].label}
                  </Badge>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium mb-2">周报内容</h4>
                <div className="p-4 rounded-lg bg-muted/30 border">
                  <p className="text-sm whitespace-pre-line">{viewingReport.content}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
