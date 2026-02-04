import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  Save, 
  Send, 
  FileText, 
  Image, 
  Link2, 
  Bold,
  Italic,
  List,
  ListOrdered,
  CheckCircle,
  XCircle,
  AlertCircle,
  Bug,
  History
} from "lucide-react";
import { 
  FAQCategory, 
  FAQItem, 
  FAQStatus,
  categoryReviewers, 
  mockFAQs,
  faqStatusColorMap 
} from "@/data/faqData";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { useFAQVersions } from "@/hooks/useFAQVersions";
import { FAQVersionHistory } from "@/components/faq/FAQVersionHistory";

const categories: FAQCategory[] = ["门诊", "住院", "检验", "系统操作", "其他"];

export default function FAQEditor() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = id && id !== "new";

  const [formData, setFormData] = useState({
    category: "" as FAQCategory | "",
    title: "",
    content: "",
    reviewer: "",
    reviewerId: "",
    relatedBugId: "",
    tags: [] as string[],
    images: [] as string[],
  });

  const [existingFAQ, setExistingFAQ] = useState<FAQItem | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("edit");

  const { addVersion, getVersionsByFAQId } = useFAQVersions();
  const faqVersions = existingFAQ ? getVersionsByFAQId(existingFAQ.id) : [];

  // Load existing FAQ if editing
  useEffect(() => {
    if (isEditing) {
      const faq = mockFAQs.find(f => f.id === id);
      if (faq) {
        setExistingFAQ(faq);
        setFormData({
          category: faq.category,
          title: faq.title,
          content: faq.content,
          reviewer: faq.reviewer,
          reviewerId: faq.reviewerId,
          relatedBugId: faq.relatedBugId || "",
          tags: faq.tags || [],
          images: faq.images || [],
        });
      }
    }
  }, [id, isEditing]);

  // Auto-assign reviewer based on category
  useEffect(() => {
    if (formData.category && !isEditing) {
      const defaultReviewer = categoryReviewers[formData.category];
      setFormData(prev => ({
        ...prev,
        reviewer: defaultReviewer.name,
        reviewerId: defaultReviewer.id,
      }));
    }
  }, [formData.category, isEditing]);

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }));
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag),
    }));
  };

  const handleSaveDraft = () => {
    if (!formData.category || !formData.title || !formData.content) {
      toast({
        title: "保存失败",
        description: "请填写必填字段：分类、标题、回复内容",
        variant: "destructive",
      });
      return;
    }
    
    // Save version history when editing existing FAQ
    if (existingFAQ) {
      addVersion(
        { ...existingFAQ, ...formData, category: formData.category as FAQCategory },
        "当前用户",
        "保存草稿"
      );
    }
    
    toast({
      title: "已保存草稿",
      description: "您可以稍后继续编辑",
    });
    navigate("/faq");
  };

  const handleSubmitForReview = () => {
    if (!formData.category || !formData.title || !formData.content) {
      toast({
        title: "提交失败",
        description: "请填写必填字段：分类、标题、回复内容",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    // Save version history when submitting
    if (existingFAQ) {
      addVersion(
        { ...existingFAQ, ...formData, category: formData.category as FAQCategory },
        "当前用户",
        "提交审核"
      );
    }
    
    // Simulate API call
    setTimeout(() => {
      toast({
        title: "已提交审核",
        description: `审核人: ${formData.reviewer}，请等待审核结果`,
      });
      setIsSubmitting(false);
      navigate("/faq");
    }, 1000);
  };

  const handleApprove = () => {
    toast({
      title: "已发布",
      description: "FAQ已审核通过并发布",
    });
    navigate("/faq");
  };

  const handleReject = () => {
    // In real app, show a dialog to input reject reason
    toast({
      title: "已驳回",
      description: "FAQ已驳回，请修改后重新提交",
      variant: "destructive",
    });
    navigate("/faq");
  };

  const canReview = existingFAQ?.status === "待审核";
  const canEdit = !existingFAQ || existingFAQ.status === "草稿" || existingFAQ.status === "已驳回";

  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/faq")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">
              {isEditing ? "编辑FAQ" : "新增FAQ"}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {isEditing ? "修改问答内容" : "创建标准化问答，帮助医生快速解决问题"}
            </p>
          </div>
          {existingFAQ && (
            <span className={cn(
              "status-badge",
              faqStatusColorMap[existingFAQ.status].bg,
              faqStatusColorMap[existingFAQ.status].text
            )}>
              <span className={cn("w-1.5 h-1.5 rounded-full", faqStatusColorMap[existingFAQ.status].dot)} />
              {existingFAQ.status}
            </span>
          )}
        </div>

        {/* Reject Reason Alert */}
        {existingFAQ?.status === "已驳回" && existingFAQ.rejectReason && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-destructive">审核未通过</p>
              <p className="text-sm text-destructive/80 mt-1">{existingFAQ.rejectReason}</p>
            </div>
          </div>
        )}

        {/* Tabs for Edit / Version History */}
        {isEditing && (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2 lg:w-auto lg:inline-grid">
              <TabsTrigger value="edit" className="gap-2">
                <FileText className="h-4 w-4" />
                编辑内容
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-2">
                <History className="h-4 w-4" />
                版本历史
                {faqVersions.length > 0 && (
                  <Badge variant="secondary" className="text-xs ml-1">
                    {faqVersions.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="edit" className="space-y-6 mt-4">
              <Card>
            <CardHeader>
              <CardTitle className="text-lg">基本信息</CardTitle>
              <CardDescription>填写问题的基本分类和标题</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">问题分类 *</Label>
                  <Select 
                    value={formData.category} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, category: value as FAQCategory }))}
                    disabled={!canEdit}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择分类" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reviewer">审核人</Label>
                  <Select 
                    value={formData.reviewerId} 
                    onValueChange={(value) => {
                      const reviewer = Object.values(categoryReviewers).find(r => r.id === value);
                      if (reviewer) {
                        setFormData(prev => ({ 
                          ...prev, 
                          reviewer: reviewer.name,
                          reviewerId: reviewer.id 
                        }));
                      }
                    }}
                    disabled={!canEdit}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择审核人" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(categoryReviewers).map(([cat, reviewer]) => (
                        <SelectItem key={reviewer.id} value={reviewer.id}>
                          {reviewer.name} ({cat})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="title">问题标题 *</Label>
                <Input
                  id="title"
                  placeholder="输入医生常问的问题描述"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  disabled={!canEdit}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="relatedBug">关联Bug</Label>
                <div className="flex gap-2">
                  <Bug className="h-4 w-4 text-muted-foreground mt-2.5" />
                  <Input
                    id="relatedBug"
                    placeholder="如由Bug转化而来，输入Bug ID"
                    value={formData.relatedBugId}
                    onChange={(e) => setFormData(prev => ({ ...prev, relatedBugId: e.target.value }))}
                    disabled={!canEdit}
                    className="flex-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">标准回复</CardTitle>
              <CardDescription>支持富文本编辑，可插入图片和链接</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Rich Text Toolbar (simplified) */}
              <div className="flex items-center gap-1 p-2 bg-muted/50 rounded-lg border border-border">
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={!canEdit}>
                  <Bold className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={!canEdit}>
                  <Italic className="h-4 w-4" />
                </Button>
                <Separator orientation="vertical" className="h-6 mx-1" />
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={!canEdit}>
                  <List className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={!canEdit}>
                  <ListOrdered className="h-4 w-4" />
                </Button>
                <Separator orientation="vertical" className="h-6 mx-1" />
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={!canEdit}>
                  <Image className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={!canEdit}>
                  <Link2 className="h-4 w-4" />
                </Button>
                <span className="text-xs text-muted-foreground ml-auto">
                  提示：标红文字请使用 &lt;span style="color: red"&gt;...&lt;/span&gt;
                </span>
              </div>

              <Textarea
                placeholder="输入标准回复内容，支持HTML格式..."
                value={formData.content}
                onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                className="min-h-[200px] font-mono text-sm"
                disabled={!canEdit}
              />

              {/* Content Preview */}
              {formData.content && (
                <div className="space-y-2">
                  <Label>预览效果</Label>
                  <div 
                    className="p-4 bg-muted/30 rounded-lg border border-border prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: formData.content }}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">标签管理</CardTitle>
              <CardDescription>添加标签方便搜索和分类</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="输入标签名称"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag())}
                  disabled={!canEdit}
                  className="flex-1"
                />
                <Button variant="outline" onClick={handleAddTag} disabled={!canEdit}>
                  添加
                </Button>
              </div>
              
              {formData.tags.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {formData.tags.map(tag => (
                    <Badge 
                      key={tag} 
                      variant="secondary"
                      className="cursor-pointer hover:bg-destructive/20"
                      onClick={() => canEdit && handleRemoveTag(tag)}
                    >
                      {tag}
                      {canEdit && <XCircle className="h-3 w-3 ml-1" />}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pb-6">
            <Button variant="outline" onClick={() => navigate("/faq")}>
              取消
            </Button>
            
            {canEdit && (
              <>
                <Button variant="outline" onClick={handleSaveDraft} className="gap-2">
                  <Save className="h-4 w-4" />
                  保存草稿
                </Button>
                <Button onClick={handleSubmitForReview} disabled={isSubmitting} className="gap-2">
                  <Send className="h-4 w-4" />
                  {isSubmitting ? "提交中..." : "提交审核"}
                </Button>
              </>
            )}

            {canReview && (
              <>
                <Button variant="destructive" onClick={handleReject} className="gap-2">
                  <XCircle className="h-4 w-4" />
                  驳回
                </Button>
                <Button onClick={handleApprove} className="gap-2 bg-success hover:bg-success/90">
                  <CheckCircle className="h-4 w-4" />
                  审核通过并发布
                </Button>
              </>
            )}
          </div>
            </TabsContent>

            <TabsContent value="history" className="mt-4">
              <FAQVersionHistory versions={faqVersions} />
            </TabsContent>
          </Tabs>
        )}

        {/* Non-editing mode (new FAQ) */}
        {!isEditing && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">基本信息</CardTitle>
                <CardDescription>填写问题的基本分类和标题</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category">问题分类 *</Label>
                    <Select 
                      value={formData.category} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, category: value as FAQCategory }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择分类" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reviewer">审核人</Label>
                    <Select 
                      value={formData.reviewerId} 
                      onValueChange={(value) => {
                        const reviewer = Object.values(categoryReviewers).find(r => r.id === value);
                        if (reviewer) {
                          setFormData(prev => ({ 
                            ...prev, 
                            reviewer: reviewer.name,
                            reviewerId: reviewer.id 
                          }));
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择审核人" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(categoryReviewers).map(([cat, reviewer]) => (
                          <SelectItem key={reviewer.id} value={reviewer.id}>
                            {reviewer.name} ({cat})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title">问题标题 *</Label>
                  <Input
                    id="title"
                    placeholder="输入医生常问的问题描述"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="relatedBug">关联Bug</Label>
                  <div className="flex gap-2">
                    <Bug className="h-4 w-4 text-muted-foreground mt-2.5" />
                    <Input
                      id="relatedBug"
                      placeholder="如由Bug转化而来，输入Bug ID"
                      value={formData.relatedBugId}
                      onChange={(e) => setFormData(prev => ({ ...prev, relatedBugId: e.target.value }))}
                      className="flex-1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">标准回复</CardTitle>
                <CardDescription>支持富文本编辑，可插入图片和链接</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="输入标准回复内容，支持HTML格式..."
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  className="min-h-[200px] font-mono text-sm"
                />

                {formData.content && (
                  <div className="space-y-2">
                    <Label>预览效果</Label>
                    <div 
                      className="p-4 bg-muted/30 rounded-lg border border-border prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: formData.content }}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-end gap-3 pb-6">
              <Button variant="outline" onClick={() => navigate("/faq")}>
                取消
              </Button>
              <Button variant="outline" onClick={handleSaveDraft} className="gap-2">
                <Save className="h-4 w-4" />
                保存草稿
              </Button>
              <Button onClick={handleSubmitForReview} disabled={isSubmitting} className="gap-2">
                <Send className="h-4 w-4" />
                {isSubmitting ? "提交中..." : "提交审核"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
