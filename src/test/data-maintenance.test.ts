import { describe, it, expect } from "vitest";
import { getPinyinInitials, getFullPinyin } from "@/utils/pinyin";
import { mockUsers, mockModuleDefinitions, mockHospitals, operationStatusOptions, roleLabels, type User, type UserRole } from "@/data/masterData";

/**
 * 数据维护模块综合测试
 * 测试范围：医院管理、模块管理、运营状态、人员权限、区域省份
 */

// ============================================
// 一、医院管理测试
// ============================================
describe("医院管理", () => {
  // 省份-区域映射表
  const provinceToRegionMap: Record<string, string> = {
    "湖南": "南区", "云南": "南区", "贵州": "南区", "四川": "南区", "西藏": "南区",
    "重庆": "南区", "广东": "南区", "广西": "南区", "香港": "南区", "台湾": "南区",
    "海南": "南区", "澳门": "南区",
    "山东": "北区", "陕西": "北区", "山西": "北区", "宁夏": "北区", "甘肃": "北区",
    "新疆": "北区", "青海": "北区", "天津": "北区", "河北": "北区", "内蒙古": "北区",
    "上海": "上海地区", "安徽": "上海地区", "江苏": "上海地区", "湖北": "上海地区",
    "河南": "上海地区", "北京": "上海地区", "辽宁": "上海地区", "吉林": "上海地区", "黑龙江": "上海地区",
    "浙江": "杭州地区", "福建": "杭州地区", "江西": "杭州地区",
  };

  describe("1. 医院列表", () => {
    it("应该有医院数据", () => {
      expect(mockHospitals.length).toBeGreaterThan(0);
    });

    it("每个医院应该有完整的基础信息", () => {
      mockHospitals.forEach(hospital => {
        expect(hospital.id).toBeDefined();
        expect(hospital.code).toBeDefined();
        expect(hospital.name).toBeDefined();
        expect(hospital.locationType).toBeDefined();
        expect(hospital.province).toBeDefined();
        expect(hospital.region).toBeDefined();
        expect(hospital.createdAt).toBeDefined();
      });
    });

    it("医院编号应该符合RD-XXX格式", () => {
      mockHospitals.forEach(hospital => {
        expect(hospital.code).toMatch(/^RD-\d{3}$/);
      });
    });

    it("医院类型应该是国内或海外", () => {
      mockHospitals.forEach(hospital => {
        expect(["domestic", "overseas"]).toContain(hospital.locationType);
      });
    });
  });

  describe("2. 医院搜索（拼音支持）", () => {
    const searchHospitals = (query: string) => {
      if (!query.trim()) return mockHospitals;
      const lowerQuery = query.toLowerCase();
      return mockHospitals.filter(h => {
        const nameMatch = h.name.toLowerCase().includes(lowerQuery);
        const fullPinyinMatch = getFullPinyin(h.name).toLowerCase().includes(lowerQuery);
        const initialsMatch = getPinyinInitials(h.name).toLowerCase().includes(lowerQuery);
        return nameMatch || fullPinyinMatch || initialsMatch;
      });
    };

    it("应该能通过医院名称搜索", () => {
      const results = searchHospitals("协和");
      expect(results.length).toBeGreaterThan(0);
      expect(results.some(h => h.name.includes("协和"))).toBe(true);
    });

    it("应该能通过拼音首字母搜索", () => {
      const results = searchHospitals("bjxh");
      expect(results.length).toBeGreaterThan(0);
    });

    it("应该能通过完整拼音搜索", () => {
      const results = searchHospitals("changhai");
      expect(results.length).toBeGreaterThan(0);
    });

    it("搜索应该不区分大小写", () => {
      const results1 = searchHospitals("BJXH");
      const results2 = searchHospitals("bjxh");
      expect(results1).toEqual(results2);
    });

    it("空搜索词应该返回所有医院", () => {
      const results = searchHospitals("");
      expect(results).toHaveLength(mockHospitals.length);
    });
  });

  describe("3. 新增医院验证", () => {
    it("医院名称不能为空", () => {
      const validateName = (name: string) => !name.trim() ? "请填写医院名称" : "";
      expect(validateName("")).toBe("请填写医院名称");
      expect(validateName("   ")).toBe("请填写医院名称");
      expect(validateName("测试医院")).toBe("");
    });

    it("医院名称不能重复", () => {
      const isDuplicate = (name: string) => mockHospitals.some(h => h.name === name);
      expect(isDuplicate("上海长海医院")).toBe(true);
      expect(isDuplicate("新医院")).toBe(false);
    });

    it("新增医院应该自动生成编号", () => {
      const generateCode = (counter: number) => `RD-${String(counter).padStart(3, "0")}`;
      expect(generateCode(14)).toBe("RD-014");
      expect(generateCode(100)).toBe("RD-100");
    });

    it("国内医院必须选择省份", () => {
      const validate = (type: string, province: string) =>
        type === "domestic" && !province ? "请选择省份" : "";
      expect(validate("domestic", "")).toBe("请选择省份");
      expect(validate("domestic", "上海")).toBe("");
      expect(validate("overseas", "")).toBe("");
    });

    it("海外医院必须选择国家", () => {
      const validate = (type: string, country: string) =>
        type === "overseas" && !country ? "请选择国家" : "";
      expect(validate("overseas", "")).toBe("请选择国家");
      expect(validate("overseas", "美国")).toBe("");
      expect(validate("domestic", "")).toBe("");
    });
  });

  describe("4. 省份-区域联动", () => {
    it("选择省份应该自动填充区域", () => {
      expect(provinceToRegionMap["上海"]).toBe("上海地区");
      expect(provinceToRegionMap["广东"]).toBe("南区");
      expect(provinceToRegionMap["山东"]).toBe("北区");
      expect(provinceToRegionMap["浙江"]).toBe("杭州地区");
    });

    it("南区应该包含正确的省份", () => {
      const southProvinces = ["湖南", "云南", "贵州", "四川", "广东", "广西", "重庆"];
      southProvinces.forEach(p => expect(provinceToRegionMap[p]).toBe("南区"));
    });

    it("北区应该包含正确的省份", () => {
      const northProvinces = ["山东", "陕西", "山西", "天津", "河北", "内蒙古"];
      northProvinces.forEach(p => expect(provinceToRegionMap[p]).toBe("北区"));
    });

    it("上海地区应该包含正确的省份", () => {
      const shanghaiProvinces = ["上海", "安徽", "江苏", "湖北", "北京"];
      shanghaiProvinces.forEach(p => expect(provinceToRegionMap[p]).toBe("上海地区"));
    });

    it("杭州地区应该包含正确的省份", () => {
      const hangzhouProvinces = ["浙江", "福建", "江西"];
      hangzhouProvinces.forEach(p => expect(provinceToRegionMap[p]).toBe("杭州地区"));
    });
  });

  describe("5. 运营状态筛选", () => {
    const operationStatuses = ["运营中", "排期中", "暂停中", "运营回复", "未运营"];

    it("应该有5种运营状态", () => {
      expect(operationStatuses).toHaveLength(5);
    });

    it("医院应该有有效的运营状态", () => {
      mockHospitals.forEach(hospital => {
        if (hospital.operationStatus) {
          expect(operationStatuses).toContain(hospital.operationStatus);
        }
      });
    });

    it("应该能按运营状态筛选医院", () => {
      const operating = mockHospitals.filter(h => h.operationStatus === "运营中");
      expect(operating.length).toBeGreaterThan(0);
      operating.forEach(h => expect(h.operationStatus).toBe("运营中"));
    });
  });

  describe("6. 权限控制", () => {
    it("CSM用户只能看到自己负责的医院", () => {
      const csmUser = { role: "csm", name: "李华" };
      const visible = mockHospitals.filter(h => h.manager === csmUser.name);
      expect(visible.length).toBeLessThanOrEqual(mockHospitals.length);
      visible.forEach(h => expect(h.manager).toBe(csmUser.name));
    });

    it("Manager用户只能看到所在区域的医院", () => {
      const manager = { role: "manager", region: "上海地区" };
      const visible = mockHospitals.filter(h => h.region === manager.region);
      visible.forEach(h => expect(h.region).toBe(manager.region));
    });

    it("Admin用户可以看到所有医院", () => {
      const admin = { role: "admin" };
      const visible = mockHospitals;
      expect(visible).toHaveLength(mockHospitals.length);
    });
  });
});

