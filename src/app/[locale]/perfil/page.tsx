import { ProfileSettings } from "@/components/profile-settings";

export default function ProfilePage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 pb-28 sm:px-6 lg:pb-12">
      <section className="rounded-3xl border border-border bg-card p-6 shadow-lg sm:p-8">
        <h1 className="font-serif text-3xl font-bold">Mi perfil</h1>
        <p className="mt-2 text-muted-foreground">Edita tu identidad y las preferencias de cultivo.</p>
        <div className="mt-6"><ProfileSettings /></div>
      </section>
    </main>
  );
}
