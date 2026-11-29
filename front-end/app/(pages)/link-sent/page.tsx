/* eslint-disable @next/next/no-html-link-for-pages */
/* eslint-disable @next/next/no-img-element */
"use client"
import { useState } from "react";
import { Mail } from "lucide-react";


export default function Page(){
    const [ error, setError ] = useState()
    return(
        <div className="flex justify-center items-center h-screen">
        <main className="w-drawer gap-8 flex flex-col ">
            <div className="bg-primary-soft w-14 h-14 rounded-full flex justify-center items-center">
                <Mail className="text-primary"/>
            </div>
          <div>
            <h1 className="text-title size-7 w-full " >Confira seu e-mail</h1>
            <p className="text-text-muted">Se existir uma conta com <span className="text-text">mari****.albuquerque@gmail.com</span>, você vai receber um link em alguns minutos. Ele vale por 1 hora.</p>
          </div>
            
            <button className="ritmo-secondary" type="submit">Enviar link</button>
            <span className="w-full flex justify-center gap-1 text-text-muted text-xs">Não chegou? Olhe a caixa de spam ou promoções.</span>
          <span className="w-full flex justify-center gap-1 text-text-muted text-[14px]">Lembrou a senha? <a href="/" className="text-primary-text underline">Voltar para entrar</a></span>
        </main>
    </div>
    )
}