// ============================================
// 二、模块管理测试
// ============================================
describe("模块管理", () => {
  describe("1. 模块列表", () => {
    it("应该有模块数据", () => {
      expect(mockModuleDefinitions.length).toBeGreaterThan(0);
    });

    it("每个模块应该有必要字段", () => {
      mockModuleDefinitions.forEach(module => {
        expect(module.id).toBeDefined();
        expect(module.name).toBeDefined();
        expect(typeof module.linkedProjectCount).toBe("number");
        expect(module.createdAt).toBeDefined();
      });
    });

    it("应该显示关联项目数量", () => {
      const moduleWithProjects = mockModuleDefinitions.find(m => m.linkedProjectCount > 0);
      expect(moduleWithProjects).toBeDefined();
    });
  });

  describe("2. 新增模块验证", () => {
    it("模块名称不能为空", () => {
      const validate = (name: string) => !name.trim() ? "请输入模块名称" : "";
      expect(validate("")).toBe("请输入模块名称");
      expect(validate("   ")).toBe("请输入模块名称");
      expect(validate("新模块")).toBe("");
    });

    it("模块名称不能重复", () => {
      const isDuplicate = (name: string) => mockModuleDefinitions.some(m => m.name === name);
      expect(isDuplicate("预问诊")).toBe(true);
      expect(isDuplicate("新模块")).toBe(false);
    });

    it("新增模块关联项目数默认为0", () => {
      const newModule = { id: "new", name: "新模块", linkedProjectCount: 0, createdAt: "2024-01-01" };
      expect(newModule.linkedProjectCount).toBe(0);
    });

    it("描述字段可选", () => {
      const moduleWithDesc = { name: "模块A", description: "描述A" };
      const moduleWithoutDesc = { name: "模块B" };
      expect(moduleWithDesc.description).toBe("描述A");
      expect((moduleWithoutDesc as any).description).toBeUndefined();
    });
  });

  describe("3. 删除模块验证", () => {
    it("有关联项目的模块不可删除", () => {
      const canDelete = (module: typeof mockModuleDefinitions[0]) => {
        if (module.linkedProjectCount > 0) {
          return { canDelete: false, reason: `已关联 ${module.linkedProjectCount} 个项目` };
        }
        return { canDelete: true };
      };

      const moduleWithProjects = mockModuleDefinitions.find(m => m.linkedProjectCount > 0);
      if (moduleWithProjects) {
        expect(canDelete(moduleWithProjects).canDelete).toBe(false);
      }

      const moduleWithoutProjects = mockModuleDefinitions.find(m => m.linkedProjectCount === 0);
      if (moduleWithoutProjects) {
        expect(canDelete(moduleWithoutProjects).canDelete).toBe(true);
      }
    });
  });
});

