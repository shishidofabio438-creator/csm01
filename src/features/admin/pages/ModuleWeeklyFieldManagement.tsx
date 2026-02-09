import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Settings2,
  Calendar,
  Calculator,
} from "lucide-react";
import { toast } from "sonner";
import { apiClient, ModuleFieldConfig } from "@/services/api";
import { moduleDefinitionApi } from "../services/adminApi";

const dataTypeOptions = [
  { value: "number", label: "数字" },
  { value: "text", label: "文本" },
  { value: "percentage", label: "百分比" },
  { value: "date", label: "日期" },
];

// 单位选项
const unitOptions = [
  { value: "人", label: "人" },
  { value: "人数", label: "人数" },
  { value: "人次", label: "人次" },
  { value: "次", label: "次" },
  { value: "份", label: "份" },
  { value: "条", label: "条" },
  { value: "%", label: "%" },
];

interface FieldFormData {
  moduleName: string;
  fieldKey: string;
  fieldLabel: string;
  dataType: "number" | "text" | "percentage" | "date";
  isRequired: boolean;
  isAutoCalculated: boolean;
  calculationFormula: string;
  dependsOn: string;
  unit: string;
  placeholder: string;
}

const defaultFormData: FieldFormData = {
  moduleName: "",
  fieldKey: "",
  fieldLabel: "",
  dataType: "number",
  isRequired: false,
  isAutoCalculated: false,
  calculationFormula: "",
  dependsOn: "",
  unit: "",
  placeholder: "",
};

/**
 * 生成字段标识：使用模块名首字母 + 时间戳
 */
function generateFieldKey(moduleName: string): string {
  const timestamp = Date.now().toString(36);
  const prefix = moduleName ? moduleName.substring(0, 2) : 'f';
  return `${prefix}_${timestamp}`;
}

/**
 * 将中文公式转换为字段标识公式
 * 例如: (发送医生人数 / 完成预问诊人数) * 100 => (sent_to_doctor_count / completed_count) * 100
 */
