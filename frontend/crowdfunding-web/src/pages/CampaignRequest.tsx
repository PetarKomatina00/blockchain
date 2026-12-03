import { useCallback, useEffect, useState } from "react";
import {
  formatEther,
  parseEther,
  zeroAddress,
  isAddressEqual,
  type Address,
} from "viem";
import { useReadContract, useReadContracts } from "wagmi";
import {
  campaignContract,
  readEth,
  useCampaignTransaction,
  validCampaignAddress,
} from "../web3/campaigns";

type Props = {
  campaignAddress: Address;
  account?: Address;
  manage: boolean;
  completed: boolean;
  wrongNetwork: boolean;
  balance?: bigint;
  onChanged: () => void;
};

type PaymentRequest = readonly [string, bigint, Address, boolean, bigint];
const pageSize = 10;
const refreshInterval = 5_000;

export function CampaignRequests({
  campaignAddress,
  account,
  manage,
  completed,
  wrongNetwork,
  balance,
  onChanged,
}: Props) {
  const contract = campaignContract(campaignAddress);
  const [page, setPage] = useState(0);
  const count = useReadContract({
    ...contract,
    functionName: "requestCount",
    query: { refetchInterval: refreshInterval },
  });
  const donor = useReadContract({
    ...contract,
    functionName: "donators",
    args: account ? [account] : undefined,
    query: { enabled: !!account && !manage },
  });
  const threshold = useReadContract({
    ...contract,
    functionName: "requiredApprovals",
    query: { refetchInterval: refreshInterval },
  });
  const total = Number(count.data ?? 0n);
  const first = page * pageSize;
  const positions = Array.from(
    { length: Math.max(0, Math.min(total - first, pageSize)) },
    (_, index) => first + index,
  );
  const requests = useReadContracts({
    contracts: positions.flatMap((index) => [
      { ...contract, functionName: "requests", args: [BigInt(index)] },
      { ...contract, functionName: "rejectionCount", args: [BigInt(index)] },
    ]),
    allowFailure: false,
    query: { enabled: positions.length > 0, refetchInterval: refreshInterval },
  });
  const { refetch: refetchRequests } = requests;
  const { refetch: refetchCount } = count;
  const refreshRequests = useCallback(() => {
    void refetchRequests();
    onChanged();
  }, [refetchRequests, onChanged]);
  const refreshCount = useCallback(() => {
    void refetchCount();
  }, [refetchCount]);

  return (
    <section className="app-panel">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h2 className="h5 mb-0">Zahtevi za isplatu</h2>
        {manage && count.isSuccess && (
          <span className="request-count">Ukupno zahteva: {total}</span>
        )}
      </div>
      {total > 0 && (
        <p className="small text-secondary">
          Za isplatu mora da glasa više od polovine svih donatora kampanje.
        </p>
      )}
      {manage && !completed && (
        <RequestForm
          address={campaignAddress}
          disabled={wrongNetwork}
          onCreated={refreshCount}
        />
      )}
      {count.isPending || (positions.length > 0 && requests.isPending) ? (
        <p className="text-secondary mb-0" role="status">
          Učitavanje zahteva…
        </p>
      ) : count.isError || threshold.isError || requests.isError ? (
        <p className="text-danger mb-0">
          Zahtevi nisu dostupni. Za prikaz liste potrebna je aktuelna verzija
          ugovora.
        </p>
      ) : total === 0 ? (
        <p className="text-secondary mb-0">Još nema zahteva za isplatu.</p>
      ) : (
        <div className="d-grid gap-3">
          {positions.map((index, position) => {
            const request = requests.data?.[position * 2] as
              PaymentRequest | undefined;
            const against = requests.data?.[position * 2 + 1] as
              bigint | undefined;
            return (
              request &&
              against !== undefined && (
                <RequestCard
                  key={index}
                  address={campaignAddress}
                  index={index}
                  request={request}
                  against={against}
                  voter={donor.data === true && !manage ? account : undefined}
                  manage={manage}
                  disabled={completed || wrongNetwork}
                  balance={balance}
                  required={threshold.data as bigint | undefined}
                  onChanged={refreshRequests}
                />
              )
            );
          })}
        </div>
      )}
      {total > pageSize && (
        <div className="d-flex align-items-center gap-2 mt-3">
          <button
            className="btn btn-sm btn-outline-dark"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Prethodna
          </button>
          <span className="small">
            Strana {page + 1} od {Math.ceil(total / pageSize)}
          </span>
          <button
            className="btn btn-sm btn-outline-dark"
            disabled={first + pageSize >= total}
            onClick={() => setPage(page + 1)}
          >
            Sledeća
          </button>
        </div>
      )}
    </section>
  );
}

