import Field, { type FieldProps } from "./Field"

type Props = Omit<FieldProps, "label" | "type"> & { label?: string }

export default function InputPassword({ label = "Senha", ...props }: Props) {
  return (
    <Field
      label={label}
      type="password"
      name="password"
      autoComplete="current-password"
      placeholder="Sua senha"
      {...props}
    />
  )
}
