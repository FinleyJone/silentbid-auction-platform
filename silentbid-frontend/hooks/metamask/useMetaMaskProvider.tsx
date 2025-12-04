"use client";

// MetaMask provider hook with EIP-6963 support and auto-reconnection
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Eip1193Provider, ethers } from "ethers";
import { useEip6963 } from "./useEip6963";

interface ProviderConnectInfo {
  readonly chainId: string;
}

interface ProviderRpcError extends Error {
  message: string;
  code: number;
  data?: unknown;
}

type ConnectListenerFn = (connectInfo: ProviderConnectInfo) => void;
type DisconnectListenerFn = (error: ProviderRpcError) => void;
type ChainChangedListenerFn = (chainId: string) => void;
type AccountsChangedListenerFn = (accounts: string[]) => void;

type Eip1193EventMap = {
  connect: ConnectListenerFn;
  chainChanged: ChainChangedListenerFn;
  accountsChanged: AccountsChangedListenerFn;
  disconnect: DisconnectListenerFn;
};

type Eip1193EventFn = <E extends keyof Eip1193EventMap>(
  event: E,
  fn: Eip1193EventMap[E]
) => void;

interface Eip1193ProviderWithEvent extends ethers.Eip1193Provider {
  on?: Eip1193EventFn;
  off?: Eip1193EventFn;
  addListener?: Eip1193EventFn;
  removeListener?: Eip1193EventFn;
}

export interface UseMetaMaskState {
  provider: Eip1193Provider | undefined;
  chainId: number | undefined;
  accounts: string[] | undefined;
  isConnected: boolean;
  error: Error | undefined;
  connect: () => void;
}

const STORAGE_KEYS = {
  lastConnectorId: "wallet.lastConnectorId",
  lastAccounts: "wallet.lastAccounts",
  lastChainId: "wallet.lastChainId",
  connected: "wallet.connected",
};

