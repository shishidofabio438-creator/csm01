// 项目数据 Hook
// 统一从后端API获取项目数据

import { useState, useEffect, useCallback } from 'react';
import {
  fetchProjects,
  fetchProjectById,
  type Project,
  type AggregatedStatus,
  getAggregatedStatus,
} from '@/services/projectService';

interface UseProjectsOptions {
  autoFetch?: boolean;
}

interface UseProjectsReturn {
  projects: Project[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useProjects(options: UseProjectsOptions = {}): UseProjectsReturn {
  const { autoFetch = true } = options;
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProjects();
      setProjects(data);
    } catch (err: any) {
      setError(err.message || '获取项目列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (autoFetch) {
      refresh();
    }
  }, [autoFetch, refresh]);

  return { projects, loading, error, refresh };
}

interface UseProjectReturn {
  project: Project | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useProject(id: string | undefined): UseProjectReturn {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!id) {
      setProject(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchProjectById(id);
      setProject(data);
    } catch (err: any) {
      setError(err.message || '获取项目详情失败');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { project, loading, error, refresh };
}

// 按权限过滤项目
export function filterProjectsByPermission(
  projects: Project[],
  user: { name: string; roles: string[]; region?: string }
): Project[] {
  if (user.roles.includes("admin")) {
    return projects;
  }

  if (user.roles.includes("manager") && user.region) {
    return projects.filter(p => p.region === user.region);
  }

  if (user.roles.includes("csm")) {
    return projects.filter(p => p.manager.name === user.name);
  }

  return [];
}

export default useProjects;
