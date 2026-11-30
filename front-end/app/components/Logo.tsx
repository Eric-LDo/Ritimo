/* eslint-disable @next/next/no-img-element */
"use client"
type Props = {
    text?:string
}
export default function Logo({text = "ritmo"}:Props){
    return(
        <div className="flex w-full items-center gap-2 text-title">
            <img src="/logo.svg" alt="" className="size-7" />
            {text}
        </div>
    )
}