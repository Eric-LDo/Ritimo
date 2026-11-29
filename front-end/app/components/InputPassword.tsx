"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordProps = {
  error?:boolean;
  placeholder?:string;
  label?:string
};




const InputPassword = ({ error, label="Senha", placeholder="Sua senha"}: PasswordProps) => {
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? EyeOff : Eye;

  return (
    <div className="input-label">
      <label htmlFor="senha" className="">
        {label}
      </label>

      <div className="relative">
        <input
          id="senha"
          name="senha"
          type={visivel ? "text" : "password"}
          placeholder={placeholder}
          className={error? "border-danger" : ""}
          required
        />

        <button
          type="button"
          aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
          aria-controls="senha"
          onClick={() => setVisivel((valor) => !valor)}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted hover:text-text"
        >
          <Icone className="ritmo-icon-button" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default InputPassword