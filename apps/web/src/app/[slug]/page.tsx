import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { HostHeader } from "@/components/host-header";
import { getPublicHost } from "@/lib/public-api";
import { BookingSection } from "@/components/booking-section";

type Props = { params: Promise<{ slug: string }> };

// generateMetadata và trang cùng cần host; cache() làm cả hai chỉ gọi API một lần cho mỗi lượt xem
const loadHost = cache(getPublicHost);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadHost(slug);
  if (!data) return { title: "Page not found" };

  return {
    title: `Book a meeting with ${data.host.name}`,
    description: `Pick a time that works for you. Meetings are ${data.host.slotMinutes} minutes.`,
  };
}

export default async function PublicBookingPage({ params }: Props) {
  const { slug } = await params;
  const data = await loadHost(slug);
  if (!data) notFound();

  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-6">
      <div className="grid gap-6 rounded-lg border p-6 sm:grid-cols-[240px_1fr] sm:gap-8">
        <HostHeader host={data.host} />

        <section aria-labelledby="pick-a-date" className="sm:border-l sm:pl-8">
          <h2 id="pick-a-date" className="text-lg font-semibold">
            Select a date
          </h2>
          <BookingSection />
        </section>
      </div>
    </main>
  );
}