import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { HealthLevel } from "@/types/models";
import { apiClient } from "@/services/api";

interface ProjectFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  region: string;
  onRegionChange: (value: string) => void;
  manager: string;
  onManagerChange: (value: string) => void;
  status: string;
  onStatusChange: (value: string) => void;
  health: string;
  onHealthChange: (value: string) => void;
  acceptance?: string;
  onAcceptanceChange?: (value: string) => void;
}

const healthOptions: { value: HealthLevel; label: string }[] = [
  { value: "green", label: "🟢 健康" },
  { value: "yellow", label: "🟡 关注" },
  { value: "red", label: "🔴 风险" },
];

const acceptanceOptions = [
  { value: "accepted", label: "✅ 已验收" },
  { value: "pending", label: "⏳ 待验收" },
  { value: "not_started", label: "⬜ 未开始" },
];

export function ProjectFilters({
  search,
  onSearchChange,
  region,
  onRegionChange,
  manager,
  onManagerChange,
  status,
  onStatusChange,
  health,
  onHealthChange,
  acceptance = "all",
  onAcceptanceChange,
}: ProjectFiltersProps) {
  // 动态数据状态
  const [regions, setRegions] = useState<{ id: string; name: string }[]>([]);
  const [managers, setManagers] = useState<{ id: string; name: string }[]>([]);
  const [statusOptions, setStatusOptions] = useState<{ value: string; label: string }[]>([]);

  // 加载区域列表
  useEffect(() => {
    const loadRegions = async () => {
      try {
        const data = await apiClient.getRegions();
        setRegions(data.filter((r: any) => r.is_active));
      } catch (error) {
        console.error("Failed to load regions:", error);
      }
    };
    loadRegions();
  }, []);

  // 加载负责人列表
  useEffect(() => {
    const loadManagers = async () => {
      try {
        const data = await apiClient.getUsers();
        setManagers(data);
      } catch (error) {
        console.error("Failed to load managers:", error);
      }
    };
    loadManagers();
  }, []);

  // 加载运营状态列表
  useEffect(() => {
    const loadStatuses = async () => {
      try {
        const data = await apiClient.getOperationStatuses();
        setStatusOptions(data.map((s: any) => ({
          value: s.value || s.label,
          label: s.label,
        })));
      } catch (error) {
        console.error("Failed to load operation statuses:", error);
      }
    };
    loadStatuses();
  }, []);

  return (
    <div className="bg-card rounded-xl border border-border/50 shadow-sm p-4 animate-fade-in">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {/* Search */}
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="搜索医院名称..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Region */}
        <Select value={region} onValueChange={onRegionChange}>
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="选择区域" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border z-50">
            <SelectItem value="all">全部区域</SelectItem>
            {regions.map((r) => (
              <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Manager */}
        <Select value={manager} onValueChange={onManagerChange}>
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="选择负责人" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border z-50">
            <SelectItem value="all">全部负责人</SelectItem>
            {managers.map((m) => (
              <SelectItem key={m.id} value={m.name}>{m.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Status - 从数据库动态获取 */}
        <Select value={status} onValueChange={onStatusChange}>
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="运营状态" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border z-50">
            <SelectItem value="all">全部状态</SelectItem>
            {statusOptions.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Health */}
        <Select value={health} onValueChange={onHealthChange}>
          <SelectTrigger className="bg-background">
            <SelectValue placeholder="健康度" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border z-50">
            <SelectItem value="all">全部健康度</SelectItem>
            {healthOptions.map((h) => (
              <SelectItem key={h.value} value={h.value}>{h.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Acceptance Status */}
        {onAcceptanceChange && (
          <Select value={acceptance} onValueChange={onAcceptanceChange}>
            <SelectTrigger className="bg-background">
              <SelectValue placeholder="验收状态" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border z-50">
              <SelectItem value="all">全部验收</SelectItem>
              {acceptanceOptions.map((a) => (
                <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
}
