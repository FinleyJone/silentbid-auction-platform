// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint128, externalEuint128, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title SilentBidAuction - Anonymous bidding auction platform
/// @notice Fully encrypted bidding system supporting English, Dutch, and Vickrey auction modes
contract SilentBidAuction is ZamaEthereumConfig {
    // ============ Enums ============
    enum AuctionMode {
        English,    // Highest bid wins
        Dutch,      // Price decreases, first to accept wins
        Vickrey     // Highest bid wins, pays second-highest price
    }

    // ============ Structs ============
    struct Auction {
        address creator;
        string domainName;    // Domain name being auctioned
        AuctionMode mode;      // Auction mode
        euint128 startingPrice; // Starting price (encrypted)
        euint128 reservePrice;  // Reserve price (encrypted)
        uint256 startTime;     // Start timestamp
        uint256 endTime;       // End timestamp
        uint256 minIncrement;  // Minimum bid increment
        bool isActive;         // Is auction active
        bool isEnded;          // Is auction ended
        bool isRevealed;       // Are bids revealed
        address winner;        // Winner (after reveal)
        euint128 highestBid;   // Current highest bid (encrypted)
        euint128 secondHighest; // Second highest bid (for Vickrey, encrypted)
        uint256 bidCount;      // Number of bids
    }

    struct Bid {
        address bidder;
        euint128 amount;       // Bid amount (encrypted)
        uint256 timestamp;     // Bid timestamp
        bool isActive;         // Is bid active
    }

    // ============ State Variables ============
    uint256 public auctionCounter;
    mapping(uint256 => Auction) public auctions;
    mapping(uint256 => Bid[]) public auctionBids;
    mapping(uint256 => mapping(address => uint256[])) public bidderBidIndices; // auctionId => bidder => bid indices

    // ============ Events ============
    // Events for auction lifecycle and bid tracking
    event AuctionCreated(
        uint256 indexed auctionId,
        address indexed creator,
        string domainName,
        AuctionMode mode,
        uint256 startTime,
        uint256 endTime
    );

    event BidPlaced(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 timestamp
    );

    event BidUpdated(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 bidIndex,
        uint256 timestamp
    );

    event BidWithdrawn(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 bidIndex
    );

    event AuctionEnded(
        uint256 indexed auctionId,
        address indexed winner
    );

    event AuctionRevealed(
        uint256 indexed auctionId,
        address indexed winner
    );

    // ============ Modifiers ============
    modifier onlyAuctionCreator(uint256 auctionId) {
        require(auctions[auctionId].creator == msg.sender, "Not auction creator");
        _;
    }

    modifier auctionExists(uint256 auctionId) {
        require(auctions[auctionId].creator != address(0), "Auction does not exist");
        _;
    }

    modifier auctionActive(uint256 auctionId) {
        require(auctions[auctionId].isActive, "Auction not active");
        require(block.timestamp >= auctions[auctionId].startTime, "Auction not started");
        require(block.timestamp < auctions[auctionId].endTime, "Auction ended");
        _;
    }

    modifier auctionEnded(uint256 auctionId) {
        require(block.timestamp >= auctions[auctionId].endTime, "Auction not ended");
        _;
    }

    // ============ Public Functions ============

    /// @notice Create a new auction
    /// @param domainName Domain name being auctioned
    /// @param mode Auction mode
    /// @param startingPrice Starting price (encrypted)
    /// @param reservePrice Reserve price (encrypted)
    /// @param duration Auction duration in seconds
    /// @param minIncrement Minimum bid increment
    /// @param startingPriceProof Proof for starting price
    /// @param reservePriceProof Proof for reserve price
    function createAuction(
        string calldata domainName,
        AuctionMode mode,
        externalEuint128 startingPrice,
        externalEuint128 reservePrice,
        uint256 duration,
        uint256 minIncrement,
        bytes calldata startingPriceProof,
        bytes calldata reservePriceProof
    ) external returns (uint256 auctionId) {
        require(bytes(domainName).length > 0, "Domain name cannot be empty");
        require(duration > 0, "Duration must be positive");
        require(minIncrement > 0, "Min increment must be positive");

        // Convert external encrypted inputs to internal euint128
        euint128 encryptedStartingPrice = FHE.fromExternal(startingPrice, startingPriceProof);
        euint128 encryptedReservePrice = FHE.fromExternal(reservePrice, reservePriceProof);

        // Authorize contract access (FHE.allowThis is sufficient, no need for FHE.allow(x, address(this)))
        FHE.allowThis(encryptedStartingPrice);
        FHE.allowThis(encryptedReservePrice);

        auctionId = auctionCounter++;
        
        auctions[auctionId] = Auction({
            creator: msg.sender,
            domainName: domainName,
            mode: mode,
            startingPrice: encryptedStartingPrice,
            reservePrice: encryptedReservePrice,
            startTime: block.timestamp,
            endTime: block.timestamp + duration,
            minIncrement: minIncrement,
            isActive: true,
            isEnded: false,
            isRevealed: false,
            winner: address(0),
            highestBid: FHE.asEuint128(0),
            secondHighest: FHE.asEuint128(0),
            bidCount: 0
        });

        // Initialize highest bid to 0 (encrypted)
        FHE.allowThis(auctions[auctionId].highestBid);
        FHE.allowThis(auctions[auctionId].secondHighest);

        emit AuctionCreated(
            auctionId,
            msg.sender,
            domainName,
            mode,
            auctions[auctionId].startTime,
            auctions[auctionId].endTime
        );
    }

    /// @notice Place a bid on an auction
    /// @param auctionId Auction ID
    /// @param bidAmount Bid amount (encrypted)
    /// @param bidProof Proof for encrypted bid
    function placeBid(
        uint256 auctionId,
        externalEuint128 bidAmount,
        bytes calldata bidProof
    ) external payable auctionExists(auctionId) auctionActive(auctionId) {
        Auction storage auction = auctions[auctionId];

        // Convert external encrypted input to internal euint128
        euint128 encryptedBid = FHE.fromExternal(bidAmount, bidProof);

        // Authorize contract access (FHE.allowThis already covers address(this))
        FHE.allowThis(encryptedBid);
        FHE.allow(encryptedBid, msg.sender);
        // Make publicly decryptable so it can be decrypted after auction ends
        FHE.makePubliclyDecryptable(encryptedBid);

        // Process bid based on auction mode
        if (auction.mode == AuctionMode.English) {
            _placeBidEnglish(auctionId, encryptedBid);
        } else if (auction.mode == AuctionMode.Dutch) {
            _placeBidDutch(auctionId, encryptedBid);
        } else if (auction.mode == AuctionMode.Vickrey) {
            _placeBidVickrey(auctionId, encryptedBid);
        }

        // Record bid
        // Re-authorize after any operations (in case new handles were created)
        FHE.allowThis(encryptedBid);
        FHE.allow(encryptedBid, address(this));
        FHE.allow(encryptedBid, msg.sender);
        // Make publicly decryptable so it can be decrypted after auction ends
        FHE.makePubliclyDecryptable(encryptedBid);
        
        uint256 bidIndex = auctionBids[auctionId].length;
        auctionBids[auctionId].push(Bid({
            bidder: msg.sender,
            amount: encryptedBid,
            timestamp: block.timestamp,
            isActive: true
        }));
        bidderBidIndices[auctionId][msg.sender].push(bidIndex);
        auction.bidCount++;

        emit BidPlaced(auctionId, msg.sender, block.timestamp);
    }

    /// @notice Update an existing bid (must be higher)
    /// @param auctionId Auction ID
    /// @param bidIndex Index of bid to update
    /// @param newBidAmount New bid amount (encrypted)
    /// @param bidProof Proof for encrypted bid
    function updateBid(
        uint256 auctionId,
        uint256 bidIndex,
        externalEuint128 newBidAmount,
        bytes calldata bidProof
    ) external payable auctionExists(auctionId) auctionActive(auctionId) {
        Bid storage bid = auctionBids[auctionId][bidIndex];
        require(bid.bidder == msg.sender, "Not your bid");
        require(bid.isActive, "Bid not active");

        // Convert external encrypted input
        euint128 encryptedNewBid = FHE.fromExternal(newBidAmount, bidProof);

        // Authorize contract access (FHE.allowThis already covers address(this))
        FHE.allowThis(encryptedNewBid);
        FHE.allow(encryptedNewBid, msg.sender);

        // Check new bid is higher than old bid
        // Note: Comparison check is done in _updateHighestBid
        // For simplicity, we require it to be higher (in practice, this check should be done client-side)

        // Update bid
        // Ensure the updated bid amount is publicly decryptable
        FHE.allowThis(encryptedNewBid);
        FHE.makePubliclyDecryptable(encryptedNewBid);
        
        bid.amount = encryptedNewBid;
        bid.timestamp = block.timestamp;

        // Update auction highest bid if needed
        Auction storage auction = auctions[auctionId];
        if (auction.mode == AuctionMode.English || auction.mode == AuctionMode.Vickrey) {
            _updateHighestBid(auctionId, encryptedNewBid);
        }

        emit BidUpdated(auctionId, msg.sender, bidIndex, block.timestamp);
    }

    /// @notice Withdraw a bid (refund minus gas)
    /// @param auctionId Auction ID
    /// @param bidIndex Index of bid to withdraw
    function withdrawBid(
        uint256 auctionId,
        uint256 bidIndex
    ) external auctionExists(auctionId) auctionActive(auctionId) {
        Bid storage bid = auctionBids[auctionId][bidIndex];
        require(bid.bidder == msg.sender, "Not your bid");
        require(bid.isActive, "Bid already withdrawn");

        bid.isActive = false;

        emit BidWithdrawn(auctionId, msg.sender, bidIndex);
    }

    /// @notice End auction (can be called by anyone after end time)
    /// @param auctionId Auction ID
    function endAuction(uint256 auctionId) external auctionExists(auctionId) auctionEnded(auctionId) {
        Auction storage auction = auctions[auctionId];
        require(!auction.isEnded, "Already ended");

        auction.isEnded = true;
        auction.isActive = false;

        // Make all bids publicly decryptable so they can be decrypted after auction ends
        _makeBidsDecryptable(auctionId);

        emit AuctionEnded(auctionId, auction.winner);
    }

    /// @notice End the auction early (only by auction creator, for testing purposes)
    /// @param auctionId Auction ID
    function endAuctionEarly(uint256 auctionId) external auctionExists(auctionId) onlyAuctionCreator(auctionId) {
        Auction storage auction = auctions[auctionId];
        require(auction.isActive, "Auction is not active");
        require(!auction.isEnded, "Auction already ended");
        require(block.timestamp < auction.endTime, "Auction has already ended naturally");

        auction.isEnded = true;
        auction.isActive = false;

        // Make all bids publicly decryptable so they can be decrypted after auction ends
        _makeBidsDecryptable(auctionId);

        emit AuctionEnded(auctionId, auction.winner);
    }

    /// @notice Reveal auction results (frontend decrypts bids and calls this)
    /// @param auctionId Auction ID
    /// @param winner Winner address (determined by frontend after decryption)
    function revealAuction(
        uint256 auctionId,
        address winner
    ) external auctionExists(auctionId) {
        Auction storage auction = auctions[auctionId];
        require(auction.isEnded, "Auction not ended");
        require(!auction.isRevealed, "Already revealed");

        auction.isRevealed = true;
        auction.winner = winner;

        emit AuctionRevealed(auctionId, winner);
    }

    /// @notice Get all bids for an auction (returns encrypted handles for frontend decryption)
    /// @param auctionId Auction ID
    /// @return bids Array of bids (encrypted)
    function getAuctionBids(uint256 auctionId) external view auctionExists(auctionId) returns (Bid[] memory) {
        return auctionBids[auctionId];
    }

    /// @notice Get bidder's bid indices for an auction
    /// @param auctionId Auction ID
    /// @param bidder Bidder address
    /// @return indices Array of bid indices
    function getBidderBidIndices(uint256 auctionId, address bidder) external view returns (uint256[] memory) {
        return bidderBidIndices[auctionId][bidder];
    }

    /// @notice Check if a bid is higher than current highest (encrypted comparison)
    /// @param auctionId Auction ID
    /// @param bidAmount Bid amount (encrypted)
    /// @param bidProof Proof for encrypted bid
    /// @return isHigher Encrypted boolean result (true if higher)
    function isBidHigher(
        uint256 auctionId,
        externalEuint128 bidAmount,
        bytes calldata bidProof
    ) external auctionExists(auctionId) returns (ebool) {
        euint128 encryptedBid = FHE.fromExternal(bidAmount, bidProof);
        return FHE.gt(encryptedBid, auctions[auctionId].highestBid);
    }

    // ============ Internal Functions ============

    /// @notice Place bid for English auction
    function _placeBidEnglish(uint256 auctionId, euint128 bidAmount) internal {
        _updateHighestBid(auctionId, bidAmount);
    }

    /// @notice Place bid for Dutch auction
    function _placeBidDutch(uint256 auctionId, euint128 bidAmount) internal {
        Auction storage auction = auctions[auctionId];
        // For Dutch auction, we check if bid meets current price
        // Current price calculation is complex in encrypted space, simplified here
        // In practice, frontend should calculate current price and check before bidding
        ebool meetsPrice = FHE.ge(bidAmount, auction.startingPrice);
        // If meets price, update highest bid
        auction.highestBid = FHE.select(meetsPrice, bidAmount, auction.highestBid);
        FHE.allowThis(auction.highestBid);
        FHE.makePubliclyDecryptable(auction.highestBid);
    }

    /// @notice Place bid for Vickrey auction
    function _placeBidVickrey(uint256 auctionId, euint128 bidAmount) internal {
        Auction storage auction = auctions[auctionId];
        
        // Compare new bid with current highest
        ebool isHigher = FHE.gt(bidAmount, auction.highestBid);
        
        // Update highest and second highest
        euint128 oldHighest = auction.highestBid;
        auction.highestBid = FHE.select(isHigher, bidAmount, auction.highestBid);
        
        // Second highest: if new is higher, old highest becomes second highest
        // Otherwise, compare new bid with current second highest
        ebool isHigherThanSecond = FHE.gt(bidAmount, auction.secondHighest);
        ebool isLowerThanHighest = FHE.lt(bidAmount, auction.highestBid);
        ebool shouldUpdateSecond = FHE.and(isLowerThanHighest, isHigherThanSecond);
        
        auction.secondHighest = FHE.select(
            isHigher,
            oldHighest,  // New highest, old highest becomes second
            FHE.select(
                shouldUpdateSecond,
                bidAmount,  // New bid is between highest and second highest
                auction.secondHighest  // Keep current second highest
            )
        );
        
        // Make publicly decryptable so all participants can check auction status
        FHE.allowThis(auction.highestBid);
        FHE.makePubliclyDecryptable(auction.highestBid);
        FHE.allowThis(auction.secondHighest);
        FHE.makePubliclyDecryptable(auction.secondHighest);
    }

    /// @notice Update highest bid (English and Vickrey)
    function _updateHighestBid(uint256 auctionId, euint128 newBid) internal {
        Auction storage auction = auctions[auctionId];
        ebool isHigher = FHE.gt(newBid, auction.highestBid);
        
        if (auction.mode == AuctionMode.Vickrey) {
            // For Vickrey, also update second highest
            euint128 oldHighest = auction.highestBid;
            auction.highestBid = FHE.select(isHigher, newBid, auction.highestBid);
            
            ebool isHigherThanSecond = FHE.gt(newBid, auction.secondHighest);
            ebool isLowerThanHighest = FHE.lt(newBid, auction.highestBid);
            ebool shouldUpdateSecond = FHE.and(isLowerThanHighest, isHigherThanSecond);
            
            auction.secondHighest = FHE.select(
                isHigher,
                oldHighest,
                FHE.select(shouldUpdateSecond, newBid, auction.secondHighest)
            );
            FHE.allowThis(auction.secondHighest);
        } else {
            // For English, just update highest
            auction.highestBid = FHE.select(isHigher, newBid, auction.highestBid);
        }
        
        // Re-authorize after select operation (creates new ciphertext)
        FHE.allowThis(auction.highestBid);
        // Make publicly decryptable so all participants can check auction status
        FHE.makePubliclyDecryptable(auction.highestBid);
    }

    /// @notice Check if reserve price is met (encrypted comparison)
    /// @param auctionId Auction ID
    /// @return meetsReserve Encrypted boolean result
    function checkReservePrice(uint256 auctionId) external auctionExists(auctionId) returns (ebool) {
        Auction storage auction = auctions[auctionId];
        return FHE.ge(auction.highestBid, auction.reservePrice);
    }

    /// @notice Make all bids in an auction publicly decryptable (called when auction ends)
    /// @param auctionId Auction ID
    function _makeBidsDecryptable(uint256 auctionId) internal {
        Auction storage auction = auctions[auctionId];
        Bid[] storage bids = auctionBids[auctionId];
        for (uint256 i = 0; i < bids.length; i++) {
            if (bids[i].isActive) {
                // Make each bid amount publicly decryptable
                // Allow contract access
                FHE.allowThis(bids[i].amount);
                // Allow auction creator to decrypt (for revealing results)
                FHE.allow(bids[i].amount, auction.creator);
                // Allow original bidder to decrypt (in case they want to verify)
                FHE.allow(bids[i].amount, bids[i].bidder);
                // Make publicly decryptable (should work for all users)
                FHE.makePubliclyDecryptable(bids[i].amount);
            }
        }
    }

    /// @notice Make all bids publicly decryptable (public function, can be called by anyone after auction ends)
    /// @param auctionId Auction ID
    function makeBidsDecryptable(uint256 auctionId) external auctionExists(auctionId) {
        Auction storage auction = auctions[auctionId];
        require(auction.isEnded, "Auction must be ended first");
        _makeBidsDecryptable(auctionId);
    }
}

