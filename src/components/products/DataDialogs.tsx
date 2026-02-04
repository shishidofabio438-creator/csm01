import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { DataField } from "@/data/productModulesConfig_v2";

interface DataEditDialogProps {
  isOpen: boolean;
  title: string;
  description?: string;
  fields: DataField[];
  data: { [key: string]: number };
  calculatedData?: { [key: string]: number };
  onSave: (data: { [key: string]: number }) => void;
  onClose: () => void;
}

/**
 * 数据编辑对话框
 * 用于编辑各类数据
 */
export function DataEditDialog({
  isOpen,
  title,
  description,
  fields,
  data,
  calculatedData = {},
  onSave,
  onClose,
}: DataEditDialogProps) {
  const [formData, setFormData] = useState<{ [key: string]: number }>(data);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const handleFieldChange = (fieldId: string, value: string) => {
    const numValue = value === '' ? 0 : parseFloat(value);
    setFormData(prev => ({ ...prev, [fieldId]: numValue }));

    // 清除该字段的错误
    if (errors[fieldId]) {
      const newErrors = { ...errors };
      delete newErrors[fieldId];
      setErrors(newErrors);
    }
  };

  const handleSave = () => {
    // 验证必填字段
    const newErrors: { [key: string]: string } = {};
    fields.forEach(field => {
      if (field.required && !field.isCalculated) {
        const value = formData[field.id];
        if (value === undefined || value === null || value === '') {
          newErrors[field.id] = `${field.name} 是必填项`;
        } else if (typeof value === 'number' && value < 0) {
          newErrors[field.id] = `${field.name} 不能为负数`;
        }
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error('请填写所有必填项');
      return;
    }

    onSave(formData);
    setFormData(data);
    setErrors({});
    onClose();
  };

  const handleClose = () => {
    setFormData(data);
    setErrors({});
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <div className="space-y-4 max-h-96 overflow-y-auto">
          {fields.map(field => (
            <div key={field.id} className="space-y-2">
              <Label htmlFor={field.id}>
                {field.name}
                {field.required && !field.isCalculated && <span className="text-red-500">*</span>}
                {field.isCalculated && <span className="text-xs text-gray-500 ml-2">(自动计算)</span>}
              </Label>

              {field.isCalculated ? (
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={calculatedData[field.id] ?? 0}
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
                    value={formData[field.id] ?? ''}
                    onChange={(e) => handleFieldChange(field.id, e.target.value)}
                    placeholder="请输入数值"
                    className={errors[field.id] ? 'border-red-500' : ''}
                  />
                  {field.unit && <span className="text-sm text-gray-500">{field.unit}</span>}
                </div>
              )}

              {errors[field.id] && (
                <p className="text-xs text-red-500">{errors[field.id]}</p>
              )}
              {field.description && (
                <p className="text-xs text-gray-500">{field.description}</p>
              )}
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            取消
          </Button>
          <Button onClick={handleSave}>
            <CheckCircle2 className="w-4 h-4 mr-2" />
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * 数据详情对话框
 * 用于查看数据详情
 */
interface DataDetailDialogProps {
  isOpen: boolean;
  title: string;
  description?: string;
  fields: DataField[];
  data: { [key: string]: number };
  calculatedData?: { [key: string]: number };
  onClose: () => void;
}

export function DataDetailDialog({
  isOpen,
  title,
  description,
  fields,
  data,
  calculatedData = {},
  onClose,
}: DataDetailDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <div className="space-y-4 max-h-96 overflow-y-auto">
          {fields.map(field => {
            const value = field.isCalculated ? calculatedData[field.id] : data[field.id];
            return (
              <div key={field.id} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">{field.name}</p>
                  {field.description && (
                    <p className="text-xs text-gray-500 mt-1">{field.description}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold">
                    {value ?? 0}
                    {field.unit && <span className="text-sm text-gray-500 ml-1">{field.unit}</span>}
                  </p>
                  {field.isCalculated && (
                    <p className="text-xs text-gray-500 mt-1">自动计算</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button onClick={onClose}>关闭</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