function useMetaMaskInternal(): UseMetaMaskState {
  const { error: eip6963Error, providers } = useEip6963();
  const [_currentProvider, _setCurrentProvider] = useState<
    Eip1193ProviderWithEvent | undefined
  >(undefined);
  const [chainId, _setChainId] = useState<number | undefined>(undefined);
  const [accounts, _setAccounts] = useState<string[] | undefined>(undefined);

  const connectListenerRef = useRef<ConnectListenerFn | undefined>(undefined);
  const disconnectListenerRef = useRef<DisconnectListenerFn | undefined>(
    undefined
  );
  const chainChangedListenerRef = useRef<ChainChangedListenerFn | undefined>(
    undefined
  );
  const accountsChangedListenerRef = useRef<
    AccountsChangedListenerFn | undefined
  >(undefined);

  const metaMaskProviderRef = useRef<Eip1193ProviderWithEvent | undefined>(
    undefined
  );

  const hasProvider = Boolean(_currentProvider);
  const hasAccounts = (accounts?.length ?? 0) > 0;
  const hasChain = typeof chainId === "number";

  const isConnected = hasProvider && hasAccounts && hasChain;

  // Silent restore on mount
  useEffect(() => {
    const restoreConnection = async () => {
      try {
        const lastConnectorId = localStorage.getItem(STORAGE_KEYS.lastConnectorId);
        const lastAccounts = localStorage.getItem(STORAGE_KEYS.lastAccounts);
        const lastChainId = localStorage.getItem(STORAGE_KEYS.lastChainId);

        if (lastConnectorId && lastAccounts) {
          // Find provider by connector ID or name
          const provider = providers.find(
            (p) =>
              p.info.uuid === lastConnectorId ||
              p.info.name.toLowerCase().includes("metamask")
          );

          if (provider) {
            try {
              // Use eth_accounts for silent restore
              const accountsArray = await provider.provider.request({
                method: "eth_accounts",
              });

              if (accountsArray && Array.isArray(accountsArray) && accountsArray.length > 0) {
                const chainIdHex = await provider.provider.request({
                  method: "eth_chainId",
                });

                _setCurrentProvider(provider.provider as Eip1193ProviderWithEvent);
                _setChainId(Number.parseInt(chainIdHex as string, 16));
                _setAccounts(accountsArray as string[]);

                // Update storage
                localStorage.setItem(STORAGE_KEYS.lastConnectorId, lastConnectorId);
                localStorage.setItem(STORAGE_KEYS.lastAccounts, JSON.stringify(accountsArray));
                localStorage.setItem(STORAGE_KEYS.lastChainId, chainIdHex as string);
                localStorage.setItem(STORAGE_KEYS.connected, "true");
              }
            } catch (e) {
              console.warn("Failed to restore connection:", e);
            }
          }
        }
      } catch (e) {
        console.warn("Failed to restore wallet connection:", e);
      }
    };

    if (providers.length > 0) {
      restoreConnection();
    }
  }, [providers]);

  const connect = useCallback(() => {
    if (!_currentProvider) {
      // Try to find MetaMask provider
      const metaMaskProvider = providers.find(
        (p) => p.info.name.toLowerCase().includes("metamask")
      );
      if (metaMaskProvider) {
        metaMaskProvider.provider.request({ method: "eth_requestAccounts" });
      }
      return;
    }

    if (accounts && accounts.length > 0) {
      return;
    }

    _currentProvider.request({ method: "eth_requestAccounts" });
  }, [_currentProvider, accounts, providers]);

  useEffect(() => {
    let next: Eip1193ProviderWithEvent | undefined = undefined;
    for (let i = 0; i < providers.length; ++i) {
      if (providers[i].info.name.toLowerCase().includes("metamask")) {
        next = providers[i].provider as Eip1193ProviderWithEvent;
        break;
      }
    }

    const prev = metaMaskProviderRef.current;
    if (prev === next) {
      return;
    }

    // Cleanup previous listeners
    if (prev) {
      if (connectListenerRef.current) {
        prev.off?.("connect", connectListenerRef.current);
        prev.removeListener?.("connect", connectListenerRef.current);
        connectListenerRef.current = undefined;
      }
      if (disconnectListenerRef.current) {
        prev.off?.("disconnect", disconnectListenerRef.current);
        prev.removeListener?.("disconnect", disconnectListenerRef.current);
        disconnectListenerRef.current = undefined;
      }
      if (chainChangedListenerRef.current) {
        prev.off?.("chainChanged", chainChangedListenerRef.current);
        prev.removeListener?.("chainChanged", chainChangedListenerRef.current);
        chainChangedListenerRef.current = undefined;
      }
      if (accountsChangedListenerRef.current) {
        prev.off?.("accountsChanged", accountsChangedListenerRef.current);
        prev.removeListener?.(
          "accountsChanged",
          accountsChangedListenerRef.current
        );
        accountsChangedListenerRef.current = undefined;
      }
    }

    _setCurrentProvider(undefined);
    _setChainId(undefined);
    _setAccounts(undefined);

    metaMaskProviderRef.current = next;

    if (next) {
      // Setup listeners
      const nextConnectListener: ConnectListenerFn = (connectInfo: ProviderConnectInfo) => {
        if (next !== metaMaskProviderRef.current) {
          return;
        }
        console.log(`[useMetaMask] on('connect') chainId=${connectInfo.chainId}`);
        _setCurrentProvider(next);
        _setChainId(Number.parseInt(connectInfo.chainId, 16));
      };
      connectListenerRef.current = nextConnectListener;

      const nextDisconnectListener: DisconnectListenerFn = (error: ProviderRpcError) => {
        if (next !== metaMaskProviderRef.current) {
          return;
        }
        console.log(`[useMetaMask] on('disconnect') error code=${error.code}`);
        _setCurrentProvider(undefined);
        _setChainId(undefined);
        _setAccounts(undefined);
        localStorage.removeItem(STORAGE_KEYS.connected);
      };
      disconnectListenerRef.current = nextDisconnectListener;

      const nextChainChangedListener: ChainChangedListenerFn = (chainId: string) => {
        if (next !== metaMaskProviderRef.current) {
          return;
        }
        console.log(`[useMetaMask] on('chainChanged') chainId=${chainId}`);
        const chainIdNum = Number.parseInt(chainId, 16);
        _setCurrentProvider(next);
        _setChainId(chainIdNum);
        localStorage.setItem(STORAGE_KEYS.lastChainId, chainId);
      };
      chainChangedListenerRef.current = nextChainChangedListener;

      const nextAccountsChangedListener: AccountsChangedListenerFn = (accounts: string[]) => {
        if (next !== metaMaskProviderRef.current) {
          return;
        }
        console.log(
          `[useMetaMask] on('accountsChanged') accounts.length=${accounts.length}`
        );
        _setCurrentProvider(next);
        _setAccounts(accounts);
        if (accounts.length > 0) {
          localStorage.setItem(STORAGE_KEYS.lastAccounts, JSON.stringify(accounts));
          localStorage.setItem(STORAGE_KEYS.connected, "true");
        } else {
          localStorage.removeItem(STORAGE_KEYS.lastAccounts);
          localStorage.removeItem(STORAGE_KEYS.connected);
        }
      };
      accountsChangedListenerRef.current = nextAccountsChangedListener;

      if (next.on) {
        next.on("connect", nextConnectListener);
        next.on("disconnect", nextDisconnectListener);
        next.on("chainChanged", nextChainChangedListener);
        next.on("accountsChanged", nextAccountsChangedListener);
      } else {
        next.addListener?.("connect", nextConnectListener);
        next.addListener?.("disconnect", nextDisconnectListener);
        next.addListener?.("chainChanged", nextChainChangedListener);
        next.addListener?.("accountsChanged", nextAccountsChangedListener);
      }

      // Initialize state
      const updateChainId = async () => {
        if (next !== metaMaskProviderRef.current) {
          return;
        }

        try {
          const [chainIdHex, accountsArray] = await Promise.all([
            next.request({ method: "eth_chainId" }),
            next.request({ method: "eth_accounts" }),
          ]);

          console.log(
            `[useMetaMask] connected to chainId=${chainIdHex} accounts.length=${accountsArray.length}`
          );

          _setCurrentProvider(next);
          _setChainId(Number.parseInt(chainIdHex as string, 16));
          _setAccounts(accountsArray as string[]);

          if (accountsArray && Array.isArray(accountsArray) && accountsArray.length > 0) {
            localStorage.setItem(STORAGE_KEYS.lastAccounts, JSON.stringify(accountsArray));
            localStorage.setItem(STORAGE_KEYS.lastChainId, chainIdHex as string);
            localStorage.setItem(STORAGE_KEYS.connected, "true");
          }
        } catch {
          console.log(`[useMetaMask] not connected!`);
          _setCurrentProvider(next);
          _setChainId(undefined);
          _setAccounts(undefined);
        }
      };

      updateChainId();
    }
  }, [providers]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const current = metaMaskProviderRef.current;

      if (current) {
        const chainChangedListener = chainChangedListenerRef.current;
        const accountsChangedListener = accountsChangedListenerRef.current;
        const connectListener = connectListenerRef.current;
        const disconnectListener = disconnectListenerRef.current;

        if (connectListener) {
          current.off?.("connect", connectListener);
          current.removeListener?.("connect", connectListener);
        }
        if (disconnectListener) {
          current.off?.("disconnect", disconnectListener);
          current.removeListener?.("disconnect", disconnectListener);
        }
        if (chainChangedListener) {
          current.off?.("chainChanged", chainChangedListener);
          current.removeListener?.("chainChanged", chainChangedListener);
        }
        if (accountsChangedListener) {
          current.off?.("accountsChanged", accountsChangedListener);
          current.removeListener?.("accountsChanged", accountsChangedListener);
        }
      }

      chainChangedListenerRef.current = undefined;
      metaMaskProviderRef.current = undefined;
    };
  }, []);

  return {
    provider: _currentProvider,
    chainId,
    accounts,
    isConnected,
    error: eip6963Error,
    connect,
  };
}

interface MetaMaskProviderProps {
  children: ReactNode;
}

const MetaMaskContext = createContext<UseMetaMaskState | undefined>(undefined);

export const MetaMaskProvider: React.FC<MetaMaskProviderProps> = ({
  children,
}) => {
  const { provider, chainId, accounts, isConnected, error, connect } =
    useMetaMaskInternal();
  return (
    <MetaMaskContext.Provider
      value={{
        provider,
        chainId,
        accounts,
        isConnected,
        error,
        connect,
      }}
    >
      {children}
    </MetaMaskContext.Provider>
  );
};

export function useMetaMask() {
  const context = useContext(MetaMaskContext);
  if (context === undefined) {
    throw new Error("useMetaMask must be used within a MetaMaskProvider");
  }
  return context;
}


