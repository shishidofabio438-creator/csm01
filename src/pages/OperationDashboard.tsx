import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ModuleTrendChart } from "@/components/dashboard/ModuleTrendChart";
import { OperationalDataTable } from "@/components/dashboard/OperationalDataTable";
import { OperationalDataCharts } from "@/components/dashboard/OperationalDataCharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, TrendingUp, Building2, Database, LineChart, PieChart } from "lucide-react";
import { moduleTypes, calculateStats } from "@/data/mockData";
import { useHospitals } from "@/hooks/useDataService";
import { useOperationalData, TimeDimension } from "@/hooks/useOperationalData";

export default function OperationDashboard() {
  // 使用API加载医院数据
  const { data: hospitals = [], loading: hospitalsLoading } = useHospitals();
  const stats = calculateStats(hospitals);
  const [activeTab, setActiveTab] = useState("data");
  const [selectedTrendModule, setSelectedTrendModule] = useState<string>(moduleTypes[0]);
  const [trendDimension, setTrendDimension] = useState<TimeDimension>("week");
  
  const { getTrendData, records } = useOperationalData();
  
  const handleTrendDataChange = (moduleName: string, dimension: TimeDimension) => {
    setSelectedTrendModule(moduleName);
    setTrendDimension(dimension);
    setActiveTab("trends");
  };

  // 获取各模块的趋势数据
  const getTrendDataForModule = (moduleName: string) => {
    const result = getTrendData(moduleName, trendDimension);
    return result;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-7 w-7 text-primary" />
            运营数据看板
          </h1>
          <p className="text-muted-foreground text-base mt-1">
            L1 决策层 · 各业务模块运营数据趋势分析与维护
          </p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Building2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalHospitals}</p>
                <p className="text-sm text-muted-foreground">医院总数</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10">
                <TrendingUp className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalModules}</p>
                <p className="text-sm text-muted-foreground">运营模块总数</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10">
                <BarChart3 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.verifiedHospitals}</p>
                <p className="text-sm text-muted-foreground">已验收医院</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-warning/10">
                <TrendingUp className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{moduleTypes.length}</p>
                <p className="text-sm text-muted-foreground">业务模块类型</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid h-12">
            <TabsTrigger value="data" className="gap-2 text-base px-4 py-2">
              <Database className="h-5 w-5" />
              运营数据
            </TabsTrigger>
            <TabsTrigger value="charts" className="gap-2 text-base px-4 py-2">
              <PieChart className="h-5 w-5" />
              可视化图表
            </TabsTrigger>
            <TabsTrigger value="trends" className="gap-2 text-base px-4 py-2">
              <LineChart className="h-5 w-5" />
              趋势分析
            </TabsTrigger>
          </TabsList>

          <TabsContent value="data" className="space-y-4 mt-4">
            <OperationalDataTable onTrendDataChange={handleTrendDataChange} />
          </TabsContent>
          <TabsContent value="charts" className="space-y-4 mt-4">
            <OperationalDataCharts records={records} timeDimension={trendDimension} />
          </TabsContent>

          <TabsContent value="trends" className="space-y-4 mt-4">
            {/* 趋势图头部 */}
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">业务模块运营趋势</h3>
              <div className="flex items-center gap-2">
                {moduleTypes.map((moduleName) => {
                  const { hospitals } = getTrendDataForModule(moduleName);
                  return (
                    <Badge
                      key={moduleName}
                      variant={selectedTrendModule === moduleName ? "default" : "outline"}
                      className="text-sm cursor-pointer"
                      onClick={() => setSelectedTrendModule(moduleName)}
                    >
                      {moduleName}: {hospitals.length}家
                    </Badge>
                  );
                })}
              </div>
            </div>
            <p className="text-base text-muted-foreground -mt-2">
              按运营模块横向比较各医院的运营数据（数据来源：运营数据表）
            </p>
            
            {/* 趋势图展示 */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {moduleTypes.map((moduleName) => {
                const { data, hospitals } = getTrendDataForModule(moduleName);
                if (hospitals.length === 0) return null;
                
                return (
                  <ModuleTrendChart
                    key={moduleName}
                    moduleName={moduleName}
                    data={data}
                    hospitals={hospitals}
                  />
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
