import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Clock, CheckCircle, AlertCircle, Plus, Calendar, Edit } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { apiClient } from "@/services/api";

interface ModuleWithAcceptance {
  id: string;
  name: string;
  acceptanceStatus: "accepted" | "pending" | "not_started";
}

interface TimeEntryFormProps {
  modules: ModuleWithAcceptance[];
  hospitalId: string;
  hospitalName: string;
  onSubmit?: (data: {
    moduleId: string;
    moduleName: string;
    hours: number;
    isPostAcceptance: boolean;
    description: string;
    date: string;
  }) => void;
  onModuleUpdate?: () => void;
}

export function TimeEntryForm({ modules, hospitalId, hospitalName, onSubmit, onModuleUpdate }: TimeEntryFormProps) {
  const [selectedModuleId, setSelectedModuleId] = useState<string>("");
  const [hours, setHours] = useState<string>("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [isUpdatingAcceptance, setIsUpdatingAcceptance] = useState(false);
  const [quickEditModuleId, setQuickEditModuleId] = useState<string>("");

  const selectedModule = modules.find(m => m.id === selectedModuleId);
  const isAccepted = selectedModule?.acceptanceStatus === "accepted";
  const quickEditModule = modules.find(m => m.id === quickEditModuleId);

  const handleUpdateAcceptanceStatus = async (moduleId: string, newStatus: "accepted" | "pending" | "not_started") => {
    const module = modules.find(m => m.id === moduleId);
    if (!module) return;

    try {
      setIsUpdatingAcceptance(true);
      await apiClient.updateModule(moduleId, { acceptance_status: newStatus });

      const statusLabels = {
        accepted: "已验收",
        pending: "待验收",
        not_started: "未开始"
      };

      toast.success(`已将 ${module.name} 的验收状态更新为：${statusLabels[newStatus]}`);
      onModuleUpdate?.();
    } catch (error) {
      console.error("Failed to update acceptance status:", error);
      toast.error("更新验收状态失败");
    } finally {
      setIsUpdatingAcceptance(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedModuleId || !hours || parseFloat(hours) <= 0) {
      toast.error("请填写完整信息");
      return;
    }

    const moduleName = selectedModule?.name || "";

    try {
      await onSubmit?.({
        moduleId: selectedModuleId,
        moduleName,
        hours: parseFloat(hours),
        isPostAcceptance: isAccepted,
        description,
        date,
      });

      // 只有在成功后才重置表单
      setSelectedModuleId("");
      setHours("");
      setDescription("");
    } catch (error) {
      // 错误已经在handleSubmitTimeEntry中处理了
      console.error('Failed to submit time entry:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* 快捷修改验收状态 */}
      <Card className="p-4 bg-primary/5 border-primary/20">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Edit className="h-4 w-4 text-primary" />
            <span className="font-medium text-sm">快捷修改验收状态</span>
          </div>
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <Select value={quickEditModuleId} onValueChange={setQuickEditModuleId}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="选择要修改的模块..." />
              </SelectTrigger>
              <SelectContent>
                {modules.map((module) => (
                  <SelectItem key={module.id} value={module.id}>
                    <div className="flex items-center gap-2">
                      <span>{module.name}</span>
                      {module.acceptanceStatus === "accepted" ? (
                        <Badge variant="outline" className="text-xs bg-success/10 text-success border-success/30">
                          已验收
                        </Badge>
                      ) : module.acceptanceStatus === "pending" ? (
                        <Badge variant="outline" className="text-xs bg-warning/10 text-warning border-warning/30">
                          待验收
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs bg-muted text-muted-foreground border-border">
                          未开始
                        </Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {quickEditModule && (
              <Select
                value={quickEditModule.acceptanceStatus}
                onValueChange={(value) => handleUpdateAcceptanceStatus(quickEditModuleId, value as any)}
                disabled={isUpdatingAcceptance}
              >
                <SelectTrigger className={cn(
                  "w-[120px] border-2",
                  quickEditModule.acceptanceStatus === "accepted"
                    ? "border-success/50 text-success bg-success/5"
                    : quickEditModule.acceptanceStatus === "pending"
                    ? "border-warning/50 text-warning bg-warning/5"
                    : "border-muted-foreground/50 text-muted-foreground bg-muted/5"
                )}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not_started" className="text-sm">未开始</SelectItem>
                  <SelectItem value="pending" className="text-sm">待验收</SelectItem>
                  <SelectItem value="accepted" className="text-sm">已验收</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </Card>

      {/* 工时录入表单 */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>日期</Label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>选择模块</Label>
          <Select value={selectedModuleId} onValueChange={setSelectedModuleId}>
            <SelectTrigger>
              <SelectValue placeholder="选择模块..." />
            </SelectTrigger>
            <SelectContent>
              {modules.map((module) => (
                <SelectItem key={module.id} value={module.id}>
                  <div className="flex items-center gap-2">
                    <span>{module.name}</span>
                    {module.acceptanceStatus === "accepted" ? (
                      <Badge variant="outline" className="text-xs bg-success/10 text-success border-success/30">
                        已验收
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs bg-warning/10 text-warning border-warning/30">
                        未验收
                      </Badge>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>工时（小时）</Label>
          <Input
            type="number"
            min="0"
            step="0.5"
            placeholder="输入工时..."
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>工时类型</Label>
          <div className={cn(
            "h-10 px-3 rounded-md border flex items-center gap-2 text-sm",
            selectedModuleId
              ? isAccepted
                ? "bg-success/10 border-success/30 text-success"
                : "bg-warning/10 border-warning/30 text-warning"
              : "bg-muted border-border text-muted-foreground"
          )}>
            {selectedModuleId ? (
              <>
                {isAccepted ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <span>{isAccepted ? "验收后工时" : "验收前工时"}</span>
              </>
            ) : (
              <span>请先选择模块</span>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>工作描述</Label>
        <Textarea
          placeholder="描述本次工作内容..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </div>

      <Button onClick={handleSubmit} className="w-full gap-2">
        <Plus className="h-4 w-4" />
        录入工时
      </Button>

      {/* 工时类型说明 */}
      <Card className="p-4 bg-blue-50 border-blue-200">
        <h4 className="font-medium text-sm mb-3 flex items-center gap-2 text-blue-900">
          <Clock className="h-4 w-4 text-blue-600" />
          工时录入逻辑说明
        </h4>
        <div className="text-sm space-y-3">
          <div className="p-3 bg-white rounded-md border border-blue-100">
            <p className="font-medium text-blue-900 mb-2">自动分类规则：</p>
            <ul className="space-y-2 text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold mt-0.5">•</span>
                <span>当模块验收状态为<strong className="text-success">「已验收」</strong>时，录入的工时自动归类为<strong className="text-success">「验收后工时」</strong></span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold mt-0.5">•</span>
                <span>当模块验收状态为<strong className="text-warning">「待验收」</strong>或<strong className="text-muted-foreground">「未开始」</strong>时，录入的工时自动归类为<strong className="text-warning">「验收前工时」</strong></span>
              </li>
            </ul>
          </div>

          <div className="p-3 bg-white rounded-md border border-blue-100">
            <p className="font-medium text-blue-900 mb-2">工时类型定义：</p>
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle className="h-3.5 w-3.5 text-success flex-shrink-0" />
                <span><strong className="text-success">验收后工时</strong>：模块已验收后投入的维护、优化、升级等工时</span>
              </p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <AlertCircle className="h-3.5 w-3.5 text-warning flex-shrink-0" />
                <span><strong className="text-warning">验收前工时</strong>：模块验收前投入的实施、调试、测试等工时</span>
              </p>
            </div>
          </div>

          <div className="p-2 bg-amber-50 rounded-md border border-amber-200">
            <p className="text-xs text-amber-800 flex items-start gap-2">
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
              <span><strong>重要提示：</strong>工时类型由模块的当前验收状态决定。如需修改验收状态，请使用上方的「快捷修改验收状态」功能。</span>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
