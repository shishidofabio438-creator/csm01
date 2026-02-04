// 模块定义模拟数据
import type { ModuleDefinition } from '../types';

// 模拟模块定义
export const mockModuleDefinitions: ModuleDefinition[] = [
  { id: "mod1", name: "预问诊", description: "患者预问诊服务模块", linkedProjectCount: 5, createdAt: "2024-01-01" },
  { id: "mod2", name: "分导诊", description: "智能分导诊服务模块", linkedProjectCount: 4, createdAt: "2024-01-01" },
  { id: "mod3", name: "慧检", description: "智能检验解读模块", linkedProjectCount: 8, createdAt: "2024-01-01" },
  { id: "mod4", name: "病历生成", description: "智能病历生成模块", linkedProjectCount: 3, createdAt: "2024-01-02" },
  { id: "mod5", name: "智能导诊", description: "AI导诊助手模块", linkedProjectCount: 0, createdAt: "2024-01-15" },
];

/**
 * 获取模块名称列表
 */
export function getModuleNames(): string[] {
  return mockModuleDefinitions.map(m => m.name);
}
