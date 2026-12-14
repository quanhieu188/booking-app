import type { PublicHost } from "@booking/shared";
import { getInitials } from "@/lib/initials";

export function HostHeader({ host }: { host: PublicHost }) {
  return (
    <div className="space-y-4">
      <div
        aria-hidden="true"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-lg font-semibold text-blue-700"
      >
        {getInitials(host.name)}
      </div>

      <div>
        <p className="text-sm text-gray-600">Book a meeting with</p>
        <h1 className="text-2xl font-semibold">{host.name}</h1>
      </div>

      <dl className="space-y-1 text-sm text-gray-600">
        <div>
          <dt className="sr-only">Meeting length</dt>
          <dd>{host.slotMinutes} min meeting</dd>
        </div>
        <div>
          <dt className="sr-only">Host time zone</dt>
          <dd>{host.timezone.replaceAll("_", " ")}</dd>
        </div>
      </dl>
    </div>
  );
}