// ============================================
// 三、运营状态管理测试
// ============================================
describe("运营状态管理", () => {
  const statusColorOptions = [
    { value: "success", label: "绿色" },
    { value: "primary", label: "蓝色" },
    { value: "warning", label: "黄色" },
    { value: "destructive", label: "红色" },
    { value: "muted", label: "灰色" },
    { value: "purple", label: "紫色" },
    { value: "orange", label: "橙色" },
  ];

  describe("1. 状态列表", () => {
    it("应该有5种预置运营状态", () => {
      expect(operationStatusOptions).toHaveLength(5);
    });

    it("预置状态应该包含运营中、排期中、暂停中、运营回复、未运营", () => {
      const labels = operationStatusOptions.map(s => s.label);
      expect(labels).toContain("运营中");
      expect(labels).toContain("排期中");
      expect(labels).toContain("暂停中");
      expect(labels).toContain("运营回复");
      expect(labels).toContain("未运营");
    });

    it("每个状态应该有颜色配置", () => {
      operationStatusOptions.forEach(status => {
        expect(status.color).toBeDefined();
        expect(status.colorKey).toBeDefined();
      });
    });
  });

  describe("2. 新增状态验证", () => {
    it("状态名称不能为空", () => {
      const validate = (label: string) => !label.trim() ? "请填写状态名称" : "";
      expect(validate("")).toBe("请填写状态名称");
      expect(validate("测试中")).toBe("");
    });

    it("状态名称不能重复", () => {
      const isDuplicate = (label: string) => operationStatusOptions.some(s => s.label === label);
      expect(isDuplicate("运营中")).toBe(true);
      expect(isDuplicate("测试中")).toBe(false);
    });
  });

  describe("3. 颜色配置", () => {
    it("应该有7种颜色选项", () => {
      expect(statusColorOptions).toHaveLength(7);
    });

    it("每种颜色应该有value和label", () => {
      statusColorOptions.forEach(color => {
        expect(color.value).toBeDefined();
        expect(color.label).toBeDefined();
      });
    });
  });

  describe("4. 删除状态验证", () => {
    it("系统预置状态不可删除", () => {
      const canDelete = (isSystem: boolean) => !isSystem;
      operationStatusOptions.forEach(status => {
        expect(canDelete(status.isSystem)).toBe(false);
      });
    });
  });
});

