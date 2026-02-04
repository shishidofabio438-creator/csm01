import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ClickableMetricCard } from "@/components/dashboard/ClickableMetricCard";
import { StatusFunnel } from "@/components/dashboard/StatusFunnel";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building2, CheckCircle, Layers, Plus, PlusCircle } from "lucide-react";
import { calculateFunnelData } from "@/utils/statusUtils";

export default function Dashboard() {
  const funnelData = calculateFunnelData(mockProjects);
  const stats = calculateStats(mockProjects);

  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">管理驾驶舱</h1>
          <p className="text-muted-foreground text-base mt-1">L1 决策层 · 整体业务大盘与异常监控</p>
        </div>

        {/* Core Metrics - 医院维度 */}
        <div className="space-y-3">
          <h3 className="text-base font-medium text-muted-foreground flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            医院维度
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <ClickableMetricCard
              title="医院总数"
              value={stats.totalHospitals}
              icon={Building2}
              colorVariant="hospital"
              navigateTo="/projects"
            />
            <ClickableMetricCard
              title="已验收医院"
              value={stats.verifiedHospitals}
              subtitle="关联回款KPI"
              icon={CheckCircle}
              colorVariant="hospital"
              navigateTo="/projects"
              filterParams={{ health: "green" }}
            />
            <ClickableMetricCard
              title="本周新增医院"
              value={stats.newHospitalsThisWeek}
              trend={{ value: "+1", direction: "up" }}
              icon={Plus}
              colorVariant="hospital"
              navigateTo="/projects"
            />
          </div>
        </div>

        {/* Core Metrics - 模块维度 */}
        <div className="space-y-3">
          <h3 className="text-base font-medium text-muted-foreground flex items-center gap-2">
            <Layers className="h-5 w-5" />
            模块维度
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ClickableMetricCard
              title="总模块数"
              value={stats.totalModules}
              subtitle="实施与运营工作量"
              icon={Layers}
              colorVariant="module"
              navigateTo="/projects"
            />
            <ClickableMetricCard
              title="本周新增模块"
              value={stats.newModulesThisWeek}
              trend={{ value: "+2", direction: "up" }}
              icon={PlusCircle}
              colorVariant="module"
              navigateTo="/projects"
            />
          </div>
        </div>

        {/* Status Funnel */}
        <StatusFunnel data={funnelData} />

        {/* 业务模块趋势图入口 */}
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold mb-1">业务模块运营趋势</h3>
              <p className="text-base text-muted-foreground">
                按运营模块横向比较各医院的运营数据（仅展示已上线该模块的医院）
              </p>
            </div>
            <a href="/operation-dashboard">
              <Button variant="outline" className="gap-2 text-base">
                <Layers className="h-5 w-5" />
                查看详情
              </Button>
            </a>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
