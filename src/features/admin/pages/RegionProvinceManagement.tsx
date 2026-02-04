import { useState, useEffect, useMemo } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Plus, Pencil, Trash2, Globe, Building2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiClient } from "@/services/api";

interface Region {
  id: string;
  name: string;
  description?: string;
  sort_order: number;
  is_active: boolean;
}

interface Province {
  id: string;
  name: string;
  pinyin?: string;
  type: "domestic" | "overseas";
  region_id?: string;
  region_name?: string;
  sort_order: number;
  is_active: boolean;
  is_system?: boolean; // 系统预置数据不可删除
}

import { getFullPinyin, matchesPinyin } from "@/utils/pinyin";

export default function RegionProvinceManagement() {
  // 区域状态
  const [regions, setRegions] = useState<Region[]>([]);
  const [regionDialog, setRegionDialog] = useState(false);
  const [editRegionDialog, setEditRegionDialog] = useState(false);
  const [deleteRegionDialog, setDeleteRegionDialog] = useState(false);
  const [regionForm, setRegionForm] = useState({ name: "", description: "", sort_order: 0 });
  const [editingRegion, setEditingRegion] = useState<Region | null>(null);
  const [deletingRegion, setDeletingRegion] = useState<Region | null>(null);

  // 查看区域关联省份状态
  const [regionProvincesDialog, setRegionProvincesDialog] = useState(false);
  const [viewingRegion, setViewingRegion] = useState<Region | null>(null);
  const [regionProvincesList, setRegionProvincesList] = useState<Province[]>([]);

  // 省份状态
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [provinceDialog, setProvinceDialog] = useState(false);
  const [editProvinceDialog, setEditProvinceDialog] = useState(false);
  const [deleteProvinceDialog, setDeleteProvinceDialog] = useState(false);
  const [provinceForm, setProvinceForm] = useState({
    name: "",
    pinyin: "",
    type: "domestic" as "domestic" | "overseas",
    region_id: "",
    sort_order: 0,
  });
  const [editingProvince, setEditingProvince] = useState<Province | null>(null);
  const [deletingProvince, setDeletingProvince] = useState<Province | null>(null);
  const [provinceFilter, setProvinceFilter] = useState<"all" | "domestic" | "overseas">("all");
  const [provinceSearch, setProvinceSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // 查看关联医院状态
  const [hospitalsDialog, setHospitalsDialog] = useState(false);
  const [viewingProvince, setViewingProvince] = useState<Province | null>(null);
  const [linkedHospitals, setLinkedHospitals] = useState<any[]>([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);

  // 加载数据
  useEffect(() => {
    loadRegions();
    loadProvinces();
  }, []);

  const loadRegions = async () => {
    try {
      const data = await apiClient.getRegions();
      setRegions(data);
    } catch (error) {
      console.error("Failed to load regions:", error);
      toast.error("加载区域数据失败");
    }
  };

  const loadProvinces = async () => {
    try {
      const data = await apiClient.getProvinces();
      // 按类型和排序号排序，确保显示顺序正确
      const sortedData = [...data].sort((a, b) => {
        // 先按类型排序（国内在前）
        if (a.type !== b.type) {
          return a.type === "domestic" ? -1 : 1;
        }
        // 再按排序号排序
        return a.sort_order - b.sort_order;
      });
      setProvinces(sortedData);
    } catch (error) {
      console.error("Failed to load provinces:", error);
      toast.error("加载省份数据失败");
    }
  };

  // 过滤省份（支持类型筛选和搜索）
  const filteredProvinces = useMemo(() => {
    let result = provinces;
    // 类型筛选
    if (provinceFilter !== "all") {
      result = result.filter(p => p.type === provinceFilter);
    }
    // 搜索过滤（名称或拼音，使用全局拼音工具）
    if (provinceSearch.trim()) {
      result = result.filter(p => matchesPinyin(p.name, provinceSearch));
    }
    return result;
  }, [provinces, provinceFilter, provinceSearch]);

  // 分页数据
  const totalPages = Math.ceil(filteredProvinces.length / pageSize);
  const paginatedProvinces = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProvinces.slice(start, start + pageSize);
  }, [filteredProvinces, currentPage, pageSize]);

  // 当筛选条件变化时，重置到第一页并清空搜索
  useEffect(() => {
    setCurrentPage(1);
    setProvinceSearch("");
  }, [provinceFilter]);

  // 计算下一个排序号（国内从35开始确保可删除，海外从1009开始）
  const getNextSortOrder = (type: "domestic" | "overseas") => {
    const typeProvinces = provinces.filter(p => p.type === type);
    if (typeProvinces.length === 0) {
      // 确保新增的排序号大于预置数据范围
      return type === "domestic" ? 35 : 1009;
    }
    const maxOrder = Math.max(...typeProvinces.map(p => p.sort_order));
    // 确保新增的排序号大于预置数据范围
    const minOrder = type === "domestic" ? 35 : 1009;
    return Math.max(maxOrder + 1, minOrder);
  };

  // 计算区域的下一个排序号
  const getNextRegionSortOrder = () => {
    if (regions.length === 0) return 1;
    return Math.max(...regions.map(r => r.sort_order)) + 1;
  };

  // ==================== 区域操作 ====================
  const resetRegionForm = () => {
    setRegionForm({ name: "", description: "", sort_order: 0 });
  };

  const handleAddRegion = async () => {
    if (!regionForm.name.trim()) {
      toast.error("请输入区域名称");
      return;
    }

    try {
      const autoSortOrder = getNextRegionSortOrder();
      const newRegion = await apiClient.createRegion({
        ...regionForm,
        sort_order: autoSortOrder,
      });
      setRegions(prev => [...prev, newRegion]);
      setRegionDialog(false);
      resetRegionForm();
      toast.success(`区域 "${regionForm.name}" 已添加`);
    } catch (error: any) {
      const errorMsg = error.response?.data?.error;
      toast.error(typeof errorMsg === 'string' ? errorMsg : "添加区域失败");
    }
  };

  const openEditRegion = (region: Region) => {
    setEditingRegion(region);
    setRegionForm({
      name: region.name,
      description: region.description || "",
      sort_order: region.sort_order,
    });
    setEditRegionDialog(true);
  };

  const handleSaveRegion = async () => {
    if (!editingRegion) return;
    if (!regionForm.name.trim()) {
      toast.error("请输入区域名称");
      return;
    }

    try {
      const updated = await apiClient.updateRegion(editingRegion.id, regionForm);
      setRegions(prev => prev.map(r => r.id === editingRegion.id ? updated : r));
      setEditRegionDialog(false);
      setEditingRegion(null);
      resetRegionForm();
      toast.success(`区域 "${regionForm.name}" 已更新`);
    } catch (error: any) {
      const errorMsg = error.response?.data?.error;
      toast.error(typeof errorMsg === 'string' ? errorMsg : "更新区域失败");
    }
  };

  const handleDeleteRegion = async () => {
    if (!deletingRegion) return;

    try {
      await apiClient.deleteRegion(deletingRegion.id);
      setRegions(prev => prev.filter(r => r.id !== deletingRegion.id));
      setDeleteRegionDialog(false);
      setDeletingRegion(null);
      toast.success(`区域 "${deletingRegion.name}" 已删除`);
    } catch (error: any) {
      const errorMsg = error.response?.data?.error;
      toast.error(typeof errorMsg === 'string' ? errorMsg : "删除区域失败");
    }
  };

  // 查看区域关联省份
  const handleViewRegionProvinces = (region: Region) => {
    setViewingRegion(region);
    const isAllRegion = region.name === "全部国家/省份";
    // 特殊区域显示所有省份，其他区域显示关联的省份
    const linkedProvinces = isAllRegion
      ? provinces
      : provinces.filter(p => p.region_id === region.id);
    setRegionProvincesList(linkedProvinces);
    setRegionProvincesDialog(true);
  };

  // ==================== 省份操作 ====================
  const resetProvinceForm = () => {
    setProvinceForm({ name: "", pinyin: "", type: "domestic", region_id: "", sort_order: 0 });
  };

  // 检查省份名称是否重复
  const isProvinceNameDuplicate = (name: string, excludeId?: string) => {
    return provinces.some(p =>
      p.name.toLowerCase() === name.toLowerCase() &&
      (!excludeId || p.id !== excludeId)
    );
  };

  const handleAddProvince = async () => {
    if (!provinceForm.name.trim()) {
      toast.error("请输入国家/省份名称");
      return;
    }

    if (!provinceForm.region_id) {
      toast.error("请选择所属区域");
      return;
    }

    // 检查名称重复
    if (isProvinceNameDuplicate(provinceForm.name)) {
      toast.error("该国家/省份名称已存在");
      return;
    }

    try {
      // 自动生成排序号和拼音
      const autoSortOrder = getNextSortOrder(provinceForm.type);
      const autoPinyin = provinceForm.pinyin || getFullPinyin(provinceForm.name);

      const data = {
        name: provinceForm.name,
        pinyin: autoPinyin,
        type: provinceForm.type,
        region_id: provinceForm.region_id,
        sort_order: autoSortOrder,
      };
      const newProvince = await apiClient.createProvince(data);
      setProvinces(prev => [...prev, newProvince]);
      setProvinceDialog(false);
      resetProvinceForm();
      toast.success(`${provinceForm.type === "domestic" ? "省份" : "国家"} "${provinceForm.name}" 已添加`);
    } catch (error: any) {
      const errorMsg = error.response?.data?.error;
      toast.error(typeof errorMsg === 'string' ? errorMsg : "添加失败");
    }
  };

  const openEditProvince = (province: Province) => {
    setEditingProvince(province);
    setProvinceForm({
      name: province.name,
      pinyin: province.pinyin || "",
      type: province.type,
      region_id: province.region_id || "",
      sort_order: province.sort_order,
    });
    setEditProvinceDialog(true);
  };

  const handleSaveProvince = async () => {
    if (!editingProvince) return;
    if (!provinceForm.name.trim()) {
      toast.error("请输入国家/省份名称");
      return;
    }

    // 检查名称重复（排除当前编辑的记录）
    if (isProvinceNameDuplicate(provinceForm.name, editingProvince.id)) {
      toast.error("该国家/省份名称已存在");
      return;
    }

    try {
      const data = {
        ...provinceForm,
        region_id: provinceForm.region_id || null,
      };
      const updated = await apiClient.updateProvince(editingProvince.id, data);
      setProvinces(prev => prev.map(p => p.id === editingProvince.id ? updated : p));
      setEditProvinceDialog(false);
      setEditingProvince(null);
      resetProvinceForm();
      toast.success(`"${provinceForm.name}" 已更新`);
    } catch (error: any) {
      const errorMsg = error.response?.data?.error;
      toast.error(typeof errorMsg === 'string' ? errorMsg : "更新失败");
    }
  };

  const handleDeleteProvince = async () => {
    if (!deletingProvince) return;

    try {
      await apiClient.deleteProvince(deletingProvince.id);
      setProvinces(prev => prev.filter(p => p.id !== deletingProvince.id));
      setDeleteProvinceDialog(false);
      setDeletingProvince(null);
      toast.success(`"${deletingProvince.name}" 已删除`);
    } catch (error: any) {
      const errorMsg = error.response?.data?.error;
      toast.error(typeof errorMsg === 'string' ? errorMsg : "删除失败");
    }
  };

  // 查看关联医院
  const handleViewHospitals = async (province: Province) => {
    setViewingProvince(province);
    setHospitalsDialog(true);
    setLoadingHospitals(true);
    try {
      const result = await apiClient.getHospitals({ province: province.name, limit: 100 });
      setLinkedHospitals(result.data || []);
    } catch (error: any) {
      toast.error("获取医院列表失败");
      setLinkedHospitals([]);
    } finally {
      setLoadingHospitals(false);
    }
  };

  // 渲染区域表单
  // 渲染区域表单
  const renderRegionForm = (isEdit = false) => {
    const previewSortOrder = isEdit ? regionForm.sort_order : getNextRegionSortOrder();

    return (
    <div className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label>区域名称 *</Label>
        <Input
          value={regionForm.name}
          onChange={(e) => setRegionForm({ ...regionForm, name: e.target.value })}
          placeholder="如：华东区"
        />
      </div>
      <div className="grid gap-2">
        <Label>描述</Label>
        <Input
          value={regionForm.description}
          onChange={(e) => setRegionForm({ ...regionForm, description: e.target.value })}
          placeholder="区域描述"
        />
      </div>
      {!isEdit && (
        <div className="grid gap-2">
          <Label>排序号（自动生成）</Label>
          <Input
            type="number"
            value={previewSortOrder}
            disabled
            className="bg-muted"
          />
        </div>
      )}
    </div>
    );
  };

  // 渲染省份表单（新增时）
  const renderProvinceForm = (isEdit = false) => {
    const previewSortOrder = isEdit ? provinceForm.sort_order : getNextSortOrder(provinceForm.type);

    return (
    <div className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label>类型 *</Label>
        <Select
          value={provinceForm.type}
          onValueChange={(value: "domestic" | "overseas") =>
            setProvinceForm({ ...provinceForm, type: value, region_id: "" })
          }
          disabled={isEdit}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="domestic">国内省份</SelectItem>
            <SelectItem value="overseas">海外国家</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label>{provinceForm.type === "domestic" ? "省份名称" : "国家名称"} *</Label>
        <Input
          value={provinceForm.name}
          onChange={(e) => {
            const newName = e.target.value;
            // 编辑模式下，修改名称时自动更新拼音
            const newPinyin = getFullPinyin(newName);
            setProvinceForm({ ...provinceForm, name: newName, pinyin: newPinyin });
          }}
          placeholder={provinceForm.type === "domestic" ? "如：北京" : "如：美国"}
        />
      </div>
      <div className="grid gap-2">
        <Label>拼音（自动生成，可修改）</Label>
        <Input
          value={provinceForm.pinyin}
          onChange={(e) => setProvinceForm({ ...provinceForm, pinyin: e.target.value })}
          placeholder="输入名称后自动生成"
        />
      </div>
      <div className="grid gap-2">
        <Label>所属区域 *</Label>
        <Select
          value={provinceForm.region_id || ""}
          onValueChange={(value) => setProvinceForm({ ...provinceForm, region_id: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="选择区域" />
          </SelectTrigger>
          <SelectContent>
            {regions.filter(r => r.id && r.name).map((region) => (
              <SelectItem key={region.id} value={region.id}>
                {region.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {!isEdit && (
        <div className="grid gap-2">
          <Label>排序号（自动生成）</Label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={previewSortOrder}
              disabled
              className="bg-muted"
            />
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {provinceForm.type === "domestic" ? "国内: 1-999" : "海外: 1001+"}
            </span>
          </div>
        </div>
      )}
    </div>
    );
  };

  return (
    <Tabs defaultValue="regions" className="space-y-4">
      <TabsList>
        <TabsTrigger value="regions" className="gap-2">
          <MapPin className="h-4 w-4" />
          区域管理
        </TabsTrigger>
        <TabsTrigger value="provinces" className="gap-2">
          <Globe className="h-4 w-4" />
          国家/省份管理
        </TabsTrigger>
      </TabsList>

      {/* 区域管理 */}
      <TabsContent value="regions">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              区域列表
              <Badge variant="secondary" className="ml-2">{regions.length}</Badge>
            </h3>
            <Dialog open={regionDialog} onOpenChange={(open) => {
              setRegionDialog(open);
              if (open) resetRegionForm();
            }}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1">
                  <Plus className="h-4 w-4" />
                  新增区域
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>新增区域</DialogTitle>
                  <DialogDescription>添加新的区域分类</DialogDescription>
                </DialogHeader>
                {renderRegionForm()}
                <DialogFooter>
                  <Button variant="outline" onClick={() => setRegionDialog(false)}>取消</Button>
                  <Button onClick={handleAddRegion}>确认添加</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">排序</TableHead>
                <TableHead>区域名称</TableHead>
                <TableHead>描述</TableHead>
                <TableHead>关联省份数</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {regions.map((region) => {
                // 判断是否为"全部国家/省份"特殊区域
                const isAllRegion = region.name === "全部国家/省份";
                // 特殊区域显示所有省份总数，其他区域显示关联的省份数
                const provinceCount = isAllRegion
                  ? provinces.length
                  : provinces.filter(p => p.region_id === region.id).length;
                return (
                  <TableRow key={region.id}>
                    <TableCell className="text-muted-foreground">{region.sort_order}</TableCell>
                    <TableCell className="font-medium">
                      {region.name}
                      {isAllRegion && (
                        <Badge variant="secondary" className="ml-2 text-xs">系统</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{region.description || "-"}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="cursor-pointer hover:bg-accent"
                        onClick={() => handleViewRegionProvinces(region)}
                      >
                        {provinceCount}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditRegion(region)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {isAllRegion ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground cursor-not-allowed"
                            disabled
                            title="系统区域不可删除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => { setDeletingRegion(region); setDeleteRegionDialog(true); }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>

        {/* 编辑区域弹窗 */}
        <Dialog open={editRegionDialog} onOpenChange={(open) => {
          setEditRegionDialog(open);
          if (!open) {
            setEditingRegion(null);
            resetRegionForm();
          }
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>编辑区域</DialogTitle>
              <DialogDescription>修改区域信息</DialogDescription>
            </DialogHeader>
            {renderRegionForm(true)}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditRegionDialog(false)}>取消</Button>
              <Button onClick={handleSaveRegion}>保存修改</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 删除区域确认 */}
        <AlertDialog open={deleteRegionDialog} onOpenChange={setDeleteRegionDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>确认删除区域？</AlertDialogTitle>
              <AlertDialogDescription>
                您确定要删除区域 "{deletingRegion?.name}" 吗？如果该区域下有省份，将无法删除。
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteRegion} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                确认删除
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 查看区域关联省份对话框 */}
        <Dialog open={regionProvincesDialog} onOpenChange={(open) => {
          setRegionProvincesDialog(open);
          if (!open) {
            setViewingRegion(null);
            setRegionProvincesList([]);
          }
        }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                关联省份/国家
              </DialogTitle>
              <DialogDescription>
                {viewingRegion?.name} 关联的省份/国家列表
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              {regionProvincesList.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">暂无关联省份/国家</div>
              ) : (
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {regionProvincesList.map((province) => (
                    <div
                      key={province.id}
                      className="flex items-center justify-between p-2 rounded-md bg-muted/50"
                    >
                      <span className="text-sm">{province.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {province.type === "domestic" ? "国内" : "海外"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <DialogFooter>
              <div className="flex items-center justify-between w-full">
                <span className="text-sm text-muted-foreground">
                  共 {regionProvincesList.length} 个
                </span>
                <Button variant="outline" onClick={() => setRegionProvincesDialog(false)}>
                  关闭
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TabsContent>

      {/* 国家/省份管理 */}
      <TabsContent value="provinces">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                国家/省份列表
                <Badge variant="secondary" className="ml-2">{filteredProvinces.length}</Badge>
              </h3>
              <Select value={provinceFilter} onValueChange={(v: any) => setProvinceFilter(v)}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  <SelectItem value="domestic">国内省份</SelectItem>
                  <SelectItem value="overseas">海外国家</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Input
                placeholder="搜索名称或拼音..."
                value={provinceSearch}
                onChange={(e) => setProvinceSearch(e.target.value)}
                className="w-[180px]"
              />
              <Dialog open={provinceDialog} onOpenChange={(open) => {
                setProvinceDialog(open);
                if (open) resetProvinceForm();
              }}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1">
                    <Plus className="h-4 w-4" />
                    新增
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>新增国家/省份</DialogTitle>
                    <DialogDescription>添加新的国家或省份</DialogDescription>
                  </DialogHeader>
                  {renderProvinceForm()}
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setProvinceDialog(false)}>取消</Button>
                    <Button onClick={handleAddProvince}>确认添加</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">排序</TableHead>
                <TableHead>名称</TableHead>
                <TableHead>拼音</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>所属区域</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedProvinces.map((province) => (
                <TableRow key={province.id}>
                  <TableCell className="text-muted-foreground">{province.sort_order}</TableCell>
                  <TableCell className="font-medium">
                    {province.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-sm">{province.pinyin || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={province.type === "overseas" ? "border-primary/50 text-primary" : ""}>
                      {province.type === "domestic" ? "国内" : "海外"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {province.region_name ? (
                      <Badge variant="secondary">{province.region_name}</Badge>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleViewHospitals(province)}
                        title="查看关联医院"
                      >
                        <Building2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditProvince(province)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => { setDeletingProvince(province); setDeleteProvinceDialog(true); }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                共 {filteredProvinces.length} 条，第 {currentPage}/{totalPages} 页
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  上一页
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  下一页
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* 编辑省份弹窗 */}
        <Dialog open={editProvinceDialog} onOpenChange={(open) => {
          setEditProvinceDialog(open);
          if (!open) {
            setEditingProvince(null);
            resetProvinceForm();
          }
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>编辑国家/省份</DialogTitle>
              <DialogDescription>修改国家或省份信息</DialogDescription>
            </DialogHeader>
            {renderProvinceForm(true)}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditProvinceDialog(false)}>取消</Button>
              <Button onClick={handleSaveProvince}>保存修改</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 删除省份确认 */}
        <AlertDialog open={deleteProvinceDialog} onOpenChange={setDeleteProvinceDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>确认删除？</AlertDialogTitle>
              <AlertDialogDescription>
                您确定要删除 "{deletingProvince?.name}" 吗？如果有医院使用该省份，将无法删除。
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteProvince} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                确认删除
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 查看关联医院对话框 */}
        <Dialog open={hospitalsDialog} onOpenChange={(open) => {
          setHospitalsDialog(open);
          if (!open) {
            setViewingProvince(null);
            setLinkedHospitals([]);
          }
        }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                关联医院
              </DialogTitle>
              <DialogDescription>
                {viewingProvince?.name} 关联的医院列表
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              {loadingHospitals ? (
                <div className="text-center text-muted-foreground py-8">加载中...</div>
              ) : linkedHospitals.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">暂无关联医院</div>
              ) : (
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {linkedHospitals.map((hospital, index) => (
                    <div
                      key={hospital.id || index}
                      className="flex items-center gap-2 p-2 rounded-md bg-muted/50"
                    >
                      <Building2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="text-sm">{hospital.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <DialogFooter>
              <div className="flex items-center justify-between w-full">
                <span className="text-sm text-muted-foreground">
                  共 {linkedHospitals.length} 家医院
                </span>
                <Button variant="outline" onClick={() => setHospitalsDialog(false)}>
                  关闭
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TabsContent>
    </Tabs>
  );
}
