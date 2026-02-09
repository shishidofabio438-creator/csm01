import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Layers, Bug } from "lucide-react";
import type { ProjectModule as Module } from "@/types/models";
import { cn } from "@/lib/utils";

interface ModulePopoverProps {
  modules: Module[];
}

const statusColors: Record<string, string> = {
  "运营中": "bg-success/10 text-success border-success/30",
  "试运营": "bg-success/10 text-success border-success/30",
  "运营调试": "bg-success/10 text-success border-success/30",
  "期初排查": "bg-primary/10 text-primary border-primary/30",
  "实施交付": "bg-primary/10 text-primary border-primary/30",
  "暂停": "bg-warning/10 text-warning border-warning/30",
  "挂起": "bg-warning/10 text-warning border-warning/30",
  "运营回复-回复商务": "bg-destructive/10 text-destructive border-destructive/30",
  "运营回复-回复实施": "bg-destructive/10 text-destructive border-destructive/30",
  "已立项": "bg-muted text-muted-foreground border-border",
};

// 模拟 bug 数据
const mockBugs: Record<string, { id: string; title: string; priority: "high" | "medium" | "low" }[]> = {
  "智慧检验": [
    { id: "b1", title: "报告生成偶发超时", priority: "high" },
    { id: "b2", title: "部分图片显示异常", priority: "medium" },
  ],
  "预问诊": [
    { id: "b3", title: "问诊流程中断问题", priority: "high" },
  ],
};

const priorityColors = {
  high: "text-destructive",
  medium: "text-warning",
  low: "text-muted-foreground",
};

export function ModulePopover({ modules }: ModulePopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-muted transition-colors">
          <Layers className="h-4 w-4 text-primary" />
          <span className="font-medium">{modules.length}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <div className="p-3 border-b border-border">
          <h4 className="font-semibold text-sm">模块列表</h4>
        </div>
        <div className="max-h-64 overflow-auto">
          {modules.map((module) => {
            const bugs = mockBugs[module.name] || [];
            
            return (
              <div key={module.id} className="p-3 border-b border-border/50 last:border-0">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-medium text-sm">{module.name}</span>
                  <Badge 
                    variant="outline" 
                    className={cn("text-xs", statusColors[module.status])}
                  >
                    {module.status}
                  </Badge>
                </div>
                
                {bugs.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Bug className="h-3 w-3" />
                      <span>跟踪中的 Bug ({bugs.length})</span>
                    </div>
                    {bugs.map((bug) => (
                      <div 
                        key={bug.id} 
                        className={cn(
                          "text-xs pl-4",
                          priorityColors[bug.priority]
                        )}
                      >
                        • {bug.title}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
