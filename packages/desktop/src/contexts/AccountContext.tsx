import { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { ZendeskAccount } from "@/types";

interface AccountContextValue {
  accounts: ZendeskAccount[];
  selectedAccountId: string;
  setSelectedAccountId: (id: string) => void;
  refreshAccounts: () => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = useState<ZendeskAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");

  const refreshAccounts = useCallback(async () => {
    const list = await window.electron.accounts.list();
    setAccounts(list);
    setSelectedAccountId((prev) => {
      if (list.length === 0) return "";
      if (list.some((a) => a.id === prev)) return prev;
      return list[0].id;
    });
  }, []);

  useEffect(() => {
    window.electron.accounts.list().then(setAccounts);
  }, []);

  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedAccountId]);

  const handleSetSelected = useCallback((id: string) => {
    setSelectedAccountId(id);
  }, []);

  return (
    <AccountContext.Provider
      value={{
        accounts,
        selectedAccountId,
        setSelectedAccountId: handleSetSelected,
        refreshAccounts,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used within AccountProvider");
  return ctx;
}
