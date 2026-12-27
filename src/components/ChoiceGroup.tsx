import type { ReactNode } from 'react'

export interface Choice<T extends string> {
  value: T
  label: ReactNode
  detail?: string
}

interface Props<T extends string> {
  legend: string
  name: string
  choices: Choice<T>[]
  value: T | ''
  onChange: (value: T) => void
  hideLegend?: boolean
  error?: string
}

/** Native radio buttons drawn as a row of choices, so keyboard and screen readers work as usual. */
export function ChoiceGroup<T extends string>(props: Props<T>) {
  const { legend, name, choices, value, onChange, hideLegend, error } = props
  const errorId = `${name}-error`
  return (
    <fieldset className="min-w-0" aria-describedby={error ? errorId : undefined}>
      <legend className={hideLegend ? 'sr-only' : 'mb-1.5 font-semibold'}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 sm:px-3.5 leading-tight transition duration-200 active:scale-[0.96] bg-white has-checked:border-board has-checked:bg-board has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-board hover:not-has-checked:bg-wash ${error ? 'border-danger' : 'border-control'}`}
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={choice.value === value}
              onChange={() => onChange(choice.value)}
              className="sr-only"
            />
            <span>
              <span className="flex items-center gap-1.5 font-semibold sm:gap-2">{choice.label}</span>
              {choice.detail && <span className="block text-sm opacity-85">{choice.detail}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </fieldset>
  )
}

export const FieldError = ({ id, children }: { id: string; children: ReactNode }) => (
  <p id={id} className="rise mt-1.5 text-sm font-semibold text-danger">
    {children}
  </p>
)
