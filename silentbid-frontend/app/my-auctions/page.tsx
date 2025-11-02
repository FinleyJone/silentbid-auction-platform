"use client";

import { Navigation } from "@/components/Navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useSilentBidAuction } from "@/hooks/useSilentBidAuction";
import { ethers } from "ethers";

interface UserAuction {
  id: bigint;
  domainName: string;
  mode: number;
  status: "active" | "ended";
  bidCount: bigint;
  winner: string | null;
  isRevealed: boolean;
}

const MODE_NAMES: Record<number, string> = {
  0: "English",
  1: "Dutch",
  2: "Vickrey",
};

export default function MyAuctionsPage() {
  const { storage } = useInMemoryStorage();
  const {
    provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    accounts,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const { instance } = useFhevm({
    provider: provider,
    chainId: chainId,
    initialMockChains: initialMockChains,
  });

  const { contract } = useSilentBidAuction({
    instance,
    fhevmDecryptionSignatureStorage: storage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const [auctions, setAuctions] = useState<UserAuction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!contract || !accounts || accounts.length === 0) {
      setIsLoading(false);
      return;
    }

    const fetchUserAuctions = async () => {
      try {
        setIsLoading(true);
        setError("");

        const userAddress = accounts[0].toLowerCase();
        const auctionCounter = await contract.auctionCounter();
        const count = Number(auctionCounter);

        if (count === 0) {
          setAuctions([]);
          setIsLoading(false);
          return;
        }

        // Fetch all auctions and filter by creator
        const userAuctions: UserAuction[] = [];

        for (let i = 0; i < count; i++) {
          try {
            const auctionData = await contract.auctions(i);
            const creator = auctionData.creator.toLowerCase();

            if (creator === userAddress) {
              const bids = await contract.getAuctionBids(i);
              const bidCount = BigInt(bids.length);

              userAuctions.push({
                id: BigInt(i),
                domainName: auctionData.domainName,
                mode: Number(auctionData.mode),
                status: auctionData.isActive && !auctionData.isEnded ? "active" : "ended",
                bidCount: bidCount,
                winner: auctionData.winner && auctionData.winner !== ethers.ZeroAddress
                  ? auctionData.winner
                  : null,
                isRevealed: auctionData.isRevealed,
              });
            }
          } catch (err) {
            // Skip invalid auctions
            continue;
          }
        }

        setAuctions(userAuctions);
      } catch (err) {
        console.error("Error fetching user auctions:", err);
        setError(err instanceof Error ? err.message : "Failed to fetch auctions");
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserAuctions();
  }, [contract, accounts]);

  if (!accounts || accounts.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
        <Navigation />
        <main className="container mx-auto px-4 py-8 lg:py-12">
          <div className="card text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-[#1a237e] to-[#283593] bg-clip-text text-transparent">My Auctions</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to view your auctions</p>
            <button onClick={() => window.location.reload()} className="btn-primary">
              Connect Wallet
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      <Navigation />
      <main className="container mx-auto px-4 py-8 lg:py-12">
        <div className="mb-8 lg:mb-12">
          <h1 className="text-4xl lg:text-5xl font-bold mb-2 bg-gradient-to-r from-[#1a237e] to-[#283593] bg-clip-text text-transparent">
            My Auctions
          </h1>
          <p className="text-gray-600">Manage all your created auctions</p>
        </div>

        {isLoading ? (
          <div className="text-center py-24">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#1a237e] mb-4"></div>
            <p className="text-gray-600 text-lg font-medium">Loading your auctions...</p>
          </div>
        ) : error ? (
          <div className="text-center py-24">
            <div className="inline-block w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <p className="text-red-600 text-lg font-medium">{error}</p>
          </div>
        ) : (
          <div className="space-y-4 lg:space-y-6">
            {auctions.map((auction) => (
              <Link
                key={auction.id.toString()}
                href={`/auctions/${auction.id.toString()}`}
                className="card-gradient group hover:scale-[1.01] transition-all duration-300 block"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-4 mb-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-[#1a237e]/10 to-[#283593]/10 rounded-xl flex items-center justify-center border-2 border-[#1a237e]/20 flex-shrink-0">
                        <svg className="w-6 h-6 text-[#1a237e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xl font-bold mb-2 text-gray-900 group-hover:text-[#1a237e] transition-colors truncate">
                          {auction.domainName}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="badge-primary">{MODE_NAMES[auction.mode]}</span>
                          <span className="text-sm font-semibold text-gray-700">
                            {auction.bidCount.toString()} {auction.bidCount === BigInt(1) ? 'bid' : 'bids'}
                          </span>
                          <span className={`badge ${
                            auction.status === "active"
                              ? "badge-success"
                              : "bg-gray-200 text-gray-700"
                          }`}>
                            {auction.status === "active" ? "Active" : "Ended"}
                          </span>
                          {auction.status === "active" && (
                            <span className="badge-warning">Current Highest: Encrypted</span>
                          )}
                          {auction.status === "ended" && auction.winner && (
                            <>
                              <span className="text-sm text-gray-600">
                                Winner: {auction.winner.substring(0, 6)}...{auction.winner.substring(auction.winner.length - 4)}
                              </span>
                              {!auction.isRevealed && (
                                <span className="badge-warning">Results Not Revealed</span>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-end sm:justify-start">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-r from-[#1a237e] to-[#283593] flex items-center justify-center group-hover:scale-110 transition-transform">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}

            {auctions.length === 0 && (
              <div className="text-center py-24">
                <div className="inline-block w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                  <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <p className="text-gray-600 text-xl font-medium mb-2">No auctions created yet</p>
                <p className="text-gray-500 mb-6">Create your first auction to get started</p>
                <Link href="/create" className="btn-primary inline-block">
                  Create Your First Auction
                </Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
