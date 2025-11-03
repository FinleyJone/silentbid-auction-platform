import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

// Deployment script for SilentBidAuction contract
const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedSilentBidAuction = await deploy("SilentBidAuction", {
    from: deployer,
    log: true,
  });

  console.log(`SilentBidAuction contract: `, deployedSilentBidAuction.address);
};
export default func;
func.id = "deploy_silentBidAuction"; // id required to prevent reexecution
func.tags = ["SilentBidAuction"];
