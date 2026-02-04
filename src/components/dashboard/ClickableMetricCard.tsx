import { LucideIcon, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface ClickableMetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: string;
    direction: "up" | "down" | "neutral";
  };
  icon: LucideIcon;
  colorVariant?: "hospital" | "module" | "default";
  navigateTo?: string;
  filterParams?: Record<string, string>;
}

const colorVariants = {
  hospital: {
    bg: "bg-gradient-to-br from-primary/10 to-primary/5",
    iconBg: "bg-primary/15",
    iconText: "text-primary",
    border: "border-primary/20",
  },
  module: {
    bg: "bg-gradient-to-br from-chart-2/10 to-chart-2/5",
    iconBg: "bg-chart-2/15",
    iconText: "text-chart-2",
    border: "border-chart-2/20",
  },
  default: {
    bg: "bg-card",
    iconBg: "bg-primary/10",
    iconText: "text-primary",
    border: "border-border/50",
  },
};

export function ClickableMetricCard({ 
  title, 
  value, 
  subtitle, 
  trend, 
  icon: Icon,
  colorVariant = "default",
  navigateTo,
  filterParams
}: ClickableMetricCardProps) {
  const navigate = useNavigate();
  const TrendIcon = trend?.direction === "up" ? TrendingUp : trend?.direction === "down" ? TrendingDown : Minus;
  const colors = colorVariants[colorVariant];
  
  const handleClick = () => {
    if (navigateTo) {
      const params = filterParams ? `?${new URLSearchParams(filterParams).toString()}` : "";
      navigate(`${navigateTo}${params}`);
    }
  };
  
  return (
    <button
      onClick={handleClick}
      disabled={!navigateTo}
      className={cn(
        "metric-card animate-fade-in text-left w-full transition-all",
        colors.bg,
        `border ${colors.border}`,
        navigateTo && "hover:shadow-md hover:scale-[1.02] cursor-pointer"
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-base text-muted-foreground font-medium">{title}</p>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-bold tracking-tight">{value}</p>
            {trend && (
              <span className={cn(
                "flex items-center gap-0.5 text-base font-medium",
                trend.direction === "up" && "text-success",
                trend.direction === "down" && "text-destructive",
                trend.direction === "neutral" && "text-muted-foreground"
              )}>
                <TrendIcon className="h-4 w-4" />
                {trend.value}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <div className={cn("p-2.5 rounded-xl", colors.iconBg)}>
          <Icon className={cn("h-6 w-6", colors.iconText)} />
        </div>
      </div>
    </button>
  );
}
