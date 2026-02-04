import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ClickableMetricCard } from "@/components/dashboard/ClickableMetricCard";
import { StatusFunnel } from "@/components/dashboard/StatusFunnel";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Building2, CheckCircle, Layers, Plus, PlusCircle, Loader2 } from "lucide-react";
import { apiClient } from "@/services/api";
import { calculateFunnelData } from "@/utils/statusUtils";
import type { Module } from "@/types/models";

interface DashboardStats {
  totalHospitals: number;
  verifiedHospitals: number;
  totalModules: number;
  newHospitalsThisWeek: number;
  newModulesThisWeek: number;
}

interface FunnelData {
  运营中: number;
  运营排期: number;
  运营暂停: number;
  "驳回/异常": number;
  未运营: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalHospitals: 0,
    verifiedHospitals: 0,
    totalModules: 0,
    newHospitalsThisWeek: 0,
    newModulesThisWeek: 0,
  });
  const [funnelData, setFunnelData] = useState<FunnelData>({
    运营中: 0,
    运营排期: 0,
    运营暂停: 0,
    "驳回/异常": 0,
    未运营: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);

        // 获取医院和模块数据
        const hospitalsResponse = await apiClient.getHospitalsWithModules({ limit: 1000 });
        const hospitals = hospitalsResponse.data || [];

        // 计算统计数据
        const allModules: Module[] = hospitals.flatMap((h: any) =>
          (h.modules || []).map((m: any) => ({
            id: m.id,
            hospital_id: h.id,
            name: m.name,
            status: m.status,
            reject_reason: m.reject_reason,
            start_date: m.start_date,
            acceptance_status: m.acceptance_status || 'not_started',
            created_at: m.created_at,
            updated_at: m.updated_at,
          }))
        );

        const verifiedHospitals = hospitals.filter((h: any) =>
          (h.modules || []).some((m: any) => ["运营中", "试运营"].includes(m.status))
        ).length;

        // 计算本周新增（基于created_at字段）
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        const newHospitalsThisWeek = hospitals.filter((h: any) =>
          new Date(h.created_at) >= oneWeekAgo
        ).length;

        const newModulesThisWeek = allModules.filter((m: Module) =>
          new Date(m.created_at) >= oneWeekAgo
        ).length;

        setStats({
          totalHospitals: hospitals.length,
          verifiedHospitals,
          totalModules: allModules.length,
          newHospitalsThisWeek,
          newModulesThisWeek,
        });

        // 计算漏斗数据
        setFunnelData(calculateFunnelData(allModules));
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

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
