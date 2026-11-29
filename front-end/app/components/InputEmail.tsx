type Props ={
    error?:boolean
}

export default function InputEmail({error}:Props) {
    return(
        <div className="input-label">
            <label htmlFor="email">E-mail</label>

            <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="voce@exemplo.com"
                className={error? "border-danger" : ""}
                required
            />
        </div>
    )
    
}