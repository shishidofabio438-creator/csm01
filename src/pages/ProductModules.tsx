import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UniversalDataEntry } from "@/components/products/UniversalDataEntry";
import { getAllProducts, getProductConfig } from "@/data/productModulesConfig_v2";
import { useHospitals } from "@/hooks/useDataService";
import {
  LineChart,
  Line,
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
} from "recharts";
import { Activity, TrendingUp, Users, Target, CheckCircle2, Database } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  trend?: "up" | "down";
  trendValue?: number;
  description?: string;
  icon?: React.ReactNode;
}

function MetricCard({ title, value, unit, trend, trendValue, description, icon }: MetricCardProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-base text-gray-500">{title}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold">{value}</span>
              {unit && <span className="text-base text-gray-500">{unit}</span>}
            </div>
            {description && <p className="text-sm text-gray-400">{description}</p>}
          </div>
          {icon && <div className="text-gray-300">{icon}</div>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ProductModulesPage() {
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>("");
  const [selectedProductId, setSelectedProductId] = useState<string>("triage-system");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [savedData, setSavedData] = useState<any[]>([]);

  // 使用API加载医院数据
  const { data: hospitalsData, loading: hospitalsLoading } = useHospitals();
  const hospitals = hospitalsData || [];
  const selectedHospital = hospitals.find((p: any) => p.id === selectedHospitalId);
  const selectedProduct = getProductConfig(selectedProductId);
  const allProducts = getAllProducts();

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  const handleDataSaved = (data: any) => {
    setSavedData([...savedData, data]);
  };

  // 模拟数据用于图表展示
  const mockChartData = [
    { week: "W1", value: 45, rate: 32 },
    { week: "W2", value: 52, rate: 35 },
    { week: "W3", value: 48, rate: 33 },
    { week: "W4", value: 61, rate: 38 },
    { week: "W5", value: 55, rate: 36 },
  ];

  const mockPieData = [
    { name: "已使用", value: 65, color: "#3b82f6" },
    { name: "未使用", value: 35, color: "#e5e7eb" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">产品模块运营数据中心</h1>
            <p className="text-gray-500 text-base mt-1">统一的多产品数据录入和管理平台</p>
          </div>
        </div>

        {/* 选择器 */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 医院选择 */}
              <div className="space-y-2">
                <label className="text-base font-medium">选择医院</label>
                <Select value={selectedHospitalId} onValueChange={setSelectedHospitalId}>
                  <SelectTrigger className="h-11 text-base">
                    <SelectValue placeholder="请选择医院" />
                  </SelectTrigger>
                  <SelectContent>
                    {hospitals.map((project: any) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.hospitalName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 产品选择 */}
              <div className="space-y-2">
                <label className="text-base font-medium">选择产品</label>
                <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                  <SelectTrigger className="h-11 text-base">
                    <SelectValue placeholder="请选择产品" />
                  </SelectTrigger>
                  <SelectContent>
                    {allProducts.map(product => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 年份选择 */}
              <div className="space-y-2">
                <label className="text-base font-medium">选择年份</label>
                <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                  <SelectTrigger className="h-11 text-base">
                    <SelectValue placeholder="请选择年份" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map(year => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}年
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 产品信息卡片 */}
        {selectedProduct && (
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold text-blue-900">{selectedProduct.name}</h2>
                  <p className="text-base text-blue-700 mt-1">{selectedProduct.description}</p>
                  <div className="flex gap-4 mt-4">
                    <Badge variant="outline" className="text-sm">
                      <Database className="w-4 h-4 mr-1" />
                      基线字段: {selectedProduct.baselineFields.length}
                    </Badge>
                    <Badge variant="outline" className="text-sm">
                      <Activity className="w-4 h-4 mr-1" />
                      周数据字段: {selectedProduct.weeklyFields.length}
                    </Badge>
                    {selectedProduct.hasMonthlyData && (
                      <Badge variant="outline" className="text-sm">
                        <TrendingUp className="w-4 h-4 mr-1" />
                        月数据字段: {selectedProduct.monthlyFields?.length || 0}
                      </Badge>
                    )}
                    {selectedProduct.hasAnnualData && (
                      <Badge variant="outline" className="text-sm">
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                        年度数据字段: {selectedProduct.annualFields?.length || 0}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 关键指标卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="周平均使用量"
            value="1,250"
            unit="人次"
            icon={<Activity className="h-8 w-8" />}
            description="本周平均使用量"
          />
          <MetricCard
            title="使用率"
            value="35.7"
            unit="%"
            icon={<TrendingUp className="h-8 w-8" />}
            description="相比基线的使用率"
          />
          <MetricCard
            title="完成率"
            value="78.9"
            unit="%"
            icon={<CheckCircle2 className="h-8 w-8" />}
            description="用户完成度"
          />
          <MetricCard
            title="活跃用户"
            value="856"
            unit="人"
            icon={<Users className="h-8 w-8" />}
            description="本周活跃用户数"
          />
        </div>

        {/* 数据可视化 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 周趋势图 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">周数据趋势</CardTitle>
              <CardDescription className="text-base">最近5周的数据变化趋势</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={mockChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#3b82f6"
                    name="使用量"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="#10b981"
                    name="使用率(%)"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 使用率分布 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">使用分布</CardTitle>
              <CardDescription className="text-base">用户使用情况分布</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={mockPieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {mockPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* 数据录入区域 */}
        {selectedProduct && selectedHospital && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">数据录入</CardTitle>
              <CardDescription className="text-base">
                为 {selectedHospital?.hospitalName || selectedHospital?.name} 录入 {selectedProduct.name} 的运营数据
              </CardDescription>
            </CardHeader>
            <CardContent>
              <UniversalDataEntry
                productConfig={selectedProduct}
                hospitalId={selectedHospitalId}
                hospitalName={selectedHospital?.hospitalName || selectedHospital?.name || ""}
                year={selectedYear}
                onDataSaved={handleDataSaved}
              />
            </CardContent>
          </Card>
        )}

        {/* 数据统计 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">数据统计</CardTitle>
            <CardDescription className="text-base">本年度数据录入统计</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-600">{savedData.length}</p>
                <p className="text-base text-gray-600 mt-1">已录入数据条数</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">
                  {savedData.filter(d => d.week).length}
                </p>
                <p className="text-base text-gray-600 mt-1">周数据</p>
              </div>
              <div className="text-center p-4 bg-yellow-50 rounded-lg">
                <p className="text-2xl font-bold text-yellow-600">
                  {savedData.filter(d => d.month).length}
                </p>
                <p className="text-base text-gray-600 mt-1">月数据</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <p className="text-2xl font-bold text-purple-600">
                  {savedData.filter(d => !d.week && !d.month).length}
                </p>
                <p className="text-base text-gray-600 mt-1">年度数据</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
