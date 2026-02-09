import { useState, useRef } from "react";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "@/hooks/use-toast";
import type { FAQItem, FAQCategory, FAQStatus } from "@/data/faqData";
import { categoryReviewers } from "@/data/faqData";
import { useAuth } from "@/hooks/useAuth";

interface FAQExcelImportProps {
  onImport: (faqs: FAQItem[]) => void;
}

interface ParsedRow {
  title: string;
  category: string;
  moduleName?: string;
  content: string;
  tags?: string;
  isValid: boolean;
  errors: string[];
}

const validCategories: FAQCategory[] = ["门诊", "住院", "检验", "系统操作", "其他"];

export function FAQExcelImport({ onImport }: FAQExcelImportProps) {
  const { user } = useAuth();
  const currentUser = user || { id: '', name: '导入用户' };
  const [open, setOpen] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      parseCSV(text);
    };
    reader.readAsText(file, "UTF-8");
  };

  const parseCSV = (text: string) => {
    const lines = text.split("\n").filter(line => line.trim());
    if (lines.length < 2) {
      toast({ title: "文件为空", description: "请确保文件包含表头和数据行", variant: "destructive" });
      return;
    }

    // 解析表头
    const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase());
    const titleIdx = headers.findIndex(h => h.includes("标题") || h === "title");
    const categoryIdx = headers.findIndex(h => h.includes("分类") || h === "category");
    const moduleIdx = headers.findIndex(h => h.includes("模块") || h === "module");
    const contentIdx = headers.findIndex(h => h.includes("内容") || h === "content");
    const tagsIdx = headers.findIndex(h => h.includes("标签") || h === "tags");

    if (titleIdx === -1 || contentIdx === -1) {
      toast({ 
        title: "格式错误", 
        description: "必须包含'标题'和'内容'列", 
        variant: "destructive" 
      });
      return;
    }

    const parsed: ParsedRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      const title = values[titleIdx]?.trim() || "";
      const category = values[categoryIdx]?.trim() || "其他";
      const moduleName = moduleIdx !== -1 ? values[moduleIdx]?.trim() : undefined;
      const content = values[contentIdx]?.trim() || "";
      const tags = tagsIdx !== -1 ? values[tagsIdx]?.trim() : undefined;

      const errors: string[] = [];
      if (!title) errors.push("标题不能为空");
      if (!content) errors.push("内容不能为空");
      if (!validCategories.includes(category as FAQCategory)) {
        errors.push("分类\"" + category + "\"无效");
      }

      parsed.push({
        title,
        category,
        moduleName,
        content,
        tags,
        isValid: errors.length === 0,
        errors,
      });
    }

    setParsedData(parsed);
    setOpen(true);
  };

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        result.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  };

  const handleImport = () => {
    const validRows = parsedData.filter(row => row.isValid);
    if (validRows.length === 0) {
      toast({ title: "无有效数据", description: "请检查数据格式", variant: "destructive" });
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    const newFAQs: FAQItem[] = validRows.map((row, index) => {
      const category = row.category as FAQCategory;
      const reviewer = categoryReviewers[category] || categoryReviewers["其他"];
      
      return {
        id: `faq_import_${Date.now()}_${index}`,
        category,
        moduleName: row.moduleName,
        title: row.title,
        content: `<p>${row.content.replace(/\n/g, "</p><p>")}</p>`,
        status: "草稿" as FAQStatus,
        reviewer: reviewer.name,
        reviewerId: reviewer.id,
        createdBy: currentUser.name,
        createdAt: today,
        updatedAt: today,
        likes: 0,
        dislikes: 0,
        favorites: 0,
        views: 0,
        tags: row.tags ? row.tags.split(",").map(t => t.trim()) : undefined,
      };
    });

    onImport(newFAQs);
    toast({ 
      title: "导入成功", 
      description: `已导入 ${newFAQs.length} 条FAQ（草稿状态）` 
    });
    
    setOpen(false);
    setParsedData([]);
    setFileName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDownloadTemplate = () => {
    const BOM = "\uFEFF";
    const template = `标题,分类,模块,内容,标签
预问诊模板配置说明,门诊,预问诊,配置步骤：1.进入管理后台；2.选择科室；3.编辑问题,预问诊,模板配置
检验报告解读异常,检验,智慧检验,请先确认数据同步状态，清除缓存后重试,智慧检验,故障`;
    
    const blob = new Blob([BOM + template], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "FAQ导入模板.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const validCount = parsedData.filter(r => r.isValid).length;
  const invalidCount = parsedData.length - validCount;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.txt"
        onChange={handleFileSelect}
        className="hidden"
      />
      
      <Button 
        variant="outline" 
        onClick={() => fileInputRef.current?.click()}
        className="gap-2"
      >
        <Upload className="h-4 w-4" />
        批量导入
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              导入预览 - {fileName}
            </DialogTitle>
            <DialogDescription>
              共解析 {parsedData.length} 条数据，有效 {validCount} 条
              {invalidCount > 0 && (
                <span className="text-destructive">，无效 {invalidCount} 条</span>
              )}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-[400px] rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[60px]">状态</TableHead>
                  <TableHead>标题</TableHead>
                  <TableHead className="w-[80px]">分类</TableHead>
                  <TableHead className="w-[80px]">模块</TableHead>
                  <TableHead className="w-[200px]">内容预览</TableHead>
                  <TableHead className="w-[150px]">问题</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {parsedData.map((row, idx) => (
                  <TableRow key={idx} className={row.isValid ? "" : "bg-destructive/5"}>
                    <TableCell>
                      {row.isValid ? (
                        <CheckCircle className="h-4 w-4 text-success" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-destructive" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{row.title || "-"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">{row.category}</Badge>
                    </TableCell>
                    <TableCell>{row.moduleName || "-"}</TableCell>
                    <TableCell className="text-muted-foreground text-sm truncate max-w-[200px]">
                      {row.content || "-"}
                    </TableCell>
                    <TableCell>
                      {row.errors.length > 0 && (
                        <span className="text-xs text-destructive">
                          {row.errors.join("; ")}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={handleDownloadTemplate} className="gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              下载模板
            </Button>
            <div className="flex-1" />
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button onClick={handleImport} disabled={validCount === 0} className="gap-2">
              <CheckCircle className="h-4 w-4" />
              导入 {validCount} 条
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
