import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, X, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { moduleTypes } from "@/data/mockData";
import { useHospitals } from "@/hooks/useDataService";
import { TimeDimension } from "@/hooks/useOperationalData";

export interface ChartFilterState {
  startDate: Date | undefined;
  endDate: Date | undefined;
  selectedModules: string[];
  selectedHospitals: string[];
  timeDimension: TimeDimension;
  year: number;
}

interface ChartFiltersProps {
  filters: ChartFilterState;
  onChange: (filters: ChartFilterState) => void;
}

export function ChartFilters({ filters, onChange }: ChartFiltersProps) {
  const { data: hospitalsData } = useHospitals();
  const hospitals = hospitalsData || [];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  const handleModuleToggle = (module: string) => {
    const newModules = filters.selectedModules.includes(module)
      ? filters.selectedModules.filter(m => m !== module)
      : [...filters.selectedModules, module];
    onChange({ ...filters, selectedModules: newModules });
  };

  const handleHospitalToggle = (hospitalId: string) => {
    const newHospitals = filters.selectedHospitals.includes(hospitalId)
      ? filters.selectedHospitals.filter(h => h !== hospitalId)
      : [...filters.selectedHospitals, hospitalId];
    onChange({ ...filters, selectedHospitals: newHospitals });
  };

  const handleClearFilters = () => {
    onChange({
      startDate: undefined,
      endDate: undefined,
      selectedModules: [],
      selectedHospitals: [],
      timeDimension: "week",
      year: currentYear,
    });
  };

  const hasActiveFilters = 
    filters.startDate || 
    filters.endDate || 
    filters.selectedModules.length > 0 || 
    filters.selectedHospitals.length > 0;

  return (
    <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium text-sm">数据筛选</span>
        </div>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={handleClearFilters} className="h-7 text-xs">
            <X className="h-3 w-3 mr-1" />
            清除筛选
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        {/* 年份选择 */}
        <Select 
          value={filters.year.toString()} 
          onValueChange={(v) => onChange({ ...filters, year: parseInt(v) })}
        >
          <SelectTrigger className="w-[100px] h-9">
            <SelectValue placeholder="年份" />
          </SelectTrigger>
          <SelectContent>
            {years.map((year) => (
              <SelectItem key={year} value={year.toString()}>{year}年</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* 时间维度 */}
        <Select 
          value={filters.timeDimension} 
          onValueChange={(v) => onChange({ ...filters, timeDimension: v as TimeDimension })}
        >
          <SelectTrigger className="w-[90px] h-9">
            <SelectValue placeholder="维度" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">按周</SelectItem>
            <SelectItem value="month">按月</SelectItem>
            <SelectItem value="quarter">按季度</SelectItem>
            <SelectItem value="year">按年</SelectItem>
          </SelectContent>
        </Select>

        {/* 开始日期 */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "h-9 justify-start text-left font-normal",
                !filters.startDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {filters.startDate ? format(filters.startDate, "yyyy-MM-dd") : "开始日期"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0 z-50" align="start">
            <Calendar
              mode="single"
              selected={filters.startDate}
              onSelect={(date) => onChange({ ...filters, startDate: date })}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>

        <span className="text-muted-foreground self-center">至</span>

        {/* 结束日期 */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "h-9 justify-start text-left font-normal",
                !filters.endDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {filters.endDate ? format(filters.endDate, "yyyy-MM-dd") : "结束日期"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0 z-50" align="start">
            <Calendar
              mode="single"
              selected={filters.endDate}
              onSelect={(date) => onChange({ ...filters, endDate: date })}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* 模块筛选 */}
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">选择模块</p>
        <div className="flex flex-wrap gap-1.5">
          {moduleTypes.map((module) => (
            <Badge
              key={module}
              variant={filters.selectedModules.includes(module) ? "default" : "outline"}
              className="cursor-pointer text-xs"
              onClick={() => handleModuleToggle(module)}
            >
              {module}
            </Badge>
          ))}
        </div>
      </div>

      {/* 医院筛选 */}
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">选择医院 (可多选)</p>
        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
          {hospitals.slice(0, 12).map((hospital) => {
            const hospitalName = hospital.hospitalName || hospital.name || "未命名医院";
            return (
              <Badge
                key={hospital.id}
                variant={filters.selectedHospitals.includes(hospital.id) ? "default" : "outline"}
                className="cursor-pointer text-xs"
                onClick={() => handleHospitalToggle(hospital.id)}
              >
                {hospitalName.length > 6
                  ? hospitalName.substring(0, 6) + "..."
                  : hospitalName}
              </Badge>
            );
          })}
        </div>
      </div>

      {/* 活跃筛选条件显示 */}
      {hasActiveFilters && (
        <div className="pt-2 border-t">
          <p className="text-xs text-muted-foreground mb-1">当前筛选条件:</p>
          <div className="flex flex-wrap gap-1">
            {filters.startDate && (
              <Badge variant="secondary" className="text-xs">
                开始: {format(filters.startDate, "yyyy-MM-dd")}
              </Badge>
            )}
            {filters.endDate && (
              <Badge variant="secondary" className="text-xs">
                结束: {format(filters.endDate, "yyyy-MM-dd")}
              </Badge>
            )}
            {filters.selectedModules.map(m => (
              <Badge key={m} variant="secondary" className="text-xs">{m}</Badge>
            ))}
            {filters.selectedHospitals.map(h => {
              const hospital = hospitals.find(p => p.id === h);
              return (
                <Badge key={h} variant="secondary" className="text-xs">
                  {hospital?.hospitalName || h}
                </Badge>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
