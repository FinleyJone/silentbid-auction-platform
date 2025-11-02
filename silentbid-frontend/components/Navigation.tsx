"use client";

import Link from "next/link";
import { useMetaMask } from "@/hooks/metamask/useMetaMaskProvider";

export function Navigation() {
  const { isConnected, accounts, connect, chainId } = useMetaMask();

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <nav className="border-b border-gray-200/50 bg-white/80 backdrop-blur-sm sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-[#1a237e] to-[#283593] bg-clip-text text-transparent hover:from-[#283593] hover:to-[#3949ab] transition-all duration-300">
              SilentBid
            </Link>
            <div className="hidden space-x-1 md:flex">
              <Link
                href="/auctions"
                className="px-4 py-2 text-gray-700 hover:text-[#1a237e] hover:bg-gray-50 rounded-lg transition-all duration-200 font-medium"
              >
                Auctions
              </Link>
              <Link
                href="/create"
                className="px-4 py-2 text-gray-700 hover:text-[#1a237e] hover:bg-gray-50 rounded-lg transition-all duration-200 font-medium"
              >
                Create Auction
              </Link>
              <Link
                href="/my-bids"
                className="px-4 py-2 text-gray-700 hover:text-[#1a237e] hover:bg-gray-50 rounded-lg transition-all duration-200 font-medium"
              >
                My Bids
              </Link>
              <Link
                href="/my-auctions"
                className="px-4 py-2 text-gray-700 hover:text-[#1a237e] hover:bg-gray-50 rounded-lg transition-all duration-200 font-medium"
              >
                My Auctions
              </Link>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {chainId && (
              <span className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                {chainId === 31337 ? "Hardhat" : chainId === 11155111 ? "Sepolia" : chainId}
              </span>
            )}
            {isConnected && accounts && accounts.length > 0 ? (
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="px-4 py-2 bg-gradient-to-r from-[#1a237e] to-[#283593] text-white rounded-lg text-sm font-semibold shadow-md">
                  {formatAddress(accounts[0])}
                </span>
              </div>
            ) : (
              <button
                onClick={connect}
                className="btn-primary px-6 py-2.5 text-sm"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}


