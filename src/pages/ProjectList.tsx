import { useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProjectFilters } from "@/components/projects/ProjectFilters";
import { ProjectTable } from "@/components/projects/ProjectTable";
import { AddHospitalDialog } from "@/features/hospitals";
import { Button } from "@/components/ui/button";
import { getAggregatedStatus } from "@/utils/statusUtils";
import type { Project, ProjectModule as Module } from "@/types/models";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import type { Hospital } from "@/features/hospitals";
import { Clock, Loader2 } from "lucide-react";
import { apiClient } from "@/services/api";
import { toast } from "sonner";

export default function ProjectList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") || "all";
  const initialHealth = searchParams.get("health") || "all";

  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("all");
  const [manager, setManager] = useState("all");
  const [status, setStatus] = useState(initialStatus);
  const [health, setHealth] = useState(initialHealth);
  const [acceptance, setAcceptance] = useState("all");

  // API 数据状态
  const [hospitals, setHospitals] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // 加载医院数据
  const loadHospitals = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiClient.getHospitalsWithModules({
        region: region !== "all" ? region : undefined,
        health_level: health !== "all" ? health : undefined,
        status: status !== "all" ? status : undefined,
        search: search || undefined,
      });

      // 转换数据格式以匹配 Project 接口
      const projectData: Project[] = response.data.map((h: any) => ({
        id: h.id,
        hospitalName: h.hospitalName,
        province: h.province,
        region: h.region,
        manager: h.manager,
        healthLevel: h.healthLevel,
        operationStatus: h.operationStatus,
        launchDate: h.launchDate,
        modules: h.modules.map((m: any) => ({
          id: m.id,
          name: m.name,
          status: m.status,
          rejectReason: m.reject_reason,
          startDate: m.start_date,
          yesterdayUsage: 0,
          lastWeekUsage: 0,
          acceptanceStatus: m.acceptance_status,
        })),
        operationLogs: [],
      }));

      setHospitals(projectData);
      setTotal(response.total);
    } catch (error: any) {
      console.error("Failed to load hospitals:", error);
      toast.error("加载医院数据失败");
    } finally {
      setLoading(false);
    }
  }, [region, health, status, search]);

  useEffect(() => {
    loadHospitals();
  }, [loadHospitals]);

  // 前端过滤（负责人和验收状态）
  const filteredProjects = useMemo(() => {
    return hospitals.filter((project) => {
      // Manager filter
      if (manager !== "all" && project.manager.name !== manager) {
        return false;
      }

      // Acceptance filter
      if (acceptance !== "all") {
        const hasMatchingAcceptance = project.modules.some(
          (m) => m.acceptanceStatus === acceptance
        );
        if (!hasMatchingAcceptance) {
          return false;
        }
      }

      return true;
    });
  }, [hospitals, manager, acceptance]);

  // 统计数据
  const stats = useMemo(() => {
    const running = hospitals.filter(p => getAggregatedStatus(p.modules) === "运营中").length;
    const healthy = hospitals.filter(p => p.healthLevel === "green").length;
    const attention = hospitals.filter(p => p.healthLevel === "yellow").length;
    const risk = hospitals.filter(p => p.healthLevel === "red").length;
    return { total: hospitals.length, running, healthy, attention, risk };
  }, [hospitals]);

  // 点击统计卡片筛选
  const handleStatClick = (filterType: string, value: string) => {
    if (filterType === "status") {
      setStatus(value);
    } else if (filterType === "health") {
      setHealth(value);
    } else {
      // 重置所有筛选
      setStatus("all");
      setHealth("all");
    }
  };

  // 处理新增医院
  const handleAddHospital = useCallback(async (hospital: Hospital, selectedModules: string[]) => {
    try {
      // 创建医院
      const newHospital = await apiClient.createHospital({
        name: hospital.name,
        province: hospital.province,
        region: hospital.region,
        manager_id: hospital.managerId,
        health_level: "green",
      });

      // 为医院创建模块
      for (const moduleName of selectedModules) {
        await apiClient.createModule({
          hospital_id: newHospital.id,
          name: moduleName,
          status: "期初排查",
          start_date: new Date().toISOString().split("T")[0],
        });
      }

      toast.success(`医院 "${hospital.name}" 已添加成功`);
      // 刷新列表
      loadHospitals();
    } catch (error: any) {
      console.error("Failed to add hospital:", error);
      toast.error(error.response?.data?.error || "添加医院失败");
    }
  }, [loadHospitals]);

  // 获取用户角色信息
  const isAdmin = user?.roles?.some((r: any) => r.name === "admin");
  const isManager = user?.roles?.some((r: any) => r.name === "manager");

  return (
    <DashboardLayout>
      <div className="space-y-5 pt-12 lg:pt-0">
        {/* Header with Stats */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">医院运营管理</h1>
            <p className="text-muted-foreground text-base mt-1">
              共 {filteredProjects.length} 家医院
              {!isAdmin && (
                <span className="ml-2 text-sm text-primary">
                  ({isManager ? `${user?.region}` : `${user?.name}负责`})
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="gap-2 text-base"
              onClick={() => navigate("/time-statistics")}
            >
              <Clock className="h-5 w-5" />
              工时统计
            </Button>
            <AddHospitalDialog onAdd={handleAddHospital} />
          </div>
        </div>

        {/* Stats Summary - 点击可筛选 */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div
            className={cn(
              "bg-card rounded-lg border border-border/50 p-3 text-center cursor-pointer transition-all hover:shadow-md",
              status === "all" && health === "all" && "ring-2 ring-primary"
            )}
            onClick={() => handleStatClick("reset", "all")}
          >
            <p className="text-2xl font-bold">{stats.total}</p>
            <p className="text-sm text-muted-foreground">医院总数</p>
          </div>
          <div
            className={cn(
              "bg-success/10 rounded-lg border border-success/20 p-3 text-center cursor-pointer transition-all hover:shadow-md",
              status === "运营中" && "ring-2 ring-success"
            )}
            onClick={() => handleStatClick("status", "运营中")}
          >
            <p className="text-2xl font-bold text-success">{stats.running}</p>
            <p className="text-sm text-muted-foreground">运营中</p>
          </div>
          <div
            className={cn(
              "bg-success/10 rounded-lg border border-success/20 p-3 text-center cursor-pointer transition-all hover:shadow-md",
              health === "green" && "ring-2 ring-success"
            )}
            onClick={() => handleStatClick("health", "green")}
          >
            <p className="text-2xl font-bold text-success">{stats.healthy}</p>
            <p className="text-sm text-muted-foreground">🟢 健康</p>
          </div>
          <div
            className={cn(
              "bg-warning/10 rounded-lg border border-warning/20 p-3 text-center cursor-pointer transition-all hover:shadow-md",
              health === "yellow" && "ring-2 ring-warning"
            )}
            onClick={() => handleStatClick("health", "yellow")}
          >
            <p className="text-2xl font-bold text-warning">{stats.attention}</p>
            <p className="text-sm text-muted-foreground">🟡 关注</p>
          </div>
          <div
            className={cn(
              "bg-destructive/10 rounded-lg border border-destructive/20 p-3 text-center cursor-pointer transition-all hover:shadow-md",
              health === "red" && "ring-2 ring-destructive"
            )}
            onClick={() => handleStatClick("health", "red")}
          >
            <p className="text-2xl font-bold text-destructive">{stats.risk}</p>
            <p className="text-sm text-muted-foreground">🔴 风险</p>
          </div>
        </div>

        {/* Filters */}
        <ProjectFilters
          search={search}
          onSearchChange={setSearch}
          region={region}
          onRegionChange={setRegion}
          manager={manager}
          onManagerChange={setManager}
          status={status}
          onStatusChange={setStatus}
          health={health}
          onHealthChange={setHealth}
          acceptance={acceptance}
          onAcceptanceChange={setAcceptance}
        />

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">加载中...</span>
          </div>
        ) : (
          <ProjectTable projects={filteredProjects} />
        )}

        {/* Bottom Stats */}
        <div className="bg-card rounded-xl border border-border/50 p-4 flex items-center justify-between">
          <span className="text-base text-muted-foreground">
            显示 {filteredProjects.length} / {stats.total} 家医院
          </span>
          <div className="flex items-center gap-4 text-base">
            <span>运营中: <strong className="text-success">{stats.running}</strong></span>
            <span>健康: <strong className="text-success">{stats.healthy}</strong></span>
            <span>关注: <strong className="text-warning">{stats.attention}</strong></span>
            <span>风险: <strong className="text-destructive">{stats.risk}</strong></span>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
