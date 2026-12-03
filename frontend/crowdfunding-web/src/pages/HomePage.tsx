import { Link } from "react-router";
import communityWorkshop from "../assets/community-workshop.webp";
import { CampaignList } from "../components/CampaignList";
import { Navbar } from "../components/layout/Navbar";

export function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <section className="hero-section" aria-labelledby="hero-title">
          <div className="container hero-layout">
            <div className="hero-copy">
              <p className="section-label">Zajedničko finansiranje</p>
              <h1 id="hero-title">
                Dobre ideje rastu <em>zajedno.</em>
              </h1>
              <p className="hero-description">
                Podrži kampanje donacijom u ETH-u i glasaj o tome kako se
                prikupljena sredstva koriste.
              </p>
              <div className="hero-actions">
                <a href="#kampanje" className="btn btn-primary">
                  Istraži kampanje{" "}
                  <i className="bi bi-arrow-down" aria-hidden="true" />
                </a>
                <Link to="/manage" className="hero-secondary">
                  Pokreni kampanju{" "}
                  <i className="bi bi-arrow-up-right" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <img
              className="hero-media"
              src={communityWorkshop}
              alt=""
              width={1536}
              height={1024}
              fetchPriority="high"
            />
          </div>
        </section>
        <section
          className="container directory-section"
          id="kampanje"
          aria-labelledby="campaign-directory-title"
        >
          <h2 className="directory-title" id="campaign-directory-title">
            Kampanje
          </h2>
          <CampaignList />
        </section>
      </main>
    </>
  );
}
