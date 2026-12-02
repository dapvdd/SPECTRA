import { useScenarioRatings } from "../../hooks/useScenarioRatings";
import { ScenarioRatings } from "../ScenarioRatings.jsx";
export function ScenarioRatingsSection({ hardwareId }) {
  const { data, loading, error } = useScenarioRatings(hardwareId);

  if (loading || error || !data) {
    return null;
  }

  return <ScenarioRatings payload={data} />;
}
