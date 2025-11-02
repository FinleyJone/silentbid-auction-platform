"use client";

import Link from "next/link";
import { Navigation } from "@/components/Navigation";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      <Navigation />
      <main>
        {/* Hero Section */}
        <section className="container mx-auto px-4 py-24 lg:py-32">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-block mb-6">
              <span className="text-6xl lg:text-7xl font-extrabold bg-gradient-to-r from-[#1a237e] via-[#283593] to-[#3949ab] bg-clip-text text-transparent">
                SilentBid
              </span>
            </div>
            <p className="text-xl lg:text-2xl text-gray-700 mb-4 max-w-2xl mx-auto font-medium">
              Fully anonymous auction platform powered by FHEVM
            </p>
            <p className="text-lg text-gray-600 mb-12 max-w-2xl mx-auto">
              All bids are encrypted until auction ends. Bid with confidence, knowing your strategy stays private.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link
                href="/auctions"
                className="btn-primary text-lg px-8 py-4"
              >
                Browse Auctions
              </Link>
              <Link
                href="/create"
                className="btn-secondary text-lg px-8 py-4"
              >
                Create Auction
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="container mx-auto px-4 py-16 lg:py-24">
          <h2 className="text-3xl lg:text-4xl font-bold text-center mb-4 text-gray-900">
            Why Choose SilentBid?
          </h2>
          <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto">
            Advanced privacy features powered by Fully Homomorphic Encryption
          </p>
          <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
            <div className="card-gradient text-center group">
              <div className="w-16 h-16 bg-gradient-to-br from-[#1a237e] to-[#283593] rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">Fully Encrypted</h3>
              <p className="text-gray-600 leading-relaxed">
                All bids are encrypted using FHEVM. No one can see your bid until the auction ends, ensuring complete privacy.
              </p>
            </div>
            <div className="card-gradient text-center group">
              <div className="w-16 h-16 bg-gradient-to-br from-[#1a237e] to-[#283593] rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">Multiple Modes</h3>
              <p className="text-gray-600 leading-relaxed">
                Support for English, Dutch, and Vickrey auction modes to suit different needs and strategies.
              </p>
            </div>
            <div className="card-gradient text-center group">
              <div className="w-16 h-16 bg-gradient-to-br from-[#1a237e] to-[#283593] rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">Anti-Collusion</h3>
              <p className="text-gray-600 leading-relaxed">
                Encrypted bidding prevents strategy leaks and collusion between bidders, ensuring fair competition.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="container mx-auto px-4 py-16 lg:py-24 bg-white/50 rounded-3xl my-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-center mb-4 text-gray-900">
            How It Works
          </h2>
          <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto">
            Simple, secure, and transparent auction process
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-[#1a237e] to-[#283593] rounded-2xl flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 shadow-lg transform hover:scale-110 transition-transform duration-300">
                1
              </div>
              <h3 className="font-bold text-lg mb-3 text-gray-900">Create Auction</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Set up your auction with encrypted reserve price and choose your preferred mode
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-[#1a237e] to-[#283593] rounded-2xl flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 shadow-lg transform hover:scale-110 transition-transform duration-300">
                2
              </div>
              <h3 className="font-bold text-lg mb-3 text-gray-900">Place Encrypted Bids</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Bidders submit encrypted bids that remain completely secret until auction ends
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-[#1a237e] to-[#283593] rounded-2xl flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 shadow-lg transform hover:scale-110 transition-transform duration-300">
                3
              </div>
              <h3 className="font-bold text-lg mb-3 text-gray-900">Auction Ends</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                When time expires, all encrypted bids are automatically revealed and processed
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-[#1a237e] to-[#283593] rounded-2xl flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 shadow-lg transform hover:scale-110 transition-transform duration-300">
                4
              </div>
              <h3 className="font-bold text-lg mb-3 text-gray-900">Winner Determined</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Highest bidder wins and transaction executes automatically on-chain
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

