/* eslint-disable @next/next/no-html-link-for-pages */
/* eslint-disable @next/next/no-img-element */
"use client"
import AvisoErro from "@/app/components/AvisoErro";
import InputEmail from "@/app/components/InputEmail";
import InputText from "@/app/components/InputText";
import InputPassword from "@/app/components/InputPassword";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";

export default function Page(){
    const [ error, setError ] = useState()
    return(
        <div className="flex justify-center items-center h-screen">
        <main className="w-drawer gap-8 flex flex-col ">
          <p><a href="/" className="flex gap-2"><ArrowLeft/>Voltar para entrar</a></p>
          <div>
            <h1 className="text-title size-7 w-full" >Esqueceu a senha?</h1>
            <p>Digite o e-mail da sua conta e mandamos um link para criar uma nova.</p>
          </div>
          <form action="" className="flex flex-col gap-4">
            
            {error && <AvisoErro>{error}</AvisoErro>}
            <InputEmail 
              error={error? true: false} 
            />
            <button className="ritmo-primary" type="submit">Enviar link</button>
          </form>
        </main>
    </div>
    )
}


