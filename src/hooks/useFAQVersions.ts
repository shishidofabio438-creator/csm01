import { useState, useEffect } from "react";
import { FAQItem } from "@/data/faqData";

export interface FAQVersion {
  id: string;
  faqId: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  editedBy: string;
  editedAt: string;
  changeDescription?: string;
}

const STORAGE_KEY = "faq_versions";

export function useFAQVersions() {
  const [versions, setVersions] = useState<FAQVersion[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setVersions(JSON.parse(stored));
      } catch {
        setVersions([]);
      }
    }
  }, []);

  const saveVersions = (newVersions: FAQVersion[]) => {
    setVersions(newVersions);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newVersions));
  };

  const addVersion = (faq: FAQItem, editedBy: string, changeDescription?: string) => {
    const newVersion: FAQVersion = {
      id: `v${Date.now()}`,
      faqId: faq.id,
      title: faq.title,
      content: faq.content,
      category: faq.category,
      tags: faq.tags || [],
      editedBy,
      editedAt: new Date().toISOString(),
      changeDescription,
    };
    saveVersions([newVersion, ...versions]);
    return newVersion;
  };

  const getVersionsByFAQId = (faqId: string) => {
    return versions.filter((v) => v.faqId === faqId).sort(
      (a, b) => new Date(b.editedAt).getTime() - new Date(a.editedAt).getTime()
    );
  };

  return {
    versions,
    addVersion,
    getVersionsByFAQId,
  };
}
