import { useState, useEffect, useCallback, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, Save, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { apiClient, ModuleFieldConfig, ModuleFieldData } from '@/services/api';

interface DynamicModuleFormProps {
  hospitalId: string;
  moduleName: string;
  fieldType: 'weekly';
  year?: number;
  weekNumber?: number;
  onSaved?: (data: ModuleFieldData) => void;
  className?: string;
  compact?: boolean;
}

export function DynamicModuleForm({
  hospitalId,
  moduleName,
  fieldType,
  year,
  weekNumber,
  onSaved,
  className,
  compact = false,
}: DynamicModuleFormProps) {
  const [fieldConfigs, setFieldConfigs] = useState<ModuleFieldConfig[]>([]);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [baselineData, setBaselineData] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 加载字段配置
  useEffect(() => {
    const loadConfigs = async () => {
      try {
        const configs = await apiClient.getModuleFieldConfigs(moduleName, fieldType);
        setFieldConfigs(configs);
      } catch (error) {
        console.error('Failed to load field configs:', error);
        toast.error('加载字段配置失败');
      }
    };
    loadConfigs();
  }, [moduleName, fieldType]);

  // 加载现有数据
  useEffect(() => {
    const loadData = async () => {
      if (!hospitalId || !moduleName) return;

      setLoading(true);
      try {
        if (fieldType === 'weekly' && year && weekNumber) {
          // 加载医院基线数据用于计算
          const hospitalBaseline = await apiClient.getHospitalBaselineData(hospitalId);
          if (hospitalBaseline) {
            setBaselineData(hospitalBaseline.data || {});
          }

          // 加载周数据
          const result = await apiClient.getModuleFieldWeeklyData(hospitalId, moduleName, { year, weekNumber });
          const savedData = result.data && result.data.length > 0 ? result.data[0].data || {} : {};

          // 尝试从 localStorage 恢复草稿
          const draftKey = `module_draft_${hospitalId}_${moduleName}_${year}_${weekNumber}`;
          const draftData = localStorage.getItem(draftKey);
          if (draftData) {
            try {
              const draft = JSON.parse(draftData);
              const hasDraft = Object.keys(draft).length > 0;
              if (hasDraft) {
                // 合并草稿数据（草稿优先）
                setFormData({ ...savedData, ...draft });
                toast.info("已恢复未保存的草稿数据", { duration: 3000 });
              } else {
                setFormData(savedData);
              }
            } catch (e) {
              console.error('Failed to parse draft:', e);
              setFormData(savedData);
            }
          } else {
            setFormData(savedData);
          }
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [hospitalId, moduleName, fieldType, year, weekNumber]);

  // 计算自动计算字段
  const calculateField = useCallback((formula: string, data: Record<string, any>, baseline: Record<string, any>): number | null => {
    try {
      let expression = formula;

      // 替换 baseline.xxx 引用
      expression = expression.replace(/baseline\.(\w+)/g, (_, key) => {
        const value = baseline[key];
        return value !== undefined && value !== null ? String(value) : '0';
      });

      // 替换普通字段引用
      expression = expression.replace(/([a-zA-Z_]\w*)/g, (match) => {
        if (match === 'baseline') return match;
        const value = data[match];
        return value !== undefined && value !== null ? String(value) : '0';
      });

      // 安全求值
      if (!/^[\d\s+\-*/().]+$/.test(expression)) {
        return null;
      }

      // eslint-disable-next-line no-eval
      const result = eval(expression);
      return typeof result === 'number' && isFinite(result) ? result : null;
    } catch {
      return null;
    }
  }, []);

  // 计算所有自动计算字段
  const calculatedData = useMemo(() => {
    const result = { ...formData };

    for (const config of fieldConfigs) {
      if (config.isAutoCalculated && config.calculationFormula) {
        const value = calculateField(config.calculationFormula, result, baselineData);
        if (value !== null) {
          result[config.fieldKey] = config.dataType === 'percentage'
            ? Math.round(value * 100) / 100
            : Math.round(value);
        }
      }
    }

    return result;
  }, [formData, fieldConfigs, baselineData, calculateField]);

  // 自动保存草稿到 localStorage
  useEffect(() => {
    if (!hospitalId || !moduleName || !year || !weekNumber) return;

    // 防抖：延迟保存，避免频繁写入
    const timer = setTimeout(() => {
      const draftKey = `module_draft_${hospitalId}_${moduleName}_${year}_${weekNumber}`;
      // 只保存有值的字段
      const draftData: Record<string, any> = {};
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          draftData[key] = value;
        }
      });

      if (Object.keys(draftData).length > 0) {
        localStorage.setItem(draftKey, JSON.stringify(draftData));
        console.log('Draft auto-saved:', Object.keys(draftData).length, 'fields');
      }
    }, 1000); // 1秒防抖

    return () => clearTimeout(timer);
  }, [formData, hospitalId, moduleName, year, weekNumber]);

  // 处理输入变化
  const handleInputChange = (fieldKey: string, value: string) => {
    const config = fieldConfigs.find(c => c.fieldKey === fieldKey);
    let parsedValue: any = value;

    if (config?.dataType === 'number' || config?.dataType === 'percentage') {
      parsedValue = value === '' ? undefined : Number(value);
    }

    setFormData(prev => ({
      ...prev,
      [fieldKey]: parsedValue,
    }));
  };

  // 保存数据
  const handleSave = async () => {
    setSaving(true);
    try {
      if (!year || !weekNumber) {
        toast.error('请选择年份和周数');
        return;
      }

      const savedData = await apiClient.saveModuleFieldWeeklyData(hospitalId, moduleName, {
        year,
        weekNumber,
        ...calculatedData,
      });

      // 保存成功后清除草稿
      const draftKey = `module_draft_${hospitalId}_${moduleName}_${year}_${weekNumber}`;
      localStorage.removeItem(draftKey);

      toast.success('周数据保存成功');
      onSaved?.(savedData);
    } catch (error: any) {
      console.error('Failed to save data:', error);
      toast.error(error.response?.data?.error || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  // 清除草稿
  const handleClearDraft = async () => {
    if (!year || !weekNumber) return;

    const draftKey = `module_draft_${hospitalId}_${moduleName}_${year}_${weekNumber}`;
    localStorage.removeItem(draftKey);

    // 重新加载服务器数据（不刷新页面）
    try {
      setLoading(true);
      const result = await apiClient.getModuleFieldWeeklyData(hospitalId, moduleName, { year, weekNumber });
      const savedData = result.data && result.data.length > 0 ? result.data[0].data || {} : {};
      setFormData(savedData);
      toast.success("草稿已清除，已恢复为服务器保存的数据");
    } catch (error) {
      console.error('Failed to reload data:', error);
      toast.error('重新加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (fieldConfigs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        暂无字段配置
      </div>
    );
  }

  // 分离必填字段和自动计算字段
  const inputFields = fieldConfigs.filter(c => !c.isAutoCalculated);
  const calculatedFields = fieldConfigs.filter(c => c.isAutoCalculated);

  return (
    <div className={cn('space-y-4', className)}>
      {/* 输入字段 */}
      <div className={cn(
        'grid gap-4',
        compact ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      )}>
        {inputFields.map((config) => (
          <div key={config.id} className="space-y-1.5">
            <Label htmlFor={config.fieldKey} className="text-sm">
              {config.fieldLabel}
              {config.isRequired && <span className="text-destructive ml-1">*</span>}
              {config.unit && <span className="text-muted-foreground ml-1">({config.unit})</span>}
            </Label>
            <Input
              id={config.fieldKey}
              type={config.dataType === 'number' || config.dataType === 'percentage' ? 'number' : 'text'}
              min={config.dataType === 'number' || config.dataType === 'percentage' ? '0' : undefined}
              step={config.dataType === 'percentage' ? '0.01' : '1'}
              value={formData[config.fieldKey] ?? ''}
              onChange={(e) => handleInputChange(config.fieldKey, e.target.value)}
              placeholder={config.placeholder || `请输入${config.fieldLabel}`}
              className="h-9"
            />
          </div>
        ))}
      </div>

      {/* 自动计算字段 */}
      {calculatedFields.length > 0 && (
        <Card className="p-4 bg-muted/30">
          <div className="text-sm font-medium mb-3 flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            自动计算
          </div>
          <div className={cn(
            'grid gap-4',
            compact ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          )}>
            {calculatedFields.map((config) => (
              <div key={config.id} className="space-y-1.5">
                <Label className="text-sm text-muted-foreground">
                  {config.fieldLabel}
                  {config.unit && <span className="ml-1">({config.unit})</span>}
                </Label>
                <div className="h-9 px-3 py-2 bg-background border rounded-md text-sm flex items-center">
                  {calculatedData[config.fieldKey] !== undefined
                    ? config.dataType === 'percentage'
                      ? `${calculatedData[config.fieldKey]}%`
                      : calculatedData[config.fieldKey]
                    : '-'}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 保存按钮 */}
      <div className="flex items-center justify-between border-t pt-4">
        <div className="text-xs text-muted-foreground">
          💾 数据会自动保存为草稿，切换页面不会丢失
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={handleClearDraft} disabled={saving}>
            <Trash2 className="mr-2 h-4 w-4" />
            清除草稿
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                保存中...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                保存
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
