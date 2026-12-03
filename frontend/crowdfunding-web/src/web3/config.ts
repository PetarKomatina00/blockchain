import { createConfig, http } from "wagmi";
import { foundry, sepolia } from "wagmi/chains";
import { injected } from "wagmi/connectors";

export const appChain =
  import.meta.env.VITE_CHAIN_ID === "31337" ? foundry : sepolia;
export const appNetworkName =
  appChain.id === foundry.id ? "Anvil Local" : "Sepolia";

export const wagmiConfig = createConfig({
  chains: [appChain],
  connectors: [injected()],
  transports: {
    [foundry.id]: http(import.meta.env.VITE_RPC_URL),
    [sepolia.id]: http(import.meta.env.VITE_RPC_URL),
  },
});
