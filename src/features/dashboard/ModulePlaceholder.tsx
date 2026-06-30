interface ModulePlaceholderProps {
  title: string
  description: string
}

export function ModulePlaceholder({ title, description }: ModulePlaceholderProps) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-gray-light)] bg-[var(--color-white)] p-8 shadow-[var(--shadow-soft)]">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[var(--color-gold-dark)]">Módulo</p>
      <h1 className="mt-2 text-3xl font-semibold text-[var(--color-burgundy-dark)]">{title}</h1>
      <p className="mt-3 max-w-2xl text-sm text-[var(--color-gray-medium)]">{description}</p>
    </div>
  )
}