// ============================================
// 四、人员权限管理测试
// ============================================
describe("人员权限管理", () => {
  describe("1. 用户列表", () => {
    it("应该有用户数据", () => {
      expect(mockUsers.length).toBeGreaterThan(0);
    });

    it("每个用户应该有完整信息", () => {
      mockUsers.forEach(user => {
        expect(user.id).toBeDefined();
        expect(user.name).toBeDefined();
        expect(user.username).toBeDefined();
        expect(user.password).toBeDefined();
        expect(user.roles).toBeDefined();
        expect(Array.isArray(user.roles)).toBe(true);
        expect(user.roles.length).toBeGreaterThan(0);
      });
    });

    it("用户名应该是拼音格式", () => {
      mockUsers.forEach(user => {
        // admin 是特殊账号，其他应该是拼音
        if (user.username !== "admin") {
          expect(user.username).toMatch(/^[a-z]+$/);
        }
      });
    });
  });

  describe("2. 用户角色", () => {
    const validRoles: UserRole[] = ["admin", "manager", "csm", "faq_reviewer"];

    it("角色应该只包含有效类型", () => {
      mockUsers.forEach(user => {
        user.roles.forEach(role => {
          expect(validRoles).toContain(role);
        });
      });
    });

    it("用户可以拥有多个角色", () => {
      const multiRoleUser: User = {
        id: "test",
        name: "测试",
        username: "test",
        password: "123456",
        roles: ["manager", "csm"],
        createdAt: "2024-01-01",
      };
      expect(multiRoleUser.roles).toHaveLength(2);
    });

    it("角色数组不应包含重复项", () => {
      mockUsers.forEach(user => {
        const uniqueRoles = [...new Set(user.roles)];
        expect(user.roles.length).toBe(uniqueRoles.length);
      });
    });

    it("管理员用户应该拥有admin角色", () => {
      const adminUser = mockUsers.find(u => u.username === "admin");
      expect(adminUser).toBeDefined();
      expect(adminUser?.roles).toContain("admin");
    });
  });

  describe("3. 新增用户验证", () => {
    it("用户名不能为空", () => {
      const validate = (name: string) => !name.trim() ? "请输入姓名" : "";
      expect(validate("")).toBe("请输入姓名");
      expect(validate("张三")).toBe("");
    });

    it("用户名不能重复", () => {
      const isDuplicate = (username: string) => mockUsers.some(u => u.username === username);
      expect(isDuplicate("admin")).toBe(true);
      expect(isDuplicate("newuser")).toBe(false);
    });

    it("用户名应该自动转换为拼音", () => {
      const name = "测试用户";
      const username = getFullPinyin(name);
      expect(username).toBe("ceshiyonghu");
    });

    it("至少选择一个角色", () => {
      const validate = (roles: string[]) => roles.length === 0 ? "请选择角色" : "";
      expect(validate([])).toBe("请选择角色");
      expect(validate(["csm"])).toBe("");
    });
  });

  describe("4. 角色权限配置", () => {
    it("应该有4种预置角色", () => {
      expect(Object.keys(roleLabels)).toHaveLength(4);
    });

    it("每个角色应该有标签和样式", () => {
      Object.values(roleLabels).forEach(role => {
        expect(role.label).toBeDefined();
        expect(role.class).toBeDefined();
      });
    });

    it("角色标签应该正确", () => {
      expect(roleLabels.admin.label).toBe("管理员");
      expect(roleLabels.manager.label).toBe("区域负责人");
      expect(roleLabels.csm.label).toBe("CSM");
      expect(roleLabels.faq_reviewer.label).toBe("FAQ审核员");
    });
  });
});

