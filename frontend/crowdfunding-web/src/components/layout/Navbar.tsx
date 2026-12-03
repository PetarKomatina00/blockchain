import { Link, NavLink, useLocation } from "react-router";
import { WalletButton } from "../WalletButton";

export function Navbar() {
  const { pathname } = useLocation();
  const creating = pathname === "/campaigns/new";
  const viewingCampaign = pathname.startsWith("/campaigns/") && !creating;

  return (
    <nav className="site-nav sticky-top" aria-label="Glavna navigacija">
      <div className="container site-nav-inner">
        <Link className="site-brand" to="/">
          <span className="brand-icon" aria-hidden="true">
            <i className="bi bi-layers-half" />
          </span>
          CrowdFunding
        </Link>
        <div className="site-nav-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive || viewingCampaign ? "active" : ""
            }
          >
            Kampanje
          </NavLink>
          <NavLink
            to="/manage"
            className={({ isActive }) => (isActive || creating ? "active" : "")}
          >
            Moje kampanje
          </NavLink>
        </div>
        <WalletButton />
      </div>
    </nav>
  );
}
