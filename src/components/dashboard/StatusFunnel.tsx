import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import type { AggregatedStatus } from "@/types/models";
import { statusColorMap } from "@/utils/statusUtils";
import { Play, Calendar, Pause, AlertTriangle, Circle } from "lucide-react";

interface FunnelItem {
  status: AggregatedStatus;
  count: number;
  icon: React.ElementType;
}

interface StatusFunnelProps {
  data: Record<AggregatedStatus, number>;
}

export function StatusFunnel({ data }: StatusFunnelProps) {
  const navigate = useNavigate();

  const funnelItems: FunnelItem[] = [
    { status: "运营中", count: data["运营中"], icon: Play },
    { status: "运营排期", count: data["运营排期"], icon: Calendar },
    { status: "运营暂停", count: data["运营暂停"], icon: Pause },
    { status: "驳回/异常", count: data["驳回/异常"], icon: AlertTriangle },
    { status: "未运营", count: data["未运营"], icon: Circle },
  ];

  const handleClick = (status: AggregatedStatus) => {
    navigate(`/projects?status=${encodeURIComponent(status)}`);
  };

  return (
    <div className="bg-card rounded-xl border border-border/50 shadow-sm p-5 animate-fade-in">
      <h3 className="text-lg font-semibold mb-4">模块状态漏斗</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {funnelItems.map((item) => {
          const colors = statusColorMap[item.status];
          const Icon = item.icon;

          return (
            <button
              key={item.status}
              onClick={() => handleClick(item.status)}
              className={cn(
                "funnel-card text-left",
                colors.bg
              )}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className={cn("w-2 h-2 rounded-full", colors.dot)} />
                <Icon className={cn("h-5 w-5", colors.text)} />
              </div>
              <p className={cn("text-2xl font-bold", colors.text)}>{item.count}</p>
              <p className="text-sm text-muted-foreground mt-1 truncate">{item.status}</p>
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground mt-3">点击任一状态可跳转至对应项目列表</p>
    </div>
  );
}
