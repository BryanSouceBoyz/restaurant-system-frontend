import { useState } from 'react'
import type { User } from '../types/user-types'
import { getUserInitials } from '../utils/user-utils'

interface UserAvatarProps {
  user: Pick<User, 'firstName' | 'lastName' | 'photoUrl'>
  className?: string
  textClassName?: string
}

export function UserAvatar({
  user,
  className = 'h-10 w-10',
  textClassName = 'text-sm',
}: UserAvatarProps) {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string>()
  const stablePhotoUrl = user.photoUrl?.startsWith('blob:') ? undefined : user.photoUrl
  const shouldShowPhoto = Boolean(stablePhotoUrl && failedPhotoUrl !== stablePhotoUrl)

  return (
    <div className={`flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-burgundy)] font-semibold text-[var(--color-white)] ${className} ${textClassName}`}>
      {shouldShowPhoto ? (
        <img
          src={stablePhotoUrl}
          alt=""
          className="h-full w-full rounded-full object-cover"
          onError={() => setFailedPhotoUrl(stablePhotoUrl)}
        />
      ) : (
        getUserInitials(user)
      )}
    </div>
  )
}
