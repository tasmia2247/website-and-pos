import React, { createContext, useCallback, useContext, useState } from 'react';

type Toast = { id: number; message: string; kind: 'ok' | 'err' | 'default' };
type ToastCtx = { push: (message: string, kind?: Toast['kind']) => void };
const Ctx = createContext<ToastCtx | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((message: string, kind: Toast['kind'] = 'default') => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, message, kind }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3000);
  }, []);
  return (
    <Ctx.Provider value={{ push }}>
      {children}
      <div style={{ position: 'fixed', bottom: 24, right: 24, display: 'flex', flexDirection: 'column', gap: 8, zIndex: 900 }}>
        {list.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`} style={{ position: 'static' }}>{t.message}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
