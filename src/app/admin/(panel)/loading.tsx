export default function AdminPageLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Chargement">
      <div className="h-10 w-64 bg-beige" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse bg-beige motion-reduce:animate-none" />
        ))}
      </div>
      <div className="h-64 animate-pulse bg-beige motion-reduce:animate-none" />
    </div>
  );
}
