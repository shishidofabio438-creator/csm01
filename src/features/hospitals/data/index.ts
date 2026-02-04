// 医院模块模拟数据
import type { Hospital, HospitalDisplay, OperationStatusOption } from '../types';
import { toHospitalDisplay } from '../types';

// 模拟医院列表（基础数据，与后端API格式一致）
const mockHospitalsBase: Hospital[] = [
  { id: "h1", name: "上海长海医院", province: "上海", region: "上海地区", manager: { id: "u1", name: "李华" }, operationStatus: "运营中", createdAt: "2024-01-01" },
  { id: "h2", name: "北京协和医院", province: "北京", region: "上海地区", manager: { id: "u2", name: "陈强" }, operationStatus: "运营中", createdAt: "2024-01-02" },
  { id: "h3", name: "广州中山大学附属第一医院", province: "广东", region: "南区", manager: { id: "u3", name: "王敏" }, operationStatus: "运营暂停", createdAt: "2024-01-03" },
  { id: "h4", name: "深圳市人民医院", province: "广东", region: "南区", manager: { id: "u4", name: "张伟" }, operationStatus: "运营排期", createdAt: "2024-01-04" },
  { id: "h5", name: "杭州市第一人民医院", province: "浙江", region: "杭州地区", manager: { id: "u1", name: "李华" }, operationStatus: "运营中", createdAt: "2024-01-05" },
  { id: "h6", name: "成都华西医院", province: "四川", region: "南区", manager: { id: "u5", name: "刘芳" }, operationStatus: "驳回/异常", createdAt: "2024-01-06" },
  { id: "h7", name: "武汉同济医院", province: "湖北", region: "上海地区", manager: { id: "u2", name: "陈强" }, operationStatus: "运营中", createdAt: "2024-01-07" },
  { id: "h8", name: "南京鼓楼医院", province: "江苏", region: "上海地区", manager: { id: "u1", name: "李华" }, operationStatus: "运营排期", createdAt: "2024-01-08" },
  { id: "h9", name: "西安交大一附院", province: "陕西", region: "北区", manager: { id: "u3", name: "王敏" }, operationStatus: "未运营", createdAt: "2024-01-09" },
  { id: "h10", name: "重庆医科大学附属第一医院", province: "重庆", region: "南区", manager: { id: "u5", name: "刘芳" }, operationStatus: "运营中", createdAt: "2024-01-10" },
  { id: "h11", name: "天津医科大学总医院", province: "天津", region: "北区", manager: { id: "u2", name: "陈强" }, operationStatus: "运营中", createdAt: "2024-01-11" },
  { id: "h12", name: "郑州大学第一附属医院", province: "河南", region: "上海地区", manager: { id: "u4", name: "张伟" }, operationStatus: "运营排期", createdAt: "2024-01-12" },
  { id: "h13", name: "沈阳盛京医院", province: "辽宁", region: "上海地区", manager: { id: "u5", name: "刘芳" }, operationStatus: "运营中", createdAt: "2024-01-13" },
];

// 导出带显示字段的医院列表
export const mockHospitals: HospitalDisplay[] = mockHospitalsBase.map((h, i) => toHospitalDisplay(h, i));

// 运营状态选项（与数据库中的聚合状态一致）
export const operationStatusOptions: OperationStatusOption[] = [
  { value: "运营中", label: "运营中", color: "bg-success/20 text-success border-success/50", colorKey: "success", isSystem: true },
  { value: "部分运营中", label: "部分运营中", color: "bg-primary/20 text-primary border-primary/50", colorKey: "primary", isSystem: true },
  { value: "运营排期", label: "运营排期", color: "bg-blue-100 text-blue-700 border-blue-400", colorKey: "blue", isSystem: true },
  { value: "运营暂停", label: "运营暂停", color: "bg-warning/20 text-warning border-warning/50", colorKey: "warning", isSystem: true },
  { value: "驳回/异常", label: "驳回/异常", color: "bg-destructive/20 text-destructive border-destructive/50", colorKey: "destructive", isSystem: true },
  { value: "未运营", label: "未运营", color: "bg-muted text-muted-foreground border-border", colorKey: "muted", isSystem: true },
];
