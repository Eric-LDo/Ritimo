/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, type FormEvent } from "react";
import { Check, CircleAlert, CircleCheck, Info, Plus } from "lucide-react";
import Logo from "@/app/components/Logo";

type Meta = { id: string; nome: string; alvo: number };
type Registro = { id: string; metaId: string; quando: string };
type Estado = "padrao" | "carregando" | "erro" | "offline" | "vazio" | "zerado" | "uma" | "muitas" | "concluida";

const metasBase: Meta[] = [
  { id: "meditar", nome: "Meditar", alvo: 5 },
  { id: "exercicio", nome: "Praticar exercício", alvo: 4 },
  { id: "ler", nome: "Ler 20 páginas", alvo: 3 },
  { id: "acordar", nome: "Acordar às 6h", alvo: 7 },
  { id: "agua", nome: "Beber 2 litros de água", alvo: 7 },
  { id: "nadar", nome: "Nadar", alvo: 2 },
  { id: "estudar", nome: "Estudar inglês", alvo: 3 },
  { id: "ligar", nome: "Ligar para a vó", alvo: 1 },
];
const extras = ["Caminhar 30 minutos", "Tomar vitaminas", "Escrever no diário", "Arrumar a casa", "Desligar o celular às 22h"];
const quantidades = [3, 2, 1, 4, 5, 1, 2, 1];
const dataDemo = new Date(Date.UTC(2026, 10, 26, 12));
const formatarDia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" });
const formatarHora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

function montarDemo(estado: Estado) {
  const metas = estado === "vazio" ? [] : estado === "uma" ? metasBase.slice(0, 1) : [...metasBase];
  if (estado === "muitas") {
    extras.forEach((nome, i) => metas.push({ id: `extra-${i}`, nome, alvo: [5, 7, 3, 5, 7][i] }));
  }
  const registros = metas.flatMap((meta, i) => {
    const feitos = estado === "zerado" ? 0 : estado === "concluida" ? meta.alvo : estado === "uma" ? 1 : quantidades[i] ?? [2, 4, 1, 1, 3][i - metasBase.length];
    return Array.from({ length: feitos }, (_, j) => ({
      id: `${meta.id}-${j}`,
      metaId: meta.id,
      quando: new Date(Date.UTC(2026, 10, 26 - Math.min(j, 4), 21 - (i * 2) % 15, (40 + i * 7) % 60)).toISOString(),
    }));
  });
  return { metas, registros };
}

