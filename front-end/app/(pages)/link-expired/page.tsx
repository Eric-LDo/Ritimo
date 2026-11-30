import Link from "next/link"
import { CircleAlert } from "lucide-react"
import IconBadge from "@/app/components/IconBadge"
import { AuthFooter, AuthHeader, AuthLayout, FooterLink } from "@/app/components/AuthLayout"

export default function Page() {
  return (
    <AuthLayout>
      <IconBadge icon={CircleAlert} tone="danger" />
      <AuthHeader
        title="Esse link expirou"
        description="Links de troca de senha valem por 1 hora. Peça um novo e use o mais recente que chegar."
      />
      <Link href="/forget" className="ritmo-primary">
        Pedir novo link
      </Link>
      <AuthFooter>
        Ou <FooterLink href="/">voltar para entrar</FooterLink>
      </AuthFooter>
    </AuthLayout>
  )
}