function convertFormulaToFieldKeys(
  formula: string,
  fieldConfigs: ModuleFieldConfig[],
  baselineConfigs: Array<{ fieldKey: string; fieldLabel: string }>
): { formula: string; dependsOn: string } {
  if (!formula) return { formula: '', dependsOn: '' };

  let convertedFormula = formula;
  const dependencies: string[] = [];

  // 替换基线字段（中文名称 -> baseline.fieldKey）
  for (const config of baselineConfigs) {
    const regex = new RegExp(config.fieldLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    if (regex.test(convertedFormula)) {
      convertedFormula = convertedFormula.replace(regex, `baseline.${config.fieldKey}`);
      dependencies.push(`baseline.${config.fieldKey}`);
    }
  }

  // 替换周数据字段（中文名称 -> fieldKey）
  for (const config of fieldConfigs) {
    const regex = new RegExp(config.fieldLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    if (regex.test(convertedFormula)) {
      convertedFormula = convertedFormula.replace(regex, config.fieldKey);
      dependencies.push(config.fieldKey);
    }
  }

  return {
    formula: convertedFormula,
    dependsOn: dependencies.join(','),
  };
}

/**
 * 将字段标识公式转换为中文显示公式
 */
function convertFormulaToLabels(
  formula: string,
  fieldConfigs: ModuleFieldConfig[],
  baselineConfigs: Array<{ fieldKey: string; fieldLabel: string }>
): string {
  if (!formula) return '';

  let displayFormula = formula;

  // 替换基线字段（baseline.fieldKey -> 中文名称）
  for (const config of baselineConfigs) {
    const regex = new RegExp(`baseline\\.${config.fieldKey}`, 'g');
    displayFormula = displayFormula.replace(regex, config.fieldLabel);
  }

  // 替换周数据字段（fieldKey -> 中文名称）
  for (const config of fieldConfigs) {
    const regex = new RegExp(`\\b${config.fieldKey}\\b`, 'g');
    displayFormula = displayFormula.replace(regex, config.fieldLabel);
  }

  return displayFormula;
}

/**
 * 模块周数据字段配置
 * 配置各模块的周数据录入字段，支持自动计算（可引用医院基线数据）
 */
export default function ModuleWeeklyFieldManagement() {
  const [configs, setConfigs] = useState<Record<string, ModuleFieldConfig[]>>({});
  const [moduleNames, setModuleNames] = useState<string[]>([]);
  const [selectedModule, setSelectedModule] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [baselineConfigs, setBaselineConfigs] = useState<Array<{ fieldKey: string; fieldLabel: string }>>([]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingField, setEditingField] = useState<ModuleFieldConfig | null>(null);
  const [deletingField, setDeletingField] = useState<ModuleFieldConfig | null>(null);
  const [formData, setFormData] = useState<FieldFormData>(defaultFormData);
  const [displayFormula, setDisplayFormula] = useState<string>("");

  const loadData = async () => {
    setLoading(true);
    try {
      const moduleDefinitions = await moduleDefinitionApi.getAll();
      const modules = moduleDefinitions.map((m: any) => m.name);
      setModuleNames(modules);

      const allConfigs = await apiClient.getAllModuleFieldConfigs();
      // 只取 weekly 类型的配置
      const weeklyConfigs: Record<string, ModuleFieldConfig[]> = {};
      for (const [name, cfg] of Object.entries(allConfigs)) {
        weeklyConfigs[name] = (cfg as any).weekly || [];
      }
      setConfigs(weeklyConfigs);

      // 加载医院基线字段配置
      try {
        const baselineConfigsData = await apiClient.getHospitalBaselineConfigs();
        setBaselineConfigs(baselineConfigsData.map((c: any) => ({
          fieldKey: c.fieldKey,
          fieldLabel: c.fieldLabel,
        })));
      } catch (e) {
        console.warn('Failed to load baseline configs:', e);
      }

      if (!selectedModule && modules.length > 0) {
        setSelectedModule(modules[0]);
      }
    } catch (error) {
      console.error("Failed to load configs:", error);
      toast.error("加载配置失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = () => {
    setEditingField(null);
    const newFieldKey = generateFieldKey(selectedModule);
    setFormData({ ...defaultFormData, moduleName: selectedModule, fieldKey: newFieldKey });
    setDisplayFormula("");
    setDialogOpen(true);
  };

  const handleEdit = (field: ModuleFieldConfig) => {
    setEditingField(field);
    // 将存储的公式转换为中文显示
    const displayFormulaText = convertFormulaToLabels(
      field.calculationFormula || "",
      currentFields,
      baselineConfigs
    );
    setFormData({
      moduleName: field.moduleName,
      fieldKey: field.fieldKey,
      fieldLabel: field.fieldLabel,
      dataType: field.dataType,
      isRequired: field.isRequired,
      isAutoCalculated: field.isAutoCalculated,
      calculationFormula: field.calculationFormula || "",
      dependsOn: field.dependsOn || "",
      unit: field.unit || "",
      placeholder: field.placeholder || "",
    });
    setDisplayFormula(displayFormulaText);
    setDialogOpen(true);
  };

  const handleDeleteClick = (field: ModuleFieldConfig) => {
    setDeletingField(field);
    setDeleteDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.fieldLabel) {
      toast.error("请填写显示名称");
      return;
    }

    // 如果是自动计算字段，将中文公式转换为字段标识公式
    let finalFormula = formData.calculationFormula;
    let finalDependsOn = formData.dependsOn;
    if (formData.isAutoCalculated && displayFormula) {
      const converted = convertFormulaToFieldKeys(displayFormula, currentFields, baselineConfigs);
      finalFormula = converted.formula;
      finalDependsOn = converted.dependsOn;
    }

    setSaving(true);
    try {
      if (editingField) {
        await apiClient.updateModuleFieldConfig(editingField.id, {
          fieldLabel: formData.fieldLabel,
          dataType: formData.dataType,
          isRequired: formData.isRequired,
          isAutoCalculated: formData.isAutoCalculated,
          calculationFormula: finalFormula || undefined,
          dependsOn: finalDependsOn || undefined,
          unit: formData.unit || undefined,
          placeholder: formData.placeholder || undefined,
        });
        toast.success("字段配置已更新");
      } else {
        await apiClient.createModuleFieldConfig({
          moduleName: formData.moduleName,
          fieldType: "weekly",
          fieldKey: formData.fieldKey,
          fieldLabel: formData.fieldLabel,
          dataType: formData.dataType,
          isRequired: formData.isRequired,
          isAutoCalculated: formData.isAutoCalculated,
          calculationFormula: finalFormula || undefined,
          dependsOn: finalDependsOn || undefined,
          sortOrder: 0,
          unit: formData.unit || undefined,
          placeholder: formData.placeholder || undefined,
        });
        toast.success("字段配置已创建");
      }
      setDialogOpen(false);
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "保存失败");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingField) return;
    try {
      await apiClient.deleteModuleFieldConfig(deletingField.id);
      toast.success("字段配置已删除");
      setDeleteDialogOpen(false);
      setDeletingField(null);
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "删除失败");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentFields = selectedModule ? (configs[selectedModule] || []) : [];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <CardTitle>模块周数据字段配置</CardTitle>
          </div>
          <p className="text-sm text-muted-foreground">
            配置各模块的周数据录入字段。自动计算字段可使用中文名称编写公式。
          </p>
        </CardHeader>
        <CardContent>
          {moduleNames.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Settings2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>暂无模块</p>
              <p className="text-sm mt-1">请先在"模块管理"中添加模块</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Label>选择模块：</Label>
                  <Select value={selectedModule} onValueChange={setSelectedModule}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="选择模块" />
                    </SelectTrigger>
                    <SelectContent>
                      {moduleNames.map((name) => (
                        <SelectItem key={name} value={name}>{name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button size="sm" onClick={handleAdd}>
                  <Plus className="h-4 w-4 mr-1" />
                  添加字段
                </Button>
              </div>

              {currentFields.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground border rounded-lg">
                  暂无字段配置，点击上方按钮添加
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>显示名称</TableHead>
                        <TableHead>数据类型</TableHead>
                        <TableHead>单位</TableHead>
                        <TableHead className="text-center">必填</TableHead>
                        <TableHead className="text-center">自动计算</TableHead>
                        <TableHead>计算公式</TableHead>
                        <TableHead className="w-[100px]">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentFields.map((field) => (
                        <TableRow key={field.id}>
                          <TableCell className="font-medium">{field.fieldLabel}</TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {dataTypeOptions.find((o) => o.value === field.dataType)?.label}
                            </Badge>
                          </TableCell>
                          <TableCell>{field.unit || "-"}</TableCell>
                          <TableCell className="text-center">
                            {field.isRequired ? <Badge>是</Badge> : <span className="text-muted-foreground">否</span>}
                          </TableCell>
                          <TableCell className="text-center">
                            {field.isAutoCalculated ? (
                              <Badge variant="secondary"><Calculator className="h-3 w-3 mr-1" />是</Badge>
                            ) : <span className="text-muted-foreground">否</span>}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate" title={field.calculationFormula ? convertFormulaToLabels(field.calculationFormula, currentFields, baselineConfigs) : ''}>
                            {field.isAutoCalculated && field.calculationFormula
                              ? convertFormulaToLabels(field.calculationFormula, currentFields, baselineConfigs)
                              : "-"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(field)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteClick(field)} disabled={field.isSystem}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 新增/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingField ? "编辑字段配置" : "新增字段配置"}</DialogTitle>
            <DialogDescription>
              {editingField ? "修改字段属性" : "为模块添加周数据字段"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>显示名称 *</Label>
                <Input value={formData.fieldLabel} onChange={(e) => setFormData({ ...formData, fieldLabel: e.target.value })} placeholder="如: 周使用量" />
              </div>
              <div className="space-y-2">
                <Label>数据类型</Label>
                <Select value={formData.dataType} onValueChange={(v: any) => setFormData({ ...formData, dataType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {dataTypeOptions.map((opt) => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>单位</Label>
                <Select value={formData.unit} onValueChange={(v) => setFormData({ ...formData, unit: v })}>
                  <SelectTrigger><SelectValue placeholder="选择单位" /></SelectTrigger>
                  <SelectContent>
                    {unitOptions.map((opt) => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>字段标识</Label>
                <Input value={formData.fieldKey} disabled className="bg-muted text-muted-foreground" />
                <p className="text-xs text-muted-foreground">系统自动生成</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Checkbox id="isRequired" checked={formData.isRequired} onCheckedChange={(c) => setFormData({ ...formData, isRequired: !!c })} />
                <Label htmlFor="isRequired">必填</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="isAutoCalc" checked={formData.isAutoCalculated} onCheckedChange={(c) => setFormData({ ...formData, isAutoCalculated: !!c })} />
                <Label htmlFor="isAutoCalc">自动计算</Label>
              </div>
            </div>
            {formData.isAutoCalculated && (
              <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
                <div className="space-y-2">
                  <Label>计算公式（使用中文字段名称）</Label>
                  <Input
                    value={displayFormula}
                    onChange={(e) => setDisplayFormula(e.target.value)}
                    placeholder="如: (发送医生人数 / 完成预问诊人数) * 100"
                  />
                  <p className="text-xs text-muted-foreground">
                    直接使用字段的中文名称编写公式，支持 +、-、*、/、() 运算符
                  </p>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">可用的周数据字段：</Label>
                  <div className="flex flex-wrap gap-1">
                    {currentFields.filter(f => !f.isAutoCalculated).map(f => (
                      <Badge
                        key={f.id}
                        variant="outline"
                        className="cursor-pointer hover:bg-primary/10 text-xs"
                        onClick={() => setDisplayFormula(prev => prev + f.fieldLabel)}
                      >
                        {f.fieldLabel}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">可用的医院基线字段：</Label>
                  <div className="flex flex-wrap gap-1">
                    {baselineConfigs.map(c => (
                      <Badge
                        key={c.fieldKey}
                        variant="secondary"
                        className="cursor-pointer hover:bg-secondary/80 text-xs"
                        onClick={() => setDisplayFormula(prev => prev + c.fieldLabel)}
                      >
                        {c.fieldLabel}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>确定要删除字段"{deletingField?.fieldLabel}"吗？</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
