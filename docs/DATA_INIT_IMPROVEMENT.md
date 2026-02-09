# 数据初始化功能改进方案

## 📋 当前实现 vs 建议改进

### 当前实现（模块字段配置）

**数据结构**：
```
医院
├── 模块1（预问诊）
│   ├── 字段配置1
│   ├── 字段配置2
│   └── ...
├── 模块2（分导诊）
│   ├── 字段配置1
│   ├── 字段配置2
│   └── ...
```

**问题**：
- ❌ 每个模块有独立的字段配置
- ❌ 配置分散，难以统一管理
- ❌ 字段重复，维护成本高
- ❌ 不同模块可能有相同的字段（如"日均挂号量"）

---

### 建议改进（医院基线数据配置）⭐

**数据结构**：
```
医院基线数据（hospital_baseline_data）
├── 门诊类字段
│   ├── 日均挂号量
│   ├── 日均门诊量
│   ├── 门诊科室数
│   └── ...
├── 住院类字段
│   ├── 总床位数
│   ├── 医生量
│   ├── 护士数量
│   └── ...
├── 检验类字段
├── 体检类字段
├── 药房类字段
├── 影像类字段
├── 手术类字段
└── 护理类字段
```

**优势**：
- ✅ 统一的字段配置（47个字段）
- ✅ 按业务分类组织（8个分类）
- ✅ 医院级别的基线数据
- ✅ 易于管理和维护
- ✅ 字段可复用于多个模块

---

## 🎯 改进方案

### 方案1：完全替换（推荐）⭐

**描述**：将"数据初始化"功能改为使用医院基线数据配置

**实现**：
1. 移除模块字段配置相关代码
2. 使用医院基线数据API
3. 按分类展示字段（门诊、住院、检验等）
4. 数据保存到 `hospital_baseline_data` 表

**界面设计**：
```
┌─────────────────────────────────────────────────────┐
│ ⚙️ 数据初始化 - 测试医院1          [仅首次录入]    │
├─────────────────────────────────────────────────────┤
│ 请为医院设置基线数据，这些数据用于计算各模块的使用  │
│ 率等指标。初始化数据通常只需要在首次配置时录入。    │
│                                                     │
│ 📊 门诊类 (8个字段)                                 │
│ ┌─────────────────────────────────────────────┐   │
│ │ 日均挂号量 * (人次/天)                      │   │
│ │ [500                                    ]   │   │
│ │                                             │   │
│ │ 日均门诊量 * (人次/天)                      │   │
│ │ [800                                    ]   │   │
│ │                                             │   │
│ │ 门诊科室数 (个)                             │   │
│ │ [15                                     ]   │   │
│ └─────────────────────────────────────────────┘   │
│                                                     │
│ 🏥 住院类 (10个字段)                                │
│ ┌─────────────────────────────────────────────┐   │
│ │ 总床位数 * (张)                             │   │
│ │ [500                                    ]   │   │
│ │                                             │   │
│ │ 医生量 (人)                                 │   │
│ │ [50                                     ]   │   │
│ └─────────────────────────────────────────────┘   │
│                                                     │
│ 🧪 检验类 (5个字段)                                 │
│ 💊 药房类 (5个字段)                                 │
│ 📷 影像类 (6个字段)                                 │
│ 🔪 手术类 (5个字段)                                 │
│ 💉 护理类 (4个字段)                                 │
│                                                     │
│                            [取消] [保存初始化数据]  │
└─────────────────────────────────────────────────────┘
```

**优点**：
- ✅ 界面更清晰，按分类组织
- ✅ 数据结构更合理
- ✅ 易于扩展新字段
- ✅ 与医院基线数据管理功能一致

**缺点**：
- ⚠️ 需要修改较多代码
- ⚠️ 需要数据迁移（如果已有数据）

---

### 方案2：混合模式

**描述**：保留模块字段配置，同时支持医院基线数据

**实现**：
1. 保留现有的模块字段配置
2. 添加"医院基线数据"标签页
3. 两种数据并存

**界面设计**：
```
┌─────────────────────────────────────────────────────┐
│ ⚙️ 数据初始化 - 测试医院1                           │
├─────────────────────────────────────────────────────┤
│ [模块数据] [医院基线数据]                           │
│                                                     │
│ （当前显示：医院基线数据）                          │
│ ...                                                 │
└─────────────────────────────────────────────────────┘
```

