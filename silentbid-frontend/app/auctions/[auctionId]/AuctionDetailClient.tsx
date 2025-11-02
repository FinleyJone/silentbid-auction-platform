"use client";

import { Navigation } from "@/components/Navigation";
import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import { useSilentBidAuction } from "@/hooks/useSilentBidAuction";
import { ethers } from "ethers";
import Link from "next/link";

const MODE_NAMES: Record<number, string> = {
  0: "English",
  1: "Dutch",
  2: "Vickrey",
};

export default function AuctionDetailClient() {
  const params = useParams();
  const auctionId = params?.auctionId as string;
  const [bidAmount, setBidAmount] = useState("");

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

  const { contract, placeBid, message, isLoading, endAuctionEarly, revealAuction, decryptBids } = useSilentBidAuction({
    instance,
    fhevmDecryptionSignatureStorage: storage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const [auction, setAuction] = useState<any>(null);
  const [bidCount, setBidCount] = useState<bigint>(BigInt(0));
  const [isLoadingAuction, setIsLoadingAuction] = useState(true);
  const [userBids, setUserBids] = useState<any[]>([]);
  const [decryptedBids, setDecryptedBids] = useState<any[] | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);

  useEffect(() => {
    if (!contract || !auctionId) {
      setIsLoadingAuction(false);
      return;
    }

    const fetchAuction = async () => {
      try {
        setIsLoadingAuction(true);
        const id = BigInt(auctionId);
        const auctionData = await contract.auctions(id);
        const bids = await contract.getAuctionBids(id);
        setBidCount(BigInt(bids.length));

        // Get user's bids if connected
        if (accounts && accounts.length > 0) {
          const bidIndices = await contract.getBidderBidIndices(id, accounts[0]);
          const userBidsData = bidIndices.map((idx: bigint) => bids[Number(idx)]);
          setUserBids(userBidsData);
        }

        setAuction({
          id: id,
          domainName: auctionData.domainName,
          mode: Number(auctionData.mode),
          creator: auctionData.creator,
          startTime: BigInt(auctionData.startTime.toString()),
          endTime: BigInt(auctionData.endTime.toString()),
          isActive: auctionData.isActive,
          isEnded: auctionData.isEnded,
          isRevealed: auctionData.isRevealed,
          winner: auctionData.winner,
        });
      } catch (err) {
        console.error("Error fetching auction:", err);
      } finally {
        setIsLoadingAuction(false);
      }
    };

    fetchAuction();
  }, [contract, auctionId, accounts]);

  const formatTimeRemaining = (endTime: bigint) => {
    const endTimeMs = Number(endTime) * 1000;
    const remaining = endTimeMs - Date.now();
    if (remaining <= 0) return "Ended";
    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const handlePlaceBid = async () => {
    if (!instance || !ethersSigner || !bidAmount) {
      alert("Please connect wallet and enter a bid amount.");
      return;
    }

    try {
      const bidAmountWei = ethers.parseEther(bidAmount);
      await placeBid(BigInt(auctionId), bidAmountWei);
      setBidAmount("");
      // Refresh auction data
      if (contract && auctionId) {
        const bids = await contract.getAuctionBids(BigInt(auctionId));
        setBidCount(BigInt(bids.length));
        if (accounts && accounts.length > 0) {
          const bidIndices = await contract.getBidderBidIndices(BigInt(auctionId), accounts[0]);
          const userBidsData = bidIndices.map((idx: bigint) => bids[Number(idx)]);
          setUserBids(userBidsData);
        }
      }
    } catch (error) {
      console.error("Error placing bid:", error);
    }
  };

  if (isLoadingAuction) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
        <Navigation />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center py-24">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#1a237e] mb-4"></div>
            <p className="text-gray-600 text-lg font-medium">Loading auction...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!auction) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
        <Navigation />
        <main className="container mx-auto px-4 py-8">
          <div className="card text-center py-12">
            <p className="text-xl font-semibold text-gray-900 mb-4">Auction not found</p>
            <Link href="/auctions" className="btn-primary inline-block">
              ← Back to auctions
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      <Navigation />
      <main className="container mx-auto px-4 py-8 lg:py-12">
        <div className="mb-6">
          <Link href="/auctions" className="inline-flex items-center text-[#1a237e] hover:text-[#283593] font-medium transition-colors">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to auctions
          </Link>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left: Auction Info */}
          <div>
            <div className="card-gradient">
              <div className="w-full h-64 bg-gradient-to-br from-[#1a237e]/10 to-[#283593]/10 rounded-xl mb-6 flex items-center justify-center border-2 border-[#1a237e]/20">
                <div className="text-center">
                  <svg className="w-16 h-16 mx-auto mb-3 text-[#1a237e]/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                  <span className="text-[#1a237e] font-bold text-lg">{auction.domainName}</span>
                </div>
              </div>
              <h1 className="text-3xl font-bold mb-6 bg-gradient-to-r from-[#1a237e] to-[#283593] bg-clip-text text-transparent">
                {auction.domainName}
              </h1>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600 font-medium">Auction Mode</span>
                  <span className="badge-primary">{MODE_NAMES[auction.mode]}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600 font-medium">Creator</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {auction.creator.substring(0, 6)}...{auction.creator.substring(auction.creator.length - 4)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600 font-medium">Reserve Price</span>
                  <span className="badge-warning">Encrypted</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600 font-medium">Total Bids</span>
                  <span className="text-sm font-bold text-[#1a237e]">{bidCount.toString()}</span>
                </div>
                {userBids.length > 0 && (
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg border border-green-200">
                    <span className="text-sm text-gray-600 font-medium">Your Bids</span>
                    <span className="badge-success">{userBids.length} bid{userBids.length > 1 ? 's' : ''} placed</span>
                  </div>
                )}
              </div>
              {accounts && accounts.length > 0 && auction.creator.toLowerCase() === accounts[0].toLowerCase() && auction.isActive && !auction.isEnded && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <button
                    onClick={async () => {
                      if (window.confirm("Are you sure you want to end this auction early?")) {
                        try {
                          await endAuctionEarly(BigInt(auctionId));
                          // Refresh auction data
                          if (contract && auctionId) {
                            const id = BigInt(auctionId);
                            const auctionData = await contract.auctions(id);
                            setAuction({
                              id: id,
                              domainName: auctionData.domainName,
                              mode: Number(auctionData.mode),
                              creator: auctionData.creator,
                              startTime: BigInt(auctionData.startTime.toString()),
                              endTime: BigInt(auctionData.endTime.toString()),
                              isActive: auctionData.isActive,
                              isEnded: auctionData.isEnded,
                              isRevealed: auctionData.isRevealed,
                              winner: auctionData.winner,
                            });
                          }
                        } catch (error) {
                          console.error("Error ending auction early:", error);
                        }
                      }
                    }}
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-red-600 to-red-700 text-white py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl hover:from-red-700 hover:to-red-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? "Ending..." : "End Auction Early"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Bidding Section */}
          <div>
            <div className="card-gradient mb-6">
              <h2 className="text-2xl font-bold mb-6 text-gray-900">Place Bid</h2>
              {auction.isActive && !auction.isEnded ? (
                <>
                  <div className="mb-6 space-y-3">
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600 font-medium">Current Highest</span>
                      <span className="badge-warning">Encrypted</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg border border-green-200">
                      <span className="text-sm text-gray-600 font-medium">Your Bid Status</span>
                      <span className={`text-sm font-semibold ${userBids.length > 0 ? 'text-green-700' : 'text-gray-600'}`}>
                        {userBids.length > 0 ? `${userBids.length} bid${userBids.length > 1 ? 's' : ''} placed` : "Not placed yet"}
                      </span>
                    </div>
                  </div>

                  {message && (
                    <div className={`mb-6 p-4 rounded-lg border-2 ${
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

                  <div className="mb-6">
                    <label className="block text-sm font-semibold mb-2 text-gray-900">
                      Bid Amount (ETH)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      className="input-field"
                      placeholder="Enter amount"
                      disabled={isLoading || !instance || !ethersSigner}
                    />
                  </div>

                  <button
                    onClick={handlePlaceBid}
                    disabled={isLoading || !instance || !ethersSigner || !bidAmount}
                    className="btn-primary w-full py-4"
                  >
                    {isLoading ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Placing...
                      </span>
                    ) : (
                      "Place Encrypted Bid"
                    )}
                  </button>
                </>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-gray-600 font-medium">Auction has ended</p>
                </div>
              )}
            </div>

            <div className="card-gradient">
              <h2 className="text-2xl font-bold mb-6 text-gray-900">Auction Status</h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600 font-medium">Time Remaining</span>
                  <span className="text-lg font-bold text-[#1a237e]">
                    {formatTimeRemaining(auction.endTime)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-600 font-medium">Status</span>
                  <span className={`badge ${auction.isActive && !auction.isEnded ? 'badge-success' : 'bg-gray-200 text-gray-700'}`}>
                    {auction.isActive && !auction.isEnded ? "Active" : "Ended"}
                  </span>
                </div>
                {auction.winner && auction.winner !== ethers.ZeroAddress && (
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg border border-green-200">
                    <span className="text-sm text-gray-600 font-medium">Winner</span>
                    <span className="text-sm font-bold text-green-700">
                      {auction.winner.substring(0, 6)}...{auction.winner.substring(auction.winner.length - 4)}
                    </span>
                  </div>
                )}
              </div>
              
              {/* Reveal Results Section */}
              {auction.isEnded && !auction.isRevealed && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 mb-4">
                    <h3 className="text-lg font-bold mb-2 text-gray-900 flex items-center gap-2">
                      <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Reveal Auction Results
                    </h3>
                    <p className="text-sm text-gray-600">
                      Auction has ended. Click below to decrypt all bids and determine the winner.
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      try {
                        console.log("Starting reveal auction process...");
                        setIsDecrypting(true);
                        const receipt = await revealAuction(BigInt(auctionId));
                        console.log("Reveal auction receipt:", receipt);
                        
                        // Refresh auction data
                        if (contract && auctionId) {
                          console.log("Refreshing auction data...");
                          const id = BigInt(auctionId);
                          const auctionData = await contract.auctions(id);
                          console.log("Updated auction data:", auctionData);
                          setAuction({
                            id: id,
                            domainName: auctionData.domainName,
                            mode: Number(auctionData.mode),
                            creator: auctionData.creator,
                            startTime: BigInt(auctionData.startTime.toString()),
                            endTime: BigInt(auctionData.endTime.toString()),
                            isActive: auctionData.isActive,
                            isEnded: auctionData.isEnded,
                            isRevealed: auctionData.isRevealed,
                            winner: auctionData.winner,
                          });
                        }
                      } catch (error) {
                        console.error("Error revealing auction:", error);
                        alert(`Error: ${error instanceof Error ? error.message : String(error)}`);
                      } finally {
                        setIsDecrypting(false);
                      }
                    }}
                    disabled={isLoading || isDecrypting}
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading || isDecrypting ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Decrypting...
                      </span>
                    ) : (
                      "Decrypt and Reveal Winner"
                    )}
                  </button>
                </div>
              )}

              {/* View Decrypted Bids Section */}
              {auction.isEnded && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-bold mb-4 text-gray-900">View Bids</h3>
                  {decryptedBids === null ? (
                    <>
                      <p className="text-sm text-gray-600 mb-4">
                        Decrypt all bids to view detailed information
                      </p>
                      <button
                        onClick={async () => {
                          try {
                            console.log("Starting decrypt bids process...");
                            setIsDecrypting(true);
                            const bids = await decryptBids(BigInt(auctionId));
                            console.log("Decrypted bids:", bids);
                            if (bids && bids.length > 0) {
                              setDecryptedBids(bids);
                              console.log("Set decrypted bids state");
                            } else {
                              console.log("No bids returned or empty array");
                              alert("No bids found or decryption failed.");
                            }
                          } catch (error) {
                            console.error("Error decrypting bids:", error);
                            const errorMsg = error instanceof Error ? error.message : String(error);
                            alert(`Error: ${errorMsg}`);
                          } finally {
                            setIsDecrypting(false);
                          }
                        }}
                        disabled={isDecrypting || isLoading}
                        className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl hover:from-green-700 hover:to-green-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isDecrypting ? (
                          <span className="flex items-center justify-center gap-2">
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Decrypting...
                          </span>
                        ) : (
                          "Decrypt All Bids"
                        )}
                      </button>
                    </>
                  ) : (
                    <div className="space-y-3">
                      {decryptedBids.map((bid: any, index: number) => (
                        <div
                          key={index}
                          className={`p-4 rounded-lg border-2 transition-all ${
                            index === 0 
                              ? "bg-gradient-to-r from-green-50 to-emerald-50 border-green-300 shadow-md" 
                              : "bg-white border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                                index === 0 
                                  ? "bg-green-500 text-white" 
                                  : "bg-gray-200 text-gray-700"
                              }`}>
                                {index + 1}
                              </div>
                              <div>
                                <span className="text-sm font-semibold text-gray-900 block">
                                  {bid.bidder.substring(0, 6)}...{bid.bidder.substring(bid.bidder.length - 4)}
                                </span>
                                {index === 0 && (
                                  <span className="inline-flex items-center mt-1 text-xs bg-green-500 text-white px-2 py-0.5 rounded-full font-semibold">
                                    Winner
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="text-lg font-bold text-[#1a237e]">
                              {bid.decryptedAmount 
                                ? ethers.formatEther(typeof bid.decryptedAmount === 'bigint' ? bid.decryptedAmount : BigInt(bid.decryptedAmount))
                                : 'N/A'} ETH
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

