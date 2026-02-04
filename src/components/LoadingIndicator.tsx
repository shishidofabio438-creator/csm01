import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingIndicatorProps {
  /**
   * 是否显示加载指示器
   */
  isLoading: boolean;

  /**
   * 加载文本
   */
  text?: string;

  /**
   * 大小: 'sm' | 'md' | 'lg'
   */
  size?: 'sm' | 'md' | 'lg';

  /**
   * 自定义 className
   */
  className?: string;

  /**
   * 是否显示为覆盖层
   */
  overlay?: boolean;

  /**
   * 子元素（当不是覆盖层时）
   */
  children?: React.ReactNode;
}

/**
 * 加载指示器组件
 * 用于显示数据加载状态
 *
 * 使用方法:
 * <LoadingIndicator isLoading={loading} text="加载中..." />
 *
 * 或作为覆盖层:
 * <LoadingIndicator isLoading={loading} overlay>
 *   <YourContent />
 * </LoadingIndicator>
 */
export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  isLoading,
  text = '加载中...',
  size = 'md',
  className,
  overlay = false,
  children,
}) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  if (!isLoading && !overlay) {
    return children || null;
  }

  const loader = (
    <div className={cn('flex items-center justify-center gap-2', className)}>
      <Loader2 className={cn('animate-spin', sizeClasses[size])} />
      {text && <span className={textSizeClasses[size]}>{text}</span>}
    </div>
  );

  if (overlay) {
    return (
      <div className="relative">
        {children}
        {isLoading && (
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center rounded-lg">
            {loader}
          </div>
        )}
      </div>
    );
  }

  return loader;
};

/**
 * 骨架屏加载组件
 * 用于显示内容加载时的占位符
 */
export const SkeletonLoader: React.FC<{
  count?: number;
  height?: string;
  className?: string;
}> = ({ count = 3, height = 'h-12', className }) => {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'bg-muted rounded-md animate-pulse',
            height
          )}
        />
      ))}
    </div>
  );
};

/**
 * 表格加载骨架屏
 */
export const TableSkeletonLoader: React.FC<{
  rows?: number;
  columns?: number;
}> = ({ rows = 5, columns = 4 }) => {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="flex gap-2">
          {Array.from({ length: columns }).map((_, colIdx) => (
            <div
              key={colIdx}
              className="flex-1 h-10 bg-muted rounded-md animate-pulse"
            />
          ))}
        </div>
      ))}
    </div>
  );
};

export default LoadingIndicator;
