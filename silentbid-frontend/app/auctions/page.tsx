"use client";

import { Navigation } from "@/components/Navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useSilentBidAuction } from "@/hooks/useSilentBidAuction";
import { ethers } from "ethers";

type AuctionMode = 0 | 1 | 2; // English, Dutch, Vickrey

interface AuctionData {
  id: bigint;
  domainName: string;
  mode: AuctionMode;
  bidCount: bigint;
  endTime: bigint;
  isActive: boolean;
  isEnded: boolean;
}

const MODE_NAMES: Record<AuctionMode, string> = {
  0: "English",
  1: "Dutch",
  2: "Vickrey",
};

export default function AuctionsPage() {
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

  const [auctions, setAuctions] = useState<AuctionData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!contract) {
      setIsLoading(false);
      return;
    }

    const fetchAuctions = async () => {
      try {
        setIsLoading(true);
        setError("");

        // Get total auction count
        const auctionCounter = await contract.auctionCounter();
        const count = Number(auctionCounter);

        if (count === 0) {
          setAuctions([]);
          setIsLoading(false);
          return;
        }

        // Fetch all auctions
        const auctionPromises = [];
        for (let i = 0; i < count; i++) {
          auctionPromises.push(contract.auctions(i));
        }

        const auctionResults = await Promise.all(auctionPromises);

        // Get bid counts for each auction
        const bidCountPromises = auctionResults.map((_, index) =>
          contract.getAuctionBids(index).then((bids: any[]) => BigInt(bids.length))
        );

        const bidCounts = await Promise.all(bidCountPromises);

        // Format auction data
        const formattedAuctions: AuctionData[] = auctionResults
          .map((auction: any, index: number) => ({
            id: BigInt(index),
            domainName: auction.domainName,
            mode: Number(auction.mode) as AuctionMode,
            bidCount: bidCounts[index],
            endTime: BigInt(auction.endTime.toString()),
            isActive: auction.isActive,
            isEnded: auction.isEnded,
          }))
          .filter((auction) => auction.isActive && !auction.isEnded); // Only show active auctions

        setAuctions(formattedAuctions);
      } catch (err) {
        console.error("Error fetching auctions:", err);
        setError(err instanceof Error ? err.message : "Failed to fetch auctions");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAuctions();
  }, [contract]);

  const formatTimeRemaining = (endTime: bigint) => {
    const endTimeMs = Number(endTime) * 1000;
    const remaining = endTimeMs - Date.now();
    if (remaining <= 0) return "Ended";
    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      <Navigation />
      <main className="container mx-auto px-4 py-8 lg:py-12">
        <div className="mb-8 lg:mb-12">
          <h1 className="text-4xl lg:text-5xl font-bold mb-2 bg-gradient-to-r from-[#1a237e] to-[#283593] bg-clip-text text-transparent">
            Active Auctions
          </h1>
          <p className="text-gray-600 mb-6">Discover and bid on encrypted domain auctions</p>
          <div className="flex flex-col sm:flex-row gap-4">
            <select className="input-field max-w-xs">
              <option>All Modes</option>
              <option>English</option>
              <option>Dutch</option>
              <option>Vickrey</option>
            </select>
            <input
              type="text"
              placeholder="Search auctions..."
              className="input-field flex-1 max-w-md"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-24">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#1a237e] mb-4"></div>
            <p className="text-gray-600 text-lg font-medium">Loading auctions...</p>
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
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {auctions.map((auction) => (
                <Link
                  key={auction.id.toString()}
                  href={`/auctions/${auction.id.toString()}`}
                  className="card-gradient group hover:scale-[1.02] transition-all duration-300"
                >
                  <div className="mb-4">
                    <div className="w-full h-48 bg-gradient-to-br from-[#1a237e]/10 to-[#283593]/10 rounded-xl mb-4 flex items-center justify-center border-2 border-[#1a237e]/20 group-hover:border-[#1a237e]/40 transition-colors">
                      <div className="text-center">
                        <svg className="w-12 h-12 mx-auto mb-2 text-[#1a237e]/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                        </svg>
                        <span className="text-[#1a237e] font-semibold">Domain</span>
                      </div>
                    </div>
                    <h3 className="text-xl font-bold mb-3 text-gray-900 group-hover:text-[#1a237e] transition-colors">
                      {auction.domainName}
                    </h3>
                    <div className="flex items-center justify-between mb-3">
                      <span className="badge-primary">{MODE_NAMES[auction.mode]}</span>
                      <span className="text-sm font-semibold text-gray-700">
                        {auction.bidCount.toString()} {auction.bidCount === BigInt(1) ? 'bid' : 'bids'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">
                        Current Highest
                      </span>
                      <span className="badge-warning">Encrypted</span>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 font-medium">Time Remaining</span>
                      <span className="text-sm font-bold text-[#1a237e]">
                        {formatTimeRemaining(auction.endTime)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {auctions.length === 0 && (
              <div className="text-center py-24">
                <div className="inline-block w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                  <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
                </div>
                <p className="text-gray-600 text-xl font-medium mb-2">No active auctions</p>
                <p className="text-gray-500 mb-6">Be the first to create an auction!</p>
                <Link
                  href="/create"
                  className="btn-primary inline-block"
                >
                  Create the First Auction
                </Link>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

