import { Skeleton } from "@/components/ui/skeleton";

/**
 * Shown while a settings sub-page loads (and, in dev, while Next compiles the
 * route on first navigation). Keeps the sidebar in place and renders a
 * skeleton in the content area so page switches feel instant.
 */
export default function SettingsLoading() {
  return (
    <div className="space-y-6">
      {/* Page header: icon badge + title + subtitle */}
      <div className="flex items-center gap-3 border-b pb-4">
        <Skeleton className="size-11 rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
      </div>

      {/* A couple of card placeholders */}
      {[0, 1].map((i) => (
        <div key={i} className="rounded-xl border p-5">
          <div className="mb-4 flex items-center gap-3">
            <Skeleton className="size-10 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3.5 w-64" />
            </div>
          </div>
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
