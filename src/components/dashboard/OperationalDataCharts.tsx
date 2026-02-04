import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { OperationalRecord, TimeDimension } from "@/hooks/useOperationalData";
import { moduleTypes } from "@/data/mockData";
import { ChartFilters, ChartFilterState } from "./ChartFilters";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(210, 70%, 50%)",
  "hsl(150, 60%, 45%)",
  "hsl(280, 60%, 55%)",
];

interface OperationalDataChartsProps {
  records: OperationalRecord[];
  timeDimension: TimeDimension;
}

export function OperationalDataCharts({ records, timeDimension: defaultTimeDimension }: OperationalDataChartsProps) {
  const currentYear = new Date().getFullYear();
  
  const [filters, setFilters] = useState<ChartFilterState>({
    startDate: undefined,
    endDate: undefined,
    selectedModules: [],
    selectedHospitals: [],
    timeDimension: defaultTimeDimension,
    year: currentYear,
  });

  // 根据筛选条件过滤数据
  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      // 年份过滤
      if (r.year !== filters.year) return false;
      
      // 日期范围过滤
      if (filters.startDate || filters.endDate) {
        const recordDate = new Date(r.createdAt);
        if (filters.startDate && recordDate < filters.startDate) return false;
        if (filters.endDate && recordDate > filters.endDate) return false;
      }
      
      // 模块过滤
      if (filters.selectedModules.length > 0 && !filters.selectedModules.includes(r.moduleName)) {
        return false;
      }
      
      // 医院过滤
      if (filters.selectedHospitals.length > 0 && !filters.selectedHospitals.includes(r.hospitalId)) {
        return false;
      }
      
      return true;
    });
  }, [records, filters]);
  // 按模块统计
  const moduleData = useMemo(() => {
    const stats: Record<string, { totalUsage: number; avgCompletion: number; avgSatisfaction: number; count: number }> = {};
    
    filteredRecords.forEach(r => {
      if (!stats[r.moduleName]) {
        stats[r.moduleName] = { totalUsage: 0, avgCompletion: 0, avgSatisfaction: 0, count: 0 };
      }
      stats[r.moduleName].totalUsage += r.usageCount;
      stats[r.moduleName].avgCompletion += r.completionRate;
      stats[r.moduleName].avgSatisfaction += r.satisfactionRate;
      stats[r.moduleName].count += 1;
    });

    return Object.entries(stats).map(([name, data]) => ({
      name,
      使用量: data.totalUsage,
      完成率: Math.round(data.avgCompletion / data.count),
      满意度: Math.round(data.avgSatisfaction / data.count),
    }));
  }, [filteredRecords]);

  // 按医院统计
  const hospitalData = useMemo(() => {
    const stats: Record<string, { name: string; totalUsage: number; moduleCount: Set<string> }> = {};
    
    filteredRecords.forEach(r => {
      if (!stats[r.hospitalId]) {
        stats[r.hospitalId] = { name: r.hospitalName, totalUsage: 0, moduleCount: new Set() };
      }
      stats[r.hospitalId].totalUsage += r.usageCount;
      stats[r.hospitalId].moduleCount.add(r.moduleName);
    });

    return Object.values(stats)
      .map(data => ({
        name: data.name.length > 8 ? data.name.substring(0, 8) + "..." : data.name,
        fullName: data.name,
        使用量: data.totalUsage,
        模块数: data.moduleCount.size,
      }))
      .sort((a, b) => b.使用量 - a.使用量)
      .slice(0, 10);
  }, [filteredRecords]);

  // 模块占比（饼图）
  const modulePieData = useMemo(() => {
    const stats: Record<string, number> = {};
    filteredRecords.forEach(r => {
      stats[r.moduleName] = (stats[r.moduleName] || 0) + r.usageCount;
    });
    return Object.entries(stats).map(([name, value]) => ({ name, value }));
  }, [filteredRecords]);

  // 时间趋势数据
  const trendData = useMemo(() => {
    const groupKey = (r: OperationalRecord) => {
      switch (filters.timeDimension) {
        case "week": return `第${r.week}周`;
        case "month": return `${r.month}月`;
        case "quarter": return `Q${r.quarter}`;
        case "year": return `${r.year}年`;
      }
    };

    const groups: Record<string, { period: string; 使用量: number; 完成率: number; count: number }> = {};
    
    filteredRecords.forEach(r => {
      const key = groupKey(r);
      if (!groups[key]) {
        groups[key] = { period: key, 使用量: 0, 完成率: 0, count: 0 };
      }
      groups[key].使用量 += r.usageCount;
      groups[key].完成率 += r.completionRate;
      groups[key].count += 1;
    });

    return Object.values(groups)
      .map(g => ({
        period: g.period,
        使用量: g.使用量,
        平均完成率: Math.round(g.完成率 / g.count),
      }))
      .sort((a, b) => {
        // 简单排序
        const numA = parseInt(a.period.replace(/\D/g, ""));
        const numB = parseInt(b.period.replace(/\D/g, ""));
        return numA - numB;
      })
      .slice(-12);
  }, [filteredRecords, filters.timeDimension]);

  // 雷达图数据 - 模块综合评分
  const radarData = useMemo(() => {
    return moduleData.map(m => ({
      module: m.name,
      完成率: m.完成率,
      满意度: m.满意度,
      使用活跃度: Math.min(100, Math.round(m.使用量 / 1000)),
    }));
  }, [moduleData]);

  // 总计数据
  const totalStats = useMemo(() => {
    const total = filteredRecords.reduce((sum, r) => sum + r.usageCount, 0);
    const avgCompletion = filteredRecords.length > 0 
      ? Math.round(filteredRecords.reduce((sum, r) => sum + r.completionRate, 0) / filteredRecords.length) 
      : 0;
    const avgSatisfaction = filteredRecords.length > 0 
      ? Math.round(filteredRecords.reduce((sum, r) => sum + r.satisfactionRate, 0) / filteredRecords.length) 
      : 0;
    return { total, avgCompletion, avgSatisfaction, recordCount: filteredRecords.length };
  }, [filteredRecords]);

  return (
    <div className="space-y-4">
      {/* 筛选器 */}
      <ChartFilters filters={filters} onChange={setFilters} />

      {/* 汇总指标 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">总使用量</p>
          <p className="text-2xl font-bold">{totalStats.total.toLocaleString()}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">平均完成率</p>
          <p className="text-2xl font-bold text-success">{totalStats.avgCompletion}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">平均满意度</p>
          <p className="text-2xl font-bold text-primary">{totalStats.avgSatisfaction}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">数据条数</p>
          <p className="text-2xl font-bold">{totalStats.recordCount}</p>
        </Card>
      </div>

      <Tabs defaultValue="bar" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="bar">柱状图</TabsTrigger>
          <TabsTrigger value="pie">饼图</TabsTrigger>
          <TabsTrigger value="line">趋势图</TabsTrigger>
          <TabsTrigger value="hospital">医院对比</TabsTrigger>
          <TabsTrigger value="radar">雷达图</TabsTrigger>
        </TabsList>

        {/* 模块柱状图 */}
        <TabsContent value="bar">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">各模块使用量对比</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={moduleData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--card))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="使用量" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 模块占比饼图 */}
        <TabsContent value="pie">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">模块使用量占比</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={modulePieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="hsl(var(--primary))"
                    dataKey="value"
                  >
                    {modulePieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--card))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => [value.toLocaleString(), "使用量"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 趋势图 */}
        <TabsContent value="line">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">使用量趋势</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--card))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="使用量" 
                    stroke="hsl(var(--primary))" 
                    fill="hsl(var(--primary)/0.2)" 
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 医院对比 */}
        <TabsContent value="hospital">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">医院使用量TOP10</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={hospitalData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--card))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number, name: string) => [value.toLocaleString(), name]}
                  />
                  <Legend />
                  <Bar dataKey="使用量" fill="hsl(var(--success))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 雷达图 */}
        <TabsContent value="radar">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">模块综合评分</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis dataKey="module" tick={{ fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} />
                  <Radar 
                    name="完成率" 
                    dataKey="完成率" 
                    stroke="hsl(var(--success))" 
                    fill="hsl(var(--success)/0.3)" 
                    fillOpacity={0.6} 
                  />
                  <Radar 
                    name="满意度" 
                    dataKey="满意度" 
                    stroke="hsl(var(--primary))" 
                    fill="hsl(var(--primary)/0.3)" 
                    fillOpacity={0.6} 
                  />
                  <Legend />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--card))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
