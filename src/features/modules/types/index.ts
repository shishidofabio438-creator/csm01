// 模块定义类型

// 模块定义
export interface ModuleDefinition {
  id: string;
  name: string;
  description?: string;
  linkedProjectCount: number;
  createdAt: string;
}

// 模块表单数据
export interface ModuleForm {
  name: string;
  description: string;
}

// 医院模块关联
export interface HospitalModule {
  id: string;
  hospitalId: string;
  moduleId: string;
  name: string;
  status: string;
  startDate: string;
}
