import { useConnect, useConnection, useConnectors, useDisconnect } from "wagmi";

function shortenAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function WalletButton() {
  const connection = useConnection();
  const connectors = useConnectors();
  const connect = useConnect();
  const disconnect = useDisconnect();

  if (connection.isConnected && connection.address) {
    return (
      <div className="wallet-controls">
        <span className="wallet-address" title={connection.address}>
          <i className="bi bi-wallet2" aria-hidden="true" />

          {shortenAddress(connection.address)}
        </span>

        <button
          type="button"
          className="btn btn-outline-dark wallet-disconnect"
          onClick={() => disconnect.mutate()}
          disabled={disconnect.isPending}
        >
          Odjavi
        </button>
      </div>
    );
  }

  const connector = connectors[0];

  return (
    <button
      type="button"
      className="btn btn-primary wallet-connect"
      disabled={!connector || connect.isPending}
      onClick={() => {
        if (connector) {
          connect.mutate({ connector });
        }
      }}
    >
      <i className="bi bi-wallet2" aria-hidden="true" />

      {connect.isPending ? "Povezivanje..." : "Poveži novčanik"}
    </button>
  );
}
