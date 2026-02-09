import { useState, useEffect, useCallback, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Activity, TrendingUp, Calendar, Loader2, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { apiClient, ModuleFieldConfig, ModuleFieldData } from "@/services/api";
import { DynamicModuleForm } from "@/components/modules/DynamicModuleForm";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface ModuleDataEntryProps {
  moduleName: string;
  hospitalId?: string;
  hospitalName?: string;
  preselectedHospital?: boolean;
}

// 获取当前周数
function getCurrentWeekNumber() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now.getTime() - start.getTime();
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  const week = Math.ceil((diff + start.getDay() * 24 * 60 * 60 * 1000) / oneWeek);
  return { year: now.getFullYear(), week };
}

export function ModuleDataEntry({ moduleName, hospitalId, hospitalName, preselectedHospital = false }: ModuleDataEntryProps) {
  const [activeTab, setActiveTab] = useState("weekly");
  const [loading, setLoading] = useState(false);

  // 周数据
  const { year: currentYear, week: currentWeek } = getCurrentWeekNumber();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedWeek, setSelectedWeek] = useState(currentWeek);

  // 历史数据
  const [weeklyDataList, setWeeklyDataList] = useState<ModuleFieldData[]>([]);
  const [weeklyFieldConfigs, setWeeklyFieldConfigs] = useState<ModuleFieldConfig[]>([]);

  // 生成周列表 (1-52周)
  const weekOptions = Array.from({ length: 52 }, (_, i) => ({
    value: i + 1,
    label: `第${i + 1}周`,
  }));

  // 生成年份列表
  const yearOptions = [currentYear - 1, currentYear, currentYear + 1].map(y => ({
    value: y,
    label: `${y}年`,
  }));

  // 加载周数据列表
  const loadWeeklyDataList = useCallback(async () => {
    if (!hospitalId || !moduleName) return;
    try {
      setLoading(true);
      const result = await apiClient.getModuleFieldWeeklyData(hospitalId, moduleName, {
        year: selectedYear,
        limit: 52,
      });
      setWeeklyDataList(result.data || []);
    } catch (error) {
      console.error('Failed to load weekly data:', error);
    } finally {
      setLoading(false);
    }
  }, [hospitalId, moduleName, selectedYear]);

  // 加载周数据字段配置
  const loadWeeklyFieldConfigs = useCallback(async () => {
    if (!moduleName) return;
    try {
      const configs = await apiClient.getModuleFieldConfigs(moduleName, 'weekly');
      setWeeklyFieldConfigs(configs);
    } catch (error) {
      console.error('Failed to load field configs:', error);
    }
  }, [moduleName]);

  // 初始化加载
  useEffect(() => {
    if (hospitalId && moduleName) {
      loadWeeklyDataList();
      loadWeeklyFieldConfigs();
    }
  }, [hospitalId, moduleName, loadWeeklyDataList, loadWeeklyFieldConfigs]);

  // 周数据保存后的回调
  const handleWeeklySaved = () => {
    loadWeeklyDataList();
  };

  // 删除周数据
  const handleDeleteWeeklyData = async (data: ModuleFieldData) => {
    if (!hospitalId) return;
    try {
      await apiClient.deleteModuleFieldWeeklyData(data.id);
      toast.success(`已删除第${data.weekNumber}周数据`);
      await loadWeeklyDataList();
    } catch (error: any) {
      console.error('Failed to delete weekly data:', error);
      toast.error(error.response?.data?.error || "删除失败");
    }
  };

  // 编辑周数据
  const handleEditWeeklyData = (data: ModuleFieldData) => {
    setSelectedYear(data.year || currentYear);
    setSelectedWeek(data.weekNumber || currentWeek);
    setActiveTab("weekly");
    toast.info(`已切换到${data.year}年第${data.weekNumber}周，可进行修改`);
  };

  // 准备图表数据
  const chartData = useMemo(() => {
    if (weeklyDataList.length === 0 || weeklyFieldConfigs.length === 0) return [];

    // 获取非自动计算的数值字段用于图表
    const chartFields = weeklyFieldConfigs
      .filter(c => !c.isAutoCalculated && (c.dataType === 'number'))
      .slice(0, 3); // 最多显示3个字段

    return weeklyDataList
      .sort((a, b) => (a.weekNumber || 0) - (b.weekNumber || 0))
      .map(d => {
        const item: Record<string, any> = {
          name: `第${d.weekNumber}周`,
        };
        chartFields.forEach(field => {
          item[field.fieldLabel] = d.data?.[field.fieldKey] || 0;
        });
        return item;
      });
  }, [weeklyDataList, weeklyFieldConfigs]);

  // 图表颜色
  const chartColors = ['hsl(var(--primary))', 'hsl(var(--success))', 'hsl(var(--warning))'];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-lg">{moduleName} 运营数据录入</h3>
      </div>

      {/* 医院信息展示 */}
      {preselectedHospital && hospitalName && (
        <Card className="p-4 bg-primary/5 border-primary/20">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">当前医院:</span>
            <Badge variant="secondary" className="text-sm">{hospitalName}</Badge>
          </div>
        </Card>
      )}

      {hospitalId && (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="weekly">
              <Calendar className="h-4 w-4 mr-2" />
              周数据录入
            </TabsTrigger>
            <TabsTrigger value="history">
              <TrendingUp className="h-4 w-4 mr-2" />
              历史数据
            </TabsTrigger>
          </TabsList>

          {/* 周数据录入 - 使用动态表单 */}
          <TabsContent value="weekly">
            <Card className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="font-medium">周数据录入</span>
                  <Badge variant="outline" className="text-xs">
                    当前: {currentYear}年第{currentWeek}周
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={selectedYear.toString()}
                    onValueChange={(v) => setSelectedYear(Number(v))}
                  >
                    <SelectTrigger className="w-[100px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {yearOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value.toString()}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select
                    value={selectedWeek.toString()}
                    onValueChange={(v) => setSelectedWeek(Number(v))}
                  >
                    <SelectTrigger className="w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {weekOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value.toString()}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DynamicModuleForm
                hospitalId={hospitalId}
                moduleName={moduleName}
                fieldType="weekly"
                year={selectedYear}
                weekNumber={selectedWeek}
                onSaved={handleWeeklySaved}
              />
            </Card>
          </TabsContent>

          {/* 历史数据 */}
          <TabsContent value="history">
            <Card className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <span className="font-medium">历史数据</span>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>
                <Select
                  value={selectedYear.toString()}
                  onValueChange={(v) => setSelectedYear(Number(v))}
                >
                  <SelectTrigger className="w-[100px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value.toString()}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {weeklyDataList.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {loading ? "加载中..." : "暂无历史数据"}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* 柱状图 */}
                  {chartData.length > 0 && (
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                          <XAxis dataKey="name" className="text-xs" />
                          <YAxis className="text-xs" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(var(--card))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '8px'
                            }}
                          />
                          <Legend />
                          {weeklyFieldConfigs
                            .filter(c => !c.isAutoCalculated && c.dataType === 'number')
                            .slice(0, 3)
                            .map((field, index) => (
                              <Bar
                                key={field.fieldKey}
                                dataKey={field.fieldLabel}
                                fill={chartColors[index]}
                                radius={[4, 4, 0, 0]}
                              />
                            ))}
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* 数据表格 */}
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[80px]">周次</TableHead>
                          {weeklyFieldConfigs.slice(0, 6).map(field => (
                            <TableHead key={field.fieldKey} className="min-w-[100px]">
                              {field.fieldLabel}
                              {field.unit && <span className="text-muted-foreground ml-1">({field.unit})</span>}
                            </TableHead>
                          ))}
                          <TableHead className="text-right w-[100px]">操作</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {weeklyDataList.map((data) => (
                          <TableRow key={data.id}>
                            <TableCell className="font-medium">第{data.weekNumber}周</TableCell>
                            {weeklyFieldConfigs.slice(0, 6).map(field => (
                              <TableCell key={field.fieldKey}>
                                {data.data?.[field.fieldKey] !== undefined
                                  ? field.dataType === 'percentage'
                                    ? `${data.data[field.fieldKey]}%`
                                    : data.data[field.fieldKey]
                                  : '-'}
                              </TableCell>
                            ))}
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2"
                                  onClick={() => handleEditWeeklyData(data)}
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2 text-destructive hover:text-destructive"
                                  onClick={() => handleDeleteWeeklyData(data)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
