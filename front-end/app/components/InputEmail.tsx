import Field, { type FieldProps } from "./Field"

type Props = Omit<FieldProps, "label" | "type"> & { label?: string }

export default function InputEmail({ label = "E-mail", ...props }: Props) {
  return (
    <Field
      label={label}
      type="email"
      name="email"
      autoComplete="email"
      inputMode="email"
      placeholder="voce@email.com"
      {...props}
    />
  )
}
