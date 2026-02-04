import { useState, useMemo, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Activity, Database, TrendingUp, Calendar, Save, BarChart3, Link2 } from "lucide-react";
import { toast } from "sonner";
import {
  HospitalBaseline,
  WeeklyOperationalData,
  getCurrentWeekNumber,
  getDaysInMonth,
  calculateWeeklyRegistration,
  calculateMonthlyRegistration,
  calculateUsageRate,
  isHospitalInitialized,
  getHospitalBaseline,
  getHospitalWeeklyData,
  mockWeeklyData,
} from "@/data/operationalData";
import { mockHospitals, searchHospitals } from "@/features/hospitals";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useOperationalData } from "@/hooks/useOperationalData";

interface ModuleDataEntryProps {
  moduleName: string;
  hospitalId?: string;
  hospitalName?: string;
  preselectedHospital?: boolean;
}

export function ModuleDataEntry({ moduleName, hospitalId, hospitalName, preselectedHospital = false }: ModuleDataEntryProps) {
  const [selectedHospitalId, setSelectedHospitalId] = useState(hospitalId || "");
  const [hospitalSearch, setHospitalSearch] = useState("");
  const [activeTab, setActiveTab] = useState("weekly"); // 默认进入周数据录入

  // 初始化表单
  const [dailyRegistration, setDailyRegistration] = useState<number>(0);

  // 周数据表单
  const { year: currentYear, week: currentWeek } = getCurrentWeekNumber();
  const [weekNumber, setWeekNumber] = useState(currentWeek);
  const [departmentClicks, setDepartmentClicks] = useState<number>(0);
  const [inquiryCount, setInquiryCount] = useState<number>(0);
  const [fillRate, setFillRate] = useState<number>(0);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [completionRate, setCompletionRate] = useState<number>(0);
  
  // 使用运营数据hook实现数据同步
  const { addRecord } = useOperationalData();

  // 搜索医院
  const filteredHospitals = useMemo(() => {
    return searchHospitals(mockHospitals, hospitalSearch);
  }, [hospitalSearch]);

  // 当传入hospitalId时自动选择
  useEffect(() => {
    if (hospitalId) {
      setSelectedHospitalId(hospitalId);
    }
  }, [hospitalId]);

  // 当前医院信息
  const currentHospital = mockHospitals.find(h => h.id === selectedHospitalId);
  const isInitialized = selectedHospitalId ? isHospitalInitialized(selectedHospitalId) : false;
  const baseline = selectedHospitalId ? getHospitalBaseline(selectedHospitalId) : undefined;
  const weeklyData = selectedHospitalId ? getHospitalWeeklyData(selectedHospitalId) : [];

  // 计算值
  const weeklyRegistration = calculateWeeklyRegistration(dailyRegistration);
  const monthlyRegistration = calculateMonthlyRegistration(dailyRegistration, getDaysInMonth());
  const usageRate = baseline ? calculateUsageRate(departmentClicks, baseline.weeklyRegistration) : 0;

  // 生成周列表 (1-52周)
  const weekOptions = Array.from({ length: 52 }, (_, i) => ({
    value: i + 1,
    label: `${currentYear}年第${i + 1}周`,
  }));

  // 准备图表数据
  const chartData = weeklyData.map(d => ({
    name: `第${d.weekNumber}周`,
    科室点击量: d.departmentClicks,
    问询量: d.inquiryCount,
    完成人数: d.completedCount,
  }));

  const handleInitialize = () => {
    if (!selectedHospitalId && !preselectedHospital) {
      toast.error("请先选择医院");
      return;
    }
    if (dailyRegistration <= 0) {
      toast.error("请输入有效的日均挂号量");
      return;
    }
    toast.success(`${currentHospital?.name || hospitalName} 基线数据初始化成功`);
    setActiveTab("weekly");
  };

  const handleSaveWeeklyData = () => {
    if (!selectedHospitalId && !preselectedHospital) {
      toast.error("请先选择医院");
      return;
    }
    
    // 同步到运营数据表
    const targetHospitalId = selectedHospitalId || hospitalId || "";
    const targetHospitalName = currentHospital?.name || hospitalName || "";
    
    if (targetHospitalId && targetHospitalName) {
      const now = new Date();
      addRecord({
        hospitalId: targetHospitalId,
        hospitalName: targetHospitalName,
        moduleName: moduleName,
        year: currentYear,
        month: now.getMonth() + 1,
        week: weekNumber,
        quarter: Math.ceil((now.getMonth() + 1) / 3),
        usageCount: departmentClicks,
        activeUsers: completedCount,
        completionRate: completionRate || Math.round((completedCount / (inquiryCount || 1)) * 100),
        satisfactionRate: fillRate || 75, // 默认满意度
      });
      
      toast.success(
        <div className="space-y-1">
          <p>第{weekNumber}周数据保存成功</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Link2 className="h-3 w-3" />
            已同步到运营数据看板
          </p>
        </div>
      );
    } else {
      toast.success(`第${weekNumber}周数据保存成功`);
    }
    
    // 重置表单
    setDepartmentClicks(0);
    setInquiryCount(0);
    setFillRate(0);
    setCompletedCount(0);
    setCompletionRate(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-lg">{moduleName}运营数据录入</h3>
      </div>

      {/* 医院信息展示（预选医院模式） */}
      {preselectedHospital && hospitalName && (
        <Card className="p-4 bg-primary/5 border-primary/20">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">当前医院:</span>
            <Badge variant="secondary" className="text-sm">{hospitalName}</Badge>
            {currentHospital && (
              <>
                <Badge variant="outline">{currentHospital.province}</Badge>
                <Badge variant="outline">{currentHospital.region}</Badge>
              </>
            )}
            {isInitialized ? (
              <Badge className="bg-success/10 text-success border-success/30">已初始化</Badge>
            ) : (
              <Badge className="bg-warning/10 text-warning border-warning/30">待初始化</Badge>
            )}
          </div>
        </Card>
      )}

      {/* 医院选择（非预选模式） */}
      {!preselectedHospital && (
        <Card className="p-4">
          <Label className="text-sm font-medium">选择医院</Label>
          <div className="mt-2">
            <Input
              placeholder="搜索医院名称或拼音首字母（如 shchyy）"
              value={hospitalSearch}
              onChange={(e) => setHospitalSearch(e.target.value)}
              className="mb-2"
            />
            <Select value={selectedHospitalId} onValueChange={setSelectedHospitalId}>
              <SelectTrigger>
                <SelectValue placeholder="选择医院" />
              </SelectTrigger>
              <SelectContent>
                {filteredHospitals.map((hospital) => (
                  <SelectItem key={hospital.id} value={hospital.id}>
                    {hospital.code} - {hospital.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {currentHospital && (
            <div className="mt-3 p-3 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{currentHospital.name}</span>
                <Badge variant="outline">{currentHospital.province}</Badge>
                <Badge variant="outline">{currentHospital.region}</Badge>
                {isInitialized ? (
                  <Badge className="bg-success/10 text-success border-success/30">已初始化</Badge>
                ) : (
                  <Badge className="bg-warning/10 text-warning border-warning/30">待初始化</Badge>
                )}
              </div>
            </div>
          )}
        </Card>
      )}

      {(selectedHospitalId || preselectedHospital) && (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="init">
              <Database className="h-4 w-4 mr-2" />
              数据初始化
            </TabsTrigger>
            <TabsTrigger value="weekly">
              <Calendar className="h-4 w-4 mr-2" />
              周数据录入
            </TabsTrigger>
            <TabsTrigger value="history">
              <TrendingUp className="h-4 w-4 mr-2" />
              历史数据
            </TabsTrigger>
          </TabsList>

          {/* 数据初始化 */}
          <TabsContent value="init">
            <Card className="p-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    {isInitialized ? "已完成初始化，可修改基线数据" : "首次录入需要设置基线数据"}
                  </p>
                  {isInitialized && (
                    <Badge className="bg-success/10 text-success border-success/30">已初始化</Badge>
                  )}
                </div>
                
                {isInitialized && baseline && (
                  <div className="p-3 bg-muted/30 rounded-lg text-sm">
                    <p>当前基线：日均 {baseline.dailyRegistration} | 周 {baseline.weeklyRegistration} | 月 {baseline.monthlyRegistration}</p>
                  </div>
                )}
                
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label>日平均挂号量 *</Label>
                    <Input
                      type="number"
                      value={dailyRegistration || baseline?.dailyRegistration || ""}
                      onChange={(e) => setDailyRegistration(Number(e.target.value))}
                      placeholder="输入日均挂号量"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>周挂号量（自动计算）</Label>
                    <Input
                      type="number"
                      value={dailyRegistration ? weeklyRegistration : baseline?.weeklyRegistration || 0}
                      disabled
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground">= 日均 × 7</p>
                  </div>
                  <div className="space-y-2">
                    <Label>月挂号量（自动计算）</Label>
                    <Input
                      type="number"
                      value={dailyRegistration ? monthlyRegistration : baseline?.monthlyRegistration || 0}
                      disabled
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground">= 日均 × {getDaysInMonth()}天</p>
                  </div>
                </div>

                <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                  <p className="text-sm">
                    <strong>基线数据说明：</strong>周门诊挂号量将作为基线（参考数据），用于计算用户端使用率等指标
                  </p>
                </div>

                <Button onClick={handleInitialize} className="w-full gap-2">
                  <Save className="h-4 w-4" />
                  {isInitialized ? "更新基线数据" : "确认初始化"}
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* 周数据录入 */}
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
                    value={weekNumber.toString()} 
                    onValueChange={(v) => setWeekNumber(Number(v))}
                  >
                    <SelectTrigger className="w-[180px]">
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
                  <Button variant="outline" size="sm" className="gap-1">
                    <Save className="h-3 w-3" />
                    修改
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>科室入口点击量（人数）*</Label>
                  <Input
                    type="number"
                    value={departmentClicks || ""}
                    onChange={(e) => setDepartmentClicks(Number(e.target.value))}
                    placeholder="输入科室入口点击量"
                  />
                </div>
                <div className="space-y-2">
                  <Label>用户端使用率（自动计算）</Label>
                  <Input
                    type="text"
                    value={`${usageRate}%`}
                    disabled
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">
                    = 科室点击量 / 周基线挂号量({baseline?.weeklyRegistration || 0})
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>问询量（人数）*</Label>
                  <Input
                    type="number"
                    value={inquiryCount || ""}
                    onChange={(e) => setInquiryCount(Number(e.target.value))}
                    placeholder="输入问询量"
                  />
                </div>
                <div className="space-y-2">
                  <Label>填写率 (%)</Label>
                  <Input
                    type="number"
                    value={fillRate || ""}
                    onChange={(e) => setFillRate(Number(e.target.value))}
                    placeholder="输入填写率"
                    max={100}
                  />
                </div>
                <div className="space-y-2">
                  <Label>完成预问诊人数 *</Label>
                  <Input
                    type="number"
                    value={completedCount || ""}
                    onChange={(e) => setCompletedCount(Number(e.target.value))}
                    placeholder="输入完成人数"
                  />
                </div>
                <div className="space-y-2">
                  <Label>完成率 (%)</Label>
                  <Input
                    type="number"
                    value={completionRate || ""}
                    onChange={(e) => setCompletionRate(Number(e.target.value))}
                    placeholder="输入完成率"
                    max={100}
                  />
                </div>
              </div>

              <Button onClick={handleSaveWeeklyData} className="w-full mt-4 gap-2">
                <Save className="h-4 w-4" />
                保存第{weekNumber}周数据
              </Button>
            </Card>
          </TabsContent>

          {/* 历史数据 */}
          <TabsContent value="history">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="font-medium">历史数据</span>
              </div>
              
              {weeklyData.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  暂无历史数据
                </div>
              ) : (
                <div className="space-y-6">
                  {/* 柱状图 */}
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
                        <Bar dataKey="科室点击量" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="问询量" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="完成人数" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* 数据表格 - 支持编辑删除 */}
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>周次</TableHead>
                        <TableHead>科室点击量</TableHead>
                        <TableHead>使用率</TableHead>
                        <TableHead>问询量</TableHead>
                        <TableHead>完成人数</TableHead>
                        <TableHead>完成率</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {weeklyData.map((data) => (
                        <TableRow key={data.id}>
                          <TableCell>{data.weekLabel}</TableCell>
                          <TableCell>{data.departmentClicks}</TableCell>
                          <TableCell>{data.userUsageRate}%</TableCell>
                          <TableCell>{data.inquiryCount}</TableCell>
                          <TableCell>{data.completedCount}</TableCell>
                          <TableCell>{data.completionRate}%</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-7 px-2 text-xs"
                                onClick={() => {
                                  setWeekNumber(data.weekNumber);
                                  setDepartmentClicks(data.departmentClicks);
                                  setInquiryCount(data.inquiryCount);
                                  setFillRate(data.fillRate);
                                  setCompletedCount(data.completedCount);
                                  setCompletionRate(data.completionRate);
                                  setActiveTab("weekly");
                                  toast.info(`已加载第${data.weekNumber}周数据，可进行修改`);
                                }}
                              >
                                修改
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                                onClick={() => {
                                  toast.success(`已删除第${data.weekNumber}周数据`);
                                }}
                              >
                                删除
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
