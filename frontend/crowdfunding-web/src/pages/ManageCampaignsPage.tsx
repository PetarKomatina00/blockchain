import { Link } from "react-router";
import { useConnection } from "wagmi";
import { Navbar } from "../components/layout/Navbar";
import { CampaignList } from "../components/CampaignList";

export function ManageCampaignsPage() {
  const { address } = useConnection();

  return (
    <>
      <Navbar />
      <main className="container directory-section">
        <header className="management-heading">
          <div>
            <p className="section-label">Upravljanje</p>
            <h1 className="page-title mb-2">Moje kampanje</h1>
            <p className="mb-0">
              Prati sredstva, kreiraj zahteve i izvrši odobrene isplate.
            </p>
          </div>
          {address && (
            <Link to="/campaigns/new" className="btn btn-primary">
              <i className="bi bi-plus-lg" aria-hidden="true" />
              Kreiraj kampanju
            </Link>
          )}
        </header>
        {address ? (
          <CampaignList manager={address} />
        ) : (
          <div className="app-panel directory-empty">
            <span className="empty-icon" aria-hidden="true">
              <i className="bi bi-wallet2" />
            </span>
            <h2 className="h5">Poveži novčanik</h2>
            <p className="mb-0 text-secondary">
              Kampanje se prikazuju za adresu povezanu u navigaciji.
            </p>
          </div>
        )}
      </main>
    </>
  );
}
