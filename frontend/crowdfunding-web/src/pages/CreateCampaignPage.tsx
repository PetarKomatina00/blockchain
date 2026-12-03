import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { parseEther } from "viem";
import { useConnection } from "wagmi";
import { appChain, appNetworkName } from "../web3/config";
import { Navbar } from "../components/layout/Navbar";
import {
  campaignFactoryAbi,
  campaignFactoryAddress,
} from "../contracts/campaignFactory";
import {
  readEth,
  useCampaignAddresses,
  useCampaignTransaction,
} from "../web3/campaigns";

export function CreateCampaignPage() {
  const { address, chainId } = useConnection();
  return (
    <>
      <Navbar />
      <main className="container py-5">
        <Link className="back-link" to="/manage">
          <i className="bi bi-arrow-left me-2" />
          Moje kampanje
        </Link>
        <h1 className="page-title mt-3 mb-4">Kreiraj kampanju</h1>
        {address ? (
          <CreateCampaignForm
            key={address}
            wrongNetwork={chainId !== appChain.id}
          />
        ) : (
          <p className="app-panel">Poveži novčanik da bi kreirao kampanju.</p>
        )}
      </main>
    </>
  );
}

function CreateCampaignForm({ wrongNetwork }: { wrongNetwork: boolean }) {
  const [minimum, setMinimum] = useState("");
  const [goal, setGoal] = useState("");
  const [error, setError] = useState("");
  const transaction = useCampaignTransaction();
  const { refetch } = useCampaignAddresses();
  const navigate = useNavigate();
  const confirmed = transaction.confirmed;

  useEffect(() => {
    if (confirmed)
      void refetch().then(() => navigate("/manage", { replace: true }));
  }, [confirmed, refetch, navigate]);

  return (
    <form
      className="app-panel create-panel"
      onSubmit={(event) => {
        event.preventDefault();
        if (wrongNetwork || transaction.busy || confirmed) return;
        const minEth = readEth(minimum);
        const goalEth = readEth(goal);
        if (
          !minEth ||
          !goalEth ||
          parseEther(minEth) <= 0n ||
          parseEther(goalEth) <= 0n
        ) {
          setError("Unesi pozitivan minimalni iznos i cilj finansiranja.");
          return;
        }
        setError("");
        transaction.mutate({
          address: campaignFactoryAddress,
          abi: campaignFactoryAbi,
          functionName: "createCampaign",
          args: [parseEther(minEth), parseEther(goalEth)],
          chainId: appChain.id,
        });
      }}
    >
      <label htmlFor="campaign-minimum" className="form-label">
        Minimalna donacija
      </label>
      <div className="input-group mb-3">
        <input
          id="campaign-minimum"
          className="form-control"
          inputMode="decimal"
          value={minimum}
          onChange={(event) => setMinimum(event.target.value)}
          required
        />
        <span className="input-group-text">ETH</span>
      </div>
      <label htmlFor="campaign-goal" className="form-label">
        Cilj finansiranja
      </label>
      <div className="input-group mb-3">
        <input
          id="campaign-goal"
          className="form-control"
          inputMode="decimal"
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          required
        />
        <span className="input-group-text">ETH</span>
      </div>
      {wrongNetwork && (
        <p className="alert alert-warning">
          Prebaci novčanik na mrežu {appNetworkName}.
        </p>
      )}
      <button
        className="btn btn-primary"
        disabled={wrongNetwork || transaction.busy || confirmed}
      >
        {transaction.busy ? "Potvrđivanje…" : "Kreiraj kampanju"}
      </button>
      {(error || transaction.failure) && (
        <p className="text-danger mt-3 mb-0 text-break" role="alert">
          {error || transaction.failure}
        </p>
      )}
    </form>
  );
}
