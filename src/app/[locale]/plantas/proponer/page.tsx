import { PlantProposalForm } from "@/components/plant-proposal-form";

export default function ProposePlantPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <h1 className="font-serif text-3xl font-bold">Proponer una planta</h1>
      <p className="mb-6 mt-2 text-muted-foreground">Las propuestas se revisan antes de aparecer en el catálogo.</p>
      <PlantProposalForm />
    </main>
  );
}
