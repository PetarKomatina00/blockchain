import { useReadContracts } from "wagmi";
import { formatEther, isAddressEqual, type Address } from "viem";
import { Link } from "react-router";
import { campaignContract, useCampaignAddresses } from "../web3/campaigns";

type CampaignListItem = {
  address: Address;
  number: number;
  owner: Address;
  completed: boolean;
  goal: bigint;
  minimum: bigint;
};

export function CampaignList({ manager }: { manager?: Address }) {
  const list = useCampaignAddresses();
  const addresses = (list.data ?? []) as readonly Address[];
  const details = useReadContracts({
    allowFailure: false,
    contracts: addresses.flatMap((address) => [
      { ...campaignContract(address), functionName: "manager" },
      { ...campaignContract(address), functionName: "completed" },
      { ...campaignContract(address), functionName: "fundingGoal" },
      { ...campaignContract(address), functionName: "minimumContribution" },
    ]),
    query: { enabled: addresses.length > 0 },
  });

  if (list.isPending || (addresses.length > 0 && details.isPending)) {
    return (
      <div className="app-panel d-flex gap-3 align-items-center" role="status">
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
        Učitavanje kampanja…
      </div>
    );
  }

  if (list.isError || details.isError) {
    return (
      <div
        className="alert alert-danger d-flex flex-wrap align-items-center gap-3"
        role="alert"
      >
        Učitavanje kampanja nije uspelo.
        <button
          className="btn btn-sm btn-outline-danger"
          onClick={() =>
            void (list.isError ? list.refetch() : details.refetch())
          }
        >
          Pokušaj ponovo
        </button>
      </div>
    );
  }

  const campaigns = addresses
    .map((address, index): CampaignListItem => ({
      address,
      number: index + 1,
      owner: details.data?.[index * 4] as Address,
      completed: details.data?.[index * 4 + 1] === true,
      goal: details.data?.[index * 4 + 2] as bigint,
      minimum: details.data?.[index * 4 + 3] as bigint,
    }))
    .filter((campaign) => !manager || isAddressEqual(campaign.owner, manager));

  if (!campaigns.length) {
    return (
      <div className="app-panel directory-empty">
        <span className="empty-icon" aria-hidden="true">
          <i className="bi bi-collection" />
        </span>
        <h3 className="h5 mb-0">
          {manager ? "Još nemaš kampanja" : "Još nema objavljenih kampanja"}
        </h3>
      </div>
    );
  }

  return (
    <div className="campaign-directory">
      {campaigns.map(({ address, number, completed, goal, minimum }) => (
        <article className="app-panel directory-card" key={address}>
          <div className="directory-card-top">
            <span className="directory-card-icon" aria-hidden="true">
              <i
                className={manager ? "bi bi-folder2-open" : "bi bi-bullseye"}
              />
            </span>
            <span
              className={`campaign-status ${completed ? "campaign-status-complete" : ""}`}
            >
              {completed ? "Završena" : "Aktivna"}
            </span>
          </div>
          <h3>Kampanja {number}</h3>
          <p className="directory-address" title={address}>
            {address.slice(0, 10)}…{address.slice(-6)}
          </p>
          <dl className="directory-metrics">
            <div>
              <dt>Cilj</dt>
              <dd>{formatEther(goal)} ETH</dd>
            </div>
            <div>
              <dt>Minimalna donacija</dt>
              <dd>{formatEther(minimum)} ETH</dd>
            </div>
          </dl>
          <Link
            to={`${manager ? "/manage" : ""}/campaigns/${address}`}
            className="directory-link"
            aria-label={`${manager ? "Upravljaj kampanjom" : "Pogledaj kampanju"} ${number}`}
          >
            {manager ? "Upravljaj kampanjom" : "Pogledaj kampanju"}
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </article>
      ))}
    </div>
  );
}