function RequestCard({
  address,
  index,
  request,
  against,
  voter,
  manage,
  disabled,
  balance,
  required,
  onChanged,
}: {
  address: Address;
  index: number;
  request: PaymentRequest;
  against: bigint;
  voter?: Address;
  manage: boolean;
  disabled: boolean;
  balance?: bigint;
  required?: bigint;
  onChanged: () => void;
}) {
  const contract = campaignContract(address);
  const [description, amount, recipient, paid, inFavor] = request;
  const ballot = useReadContract({
    ...contract,
    functionName: "voteOf",
    args: voter ? [BigInt(index), voter] : undefined,
    query: { enabled: !!voter && !paid },
  });
  const { refetch: refetchVote } = ballot;
  const recordedVote = ballot.data as number | undefined;
  const transaction = useCampaignTransaction();
  const confirmed = transaction.confirmed;
  useEffect(() => {
    if (confirmed) {
      if (voter) void refetchVote();
      onChanged();
    }
  }, [confirmed, voter, refetchVote, onChanged]);

  const hasMajority = required !== undefined && inFavor >= required;
  const hasFunds = balance !== undefined && balance >= amount;
  const canPay = hasMajority && hasFunds;

  function castVote(support: boolean) {
    transaction.mutate({
      ...contract,
      functionName: "voteOnRequest",
      args: [BigInt(index), support],
    });
  }

  return (
    <article className="request-card">
      <div className="d-flex justify-content-between align-items-start gap-3">
        <h3 className="h6 text-break">{description}</h3>
        <span className="text-nowrap fw-semibold">
          {formatEther(amount)} ETH
        </span>
      </div>
      <p className="small text-secondary text-break mb-2">
        Primalac {recipient}
      </p>
      <div className="vote-summary">
        <dl className="vote-tallies">
          <div className="vote-yes">
            <dt>Za</dt>
            <dd>{inFavor.toString()}</dd>
          </div>
          <div className="vote-no">
            <dt>Protiv</dt>
            <dd>{against.toString()}</dd>
          </div>
          <div>
            <dt>Potrebno za</dt>
            <dd>{required?.toString() ?? "—"}</dd>
          </div>
        </dl>
        <p className="small fw-semibold mb-0">
          {paid
            ? "Isplaćeno"
            : hasMajority
              ? hasFunds
                ? "Spremno za isplatu"
                : "Većina dostignuta · nedovoljno sredstava"
              : "Čeka se većina"}
        </p>
      </div>
      {!paid &&
        voter &&
        (recordedVote === 1 || recordedVote === 2 || confirmed ? (
          <p className="small fw-semibold mt-3 mb-0" role="status">
            {recordedVote === 1
              ? "Tvoj glas je Za."
              : recordedVote === 2
                ? "Tvoj glas je Protiv."
                : "Glas je zabeležen."}
          </p>
        ) : (
          <div className="vote-actions">
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={disabled || recordedVote !== 0 || transaction.busy}
              onClick={() => castVote(true)}
            >
              Glasaj za
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline-dark"
              disabled={disabled || recordedVote !== 0 || transaction.busy}
              onClick={() => castVote(false)}
            >
              Glasaj protiv
            </button>
            {transaction.busy && (
              <span className="small" role="status">
                Potvrđivanje…
              </span>
            )}
            {ballot.isError && (
              <span className="small text-danger">
                Glas nije moguće učitati.
              </span>
            )}
          </div>
        ))}
      {!paid && manage && (
        <button
          type="button"
          className="btn btn-sm btn-primary mt-3"
          disabled={disabled || !canPay || transaction.busy || confirmed}
          onClick={() =>
            transaction.mutate({
              ...contract,
              functionName: "finalizeRequest",
              args: [BigInt(index)],
            })
          }
        >
          {transaction.busy ? "Potvrđivanje…" : "Izvrši isplatu"}
        </button>
      )}
      {transaction.failure && (
        <p className="text-danger mt-2 mb-0 text-break" role="alert">
          {transaction.failure}
        </p>
      )}
    </article>
  );
}

function RequestForm({
  address,
  disabled,
  onCreated,
}: {
  address: Address;
  disabled: boolean;
  onCreated: () => void;
}) {
  const [error, setError] = useState("");
  const [description, setDescription] = useState("");
  const [value, setValue] = useState("");
  const [recipient, setRecipient] = useState("");
  const transaction = useCampaignTransaction();
  const confirmed = transaction.confirmed;
  useEffect(() => {
    if (confirmed) {
      setDescription("");
      setValue("");
      setRecipient("");
      onCreated();
    }
  }, [confirmed, onCreated]);

  return (
    <form
      className="request-card mb-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled || transaction.busy) return;
        const amount = readEth(value);
        const target = recipient.trim();
        if (
          !description.trim() ||
          !amount ||
          parseEther(amount) <= 0n ||
          !validCampaignAddress(target) ||
          isAddressEqual(target, zeroAddress)
        ) {
          setError("Unesi opis, pozitivan iznos i važeću adresu primaoca.");
          return;
        }
        setError("");
        transaction.mutate({
          ...campaignContract(address),
          functionName: "createRequest",
          args: [description.trim(), parseEther(amount), target],
        });
      }}
    >
      <h3 className="h6">Novi zahtev</h3>
      <label className="form-label" htmlFor="request-description">
        Opis
      </label>
      <input
        className="form-control mb-3"
        id="request-description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        required
      />
      <label className="form-label" htmlFor="request-value">
        Iznos u ETH
      </label>
      <input
        className="form-control mb-3"
        id="request-value"
        inputMode="decimal"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        required
      />
      <label className="form-label" htmlFor="request-recipient">
        Adresa primaoca
      </label>
      <input
        className="form-control mb-3"
        id="request-recipient"
        value={recipient}
        onChange={(event) => setRecipient(event.target.value)}
        required
      />
      <button
        className="btn btn-primary"
        disabled={disabled || transaction.busy}
      >
        {transaction.busy ? "Potvrđivanje…" : "Kreiraj zahtev"}
      </button>
      {(error || transaction.failure) && (
        <p className="text-danger mt-3 mb-0 text-break" role="alert">
          {error || transaction.failure}
        </p>
      )}
      {confirmed && (
        <p className="text-success mt-3 mb-0" role="status">
          Zahtev je kreiran.
        </p>
      )}
    </form>
  );
}
