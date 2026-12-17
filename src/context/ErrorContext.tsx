import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  subscribeToAppErrors,
  type StandardizedAppError,
} from '../lib/errors';

interface ErrorContextValue {
  toasts: StandardizedAppError[];
  blockingError: StandardizedAppError | null;
  dismissToast: (id: string) => void;
  dismissBlockingError: () => void;
}

const ErrorContext = createContext<ErrorContextValue | null>(null);

export const ErrorProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<StandardizedAppError[]>([]);
  const [blockingError, setBlockingError] = useState<StandardizedAppError | null>(
    null
  );

  useEffect(() => {
    return subscribeToAppErrors((err) => {
      if (err.severity === 'blocking') {
        setBlockingError(err);
      } else {
        setToasts((prev) => [err, ...prev].slice(0, 3));
      }
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissBlockingError = useCallback(() => {
    setBlockingError(null);
  }, []);

  return (
    <ErrorContext.Provider
      value={{ toasts, blockingError, dismissToast, dismissBlockingError }}
    >
      {children}
    </ErrorContext.Provider>
  );
};

export function useErrorState(): ErrorContextValue {
  const ctx = useContext(ErrorContext);
  if (!ctx) {
    throw new Error('useErrorState must be used inside ErrorProvider');
  }
  return ctx;
}
