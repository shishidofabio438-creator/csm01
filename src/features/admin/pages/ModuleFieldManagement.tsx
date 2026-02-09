import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Database, Calendar } from "lucide-react";
import HospitalBaselineManagement from "./HospitalBaselineManagement";
import ModuleWeeklyFieldManagement from "./ModuleWeeklyFieldManagement";

/**
 * 字段配置页面
 *
 * 包含两部分：
 * 1. 医院基线数据配置 - 医院级别的初始化数据，作为各模块计算的分母或参考值
 * 2. 模块周数据配置 - 各模块独立的周数据录入字段配置
 */
export default function ModuleFieldManagement() {
  return (
    <div className="space-y-4">
      <Tabs defaultValue="baseline" className="space-y-4">
        <TabsList>
          <TabsTrigger value="baseline" className="gap-2">
            <Database className="h-4 w-4" />
            医院基线数据
          </TabsTrigger>
          <TabsTrigger value="weekly" className="gap-2">
            <Calendar className="h-4 w-4" />
            模块周数据
          </TabsTrigger>
        </TabsList>

        <TabsContent value="baseline">
          <HospitalBaselineManagement />
        </TabsContent>

        <TabsContent value="weekly">
          <ModuleWeeklyFieldManagement />
        </TabsContent>
      </Tabs>
    </div>
  );
}
