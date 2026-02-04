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
import { Plus, Search, Loader2 } from "lucide-react";
import { useUsers, useHospitals, useModuleDefinitions, useRegions, useProvinces } from "@/hooks/useDataService";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { searchByPinyin } from "@/utils/pinyin";

// 医院类型
interface Hospital {
  id: string;
  code?: string;
  name: string;
  locationType?: "domestic" | "overseas";
  country?: string;
  province: string;
  region: string;
  manager?: string;
  operationStatus?: string;
  createdAt?: string;
}

interface AddHospitalDialogProps {
  onAdd?: (hospital: Hospital, selectedModules: string[]) => void;
  triggerButton?: React.ReactNode;
  currentUser?: { name: string; role: string; region?: string };
}

// 生成医院编号
function generateHospitalCode(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  return `RD-${timestamp.slice(-4)}`;
}

export function AddHospitalDialog({ onAdd, triggerButton, currentUser: propUser }: AddHospitalDialogProps) {
  const [open, setOpen] = useState(false);
  const [provinceSearch, setProvinceSearch] = useState("");
  const [hospitalSearch, setHospitalSearch] = useState("");

  // 使用 API hooks 获取数据
  const { data: usersData, loading: usersLoading } = useUsers();
  const { data: hospitalsData, loading: hospitalsLoading } = useHospitals();
  const { data: moduleDefinitionsData, loading: modulesLoading } = useModuleDefinitions();
  const { data: regionsData } = useRegions();
  const { data: domesticProvincesData } = useProvinces({ type: "domestic" });
  const { data: overseasCountriesData } = useProvinces({ type: "overseas" });
  const { user: authUser } = useCurrentUser();

  // 确保数据为数组（hook返回null时使用空数组）
  const users = usersData ?? [];
  const hospitals = hospitalsData ?? [];
  const moduleDefinitions = moduleDefinitionsData ?? [];
  const regions = regionsData ?? [];
  const domesticProvinces = domesticProvincesData ?? [];
  const overseasCountries = overseasCountriesData ?? [];

  // 获取当前登录用户
  const loggedInUser = useMemo(() => {
    if (propUser) return { name: propUser.name, roles: [propUser.role], region: propUser.region };
    if (authUser) return { name: authUser.name, roles: authUser.roles?.map(r => r.name) || [], region: authUser.region };
    return { name: "未知用户", roles: ["csm"], region: "" };
  }, [propUser, authUser]);

  const [formData, setFormData] = useState({
    projectCode: generateHospitalCode(),
    hospitalId: "",
    hospitalName: "",
    locationType: "domestic" as "domestic" | "overseas",
    country: "",
    province: "",
    region: "",
    manager: "",
    selectedModules: [] as string[],
  });
  const [duplicateError, setDuplicateError] = useState("");

  // 重置表单时使用当前用户
  useEffect(() => {
    if (open) {
      setFormData(prev => ({
        ...prev,
        manager: loggedInUser.name,
      }));
    }
  }, [open, loggedInUser.name]);

  // 过滤省份选项（支持拼音搜索）
  const filteredProvinces = useMemo(() => {
    if (!provinceSearch) return domesticProvinces;
    return searchByPinyin(domesticProvinces, provinceSearch, (p: any) => p.name);
  }, [domesticProvinces, provinceSearch]);

  // 获取CSM用户列表
  const csmUsers = useMemo(() => {
    return users.filter((u: any) => {
      const roles = u.roles?.map((r: any) => typeof r === 'string' ? r : r.name) || [];
      return roles.includes("csm") || roles.includes("manager");
    });
  }, [users]);

  // 过滤医院列表 - 支持拼音搜索，且根据用户权限过滤
  const filteredHospitals = useMemo(() => {
    let result = hospitals;

    // 根据用户角色过滤医院
    if (loggedInUser.roles.includes("csm")) {
      result = result.filter((h: any) => h.manager === loggedInUser.name || h.manager?.name === loggedInUser.name);
    } else if (loggedInUser.roles.includes("manager") && loggedInUser.region) {
      result = result.filter((h: any) => h.region === loggedInUser.region);
    }

    // 应用搜索过滤
    if (hospitalSearch) {
      result = searchByPinyin(result, hospitalSearch, (h: any) => h.name);
    }

    return result;
  }, [hospitals, hospitalSearch, loggedInUser]);

  // 当选择医院时自动填充信息
  const handleHospitalSelect = (hospitalId: string) => {
    const hospital = hospitals.find((h: any) => h.id === hospitalId);
    if (hospital) {
      const managerName = typeof hospital.manager === 'object' ? hospital.manager?.name : hospital.manager;
      setFormData(prev => ({
        ...prev,
        hospitalId,
        hospitalName: hospital.name,
        locationType: hospital.locationType || "domestic",
        country: hospital.country || "",
        province: hospital.province,
        region: hospital.region,
        manager: managerName || loggedInUser.name,
      }));
      setDuplicateError("");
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
    if (!formData.hospitalName || !formData.region || !formData.manager) {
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
      manager: formData.manager,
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
      manager: loggedInUser.name,
      selectedModules: [],
    });
    setProvinceSearch("");
    setHospitalSearch("");
  };

  const isLoading = usersLoading || hospitalsLoading || modulesLoading;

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

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">加载中...</span>
          </div>
        ) : (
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
                    filteredHospitals.map((hospital: any) => (
                      <SelectItem key={hospital.id} value={hospital.id}>
                        {hospital.code || hospital.id} - {hospital.name}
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
                      setFormData({ ...formData, locationType: value, country: "", province: "", region: "", manager: loggedInUser.name })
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
                        {overseasCountries.map((opt: any) => (
                          <SelectItem key={opt.id || opt.name} value={opt.name}>
                            {opt.name}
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
                        {filteredProvinces.map((opt: any) => (
                          <SelectItem key={opt.id || opt.name} value={opt.name}>
                            {opt.name}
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
                      {regions.map((region: any) => (
                        <SelectItem key={region.id} value={region.name}>
                          {region.name}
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
                value={formData.manager}
                onValueChange={(value) => setFormData({ ...formData, manager: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择负责人" />
                </SelectTrigger>
                <SelectContent>
                  {csmUsers.map((user: any) => (
                    <SelectItem key={user.id} value={user.name}>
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
                {moduleDefinitions.map((module: any) => (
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
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            确认添加
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
