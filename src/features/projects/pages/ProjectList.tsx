import { useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProjectFilters } from "@/components/projects/ProjectFilters";
import { ProjectTable } from "@/components/projects/ProjectTable";
import { AddHospitalDialog } from "@/features/hospitals";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Hospital } from "@/features/hospitals";
import { Clock, Loader2 } from "lucide-react";
import { matchesPinyin } from "@/utils/pinyin";
import { useProjects, filterProjectsByPermission } from "@/hooks/useProjects";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import {
  type Project,
  type Module,
  getAggregatedStatus,
} from "@/services/projectService";
import { apiClient } from "@/services/api";

export default function ProjectList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") || "all";
  const initialHealth = searchParams.get("health") || "all";

  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("all");
  const [manager, setManager] = useState("all");
  const [status, setStatus] = useState(initialStatus);
  const [health, setHealth] = useState(initialHealth);
  const [acceptance, setAcceptance] = useState("all");

  // 从API获取项目数据
  const { projects: allProjects, loading, refresh } = useProjects();

  // 获取当前用户
  const { user: currentUser, loading: userLoading } = useCurrentUser();

  // 根据当前用户权限过滤的项目列表
  const permissionFilteredProjects = useMemo(() => {
    if (!currentUser) return [];
    const userForFilter = {
      name: currentUser.name,
      roles: currentUser.roles.map(r => r.name),
      region: currentUser.region,
    };
    return filterProjectsByPermission(allProjects, userForFilter);
  }, [allProjects, currentUser]);

  const filteredProjects = useMemo(() => {
    return permissionFilteredProjects.filter((project) => {
      // Search filter - 支持拼音搜索
      if (search && !matchesPinyin(project.hospitalName, search)) {
        return false;
      }

      // Region filter
      if (region !== "all" && project.region !== region) {
        return false;
      }

      // Manager filter
      if (manager !== "all" && project.manager.name !== manager) {
        return false;
      }

      // Status filter
      if (status !== "all") {
        const aggStatus = getAggregatedStatus(project.modules);
        if (aggStatus !== status) {
          return false;
        }
      }

      // Health filter
      if (health !== "all" && project.healthLevel !== health) {
        return false;
      }

      // Acceptance filter
      if (acceptance !== "all") {
        const hasMatchingAcceptance = project.modules.some(m =>
          m.acceptanceStatus === acceptance
        );
        if (!hasMatchingAcceptance) {
          return false;
        }
      }

      return true;
    });
  }, [permissionFilteredProjects, search, region, manager, status, health, acceptance]);

  // 统计数据 - 基于权限过滤后的项目
  const stats = useMemo(() => {
    const total = permissionFilteredProjects.length;
    const running = permissionFilteredProjects.filter(p => getAggregatedStatus(p.modules) === "运营中").length;
    const healthy = permissionFilteredProjects.filter(p => p.healthLevel === "green").length;
    const attention = permissionFilteredProjects.filter(p => p.healthLevel === "yellow").length;
    const risk = permissionFilteredProjects.filter(p => p.healthLevel === "red").length;
    return { total, running, healthy, attention, risk };
  }, [permissionFilteredProjects]);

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
    // 刷新项目列表
    await refresh();
  }, [refresh]);

  // 显示加载状态
  if (loading || userLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">加载中...</span>
        </div>
      </DashboardLayout>
    );
  }

  const isAdmin = currentUser?.roles.some(r => r.name === 'admin');
  const isManager = currentUser?.roles.some(r => r.name === 'manager');

  return (
    <DashboardLayout>
      <div className="space-y-5 pt-12 lg:pt-0">
        {/* Header with Stats */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">项目运营管理</h1>
            <p className="text-muted-foreground text-base mt-1">
              共 {filteredProjects.length} 个项目
              {currentUser && !isAdmin && (
                <span className="ml-2 text-sm text-primary">
                  ({isManager ? `${currentUser.region}` : `${currentUser.name}负责`})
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
            <p className="text-sm text-muted-foreground">项目总数</p>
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
        <ProjectTable projects={filteredProjects} />

        {/* Bottom Stats */}
        <div className="bg-card rounded-xl border border-border/50 p-4 flex items-center justify-between">
          <span className="text-base text-muted-foreground">
            显示 {filteredProjects.length} / {stats.total} 个项目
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
