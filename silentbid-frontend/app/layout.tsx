import type { Metadata } from "next";
import "./globals.css";
import { MetaMaskProvider } from "@/hooks/metamask/useMetaMaskProvider";
import { MetaMaskEthersSignerProvider } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { InMemoryStorageProvider } from "@/hooks/useInMemoryStorage";

export const metadata: Metadata = {
  title: "SilentBid - Anonymous Auction Platform",
  description: "Fully encrypted bidding system for anonymous auctions",
};

// Mock chains for local development
const initialMockChains: Record<number, string> = {
  31337: "http://localhost:8545",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <MetaMaskProvider>
          <MetaMaskEthersSignerProvider initialMockChains={initialMockChains}>
            <InMemoryStorageProvider>{children}</InMemoryStorageProvider>
          </MetaMaskEthersSignerProvider>
        </MetaMaskProvider>
      </body>
    </html>
  );
}

