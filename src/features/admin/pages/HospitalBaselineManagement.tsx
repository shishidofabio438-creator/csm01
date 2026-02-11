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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Database,
  Building2,
  Stethoscope,
  HeartPulse,
  TestTube,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { apiClient, HospitalBaselineConfig } from "@/services/api";

// 分类图标映射
const categoryIcons: Record<string, React.ReactNode> = {
  outpatient: <Building2 className="h-4 w-4" />,
  inpatient: <Stethoscope className="h-4 w-4" />,
  physical_exam: <HeartPulse className="h-4 w-4" />,
  laboratory: <TestTube className="h-4 w-4" />,
  nursing: <Stethoscope className="h-4 w-4" />,
  pharmacy: <TestTube className="h-4 w-4" />,
  imaging: <Database className="h-4 w-4" />,
  surgery: <Stethoscope className="h-4 w-4" />,
};

// 分类颜色映射
const categoryColors: Record<string, string> = {
  outpatient: "text-blue-600",
  inpatient: "text-green-600",
  physical_exam: "text-purple-600",
  laboratory: "text-orange-600",
  nursing: "text-pink-600",
  pharmacy: "text-cyan-600",
  imaging: "text-indigo-600",
  surgery: "text-red-600",
};

// 数据类型选项
const dataTypeOptions = [
  { value: "number", label: "数字" },
  { value: "text", label: "文本" },
  { value: "percentage", label: "百分比" },
];

// 单位选项
const unitOptions = [
  { value: "人", label: "人" },
  { value: "人次", label: "人次" },
  { value: "人/天", label: "人/天" },
  { value: "人/周", label: "人/周" },
  { value: "人次/天", label: "人次/天" },
  { value: "人次/周", label: "人次/周" },
  { value: "次", label: "次" },
  { value: "次/天", label: "次/天" },
  { value: "次/周", label: "次/周" },
  { value: "份", label: "份" },
  { value: "份/天", label: "份/天" },
  { value: "份/周", label: "份/周" },
  { value: "%", label: "%" },
];

interface FieldFormData {
  category: string;
  categoryLabel: string;
  fieldKey: string;
  fieldLabel: string;
  dataType: string;
  unit: string;
  placeholder: string;
  description: string;
  isRequired: boolean;
}

const defaultFormData: FieldFormData = {
  category: "outpatient",
  categoryLabel: "门诊类",
  fieldKey: "",
  fieldLabel: "",
  dataType: "number",
  unit: "",
  placeholder: "",
  description: "",
  isRequired: false,
};

// 分类选项
const categoryOptions = [
  { value: "outpatient", label: "门诊类" },
  { value: "inpatient", label: "住院类" },
  { value: "physical_exam", label: "体检类" },
  { value: "laboratory", label: "检验类" },
  { value: "nursing", label: "护理类" },
  { value: "pharmacy", label: "药房类" },
  { value: "imaging", label: "影像类" },
  { value: "surgery", label: "手术类" },
];

/**
 * 生成字段标识：使用分类前缀 + 时间戳
 */
function generateFieldKey(category: string): string {
  const timestamp = Date.now().toString(36);
  const prefixMap: Record<string, string> = {
    outpatient: 'op',
    inpatient: 'ip',
    physical_exam: 'pe',
    laboratory: 'lab',
    nursing: 'nur',
    pharmacy: 'pha',
    imaging: 'img',
    surgery: 'sur',
  };
  const prefix = prefixMap[category] || 'f';
  return `${prefix}_${timestamp}`;
}

