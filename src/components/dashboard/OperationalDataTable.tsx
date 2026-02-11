import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Download, 
  Pencil, 
  Trash2, 
  Plus, 
  Search,
  Building2,
  Layers,
  Calendar,
  BarChart3,
  TrendingUp,
  Upload,
  FileText
} from "lucide-react";
import { OperationalRecord, TimeDimension, useOperationalData } from "@/hooks/useOperationalData";
import { moduleTypes } from "@/data/mockData";
import { useHospitals } from "@/hooks/useDataService";
import { exportToExcel, type ExportColumn } from "@/lib/exportExcel";
import { toast } from "@/hooks/use-toast";
import { ExcelImportDialog } from "./ExcelImportDialog";
import { ReportGenerator } from "./ReportGenerator";

interface OperationalDataTableProps {
  onTrendDataChange?: (moduleName: string, dimension: TimeDimension) => void;
}

export function OperationalDataTable({ onTrendDataChange }: OperationalDataTableProps) {
  const { records, addRecord, addRecords, updateRecord, deleteRecord, getModuleStats, getHospitalStats, getAggregatedData } = useOperationalData();
  const { data: hospitalsData } = useHospitals();
  const hospitals = Array.isArray(hospitalsData) ? hospitalsData : [];
  
  const [viewDimension, setViewDimension] = useState<"hospital" | "module" | "detail">("detail");
  const [timeDimension, setTimeDimension] = useState<TimeDimension>("week");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [selectedHospital, setSelectedHospital] = useState<string>("all");
  
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<OperationalRecord | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<OperationalRecord | null>(null);
  
  // 新增状态
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    hospitalId: "",
    moduleName: "",
    usageCount: 0,
    activeUsers: 0,
    completionRate: 0,
    satisfactionRate: 0,
  });

  // 筛选数据
  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const matchSearch = r.hospitalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         r.moduleName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchModule = selectedModule === "all" || r.moduleName === selectedModule;
      const matchHospital = selectedHospital === "all" || r.hospitalId === selectedHospital;
      return matchSearch && matchModule && matchHospital;
    });
  }, [records, searchQuery, selectedModule, selectedHospital]);

  // 模块统计
  const moduleStats = useMemo(() => getModuleStats(timeDimension), [records, timeDimension]);
  
  // 医院统计
  const hospitalStats = useMemo(() => getHospitalStats(), [records]);
  
  // 时间聚合数据
  const aggregatedData = useMemo(() => getAggregatedData(timeDimension), [records, timeDimension]);

  const handleEdit = (record: OperationalRecord) => {
    setEditingRecord(record);
    setFormData({
      hospitalId: record.hospitalId,
      moduleName: record.moduleName,
      usageCount: record.usageCount,
      activeUsers: record.activeUsers,
      completionRate: record.completionRate,
      satisfactionRate: record.satisfactionRate,
    });
    setEditDialogOpen(true);
  };

  const handleSave = () => {
    if (editingRecord) {
      updateRecord(editingRecord.id, {
        usageCount: formData.usageCount,
        activeUsers: formData.activeUsers,
        completionRate: formData.completionRate,
        satisfactionRate: formData.satisfactionRate,
      });
      toast({ title: "保存成功", description: "运营数据已更新" });
    } else {
      const hospital = hospitals.find(p => p.id === formData.hospitalId);
      if (hospital) {
        const now = new Date();
        addRecord({
          hospitalId: formData.hospitalId,
          hospitalName: hospital.hospitalName,
          moduleName: formData.moduleName,
          year: now.getFullYear(),
          month: now.getMonth() + 1,
          week: Math.ceil((now.getDate() + new Date(now.getFullYear(), now.getMonth(), 1).getDay()) / 7),
          quarter: Math.ceil((now.getMonth() + 1) / 3),
          usageCount: formData.usageCount,
          activeUsers: formData.activeUsers,
          completionRate: formData.completionRate,
          satisfactionRate: formData.satisfactionRate,
        });
        toast({ title: "添加成功", description: "新运营数据已录入" });
      }
    }
    setEditDialogOpen(false);
    setEditingRecord(null);
  };

  const handleDelete = () => {
    if (deleteConfirm) {
      deleteRecord(deleteConfirm.id);
      toast({ title: "删除成功", description: "运营数据已删除" });
      setDeleteConfirm(null);
    }
  };

  const handleExport = () => {
    const columns: ExportColumn[] = [
      { key: "hospitalName", header: "医院" },
      { key: "moduleName", header: "模块" },
      { key: "year", header: "年份" },
      { key: "month", header: "月份" },
      { key: "week", header: "周" },
      { key: "usageCount", header: "使用量" },
      { key: "activeUsers", header: "活跃用户" },
      { key: "completionRate", header: "完成率(%)" },
      { key: "satisfactionRate", header: "满意度(%)" },
    ];
    exportToExcel(filteredRecords, columns, `运营数据_${new Date().toISOString().split("T")[0]}`);
    toast({ title: "导出成功", description: `已导出 ${filteredRecords.length} 条记录` });
  };

  const handleAddNew = () => {
    setEditingRecord(null);
    setFormData({
      hospitalId: "",
      moduleName: "",
      usageCount: 0,
      activeUsers: 0,
      completionRate: 0,
      satisfactionRate: 0,
    });
    setEditDialogOpen(true);
  };

  const handleBatchImport = (importedRecords: Omit<OperationalRecord, "id" | "createdAt" | "updatedAt">[]) => {
    addRecords(importedRecords);
  };

  return (
    <div className="space-y-4">
      {/* 业务模块运营趋势 */}
      <Card className="p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">业务模块运营趋势</h3>
            <Badge variant="outline" className="text-xs">
              {moduleTypes.length}个模块
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-3">
            {moduleTypes.map((moduleName) => {
              const stats = moduleStats.find(s => s.moduleName === moduleName);
              return (
                <div
                  key={moduleName}
                  className="group relative p-3 rounded-lg border bg-card hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer"
                  onClick={() => onTrendDataChange?.(moduleName, timeDimension)}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium text-muted-foreground truncate" title={moduleName}>
                        {moduleName}
                      </span>
                      <TrendingUp className="h-3 w-3 text-muted-foreground flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-lg font-bold leading-none">
                        {(stats?.totalUsage || 0).toLocaleString()}
                      </p>
                      <p className="text-[10px] text-muted-foreground leading-tight">
                        {stats?.avgCompletionRate || 0}% · {stats?.recordCount || 0}家
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* 筛选和操作栏 */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-2 flex-1">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索医院或模块..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-xs"
            />
          </div>
          
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={timeDimension} onValueChange={(v) => setTimeDimension(v as TimeDimension)}>
              <SelectTrigger className="w-[100px]">
                <Calendar className="h-4 w-4 mr-1" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">周</SelectItem>
                <SelectItem value="month">月</SelectItem>
                <SelectItem value="quarter">季度</SelectItem>
                <SelectItem value="year">年</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={selectedModule} onValueChange={setSelectedModule}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="模块" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部模块</SelectItem>
                {moduleTypes.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedHospital} onValueChange={setSelectedHospital}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="医院" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部医院</SelectItem>
                {hospitals.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.hospitalName}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button variant="outline" size="sm" onClick={() => setImportDialogOpen(true)} className="gap-1">
              <Upload className="h-4 w-4" />
              导入
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport} className="gap-1">
              <Download className="h-4 w-4" />
              导出
            </Button>
            <Button variant="outline" size="sm" onClick={() => setReportDialogOpen(true)} className="gap-1">
              <FileText className="h-4 w-4" />
              报表
            </Button>
            <Button size="sm" onClick={handleAddNew} className="gap-1">
              <Plus className="h-4 w-4" />
              新增
            </Button>
          </div>
        </div>
      </Card>

      {/* 数据视图切换 */}
      <Tabs value={viewDimension} onValueChange={(v) => setViewDimension(v as "hospital" | "module" | "detail")}>
        <TabsList>
          <TabsTrigger value="detail" className="gap-1">
            <BarChart3 className="h-4 w-4" />
            明细数据
          </TabsTrigger>
          <TabsTrigger value="hospital" className="gap-1">
            <Building2 className="h-4 w-4" />
            医院维度
          </TabsTrigger>
          <TabsTrigger value="module" className="gap-1">
            <Layers className="h-4 w-4" />
            模块维度
          </TabsTrigger>
        </TabsList>

        <TabsContent value="detail">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>运营数据明细 ({filteredRecords.length} 条)</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>医院</TableHead>
                    <TableHead>模块</TableHead>
                    <TableHead>周期</TableHead>
                    <TableHead className="text-right">使用量</TableHead>
                    <TableHead className="text-right">活跃用户</TableHead>
                    <TableHead className="text-right">完成率</TableHead>
                    <TableHead className="text-right">满意度</TableHead>
                    <TableHead className="text-center">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.slice(0, 20).map((record) => (
                    <TableRow key={record.id}>
                      <TableCell className="font-medium">{record.hospitalName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{record.moduleName}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {record.year}年第{record.week}周
                      </TableCell>
                      <TableCell className="text-right font-medium">{record.usageCount.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{record.activeUsers.toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <span className={record.completionRate >= 70 ? "text-success" : record.completionRate >= 50 ? "text-warning" : "text-destructive"}>
                          {record.completionRate}%
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={record.satisfactionRate >= 80 ? "text-success" : record.satisfactionRate >= 60 ? "text-warning" : "text-destructive"}>
                          {record.satisfactionRate}%
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(record)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteConfirm(record)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredRecords.length > 20 && (
                <p className="text-center text-sm text-muted-foreground mt-4">
                  显示前20条，共{filteredRecords.length}条记录
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hospital">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">医院维度统计</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>医院</TableHead>
                    <TableHead className="text-right">运营模块数</TableHead>
                    <TableHead className="text-right">总使用量</TableHead>
                    <TableHead className="text-right">平均完成率</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {hospitalStats.map((stat) => (
                    <TableRow key={stat.hospitalId}>
                      <TableCell className="font-medium">{stat.hospitalName}</TableCell>
                      <TableCell className="text-right">{stat.moduleCount}</TableCell>
                      <TableCell className="text-right font-medium">{stat.totalUsage.toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <span className={stat.avgCompletionRate >= 70 ? "text-success" : "text-warning"}>
                          {stat.avgCompletionRate}%
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="module">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">模块维度统计</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>模块</TableHead>
                    <TableHead className="text-right">总使用量</TableHead>
                    <TableHead className="text-right">平均完成率</TableHead>
                    <TableHead className="text-right">数据条数</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {moduleStats.map((stat) => (
                    <TableRow key={stat.moduleName}>
                      <TableCell>
                        <Badge variant="outline">{stat.moduleName}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">{stat.totalUsage.toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <span className={stat.avgCompletionRate >= 70 ? "text-success" : "text-warning"}>
                          {stat.avgCompletionRate}%
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">{stat.recordCount}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 编辑对话框 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRecord ? "编辑运营数据" : "新增运营数据"}</DialogTitle>
            <DialogDescription>
              {editingRecord 
                ? `修改 ${editingRecord.hospitalName} - ${editingRecord.moduleName} 的运营数据`
                : "录入新的运营数据记录"
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {!editingRecord && (
              <>
                <div className="space-y-2">
                  <Label>医院</Label>
                  <Select value={formData.hospitalId} onValueChange={(v) => setFormData({ ...formData, hospitalId: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择医院" />
                    </SelectTrigger>
                    <SelectContent>
                      {hospitals.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.hospitalName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>模块</Label>
                  <Select value={formData.moduleName} onValueChange={(v) => setFormData({ ...formData, moduleName: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择模块" />
                    </SelectTrigger>
                    <SelectContent>
                      {moduleTypes.map((m) => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>使用量</Label>
                <Input
                  type="number"
                  min="0"
                  value={formData.usageCount}
                  onChange={(e) => setFormData({ ...formData, usageCount: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>活跃用户</Label>
                <Input
                  type="number"
                  min="0"
                  value={formData.activeUsers}
                  onChange={(e) => setFormData({ ...formData, activeUsers: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>完成率 (%)</Label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.completionRate}
                  onChange={(e) => setFormData({ ...formData, completionRate: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>满意度 (%)</Label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.satisfactionRate}
                  onChange={(e) => setFormData({ ...formData, satisfactionRate: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认 */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={(open) => !open && setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条运营数据吗？此操作不可撤销。
              {deleteConfirm && (
                <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                  <p><strong>医院：</strong>{deleteConfirm.hospitalName}</p>
                  <p><strong>模块：</strong>{deleteConfirm.moduleName}</p>
                  <p><strong>周期：</strong>{deleteConfirm.year}年第{deleteConfirm.week}周</p>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 批量导入对话框 */}
      <ExcelImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImport={handleBatchImport}
      />

      {/* 报表生成对话框 */}
      <ReportGenerator
        open={reportDialogOpen}
        onOpenChange={setReportDialogOpen}
        records={records}
      />
    </div>
  );
}
