import type { Metadata } from "next";
import { ScenarioView } from "@/components/ScenarioView";

export const metadata: Metadata = {
  title: "Scenarios · Aurynix Tempo",
  description: "Support tickets, moderation, lead qualification and agent tool choice: System 1 vs System 2.",
};

export default function ScenariosPage() {
  return <ScenarioView id="support" />;
}
