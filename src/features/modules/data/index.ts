// 模块定义模拟数据（与数据库 module_definitions 表保持一致）
import type { ModuleDefinition } from '../types';

// 模拟模块定义
export const mockModuleDefinitions: ModuleDefinition[] = [
  { id: "mod1", name: "预问诊", description: "患者预问诊系统，支持科室入口点击、问询、完成预问诊等数据录入", linkedProjectCount: 5, createdAt: "2024-01-01" },
  { id: "mod2", name: "分导诊", description: "智能分导诊系统，支持使用量、点击量、对话量、挂号量等数据录入", linkedProjectCount: 4, createdAt: "2024-01-01" },
  { id: "mod3", name: "智慧检验", description: "智能检验系统，支持AI解读、转诊等数据录入", linkedProjectCount: 8, createdAt: "2024-01-01" },
  { id: "mod4", name: "门诊病历生成", description: "门诊病历生成系统，支持病历使用量统计", linkedProjectCount: 3, createdAt: "2024-01-02" },
  { id: "mod5", name: "住院病历质控", description: "住院病历质量控制系统，支持入院记录、首次病程、出院记录等数据录入", linkedProjectCount: 6, createdAt: "2024-01-15" },
  { id: "mod6", name: "病情分析", description: "病情分析系统，支持疾病分析、用药记录、手术记录等数据录入", linkedProjectCount: 0, createdAt: "2024-01-15" },
  { id: "mod7", name: "住院病历生成", description: "住院病历生成系统，支持入院记录、首程记录、出院记录、疾病证明书等数据录入", linkedProjectCount: 0, createdAt: "2024-01-15" },
  { id: "mod8", name: "AI总检", description: "AI总检系统，支持总检报告生成、词条生成等数据录入", linkedProjectCount: 0, createdAt: "2024-01-15" },
];

/**
 * 获取模块名称列表
 */
export function getModuleNames(): string[] {
  return mockModuleDefinitions.map(m => m.name);
}
