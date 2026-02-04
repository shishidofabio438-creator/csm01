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
import { Layers, Plus, Pencil, Trash2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { moduleDefinitionApi } from "../services/adminApi";

interface ModuleDefinition {
  id: string;
  name: string;
  description?: string;
  sort_order: number;
  linkedProjectCount: number;
  created_at?: string;
}

export default function ModuleManagement() {
  // 模块列表（从数据库加载）
  const [modules, setModules] = useState<ModuleDefinition[]>([]);
  const [loading, setLoading] = useState(true);

  // 新增/编辑弹窗状态
  const [moduleDialog, setModuleDialog] = useState(false);
  const [moduleForm, setModuleForm] = useState({ name: "", description: "" });
  const [editingModule, setEditingModule] = useState<ModuleDefinition | null>(null);
  const [moduleNameError, setModuleNameError] = useState("");

  // 删除确认弹窗
  const [deleteModuleDialog, setDeleteModuleDialog] = useState(false);
  const [deletingModule, setDeletingModule] = useState<ModuleDefinition | null>(null);

  // 模块关联医院弹窗
  const [moduleHospitalsDialog, setModuleHospitalsDialog] = useState(false);
  const [selectedModule, setSelectedModule] = useState<ModuleDefinition | null>(null);
  const [selectedModuleHospitals, setSelectedModuleHospitals] = useState<{ id: string; name: string; region: string }[]>([]);

  // 从API加载模块列表
  useEffect(() => {
    loadModules();
  }, []);

  const loadModules = async () => {
    try {
      setLoading(true);
      const data = await moduleDefinitionApi.getAll();
      setModules(data);
    } catch (error) {
      toast.error("加载模块列表失败");
    } finally {
      setLoading(false);
    }
  };

  // 显示模块关联医院
  const handleShowModuleHospitals = async (module: ModuleDefinition) => {
    try {
      const hospitals = await moduleDefinitionApi.getHospitals(module.id);
      setSelectedModule(module);
      setSelectedModuleHospitals(hospitals);
      setModuleHospitalsDialog(true);
    } catch (error) {
      toast.error("加载关联医院失败");
    }
  };

  // 模块名称变更时检查去重
  const handleModuleNameChange = (name: string) => {
    setModuleForm({ ...moduleForm, name });
    const isDuplicate = editingModule
      ? modules.some(m => m.name === name && m.id !== editingModule.id)
      : modules.some(m => m.name === name);
    setModuleNameError(isDuplicate ? "该模块名称已存在" : "");
  };

  // 新增/编辑模块
  const handleSaveModule = async () => {
    if (!moduleForm.name) {
      toast.error("请输入模块名称");
      return;
    }
    if (moduleNameError) {
      toast.error(moduleNameError);
      return;
    }

    try {
      if (editingModule) {
        await moduleDefinitionApi.update(editingModule.id, {
          name: moduleForm.name,
          description: moduleForm.description || undefined,
        });
        toast.success(`模块 "${moduleForm.name}" 已更新`);
      } else {
        await moduleDefinitionApi.create({
          name: moduleForm.name,
          description: moduleForm.description || undefined,
        });
        toast.success(`模块 "${moduleForm.name}" 已添加`);
      }

      setModuleDialog(false);
      setModuleForm({ name: "", description: "" });
      setEditingModule(null);
      setModuleNameError("");
      loadModules();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "操作失败");
    }
  };

  // 打开删除模块确认
  const openDeleteModule = (module: ModuleDefinition) => {
    if (module.linkedProjectCount > 0) {
      toast.error(`模块 "${module.name}" 已关联 ${module.linkedProjectCount} 个项目，无法删除`);
      return;
    }
    setDeletingModule(module);
    setDeleteModuleDialog(true);
  };

  // 确认删除模块
  const handleDeleteModule = async () => {
    if (!deletingModule) return;

    try {
      await moduleDefinitionApi.delete(deletingModule.id);
      toast.success(`模块 "${deletingModule.name}" 已删除`);
      setDeleteModuleDialog(false);
      setDeletingModule(null);
      loadModules();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "删除失败");
      setDeleteModuleDialog(false);
      setDeletingModule(null);
    }
  };

  // 编辑模块
  const openEditModule = (module: ModuleDefinition) => {
    setEditingModule(module);
    setModuleForm({ name: module.name, description: module.description || "" });
    setModuleNameError("");
    setModuleDialog(true);
  };

  // 格式化日期
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("zh-CN");
  };

  return (
    <>
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            模块列表
            <Badge variant="secondary" className="ml-2">{modules.length}</Badge>
          </h3>
          <Dialog open={moduleDialog} onOpenChange={(open) => {
            setModuleDialog(open);
            if (!open) {
              setModuleForm({ name: "", description: "" });
              setEditingModule(null);
              setModuleNameError("");
            }
          }}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1">
                <Plus className="h-4 w-4" />
                新增模块
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingModule ? "编辑模块" : "新增模块"}</DialogTitle>
                <DialogDescription>
                  {editingModule ? "修改模块信息" : "添加新的功能模块"}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>模块名称 *</Label>
                  <Input
                    value={moduleForm.name}
                    onChange={(e) => handleModuleNameChange(e.target.value)}
                    placeholder="如：预问诊、分导诊"
                    className={cn(moduleNameError ? "border-destructive" : "")}
                  />
                  {moduleNameError && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-4 w-4" />
                      {moduleNameError}
                    </p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label>模块描述</Label>
                  <Input
                    value={moduleForm.description}
                    onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })}
                    placeholder="模块功能描述（可选）"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setModuleDialog(false)}>取消</Button>
                <Button onClick={handleSaveModule} disabled={!!moduleNameError}>
                  {editingModule ? "保存修改" : "确认添加"}
                </Button>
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
                <TableHead>模块名称</TableHead>
                <TableHead>描述</TableHead>
                <TableHead>关联项目数</TableHead>
                <TableHead>创建时间</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {modules.map((module) => (
                <TableRow key={module.id}>
                  <TableCell className="font-medium">{module.name}</TableCell>
                  <TableCell className="text-muted-foreground max-w-[200px] truncate" title={module.description || ""}>
                    {module.description || "-"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={module.linkedProjectCount > 0 ? "default" : "outline"}
                      className={cn(module.linkedProjectCount > 0 ? "cursor-pointer hover:bg-primary/80" : "")}
                      onClick={() => module.linkedProjectCount > 0 && handleShowModuleHospitals(module)}
                    >
                      {module.linkedProjectCount}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(module.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEditModule(module)}
                        title="编辑"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                          "h-8 w-8",
                          module.linkedProjectCount > 0
                            ? "text-muted-foreground cursor-not-allowed"
                            : "text-destructive hover:text-destructive"
                        )}
                        onClick={() => openDeleteModule(module)}
                        disabled={module.linkedProjectCount > 0}
                        title={module.linkedProjectCount > 0 ? "已关联项目，无法删除" : "删除模块"}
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
      </Card>

      {/* 模块关联医院弹窗 */}
      <Dialog open={moduleHospitalsDialog} onOpenChange={setModuleHospitalsDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>模块关联医院</DialogTitle>
            <DialogDescription>
              "{selectedModule?.name}" 模块已关联 {selectedModuleHospitals.length} 家医院
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[300px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>医院名称</TableHead>
                  <TableHead>区域</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selectedModuleHospitals.map((hospital) => (
                  <TableRow key={hospital.id}>
                    <TableCell className="font-medium">{hospital.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{hospital.region}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModuleHospitalsDialog(false)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除模块确认弹窗 */}
      <AlertDialog open={deleteModuleDialog} onOpenChange={setDeleteModuleDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除模块？</AlertDialogTitle>
            <AlertDialogDescription>
              您确定要删除模块 "{deletingModule?.name}" 吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingModule(null)}>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteModule} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