function Carregando() {
  return (
    <div role="status" className="grid animate-pulse gap-8 motion-reduce:animate-none md:grid-cols-[2fr_3fr]">
      <span className="sr-only">Carregando sua semana</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-2 rounded-full bg-fill-1" />
        <div className="flex flex-wrap gap-2">
          {[24, 36, 48, 32, 24, 40].map((largura, i) => (
            <div key={i} style={{ width: largura * 4 }} className="h-9 max-w-full rounded-full bg-fill-1" />
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="space-y-4">
        {Array.from({ length: 7 }, (_, i) => <div key={i} className="h-4 rounded-sm bg-fill-1" />)}
      </div>
    </div>
  );
}

type Props = { estadoInicial?: Estado };

export default function Page({ estadoInicial = "padrao" }: Props) {
  const [estado, setEstado] = useState(estadoInicial);
  const [dados, setDados] = useState(() => montarDemo(estadoInicial));
  const [painel, setPainel] = useState<"cadastro" | "gerenciar" | null>(null);
  const { metas, registros } = dados;
  const offline = estado === "offline";
  const total = metas.reduce((soma, meta) => soma + meta.alvo, 0);
  const feitos = registros.length;
  const percentual = total ? Math.round(feitos / total * 100) : 0;
  const concluida = total > 0 && feitos >= total;
  const pronta = estado !== "carregando" && estado !== "erro";
  const podeCadastrar = pronta && !offline && metas.length > 0;

  const contagens = new Map<string, number>();
  for (const { metaId } of registros) contagens.set(metaId, (contagens.get(metaId) ?? 0) + 1);

  const historico = new Map<string, Registro[]>();
  for (const registro of [...registros].sort((a, b) => b.quando.localeCompare(a.quando))) {
    const dia = formatarDia.format(new Date(registro.quando));
    const grupo = historico.get(dia) ?? [];
    grupo.push(registro);
    historico.set(dia, grupo);
  }

  function marcar(meta: Meta) {
    if (offline) return;
    const id = crypto.randomUUID();
    const quando = new Date(dataDemo);
    const agora = new Date();
    quando.setUTCHours(agora.getHours(), agora.getMinutes(), agora.getSeconds());
    setDados((atual) => {
      if (atual.registros.filter((item) => item.metaId === meta.id).length >= meta.alvo) return atual;
      return { ...atual, registros: [...atual.registros, { id, metaId: meta.id, quando: quando.toISOString() }] };
    });
  }

  function desfazer(id: string) {
    if (offline) return;
    setDados((atual) => ({ ...atual, registros: atual.registros.filter((item) => item.id !== id) }));
  }

  function cadastrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (offline) return;
    const form = new FormData(evento.currentTarget);
    const nome = String(form.get("nome") ?? "").trim();
    const alvo = Number(form.get("alvo"));
    if (!nome || !Number.isInteger(alvo) || alvo < 1 || alvo > 99) return;
    const id = crypto.randomUUID();
    setDados((atual) => ({ ...atual, metas: [...atual.metas, { id, nome, alvo }] }));
    setPainel(null);
  }

  function tentarNovamente() {
    setDados(montarDemo("padrao"));
    setEstado("padrao");
  }

  const botaoCadastro = (primeira = false) => (
    <button type="button" className="ritmo-primary inline-flex items-center justify-center gap-2" onClick={() => setPainel("cadastro")}>
      <Plus className="ritmo-icon" aria-hidden="true" />
      {primeira ? "Cadastrar primeira meta" : "Cadastrar meta"}
    </button>
  );

  return (
    <main className="mx-auto w-full max-w-270 px-5 pb-28 pt-6 md:pb-10 md:pt-10">
      <header className="mb-8 flex items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-title">
          {pronta && metas.length === 0 ? (
            <img src="/ritmo-semana/logo.svg" alt="Ritmo" className="h-7 w-auto" />
          ) : (
            <Logo text="22 a 28 de novembro" />
          )}
        </h1>
        <div className="flex items-center gap-3">
          {podeCadastrar && <div className="hidden md:block">{botaoCadastro()}</div>}
          <span aria-label="Perfil de MA" className="grid size-9 shrink-0 place-items-center rounded-full bg-fill-2 text-small">MA</span>
        </div>
      </header>

      {estado === "carregando" ? <Carregando /> : estado === "erro" ? (
        <section role="alert" className="mx-auto max-w-ritmo space-y-4 py-12 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-danger-bg text-danger"><CircleAlert aria-hidden="true" /></span>
          <h2 className="text-title">Não deu pra carregar sua semana</h2>
          <p className="text-text-muted">Pode ser a conexão ou um problema temporário. Suas metas estão salvas.</p>
          <button className="ritmo-secondary" type="button" onClick={tentarNovamente}>Tentar de novo</button>
        </section>
      ) : metas.length === 0 ? (
        <section className="mx-auto flex max-w-ritmo flex-col items-center gap-6 pt-12 text-center">
          <img src="/ritmo-semana/semana-vazia.svg" alt="" className="size-50 max-w-full object-contain" />
          <div className="space-y-2">
            <h2 className="text-title">Sua semana começa aqui</h2>
            <p className="text-body text-text-muted">Cadastre uma atividade que te faz bem e quantas vezes por semana você quer fazer.</p>
          </div>
          {botaoCadastro(true)}
        </section>
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(0,400px)_minmax(0,1fr)] md:gap-12 xl:gap-16">
          <section aria-label="Progresso e metas" className="space-y-6">
            {offline && (
              <div role="status" className="flex items-start gap-2 rounded-md bg-fill-1 p-4 text-small">
                <Info className="ritmo-icon" aria-hidden="true" />
                <p>Você está sem conexão. Mostrando os dados salvos. Dá pra marcar metas de novo quando a conexão voltar.</p>
              </div>
            )}
            <div className="space-y-3 border-b border-divider pb-6">
              <div role="progressbar" aria-label="Progresso semanal" aria-valuemin={0} aria-valuemax={total} aria-valuenow={feitos} className="h-2 overflow-hidden rounded-full bg-fill-1">
                <div className="h-full rounded-full bg-primary transition-[width] duration-fast" style={{ width: `${percentual}%` }} />
              </div>
              <div className="flex justify-between gap-2 text-caption text-text-muted">
                <p>Você completou {feitos} de {total} vezes nesta semana.</p>
                <span className="shrink-0 text-text">{percentual}%</span>
              </div>
            </div>
            {concluida && (
              <div role="status" className="flex items-start gap-3 rounded-md bg-primary-soft p-4">
                <CircleCheck className="ritmo-icon text-primary-text" aria-hidden="true" />
                <div><h2 className="text-small-strong">Semana fechada</h2><p className="mt-1 text-small text-text-muted">Você completou todas as metas desta semana.</p></div>
              </div>
            )}
            <ul className="flex flex-wrap gap-2" aria-label="Metas da semana">
              {metas.map((meta) => {
                const quantidade = contagens.get(meta.id) ?? 0;
                const completa = quantidade >= meta.alvo;
                const Icone = quantidade > 0 ? Check : Plus;
                return (
                  <li key={meta.id} className="min-w-0 max-w-full">
                    <button type="button" disabled={offline || completa} onClick={() => marcar(meta)} className={`inline-flex min-h-9 max-w-full items-center gap-2 rounded-full border px-3 text-caption ${completa ? "border-transparent bg-fill-1 text-text-muted" : "border-border text-text enabled:hover:border-border-hover disabled:text-text-disabled"}`}>
                      <Icone className={`ritmo-icon ${completa ? "text-primary-text" : ""}`} aria-hidden="true" />
                      <span className="truncate">{meta.nome}</span>
                      <span className={`shrink-0 ${completa ? "text-primary-text" : "text-text-muted"}`}>{quantidade}/{meta.alvo}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="text-small text-text-muted underline underline-offset-2 hover:text-text" onClick={() => setPainel("gerenciar")}>Gerenciar metas</button>
          </section>

          <section className="min-w-0 border-t border-divider pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-12 xl:pl-16">
            <h2 className="mb-6 text-title">Sua semana</h2>
            {historico.size === 0 ? (
              <p className="text-body text-text-muted">Você ainda não completou nenhuma atividade nesta semana. Quando fizer uma, toque no botão da meta aqui em cima.</p>
            ) : (
              <div className="space-y-6">
                {[...historico].map(([dia, itens]) => (
                  <div key={dia}>
                    <h3 className="mb-3 text-body-strong">
                      {dia === formatarDia.format(dataDemo) ? "Hoje" : new Date(itens[0].quando).toLocaleDateString("pt-BR", { weekday: "long", timeZone: "UTC" })}
                      <span className="ml-2 text-caption text-text-muted">({dia})</span>
                    </h3>
                    <ul className="space-y-3">
                      {itens.map(({ id, metaId, quando }) => {
                        const meta = metas.find((item) => item.id === metaId);
                        return (
                          <li key={id} className="flex items-start gap-2 text-small">
                            <CircleCheck className="ritmo-icon mt-0.5 text-primary-text" aria-hidden="true" />
                            <p className="min-w-0 flex-1 wrap-break-word">
                              <span className="hidden text-text-muted md:inline">Você completou </span>{meta?.nome}
                              <span className="ml-2 whitespace-nowrap text-caption text-text-muted">{formatarHora.format(new Date(quando))}</span>
                            </p>
                            {!offline && <button type="button" className="shrink-0 text-caption text-text-muted underline hover:text-text" aria-label={`Desfazer registro de ${meta?.nome}`} onClick={() => desfazer(id)}>Desfazer</button>}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {podeCadastrar && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-divider bg-bg px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden">
          <div className="flex [&>button]:w-full">{botaoCadastro()}</div>
        </div>
      )}

      {painel && (
        <section aria-label={painel === "cadastro" ? "Cadastrar meta" : "Gerenciar metas"} className="fixed z-20 inset-x-0 bottom-0 max-h-[80dvh] overflow-y-auto rounded-t-xl border border-border bg-surface p-5 shadow-strong md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-full md:max-w-drawer md:rounded-none md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-title">{painel === "cadastro" ? "Cadastrar meta" : "Gerenciar metas"}</h2>
            <button type="button" className="ritmo-ghost" onClick={() => setPainel(null)}>Fechar</button>
          </div>
          {painel === "cadastro" ? (
            <form onSubmit={cadastrar} className="space-y-4">
              <label className="flex flex-col gap-2 text-small-strong">Nome da atividade
                <input name="nome" required maxLength={100} placeholder="Ex.: Meditar" className="ritmo-outlined min-h-10 w-full px-3 py-2 text-body" />
              </label>
              <label className="flex flex-col gap-2 text-small-strong">Vezes por semana
                <input name="alvo" type="number" min={1} max={99} required defaultValue={3} className="ritmo-outlined min-h-10 w-full px-3 py-2 text-body" />
              </label>
              <button className="ritmo-primary" type="submit">Salvar meta</button>
            </form>
          ) : (
            <div className="space-y-4">
              <ul className="divide-y divide-divider">
                {metas.map((meta) => <li key={meta.id} className="flex justify-between gap-3 py-3 text-small"><span>{meta.nome}</span><span className="shrink-0 text-text-muted">{meta.alvo}× por semana</span></li>)}
              </ul>
              {!offline && botaoCadastro()}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
