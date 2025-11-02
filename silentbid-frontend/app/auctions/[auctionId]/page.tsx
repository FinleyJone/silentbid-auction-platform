// Generate static params for dynamic route - MUST be at top before imports
export async function generateStaticParams() {
  // Return placeholder path - static export requires at least one path
  // In production, fetch known auction IDs from contract here
  // For now, return a placeholder that will be handled client-side
  return [
    { auctionId: '0' }, // Placeholder - actual pages will be generated client-side
  ];
}

import AuctionDetailClient from "./AuctionDetailClient";

export default function AuctionDetailPage() {
  return <AuctionDetailClient />;
}
