import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Activity,
  TrendingUp,
  AlertCircle,
  FileText,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Info
} from "lucide-react";

interface HealthScoreBreakdown {
  totalScore: number;
  healthLevel: 'green' | 'yellow' | 'red';
  breakdown: {
    moduleStatus: { score: number; weight: number; weightedScore: number };
    usageTrend: { score: number; weight: number; weightedScore: number };
    issueStatus: { score: number; weight: number; weightedScore: number };
    operationActivity: { score: number; weight: number; weightedScore: number };
  };
}

interface HealthScoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hospitalName: string;
  healthData: HealthScoreBreakdown | null;
  loading?: boolean;
}

const healthConfig = {
  green: {
    label: "健康",
    icon: CheckCircle,
    color: "text-success",
    bg: "bg-success/10",
    border: "border-success/30",
    description: "医院运营状态良好，各项指标正常",
    recommendations: [
      "继续保持当前运营策略",
      "定期收集用户反馈",
      "探索新的功能需求",
    ],
  },
  yellow: {
    label: "关注",
    icon: AlertTriangle,
    color: "text-warning",
    bg: "bg-warning/10",
    border: "border-warning/30",
    description: "医院运营存在一些问题，需要关注和改进",
    recommendations: [
      "分析使用量下降原因",
      "及时处理待解决问题",
      "加强与医院的沟通",
      "优化运营策略",
    ],
  },
  red: {
    label: "风险",
    icon: XCircle,
    color: "text-destructive",
    bg: "bg-destructive/10",
    border: "border-destructive/30",
    description: "医院运营状态不佳，存在流失风险",
    recommendations: [
      "立即安排客户回访",
      "紧急处理高优先级问题",
      "制定改进计划",
      "考虑提供额外支持",
    ],
  },
};

const dimensionConfig = {
  moduleStatus: {
    label: "模块运营状态",
    icon: Activity,
    description: "基于所有模块的运营状态评分",
  },
  usageTrend: {
    label: "使用量趋势",
    icon: TrendingUp,
    description: "基于最近7天与前7天的使用量对比",
  },
  issueStatus: {
    label: "问题状态",
    icon: AlertCircle,
    description: "基于未解决问题的数量和优先级",
  },
  operationActivity: {
    label: "运营活跃度",
    icon: FileText,
    description: "基于最近30天的运营日志数量",
  },
};

export function HealthScoreDialog({
  open,
  onOpenChange,
  hospitalName,
  healthData,
  loading = false,
}: HealthScoreDialogProps) {
  if (!healthData && !loading) {
    return null;
  }

  const healthLevel = healthData?.healthLevel || 'green';
  const config = healthConfig[healthLevel];
  const HealthIcon = config.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HealthIcon className={`h-5 w-5 ${config.color}`} />
            {hospitalName} - 健康度详情
          </DialogTitle>
          <DialogDescription>
            综合评估医院的运营健康状况
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-sm text-muted-foreground">正在计算健康度...</p>
            </div>
          </div>
        ) : healthData ? (
          <div className="space-y-6">
            {/* 总体健康度 */}
            <Card className={`p-6 border-2 ${config.border} ${config.bg}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className={`${config.color} border-current`}>
                      {config.label}
                    </Badge>
                    <span className="text-2xl font-bold">{healthData.totalScore} 分</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">
                    {config.description}
                  </p>
                  <Progress value={healthData.totalScore} className="h-2" />
                </div>
                <HealthIcon className={`h-12 w-12 ${config.color}`} />
              </div>
            </Card>

            {/* 评分维度 */}
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Info className="h-4 w-4" />
                评分维度
              </h3>
              <div className="grid gap-3">
                {Object.entries(healthData.breakdown).map(([key, data]) => {
                  const dimConfig = dimensionConfig[key as keyof typeof dimensionConfig];
                  const DimIcon = dimConfig.icon;

                  return (
                    <Card key={key} className="p-4">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${config.bg}`}>
                          <DimIcon className={`h-4 w-4 ${config.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-sm">{dimConfig.label}</span>
                            <span className="text-sm font-semibold">
                              {data.score} 分 × {data.weight}% = {data.weightedScore.toFixed(1)} 分
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mb-2">
                            {dimConfig.description}
                          </p>
                          <Progress value={data.score} className="h-1.5" />
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* 改进建议 */}
            <div>
              <h3 className="text-sm font-semibold mb-3">改进建议</h3>
              <Card className="p-4">
                <ul className="space-y-2">
                  {config.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <span className={`mt-0.5 ${config.color}`}>•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            {/* 计算说明 */}
            <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg">
              <p className="font-medium mb-1">计算说明：</p>
              <p>
                健康度评分基于四个维度的加权计算：模块运营状态(40%)、使用量趋势(30%)、问题状态(20%)、运营活跃度(10%)。
                最终得分80分以上为健康，50-79分为关注，50分以下为风险。
              </p>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