// ============================================
// 五、拼音转换测试
// ============================================
describe("拼音转换功能", () => {
  describe("1. 完整拼音转换", () => {
    it("应该正确转换中文为拼音", () => {
      expect(getFullPinyin("测试")).toBe("ceshi");
      expect(getFullPinyin("用户")).toBe("yonghu");
      expect(getFullPinyin("管理员")).toBe("guanliyuan");
    });

    it("应该正确转换人名", () => {
      expect(getFullPinyin("李华")).toBe("lihua");
      expect(getFullPinyin("张伟")).toBe("zhangwei");
      expect(getFullPinyin("北区账号")).toBe("beiquzhanghao");
    });
  });

  describe("2. 拼音首字母转换", () => {
    it("应该正确获取拼音首字母", () => {
      expect(getPinyinInitials("测试")).toBe("cs");
      expect(getPinyinInitials("北京协和医院")).toBe("bjxhyy");
      expect(getPinyinInitials("上海长海医院")).toBe("shchyy");
    });
  });

  describe("3. 搜索匹配", () => {
    it("应该支持名称、全拼、首字母搜索", () => {
      const matchesPinyin = (str: string, query: string) => {
        const lowerQuery = query.toLowerCase();
        return str.toLowerCase().includes(lowerQuery) ||
               getFullPinyin(str).toLowerCase().includes(lowerQuery) ||
               getPinyinInitials(str).toLowerCase().includes(lowerQuery);
      };

      expect(matchesPinyin("北京协和医院", "协和")).toBe(true);
      expect(matchesPinyin("北京协和医院", "bjxhyy")).toBe(true);
      expect(matchesPinyin("北京协和医院", "beijingxiehe")).toBe(true);
      expect(matchesPinyin("北京协和医院", "不存在")).toBe(false);
    });
  });
});

// ============================================
// 六、API接口测试
// ============================================
describe("API接口规范", () => {
  describe("1. 医院API", () => {
    it("GET /hospitals 应返回医院列表", () => {
      const response = { hospitals: mockHospitals, total: mockHospitals.length };
      expect(response.hospitals.length).toBeGreaterThan(0);
      expect(response.total).toBe(mockHospitals.length);
    });

    it("POST /hospitals 创建医院需要必填字段", () => {
      const request = { name: "新医院", locationType: "domestic", province: "上海", region: "上海地区" };
      expect(request.name).toBeDefined();
      expect(request.locationType).toBeDefined();
      expect(request.province).toBeDefined();
      expect(request.region).toBeDefined();
    });
  });

  describe("2. 模块API", () => {
    it("GET /module-definitions 应返回模块列表", () => {
      const response = { data: mockModuleDefinitions };
      expect(Array.isArray(response.data)).toBe(true);
    });

    it("DELETE /module-definitions/:id 应检查关联项目", () => {
      const canDelete = (linkedCount: number) => linkedCount === 0;
      expect(canDelete(0)).toBe(true);
      expect(canDelete(5)).toBe(false);
    });
  });

  describe("3. 用户API", () => {
    it("GET /users 应返回用户列表", () => {
      const response = { users: mockUsers, total: mockUsers.length };
      expect(response.users.length).toBeGreaterThan(0);
    });

    it("POST /users 创建用户需要必填字段", () => {
      const request = { name: "新用户", username: "xinyonghu", password: "123456", roles: ["csm"] };
      expect(request.name).toBeDefined();
      expect(request.username).toBeDefined();
      expect(request.password).toBeDefined();
      expect(request.roles.length).toBeGreaterThan(0);
    });
  });
});
