import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { TimeEntry } from "@/data/timeData";
import { CheckCircle, AlertCircle, Save } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimeEntryEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: TimeEntry | null;
  onSave: (id: string, updates: Partial<TimeEntry>) => void;
}

export function TimeEntryEditDialog({
  open,
  onOpenChange,
  entry,
  onSave,
}: TimeEntryEditDialogProps) {
  const [hours, setHours] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    if (entry) {
      setHours(entry.hours.toString());
      setDescription(entry.description || "");
      setDate(entry.date);
    }
  }, [entry]);

  const handleSave = () => {
    if (!entry || !hours || parseFloat(hours) <= 0) return;
    
    onSave(entry.id, {
      hours: parseFloat(hours),
      description,
      date,
    });
    onOpenChange(false);
  };

  if (!entry) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>编辑工时记录</DialogTitle>
          <DialogDescription>
            修改工时信息后点击保存
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground">医院</Label>
              <p className="font-medium">{entry.hospitalName}</p>
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground">模块</Label>
              <Badge variant="outline">{entry.moduleName}</Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground">人员</Label>
              <p className="font-medium">{entry.personName}</p>
            </div>
            <div className="space-y-2">
              <Label className="text-muted-foreground">类型</Label>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs",
                  entry.isPostAcceptance
                    ? "bg-success/10 text-success border-success/30"
                    : "bg-warning/10 text-warning border-warning/30"
                )}
              >
                {entry.isPostAcceptance ? (
                  <CheckCircle className="h-3 w-3 mr-1" />
                ) : (
                  <AlertCircle className="h-3 w-3 mr-1" />
                )}
                {entry.isPostAcceptance ? "验收后" : "验收前"}
              </Badge>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-date">日期</Label>
            <Input
              id="edit-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-hours">工时（小时）</Label>
            <Input
              id="edit-hours"
              type="number"
              min="0.5"
              step="0.5"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description">工作描述</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="描述工作内容..."
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSave} className="gap-2">
            <Save className="h-4 w-4" />
            保存
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
