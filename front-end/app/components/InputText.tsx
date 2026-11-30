import Field, { type FieldProps } from "./Field"

type Props = Omit<FieldProps, "label" | "type"> & { label?: string }

export default function InputText({ label = "Nome", ...props }: Props) {
  return (
    <Field
      label={label}
      type="text"
      name="name"
      autoComplete="name"
      placeholder="Como podemos te chamar?"
      {...props}
    />
  )
}
