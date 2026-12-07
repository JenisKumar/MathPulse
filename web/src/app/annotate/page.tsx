import { PageTitle } from "@/components/ui";
import tasks from "@/data/review_tasks.json";
import { AnnotateView, type Tasks } from "./AnnotateView";

export const metadata = { title: "Hand check · MathPulse" };

export default function AnnotatePage() {
  return (
    <div className="space-y-6">
      <PageTitle title="Hand check: gold labels and people">
        The blind gold sample from the design (§9): 25 voices for sentiment and 15 for claim tags, plus the people list
        for human verification (principle P1). The model&apos;s labels are hidden. Two team members who did not write
        the prompt label independently, download their CSV, and run{" "}
        <code className="rounded bg-muted px-1">python -m src.import_review &lt;file.csv&gt;</code>. Work is saved in
        this browser as you go.
      </PageTitle>
      <AnnotateView tasks={tasks as Tasks} />
    </div>
  );
}
