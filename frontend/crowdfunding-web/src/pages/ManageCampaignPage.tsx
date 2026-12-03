import { useParams } from "react-router";
import { CampaignPage } from "./CampaignDetails";

export function ManageCampaignPage() {
  const { address } = useParams();
  return <CampaignPage key={address} address={address} manage />;
}
