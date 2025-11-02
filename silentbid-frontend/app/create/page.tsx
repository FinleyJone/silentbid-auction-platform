"use client";

import { Navigation } from "@/components/Navigation";
import { useState } from "react";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useSilentBidAuction } from "@/hooks/useSilentBidAuction";
import { ethers } from "ethers";
import { useRouter } from "next/navigation";

export default function CreateAuctionPage() {
  const router = useRouter();
  const { storage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const { instance } = useFhevm({
    provider: provider,
    chainId: chainId,
    initialMockChains: initialMockChains,
  });

  const { createAuction, contract, message, isLoading } = useSilentBidAuction({
    instance,
    fhevmDecryptionSignatureStorage: storage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const [formData, setFormData] = useState({
    domainName: "",
    mode: "0", // English
    startingPrice: "",
    reservePrice: "",
    duration: "",
    minIncrement: "",
    description: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!instance || !ethersSigner) {
      alert("Please connect your wallet first.");
      return;
    }

    try {
      // Convert form values to proper types
      const startingPriceWei = ethers.parseEther(formData.startingPrice);
      const reservePriceWei = ethers.parseEther(formData.reservePrice);
      const durationSeconds = BigInt(parseInt(formData.duration) * 3600);
      const minIncrementWei = ethers.parseEther(formData.minIncrement);
      const mode = parseInt(formData.mode);

      const receipt = await createAuction(
        formData.domainName,
        mode,
        startingPriceWei,
        reservePriceWei,
        durationSeconds,
        minIncrementWei
      );

      if (receipt && contract) {
        // Extract auction ID from events
        try {
          const auctionCreatedEvent = receipt.logs.find((log: any) => {
            try {
              const parsed = contract.interface.parseLog(log);
              return parsed?.name === "AuctionCreated";
            } catch {
              return false;
            }
          });

          if (auctionCreatedEvent) {
            const parsed = contract.interface.parseLog(auctionCreatedEvent);
            const auctionId = parsed?.args[0];
            router.push(`/auctions/${auctionId.toString()}`);
          } else {
            router.push("/auctions");
          }
        } catch (error) {
          console.error("Error parsing event:", error);
          router.push("/auctions");
        }
      }
    } catch (error) {
      console.error("Error creating auction:", error);
      alert(`Failed to create auction: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      <Navigation />
      <main className="container mx-auto px-4 py-8 lg:py-12 max-w-2xl">
        <div className="mb-8">
          <h1 className="text-4xl lg:text-5xl font-bold mb-2 bg-gradient-to-r from-[#1a237e] to-[#283593] bg-clip-text text-transparent">
            Create Auction
          </h1>
          <p className="text-gray-600">Set up a new encrypted domain auction</p>
        </div>

        <form onSubmit={handleSubmit} className="card-gradient space-y-6">
          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-900">
              Domain Name
            </label>
            <input
              type="text"
              value={formData.domainName}
              onChange={(e) =>
                setFormData({ ...formData, domainName: e.target.value })
              }
              className="input-field"
              placeholder="example.eth"
              required
            />
            <p className="text-xs text-gray-500 mt-2">
              Enter the domain name you want to auction (e.g., example.eth)
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-900">
              Auction Mode
            </label>
            <select
              value={formData.mode}
              onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
              className="input-field"
            >
              <option value="0">English (Highest Bid Wins)</option>
              <option value="1">Dutch (Price Decreases)</option>
              <option value="2">Vickrey (Second Price)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-900">
              Starting Price (ETH)
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.startingPrice}
              onChange={(e) =>
                setFormData({ ...formData, startingPrice: e.target.value })
              }
              className="input-field"
              placeholder="1.0"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-900">
              Reserve Price (ETH) <span className="text-xs font-normal text-gray-500">- Will be encrypted</span>
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.reservePrice}
              onChange={(e) =>
                setFormData({ ...formData, reservePrice: e.target.value })
              }
              className="input-field"
              placeholder="2.0"
              required
            />
            <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              This will be encrypted before submission
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-900">
              Duration (hours)
            </label>
            <input
              type="number"
              value={formData.duration}
              onChange={(e) =>
                setFormData({ ...formData, duration: e.target.value })
              }
              className="input-field"
              placeholder="24"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-900">
              Minimum Bid Increment (ETH)
            </label>
            <input
              type="number"
              step="0.01"
              value={formData.minIncrement}
              onChange={(e) =>
                setFormData({ ...formData, minIncrement: e.target.value })
              }
              className="input-field"
              placeholder="0.1"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-900">
              Description (Optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="input-field resize-none"
              rows={3}
              placeholder="Describe your auction..."
            />
          </div>

          {message && (
            <div className={`p-4 rounded-lg border-2 ${
              message.includes("Error") || message.includes("Failed")
                ? "bg-red-50 border-red-200 text-red-700"
                : message.includes("success")
                ? "bg-green-50 border-green-200 text-green-700"
                : "bg-blue-50 border-blue-200 text-blue-700"
            }`}>
              <div className="flex items-center gap-2">
                {message.includes("Error") || message.includes("Failed") ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ) : message.includes("success") ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                <span className="font-medium">{message}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || !instance || !ethersSigner}
            className="btn-primary w-full py-4 text-lg"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Creating...
              </span>
            ) : (
              "Create Auction"
            )}
          </button>
        </form>
      </main>
    </div>
  );
}

