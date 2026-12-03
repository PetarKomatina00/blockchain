import { ManageCampaignsPage } from "./pages/ManageCampaignsPage";
import { ManageCampaignPage } from "./pages/ManageCampaignPage";
import { Link, Route, Routes } from "react-router";
import { Navbar } from "./components/layout/Navbar";

import { CreateCampaignPage } from "./pages/CreateCampaignPage";
import { HomePage } from "./pages/HomePage";
import { CampaignDetails } from "./pages/CampaignDetails";

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/manage" element={<ManageCampaignsPage />} />
      <Route
        path="/manage/campaigns/:address"
        element={<ManageCampaignPage />}
      />

      <Route path="/campaigns/new" element={<CreateCampaignPage />} />

      <Route path="/campaigns/:address" element={<CampaignDetails />} />

      <Route
        path="*"
        element={
          <>
            <Navbar />
            <main className="container py-5 text-center">
              <h1 className="page-title">Stranica nije pronađena</h1>
              <Link to="/" className="btn btn-primary mt-3">
                Sve kampanje
              </Link>
            </main>
          </>
        }
      />
    </Routes>
  );
}

export default App;
