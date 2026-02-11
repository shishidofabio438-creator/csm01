import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, CheckCircle, AlertCircle, TrendingUp, RefreshCw, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { apiClient } from "@/services/api";

interface ModuleTimeStatsProps {
  hospitalId: string;
  modules: Array<{
    id: string;
    name: string;
    acceptanceStatus?: "accepted" | "pending" | "not_started";
  }>;
  refreshTrigger?: number;
}

interface ModuleTimeStat {
  moduleId: string;
  moduleName: string;
  preAcceptanceHours: number;
  postAcceptanceHours: number;
  totalHours: number;
  acceptanceStatus: "accepted" | "pending" | "not_started";
}

interface WeeklyModuleStat extends ModuleTimeStat {
  weeklyLimit: number;
  isOverLimit: boolean;
}

export function ModuleTimeStats({ hospitalId, modules, refreshTrigger }: ModuleTimeStatsProps) {
  const [allTimeStats, setAllTimeStats] = useState<ModuleTimeStat[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyModuleStat[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<ModuleTimeStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("weekly");

  useEffect(() => {
    loadTimeStats();
  }, [hospitalId, modules, refreshTrigger]);

  const getCurrentWeekInfo = () => {
    const now = new Date();
    const firstDayOfYear = new Date(now.getFullYear(), 0, 1);
    const pastDaysOfYear = (now.getTime() - firstDayOfYear.getTime()) / 86400000;
    const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
    return { year: now.getFullYear(), weekNumber };
  };

  const getCurrentMonthInfo = () => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  };

  const loadTimeStats = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getTimeStatistics({ hospital_id: hospitalId });

      if (response && response.data) {
        const { year, weekNumber } = getCurrentWeekInfo();
        const { month } = getCurrentMonthInfo();

        // 初始化统计数据
        const allStatsMap = new Map<string, ModuleTimeStat>();
        const weeklyStatsMap = new Map<string, WeeklyModuleStat>();
        const monthlyStatsMap = new Map<string, ModuleTimeStat>();

        modules.forEach(module => {
          const baseStat = {
            moduleId: module.id,
            moduleName: module.name,
            preAcceptanceHours: 0,
            postAcceptanceHours: 0,
            totalHours: 0,
            acceptanceStatus: module.acceptanceStatus || "not_started" as const,
          };

          allStatsMap.set(module.id, { ...baseStat });
          weeklyStatsMap.set(module.id, { ...baseStat, weeklyLimit: 40, isOverLimit: false });
          monthlyStatsMap.set(module.id, { ...baseStat });
        });

        // 聚合数据
        response.data.forEach((item: any) => {
          if (item.module_id && modules.find(m => m.id === item.module_id)) {
            const hours = typeof item.time_spent_hours === 'number'
              ? item.time_spent_hours
              : parseFloat(item.time_spent_hours) || 0;

            const isPostAcceptance = item.is_post_acceptance || false;

            // 总计
            const allStat = allStatsMap.get(item.module_id);
            if (allStat) {
              if (isPostAcceptance) {
                allStat.postAcceptanceHours += hours;
              } else {
                allStat.preAcceptanceHours += hours;
              }
              allStat.totalHours += hours;
            }

            // 本周统计
            if (item.year === year && item.week_number === weekNumber) {
              const weeklyStat = weeklyStatsMap.get(item.module_id);
              if (weeklyStat) {
                if (isPostAcceptance) {
                  weeklyStat.postAcceptanceHours += hours;
                } else {
                  weeklyStat.preAcceptanceHours += hours;
                }
                weeklyStat.totalHours += hours;
                weeklyStat.isOverLimit = weeklyStat.totalHours > weeklyStat.weeklyLimit;
              }
            }

            // 本月统计
            if (item.year === year) {
              const itemDate = new Date(item.created_at);
              if (itemDate.getMonth() + 1 === month) {
                const monthlyStat = monthlyStatsMap.get(item.module_id);
                if (monthlyStat) {
                  if (isPostAcceptance) {
                    monthlyStat.postAcceptanceHours += hours;
                  } else {
                    monthlyStat.preAcceptanceHours += hours;
                  }
                  monthlyStat.totalHours += hours;
                }
              }
            }
          }
        });

        setAllTimeStats(Array.from(allStatsMap.values()).filter(s => s.totalHours > 0));
        setWeeklyStats(Array.from(weeklyStatsMap.values()).filter(s => s.totalHours > 0));
        setMonthlyStats(Array.from(monthlyStatsMap.values()).filter(s => s.totalHours > 0));
      }
    } catch (error) {
      console.error('Failed to load time stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCurrentStats = () => {
    switch (activeTab) {
      case "weekly":
        return weeklyStats;
      case "monthly":
        return monthlyStats;
      case "all":
        return allTimeStats;
      default:
        return weeklyStats;
    }
  };

  const currentStats = getCurrentStats();

  const totalStats = currentStats.reduce(
    (acc, stat) => ({
      preAcceptance: acc.preAcceptance + stat.preAcceptanceHours,
      postAcceptance: acc.postAcceptance + stat.postAcceptanceHours,
      total: acc.total + stat.totalHours,
    }),
    { preAcceptance: 0, postAcceptance: 0, total: 0 }
  );

  if (loading) {
    return (
      <Card className="p-5">
        <div className="text-center text-muted-foreground py-4">加载中...</div>
      </Card>
    );
  }

  const hasAnyData = allTimeStats.length > 0 || weeklyStats.length > 0 || monthlyStats.length > 0;

  if (!hasAnyData) {
    return (
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">模块工时统计</h3>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadTimeStats}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            刷新
          </Button>
        </div>
        <div className="text-center text-muted-foreground py-8">
          暂无工时记录
        </div>
      </Card>
    );
  }

  const renderStatsTable = (stats: ModuleTimeStat[] | WeeklyModuleStat[], showLimit = false) => (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="font-semibold">模块名称</TableHead>
            <TableHead className="text-center font-semibold">验收状态</TableHead>
            <TableHead className="text-right font-semibold">验收前工时</TableHead>
            <TableHead className="text-right font-semibold">验收后工时</TableHead>
            <TableHead className="text-right font-semibold">合计</TableHead>
            {showLimit && <TableHead className="text-center font-semibold">状态</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {stats.map((stat) => {
            const weeklyStat = showLimit ? stat as WeeklyModuleStat : null;
            return (
              <TableRow key={stat.moduleId}>
                <TableCell className="font-medium">
                  <Badge variant="outline" className="font-normal">
                    {stat.moduleName}
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs",
                      stat.acceptanceStatus === "accepted"
                        ? "bg-success/10 text-success border-success/30"
                        : stat.acceptanceStatus === "pending"
                        ? "bg-warning/10 text-warning border-warning/30"
                        : "bg-muted text-muted-foreground border-border"
                    )}
                  >
                    {stat.acceptanceStatus === "accepted"
                      ? "已验收"
                      : stat.acceptanceStatus === "pending"
                      ? "待验收"
                      : "未开始"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-warning font-medium">
                  {stat.preAcceptanceHours.toFixed(1)}h
                </TableCell>
                <TableCell className="text-right text-success font-medium">
                  {stat.postAcceptanceHours.toFixed(1)}h
                </TableCell>
                <TableCell className="text-right font-bold">
                  {stat.totalHours.toFixed(1)}h
                </TableCell>
                {showLimit && weeklyStat && (
                  <TableCell className="text-center">
                    {weeklyStat.isOverLimit ? (
                      <Badge variant="destructive" className="text-xs">
                        超限
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-success border-success/30">
                        正常
                      </Badge>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">模块工时统计</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={loadTimeStats}
          className="gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          刷新
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="weekly" className="gap-2">
            <Calendar className="h-4 w-4" />
            本周
          </TabsTrigger>
          <TabsTrigger value="monthly" className="gap-2">
            <Calendar className="h-4 w-4" />
            本月
          </TabsTrigger>
          <TabsTrigger value="all" className="gap-2">
            <Clock className="h-4 w-4" />
            总计
          </TabsTrigger>
        </TabsList>

        <TabsContent value="weekly" className="space-y-4">
          {/* 总计卡片 */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs text-muted-foreground">本周总工时</span>
              </div>
              <p className="text-xl font-bold text-primary">{totalStats.total.toFixed(1)}h</p>
            </div>
            <div className="p-3 rounded-lg bg-warning/5 border border-warning/20">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle className="h-3.5 w-3.5 text-warning" />
                <span className="text-xs text-muted-foreground">验收前</span>
              </div>
              <p className="text-xl font-bold text-warning">{totalStats.preAcceptance.toFixed(1)}h</p>
            </div>
            <div className="p-3 rounded-lg bg-success/5 border border-success/20">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-3.5 w-3.5 text-success" />
                <span className="text-xs text-muted-foreground">验收后</span>
              </div>
              <p className="text-xl font-bold text-success">{totalStats.postAcceptance.toFixed(1)}h</p>
            </div>
          </div>

          {weeklyStats.length > 0 ? (
            <>
              {renderStatsTable(weeklyStats, true)}
              <div className="p-3 bg-muted/30 rounded-lg">
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <AlertCircle className="h-3.5 w-3.5" />
                  单模块每周工时上限为 40 小时
                </p>
              </div>
            </>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              本周暂无工时记录
            </div>
          )}
        </TabsContent>

        <TabsContent value="monthly" className="space-y-4">
          {/* 总计卡片 */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs text-muted-foreground">本月总工时</span>
              </div>
              <p className="text-xl font-bold text-primary">{totalStats.total.toFixed(1)}h</p>
            </div>
            <div className="p-3 rounded-lg bg-warning/5 border border-warning/20">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle className="h-3.5 w-3.5 text-warning" />
                <span className="text-xs text-muted-foreground">验收前</span>
              </div>
              <p className="text-xl font-bold text-warning">{totalStats.preAcceptance.toFixed(1)}h</p>
            </div>
            <div className="p-3 rounded-lg bg-success/5 border border-success/20">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-3.5 w-3.5 text-success" />
                <span className="text-xs text-muted-foreground">验收后</span>
              </div>
              <p className="text-xl font-bold text-success">{totalStats.postAcceptance.toFixed(1)}h</p>
            </div>
          </div>

          {monthlyStats.length > 0 ? (
            renderStatsTable(monthlyStats)
          ) : (
            <div className="text-center text-muted-foreground py-8">
              本月暂无工时记录
            </div>
          )}
        </TabsContent>

        <TabsContent value="all" className="space-y-4">
          {/* 总计卡片 */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs text-muted-foreground">累计总工时</span>
              </div>
              <p className="text-xl font-bold text-primary">{totalStats.total.toFixed(1)}h</p>
            </div>
            <div className="p-3 rounded-lg bg-warning/5 border border-warning/20">
              <div className="flex items-center gap-2 mb-1">
                <AlertCircle className="h-3.5 w-3.5 text-warning" />
                <span className="text-xs text-muted-foreground">验收前</span>
              </div>
              <p className="text-xl font-bold text-warning">{totalStats.preAcceptance.toFixed(1)}h</p>
            </div>
            <div className="p-3 rounded-lg bg-success/5 border border-success/20">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-3.5 w-3.5 text-success" />
                <span className="text-xs text-muted-foreground">验收后</span>
              </div>
              <p className="text-xl font-bold text-success">{totalStats.postAcceptance.toFixed(1)}h</p>
            </div>
          </div>

          {allTimeStats.length > 0 ? (
            renderStatsTable(allTimeStats)
          ) : (
            <div className="text-center text-muted-foreground py-8">
              暂无工时记录
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* 说明 */}
      <div className="mt-4 p-3 bg-muted/30 rounded-lg">
        <p className="text-xs text-muted-foreground flex items-center gap-2">
          <Clock className="h-3.5 w-3.5" />
          工时统计实时更新，包含该医院所有模块的累计工时数据
        </p>
      </div>
    </Card>
  );
}
