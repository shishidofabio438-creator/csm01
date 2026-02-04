import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ModuleAcceptance {
  id: string;
  name: string;
  status: "accepted" | "pending" | "not_started";
}

interface AcceptanceStatusPopoverProps {
  modules: ModuleAcceptance[];
}

const acceptanceConfig = {
  accepted: {
    label: "已验收",
    icon: CheckCircle,
    class: "bg-success/10 text-success border-success/30",
  },
  pending: {
    label: "待验收",
    icon: Clock,
    class: "bg-warning/10 text-warning border-warning/30",
  },
  not_started: {
    label: "未开始",
    icon: XCircle,
    class: "bg-muted text-muted-foreground border-border",
  },
};

// 项目级验收状态配置
const projectAcceptanceConfig = {
  accepted: {
    label: "已验收",
    icon: CheckCircle,
    class: "bg-success/10 text-success border-success/30",
  },
  partial: {
    label: "部分验收",
    icon: AlertTriangle,
    class: "bg-warning/10 text-warning border-warning/30",
  },
  not_accepted: {
    label: "未验收",
    icon: XCircle,
    class: "bg-muted text-muted-foreground border-border",
  },
};

export function AcceptanceStatusPopover({ modules }: AcceptanceStatusPopoverProps) {
  // 计算总体验收状态 - 与 getProjectAcceptanceStatus 保持一致
  const acceptedCount = modules.filter(m => m.status === "accepted").length;
  
  // 按照逻辑：全部验收=已验收，部分验收=部分验收，全部未验收=未验收
  let overallStatus: "accepted" | "partial" | "not_accepted";
  if (modules.length === 0) {
    overallStatus = "not_accepted";
  } else if (acceptedCount === modules.length) {
    overallStatus = "accepted";
  } else if (acceptedCount > 0) {
    overallStatus = "partial";
  } else {
    overallStatus = "not_accepted";
  }
  
  const config = projectAcceptanceConfig[overallStatus];
  const Icon = config.icon;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className={cn(
          "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium border cursor-pointer hover:opacity-80 transition-opacity",
          config.class
        )}>
          <Icon className="h-3.5 w-3.5" />
          {config.label}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="start">
        <div className="space-y-2">
          <h4 className="font-medium text-sm mb-2">模块验收状态</h4>
          {modules.map((module) => {
            const modConfig = acceptanceConfig[module.status];
            const ModIcon = modConfig.icon;
            return (
              <div
                key={module.id}
                className="flex items-center justify-between py-1.5 px-2 rounded bg-muted/30"
              >
                <span className="text-sm">{module.name}</span>
                <Badge variant="outline" className={cn("text-xs gap-1", modConfig.class)}>
                  <ModIcon className="h-3 w-3" />
                  {modConfig.label}
                </Badge>
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
