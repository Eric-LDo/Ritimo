/* eslint-disable @next/next/no-img-element */
"use client"
type Props = {
    text?:string
}
export default function Logo({text = "ritmo"}:Props){
    return(
        <div className="flex items-center gap-2 size-5 font-semibold w-full">
            <img src="logo.svg" alt="logo" />
            {text}
        </div>
    )
}