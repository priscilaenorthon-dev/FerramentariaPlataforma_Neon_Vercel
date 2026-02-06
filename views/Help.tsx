
import React from 'react';

const HelpModule: React.FC<{ title: string, steps: {title: string, desc: string}[], icon: React.ReactNode, color: string }> = ({ title, steps, icon, color }) => (
  <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
    <div className={`p-8 ${color} text-white flex items-center gap-4`}>
      <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
        {icon}
      </div>
      <h3 className="text-2xl font-black">{title}</h3>
    </div>
    <div className="p-8 space-y-6">
      {steps.map((step, i) => (
        <div key={i} className="flex gap-4">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center font-bold text-sm border border-slate-100">
            {i + 1}
          </div>
          <div className="space-y-1">
            <p className="font-bold text-slate-800 leading-tight">{step.title}</p>
            <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const Help: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto space-y-12 animate-fade-in pb-20">
      <div className="text-center space-y-4">
        <div className="inline-block p-4 bg-indigo-50 rounded-3xl text-indigo-600 mb-2">
          <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
        </div>
        <h2 className="text-4xl font-black text-slate-800 tracking-tight">Manual Completo LN</h2>
        <p className="text-slate-500 text-lg max-w-2xl mx-auto font-medium">Guia passo a passo para dominar todas as ferramentas do seu sistema corporativo.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <HelpModule 
          title="Departamentos" 
          color="bg-indigo-600"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5" /></svg>}
          steps={[
            { title: "Criar Setores", desc: "Acesse o menu e use 'Adicionar Setor'. Isso permite organizar colaboradores e bens da empresa por área." },
            { title: "Editar/Excluir", desc: "Passe o mouse sobre um setor para ver as opções de edição ou exclusão." }
          ]}
        />

        <HelpModule 
          title="Colaboradores" 
          color="bg-blue-600"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
          steps={[
            { title: "Cadastro da Equipe", desc: "Registre todos os funcionários informando nome, cargo, matrícula e o departamento correspondente." },
            { title: "Filtros Rápidos", desc: "Use a barra de busca para encontrar qualquer membro da equipe instantaneamente." }
          ]}
        />

        <HelpModule 
          title="Estoque" 
          color="bg-amber-600"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>}
          steps={[
            { title: "Materiais", desc: "Cadastre consumíveis definindo uma quantidade mínima para alerta de reposição." },
            { title: "Entradas/Saídas", desc: "Use as ações rápidas no Painel ou edite o item diretamente para ajustar o saldo atual." }
          ]}
        />

        <HelpModule 
          title="EPIs" 
          color="bg-emerald-600"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>}
          steps={[
            { title: "Catálogo Técnico", desc: "Configure os EPIs com seus respectivos CAs e prazos de validade recomendados." },
            { title: "Ficha de Entrega", desc: "Registre quem recebeu qual EPI. O sistema calcula automaticamente a data de troca." }
          ]}
        />

        <HelpModule 
          title="Patrimônio" 
          color="bg-slate-700"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745V21a2 2 0 002 2h14a2 2 0 002-2v-7.745zM21 8a2 2 0 00-2-2h-5V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2H3a2 2 0 00-2 2v3h20V8z" /></svg>}
          steps={[
            { title: "Ativos Fixos", desc: "Notebooks, cadeiras e veículos devem ser cadastrados com códigos (ex: PAT-001)." },
            { title: "Responsabilidade", desc: "Atribua um responsável e uma localização para cada bem para evitar perdas." }
          ]}
        />

        <HelpModule 
          title="Certificados" 
          color="bg-rose-600"
          icon={<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>}
          steps={[
            { title: "Documentação Legal", desc: "Cadastre treinamentos NR, calibrações de máquinas ou laudos técnicos." },
            { title: "Alertas Visuais", desc: "Documentos vencidos ficam com destaque vermelho. Use a lupa para gerar uma visualização para impressão." }
          ]}
        />
      </div>

      <div className="bg-indigo-600 rounded-[3rem] p-10 text-white relative overflow-hidden shadow-2xl">
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <h3 className="text-3xl font-black italic tracking-tighter uppercase">Tecnologia LN Offline</h3>
            <p className="text-indigo-100 leading-relaxed text-lg">
              Este sistema foi projetado para operar em ambientes críticos. Se a sua conexão cair, <strong>não pare o trabalho.</strong>
            </p>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <div className="mt-1 w-5 h-5 rounded-full bg-indigo-400 flex items-center justify-center text-[10px] font-black">✓</div>
                <span>Os dados são salvos localmente no navegador em tempo real.</span>
              </li>
              <li className="flex items-start gap-3">
                <div className="mt-1 w-5 h-5 rounded-full bg-indigo-400 flex items-center justify-center text-[10px] font-black">✓</div>
                <span>A sincronização com a nuvem ocorre no fundo assim que houver sinal.</span>
              </li>
            </ul>
          </div>
          <div className="bg-white/10 p-8 rounded-[2rem] border border-white/20 backdrop-blur-xl">
             <div className="flex items-center gap-3 mb-4">
                <div className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_15px_rgba(52,211,153,1)]"></div>
                <span className="font-bold text-sm uppercase tracking-widest">Monitor de Status</span>
             </div>
             <p className="text-sm opacity-80">Observe a luz no topo da tela: Verde indica que o sistema está em dia com o servidor.</p>
          </div>
        </div>
        <div className="absolute -right-20 -bottom-20 opacity-10">
          <svg className="w-80 h-80" fill="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
        </div>
      </div>

      <div className="pt-12 border-t border-slate-200 text-center">
        <div className="inline-flex items-center gap-4 px-8 py-4 bg-slate-100 rounded-full text-slate-500 font-bold transition-all hover:bg-white hover:shadow-lg hover:text-indigo-600 group">
          <svg className="w-6 h-6 text-indigo-400 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
          <span className="tracking-tight">Desenvolvido por <strong className="text-slate-800 group-hover:text-indigo-600">Northon e Luciano</strong></span>
          <div className="w-2 h-2 rounded-full bg-indigo-600 opacity-20"></div>
          <span className="text-[10px] uppercase tracking-[0.2em] font-black">LN Sistemas</span>
        </div>
      </div>
    </div>
  );
};
