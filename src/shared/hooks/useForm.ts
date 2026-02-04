// 通用表单Hook
import { useState, useCallback } from 'react';

export interface FormState<T> {
  values: T;
  errors: Partial<Record<keyof T, string>>;
  touched: Partial<Record<keyof T, boolean>>;
  isSubmitting: boolean;
  isValid: boolean;
}

export interface FormActions<T> {
  setFieldValue: <K extends keyof T>(field: K, value: T[K]) => void;
  setFieldError: <K extends keyof T>(field: K, error: string) => void;
  setFieldTouched: <K extends keyof T>(field: K, touched?: boolean) => void;
  setValues: (values: T) => void;
  setErrors: (errors: Partial<Record<keyof T, string>>) => void;
  reset: (values?: T) => void;
  validate: () => boolean;
  handleSubmit: (onSubmit: (values: T) => Promise<void> | void) => Promise<void>;
}

export interface UseFormConfig<T> {
  initialValues: T;
  validate?: (values: T) => Partial<Record<keyof T, string>>;
  onSubmit?: (values: T) => Promise<void> | void;
}

export function useForm<T extends Record<string, any>>(
  config: UseFormConfig<T>
): FormState<T> & FormActions<T> {
  const { initialValues, validate: validateFn } = config;

  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isValid = Object.keys(errors).length === 0;

  const setFieldValue = useCallback(<K extends keyof T>(field: K, value: T[K]) => {
    setValues(prev => ({ ...prev, [field]: value }));
    // 清除该字段的错误
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[field];
      return newErrors;
    });
  }, []);

  const setFieldError = useCallback(<K extends keyof T>(field: K, error: string) => {
    setErrors(prev => ({ ...prev, [field]: error }));
  }, []);

  const setFieldTouched = useCallback(<K extends keyof T>(field: K, isTouched = true) => {
    setTouched(prev => ({ ...prev, [field]: isTouched }));
  }, []);

  const reset = useCallback((newValues?: T) => {
    setValues(newValues || initialValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  const validate = useCallback((): boolean => {
    if (!validateFn) return true;
    const validationErrors = validateFn(values);
    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  }, [validateFn, values]);

  const handleSubmit = useCallback(async (onSubmit: (values: T) => Promise<void> | void) => {
    setIsSubmitting(true);
    try {
      if (validate()) {
        await onSubmit(values);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [validate, values]);

  return {
    values,
    errors,
    touched,
    isSubmitting,
    isValid,
    setFieldValue,
    setFieldError,
    setFieldTouched,
    setValues,
    setErrors,
    reset,
    validate,
    handleSubmit,
  };
}

// 常用验证函数
export const validators = {
  required: (value: any, message = '此字段为必填项'): string | undefined => {
    if (value === undefined || value === null || value === '') {
      return message;
    }
    return undefined;
  },

  minLength: (min: number, message?: string) => (value: string): string | undefined => {
    if (value && value.length < min) {
      return message || `最少需要 ${min} 个字符`;
    }
    return undefined;
  },

  maxLength: (max: number, message?: string) => (value: string): string | undefined => {
    if (value && value.length > max) {
      return message || `最多允许 ${max} 个字符`;
    }
    return undefined;
  },

  email: (value: string, message = '请输入有效的邮箱地址'): string | undefined => {
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return message;
    }
    return undefined;
  },

  pattern: (regex: RegExp, message: string) => (value: string): string | undefined => {
    if (value && !regex.test(value)) {
      return message;
    }
    return undefined;
  },
};
