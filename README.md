# Silent Bid Auction Platform

A fully encrypted, privacy-preserving auction platform built on FHEVM (Fully Homomorphic Encryption Virtual Machine). This platform enables anonymous bidding where bid amounts remain encrypted throughout the auction process until reveal.

## Features

- **Fully Encrypted Bidding**: All bid amounts are encrypted using FHEVM, ensuring complete privacy
- **Multiple Auction Modes**: Supports English, Dutch, and Vickrey auction formats
- **Domain Name Auctions**: Specialized for domain name trading with encrypted reserve prices
- **Decentralized**: Built on Ethereum with FHEVM for on-chain encrypted computations
- **Web3 Integration**: Seamless MetaMask wallet integration with EIP-6963 support

## Architecture

The project consists of two main components:

### 1. Smart Contracts (`fhevm-hardhat-template/`)

- **SilentBidAuction.sol**: Main auction contract with FHEVM encryption support
- Supports three auction modes:
  - **English**: Highest bid wins
  - **Dutch**: Price decreases, first to accept wins
  - **Vickrey**: Highest bid wins, pays second-highest price

### 2. Frontend (`silentbid-frontend/`)

- **Next.js 15**: Modern React framework with static export
- **FHEVM Integration**: Supports both Mock mode (local development) and Relayer mode (production)
- **Wallet Integration**: MetaMask with automatic reconnection and EIP-6963 support
- **Responsive UI**: Modern, accessible design with dark mode support

## Prerequisites

- Node.js 18+ and npm
- MetaMask browser extension
- For local development: Hardhat node with FHEVM plugin

## Installation

### Smart Contracts

```bash
cd fhevm-hardhat-template
npm install
```

### Frontend

```bash
cd silentbid-frontend
npm install
```

## Development

### Local Development (Mock Mode)

1. Start Hardhat node with FHEVM:
```bash
cd fhevm-hardhat-template
npx hardhat node --verbose
```

2. Deploy contracts:
```bash
npx hardhat deploy --network localhost
```

3. Generate ABI files:
```bash
cd ../silentbid-frontend
npm run genabi
```

4. Start frontend in mock mode:
```bash
npm run dev:mock
```

### Production Mode (Sepolia Testnet)

1. Configure environment variables in `fhevm-hardhat-template`:
```bash
npx hardhat vars set INFURA_API_KEY
npx hardhat vars set ETHERSCAN_API_KEY
npx hardhat vars set MNEMONIC
```

2. Deploy to Sepolia:
```bash
cd fhevm-hardhat-template
npx hardhat deploy --network sepolia
```

3. Generate ABI files:
```bash
cd ../silentbid-frontend
npm run genabi
```

4. Start frontend:
```bash
npm run dev
```

## Testing

### Smart Contracts

```bash
cd fhevm-hardhat-template
npx hardhat test
```

### Frontend

```bash
cd silentbid-frontend
npm run check:static
npm run build
```

## Deployment

### Smart Contracts

Deploy to Sepolia:
```bash
cd fhevm-hardhat-template
npx hardhat deploy --network sepolia
```

### Frontend

The frontend is configured for static export and can be deployed to:
- Vercel (configured)
- Any static hosting service

Build for production:
```bash
cd silentbid-frontend
npm run build
```

The output will be in the `out/` directory.

## Contract Addresses

### Sepolia Testnet
- **SilentBidAuction**: `0xDcB0cc42D848b74b8dddF5947B343180f5666E35`

### Localhost (Hardhat)
- **SilentBidAuction**: `0x5c653ca4AeA7F2Da07f0AABf75F85766EAFDA615`

## Project Structure

```
.
├── fhevm-hardhat-template/     # Smart contracts and Hardhat configuration
│   ├── contracts/              # Solidity contracts
│   ├── deploy/                 # Deployment scripts
│   ├── test/                   # Contract tests
│   └── tasks/                  # Hardhat tasks
│
└── silentbid-frontend/         # Next.js frontend application
    ├── app/                    # Next.js app directory
    ├── components/             # React components
    ├── fhevm/                  # FHEVM integration
    ├── hooks/                  # React hooks
    └── scripts/                # Build and utility scripts
```

## Key Technologies

- **FHEVM v0.9**: Fully Homomorphic Encryption Virtual Machine
- **Solidity 0.8.27**: Smart contract language
- **Next.js 15**: React framework
- **Ethers.js v6**: Ethereum library
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first CSS framework

## Security Considerations

- All bid amounts are encrypted using FHEVM
- Reserve prices are encrypted and only revealed after auction ends
- Decryption signatures are required for revealing bids
- Wallet connections are persisted securely
- No sensitive data is stored in plaintext

## License

MIT

## Contributing

This is a private project. For questions or issues, please contact the maintainers.

## Acknowledgments

Built with [FHEVM](https://docs.zama.ai/fhevm) by Zama, enabling fully homomorphic encryption on Ethereum.