export default function HospitalBaselineManagement() {
  const [configs, setConfigs] = useState<Record<string, HospitalBaselineConfig[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 对话框状态
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingField, setEditingField] = useState<HospitalBaselineConfig | null>(null);
  const [deletingField, setDeletingField] = useState<HospitalBaselineConfig | null>(null);
  const [formData, setFormData] = useState<FieldFormData>(defaultFormData);

  // 加载数据
  const loadData = async () => {
    setLoading(true);
    try {
      const grouped = await apiClient.getHospitalBaselineConfigsGrouped();
      setConfigs(grouped);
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

  // 打开新增对话框
  const handleAdd = (category: string, categoryLabel: string) => {
    setEditingField(null);
    const newFieldKey = generateFieldKey(category);
    setFormData({
      ...defaultFormData,
      category,
      categoryLabel,
      fieldKey: newFieldKey,
    });
    setDialogOpen(true);
  };

  // 打开编辑对话框
  const handleEdit = (field: HospitalBaselineConfig) => {
    setEditingField(field);
    setFormData({
      category: field.category,
      categoryLabel: field.categoryLabel,
      fieldKey: field.fieldKey,
      fieldLabel: field.fieldLabel,
      dataType: field.dataType,
      unit: field.unit || "",
      placeholder: field.placeholder || "",
      description: field.description || "",
      isRequired: field.isRequired,
    });
    setDialogOpen(true);
  };

  // 打开删除确认
  const handleDeleteClick = (field: HospitalBaselineConfig) => {
    setDeletingField(field);
    setDeleteDialogOpen(true);
  };

  // 保存字段配置
  const handleSave = async () => {
    if (!formData.fieldLabel) {
      toast.error("请填写显示名称");
      return;
    }

    setSaving(true);
    try {
      if (editingField) {
        await apiClient.updateHospitalBaselineConfig(editingField.id, {
          fieldLabel: formData.fieldLabel,
          dataType: formData.dataType,
          unit: formData.unit || undefined,
          placeholder: formData.placeholder || undefined,
          description: formData.description || undefined,
          isRequired: formData.isRequired,
        });
        toast.success("字段配置已更新");
      } else {
        await apiClient.createHospitalBaselineConfig({
          category: formData.category,
          categoryLabel: formData.categoryLabel,
          fieldKey: formData.fieldKey,
          fieldLabel: formData.fieldLabel,
          dataType: formData.dataType,
          unit: formData.unit || undefined,
          placeholder: formData.placeholder || undefined,
          description: formData.description || undefined,
          isRequired: formData.isRequired,
        });
        toast.success("字段配置已创建");
      }

      setDialogOpen(false);
      loadData();
    } catch (error: any) {
      console.error("Failed to save:", error);
      toast.error(error.response?.data?.error || "保存失败");
    } finally {
      setSaving(false);
    }
  };

  // 删除字段配置
  const handleDelete = async () => {
    if (!deletingField) return;

    try {
      await apiClient.deleteHospitalBaselineConfig(deletingField.id);
      toast.success("字段配置已删除");
      setDeleteDialogOpen(false);
      setDeletingField(null);
      loadData();
    } catch (error: any) {
      console.error("Failed to delete:", error);
      toast.error(error.response?.data?.error || "删除失败");
    }
  };

  // 导出配置为Excel
  const handleExport = () => {
    try {
      // 准备导出数据
      const exportData: any[] = [];

      // 遍历所有分类
      categoryOptions.forEach(category => {
        const fields = configs[category.value] || [];

        // 添加分类标题行
        exportData.push({
          '分类': category.label,
          '字段标识': '',
          '显示名称': '',
          '数据类型': '',
          '单位': '',
          '占位符': '',
          '说明': '',
          '必填': '',
          '字段数量': fields.length
        });

        // 添加该分类下的所有字段
        fields.forEach(field => {
          exportData.push({
            '分类': '',
            '字段标识': field.fieldKey,
            '显示名称': field.fieldLabel,
            '数据类型': field.dataType === 'number' ? '数字' : field.dataType === 'text' ? '文本' : field.dataType === 'percentage' ? '百分比' : field.dataType,
            '单位': field.unit || '',
            '占位符': field.placeholder || '',
            '说明': field.description || '',
            '必填': field.isRequired ? '是' : '否',
            '字段数量': ''
          });
        });

        // 添加空行分隔
        exportData.push({
          '分类': '',
          '字段标识': '',
          '显示名称': '',
          '数据类型': '',
          '单位': '',
          '占位符': '',
          '说明': '',
          '必填': '',
          '字段数量': ''
        });
      });

      // 转换为CSV格式
      const headers = ['分类', '字段标识', '显示名称', '数据类型', '单位', '占位符', '说明', '必填', '字段数量'];
      const csvContent = [
        headers.join(','),
        ...exportData.map(row =>
          headers.map(header => {
            const value = row[header] || '';
            // 如果包含逗号、换行或引号，需要用引号包裹并转义
            if (value.toString().includes(',') || value.toString().includes('\n') || value.toString().includes('"')) {
              return `"${value.toString().replace(/"/g, '""')}"`;
            }
            return value;
          }).join(',')
        )
      ].join('\n');

      // 添加BOM以支持Excel正确显示中文
      const BOM = '\uFEFF';
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

      // 创建下载链接
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `医院基线数据字段配置_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("配置已导出");
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("导出失败");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // 获取所有分类
  const allCategories = categoryOptions.map(opt => ({
    ...opt,
    fields: configs[opt.value] || [],
  }));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-primary" />
                <CardTitle>医院基线数据配置</CardTitle>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                配置医院级别的基线数据字段，作为各模块计算的分母或参考值。数据初始化只需填写一次，支持修改。
              </p>
            </div>
            <Button onClick={handleExport} variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              导出配置
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" defaultValue={categoryOptions.map(c => c.value)} className="space-y-2">
            {allCategories.map((category) => (
              <AccordionItem key={category.value} value={category.value} className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-3">
                    <span className={categoryColors[category.value]}>
                      {categoryIcons[category.value]}
                    </span>
                    <span className="font-medium">{category.label}</span>
                    <Badge variant="secondary">{category.fields.length}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4 pt-2">
                    <div className="flex justify-end">
                      <Button size="sm" onClick={() => handleAdd(category.value, category.label)}>
                        <Plus className="h-4 w-4 mr-1" />
                        添加字段
                      </Button>
                    </div>

                    {category.fields.length === 0 ? (
                      <div className="text-center py-6 text-muted-foreground border rounded-lg">
                        暂无字段配置
                      </div>
                    ) : (
                      <div className="border rounded-lg overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>字段标识</TableHead>
                              <TableHead>显示名称</TableHead>
                              <TableHead>单位</TableHead>
                              <TableHead>说明</TableHead>
                              <TableHead className="text-center">必填</TableHead>
                              <TableHead className="w-[100px]">操作</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {category.fields.map((field) => (
                              <TableRow key={field.id}>
                                <TableCell className="font-mono text-sm">
                                  {field.fieldKey}
                                </TableCell>
                                <TableCell>{field.fieldLabel}</TableCell>
                                <TableCell>{field.unit || "-"}</TableCell>
                                <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate" title={field.description}>
                                  {field.description || "-"}
                                </TableCell>
                                <TableCell className="text-center">
                                  {field.isRequired ? (
                                    <Badge variant="default" className="bg-primary">是</Badge>
                                  ) : (
                                    <span className="text-muted-foreground">否</span>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={() => handleEdit(field)}
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-destructive hover:text-destructive"
                                      onClick={() => handleDeleteClick(field)}
                                      disabled={field.isSystem}
                                      title={field.isSystem ? "系统预置字段不可删除" : "删除"}
                                    >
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
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      {/* 新增/编辑字段对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingField ? "编辑基线字段" : "新增基线字段"}
            </DialogTitle>
            <DialogDescription>
              {editingField
                ? "修改字段的显示名称、单位等属性"
                : `为"${formData.categoryLabel}"添加新的基线字段`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>显示名称 *</Label>
                <Input
                  value={formData.fieldLabel}
                  onChange={(e) =>
                    setFormData({ ...formData, fieldLabel: e.target.value })
                  }
                  placeholder="如: 平均挂号量"
                />
              </div>
              <div className="space-y-2">
                <Label>字段标识</Label>
                <Input
                  value={formData.fieldKey}
                  disabled
                  className="bg-muted text-muted-foreground"
                />
                <p className="text-xs text-muted-foreground">
                  系统自动生成
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>数据类型</Label>
                <Select
                  value={formData.dataType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, dataType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {dataTypeOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>单位</Label>
                <Select
                  value={formData.unit}
                  onValueChange={(value) =>
                    setFormData({ ...formData, unit: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择单位" />
                  </SelectTrigger>
                  <SelectContent>
                    {unitOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>字段说明</Label>
              <Input
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="描述该字段的用途"
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="isRequired"
                checked={formData.isRequired}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, isRequired: !!checked })
                }
              />
              <Label htmlFor="isRequired" className="cursor-pointer">
                必填字段
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除字段"{deletingField?.fieldLabel}"吗？此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
