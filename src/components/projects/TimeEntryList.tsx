import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Clock, Edit, Trash2, RefreshCw, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiClient } from "@/services/api";
import { toast } from "sonner";
import { TimeEntryEditDialog } from "@/components/time/TimeEntryEditDialog";
import { TimeEntry } from "@/data/timeData";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

interface TimeEntryListProps {
  hospitalId: string;
  refreshTrigger?: number;
  onUpdate?: () => void;
}

export function TimeEntryList({ hospitalId, refreshTrigger, onUpdate }: TimeEntryListProps) {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<TimeEntry | null>(null);

  useEffect(() => {
    loadEntries();
  }, [hospitalId, refreshTrigger]);

  const loadEntries = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getTimeStatistics({ hospital_id: hospitalId });

      if (response && response.data && Array.isArray(response.data)) {
        // 转换并按日期排序（最新的在前）
        const timeEntries: TimeEntry[] = response.data
          .map((item: any) => ({
            id: item.id,
            hospitalId: item.hospital_id,
            hospitalName: item.hospital_name || "未知医院",
            moduleId: item.module_id,
            moduleName: item.module_name || "未知模块",
            hours: typeof item.time_spent_hours === 'number'
              ? item.time_spent_hours
              : parseFloat(item.time_spent_hours) || 0,
            isPostAcceptance: item.is_post_acceptance || false,
            description: item.description || "",
            date: item.created_at ? item.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
            personName: item.created_by_name || "未知",
            year: item.year,
            weekNumber: item.week_number,
          }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        setEntries(timeEntries);
      }
    } catch (error) {
      console.error('Failed to load time entries:', error);
      toast.error('加载工时记录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (entry: TimeEntry) => {
    setEditingEntry(entry);
  };

  const handleSaveEdit = async (id: string, updates: Partial<TimeEntry>) => {
    try {
      const entry = entries.find(e => e.id === id);
      if (!entry) return;

      // 计算新日期的年份和周数
      const newDate = updates.date ? new Date(updates.date) : new Date(entry.date);
      const firstDayOfYear = new Date(newDate.getFullYear(), 0, 1);
      const pastDaysOfYear = (newDate.getTime() - firstDayOfYear.getTime()) / 86400000;
      const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);

      await apiClient.createTimeStatistics({
        hospital_id: entry.hospitalId,
        module_id: entry.moduleId,
        year: newDate.getFullYear(),
        week_number: weekNumber,
        time_spent_hours: updates.hours ?? entry.hours,
        is_post_acceptance: entry.isPostAcceptance,
        description: updates.description ?? entry.description,
      });

      toast.success('工时记录已更新');
      loadEntries();
      onUpdate?.();
    } catch (error) {
      console.error('Failed to update time entry:', error);
      toast.error('更新工时记录失败');
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;

    try {
      await apiClient.deleteTimeStatistics(deleteDialog.id);
      toast.success('工时记录已删除');
      setDeleteDialog(null);
      loadEntries();
      onUpdate?.();
    } catch (error) {
      console.error('Failed to delete time entry:', error);
      toast.error('删除工时记录失败');
    }
  };

  if (loading) {
    return (
      <Card className="p-5">
        <div className="text-center text-muted-foreground py-4">加载中...</div>
      </Card>
    );
  }

  if (entries.length === 0) {
    return (
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">工时记录明细</h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadEntries}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            刷新
          </Button>
        </div>
        <div className="text-center text-muted-foreground py-8">
          暂无工时记录
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">工时记录明细</h3>
            <Badge variant="outline" className="ml-2">
              共 {entries.length} 条
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadEntries}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            刷新
          </Button>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">日期</TableHead>
                <TableHead className="font-semibold">模块</TableHead>
                <TableHead className="font-semibold">类型</TableHead>
                <TableHead className="text-right font-semibold">工时</TableHead>
                <TableHead className="font-semibold">描述</TableHead>
                <TableHead className="text-center font-semibold">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium">
                    {format(new Date(entry.date), "yyyy-MM-dd")}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {entry.moduleName}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-xs",
                        entry.isPostAcceptance
                          ? "bg-success/10 text-success border-success/30"
                          : "bg-warning/10 text-warning border-warning/30"
                      )}
                    >
                      {entry.isPostAcceptance ? (
                        <CheckCircle className="h-3 w-3 mr-1" />
                      ) : (
                        <AlertCircle className="h-3 w-3 mr-1" />
                      )}
                      {entry.isPostAcceptance ? "验收后" : "验收前"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    {entry.hours.toFixed(1)}h
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground">
                    {entry.description || "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(entry)}
                        className="h-8 w-8 p-0"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteDialog(entry)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="mt-4 p-3 bg-muted/30 rounded-lg">
          <p className="text-xs text-muted-foreground flex items-center gap-2">
            <AlertCircle className="h-3.5 w-3.5" />
            工时记录按日期倒序排列，最新的记录在最前面
          </p>
        </div>
      </Card>

      {/* 编辑对话框 */}
      <TimeEntryEditDialog
        open={!!editingEntry}
        onOpenChange={(open) => !open && setEditingEntry(null)}
        entry={editingEntry}
        onSave={handleSaveEdit}
      />

      {/* 删除确认对话框 */}
      <AlertDialog open={!!deleteDialog} onOpenChange={(open) => !open && setDeleteDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除工时记录</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条工时记录吗？此操作不可撤销。
              {deleteDialog && (
                <div className="mt-2 p-3 bg-muted rounded-lg text-sm">
                  <p><strong>日期：</strong>{format(new Date(deleteDialog.date), "yyyy-MM-dd")}</p>
                  <p><strong>模块：</strong>{deleteDialog.moduleName}</p>
                  <p><strong>工时：</strong>{deleteDialog.hours.toFixed(1)}小时</p>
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
    </>
  );
}
