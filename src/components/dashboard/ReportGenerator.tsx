import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  FileText, 
  Download, 
  FileSpreadsheet,
  BarChart3,
  Building2,
  Layers,
  TrendingUp
} from "lucide-react";
import { OperationalRecord, TimeDimension } from "@/hooks/useOperationalData";
import { moduleTypes } from "@/data/mockData";
import { exportToExcel, type ExportColumn } from "@/lib/exportExcel";
import { toast } from "@/hooks/use-toast";

interface ReportGeneratorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  records: OperationalRecord[];
}

type ReportType = "summary" | "module" | "hospital" | "trend";

interface ReportSection {
  id: string;
  label: string;
  icon: React.ReactNode;
  enabled: boolean;
}

export function ReportGenerator({ open, onOpenChange, records }: ReportGeneratorProps) {
  const [reportType, setReportType] = useState<ReportType>("summary");
  const [timeDimension, setTimeDimension] = useState<TimeDimension>("month");
  const [generating, setGenerating] = useState(false);
  const [sections, setSections] = useState<ReportSection[]>([
    { id: "overview", label: "总体概览", icon: <BarChart3 className="h-4 w-4" />, enabled: true },
    { id: "module", label: "模块分析", icon: <Layers className="h-4 w-4" />, enabled: true },
    { id: "hospital", label: "医院分析", icon: <Building2 className="h-4 w-4" />, enabled: true },
    { id: "trend", label: "趋势分析", icon: <TrendingUp className="h-4 w-4" />, enabled: true },
  ]);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 3 }, (_, i) => currentYear - i);
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const toggleSection = (id: string) => {
    setSections(sections.map(s => 
      s.id === id ? { ...s, enabled: !s.enabled } : s
    ));
  };

  const generateSummaryReport = () => {
    const yearRecords = records.filter(r => r.year === selectedYear);
    
    // 总体统计
    const totalUsage = yearRecords.reduce((sum, r) => sum + r.usageCount, 0);
    const avgCompletion = yearRecords.length > 0 
      ? Math.round(yearRecords.reduce((sum, r) => sum + r.completionRate, 0) / yearRecords.length)
      : 0;
    const avgSatisfaction = yearRecords.length > 0
      ? Math.round(yearRecords.reduce((sum, r) => sum + r.satisfactionRate, 0) / yearRecords.length)
      : 0;

    // 按模块统计
    const moduleStats: Record<string, { usage: number; completion: number; count: number }> = {};
    yearRecords.forEach(r => {
      if (!moduleStats[r.moduleName]) {
        moduleStats[r.moduleName] = { usage: 0, completion: 0, count: 0 };
      }
      moduleStats[r.moduleName].usage += r.usageCount;
      moduleStats[r.moduleName].completion += r.completionRate;
      moduleStats[r.moduleName].count += 1;
    });

    // 按医院统计
    const hospitalStats: Record<string, { name: string; usage: number; modules: Set<string> }> = {};
    yearRecords.forEach(r => {
      if (!hospitalStats[r.hospitalId]) {
        hospitalStats[r.hospitalId] = { name: r.hospitalName, usage: 0, modules: new Set() };
      }
      hospitalStats[r.hospitalId].usage += r.usageCount;
      hospitalStats[r.hospitalId].modules.add(r.moduleName);
    });

    // 生成报告数据
    const reportData: any[] = [];

    // 概览部分
    if (sections.find(s => s.id === "overview")?.enabled) {
      reportData.push({
        报告类型: "总体概览",
        指标: "总使用量",
        数值: totalUsage,
        说明: `${selectedYear}年全年数据`,
      });
      reportData.push({
        报告类型: "总体概览",
        指标: "平均完成率",
        数值: `${avgCompletion}%`,
        说明: "所有模块平均",
      });
      reportData.push({
        报告类型: "总体概览",
        指标: "平均满意度",
        数值: `${avgSatisfaction}%`,
        说明: "所有模块平均",
      });
      reportData.push({
        报告类型: "总体概览",
        指标: "数据记录数",
        数值: yearRecords.length,
        说明: "本年度运营数据条数",
      });
    }

    // 模块分析部分
    if (sections.find(s => s.id === "module")?.enabled) {
      Object.entries(moduleStats).forEach(([moduleName, data]) => {
        reportData.push({
          报告类型: "模块分析",
          指标: moduleName,
          数值: data.usage,
          说明: `平均完成率 ${Math.round(data.completion / data.count)}%`,
        });
      });
    }

    // 医院分析部分
    if (sections.find(s => s.id === "hospital")?.enabled) {
      Object.entries(hospitalStats)
        .sort((a, b) => b[1].usage - a[1].usage)
        .slice(0, 10)
        .forEach(([_, data]) => {
          reportData.push({
            报告类型: "医院分析",
            指标: data.name,
            数值: data.usage,
            说明: `运营模块数: ${data.modules.size}`,
          });
        });
    }

    return reportData;
  };

  const generateModuleReport = () => {
    const yearRecords = records.filter(r => r.year === selectedYear);
    const reportData: any[] = [];

    moduleTypes.forEach(moduleName => {
      const moduleRecords = yearRecords.filter(r => r.moduleName === moduleName);
      if (moduleRecords.length === 0) return;

      const totalUsage = moduleRecords.reduce((sum, r) => sum + r.usageCount, 0);
      const avgCompletion = Math.round(moduleRecords.reduce((sum, r) => sum + r.completionRate, 0) / moduleRecords.length);
      const avgSatisfaction = Math.round(moduleRecords.reduce((sum, r) => sum + r.satisfactionRate, 0) / moduleRecords.length);
      const hospitals = new Set(moduleRecords.map(r => r.hospitalName));

      reportData.push({
        模块名称: moduleName,
        医院数量: hospitals.size,
        总使用量: totalUsage,
        平均完成率: `${avgCompletion}%`,
        平均满意度: `${avgSatisfaction}%`,
        数据条数: moduleRecords.length,
      });
    });

    return reportData;
  };

  const generateHospitalReport = () => {
    const yearRecords = records.filter(r => r.year === selectedYear);
    const hospitalMap: Record<string, OperationalRecord[]> = {};
    
    yearRecords.forEach(r => {
      if (!hospitalMap[r.hospitalId]) {
        hospitalMap[r.hospitalId] = [];
      }
      hospitalMap[r.hospitalId].push(r);
    });

    return Object.entries(hospitalMap)
      .map(([hospitalId, recs]) => {
        const totalUsage = recs.reduce((sum, r) => sum + r.usageCount, 0);
        const avgCompletion = Math.round(recs.reduce((sum, r) => sum + r.completionRate, 0) / recs.length);
        const modules = new Set(recs.map(r => r.moduleName));
        
        return {
          医院名称: recs[0].hospitalName,
          运营模块: Array.from(modules).join(", "),
          模块数量: modules.size,
          总使用量: totalUsage,
          平均完成率: `${avgCompletion}%`,
          数据条数: recs.length,
        };
      })
      .sort((a, b) => b.总使用量 - a.总使用量);
  };

  const generateTrendReport = () => {
    const yearRecords = records.filter(r => r.year === selectedYear);
    const groupKey = (r: OperationalRecord) => {
      switch (timeDimension) {
        case "week": return `${r.year}年第${r.week}周`;
        case "month": return `${r.year}年${r.month}月`;
        case "quarter": return `${r.year}年Q${r.quarter}`;
        case "year": return `${r.year}年`;
      }
    };

    const groups: Record<string, OperationalRecord[]> = {};
    yearRecords.forEach(r => {
      const key = groupKey(r);
      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    });

    return Object.entries(groups)
      .map(([period, recs]) => ({
        时间周期: period,
        总使用量: recs.reduce((sum, r) => sum + r.usageCount, 0),
        活跃用户: recs.reduce((sum, r) => sum + r.activeUsers, 0),
        平均完成率: `${Math.round(recs.reduce((sum, r) => sum + r.completionRate, 0) / recs.length)}%`,
        平均满意度: `${Math.round(recs.reduce((sum, r) => sum + r.satisfactionRate, 0) / recs.length)}%`,
        记录数: recs.length,
      }))
      .sort((a, b) => a.时间周期.localeCompare(b.时间周期));
  };

  const handleGenerate = () => {
    setGenerating(true);

    let data: any[];
    let filename: string;
    let columns: ExportColumn[];

    switch (reportType) {
      case "summary":
        data = generateSummaryReport();
        filename = `运营分析综合报告_${selectedYear}`;
        columns = [
          { key: "报告类型", header: "报告类型" },
          { key: "指标", header: "指标" },
          { key: "数值", header: "数值" },
          { key: "说明", header: "说明" },
        ];
        break;
      case "module":
        data = generateModuleReport();
        filename = `模块运营分析报告_${selectedYear}`;
        columns = [
          { key: "模块名称", header: "模块名称" },
          { key: "医院数量", header: "医院数量" },
          { key: "总使用量", header: "总使用量" },
          { key: "平均完成率", header: "平均完成率" },
          { key: "平均满意度", header: "平均满意度" },
          { key: "数据条数", header: "数据条数" },
        ];
        break;
      case "hospital":
        data = generateHospitalReport();
        filename = `医院运营分析报告_${selectedYear}`;
        columns = [
          { key: "医院名称", header: "医院名称" },
          { key: "运营模块", header: "运营模块" },
          { key: "模块数量", header: "模块数量" },
          { key: "总使用量", header: "总使用量" },
          { key: "平均完成率", header: "平均完成率" },
          { key: "数据条数", header: "数据条数" },
        ];
        break;
      case "trend":
        data = generateTrendReport();
        filename = `运营趋势分析报告_${selectedYear}`;
        columns = [
          { key: "时间周期", header: "时间周期" },
          { key: "总使用量", header: "总使用量" },
          { key: "活跃用户", header: "活跃用户" },
          { key: "平均完成率", header: "平均完成率" },
          { key: "平均满意度", header: "平均满意度" },
          { key: "记录数", header: "记录数" },
        ];
        break;
    }

    exportToExcel(data, columns, filename);
    
    toast({
      title: "报告生成成功",
      description: `已导出 ${filename}.csv`,
    });

    setGenerating(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            生成运营分析报告
          </DialogTitle>
          <DialogDescription>
            选择报告类型和时间范围，自动生成Excel格式的运营分析报告
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 报告类型 */}
          <div className="space-y-2">
            <Label>报告类型</Label>
            <Select value={reportType} onValueChange={(v) => setReportType(v as ReportType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="summary">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    综合分析报告
                  </div>
                </SelectItem>
                <SelectItem value="module">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4" />
                    模块分析报告
                  </div>
                </SelectItem>
                <SelectItem value="hospital">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    医院分析报告
                  </div>
                </SelectItem>
                <SelectItem value="trend">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    趋势分析报告
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 年份选择 */}
          <div className="space-y-2">
            <Label>数据年份</Label>
            <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((year) => (
                  <SelectItem key={year} value={year.toString()}>{year}年</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 趋势报告的时间维度 */}
          {reportType === "trend" && (
            <div className="space-y-2">
              <Label>时间维度</Label>
              <Select value={timeDimension} onValueChange={(v) => setTimeDimension(v as TimeDimension)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">按周统计</SelectItem>
                  <SelectItem value="month">按月统计</SelectItem>
                  <SelectItem value="quarter">按季度统计</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* 综合报告的内容选择 */}
          {reportType === "summary" && (
            <div className="space-y-2">
              <Label>报告内容</Label>
              <div className="space-y-2">
                {sections.map((section) => (
                  <div key={section.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={section.id}
                      checked={section.enabled}
                      onCheckedChange={() => toggleSection(section.id)}
                    />
                    <label
                      htmlFor={section.id}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2"
                    >
                      {section.icon}
                      {section.label}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 预览信息 */}
          <div className="p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-sm">
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              <span>将生成 CSV 格式文件，可用 Excel 打开</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              数据来源: {records.filter(r => r.year === selectedYear).length} 条运营记录
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleGenerate} disabled={generating} className="gap-2">
            <Download className="h-4 w-4" />
            {generating ? "生成中..." : "生成报告"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
