import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Upload, 
  Download, 
  FileSpreadsheet, 
  AlertCircle, 
  CheckCircle2,
  X
} from "lucide-react";
import { moduleTypes } from "@/data/mockData";
import { OperationalRecord } from "@/hooks/useOperationalData";
import { useHospitals } from "@/hooks/useDataService";
import { toast } from "@/hooks/use-toast";

interface ExcelImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (records: Omit<OperationalRecord, "id" | "createdAt" | "updatedAt">[]) => void;
}

interface ParsedRow {
  hospitalName: string;
  moduleName: string;
  year: number;
  month: number;
  week: number;
  usageCount: number;
  activeUsers: number;
  completionRate: number;
  satisfactionRate: number;
  valid: boolean;
  errors: string[];
}

export function ExcelImportDialog({ open, onOpenChange, onImport }: ExcelImportDialogProps) {
  const { data: hospitalsData } = useHospitals();
  const hospitals = hospitalsData || [];
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadTemplate = () => {
    const BOM = '\uFEFF';
    const headers = ["医院名称", "模块名称", "年份", "月份", "周", "使用量", "活跃用户", "完成率(%)", "满意度(%)"];

    // 示例数据
    const sampleData = [
      ["北京协和医院", "预问诊", "2024", "1", "1", "1500", "200", "85", "90"],
      ["上海瑞金医院", "分导诊", "2024", "1", "1", "1200", "150", "78", "85"],
    ];

    const csvContent = [
      headers.join(","),
      ...sampleData.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "运营数据导入模板.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({ title: "模板下载成功", description: "请按模板格式填写数据后导入" });
  };

  const parseCSV = (text: string): ParsedRow[] => {
    const lines = text.split("\n").filter(line => line.trim());
    if (lines.length < 2) return [];

    const rows: ParsedRow[] = [];
    
    // 跳过标题行
    for (let i = 1; i < lines.length; i++) {
      const cells = lines[i].split(",").map(c => c.trim().replace(/^"|"$/g, ""));
      const errors: string[] = [];

      const hospitalName = cells[0] || "";
      const moduleName = cells[1] || "";

      // 验证数值输入，处理 NaN 情况
      const yearParsed = parseInt(cells[2]);
      const monthParsed = parseInt(cells[3]);
      const weekParsed = parseInt(cells[4]);
      const usageCountParsed = parseInt(cells[5]);
      const activeUsersParsed = parseInt(cells[6]);
      const completionRateParsed = parseInt(cells[7]);
      const satisfactionRateParsed = parseInt(cells[8]);

      const year = isNaN(yearParsed) ? new Date().getFullYear() : yearParsed;
      const month = isNaN(monthParsed) ? 1 : monthParsed;
      const week = isNaN(weekParsed) ? 1 : weekParsed;
      const usageCount = isNaN(usageCountParsed) ? 0 : usageCountParsed;
      const activeUsers = isNaN(activeUsersParsed) ? 0 : activeUsersParsed;
      const completionRate = isNaN(completionRateParsed) ? 0 : completionRateParsed;
      const satisfactionRate = isNaN(satisfactionRateParsed) ? 0 : satisfactionRateParsed;

      // 验证医院
      const hospital = hospitals.find(p => p.hospitalName === hospitalName);
      if (!hospital) {
        errors.push(`未找到医院: ${hospitalName}`);
      }

      // 验证模块
      const validModules: readonly string[] = moduleTypes;
      if (!validModules.includes(moduleName)) {
        errors.push(`未知模块: ${moduleName}`);
      }

      // 验证数值范围 - 严格检查
      if (isNaN(yearParsed) || year < 1900 || year > 2100) {
        errors.push("年份无效（应为1900-2100）");
      }
      if (isNaN(monthParsed) || month < 1 || month > 12) {
        errors.push("月份无效（应为1-12）");
      }
      if (isNaN(weekParsed) || week < 1 || week > 53) {
        errors.push("周数无效（应为1-53）");
      }
      if (usageCount < 0) errors.push("使用量不能为负数");
      if (activeUsers < 0) errors.push("活跃用户不能为负数");
      if (completionRate < 0 || completionRate > 100) errors.push("完成率应为0-100");
      if (satisfactionRate < 0 || satisfactionRate > 100) errors.push("满意度应为0-100");

      rows.push({
        hospitalName,
        moduleName,
        year,
        month,
        week,
        usageCount,
        activeUsers,
        completionRate,
        satisfactionRate,
        valid: errors.length === 0,
        errors,
      });
    }

    return rows;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseCSV(text);
      setParsedData(parsed);
    };
    reader.readAsText(file, "utf-8");
  };

  const handleImport = () => {
    const validRows = parsedData.filter(r => r.valid);
    if (validRows.length === 0) {
      toast({ 
        title: "导入失败", 
        description: "没有有效的数据行",
        variant: "destructive"
      });
      return;
    }

    setImporting(true);

    const records = validRows.map(row => {
      const hospital = hospitals.find(p => p.hospitalName === row.hospitalName);
      return {
        hospitalId: hospital?.id || "",
        hospitalName: row.hospitalName,
        moduleName: row.moduleName,
        year: row.year,
        month: row.month,
        week: row.week,
        quarter: Math.ceil(row.month / 3),
        usageCount: row.usageCount,
        activeUsers: row.activeUsers,
        completionRate: row.completionRate,
        satisfactionRate: row.satisfactionRate,
      };
    });

    onImport(records);
    
    toast({ 
      title: "导入成功", 
      description: `成功导入 ${validRows.length} 条记录` 
    });

    setImporting(false);
    setParsedData([]);
    setFileName("");
    onOpenChange(false);
  };

  const handleClear = () => {
    setParsedData([]);
    setFileName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const validCount = parsedData.filter(r => r.valid).length;
  const invalidCount = parsedData.filter(r => !r.valid).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            批量导入运营数据
          </DialogTitle>
          <DialogDescription>
            上传CSV格式文件批量导入历史运营数据，请先下载模板查看格式要求
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 下载模板 */}
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <div className="flex items-center gap-3">
              <Download className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium text-sm">下载导入模板</p>
                <p className="text-xs text-muted-foreground">
                  包含示例数据，支持CSV格式
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
              下载模板
            </Button>
          </div>

          {/* 上传区域 */}
          <div 
            className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
            {fileName ? (
              <div className="flex items-center justify-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                <span className="font-medium">{fileName}</span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-6 w-6"
                  onClick={(e) => { e.stopPropagation(); handleClear(); }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <>
                <p className="font-medium">点击或拖拽上传文件</p>
                <p className="text-sm text-muted-foreground mt-1">支持 CSV 格式</p>
              </>
            )}
          </div>

          {/* 解析结果 */}
          {parsedData.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <span>有效: {validCount} 条</span>
                </div>
                {invalidCount > 0 && (
                  <div className="flex items-center gap-2 text-sm">
                    <AlertCircle className="h-4 w-4 text-destructive" />
                    <span>无效: {invalidCount} 条</span>
                  </div>
                )}
              </div>

              {/* 预览表格 */}
              <div className="border rounded-lg max-h-48 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 sticky top-0">
                    <tr>
                      <th className="text-left p-2">状态</th>
                      <th className="text-left p-2">医院</th>
                      <th className="text-left p-2">模块</th>
                      <th className="text-left p-2">周期</th>
                      <th className="text-right p-2">使用量</th>
                      <th className="text-left p-2">错误</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedData.slice(0, 10).map((row, idx) => (
                      <tr key={idx} className={!row.valid ? "bg-destructive/10" : ""}>
                        <td className="p-2">
                          {row.valid ? (
                            <CheckCircle2 className="h-4 w-4 text-success" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-destructive" />
                          )}
                        </td>
                        <td className="p-2">{row.hospitalName}</td>
                        <td className="p-2">{row.moduleName}</td>
                        <td className="p-2">{row.year}年第{row.week}周</td>
                        <td className="p-2 text-right">{row.usageCount.toLocaleString()}</td>
                        <td className="p-2 text-destructive text-xs">
                          {row.errors.join("; ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsedData.length > 10 && (
                  <p className="text-center text-xs text-muted-foreground py-2">
                    显示前10条，共{parsedData.length}条
                  </p>
                )}
              </div>

              {invalidCount > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    有 {invalidCount} 条数据存在错误，这些数据将不会被导入。请检查医院名称和模块名称是否正确。
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button 
            onClick={handleImport} 
            disabled={validCount === 0 || importing}
          >
            {importing ? "导入中..." : `导入 ${validCount} 条数据`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
