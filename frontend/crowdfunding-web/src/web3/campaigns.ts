import { isAddress, type Address } from "viem";
import { appChain } from "./config";
import {
  useReadContract,
  useReadContracts,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { campaignAbi } from "../contracts/Campaign";
import {
  campaignFactoryAbi,
  campaignFactoryAddress,
} from "../contracts/campaignFactory";

export function campaignContract(address: Address) {
  return { address, abi: campaignAbi, chainId: appChain.id } as const;
}

export function useCampaignAddresses() {
  return useReadContract({
    address: campaignFactoryAddress,
    abi: campaignFactoryAbi,
    functionName: "getDeployedCampaigns",
    chainId: appChain.id,
  });
}

export function useCampaignInfo(address: Address) {
  const query = useReadContracts({
    allowFailure: false,
    contracts: [
      { ...campaignContract(address), functionName: "manager" },
      { ...campaignContract(address), functionName: "completed" },
      { ...campaignContract(address), functionName: "fundingGoal" },
      { ...campaignContract(address), functionName: "minimumContribution" },
    ],
  });
  const data = query.data as [Address, boolean, bigint, bigint] | undefined;
  return {
    ...query,
    campaign: data && {
      manager: data[0],
      completed: data[1],
      goal: data[2],
      minimum: data[3],
    },
  };
}

export function useCampaignTransaction() {
  const transaction = useWriteContract();
  const receipt = useWaitForTransactionReceipt({
    hash: transaction.data,
    chainId: appChain.id,
  });
  return {
    ...transaction,
    receipt,
    busy: transaction.isPending || (!!transaction.data && receipt.isPending),
    confirmed: receipt.data?.status === "success",
    failure:
      transaction.error?.message ??
      receipt.error?.message ??
      (receipt.data?.status === "reverted"
        ? "Transakcija je odbijena na mreži."
        : undefined),
  };
}

export function readEth(value: string) {
  const normalized = value.trim().replace(",", ".");
  return /^\d+(\.\d{1,18})?$/.test(normalized) ? normalized : undefined;
}

export function validCampaignAddress(address?: string): address is Address {
  return !!address && isAddress(address, { strict: false });
}
