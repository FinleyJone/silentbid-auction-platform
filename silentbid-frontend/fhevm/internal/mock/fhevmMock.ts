// Dynamic import to avoid including mock-utils in production bundle
import { JsonRpcProvider, Contract } from "ethers";
import { MockFhevmInstance } from "@fhevm/mock-utils";
import { FhevmInstance } from "../../fhevmTypes";

export const fhevmMockCreateInstance = async (parameters: {
  rpcUrl: string;
  chainId: number;
  metadata: {
    ACLAddress: `0x${string}`;
    InputVerifierAddress: `0x${string}`;
    KMSVerifierAddress: `0x${string}`;
  };
}): Promise<FhevmInstance> => {
  const provider = new JsonRpcProvider(parameters.rpcUrl);

  // Query InputVerifier EIP712 domain to get correct verifyingContract address and chainId
  const inputVerifierContract = new Contract(
    parameters.metadata.InputVerifierAddress,
    [
      "function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])",
    ],
    provider
  );

  // Query KMSVerifier EIP712 domain to get correct chainId for decryption signatures
  const kmsVerifierContract = new Contract(
    parameters.metadata.KMSVerifierAddress,
    [
      "function eip712Domain() external view returns (bytes1, string, string, uint256, address, bytes32, uint256[])",
    ],
    provider
  );

  console.log("[fhevmMockCreateInstance] Querying InputVerifier EIP712 domain...");
  const inputVerifierDomain = await inputVerifierContract.eip712Domain();
  const verifyingContractAddressInputVerification = inputVerifierDomain[4] as `0x${string}`; // index 4: address
  const inputVerifierChainId = Number(inputVerifierDomain[3]); // index 3: chainId
  
  console.log("[fhevmMockCreateInstance] Querying KMSVerifier EIP712 domain...");
  const kmsVerifierDomain = await kmsVerifierContract.eip712Domain();
  const kmsVerifierChainId = Number(kmsVerifierDomain[3]); // index 3: chainId
  const verifyingContractAddressDecryption = kmsVerifierDomain[4] as `0x${string}`; // index 4: address
  
  console.log(
    "[fhevmMockCreateInstance] InputVerifier EIP712 domain chainId:",
    inputVerifierChainId
  );
  console.log(
    "[fhevmMockCreateInstance] KMSVerifier EIP712 domain chainId:",
    kmsVerifierChainId
  );
  console.log(
    "[fhevmMockCreateInstance] Network chainId (block.chainid, from parameters):",
    parameters.chainId
  );
  console.log(
    "[fhevmMockCreateInstance] verifyingContractAddressInputVerification:",
    verifyingContractAddressInputVerification
  );
  console.log(
    "[fhevmMockCreateInstance] verifyingContractAddressDecryption:",
    verifyingContractAddressDecryption
  );
  
  // Gateway chainId must match KMSVerifier's EIP712 domain chainId for decryption signatures
  // Both InputVerifier and KMSVerifier should use the same gateway chainId (10901)
  const gatewayChainId = kmsVerifierChainId;
  
  if (inputVerifierChainId !== kmsVerifierChainId) {
    console.warn(
      "[fhevmMockCreateInstance] Warning: InputVerifier and KMSVerifier have different chainIds:",
      inputVerifierChainId,
      "vs",
      kmsVerifierChainId
    );
  }

  // v0.3.0 API: create() now requires 4th parameter (properties)
  // IMPORTANT: 
  // - chainId: Must match block.chainid (31337 for Hardhat) - used for handle generation
  // - gatewayChainId: Must match KMSVerifier's EIP712 domain chainId (10901) - used for decryption signature verification
  // InputVerifier.sol checks: recoveredChainId != block.chainid, so handle must contain block.chainid
  const networkChainId = parameters.chainId; // This is block.chainid (31337 for Hardhat)
  const config = {
    aclContractAddress: parameters.metadata.ACLAddress,
    chainId: networkChainId, // Must match block.chainid for handle generation (31337 for Hardhat)
    gatewayChainId: gatewayChainId, // Must match KMSVerifier's EIP712 domain chainId (10901) for decryption signature verification
    inputVerifierContractAddress: parameters.metadata.InputVerifierAddress,
    kmsContractAddress: parameters.metadata.KMSVerifierAddress,
    verifyingContractAddressDecryption: verifyingContractAddressDecryption, // Use actual EIP712 domain address
    verifyingContractAddressInputVerification,
  };
  
  console.log("[fhevmMockCreateInstance] MockFhevmInstance config:", {
    chainId: config.chainId,
    gatewayChainId: config.gatewayChainId,
    inputVerifierContractAddress: config.inputVerifierContractAddress,
    verifyingContractAddressInputVerification: config.verifyingContractAddressInputVerification,
  });

  try {
    const instance = await MockFhevmInstance.create(
      provider,
      provider,
      config,
      {
        // 4th parameter: required in v0.3.0
        inputVerifierProperties: {},
        kmsVerifierProperties: {},
      }
    );

    console.log("[fhevmMockCreateInstance] ✅ Mock FHEVM instance created successfully");
    console.log("[fhevmMockCreateInstance] Instance chainId:", config.chainId);
    console.log("[fhevmMockCreateInstance] Instance gatewayChainId:", config.gatewayChainId);
    
    // Type assertion: MockFhevmInstance → FhevmInstance
    return instance as unknown as FhevmInstance;
  } catch (error) {
    console.error("[fhevmMockCreateInstance] ❌ Failed to create MockFhevmInstance:", error);
    console.error("[fhevmMockCreateInstance] Config used:", config);
    throw error;
  }
};


