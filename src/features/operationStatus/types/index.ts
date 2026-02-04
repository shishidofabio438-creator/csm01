// 运营状态类型定义

// 运营状态类型
export type OperationStatus = "运营中" | "排期中" | "暂停中" | "运营回复" | "未运营";

// 运营状态选项
export interface OperationStatusOption {
  value: string;
  label: string;
  color: string;
  colorKey: string;
  isSystem: boolean;
}

// 运营状态表单
export interface StatusForm {
  label: string;
  colorKey: string;
}

// 颜色选项
export interface ColorOption {
  value: string;
  label: string;
  class: string;
}
