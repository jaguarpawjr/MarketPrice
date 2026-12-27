import 'react'

declare module 'react' {
  /** Custom properties used by the styles, such as --stall and --i. */
  interface CSSProperties {
    [property: `--${string}`]: string | number | undefined
  }
}
