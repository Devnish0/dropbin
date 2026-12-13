import { getDropByCode } from "@/lib/drops";
import Link from "next/link";
import { ArrowLeft, Flame } from "lucide-react";
import { DropViewer } from "@/components/DropViewer";
import { ViewTracker } from "@/components/ViewTracker";

interface PageProps {
  params: Promise<{ code: string }>;
}

export default async function DropViewerPage({ params }: PageProps) {
  const { code } = await params;
  const drop = await getDropByCode(code);

  if (!drop) {
    return (
      <main className="max-w-2xl mx-auto w-full px-6 py-20 flex flex-col items-center justify-center text-center">
        <div className="p-4 rounded-2xl bg-danger/10 text-danger mb-4">
          <Flame className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-serif font-bold text-primary">
          Drop Not Found or Expired
        </h1>
        <p className="mt-2 text-sm text-secondary max-w-md">
          This drop may have reached its view limit, passed its expiration time,
          or the code is incorrect.
        </p>

        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs tracking-wider uppercase hover:bg-surface transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Create New Drop</span>
        </Link>
      </main>
    );
  }

  return (
    <>
      <ViewTracker code={drop.code} />
      <DropViewer drop={drop} />
    </>
  );
}
