type Props = {
  error?:boolean;
  placeholder?:string;
  label?:string;
  name?:string;
};

export default function InputText({error, label="Nome", placeholder="Como podemos te chamar?", name="name"}:Props) {
    return(
        <div className="input-label">
            <label htmlFor="text">{label}</label>

            <input
                id={name}
                name={name}
                type="text"
                autoComplete="name"
                placeholder={placeholder}
                className={error? "border-danger" : ""}
                required
            />
        </div>
    )
    
}