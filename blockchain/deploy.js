const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying TraceRupee Smart Contract...");

  const TraceRupee = await hre.ethers.getContractFactory("TraceRupee");
  const traceRupee = await TraceRupee.deploy();

  await traceRupee.waitForDeployment();

  const address = await traceRupee.getAddress();
  console.log("✅ TraceRupee deployed to:", address);

  // Save deployment info
  const fs = require("fs");
  const deploymentInfo = {
    network: hre.network.name,
    contractAddress: address,
    deployedAt: new Date().toISOString(),
  };
  
  fs.writeFileSync(
    "../shared/deployment.json",
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log("📄 Deployment info saved to shared/deployment.json");

  return address;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
