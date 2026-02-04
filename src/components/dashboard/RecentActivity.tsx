import { MessageSquare, Phone, Mail, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Activity {
  id: string;
  type: "call" | "email" | "meeting" | "alert";
  title: string;
  customer: string;
  time: string;
}

const activities: Activity[] = [
  { id: "1", type: "call", title: "季度回顾电话会议", customer: "科技创新有限公司", time: "30分钟前" },
  { id: "2", type: "alert", title: "NPS评分下降预警", customer: "电商平台集团", time: "1小时前" },
  { id: "3", type: "email", title: "发送产品更新邮件", customer: "云计算服务商", time: "2小时前" },
  { id: "4", type: "meeting", title: "产品培训会议", customer: "金融科技公司", time: "3小时前" },
  { id: "5", type: "call", title: "问题跟进电话", customer: "数据智能科技", time: "5小时前" },
];

const iconMap = {
  call: Phone,
  email: Mail,
  meeting: MessageSquare,
  alert: AlertTriangle,
};

const iconColorMap = {
  call: "bg-primary/10 text-primary",
  email: "bg-success/10 text-success",
  meeting: "bg-chart-4/10 text-chart-4",
  alert: "bg-warning/10 text-warning",
};

export function RecentActivity() {
  return (
    <div className="bg-card rounded-xl border border-border/50 shadow-sm p-6 animate-fade-in">
      <h3 className="text-lg font-semibold mb-4">最近活动</h3>
      <div className="space-y-4">
        {activities.map((activity) => {
          const Icon = iconMap[activity.type];
          return (
            <div key={activity.id} className="flex items-start gap-4 group">
              <div className={cn("p-2 rounded-lg flex-shrink-0", iconColorMap[activity.type])}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm group-hover:text-primary transition-colors">
                  {activity.title}
                </p>
                <p className="text-sm text-muted-foreground truncate">{activity.customer}</p>
              </div>
              <span className="text-xs text-muted-foreground flex-shrink-0">{activity.time}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
