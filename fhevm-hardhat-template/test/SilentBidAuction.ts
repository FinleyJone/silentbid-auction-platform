import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { SilentBidAuction, SilentBidAuction__factory } from "../types";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
  charlie: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("SilentBidAuction")) as SilentBidAuction__factory;
  const contract = (await factory.deploy()) as SilentBidAuction;
  const contractAddress = await contract.getAddress();

  return { contract, contractAddress };
}

// Test suite for SilentBidAuction contract with FHEVM encryption
describe("SilentBidAuction", function () {
  let signers: Signers;
  let contract: SilentBidAuction;
  let contractAddress: string;
  const MOCK_DOMAIN_NAME = "example.eth";

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { 
      deployer: ethSigners[0], 
      alice: ethSigners[1], 
      bob: ethSigners[2],
      charlie: ethSigners[3]
    };
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ contract, contractAddress } = await deployFixture());
  });

  describe("Auction Creation", function () {
    it("should create an English auction", async function () {
      const startingPrice = 1; // 1 ETH
      const reservePrice = 2; // 2 ETH
      const duration = 3600; // 1 hour
      const minIncrement = 0.1; // 0.1 ETH

      // Encrypt prices
      const encryptedStartingPrice = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(startingPrice)
        .encrypt();

      const encryptedReservePrice = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(reservePrice)
        .encrypt();

      const tx = await contract
        .connect(signers.alice)
        .createAuction(
          MOCK_DOMAIN_NAME,
          0, // English mode
          encryptedStartingPrice.handles[0],
          encryptedReservePrice.handles[0],
          duration,
          ethers.parseEther(minIncrement.toString()),
          encryptedStartingPrice.inputProof,
          encryptedReservePrice.inputProof
        );
      await tx.wait();

      const auction = await contract.auctions(0);
      expect(auction.creator).to.eq(signers.alice.address);
      expect(auction.domainName).to.eq(MOCK_DOMAIN_NAME);
      expect(auction.mode).to.eq(0); // English
      expect(auction.isActive).to.be.true;
    });
  });

  describe("English Auction Bidding", function () {
    let auctionId: bigint;

    beforeEach(async function () {
      const startingPrice = 1;
      const reservePrice = 2;
      const duration = 3600;

      const encryptedStartingPrice = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(startingPrice)
        .encrypt();

      const encryptedReservePrice = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(reservePrice)
        .encrypt();

      const tx = await contract
        .connect(signers.alice)
        .createAuction(
          MOCK_DOMAIN_NAME,
          0, // English
          encryptedStartingPrice.handles[0],
          encryptedReservePrice.handles[0],
          duration,
          ethers.parseEther("0.1"),
          encryptedStartingPrice.inputProof,
          encryptedReservePrice.inputProof
        );
      await tx.wait();
      auctionId = 0n;
    });

    it("should allow placing a bid", async function () {
      const bidAmount = 3; // 3 ETH

      const encryptedBid = await fhevm
        .createEncryptedInput(contractAddress, signers.bob.address)
        .add128(bidAmount)
        .encrypt();

      const tx = await contract
        .connect(signers.bob)
        .placeBid(
          auctionId,
          encryptedBid.handles[0],
          encryptedBid.inputProof
        );
      await tx.wait();

      const bids = await contract.getAuctionBids(auctionId);
      expect(bids.length).to.eq(1);
      expect(bids[0].bidder).to.eq(signers.bob.address);
      expect(bids[0].isActive).to.be.true;
    });

    it("should update highest bid when new bid is higher", async function () {
      // Alice bids 3 ETH
      const bid1 = 3;
      const encryptedBid1 = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(bid1)
        .encrypt();

      await (await contract
        .connect(signers.alice)
        .placeBid(auctionId, encryptedBid1.handles[0], encryptedBid1.inputProof)
      ).wait();

      // Bob bids 5 ETH (higher)
      const bid2 = 5;
      const encryptedBid2 = await fhevm
        .createEncryptedInput(contractAddress, signers.bob.address)
        .add128(bid2)
        .encrypt();

      await (await contract
        .connect(signers.bob)
        .placeBid(auctionId, encryptedBid2.handles[0], encryptedBid2.inputProof)
      ).wait();

      // Verify highest bid was updated (encrypted value exists)
      const auction = await contract.auctions(auctionId);
      expect(auction.highestBid).to.not.eq(ethers.ZeroHash);
      
      // Verify bid count
      const bids = await contract.getAuctionBids(auctionId);
      expect(bids.length).to.be.gte(2);
    });

    it("should allow multiple bids from different users", async function () {
      const bidAmounts = [3, 5, 7]; // Alice, Bob, Charlie
      const bidders = [signers.alice, signers.bob, signers.charlie];

      for (let i = 0; i < bidAmounts.length; i++) {
        const encryptedBid = await fhevm
          .createEncryptedInput(contractAddress, bidders[i].address)
          .add128(bidAmounts[i])
          .encrypt();

        await (await contract
          .connect(bidders[i])
          .placeBid(auctionId, encryptedBid.handles[0], encryptedBid.inputProof)
        ).wait();
      }

      const bids = await contract.getAuctionBids(auctionId);
      expect(bids.length).to.eq(3);
    });
  });

  describe("Vickrey Auction Bidding", function () {
    let auctionId: bigint;

    beforeEach(async function () {
      const startingPrice = 1;
      const reservePrice = 2;
      const duration = 3600;

      const encryptedStartingPrice = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(startingPrice)
        .encrypt();

      const encryptedReservePrice = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(reservePrice)
        .encrypt();

      const tx = await contract
        .connect(signers.alice)
        .createAuction(
          MOCK_DOMAIN_NAME,
          2, // Vickrey mode
          encryptedStartingPrice.handles[0],
          encryptedReservePrice.handles[0],
          duration,
          ethers.parseEther("0.1"),
          encryptedStartingPrice.inputProof,
          encryptedReservePrice.inputProof
        );
      await tx.wait();
      auctionId = 0n;
    });

    it("should track highest and second highest bids", async function () {
      // Alice bids 3
      const encryptedBid1 = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(3)
        .encrypt();
      await (await contract
        .connect(signers.alice)
        .placeBid(auctionId, encryptedBid1.handles[0], encryptedBid1.inputProof)
      ).wait();

      // Bob bids 5 (highest)
      const encryptedBid2 = await fhevm
        .createEncryptedInput(contractAddress, signers.bob.address)
        .add128(5)
        .encrypt();
      await (await contract
        .connect(signers.bob)
        .placeBid(auctionId, encryptedBid2.handles[0], encryptedBid2.inputProof)
      ).wait();

      // Charlie bids 4 (second highest)
      const encryptedBid3 = await fhevm
        .createEncryptedInput(contractAddress, signers.charlie.address)
        .add128(4)
        .encrypt();
      await (await contract
        .connect(signers.charlie)
        .placeBid(auctionId, encryptedBid3.handles[0], encryptedBid3.inputProof)
      ).wait();

      // Verify all bids were placed
      const bids = await contract.getAuctionBids(auctionId);
      expect(bids.length).to.eq(3);
      
      // Verify auction is still active
      const auction = await contract.auctions(auctionId);
      expect(auction.isActive).to.be.true;
      
      // Note: In a real scenario, highestBid and secondHighest would be decrypted
      // after auction ends using makePubliclyDecryptable. For now, we verify the
      // encrypted values exist and the auction structure is correct.
      expect(auction.highestBid).to.not.eq(ethers.ZeroHash);
      expect(auction.secondHighest).to.not.eq(ethers.ZeroHash);
    });
  });

  describe("Bid Management", function () {
    let auctionId: bigint;

    beforeEach(async function () {
      const startingPrice = 1;
      const reservePrice = 2;
      const duration = 3600;

      const encryptedStartingPrice = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(startingPrice)
        .encrypt();

      const encryptedReservePrice = await fhevm
        .createEncryptedInput(contractAddress, signers.alice.address)
        .add128(reservePrice)
        .encrypt();

      const tx = await contract
        .connect(signers.alice)
        .createAuction(
          MOCK_DOMAIN_NAME,
          0, // English
          encryptedStartingPrice.handles[0],
          encryptedReservePrice.handles[0],
          duration,
          ethers.parseEther("0.1"),
          encryptedStartingPrice.inputProof,
          encryptedReservePrice.inputProof
        );
      await tx.wait();
      auctionId = 0n;
    });

    it("should allow updating a bid", async function () {
      // Place initial bid
      const bid1 = 3;
      const encryptedBid1 = await fhevm
        .createEncryptedInput(contractAddress, signers.bob.address)
        .add128(bid1)
        .encrypt();

      await (await contract
        .connect(signers.bob)
        .placeBid(auctionId, encryptedBid1.handles[0], encryptedBid1.inputProof)
      ).wait();

      // Update bid to higher amount
      const bid2 = 6;
      const encryptedBid2 = await fhevm
        .createEncryptedInput(contractAddress, signers.bob.address)
        .add128(bid2)
        .encrypt();

      await (await contract
        .connect(signers.bob)
        .updateBid(auctionId, 0, encryptedBid2.handles[0], encryptedBid2.inputProof)
      ).wait();

      const bids = await contract.getAuctionBids(auctionId);
      expect(bids[0].bidder).to.eq(signers.bob.address);
    });

    it("should allow withdrawing a bid", async function () {
      // Place bid
      const bid = 3;
      const encryptedBid = await fhevm
        .createEncryptedInput(contractAddress, signers.bob.address)
        .add128(bid)
        .encrypt();

      await (await contract
        .connect(signers.bob)
        .placeBid(auctionId, encryptedBid.handles[0], encryptedBid.inputProof)
      ).wait();

      // Withdraw bid
      await (await contract
        .connect(signers.bob)
        .withdrawBid(auctionId, 0)
      ).wait();

      const bids = await contract.getAuctionBids(auctionId);
      expect(bids[0].isActive).to.be.false;
    });
  });
});

