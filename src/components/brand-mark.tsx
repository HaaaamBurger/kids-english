/** Stacked blocks: the placeholder mark until the world gets its own characters. */
export const BrandCubes = ({ size = "md" }: { size?: "md" | "lg" }) => {
  const cell = size === "lg" ? "size-7" : "size-4";
  const wide = size === "lg" ? "h-7" : "h-4";
  return (
    <div aria-hidden="true" className="grid w-max grid-cols-2 gap-1">
      <span className={`${cell} rounded-md bg-brand-300`} />
      <span className={`${cell} rounded-md bg-surface-card`} />
      <span className={`col-span-2 ${wide} rounded-md bg-brand-600`} />
    </div>
  );
};
