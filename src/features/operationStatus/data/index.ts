// 运营状态模拟数据
import type { OperationStatusOption, ColorOption } from '../types';

// 运营状态选项
export const operationStatusOptions: OperationStatusOption[] = [
  { value: "运营中", label: "运营中", color: "bg-success/20 text-success border-success/50", colorKey: "success", isSystem: true },
  { value: "排期中", label: "排期中", color: "bg-primary/20 text-primary border-primary/50", colorKey: "primary", isSystem: true },
  { value: "暂停中", label: "暂停中", color: "bg-warning/20 text-warning border-warning/50", colorKey: "warning", isSystem: true },
  { value: "运营回复", label: "运营回复", color: "bg-destructive/20 text-destructive border-destructive/50", colorKey: "destructive", isSystem: true },
  { value: "未运营", label: "未运营", color: "bg-muted text-muted-foreground border-border", colorKey: "muted", isSystem: true },
];

// 颜色选项配置
export const statusColorOptions: ColorOption[] = [
  { value: "success", label: "绿色", class: "bg-success/30 text-success border-success/60 font-medium" },
  { value: "primary", label: "蓝色", class: "bg-primary/30 text-primary border-primary/60 font-medium" },
  { value: "warning", label: "黄色", class: "bg-yellow-100 text-yellow-700 border-yellow-400 font-medium" },
  { value: "destructive", label: "红色", class: "bg-destructive/30 text-destructive border-destructive/60 font-medium" },
  { value: "muted", label: "灰色", class: "bg-gray-200 text-gray-700 border-gray-400 font-medium" },
  { value: "purple", label: "紫色", class: "bg-purple-100 text-purple-700 border-purple-400 font-medium" },
  { value: "orange", label: "橙色", class: "bg-orange-100 text-orange-700 border-orange-400 font-medium" },
];

// 区域选项
export const regionOptions = [
  "全国",
  "南区",
  "北区",
  "上海地区",
  "杭州地区",
];
