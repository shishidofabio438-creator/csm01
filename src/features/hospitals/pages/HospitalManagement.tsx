import { useState, useMemo, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, MapPin, AlertCircle, Search, Loader2, Layers } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiClient } from "@/services/api";

// 从医院模块导入
import type { Hospital, HospitalDisplay, HospitalForm, HospitalFormErrors, OperationStatusOption } from "../types";
import { isOverseasHospital, toHospitalDisplay } from "../types";
import {
  generateHospitalCode,
  searchHospitals,
  isHospitalDuplicate,
  getPinyinInitials,
} from "../utils";

// 用户类型（从admin模块引用）
interface User {
  id: string;
  name: string;
  username: string;
  roles: string[];
  region?: string;
}

// 模块定义类型
interface ModuleDefinition {
  id: string;
  name: string;
  description?: string;
}

// 医院模块类型
interface HospitalModule {
  id: string;
  name: string;
  status: string;
}

interface HospitalManagementProps {
  isAdmin: boolean;
  users: User[];
}

export default function HospitalManagement({ isAdmin, users }: HospitalManagementProps) {
  // 医院相关状态
  const [hospitalDialog, setHospitalDialog] = useState(false);
  const [editHospitalDialog, setEditHospitalDialog] = useState(false);
  const [deleteHospitalDialog, setDeleteHospitalDialog] = useState(false);
  const [hospitals, setHospitals] = useState<HospitalDisplay[]>([]);
  const [hospitalSearch, setHospitalSearch] = useState("");
  const [searchRegion, setSearchRegion] = useState("all");
  const [searchStatus, setSearchStatus] = useState("all");
  const [provinceSearch, setProvinceSearch] = useState("");
  const [hospitalForm, setHospitalForm] = useState<HospitalForm>({
    name: "",
    locationType: "domestic",
    country: "",
    province: "",
    region: "",
    manager: "",
  });
  const [hospitalFormErrors, setHospitalFormErrors] = useState<HospitalFormErrors>({
    name: "",
    province: "",
    country: "",
    region: "",
    manager: "",
  });
  const [editingHospital, setEditingHospital] = useState<HospitalDisplay | null>(null);
  const [deletingHospital, setDeletingHospital] = useState<HospitalDisplay | null>(null);
  const [duplicateError, setDuplicateError] = useState("");

  // 模块配置相关状态
  const [moduleDefinitions, setModuleDefinitions] = useState<ModuleDefinition[]>([]);
  const [currentModules, setCurrentModules] = useState<HospitalModule[]>([]);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [modulesLoading, setModulesLoading] = useState(false);

  // 运营状态（从API加载）
  const [allStatuses, setAllStatuses] = useState<OperationStatusOption[]>([]);

  // 省份区域数据（从API加载）
  const [provinceMapping, setProvinceMapping] = useState<Record<string, string>>({});
  const [domesticProvinces, setDomesticProvinces] = useState<Array<{ province: string; pinyin: string; region: string }>>([]);
  const [overseasCountries, setOverseasCountries] = useState<Array<{ province: string; pinyin: string }>>([]);
  const [allRegions, setAllRegions] = useState<Array<{ id: string; name: string }>>([]);

  // 从API加载省份区域映射
  useEffect(() => {
    const loadProvinceMapping = async () => {
      try {
        const data = await apiClient.getProvinceMapping();
        setProvinceMapping(data.mapping || {});
        setDomesticProvinces(data.domestic || []);
        setOverseasCountries(data.overseas || []);
      } catch (error) {
        console.error('[HospitalManagement] Failed to load province mapping');
      }
    };
    loadProvinceMapping();
  }, []);

  // 从API加载区域列表
  useEffect(() => {
    const loadRegions = async () => {
      try {
        const regions = await apiClient.getRegions();
        setAllRegions(regions);
      } catch (error) {
        console.error('[HospitalManagement] Failed to load regions');
      }
    };
    loadRegions();
  }, []);

  // 加载状态
  const [loading, setLoading] = useState(true);

  // 从API加载医院数据（唯一数据源）
  useEffect(() => {
    const loadHospitals = async () => {
      setLoading(true);
      try {
        // 使用 getHospitalsWithModules 获取包含模块信息的医院数据
        // 这样可以根据模块状态计算医院的聚合运营状态
        const response = await apiClient.getHospitalsWithModules();
        if (response.data && Array.isArray(response.data)) {
          // 将API数据转换为前端显示格式
          const apiHospitals: HospitalDisplay[] = response.data.map((h: any, index: number) => ({
            id: h.id,
            code: `RD-${String(index + 1).padStart(3, '0')}`,
            name: h.name,
            locationType: isOverseasHospital(h.province) ? 'overseas' : 'domestic',
            country: isOverseasHospital(h.province) ? h.province : undefined,
            province: h.province,
            region: h.region,
            manager: h.manager,
            operationStatus: h.aggregatedStatus || h.operationStatus || '未运营',
            launchDate: h.launchDate,
            createdAt: h.createdAt || new Date().toISOString().split('T')[0],
          }));
          setHospitals(apiHospitals);
        }
      } catch (error) {
        console.error('[HospitalManagement] Failed to load hospitals from API');
        toast.error('加载医院列表失败');
      } finally {
        setLoading(false);
      }
    };
    loadHospitals();
  }, []);

  // 从API加载运营状态
  useEffect(() => {
    const loadStatuses = async () => {
      try {
        const statuses = await apiClient.getOperationStatuses();
        setAllStatuses(statuses.map((s: any) => ({
          value: s.value,
          label: s.label,
          color: s.color,
          colorKey: s.color_key,
          isSystem: s.is_system,
        })));
      } catch (error) {
        setAllStatuses([]);
      }
    };
    loadStatuses();
  }, []);

  // 搜索过滤医院
  const filteredHospitals = useMemo(() => {
    let result = searchHospitals(hospitals, hospitalSearch);
    // 按区域筛选
    if (searchRegion !== "all") {
      result = result.filter(h => h.region === searchRegion);
    }
    // 按运营状态筛选
    if (searchStatus !== "all") {
      result = result.filter(h => h.operationStatus === searchStatus);
    }
    return result;
  }, [hospitals, hospitalSearch, searchRegion, searchStatus]);

  // 过滤省份选项（从API数据，支持拼音首字母搜索）
  const filteredProvinces = useMemo(() => {
    if (!provinceSearch) return domesticProvinces;
    const searchLower = provinceSearch.toLowerCase();
    return domesticProvinces.filter(p => {
      // 匹配省份名称
      if (p.province.includes(provinceSearch)) return true;
      // 匹配完整拼音
      if (p.pinyin && p.pinyin.toLowerCase().includes(searchLower)) return true;
      // 匹配拼音首字母（使用工具函数）
      const initials = getPinyinInitials(p.province);
      if (initials.includes(searchLower)) return true;
      return false;
    });
  }, [domesticProvinces, provinceSearch]);

  // 获取CSM用户列表（按区域过滤，但确保当前负责人始终在列表中）
  const csmUsers = useMemo(() => {
    const allCsmUsers = users.filter(u => u.roles.includes("csm") || u.roles.includes("manager"));
    if (!hospitalForm.region) return allCsmUsers;

    // 按区域过滤
    const filteredUsers = allCsmUsers.filter(u => !u.region || u.region === hospitalForm.region);

    // 如果当前负责人不在过滤后的列表中，添加进去
    if (hospitalForm.manager) {
      const currentManagerInList = filteredUsers.some(u => u.name === hospitalForm.manager);
      if (!currentManagerInList) {
        const currentManager = allCsmUsers.find(u => u.name === hospitalForm.manager);
        if (currentManager) {
          return [currentManager, ...filteredUsers];
        }
      }
    }

    return filteredUsers;
  }, [users, hospitalForm.region, hospitalForm.manager]);

  // 医院名称去重验证
  const handleHospitalNameChange = (name: string) => {
    setHospitalForm(prev => ({ ...prev, name }));
    const isDuplicate = editingHospital
      ? isHospitalDuplicate(hospitals, name, editingHospital.id)
      : isHospitalDuplicate(hospitals, name);

    if (isDuplicate) {
      setDuplicateError("该医院已存在，请勿重复添加");
    } else {
      setDuplicateError("");
    }
    setHospitalFormErrors(prev => ({ ...prev, name: "" }));
  };

  // 根据区域自动匹配负责人
  const autoMatchManager = (region: string, currentManager: string): string => {
    if (!region) return "";
    const allCsmUsers = users.filter(u => u.roles.includes("csm") || u.roles.includes("manager"));
    const regionCsmUsers = allCsmUsers.filter(u => !u.region || u.region === region);
    // 如果当前负责人仍在新区域的人员列表中，保留不变
    if (currentManager && regionCsmUsers.some(u => u.name === currentManager)) {
      return currentManager;
    }
    // 如果该区域只有一个CSM用户，自动填充
    if (regionCsmUsers.length === 1) {
      return regionCsmUsers[0].name;
    }
    // 多个或零个，清空让用户选择
    return "";
  };

  // 省份变更时自动联动区域和负责人（使用API数据）
  const handleProvinceChange = (province: string) => {
    const region = provinceMapping[province] || "";
    setHospitalForm(prev => ({
      ...prev,
      province,
      region,
      manager: autoMatchManager(region, prev.manager),
    }));
    setHospitalFormErrors(prev => ({ ...prev, province: "", region: "", manager: "" }));
  };

  // 区域变更时自动匹配负责人
  const handleRegionChange = (region: string) => {
    setHospitalForm(prev => ({
      ...prev,
      region,
      manager: autoMatchManager(region, prev.manager),
    }));
    setHospitalFormErrors(prev => ({ ...prev, region: "", manager: "" }));
  };

  // 验证表单必填项
  const validateHospitalForm = (): boolean => {
    const errors: HospitalFormErrors = { name: "", province: "", country: "", region: "", manager: "" };
    let isValid = true;

    if (!hospitalForm.name.trim()) {
      errors.name = "请输入医院名称";
      isValid = false;
    }
    if (hospitalForm.locationType === "domestic" && !hospitalForm.province) {
      errors.province = "请选择省份";
      isValid = false;
    }
    if (hospitalForm.locationType === "overseas" && !hospitalForm.country) {
      errors.country = "请选择国家";
      isValid = false;
    }
    if (!hospitalForm.region) {
      errors.region = "请选择区域";
      isValid = false;
    }
    if (!hospitalForm.manager) {
      errors.manager = "请选择运营负责人";
      isValid = false;
    }

    setHospitalFormErrors(errors);
    return isValid;
  };

  // 新增医院
  const handleAddHospital = async () => {
    if (!validateHospitalForm()) return;
    if (duplicateError) {
      toast.error(duplicateError);
      return;
    }

    // 查找负责人ID
    const selectedManager = users.find(u => u.name === hospitalForm.manager);

    const hospitalData = {
      name: hospitalForm.name,
      province: hospitalForm.locationType === "overseas" ? hospitalForm.country : hospitalForm.province,
      region: hospitalForm.region,
      manager_id: selectedManager?.id || null,
    };

    try {
      const response = await apiClient.createHospital(hospitalData);
      const createdHospital = response.data || response;

      const newHospital: HospitalDisplay = {
        id: createdHospital.id || `h${Date.now()}`,
        code: generateHospitalCode(),
        name: hospitalForm.name,
        locationType: hospitalForm.locationType,
        country: hospitalForm.locationType === "overseas" ? hospitalForm.country : undefined,
        province: hospitalForm.locationType === "overseas" ? hospitalForm.country : hospitalForm.province,
        region: hospitalForm.region,
        manager: { id: selectedManager?.id || null, name: hospitalForm.manager || '未分配' },
        operationStatus: "运营排期",
        createdAt: new Date().toISOString().split("T")[0],
      };

      setHospitals(prev => [...prev, newHospital]);
      const savedName = hospitalForm.name;
      const savedCode = newHospital.code;

      setHospitalDialog(false);
      setHospitalForm({ name: "", locationType: "domestic", country: "", province: "", region: "", manager: "" });
      setHospitalFormErrors({ name: "", province: "", country: "", region: "", manager: "" });
      setDuplicateError("");
      setProvinceSearch("");

      setTimeout(() => {
        toast.success(`医院 "${savedName}" 已添加，编号: ${savedCode}`);
      }, 100);
    } catch (error: any) {
      console.error('[HospitalManagement] Failed to create hospital:', error);
      toast.error(error.response?.data?.error || error.message || '添加医院失败');
    }
  };

  // 打开编辑医院弹窗
  const openEditHospital = async (hospital: HospitalDisplay) => {
    setEditingHospital(hospital);
    setHospitalForm({
      name: hospital.name,
      locationType: hospital.locationType || 'domestic',
      country: hospital.country || "",
      province: hospital.province,
      region: hospital.region,
      manager: hospital.manager?.name || "",
    });
    setEditHospitalDialog(true);

    // 加载模块定义和医院当前模块
    setModulesLoading(true);
    try {
      // 并行加载模块定义和医院模块
      const [definitions, hospitalModulesResponse] = await Promise.all([
        apiClient.getModuleDefinitions(),
        apiClient.getModulesByHospital(hospital.id),
      ]);
      setModuleDefinitions(definitions || []);
      const modules = hospitalModulesResponse?.data || hospitalModulesResponse || [];
      setCurrentModules(modules);
      setSelectedModules(modules.map((m: HospitalModule) => m.name));
    } catch (error) {
      console.error('[HospitalManagement] Failed to load modules:', error);
      setModuleDefinitions([]);
      setCurrentModules([]);
      setSelectedModules([]);
    } finally {
      setModulesLoading(false);
    }
  };

  // 切换模块选择
  const handleToggleModule = (moduleName: string) => {
    setSelectedModules(prev => {
      if (prev.includes(moduleName)) {
        return prev.filter(m => m !== moduleName);
      } else {
        return [...prev, moduleName];
      }
    });
  };

  // 获取模块当前状态
  const getModuleStatus = (moduleName: string) => {
    const module = currentModules.find(m => m.name === moduleName);
    return module?.status;
  };

  // 保存编辑医院（包含模块配置）
  const handleSaveHospital = async () => {
    if (!editingHospital) return;
    if (!validateHospitalForm()) return;
    if (duplicateError) {
      toast.error(duplicateError);
      return;
    }

    // 查找负责人ID
    const selectedManager = users.find(u => u.name === hospitalForm.manager);

    const hospitalData = {
      name: hospitalForm.name,
      province: hospitalForm.locationType === "overseas" ? hospitalForm.country : hospitalForm.province,
      region: hospitalForm.region,
      manager_id: selectedManager?.id || null,
    };

    try {
      // 更新医院基本信息
      await apiClient.updateHospital(editingHospital.id, hospitalData);

      // 更新模块配置
      const currentModuleNames = currentModules.map(m => m.name);
      const modulesToAdd = selectedModules.filter(name => !currentModuleNames.includes(name));
      const modulesToRemove = currentModules.filter(m => !selectedModules.includes(m.name));

      // 添加新模块
      for (const moduleName of modulesToAdd) {
        await apiClient.createModule({
          hospital_id: editingHospital.id,
          name: moduleName,
          status: "期初排查",
          start_date: new Date().toISOString(),
        });
      }

      // 删除移除的模块
      for (const module of modulesToRemove) {
        try {
          await apiClient.deleteModule(module.id);
        } catch (deleteError: any) {
          console.error('Failed to delete module:', module.name, deleteError);
        }
      }

      // 重新加载医院列表以获取最新的聚合状态
      const response = await apiClient.getHospitalsWithModules();
      if (response.data && Array.isArray(response.data)) {
        const apiHospitals: HospitalDisplay[] = response.data.map((h: any, index: number) => ({
          id: h.id,
          code: `RD-${String(index + 1).padStart(3, '0')}`,
          name: h.name,
          locationType: isOverseasHospital(h.province) ? 'overseas' : 'domestic',
          country: isOverseasHospital(h.province) ? h.province : undefined,
          province: h.province,
          region: h.region,
          manager: h.manager,
          operationStatus: h.aggregatedStatus || h.operationStatus || '未运营',
          launchDate: h.launchDate,
          createdAt: h.createdAt || new Date().toISOString().split('T')[0],
        }));
        setHospitals(apiHospitals);
      }

      const savedName = hospitalForm.name;
      const moduleChanges = modulesToAdd.length + modulesToRemove.length;
      setEditHospitalDialog(false);
      setEditingHospital(null);
      setHospitalForm({ name: "", locationType: "domestic", country: "", province: "", region: "", manager: "" });
      setHospitalFormErrors({ name: "", province: "", country: "", region: "", manager: "" });
      setDuplicateError("");
      setSelectedModules([]);
      setCurrentModules([]);

      setTimeout(() => {
        if (moduleChanges > 0) {
          toast.success(`医院 "${savedName}" 及模块配置已更新`);
        } else {
          toast.success(`医院 "${savedName}" 已更新`);
        }
      }, 100);
    } catch (error: any) {
      console.error('[HospitalManagement] Failed to update hospital:', error);
      toast.error(error.response?.data?.error || error.message || '更新医院失败');
    }
  };

  // 打开删除医院确认
  const openDeleteHospital = (hospital: HospitalDisplay) => {
    setDeletingHospital(hospital);
    setDeleteHospitalDialog(true);
  };

  // 修改上线时间
  const handleLaunchDateChange = async (hospitalId: string, newDate: string) => {
    try {
      await apiClient.updateHospital(hospitalId, { launch_date: newDate || null });
      setHospitals(prev => prev.map(h =>
        h.id === hospitalId ? { ...h, launchDate: newDate } : h
      ));
      toast.success("运营开始时间已更新");
    } catch (error: any) {
      console.error('[HospitalManagement] Failed to update launch date:', error);
      toast.error(error.response?.data?.error || "更新运营开始时间失败");
    }
  };

  // 确认删除医院
  const handleDeleteHospital = async () => {
    if (!deletingHospital) return;

    try {
      await apiClient.deleteHospital(deletingHospital.id);
      setHospitals(prev => prev.filter(h => h.id !== deletingHospital.id));

      const savedName = deletingHospital.name;
      setDeleteHospitalDialog(false);
      setDeletingHospital(null);

      setTimeout(() => {
        toast.success(`医院 "${savedName}" 已删除`);
      }, 100);
    } catch (error: any) {
      console.error('[HospitalManagement] Failed to delete hospital:', error);
      const errorMsg = error.response?.data?.error || error.message || '删除医院失败';
      if (errorMsg.includes('关联') || errorMsg.includes('project') || errorMsg.includes('module')) {
        toast.error(`医院 "${deletingHospital.name}" 已有关联数据，无法删除`);
      } else {
        toast.error(errorMsg);
      }
      setDeleteHospitalDialog(false);
      setDeletingHospital(null);
    }
  };

  // 渲染医院表单字段
  const renderHospitalFormFields = () => (
    <div className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label>医院名称 *</Label>
        <Input
          value={hospitalForm.name}
          onChange={(e) => handleHospitalNameChange(e.target.value)}
          placeholder="请输入医院全称"
          className={cn(duplicateError || hospitalFormErrors.name ? "border-destructive" : "")}
        />
        {(duplicateError || hospitalFormErrors.name) && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <AlertCircle className="h-3 w-3" />
            {duplicateError || hospitalFormErrors.name}
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Label>类型 *</Label>
        <Select
          value={hospitalForm.locationType}
          onValueChange={(value: "domestic" | "overseas") => {
            setHospitalForm(prev => ({ ...prev, locationType: value, country: "", province: "", region: "", manager: "" }));
            setHospitalFormErrors({ name: hospitalFormErrors.name, province: "", country: "", region: "", manager: "" });
          }}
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

      {hospitalForm.locationType === "overseas" ? (
        <div className="grid gap-2">
          <Label>国家 *</Label>
          <Select
            value={hospitalForm.country}
            onValueChange={(value) => {
              setHospitalForm({ ...hospitalForm, country: value });
              setHospitalFormErrors(prev => ({ ...prev, country: "" }));
            }}
          >
            <SelectTrigger className={cn(hospitalFormErrors.country ? "border-destructive" : "")}>
              <SelectValue placeholder="选择国家" />
            </SelectTrigger>
            <SelectContent>
              {overseasCountries.map((opt) => (
                <SelectItem key={opt.province} value={opt.province}>
                  {opt.province}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hospitalFormErrors.country && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {hospitalFormErrors.country}
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-2">
          <Label>省份 *（支持拼音首字母搜索，选择后自动联动区域）</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索省份，如 beijing = 北京"
              value={provinceSearch}
              onChange={(e) => setProvinceSearch(e.target.value)}
              className="pl-9 mb-2"
            />
          </div>
          <Select
            value={hospitalForm.province}
            onValueChange={handleProvinceChange}
          >
            <SelectTrigger className={cn(hospitalFormErrors.province ? "border-destructive" : "")}>
              <SelectValue placeholder="选择省份" />
            </SelectTrigger>
            <SelectContent className="max-h-[200px]">
              {filteredProvinces.map((opt) => (
                <SelectItem key={opt.province} value={opt.province}>
                  {opt.province}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hospitalFormErrors.province && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {hospitalFormErrors.province}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-2">
        <Label>区域 *{hospitalForm.locationType === "domestic" && hospitalForm.province && hospitalForm.region ? "（已根据省份自动填充）" : ""}</Label>
        <Select
          value={hospitalForm.region}
          onValueChange={handleRegionChange}
          disabled={hospitalForm.locationType === "domestic" && !!hospitalForm.province && !!hospitalForm.region}
        >
          <SelectTrigger className={cn(hospitalFormErrors.region ? "border-destructive" : "")}>
            <SelectValue placeholder="选择区域" />
          </SelectTrigger>
          <SelectContent>
            {allRegions.map((region) => (
              <SelectItem key={region.id} value={region.name}>
                {region.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hospitalFormErrors.region && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <AlertCircle className="h-3 w-3" />
            {hospitalFormErrors.region}
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Label>运营负责人 *{hospitalForm.region ? `（仅显示${hospitalForm.region}人员）` : ""}</Label>
        <Select
          value={hospitalForm.manager}
          onValueChange={(value) => {
            setHospitalForm({ ...hospitalForm, manager: value });
            setHospitalFormErrors(prev => ({ ...prev, manager: "" }));
          }}
        >
          <SelectTrigger className={cn(hospitalFormErrors.manager ? "border-destructive" : "")}>
            <SelectValue placeholder={hospitalForm.region ? "选择负责人" : "请先选择区域"} />
          </SelectTrigger>
          <SelectContent>
            {csmUsers.length > 0 ? (
              csmUsers.map((user) => (
                <SelectItem key={user.id} value={user.name}>
                  {user.name} ({user.region || "全区域"})
                </SelectItem>
              ))
            ) : (
              <div className="px-2 py-1.5 text-sm text-muted-foreground">该区域暂无负责人</div>
            )}
          </SelectContent>
        </Select>
        {hospitalFormErrors.manager && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <AlertCircle className="h-3 w-3" />
            {hospitalFormErrors.manager}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <Card className="p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-4">
          <h3 className="font-semibold flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            医院列表
            <Badge variant="secondary" className="ml-2">{filteredHospitals.length}</Badge>
          </h3>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索医院名称..."
                value={hospitalSearch}
                onChange={(e) => setHospitalSearch(e.target.value)}
                className="pl-9 w-[150px] h-9"
              />
            </div>
            <Select value={searchRegion} onValueChange={setSearchRegion}>
              <SelectTrigger className="w-[120px] h-9">
                <SelectValue placeholder="选择区域" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部区域</SelectItem>
                {allRegions.filter(r => r.id && r.name).map((region) => (
                  <SelectItem key={region.id} value={region.name}>
                    {region.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={searchStatus} onValueChange={setSearchStatus}>
              <SelectTrigger className="w-[120px] h-9">
                <SelectValue placeholder="运营状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                {allStatuses.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={hospitalDialog} onOpenChange={(open) => {
            setHospitalDialog(open);
            if (!open) {
              setDuplicateError("");
              setHospitalForm({ name: "", locationType: "domestic", country: "", province: "", region: "", manager: "" });
              setHospitalFormErrors({ name: "", province: "", country: "", region: "", manager: "" });
              setProvinceSearch("");
            }
          }}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1" disabled={!isAdmin} title={!isAdmin ? "暂无权限" : ""}>
                <Plus className="h-4 w-4" />
                新增医院
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>新增医院</DialogTitle>
                <DialogDescription>添加医院信息，编号将自动生成</DialogDescription>
              </DialogHeader>
              {renderHospitalFormFields()}
              <DialogFooter>
                <Button variant="outline" onClick={() => setHospitalDialog(false)}>取消</Button>
                <Button onClick={handleAddHospital} disabled={!!duplicateError}>确认添加</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">编号</TableHead>
            <TableHead>医院名称</TableHead>
            <TableHead>国家/省份</TableHead>
            <TableHead>区域</TableHead>
            <TableHead>运营负责人</TableHead>
            <TableHead>运营开始时间</TableHead>
            <TableHead>运营状态</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredHospitals.map((hospital) => {
            return (
              <TableRow key={hospital.id}>
                <TableCell className="font-mono text-muted-foreground">{hospital.code}</TableCell>
                <TableCell className="font-medium">{hospital.name}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={hospital.locationType === "overseas" ? "border-primary/50 text-primary" : ""}>
                    {hospital.province}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{hospital.region}</Badge>
                </TableCell>
                <TableCell>{hospital.manager?.name || "-"}</TableCell>
                <TableCell>
                  <Input
                    type="date"
                    value={hospital.launchDate || ""}
                    onChange={(e) => handleLaunchDateChange(hospital.id, e.target.value)}
                    disabled={!isAdmin}
                    className={cn("w-[130px] h-8", !isAdmin && "cursor-not-allowed opacity-60")}
                  />
                </TableCell>
                <TableCell>
                  {/* 运营状态由模块状态自动计算，只读显示 */}
                  {(() => {
                    const config = allStatuses.find(s => s.value === hospital.operationStatus);
                    return config ? (
                      <Badge variant="outline" className={cn("text-xs", config.color)}>
                        {config.label}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs bg-muted text-muted-foreground">
                        {hospital.operationStatus || '未运营'}
                      </Badge>
                    );
                  })()}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn("h-8 w-8", !isAdmin && "text-muted-foreground cursor-not-allowed")}
                      onClick={() => isAdmin && openEditHospital(hospital)}
                      disabled={!isAdmin}
                      title={!isAdmin ? "暂无权限" : "编辑"}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn("h-8 w-8", isAdmin ? "text-destructive hover:text-destructive" : "text-muted-foreground cursor-not-allowed")}
                      onClick={() => isAdmin && openDeleteHospital(hospital)}
                      disabled={!isAdmin}
                      title={!isAdmin ? "暂无权限" : "删除"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* 编辑医院弹窗 */}
      <Dialog open={editHospitalDialog} onOpenChange={(open) => {
        setEditHospitalDialog(open);
        if (!open) {
          setEditingHospital(null);
          setHospitalForm({ name: "", locationType: "domestic", country: "", province: "", region: "", manager: "" });
          setHospitalFormErrors({ name: "", province: "", country: "", region: "", manager: "" });
          setDuplicateError("");
          setSelectedModules([]);
          setCurrentModules([]);
        }
      }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>编辑医院</DialogTitle>
            <DialogDescription>修改医院信息和模块配置</DialogDescription>
          </DialogHeader>
          {renderHospitalFormFields()}

          {/* 模块配置部分 */}
          <div className="border-t pt-4 mt-2">
            <Label className="flex items-center gap-2 mb-3">
              <Layers className="h-4 w-4 text-primary" />
              业务模块配置
            </Label>
            {modulesLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                <span className="ml-2 text-sm text-muted-foreground">加载模块...</span>
              </div>
            ) : moduleDefinitions.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground text-sm">
                <p>暂无可用模块</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {moduleDefinitions.map((module) => {
                  const isSelected = selectedModules.includes(module.name);
                  const currentStatus = getModuleStatus(module.name);

                  return (
                    <div
                      key={module.id}
                      className={cn(
                        "flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-colors",
                        isSelected
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/50"
                      )}
                      onClick={() => handleToggleModule(module.name)}
                    >
                      <div className="flex items-center gap-2">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleToggleModule(module.name)}
                        />
                        <div>
                          <p className="font-medium text-sm">{module.name}</p>
                          {module.description && (
                            <p className="text-xs text-muted-foreground">{module.description}</p>
                          )}
                        </div>
                      </div>
                      {currentStatus && (
                        <Badge variant="outline" className="text-xs">
                          {currentStatus}
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
              <span>已选择 {selectedModules.length} 个模块</span>
              <span>当前已配置 {currentModules.length} 个模块</span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditHospitalDialog(false)}>取消</Button>
            <Button onClick={handleSaveHospital} disabled={!!duplicateError}>保存修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除医院确认弹窗 */}
      <AlertDialog open={deleteHospitalDialog} onOpenChange={setDeleteHospitalDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除医院？</AlertDialogTitle>
            <AlertDialogDescription>
              您确定要删除医院 "{deletingHospital?.name}" 吗？此操作无法撤销。
              如果该医院已有关联数据，将无法删除。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteHospital} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
