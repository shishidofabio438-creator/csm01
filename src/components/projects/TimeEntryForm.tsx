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
import { Clock, CheckCircle, AlertCircle, Plus, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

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
}

export function TimeEntryForm({ modules, hospitalId, hospitalName, onSubmit }: TimeEntryFormProps) {
  const [selectedModuleId, setSelectedModuleId] = useState<string>("");
  const [hours, setHours] = useState<string>("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const selectedModule = modules.find(m => m.id === selectedModuleId);
  const isAccepted = selectedModule?.acceptanceStatus === "accepted";

  const handleSubmit = () => {
    if (!selectedModuleId || !hours || parseFloat(hours) <= 0) {
      toast.error("请填写完整信息");
      return;
    }

    const moduleName = selectedModule?.name || "";
    
    onSubmit?.({
      moduleId: selectedModuleId,
      moduleName,
      hours: parseFloat(hours),
      isPostAcceptance: isAccepted,
      description,
      date,
    });

    toast.success(
      `工时已录入：${moduleName} ${hours}小时 (${isAccepted ? "验收后" : "验收前"}工时)`
    );

    // 重置表单
    setSelectedModuleId("");
    setHours("");
    setDescription("");
  };

  return (
    <div className="space-y-6">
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
            min="0.5"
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
      <Card className="p-4 bg-muted/30">
        <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary" />
          工时类型说明
        </h4>
        <div className="text-sm text-muted-foreground space-y-1">
          <p className="flex items-center gap-2">
            <CheckCircle className="h-3.5 w-3.5 text-success" />
            <strong className="text-success">验收后工时</strong>：模块已验收后投入的维护和优化工时
          </p>
          <p className="flex items-center gap-2">
            <AlertCircle className="h-3.5 w-3.5 text-warning" />
            <strong className="text-warning">验收前工时</strong>：模块验收前投入的实施和调试工时
          </p>
        </div>
      </Card>
    </div>
  );
}
