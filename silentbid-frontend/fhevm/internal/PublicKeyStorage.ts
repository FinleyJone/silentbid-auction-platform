// Simplified PublicKeyStorage using localStorage
type FhevmInstanceConfigPublicKey = {
  data: Uint8Array | null;
  id: string | null;
};

type FhevmInstanceConfigPublicParams = {
  "2048": {
    publicParamsId: string;
    publicParams: Uint8Array;
  };
};

function storageKey(aclAddress: string, type: "key" | "params"): string {
  return `fhevm:${type}:${aclAddress}`;
}

export async function publicKeyStorageGet(aclAddress: `0x${string}`): Promise<{
  publicKey?: FhevmInstanceConfigPublicKey;
  publicParams: FhevmInstanceConfigPublicParams | null;
}> {
  if (typeof window === "undefined") {
    return { publicParams: null };
  }

  try {
    const keyData = localStorage.getItem(storageKey(aclAddress, "key"));
    const paramsData = localStorage.getItem(storageKey(aclAddress, "params"));

    let publicKey: FhevmInstanceConfigPublicKey | undefined = undefined;
    if (keyData) {
      const parsed = JSON.parse(keyData);
      if (parsed.id && parsed.data) {
        publicKey = {
          id: parsed.id,
          data: new Uint8Array(parsed.data),
        };
      }
    }

    let publicParams: FhevmInstanceConfigPublicParams | null = null;
    if (paramsData) {
      const parsed = JSON.parse(paramsData);
      if (parsed.publicParamsId && parsed.publicParams) {
        publicParams = {
          "2048": {
            publicParamsId: parsed.publicParamsId,
            publicParams: new Uint8Array(parsed.publicParams),
          },
        };
      }
    }

    return {
      ...(publicKey !== undefined && { publicKey }),
      publicParams,
    };
  } catch {
    return { publicParams: null };
  }
}

export async function publicKeyStorageSet(
  aclAddress: `0x${string}`,
  publicKey: { id: string; data: Uint8Array } | null,
  publicParams: { publicParamsId: string; publicParams: Uint8Array } | null
) {
  if (typeof window === "undefined") return;

  try {
    // Only store publicKey; skip params to avoid QuotaExceededError
    // In v0.9, params (~2MB) easily exceed localStorage quota (5-10MB)
    // Params will be fetched from network on each load
    if (publicKey) {
      // Clear old params data first to free space
      try {
        localStorage.removeItem(storageKey(aclAddress, "params"));
      } catch {}

      localStorage.setItem(
        storageKey(aclAddress, "key"),
        JSON.stringify({
          id: publicKey.id,
          data: Array.from(publicKey.data),
        })
      );
      console.log("[PublicKeyStorage] ✅ Public key stored successfully");
    }

    // Skip storing params to avoid quota issues
    if (publicParams) {
      console.log(
        "[PublicKeyStorage] ℹ️ Skipping params storage (too large for localStorage)"
      );
    }
  } catch (e) {
    console.warn("[PublicKeyStorage] Failed to store public key:", e);
    // If still failing, try clearing all FHEVM storage and retry once
    try {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith("fhevm:"));
      keys.forEach((k) => localStorage.removeItem(k));
      console.log("[PublicKeyStorage] Cleared old FHEVM cache, retrying...");
      
      if (publicKey) {
        localStorage.setItem(
          storageKey(aclAddress, "key"),
          JSON.stringify({
            id: publicKey.id,
            data: Array.from(publicKey.data),
          })
        );
        console.log("[PublicKeyStorage] ✅ Public key stored successfully after cleanup");
      }
    } catch (retryError) {
      console.warn("[PublicKeyStorage] Storage still failed after cleanup:", retryError);
    }
  }
}


