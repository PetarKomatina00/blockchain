import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { formatEther, isAddressEqual, parseEther, type Address } from "viem";
import { appChain, appNetworkName } from "../web3/config";
import { useBalance, useConnection } from "wagmi";
import { Navbar } from "../components/layout/Navbar";
import { CampaignRequests } from "./CampaignRequest";
import {
  campaignContract,
  readEth,
  useCampaignInfo,
  useCampaignTransaction,
  validCampaignAddress,
} from "../web3/campaigns";

export function CampaignDetails() {
  const { address } = useParams();
  return <CampaignPage key={address} address={address} />;
}

export function CampaignPage({
  address,
  manage = false,
}: {
  address?: string;
  manage?: boolean;
}) {
  return (
    <>
      <Navbar />
      <main className="container py-4 py-lg-5">
        <Link to={manage ? "/manage" : "/"} className="back-link">
          <i className="bi bi-arrow-left me-2" />
          {manage ? "Moje kampanje" : "Sve kampanje"}
        </Link>
        {validCampaignAddress(address) ? (
          <CampaignContent address={address} manage={manage} />
        ) : (
          <p className="alert alert-danger mt-4">
            Adresa kampanje nije ispravna.
          </p>
        )}
      </main>
    </>
  );
}

function CampaignContent({
  address,
  manage,
}: {
  address: Address;
  manage: boolean;
}) {
  const info = useCampaignInfo(address);
  const balance = useBalance({
    address,
    chainId: appChain.id,
    query: { refetchInterval: 5_000 },
  });
  const { address: account, chainId } = useConnection();
  const campaign = info.campaign;
  const queryClient = useQueryClient();
  const isManager =
    !!account && !!campaign && isAddressEqual(account, campaign.manager);

  const { refetch: refetchBalance } = balance;
  const { refetch: refetchInfo } = info;
  const refreshBalance = useCallback(() => {
    void refetchBalance();
  }, [refetchBalance]);
  const refreshDonation = useCallback(() => {
    refreshBalance();
    void queryClient.invalidateQueries({
      queryKey: ["readContract", { address }],
    });
  }, [address, queryClient, refreshBalance]);
  const refreshInfo = useCallback(() => {
    void refetchInfo();
  }, [refetchInfo]);

  if (manage && !account)
    return (
      <p className="app-panel mt-4">
        Poveži novčanik menadžera da bi otvorio ovu stranicu.
      </p>
    );
  if (info.isPending)
    return (
      <p className="mt-4" role="status">
        Učitavanje kampanje…
      </p>
    );
  if (!campaign)
    return (
      <p className="alert alert-danger mt-4">
        Podaci o kampanji nisu dostupni.
      </p>
    );
  if (manage && !isManager)
    return (
      <p className="alert alert-warning mt-4">
        Ovim novčanikom nemaš pristup upravljanju kampanjom.
      </p>
    );

  const available = balance.data?.value;
  const wrongNetwork = !!account && chainId !== appChain.id;

  return (
    <>
      <header
        className={`campaign-heading mt-3 mb-4${manage ? " campaign-heading-management" : ""}`}
      >
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div>
            <span
              className={`campaign-status ${campaign.completed ? "campaign-status-complete" : ""}`}
            >
              {campaign.completed ? "Završena" : "Aktivna"}
            </span>
            <h1 className="page-title mt-2 mb-2">
              {manage ? "Upravljanje kampanjom" : "Detalji kampanje"}
            </h1>
          </div>
          <div>
            {manage && (
              <Link
                className="btn btn-outline-dark"
                to={`/campaigns/${address}`}
              >
                Javni prikaz
              </Link>
            )}
            {!manage && isManager && (
              <Link
                className="btn btn-primary"
                to={`/manage/campaigns/${address}`}
              >
                Upravljaj kampanjom
              </Link>
            )}
          </div>
        </div>
        <p className="text-secondary small text-break mb-0">{address}</p>
      </header>
      {wrongNetwork && (
        <p className="alert alert-warning">
          Prebaci novčanik na mrežu {appNetworkName} za slanje transakcija.
        </p>
      )}
      <div className="row g-4 align-items-start">
        <div className="col-lg-7 order-2 order-lg-1">
          <section className="app-panel mb-4">
            <h2 className="h5 mb-3">Pregled sredstava</h2>
            <dl className="campaign-metrics">
              <div>
                <dt>Stanje kampanje</dt>
                <dd>
                  {available === undefined
                    ? "—"
                    : `${formatEther(available)} ETH`}
                </dd>
              </div>
              <div>
                <dt>Cilj finansiranja</dt>
                <dd>{formatEther(campaign.goal)} ETH</dd>
              </div>
              <div>
                <dt>Minimalna donacija</dt>
                <dd>{formatEther(campaign.minimum)} ETH</dd>
              </div>
            </dl>
            <p className="text-secondary small text-break mb-0">
              Menadžer <span className="d-block">{campaign.manager}</span>
            </p>
          </section>
          <CampaignRequests
            key={account ?? "guest"}
            campaignAddress={address}
            account={isManager && !manage ? undefined : account}
            manage={manage}
            completed={campaign.completed}
            wrongNetwork={wrongNetwork}
            balance={available}
            onChanged={refreshBalance}
          />
        </div>
        <div className="col-lg-5 order-1 order-lg-2">
          {manage ? (
            <CompleteCampaign
              key={account}
              address={address}
              completed={campaign.completed}
              balance={available}
              wrongNetwork={wrongNetwork}
              onChanged={refreshInfo}
            />
          ) : (
            <section className="app-panel action-panel">
              <h2 className="h5 mb-3">Podrži kampanju</h2>
              {campaign.completed ? (
                <p className="mb-0">Kampanja je završena.</p>
              ) : isManager ? (
                <p className="mb-0">
                  Menadžer ne može da donira sopstvenoj kampanji.
                </p>
              ) : !account ? (
                <p className="mb-0">Poveži novčanik da bi donirao.</p>
              ) : (
                <DonationForm
                  key={account}
                  address={address}
                  minimum={campaign.minimum}
                  wrongNetwork={wrongNetwork}
                  onChanged={refreshDonation}
                />
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function DonationForm({
  address,
  minimum,
  wrongNetwork,
  onChanged,
}: {
  address: Address;
  minimum: bigint;
  wrongNetwork: boolean;
  onChanged: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const transaction = useCampaignTransaction();
  const confirmed = transaction.confirmed;

  useEffect(() => {
    if (confirmed) {
      setAmount("");
      onChanged();
    }
  }, [confirmed, onChanged]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (wrongNetwork || transaction.busy) return;
        const normalized = readEth(amount);
        const value = normalized ? parseEther(normalized) : 0n;
        if (!value || value < minimum) {
          setError(`Unesi iznos od najmanje ${formatEther(minimum)} ETH.`);
          return;
        }
        setError("");
        transaction.mutate({
          ...campaignContract(address),
          functionName: "contribute",
          value,
        });
      }}
    >
      <label htmlFor="donation" className="form-label">
        Iznos donacije
      </label>
      <div className="input-group mb-3">
        <input
          id="donation"
          className="form-control"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          required
        />
        <span className="input-group-text">ETH</span>
      </div>
      <button
        className="btn btn-primary w-100"
        disabled={wrongNetwork || transaction.busy}
      >
        {transaction.busy ? "Potvrđivanje…" : "Doniraj"}
      </button>
      {(error || transaction.failure) && (
        <p className="text-danger mt-3 mb-0 text-break" role="alert">
          {error || transaction.failure}
        </p>
      )}
      {confirmed && (
        <p className="text-success mt-3 mb-0" role="status">
          Donacija je potvrđena.
        </p>
      )}
    </form>
  );
}

function CompleteCampaign({
  address,
  completed,
  balance,
  wrongNetwork,
  onChanged,
}: {
  address: Address;
  completed: boolean;
  balance?: bigint;
  wrongNetwork: boolean;
  onChanged: () => void;
}) {
  const transaction = useCampaignTransaction();
  const confirmed = transaction.confirmed;
  useEffect(() => {
    if (confirmed) onChanged();
  }, [confirmed, onChanged]);

  return (
    <section className="app-panel action-panel">
      <h2 className="h5">Završavanje kampanje</h2>
      {completed || confirmed ? (
        <p className="mb-0" role="status">
          Kampanja je završena.
        </p>
      ) : (
        <>
          <p className="text-secondary">
            Kampanja može da se završi kada na njoj više nema sredstava.
          </p>
          <button
            className="btn btn-outline-dark"
            disabled={balance !== 0n || wrongNetwork || transaction.busy}
            onClick={() =>
              transaction.mutate({
                ...campaignContract(address),
                functionName: "completeCampaign",
              })
            }
          >
            {transaction.busy ? "Potvrđivanje…" : "Završi kampanju"}
          </button>
        </>
      )}
      {transaction.failure && (
        <p className="text-danger mt-3 mb-0 text-break" role="alert">
          {transaction.failure}
        </p>
      )}
    </section>
  );
}
