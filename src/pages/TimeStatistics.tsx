import { useState, useMemo } from "react";
import { format } from "date-fns";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { 
  Building2, 
  Layers, 
  Users, 
  Clock, 
  List,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Download,
  Pencil,
  Trash2
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { 
  getTimeStatsByHospital, 
  getTimeStatsByModule, 
  getTimeStatsByPerson,
  type TimeEntry
} from "@/data/timeData";
import { useTimeEntries } from "@/hooks/useTimeEntries";
import { exportToExcel, type ExportColumn } from "@/lib/exportExcel";
import { toast } from "@/hooks/use-toast";
import { DateRangeFilter } from "@/components/time/DateRangeFilter";
import { TimeEntryEditDialog } from "@/components/time/TimeEntryEditDialog";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--destructive))",
  "hsl(var(--secondary))",
];

export default function TimeStatistics() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("hospital");
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [deleteConfirmEntry, setDeleteConfirmEntry] = useState<TimeEntry | null>(null);
  
  const { entries, updateEntry, deleteEntry } = useTimeEntries();

  // 根据日期范围筛选工时数据
  const filteredTimeEntries = useMemo(() => {
    return entries.filter(entry => {
      const entryDate = new Date(entry.date);
      if (startDate && entryDate < startDate) return false;
      if (endDate) {
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        if (entryDate > endOfDay) return false;
      }
      return true;
    });
  }, [entries, startDate, endDate]);

  const hospitalStats = useMemo(() => getTimeStatsByHospital(filteredTimeEntries), [filteredTimeEntries]);
  const moduleStats = useMemo(() => getTimeStatsByModule(filteredTimeEntries), [filteredTimeEntries]);
  const personStats = useMemo(() => getTimeStatsByPerson(filteredTimeEntries), [filteredTimeEntries]);

  // 总工时统计
  const totalStats = useMemo(() => {
    const preAcceptance = filteredTimeEntries.filter(e => !e.isPostAcceptance).reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
    const postAcceptance = filteredTimeEntries.filter(e => e.isPostAcceptance).reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
    return { preAcceptance, postAcceptance, total: preAcceptance + postAcceptance };
  }, [filteredTimeEntries]);

  const handleClearDateFilter = () => {
    setStartDate(undefined);
    setEndDate(undefined);
  };

  // 导出工时明细
  const handleExportTimeEntries = () => {
    const columns: ExportColumn[] = [
      { key: "date", header: "日期" },
      { key: "hospitalName", header: "医院" },
      { key: "moduleName", header: "模块" },
      { key: "personName", header: "人员" },
      {
        key: "preAcceptanceHours",
        header: "验收前工时(小时)",
        transform: (_val, row: any) => row.isPostAcceptance ? "0.0" : (typeof row.hours === 'number' ? row.hours.toFixed(1) : row.hours)
      },
      {
        key: "postAcceptanceHours",
        header: "验收后工时(小时)",
        transform: (_val, row: any) => row.isPostAcceptance ? (typeof row.hours === 'number' ? row.hours.toFixed(1) : row.hours) : "0.0"
      },
      { key: "description", header: "描述" },
    ];

    const dateRangeStr = startDate || endDate
      ? `_${startDate ? format(startDate, "yyyyMMdd") : "开始"}_${endDate ? format(endDate, "yyyyMMdd") : "结束"}`
      : "";

    exportToExcel(filteredTimeEntries, columns, `工时明细${dateRangeStr}`);
    toast({ title: "导出成功", description: `已导出 ${filteredTimeEntries.length} 条工时记录` });
  };

  const handleEditEntry = (entry: TimeEntry) => {
    setEditingEntry(entry);
  };

  const handleSaveEntry = (id: string, updates: Partial<TimeEntry>) => {
    updateEntry(id, updates);
    toast({ title: "保存成功", description: "工时记录已更新" });
  };

  const handleDeleteEntry = (entry: TimeEntry) => {
    setDeleteConfirmEntry(entry);
  };

  const confirmDeleteEntry = () => {
    if (deleteConfirmEntry) {
      deleteEntry(deleteConfirmEntry.id);
      toast({ title: "删除成功", description: "工时记录已删除" });
      setDeleteConfirmEntry(null);
    }
  };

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
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BarChart3 className="h-7 w-7 text-primary" />
              工时统计
            </h1>
            <p className="text-muted-foreground text-base mt-1">
              按医院、模块、人员维度统计工时数据
            </p>
          </div>
        </div>

        {/* 日期范围筛选 */}
        <Card className="p-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <span className="text-base font-medium">日期范围筛选：</span>
              <DateRangeFilter
                startDate={startDate}
                endDate={endDate}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                onClear={handleClearDateFilter}
              />
              {(startDate || endDate) && (
                <Badge variant="secondary" className="text-xs">
                  筛选结果：{filteredTimeEntries.length} 条记录
                </Badge>
              )}
            </div>

            {/* 快捷时间筛选 */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const today = new Date();
                  const dayOfWeek = today.getDay();
                  const monday = new Date(today);
                  monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
                  const sunday = new Date(monday);
                  sunday.setDate(monday.getDate() + 6);
                  setStartDate(monday);
                  setEndDate(sunday);
                }}
              >
                本周
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const today = new Date();
                  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
                  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
                  setStartDate(firstDay);
                  setEndDate(lastDay);
                }}
              >
                本月
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const today = new Date();
                  const lastWeekMonday = new Date(today);
                  const dayOfWeek = today.getDay();
                  lastWeekMonday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1) - 7);
                  const lastWeekSunday = new Date(lastWeekMonday);
                  lastWeekSunday.setDate(lastWeekMonday.getDate() + 6);
                  setStartDate(lastWeekMonday);
                  setEndDate(lastWeekSunday);
                }}
              >
                上周
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const today = new Date();
                  const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                  const lastDay = new Date(today.getFullYear(), today.getMonth(), 0);
                  setStartDate(firstDay);
                  setEndDate(lastDay);
                }}
              >
                上月
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const today = new Date();
                  const firstDay = new Date(today.getFullYear(), 0, 1);
                  const lastDay = new Date(today.getFullYear(), 11, 31);
                  setStartDate(firstDay);
                  setEndDate(lastDay);
                }}
              >
                本年
              </Button>
            </div>
          </div>
        </Card>

        {/* 总体统计卡片 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">
                  总工时
                  {(startDate || endDate) && (
                    <span className="ml-1 text-xs">
                      ({startDate ? format(startDate, "MM/dd") : "开始"} - {endDate ? format(endDate, "MM/dd") : "至今"})
                    </span>
                  )}
                  {!startDate && !endDate && <span className="ml-1 text-xs">(全部)</span>}
                </p>
                <p className="text-2xl font-bold">{totalStats.total.toFixed(1)}h</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10">
                <CheckCircle className="h-5 w-5 text-success" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">
                  验收后工时
                  {(startDate || endDate) && (
                    <span className="ml-1 text-xs">
                      ({startDate ? format(startDate, "MM/dd") : "开始"} - {endDate ? format(endDate, "MM/dd") : "至今"})
                    </span>
                  )}
                  {!startDate && !endDate && <span className="ml-1 text-xs">(全部)</span>}
                </p>
                <p className="text-2xl font-bold text-success">{totalStats.postAcceptance.toFixed(1)}h</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-warning/10">
                <AlertCircle className="h-5 w-5 text-warning" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">
                  验收前工时
                  {(startDate || endDate) && (
                    <span className="ml-1 text-xs">
                      ({startDate ? format(startDate, "MM/dd") : "开始"} - {endDate ? format(endDate, "MM/dd") : "至今"})
                    </span>
                  )}
                  {!startDate && !endDate && <span className="ml-1 text-xs">(全部)</span>}
                </p>
                <p className="text-2xl font-bold text-warning">{totalStats.preAcceptance.toFixed(1)}h</p>
              </div>
            </div>
          </Card>
        </div>

        {/* 维度切换 */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid h-12">
            <TabsTrigger value="hospital" className="gap-2 text-base px-4 py-2">
              <Building2 className="h-5 w-5" />
              <span className="hidden sm:inline">医院维度</span>
            </TabsTrigger>
            <TabsTrigger value="module" className="gap-2 text-base px-4 py-2">
              <Layers className="h-5 w-5" />
              <span className="hidden sm:inline">模块维度</span>
            </TabsTrigger>
            <TabsTrigger value="person" className="gap-2 text-base px-4 py-2">
              <Users className="h-5 w-5" />
              <span className="hidden sm:inline">人员维度</span>
            </TabsTrigger>
            <TabsTrigger value="list" className="gap-2 text-base px-4 py-2">
              <List className="h-5 w-5" />
              <span className="hidden sm:inline">明细列表</span>
            </TabsTrigger>
          </TabsList>

          {/* 医院维度 */}
          <TabsContent value="hospital" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">医院工时分布</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={hospitalStats} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="hospitalName" type="category" width={120} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="postAcceptance" name="验收后" stackId="a" fill="hsl(var(--success))" />
                      <Bar dataKey="preAcceptance" name="验收前" stackId="a" fill="hsl(var(--warning))" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">医院工时统计表</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>医院</TableHead>
                        <TableHead className="text-right">验收前</TableHead>
                        <TableHead className="text-right">验收后</TableHead>
                        <TableHead className="text-right">合计</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {hospitalStats.map((stat) => (
                        <TableRow key={stat.id}>
                          <TableCell className="font-medium">{stat.hospitalName}</TableCell>
                          <TableCell className="text-right text-warning">{stat.preAcceptance.toFixed(1)}h</TableCell>
                          <TableCell className="text-right text-success">{stat.postAcceptance.toFixed(1)}h</TableCell>
                          <TableCell className="text-right font-medium">{stat.total.toFixed(1)}h</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 模块维度 */}
          <TabsContent value="module" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">模块工时占比</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={moduleStats}
                        dataKey="total"
                        nameKey="moduleName"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {moduleStats.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">模块工时统计表</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>模块</TableHead>
                        <TableHead className="text-right">验收前</TableHead>
                        <TableHead className="text-right">验收后</TableHead>
                        <TableHead className="text-right">合计</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {moduleStats.map((stat) => (
                        <TableRow key={stat.id}>
                          <TableCell className="font-medium">
                            <Badge variant="outline">{stat.moduleName}</Badge>
                          </TableCell>
                          <TableCell className="text-right text-warning">{stat.preAcceptance.toFixed(1)}h</TableCell>
                          <TableCell className="text-right text-success">{stat.postAcceptance.toFixed(1)}h</TableCell>
                          <TableCell className="text-right font-medium">{stat.total.toFixed(1)}h</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 人员维度 */}
          <TabsContent value="person" className="space-y-4">
            {/* 图表 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">人员工时分布</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={personStats}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="personName" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="postAcceptance" name="验收后" fill="hsl(var(--success))" />
                    <Bar dataKey="preAcceptance" name="验收前" fill="hsl(var(--warning))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* 统计表 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">人员工时统计表</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>人员</TableHead>
                      <TableHead className="text-right">验收前</TableHead>
                      <TableHead className="text-right">验收后</TableHead>
                      <TableHead className="text-right">合计</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {personStats.map((stat) => (
                      <TableRow key={stat.id}>
                        <TableCell className="font-medium">{stat.personName}</TableCell>
                        <TableCell className="text-right text-warning">{stat.preAcceptance.toFixed(1)}h</TableCell>
                        <TableCell className="text-right text-success">{stat.postAcceptance.toFixed(1)}h</TableCell>
                        <TableCell className="text-right font-medium">{stat.total.toFixed(1)}h</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="list" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">工时明细列表</CardTitle>
                <Button variant="outline" size="sm" onClick={handleExportTimeEntries} className="gap-2 text-base">
                  <Download className="h-5 w-5" />
                  导出Excel
                </Button>
              </CardHeader>
              <CardContent>
                {filteredTimeEntries.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    暂无匹配的工时记录
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[100px]">年份</TableHead>
                        <TableHead className="w-[80px]">周数</TableHead>
                        <TableHead className="w-[150px]">医院</TableHead>
                        <TableHead className="w-[130px]">模块</TableHead>
                        <TableHead className="w-[110px]">人员</TableHead>
                        <TableHead className="text-right w-[100px]">验收前工时</TableHead>
                        <TableHead className="text-right w-[100px]">验收后工时</TableHead>
                        <TableHead className="w-[200px]">描述</TableHead>
                        <TableHead className="text-center w-[100px]">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTimeEntries.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="whitespace-nowrap">{entry.year || new Date(entry.date).getFullYear()}</TableCell>
                          <TableCell className="whitespace-nowrap">第{entry.weekNumber || '-'}周</TableCell>
                          <TableCell className="font-medium">{entry.hospitalName}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="whitespace-nowrap">{entry.moduleName}</Badge>
                          </TableCell>
                          <TableCell>{entry.personName}</TableCell>
                          <TableCell className="text-right text-warning font-medium whitespace-nowrap">
                            {entry.isPostAcceptance ? "-" : `${entry.hours.toFixed(1)}h`}
                          </TableCell>
                          <TableCell className="text-right text-success font-medium whitespace-nowrap">
                            {entry.isPostAcceptance ? `${entry.hours.toFixed(1)}h` : "-"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {entry.description || "-"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleEditEntry(entry)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => handleDeleteEntry(entry)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Dialog */}
        <TimeEntryEditDialog
          open={!!editingEntry}
          onOpenChange={(open) => !open && setEditingEntry(null)}
          entry={editingEntry}
          onSave={handleSaveEntry}
        />

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!deleteConfirmEntry} onOpenChange={(open) => !open && setDeleteConfirmEntry(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>确认删除</AlertDialogTitle>
              <AlertDialogDescription>
                确定要删除这条工时记录吗？此操作不可撤销。
                {deleteConfirmEntry && (
                  <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                    <p><strong>日期：</strong>{deleteConfirmEntry.date}</p>
                    <p><strong>医院：</strong>{deleteConfirmEntry.hospitalName}</p>
                    <p><strong>模块：</strong>{deleteConfirmEntry.moduleName}</p>
                    <p><strong>工时：</strong>{deleteConfirmEntry.hours.toFixed(1)}小时</p>
                  </div>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDeleteEntry} className="bg-destructive hover:bg-destructive/90">
                删除
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}