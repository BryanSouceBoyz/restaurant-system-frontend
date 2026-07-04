import { ImageIcon } from 'lucide-react'
import type { MenuItem } from '../types/menu-types'

interface MenuItemImageProps {
  item: Pick<MenuItem, 'name' | 'imageUrl'>
  className?: string
}

export function MenuItemImage({ item, className = 'h-12 w-12' }: MenuItemImageProps) {
  return (
    <div className={`flex flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[rgba(122,15,46,0.08)] text-[var(--color-burgundy)] ${className}`}>
      {item.imageUrl ? (
        <img src={item.imageUrl} alt={`Imagen de ${item.name}`} className="h-full w-full object-cover" />
      ) : (
        <ImageIcon size={20} aria-hidden="true" />
      )}
    </div>
  )
}
