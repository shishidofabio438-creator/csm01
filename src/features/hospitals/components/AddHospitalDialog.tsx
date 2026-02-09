import { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Search } from "lucide-react";
import { regionOptions as regions } from "@/data/masterData";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useModuleDefinitions } from "@/hooks/useDataService";
import { apiClient } from "@/services/api";

// 从医院模块导入
import type { Hospital } from "../types";
import {
  countryOptions,
  filterProvinceOptions,
  searchHospitals,
  generateHospitalCode,
} from "../utils";

// 从其他模块导入
import { useHospitals } from "@/hooks/useDataService";

interface AddHospitalDialogProps {
  onAdd?: (hospital: Hospital, selectedModules: string[]) => void;
  triggerButton?: React.ReactNode;
  currentUser?: { name: string; roles: string[]; region?: string };
}

export function AddHospitalDialog({ onAdd, triggerButton, currentUser }: AddHospitalDialogProps) {
  const [open, setOpen] = useState(false);
  const [provinceSearch, setProvinceSearch] = useState("");
  const [hospitalSearch, setHospitalSearch] = useState("");
  const [users, setUsers] = useState<any[]>([]);

  // 使用API加载模块定义和医院列表
  const { data: moduleDefinitions } = useModuleDefinitions();
  const { data: hospitalsList } = useHospitals();

  // 打开对话框时直接从API获取最新用户列表（绕过缓存）
  useEffect(() => {
    if (open) {
      apiClient.getUsers().then((data) => {
        console.log("Loaded users:", data);
        setUsers(data || []);
      }).catch((err) => {
        console.error("Failed to load users:", err);
      });
    }
  }, [open]);

  // 确保数据为数组（hook返回null时使用空数组）
  const modules = moduleDefinitions ?? [];
  const hospitals = hospitalsList ?? [];

  // CSM用户列表 - 包含所有有 csm 或 manager 角色的用户
  // 如果没有找到任何符合条件的用户，则显示所有用户
  const csmUsers = useMemo(() => {
    const filtered = users.filter((u: any) => {
      const roles = u.roles || [];
      return roles.some((r: any) => {
        const roleName = typeof r === 'string' ? r : r.name;
        return roleName === "csm" || roleName === "manager";
      });
    });

    console.log("Filtered CSM users:", filtered);
    console.log("All users:", users);

    // 如果没有找到csm/manager用户，返回所有用户
    return filtered.length > 0 ? filtered : users;
  }, [users]);

  // 模拟当前登录用户（默认为CSM用户）
  const loggedInUser = currentUser || csmUsers.find((u: any) => true) || { id: "", name: "李华", roles: ["csm"] as const, region: "华东区" };

  const [formData, setFormData] = useState({
    projectCode: generateHospitalCode(),
    hospitalId: "",
    hospitalName: "",
    locationType: "domestic" as "domestic" | "overseas",
    country: "",
    province: "",
    region: "",
    managerId: (loggedInUser as any).id || "",
    managerName: loggedInUser.name,
    selectedModules: [] as string[],
  });

  // 重置表单时使用当前用户
  useEffect(() => {
    if (open) {
      setFormData(prev => ({
        ...prev,
        managerId: (loggedInUser as any).id || "",
        managerName: loggedInUser.name,
      }));
    }
  }, [open, loggedInUser]);

  // 过滤省份选项（支持拼音搜索）
  const filteredProvinces = useMemo(() => {
    return filterProvinceOptions(provinceSearch);
  }, [provinceSearch]);

  // 过滤医院列表 - 支持拼音搜索，且根据用户权限过滤
  const filteredHospitals = useMemo(() => {
    let hospitalList = [...hospitals].map((h: any) => ({
      id: h.id,
      code: h.code || h.id,
      name: h.hospitalName || h.name,
      locationType: h.locationType || 'domestic',
      country: h.country,
      province: h.province,
      region: h.region,
      manager: h.manager?.name || h.manager,
    }));

    // 根据用户角色过滤医院
    if (loggedInUser.roles.includes("csm")) {
      hospitalList = hospitalList.filter(h => h.manager === loggedInUser.name);
    } else if (loggedInUser.roles.includes("manager") && loggedInUser.region) {
      hospitalList = hospitalList.filter(h => h.region === loggedInUser.region);
    }

    return searchHospitals(hospitalList, hospitalSearch);
  }, [hospitalSearch, loggedInUser, hospitals]);

  // 当选择医院时自动填充信息
  const handleHospitalSelect = (hospitalId: string) => {
    const hospital = filteredHospitals.find((h: any) => h.id === hospitalId);
    if (hospital) {
      // Find the manager user by name to get their ID
      const managerUser = csmUsers.find((u: any) => u.name === hospital.manager);
      setFormData(prev => ({
        ...prev,
        hospitalId,
        hospitalName: hospital.name,
        locationType: hospital.locationType,
        country: hospital.country || "",
        province: hospital.province,
        region: hospital.region,
        managerId: managerUser?.id || "",
        managerName: hospital.manager || loggedInUser.name,
      }));
    }
  };

  // 模块选择
  const handleModuleToggle = (moduleName: string) => {
    setFormData(prev => ({
      ...prev,
      selectedModules: prev.selectedModules.includes(moduleName)
        ? prev.selectedModules.filter(m => m !== moduleName)
        : [...prev.selectedModules, moduleName],
    }));
  };

  const handleSubmit = () => {
    if (!formData.hospitalName || !formData.region || !formData.managerId) {
      toast.error("请填写完整信息");
      return;
    }
    if (formData.selectedModules.length === 0) {
      toast.error("请选择至少一个上线模块");
      return;
    }

    const newHospital: Hospital = {
      id: `h${Date.now()}`,
      code: formData.projectCode,
      name: formData.hospitalName,
      locationType: formData.locationType,
      country: formData.locationType === "overseas" ? formData.country : undefined,
      province: formData.locationType === "overseas" ? formData.country : formData.province,
      region: formData.region,
      managerId: formData.managerId || null,
      managerName: formData.managerName,
      operationStatus: "排期中",
      createdAt: new Date().toISOString().split("T")[0],
    };

    if (onAdd) {
      onAdd(newHospital, formData.selectedModules);
    }

    toast.success(`项目 "${formData.hospitalName}" 已添加成功`);
    setOpen(false);

    // 重置表单并生成新的项目编码
    setFormData({
      projectCode: generateHospitalCode(),
      hospitalId: "",
      hospitalName: "",
      locationType: "domestic",
      country: "",
      province: "",
      region: "",
      managerId: (loggedInUser as any).id || "",
      managerName: loggedInUser.name,
      selectedModules: [],
    });
    setProvinceSearch("");
    setHospitalSearch("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {triggerButton || (
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            新增医院
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>新增项目</DialogTitle>
          <DialogDescription>
            从医院列表中选择医院，或直接输入信息。项目编码将自动生成。
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label>项目编码</Label>
            <Input
              value={formData.projectCode}
              disabled
              className="bg-muted font-mono"
            />
          </div>

          {/* 医院选择 - 支持拼音搜索 */}
          <div className="grid gap-2">
            <Label>医院名称 *（支持拼音首字母搜索）</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索医院，如 shchyy = 上海长海医院"
                value={hospitalSearch}
                onChange={(e) => setHospitalSearch(e.target.value)}
                className="pl-9 mb-2"
              />
            </div>
            <Select
              value={formData.hospitalId}
              onValueChange={handleHospitalSelect}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择医院" />
              </SelectTrigger>
              <SelectContent className="max-h-[200px]">
                {filteredHospitals.length === 0 ? (
                  <div className="py-2 px-3 text-sm text-muted-foreground">
                    暂无匹配医院
                  </div>
                ) : (
                  filteredHospitals.map((hospital) => (
                    <SelectItem key={hospital.id} value={hospital.id}>
                      {hospital.code} - {hospital.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {formData.hospitalName && (
              <p className="text-xs text-muted-foreground">
                已选择: {formData.hospitalName}
              </p>
            )}
          </div>

          {/* 自动填充的信息展示 */}
          {formData.hospitalId && (
            <div className="p-3 bg-muted/30 rounded-lg space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">省份/国家:</span>
                <Badge variant="outline">{formData.province}</Badge>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">区域:</span>
                <Badge variant="outline">{formData.region}</Badge>
              </div>
            </div>
          )}

          {/* 如果没选择医院，显示手动输入选项 */}
          {!formData.hospitalId && (
            <>
              <div className="grid gap-2">
                <Label>类型 *</Label>
                <Select
                  value={formData.locationType}
                  onValueChange={(value: "domestic" | "overseas") =>
                    setFormData({ ...formData, locationType: value, country: "", province: "" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="domestic">国内</SelectItem>
                    <SelectItem value="overseas">海外</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.locationType === "overseas" ? (
                <div className="grid gap-2">
                  <Label>国家 *</Label>
                  <Select
                    value={formData.country}
                    onValueChange={(value) => setFormData({ ...formData, country: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择国家" />
                    </SelectTrigger>
                    <SelectContent>
                      {countryOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="grid gap-2">
                  <Label>省份 *（支持拼音首字母搜索）</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="搜索省份，如 bj = 北京"
                      value={provinceSearch}
                      onChange={(e) => setProvinceSearch(e.target.value)}
                      className="pl-9 mb-2"
                    />
                  </div>
                  <Select
                    value={formData.province}
                    onValueChange={(value) => setFormData({ ...formData, province: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择省份" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px]">
                      {filteredProvinces.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid gap-2">
                <Label>区域 *</Label>
                <Select
                  value={formData.region}
                  onValueChange={(value) => setFormData({ ...formData, region: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择区域" />
                  </SelectTrigger>
                  <SelectContent>
                    {regions.map((region) => (
                      <SelectItem key={region} value={region}>
                        {region}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          <div className="grid gap-2">
            <Label>运营负责人 *</Label>
            <Select
              value={formData.managerId}
              onValueChange={(value) => {
                const selectedUser = csmUsers.find((u: any) => u.id === value);
                setFormData({ ...formData, managerId: value, managerName: selectedUser?.name || "" });
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择负责人" />
              </SelectTrigger>
              <SelectContent>
                {csmUsers.map((user: any) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name} ({user.region || "全区域"})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 上线模块选择 */}
          <div className="grid gap-2">
            <Label>上线模块 *（可多选）</Label>
            <div className="grid grid-cols-2 gap-2">
              {modules.map((module: any) => (
                <div
                  key={module.id}
                  className={cn(
                    "flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors",
                    formData.selectedModules.includes(module.name)
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-muted/50"
                  )}
                  onClick={() => handleModuleToggle(module.name)}
                >
                  <Checkbox
                    checked={formData.selectedModules.includes(module.name)}
                    onCheckedChange={() => handleModuleToggle(module.name)}
                  />
                  <span className="text-sm">{module.name}</span>
                </div>
              ))}
            </div>
            {formData.selectedModules.length > 0 && (
              <div className="flex gap-1 flex-wrap mt-1">
                {formData.selectedModules.map(m => (
                  <Badge key={m} variant="secondary" className="text-xs">{m}</Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit}>
            确认添加
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AddHospitalDialog;
