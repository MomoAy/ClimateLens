export function Loading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex h-40 items-center justify-center rounded-xl bg-gray-50 text-sm text-gray-500">
      {label}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      Could not load data from the API: {message}
    </div>
  );
}

export function Empty({ message }: { message: React.ReactNode }) {
  return (
    <div className="flex h-40 items-center justify-center rounded-xl bg-gray-50 text-sm text-gray-500">
      {message}
    </div>
  );
}
