import { FAQVersion } from "@/hooks/useFAQVersions";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, User, Clock, FileText, ChevronRight } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface FAQVersionHistoryProps {
  versions: FAQVersion[];
}

export function FAQVersionHistory({ versions }: FAQVersionHistoryProps) {
  if (versions.length === 0) {
    return (
      <Card className="p-6">
        <div className="text-center text-muted-foreground py-8">
          <History className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p>暂无版本历史记录</p>
          <p className="text-sm mt-1">编辑保存后将记录版本历史</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-4">
        <History className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">版本历史</h3>
        <Badge variant="secondary" className="text-xs">
          {versions.length} 个版本
        </Badge>
      </div>
      <ScrollArea className="h-[400px] pr-4">
        <Accordion type="single" collapsible className="space-y-2">
          {versions.map((version, index) => (
            <AccordionItem
              key={version.id}
              value={version.id}
              className="border rounded-lg px-3"
            >
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-3 text-left">
                  <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-medium">
                    {versions.length - index}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium">{version.editedBy}</span>
                      <span className="text-muted-foreground">·</span>
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        {format(new Date(version.editedAt), "yyyy-MM-dd HH:mm", {
                          locale: zhCN,
                        })}
                      </span>
                    </div>
                    {version.changeDescription && (
                      <p className="text-xs text-muted-foreground mt-1 truncate">
                        {version.changeDescription}
                      </p>
                    )}
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3 pt-2 pb-1">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">标题</p>
                    <p className="text-sm font-medium">{version.title}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">分类</p>
                    <Badge variant="outline">{version.category}</Badge>
                  </div>
                  {version.tags.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">标签</p>
                      <div className="flex flex-wrap gap-1">
                        {version.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">内容预览</p>
                    <div
                      className="text-sm p-3 bg-muted/30 rounded-lg border max-h-[200px] overflow-auto prose prose-sm"
                      dangerouslySetInnerHTML={{ __html: version.content }}
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </ScrollArea>
    </Card>
  );
}