**优点**：
- ✅ 兼容现有功能
- ✅ 渐进式改进

**缺点**：
- ❌ 功能重复
- ❌ 用户可能困惑
- ❌ 维护成本高

---

## 💡 推荐实施方案

### 推荐：方案1（完全替换）

**理由**：
1. 医院基线数据更符合业务逻辑
2. 数据结构更清晰
3. 已有完整的47个字段配置
4. 与管理后台功能一致

### 实施步骤

#### 第1步：修改API调用
```typescript
// 原来：加载模块字段配置
const baselines = await apiClient.getAllModuleFieldBaselines(id);
const allConfigs = await apiClient.getAllModuleFieldConfigs();

// 改为：加载医院基线数据
const baselineData = await apiClient.getHospitalBaselineData(id);
const fieldConfigs = await apiClient.getHospitalBaselineConfigsGrouped();
```

#### 第2步：修改数据结构
```typescript
// 原来：按模块组织
const [baselineData, setBaselineData] = useState<Record<string, Record<string, any>>>({});
const [baselineFieldConfigs, setBaselineFieldConfigs] = useState<Record<string, ModuleFieldConfig[]>>({});

// 改为：按分类组织
const [baselineData, setBaselineData] = useState<Record<string, any>>({});
const [fieldConfigsByCategory, setFieldConfigsByCategory] = useState<Record<string, HospitalBaselineConfig[]>>({});
```

#### 第3步：修改保存逻辑
```typescript
// 原来：保存到每个模块
for (const module of modulesWithAcceptance) {
  await apiClient.saveModuleFieldBaseline(id, module.name, data);
}

// 改为：保存到医院
await apiClient.saveHospitalBaselineData(id, baselineData);
```

#### 第4步：修改UI展示
```typescript
// 原来：按模块展示
{modulesWithAcceptance.map((module) => (
  <div key={module.id}>
    <h4>{module.name}</h4>
    {/* 字段表单 */}
  </div>
))}

// 改为：按分类展示
{Object.entries(fieldConfigsByCategory).map(([category, configs]) => (
  <Accordion key={category}>
    <AccordionItem value={category}>
      <AccordionTrigger>
        {getCategoryIcon(category)} {getCategoryLabel(category)} ({configs.length}个字段)
      </AccordionTrigger>
      <AccordionContent>
        {/* 字段表单 */}
      </AccordionContent>
    </AccordionItem>
  </Accordion>
))}
```

---

## 📊 数据对比

### 当前：模块字段配置
```json
{
  "预问诊": {
    "field1": "value1",
    "field2": "value2"
  },
  "分导诊": {
    "field1": "value1",
    "field2": "value2"
  }
}
```

### 改进：医院基线数据
```json
{
  "avg_daily_registration": 500,
  "avg_daily_outpatient": 800,
  "outpatient_departments": 15,
  "total_beds": 500,
  "doctor_count": 50,
  "nurse_count": 150,
  "avg_daily_lab_tests": 1200,
  "avg_daily_prescriptions": 2000,
  "avg_daily_imaging": 300,
  "avg_daily_surgeries": 20,
  "total_nurses": 200
}
```

---

## 🎯 实施建议

### 立即实施
1. ✅ 修改 `ProjectDetail.tsx` 中的数据初始化逻辑
2. ✅ 使用医院基线数据API
3. ✅ 按分类展示字段
4. ✅ 更新保存逻辑

### 后续优化
1. 🔄 添加字段搜索功能
2. 🔄 添加字段验证规则
3. 🔄 添加数据导入/导出功能
4. 🔄 添加历史记录查看

---

## 📝 总结

**当前问题**：
- 数据初始化使用模块字段配置
- 配置分散，难以管理
- 与医院基线数据功能不一致

**改进方案**：
- 使用医院基线数据配置（47个字段）
- 按业务分类组织（8个分类）
- 统一管理，易于维护

**预期效果**：
- ✅ 界面更清晰
- ✅ 数据更统一
- ✅ 维护更简单
- ✅ 用户体验更好

---

**建议**：立即实施方案1（完全替换），将数据初始化功能改为使用医院基线数据配置。

**最后更新**：2026-02-08
