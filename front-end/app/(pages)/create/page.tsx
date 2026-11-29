/* eslint-disable @next/next/no-img-element */
"use client"
import AvisoErro from "@/app/components/AvisoErro";
import InputEmail from "@/app/components/InputEmail";
import InputText from "@/app/components/InputText";
import InputPassword from "@/app/components/InputPassword";
import { useState } from "react";
import Logo from "@/app/components/Logo";

export default function Page(){
    const [ error, setError ] = useState()
    return(
        <div className="flex justify-center items-center h-screen">
        <main className="w-drawer gap-8 flex flex-col ">
          <Logo />
          <div>
            <h1 className="text-title" >Criar conta</h1>
            <p>Leva menos de um minuto. Depois é só cadastrar a primeira meta.</p>
          </div>
          <form action="" className="flex flex-col gap-4">
            <button className="ritmo-outlined  w-full" type="button">
              <img src="google.svg" alt="icone da google" />
              Continuar com Google
            </button>
            {error && <AvisoErro>{error}</AvisoErro>}
            <div className="my-4 flex items-center gap-3">
              <span aria-hidden="true" className="h-px flex-1 bg-divider" />
              <span className="whitespace-nowrap text-small text-muted">
                ou com e-mail
              </span>
              <span aria-hidden="true" className="h-px flex-1 bg-divider" />
            </div>
            <InputText/>
            <InputEmail 
              error={error? true: false} 
            />
            <InputPassword
              error={error? true: false}
            />
            <div className="w-full flex justify-end"><a
                  href="#"
                  className="text-small-strong text-text-muted hover:text-primary-text underline"
            >
              Esqueci minha senha
            </a></div>
            <button className="ritmo-primary" type="submit">Criar conta</button>
          </form>
          <span className="w-full flex justify-center gap-1">Já tem conta? <a href="" className="text-primary-text underline">Entrar</a></span>
        </main>
    </div>
    )
}


