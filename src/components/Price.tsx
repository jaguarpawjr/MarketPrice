import { formatMinor } from '../lib/format'
import { useRollingNumber } from '../lib/useRollingNumber'

/** A price in display lettering, which rolls when the amount changes. */
export const Price = ({ minor, className = '', testId }: { minor: number; className?: string; testId?: string }) => (
  <span className={`display figures whitespace-nowrap ${className}`} data-testid={testId}>
    {formatMinor(useRollingNumber(minor))}
  </span>
)
