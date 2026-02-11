import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Badge } from "@/components/ui/badge";
import { Activity, Plus, Trash2, AlertCircle, Pencil } from "lucide-react";
import { statusColorOptions } from "@/data/masterData";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiClient } from "@/services/api";

interface OperationStatusItem {
  id: string;
  value: string;
  label: string;
  color: string;
  color_key: string;
  is_system: boolean;
  sort_order: number;
  usageCount?: {
    hospitals: number;
    modules: number;
  };
}

export default function OperationStatus() {
  // 运营状态列表（从数据库加载）
  const [statuses, setStatuses] = useState<OperationStatusItem[]>([]);
  const [loading, setLoading] = useState(true);

  // 新增弹窗状态
  const [addDialog, setAddDialog] = useState(false);
  const [addForm, setAddForm] = useState({ label: "", colorKey: "primary" });
  const [addNameError, setAddNameError] = useState("");

  // 编辑弹窗状态
  const [editDialog, setEditDialog] = useState(false);
  const [editingStatus, setEditingStatus] = useState<OperationStatusItem | null>(null);
  const [editForm, setEditForm] = useState({ label: "", colorKey: "primary" });
  const [editNameError, setEditNameError] = useState("");

  // 删除确认弹窗
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [deletingStatus, setDeletingStatus] = useState<OperationStatusItem | null>(null);

  // 从API加载运营状态
  useEffect(() => {
    loadStatuses();
  }, []);

  const loadStatuses = async () => {
    try {
      setLoading(true);
      const data = await apiClient.getOperationStatuses();
      setStatuses(data);
    } catch (error) {
      toast.error("加载运营状态失败");
    } finally {
      setLoading(false);
    }
  };

  // 新增状态名称变更时检查去重
  const handleAddNameChange = (label: string) => {
    setAddForm({ ...addForm, label });
    const isDuplicate = statuses.some(s => s.label === label);
    setAddNameError(isDuplicate ? "该状态名称已存在" : "");
  };

  // 编辑状态名称变更时检查去重
  const handleEditNameChange = (label: string) => {
    setEditForm({ ...editForm, label });
    const isDuplicate = statuses.some(s => s.label === label && s.id !== editingStatus?.id);
    setEditNameError(isDuplicate ? "该状态名称已存在" : "");
  };

  // 新增运营状态
  const handleAddStatus = async () => {
    if (!addForm.label) {
      toast.error("请填写状态名称");
      return;
    }
    if (addNameError) {
      toast.error(addNameError);
      return;
    }

    try {
      const colorConfig = statusColorOptions.find(c => c.value === addForm.colorKey);
      await apiClient.createOperationStatus({
        label: addForm.label,
        color: colorConfig?.class || "bg-muted text-muted-foreground border-border",
        colorKey: addForm.colorKey,
      });

      toast.success(`运营状态 "${addForm.label}" 已添加`);
      setAddDialog(false);
      setAddForm({ label: "", colorKey: "primary" });
      setAddNameError("");
      loadStatuses();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "添加失败");
    }
  };

  // 打开编辑弹窗
  const openEditDialog = (status: OperationStatusItem) => {
    setEditingStatus(status);
    setEditForm({ label: status.label, colorKey: status.color_key });
    setEditNameError("");
    setEditDialog(true);
  };

  // 保存编辑
  const handleSaveEdit = async () => {
    if (!editingStatus) return;
    if (!editForm.label) {
      toast.error("请填写状态名称");
      return;
    }
    if (editNameError) {
      toast.error(editNameError);
      return;
    }

    try {
      const colorConfig = statusColorOptions.find(c => c.value === editForm.colorKey);
      await apiClient.updateOperationStatus(editingStatus.id, {
        label: editForm.label,
        color: colorConfig?.class || editingStatus.color,
        colorKey: editForm.colorKey,
      });

      toast.success(`运营状态 "${editForm.label}" 已更新`);
      setEditDialog(false);
      setEditingStatus(null);
      loadStatuses();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "更新失败");
    }
  };

  // 打开删除确认
  const openDeleteDialog = (status: OperationStatusItem) => {
    setDeletingStatus(status);
    setDeleteDialog(true);
  };

  // 确认删除
  const handleDeleteStatus = async () => {
    if (!deletingStatus) return;

    try {
      await apiClient.deleteOperationStatus(deletingStatus.id);
      toast.success(`运营状态 "${deletingStatus.label}" 已删除`);
      setDeleteDialog(false);
      setDeletingStatus(null);
      loadStatuses();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "删除失败");
      setDeleteDialog(false);
      setDeletingStatus(null);
    }
  };

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          运营状态列表
          <Badge variant="secondary" className="ml-2">{statuses.length}</Badge>
        </h3>
        <Dialog open={addDialog} onOpenChange={(open) => {
          setAddDialog(open);
          if (!open) {
            setAddForm({ label: "", colorKey: "primary" });
            setAddNameError("");
          }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1">
              <Plus className="h-4 w-4" />
              新增状态
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>新增运营状态</DialogTitle>
              <DialogDescription>添加自定义运营状态</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>状态名称 *</Label>
                <Input
                  value={addForm.label}
                  onChange={(e) => handleAddNameChange(e.target.value)}
                  placeholder="如：测试中、待上线"
                  className={cn(addNameError ? "border-destructive" : "")}
                />
                {addNameError && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {addNameError}
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label>标识颜色 *</Label>
                <Select
                  value={addForm.colorKey}
                  onValueChange={(value) => setAddForm({ ...addForm, colorKey: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择颜色" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusColorOptions.map((color) => (
                      <SelectItem key={color.value} value={color.value}>
                        <div className="flex items-center gap-2">
                          <div className={cn("w-4 h-4 rounded-full", color.class.split(" ")[0])} />
                          {color.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {addForm.label && (
                <div className="grid gap-2">
                  <Label>样式预览</Label>
                  <Badge
                    variant="outline"
                    className={cn(
                      "w-fit px-3 py-1",
                      statusColorOptions.find(c => c.value === addForm.colorKey)?.class
                    )}
                  >
                    {addForm.label}
                  </Badge>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddDialog(false)}>取消</Button>
              <Button onClick={handleAddStatus} disabled={!!addNameError}>确认添加</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="text-center py-8 text-muted-foreground">加载中...</div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>状态名称</TableHead>
              <TableHead>样式预览</TableHead>
              <TableHead>类型</TableHead>
              <TableHead>使用数量</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {statuses.map((status) => (
              <TableRow key={status.id}>
                <TableCell className="font-medium">{status.label}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn("px-3 py-1", status.color)}>
                    {status.label}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={status.is_system ? "secondary" : "outline"}>
                    {status.is_system ? "系统预置" : "自定义"}
                  </Badge>
                </TableCell>
                <TableCell>
                  {status.usageCount ? (
                    <div className="text-sm">
                      <div>{status.usageCount.hospitals} 个医院</div>
                      <div className="text-muted-foreground">{status.usageCount.modules} 个模块</div>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">0 个医院</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEditDialog(status)}
                      title="修改"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {status.is_system ? (
                      <span className="text-muted-foreground text-sm w-8 text-center">-</span>
                    ) : (status.usageCount && (status.usageCount.hospitals > 0 || status.usageCount.modules > 0)) ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground cursor-not-allowed"
                        disabled
                        title={`有 ${status.usageCount.hospitals} 个医院的 ${status.usageCount.modules} 个模块使用中，无法删除`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => openDeleteDialog(status)}
                        title="删除"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* 编辑弹窗 */}
      <Dialog open={editDialog} onOpenChange={(open) => {
        setEditDialog(open);
        if (!open) {
          setEditingStatus(null);
          setEditForm({ label: "", colorKey: "primary" });
          setEditNameError("");
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>修改运营状态</DialogTitle>
            <DialogDescription>修改状态名称和颜色</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>状态名称 *</Label>
              <Input
                value={editForm.label}
                onChange={(e) => handleEditNameChange(e.target.value)}
                placeholder="状态名称"
                className={cn(editNameError ? "border-destructive" : "")}
              />
              {editNameError && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  {editNameError}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label>标识颜色 *</Label>
              <Select
                value={editForm.colorKey}
                onValueChange={(value) => setEditForm({ ...editForm, colorKey: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择颜色" />
                </SelectTrigger>
                <SelectContent>
                  {statusColorOptions.map((color) => (
                    <SelectItem key={color.value} value={color.value}>
                      <div className="flex items-center gap-2">
                        <div className={cn("w-4 h-4 rounded-full", color.class.split(" ")[0])} />
                        {color.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {editForm.label && (
              <div className="grid gap-2">
                <Label>样式预览</Label>
                <Badge
                  variant="outline"
                  className={cn(
                    "w-fit px-3 py-1",
                    statusColorOptions.find(c => c.value === editForm.colorKey)?.class
                  )}
                >
                  {editForm.label}
                </Badge>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog(false)}>取消</Button>
            <Button onClick={handleSaveEdit} disabled={!!editNameError}>保存修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认弹窗 */}
      <AlertDialog open={deleteDialog} onOpenChange={setDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除运营状态 "{deletingStatus?.label}" 吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingStatus(null)}>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteStatus}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
