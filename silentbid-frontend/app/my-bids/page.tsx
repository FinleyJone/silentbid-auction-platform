"use client";

import { Navigation } from "@/components/Navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useSilentBidAuction } from "@/hooks/useSilentBidAuction";

interface UserBid {
  auctionId: bigint;
  domainName: string;
  bidIndex: bigint;
  timestamp: bigint;
  isActive: boolean;
  auctionIsActive: boolean;
  auctionIsEnded: boolean;
}

const MODE_NAMES: Record<number, string> = {
  0: "English",
  1: "Dutch",
  2: "Vickrey",
};

export default function MyBidsPage() {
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

  const [bids, setBids] = useState<UserBid[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!contract || !accounts || accounts.length === 0) {
      setIsLoading(false);
      return;
    }

    const fetchUserBids = async () => {
      try {
        setIsLoading(true);
        setError("");

        const userAddress = accounts[0];
        const auctionCounter = await contract.auctionCounter();
        const count = Number(auctionCounter);

        if (count === 0) {
          setBids([]);
          setIsLoading(false);
          return;
        }

        // Fetch all auctions and find user's bids
        const allBids: UserBid[] = [];

        for (let i = 0; i < count; i++) {
          try {
            const auctionData = await contract.auctions(i);
            const bidIndices = await contract.getBidderBidIndices(i, userAddress);

            if (bidIndices.length > 0) {
              const bidsData = await contract.getAuctionBids(i);

              for (const bidIndex of bidIndices) {
                const bid = bidsData[Number(bidIndex)];
                if (bid && bid.bidder.toLowerCase() === userAddress.toLowerCase()) {
                  allBids.push({
                    auctionId: BigInt(i),
                    domainName: auctionData.domainName,
                    bidIndex: bidIndex,
                    timestamp: BigInt(bid.timestamp.toString()),
                    isActive: bid.isActive,
                    auctionIsActive: auctionData.isActive,
                    auctionIsEnded: auctionData.isEnded,
                  });
                }
              }
            }
          } catch (err) {
            // Skip invalid auctions
            continue;
          }
        }

        setBids(allBids);
      } catch (err) {
        console.error("Error fetching user bids:", err);
        setError(err instanceof Error ? err.message : "Failed to fetch bids");
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserBids();
  }, [contract, accounts]);

  if (!accounts || accounts.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
        <Navigation />
        <main className="container mx-auto px-4 py-8 lg:py-12">
          <div className="card text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold mb-4 bg-gradient-to-r from-[#1a237e] to-[#283593] bg-clip-text text-transparent">My Bids</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to view your bids</p>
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
            My Bids
          </h1>
          <p className="text-gray-600">View all your encrypted bids across auctions</p>
        </div>

        {isLoading ? (
          <div className="text-center py-24">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#1a237e] mb-4"></div>
            <p className="text-gray-600 text-lg font-medium">Loading your bids...</p>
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
            {bids.map((bid) => (
              <Link
                key={`${bid.auctionId}-${bid.bidIndex}`}
                href={`/auctions/${bid.auctionId.toString()}`}
                className="card-gradient group hover:scale-[1.01] transition-all duration-300 block"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-4 mb-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-[#1a237e]/10 to-[#283593]/10 rounded-xl flex items-center justify-center border-2 border-[#1a237e]/20 flex-shrink-0">
                        <svg className="w-6 h-6 text-[#1a237e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xl font-bold mb-2 text-gray-900 group-hover:text-[#1a237e] transition-colors truncate">
                          {bid.domainName}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="badge-warning">Bid Amount: Encrypted</span>
                          <span className={`badge ${
                            bid.auctionIsActive && !bid.auctionIsEnded
                              ? "badge-success"
                              : "bg-gray-200 text-gray-700"
                          }`}>
                            {bid.auctionIsActive && !bid.auctionIsEnded ? "Active Auction" : "Ended"}
                          </span>
                          {bid.isActive ? (
                            <span className="badge-primary">Active Bid</span>
                          ) : (
                            <span className="badge bg-gray-200 text-gray-700">Withdrawn</span>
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

            {bids.length === 0 && (
              <div className="text-center py-24">
                <div className="inline-block w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                  <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <p className="text-gray-600 text-xl font-medium mb-2">No bids yet</p>
                <p className="text-gray-500 mb-6">Start bidding on auctions to see them here</p>
                <Link href="/auctions" className="btn-primary inline-block">
                  Browse Auctions
                </Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
