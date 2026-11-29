/* eslint-disable @next/next/no-html-link-for-pages */
/* eslint-disable @next/next/no-img-element */
"use client"
import { useState } from "react";
import { CircleAlert, Mail } from "lucide-react";


export default function Page(){
    const [ error, setError ] = useState()
    return(
        <div className="flex justify-center items-center h-screen">
        <main className="w-drawer gap-8 flex flex-col ">
            <div className="bg-danger-bg w-14 h-14 rounded-full flex justify-center items-center">
                <CircleAlert className="text-danger"/>
            </div>
            <div>
                <h1 className="text-title size-7 w-full " >Esse link expirou</h1>
                <p className="text-text-muted">Links de troca de senha valem por 1 hora. Peça um novo e use o mais recente que chegar.</p>
            </div>
            
            <button className="ritmo-primary" type="submit">Pedir novo link</button>
            <span className="w-full flex justify-center gap-1 text-text-muted text-[14px]">Ou <a href="/" className="text-primary-text underline">Voltar para entrar</a></span>
        </main>
    </div>
    )
}