import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, CheckCircle2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { ProductConfig, DataField, BaselineField } from "@/data/productModulesConfig_v2";

interface UniversalDataEntryProps {
  productConfig: ProductConfig;
  hospitalId: string;
  hospitalName: string;
  year: number;
  onDataSaved?: (data: any) => void;
}

interface FormData {
  [key: string]: number | string;
}

interface CalculatedData {
  [key: string]: number;
}

/**
 * 通用数据录入组件
 * 支持所有产品模块的数据录入
 * 功能：
 * - 动态字段渲染
 * - 自动计算衍生指标
 * - 数据验证
 * - 多维度数据支持（基线、周、月、年）
 */
export function UniversalDataEntry({
  productConfig,
  hospitalId,
  hospitalName,
  year,
  onDataSaved,
}: UniversalDataEntryProps) {
  const [activeTab, setActiveTab] = useState<"baseline" | "weekly" | "monthly" | "annual" | "history">("baseline");
  const [isBaselineInitialized, setIsBaselineInitialized] = useState(false);

  // 基线数据
  const [baselineData, setBaselineData] = useState<FormData>({});
  const [baselineErrors, setBaselineErrors] = useState<{ [key: string]: string }>({});

  // 周数据
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [weeklyData, setWeeklyData] = useState<FormData>({});
  const [calculatedWeeklyData, setCalculatedWeeklyData] = useState<CalculatedData>({});
  const [weeklyErrors, setWeeklyErrors] = useState<{ [key: string]: string }>({});

  // 月数据
  const [selectedMonth, setSelectedMonth] = useState<number>(1);
  const [monthlyData, setMonthlyData] = useState<FormData>({});
  const [calculatedMonthlyData, setCalculatedMonthlyData] = useState<CalculatedData>({});
  const [monthlyErrors, setMonthlyErrors] = useState<{ [key: string]: string }>({});

  // 年度数据
  const [annualData, setAnnualData] = useState<FormData>({});
  const [calculatedAnnualData, setCalculatedAnnualData] = useState<CalculatedData>({});
  const [annualErrors, setAnnualErrors] = useState<{ [key: string]: string }>({});

  // 历史数据
  const [historyData, setHistoryData] = useState<any[]>([]);

  /**
   * 计算衍生指标
   */
  const calculateDerivedFields = (
    data: FormData,
    fields: DataField[],
    baselineValues?: FormData
  ): CalculatedData => {
    const calculated: CalculatedData = {};

    fields.forEach(field => {
      if (field.isCalculated && field.formula && field.dependencies) {
        try {
          // 构建计算上下文
          const context = {
            ...data,
            ...baselineValues,
            ...calculated,
          };

          // 替换公式中的变量
          let formula = field.formula;
          Object.keys(context).forEach(key => {
            const value = context[key];
            if (typeof value === 'number') {
              formula = formula.replace(new RegExp(`\\b${key}\\b`, 'g'), String(value));
            }
          });

          // 计算结果
          const result = Function('"use strict"; return (' + formula + ')')();
          calculated[field.id] = Math.round(result * 100) / 100; // 保留两位小数
        } catch (error) {
          console.error(`计算字段 ${field.id} 失败:`, error);
          calculated[field.id] = 0;
        }
      }
    });

    return calculated;
  };

  /**
   * 验证字段
   */
  const validateFields = (data: FormData, fields: (DataField | BaselineField)[]): { [key: string]: string } => {
    const errors: { [key: string]: string } = {};

    fields.forEach(field => {
      if (field.required) {
        const value = data[field.id];
        if (value === undefined || value === null || value === '') {
          errors[field.id] = `${field.name} 是必填项`;
        } else if (typeof value === 'number' && value < 0) {
          errors[field.id] = `${field.name} 不能为负数`;
        }
      }
    });

    return errors;
  };

  /**
   * 初始化基线
   */
  const handleInitializeBaseline = () => {
    const errors = validateFields(baselineData, productConfig.baselineFields);
    setBaselineErrors(errors);

    if (Object.keys(errors).length === 0) {
      setIsBaselineInitialized(true);
      toast.success('基线数据初始化成功');
    } else {
      toast.error('请填写所有必填项');
    }
  };

  /**
   * 处理周数据变化
   */
  const handleWeeklyDataChange = (fieldId: string, value: string) => {
    const numValue = value === '' ? 0 : parseFloat(value);
    const newData = { ...weeklyData, [fieldId]: numValue };
    setWeeklyData(newData);

    // 自动计算衍生指标
    const calculated = calculateDerivedFields(newData, productConfig.weeklyFields, baselineData);
    setCalculatedWeeklyData(calculated);

    // 清除该字段的错误
    if (weeklyErrors[fieldId]) {
      const newErrors = { ...weeklyErrors };
      delete newErrors[fieldId];
      setWeeklyErrors(newErrors);
    }
  };

  /**
   * 保存周数据
   */
  const handleSaveWeeklyData = () => {
    const errors = validateFields(weeklyData, productConfig.weeklyFields.filter(f => f.required && !f.isCalculated));
    setWeeklyErrors(errors);

    if (Object.keys(errors).length === 0) {
      const data = {
        id: `${productConfig.id}_${hospitalId}_${year}_w${selectedWeek}_${Date.now()}`,
        productId: productConfig.id,
        hospitalId,
        year,
        week: selectedWeek,
        weekLabel: `${year}年第${selectedWeek}周`,
        data: weeklyData,
        calculatedData: calculatedWeeklyData,
        createdAt: new Date().toISOString(),
      };

      setHistoryData([...historyData, data]);
      onDataSaved?.(data);
      toast.success(`第${selectedWeek}周数据保存成功`);

      // 重置表单
      setWeeklyData({});
      setCalculatedWeeklyData({});
    } else {
      toast.error('请填写所有必填项');
    }
  };

  /**
   * 处理月数据变化
   */
  const handleMonthlyDataChange = (fieldId: string, value: string) => {
    const numValue = value === '' ? 0 : parseFloat(value);
    const newData = { ...monthlyData, [fieldId]: numValue };
    setMonthlyData(newData);

    // 自动计算衍生指标
    const calculated = calculateDerivedFields(newData, productConfig.monthlyFields || [], baselineData);
    setCalculatedMonthlyData(calculated);

    // 清除该字段的错误
    if (monthlyErrors[fieldId]) {
      const newErrors = { ...monthlyErrors };
      delete newErrors[fieldId];
      setMonthlyErrors(newErrors);
    }
  };

  /**
   * 保存月数据
   */
  const handleSaveMonthlyData = () => {
    const errors = validateFields(
      monthlyData,
      (productConfig.monthlyFields || []).filter(f => f.required && !f.isCalculated)
    );
    setMonthlyErrors(errors);

    if (Object.keys(errors).length === 0) {
      const data = {
        id: `${productConfig.id}_${hospitalId}_${year}_m${selectedMonth}_${Date.now()}`,
        productId: productConfig.id,
        hospitalId,
        year,
        month: selectedMonth,
        monthLabel: `${year}年${selectedMonth}月`,
        data: monthlyData,
        calculatedData: calculatedMonthlyData,
        createdAt: new Date().toISOString(),
      };

      setHistoryData([...historyData, data]);
      onDataSaved?.(data);
      toast.success(`${selectedMonth}月数据保存成功`);

      // 重置表单
      setMonthlyData({});
      setCalculatedMonthlyData({});
    } else {
      toast.error('请填写所有必填项');
    }
  };

  /**
   * 处理年度数据变化
   */
  const handleAnnualDataChange = (fieldId: string, value: string) => {
    const numValue = value === '' ? 0 : parseFloat(value);
    const newData = { ...annualData, [fieldId]: numValue };
    setAnnualData(newData);

    // 自动计算衍生指标
    const calculated = calculateDerivedFields(newData, productConfig.annualFields || [], baselineData);
    setCalculatedAnnualData(calculated);

    // 清除该字段的错误
    if (annualErrors[fieldId]) {
      const newErrors = { ...annualErrors };
      delete newErrors[fieldId];
      setAnnualErrors(newErrors);
    }
  };

  /**
   * 保存年度数据
   */
  const handleSaveAnnualData = () => {
    const errors = validateFields(
      annualData,
      (productConfig.annualFields || []).filter(f => f.required && !f.isCalculated)
    );
    setAnnualErrors(errors);

    if (Object.keys(errors).length === 0) {
      const data = {
        id: `${productConfig.id}_${hospitalId}_${year}_annual_${Date.now()}`,
        productId: productConfig.id,
        hospitalId,
        year,
        yearLabel: `${year}年度`,
        data: annualData,
        calculatedData: calculatedAnnualData,
        createdAt: new Date().toISOString(),
      };

      setHistoryData([...historyData, data]);
      onDataSaved?.(data);
      toast.success('年度数据保存成功');

      // 重置表单
      setAnnualData({});
      setCalculatedAnnualData({});
    } else {
      toast.error('请填写所有必填项');
    }
  };

  /**
   * 渲染字段输入
   */
  const renderFieldInput = (
    field: DataField | BaselineField,
    value: any,
    onChange: (fieldId: string, value: string) => void,
    error?: string,
    calculatedValue?: number
  ) => {
    return (
      <div key={field.id} className="space-y-2">
        <Label htmlFor={field.id}>
          {field.name}
          {field.required && !('isCalculated' in field) && <span className="text-red-500">*</span>}
          {('isCalculated' in field) && (field as DataField).isCalculated && (
            <span className="text-xs text-gray-500 ml-2">(自动计算)</span>
          )}
        </Label>

        {('isCalculated' in field) && (field as DataField).isCalculated ? (
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={calculatedValue ?? 0}
              disabled
              className="bg-gray-50"
            />
            {field.unit && <span className="text-sm text-gray-500">{field.unit}</span>}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Input
              id={field.id}
              type="number"
              min="0"
              step="0.01"
              value={value ?? ''}
              onChange={(e) => onChange(field.id, e.target.value)}
              placeholder="请输入数值"
              className={error ? 'border-red-500' : ''}
            />
            {field.unit && <span className="text-sm text-gray-500">{field.unit}</span>}
          </div>
        )}

        {error && <p className="text-xs text-red-500">{error}</p>}
        {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="baseline">基线初始化</TabsTrigger>
          <TabsTrigger value="weekly" disabled={!isBaselineInitialized}>
            周数据录入
          </TabsTrigger>
          <TabsTrigger value="monthly" disabled={!isBaselineInitialized || !productConfig.hasMonthlyData}>
            月数据
          </TabsTrigger>
          <TabsTrigger value="annual" disabled={!isBaselineInitialized || !productConfig.hasAnnualData}>
            年度数据
          </TabsTrigger>
          <TabsTrigger value="history">历史数据</TabsTrigger>
        </TabsList>

        {/* 基线初始化 */}
        <TabsContent value="baseline" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{productConfig.name} - 基线设置</CardTitle>
              <CardDescription>为 {hospitalName} 设置 {productConfig.name} 的基线数据</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {productConfig.baselineFields.length === 0 ? (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>该产品无需设置基线数据</AlertDescription>
                </Alert>
              ) : (
                <>
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      基线数据用于计算各类使用率等关键指标，请确保数据准确
                    </AlertDescription>
                  </Alert>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {productConfig.baselineFields.map(field =>
                      renderFieldInput(field, baselineData[field.id], (fieldId, value) => {
                        setBaselineData({ ...baselineData, [fieldId]: value === '' ? 0 : parseFloat(value) });
                        if (baselineErrors[fieldId]) {
                          const newErrors = { ...baselineErrors };
                          delete newErrors[fieldId];
                          setBaselineErrors(newErrors);
                        }
                      }, baselineErrors[field.id])
                    )}
                  </div>

                  <Button onClick={handleInitializeBaseline} className="w-full" size="lg">
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    初始化基线数据
                  </Button>

                  {isBaselineInitialized && (
                    <Alert className="bg-green-50 border-green-200">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        基线数据已初始化，可以开始录入其他数据
                      </AlertDescription>
                    </Alert>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 周数据录入 */}
        <TabsContent value="weekly" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{productConfig.name} - 周数据录入</CardTitle>
              <CardDescription>录入 {hospitalName} 的周数据（W1-W52）</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="week-select">选择周数</Label>
                <select
                  id="week-select"
                  value={selectedWeek}
                  onChange={(e) => setSelectedWeek(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  {Array.from({ length: 52 }, (_, i) => i + 1).map(week => (
                    <option key={week} value={week}>
                      第{week}周
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {productConfig.weeklyFields.map(field =>
                  renderFieldInput(
                    field,
                    weeklyData[field.id],
                    handleWeeklyDataChange,
                    weeklyErrors[field.id],
                    calculatedWeeklyData[field.id]
                  )
                )}
              </div>

              <Button onClick={handleSaveWeeklyData} className="w-full" size="lg">
                <CheckCircle2 className="mr-2 h-4 w-4" />
                保存周数据
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 月数据 */}
        {productConfig.hasMonthlyData && (
          <TabsContent value="monthly" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{productConfig.name} - 月数据</CardTitle>
                <CardDescription>录入 {hospitalName} 的月度数据</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="month-select">选择月份</Label>
                  <select
                    id="month-select"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                      <option key={month} value={month}>
                        {month}月
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(productConfig.monthlyFields || []).map(field =>
                    renderFieldInput(
                      field,
                      monthlyData[field.id],
                      handleMonthlyDataChange,
                      monthlyErrors[field.id],
                      calculatedMonthlyData[field.id]
                    )
                  )}
                </div>

                <Button onClick={handleSaveMonthlyData} className="w-full" size="lg">
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  保存月数据
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* 年度数据 */}
        {productConfig.hasAnnualData && (
          <TabsContent value="annual" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{productConfig.name} - 年度数据</CardTitle>
                <CardDescription>录入 {hospitalName} 的年度汇总数据</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(productConfig.annualFields || []).map(field =>
                    renderFieldInput(
                      field,
                      annualData[field.id],
                      handleAnnualDataChange,
                      annualErrors[field.id],
                      calculatedAnnualData[field.id]
                    )
                  )}
                </div>

                <Button onClick={handleSaveAnnualData} className="w-full" size="lg">
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  保存年度数据
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* 历史数据 */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>历史数据</CardTitle>
              <CardDescription>查看 {hospitalName} 的历史数据记录</CardDescription>
            </CardHeader>
            <CardContent>
              {historyData.length === 0 ? (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>暂无历史数据</AlertDescription>
                </Alert>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b">
                      <tr>
                        <th className="text-left py-3 px-4 font-semibold">时间</th>
                        <th className="text-left py-3 px-4 font-semibold">数据类型</th>
                        <th className="text-left py-3 px-4 font-semibold">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyData.map(record => (
                        <tr key={record.id} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-4">
                            {record.weekLabel || record.monthLabel || record.yearLabel}
                          </td>
                          <td className="py-3 px-4">
                            {record.week ? '周数据' : record.month ? '月数据' : '年度数据'}
                          </td>
                          <td className="py-3 px-4">
                            <Button variant="outline" size="sm">
                              查看
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
