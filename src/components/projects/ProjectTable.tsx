import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, FileText, Settings, CheckCircle, Clock } from "lucide-react";
import type { Project } from "@/types/models";
import { cn } from "@/lib/utils";
import { ModulePopover } from "./ModulePopover";
import { AcceptanceStatusPopover, ModuleAcceptance } from "./AcceptanceStatusPopover";
import { apiClient } from "@/services/api";

interface ProjectTableProps {
  projects: Project[];
}

const healthLabels = {
  green: { label: "健康", class: "health-green" },
  yellow: { label: "关注", class: "health-yellow" },
  red: { label: "风险", class: "health-red" },
};

// 模拟周报完成状态
function getWeeklyReportStatus(projectId: string): "completed" | "pending" {
  // 模拟数据: 奇数ID为完成，偶数ID为未完成
  return parseInt(projectId) % 2 === 1 ? "completed" : "pending";
}

// 检查是否可以填写周报（周六24:00前）
function canSubmitWeeklyReport(): boolean {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
  const hour = now.getHours();
  // 周日或周六23:00后不可填写
  return dayOfWeek !== 0 && !(dayOfWeek === 6 && hour === 23);
}

export function ProjectTable({ projects }: ProjectTableProps) {
  const navigate = useNavigate();

  // 从API加载运营状态配置
  const [statusOptions, setStatusOptions] = useState<Array<{value: string; label: string; color: string}>>([]);

  useEffect(() => {
    const loadStatuses = async () => {
      try {
        const data = await apiClient.getOperationStatuses();
        setStatusOptions(data.map((s: any) => ({
          value: s.value || s.label,
          label: s.label,
          color: s.color,
        })));
      } catch (error) {
        console.error("Failed to load operation statuses:", error);
      }
    };
    loadStatuses();
  }, []);

  // 获取状态颜色配置
  const getStatusConfig = (status: string) => {
    const config = statusOptions.find(s => s.value === status || s.label === status);
    if (config) {
      return { color: config.color, label: config.label };
    }
    return { color: "bg-gray-100 text-gray-700", label: status || "未设置" };
  };

  // 生成模块验收状态数据（使用真实数据）
  const getModuleAcceptance = (project: Project): ModuleAcceptance[] => {
    return project.modules.map((m) => ({
      id: m.id,
      name: m.name,
      status: m.acceptanceStatus || "not_started" as "accepted" | "pending" | "not_started",
    }));
  };

  return (
    <div className="bg-card rounded-xl border border-border/50 shadow-sm overflow-hidden animate-fade-in">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">医院名称</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">运营负责人</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">模块概览</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">运营开始时间</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">运营状态</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">健康度</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">周报完成</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">验收状态</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground">操作</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => {
              const health = healthLabels[project.healthLevel];
              const weeklyStatus = getWeeklyReportStatus(project.id);
              const moduleAcceptance = getModuleAcceptance(project);
              const statusConfig = getStatusConfig(project.operationStatus || "");

              return (
                <tr
                  key={project.id}
                  className="border-b border-border/50 hover:bg-muted/20 transition-colors"
                >
                  {/* Project Name */}
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium text-sm">{project.hospitalName}</p>
                      <p className="text-xs text-muted-foreground">{project.province}</p>
                    </div>
                  </td>

                  {/* Manager */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                          {project.manager?.name?.slice(0, 1) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm">{project.manager?.name || '未分配'}</span>
                    </div>
                  </td>

                  {/* Modules - 使用 ModulePopover */}
                  <td className="py-3 px-4">
                    <ModulePopover modules={project.modules} />
                  </td>

                  {/* Launch Date - 从医院数据获取 */}
                  <td className="py-3 px-4">
                    <span className="text-sm text-muted-foreground">
                      {project.launchDate || "-"}
                    </span>
                  </td>

                  {/* Operation Status - 从医院数据获取 */}
                  <td className="py-3 px-4">
                    <Badge variant="outline" className={cn("text-xs", statusConfig.color)}>
                      {statusConfig.label}
                    </Badge>
                  </td>

                  {/* Health */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className={cn("health-dot", health.class)} />
                      <span className="text-sm">{health.label}</span>
                      {project.healthScore !== undefined && project.healthScore !== null && (
                        <span className="text-xs text-muted-foreground">({project.healthScore}分)</span>
                      )}
                    </div>
                  </td>

                  {/* Weekly Report Status */}
                  <td className="py-3 px-4">
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-xs gap-1",
                        weeklyStatus === "completed" 
                          ? "bg-success/10 text-success border-success/30" 
                          : "bg-warning/10 text-warning border-warning/30"
                      )}
                    >
                      {weeklyStatus === "completed" ? (
                        <>
                          <CheckCircle className="h-3 w-3" />
                          已完成
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3" />
                          未完成
                        </>
                      )}
                    </Badge>
                  </td>

                  {/* Acceptance Status */}
                  <td className="py-3 px-4">
                    <AcceptanceStatusPopover modules={moduleAcceptance} />
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/projects/${project.id}`)}
                        className="h-8 px-2"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        详情
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/projects/${project.id}?nav=weekly`)}
                        className="h-8 px-2"
                      >
                        <FileText className="h-4 w-4 mr-1" />
                        周报
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/projects/${project.id}?action=configure-modules`)}
                        className="h-8 px-2"
                      >
                        <Settings className="h-4 w-4 mr-1" />
                        模块配置
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {projects.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          <p>暂无匹配的医院</p>
        </div>
      )}
    </div>
  );
}
