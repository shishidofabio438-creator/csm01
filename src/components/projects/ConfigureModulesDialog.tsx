import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Loader2, Layers, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiClient } from "@/services/api";

interface Module {
  id: string;
  name: string;
  status: string;
}

interface ModuleDefinition {
  id: string;
  name: string;
  description?: string;
}

interface ConfigureModulesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hospitalId: string;
  hospitalName: string;
  currentModules: Module[];
  onModulesUpdated: () => void;
}

export function ConfigureModulesDialog({
  open,
  onOpenChange,
  hospitalId,
  hospitalName,
  currentModules,
  onModulesUpdated,
}: ConfigureModulesDialogProps) {
  const [moduleDefinitions, setModuleDefinitions] = useState<ModuleDefinition[]>([]);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const prevOpenRef = useRef(false);

  // 加载模块定义列表和初始化选中模块
  useEffect(() => {
    // 只在对话框从关闭变为打开时初始化
    if (open && !prevOpenRef.current) {
      loadModuleDefinitions();
      // 初始化已选中的模块
      setSelectedModules(currentModules.map(m => m.name));
    }
    prevOpenRef.current = open;
  }, [open]);

  const loadModuleDefinitions = async () => {
    try {
      setLoading(true);
      const data = await apiClient.getModuleDefinitions();
      setModuleDefinitions(data || []);
    } catch (error) {
      console.error("Failed to load module definitions:", error);
      toast.error("加载模块列表失败");
    } finally {
      setLoading(false);
    }
  };

  // 切换模块选择
  const handleToggleModule = (moduleName: string) => {
    setSelectedModules(prev => {
      if (prev.includes(moduleName)) {
        return prev.filter(m => m !== moduleName);
      } else {
        return [...prev, moduleName];
      }
    });
  };

  // 保存模块配置
  const handleSave = async () => {
    console.log('=== handleSave started ===');

    // 防止重复提交
    if (saving) {
      console.log('Already saving, ignoring duplicate click');
      return;
    }

    try {
      setSaving(true);

      // 找出需要添加的模块（在selectedModules中但不在currentModules中）
      const currentModuleNames = currentModules.map(m => m.name);
      const modulesToAdd = selectedModules.filter(name => !currentModuleNames.includes(name));

      // 找出需要删除的模块（在currentModules中但不在selectedModules中）
      const modulesToRemove = currentModules.filter(m => !selectedModules.includes(m.name));

      console.log('Modules to add:', modulesToAdd);
      console.log('Modules to remove:', modulesToRemove);

      // 添加新模块
      for (const moduleName of modulesToAdd) {
        await apiClient.createModule({
          hospital_id: hospitalId,
          name: moduleName,
          status: "期初排查",
          start_date: new Date().toISOString(),
        });
      }

      // 删除移除的模块
      for (const module of modulesToRemove) {
        console.log('Deleting module:', module.id, module.name);
        try {
          await apiClient.deleteModule(module.id);
          console.log('Successfully deleted module:', module.name);
        } catch (deleteError: any) {
          console.error('Failed to delete module:', module.name, deleteError);
          console.error('Error response:', deleteError.response?.data);
          throw deleteError; // 重新抛出错误以便外层 catch 捕获
        }
      }

      if (modulesToAdd.length > 0 || modulesToRemove.length > 0) {
        toast.success(`模块配置已更新`, { duration: 2000 });
        // 标记需要刷新
        onModulesUpdated();
      } else {
        toast.info("没有变更需要保存", { duration: 1500 });
      }

      console.log('Save completed, closing dialog');
      // 保存成功后关闭对话框
      onOpenChange(false);
    } catch (error: any) {
      console.error("Failed to update modules:", error);
      toast.error(error.response?.data?.error || "更新模块配置失败");
    } finally {
      setSaving(false);
    }
  };

  // 获取模块当前状态
  const getModuleStatus = (moduleName: string) => {
    const module = currentModules.find(m => m.name === moduleName);
    return module?.status;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            配置业务模块
          </DialogTitle>
          <DialogDescription>
            为 "{hospitalName}" 配置需要运营的业务模块
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">加载中...</span>
            </div>
          ) : moduleDefinitions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>暂无可用模块</p>
              <p className="text-sm mt-1">请先在"数据维护 - 模块管理"中添加模块</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {moduleDefinitions.map((module) => {
                const isSelected = selectedModules.includes(module.name);
                const currentStatus = getModuleStatus(module.name);

                return (
                  <div
                    key={module.id}
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/50"
                    )}
                    onClick={() => handleToggleModule(module.name)}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => handleToggleModule(module.name)}
                      />
                      <div>
                        <p className="font-medium text-sm">{module.name}</p>
                        {module.description && (
                          <p className="text-xs text-muted-foreground">{module.description}</p>
                        )}
                      </div>
                    </div>
                    {currentStatus && (
                      <Badge variant="outline" className="text-xs">
                        {currentStatus}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-sm text-muted-foreground border-t pt-4">
          <span>已选择 {selectedModules.length} 个模块</span>
          <span>当前已配置 {currentModules.length} 个模块</span>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            保存配置
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
