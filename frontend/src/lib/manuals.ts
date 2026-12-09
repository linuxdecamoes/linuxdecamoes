export type Accent = "sage" | "coral" | "amber" | "terracotta" | "iris"

export interface ManualTopic {
  slug: string
  title: string
  objective?: string
}

export type ManualLevel = "essentials" | "lpic1"

export interface Manual {
  code: string
  title: string
  description: string
  accent: Accent
  level: ManualLevel
  topics: ManualTopic[]
  objectiveTitles?: Record<string, string>
}

export const accentClasses: Record<
  Accent,
  { badge: string; soft: string; strong: string; dot: string }
> = {
  // Texto usa as variantes *-text (D8): os acentos brutos falham AA como
  // texto sobre card/soft; dots e fundos soft mantêm o acento bruto (graphics).
  sage: {
    badge: "bg-sage-soft text-sage-text",
    soft: "bg-sage-soft",
    strong: "text-sage-text",
    dot: "bg-sage",
  },
  coral: {
    badge: "bg-coral-soft text-coral-text",
    soft: "bg-coral-soft",
    strong: "text-coral-text",
    dot: "bg-coral",
  },
  amber: {
    badge: "bg-amber-soft text-amber-text",
    soft: "bg-amber-soft",
    strong: "text-amber-text",
    dot: "bg-amber",
  },
  terracotta: {
    badge: "bg-peach text-terracotta",
    soft: "bg-peach",
    strong: "text-terracotta",
    dot: "bg-terracotta",
  },
  iris: {
    badge: "bg-iris-soft text-iris-text",
    soft: "bg-iris-soft",
    strong: "text-iris-text",
    dot: "bg-iris",
  },
}

export const manuals: Manual[] = [
  {
    code: "010",
    title: "Linux Essentials",
    description: "Fundamentos do Linux: ficheiros, permissões, processos e shell básico.",
    accent: "sage",
    level: "essentials",
    objectiveTitles: {
      "011": "Comunidade Linux e Carreira em Open Source",
      "012": "Navegando num Sistema Linux",
      "013": "O Poder da Linha de Comando",
      "014": "O Sistema Operativo Linux",
      "015": "Seguranca e Permissoes de Ficheiros",
    },
    topics: [
      { slug: "a-evolucao-do-linux-e-sistemas-operacionais-populares", title: "A evolução do Linux e sistemas operacionais populares", objective: "011" },
      { slug: "principais-aplicacoes-open-source", title: "Principais Aplicações Open Source", objective: "011" },
      { slug: "entendendo-o-software-open-source-e-suas-licencas", title: "Entendendo o Software Open Source e suas Licenças", objective: "011" },
      { slug: "habilidades-ict-e-trabalhando-no-linux", title: "Habilidades ICT e trabalhando no Linux", objective: "011" },
      { slug: "o-basico-sobre-a-linha-de-comando", title: "O básico sobre a linha de comando", objective: "012" },
      { slug: "usando-a-linha-de-comando-para-conseguir-ajuda", title: "Usando a linha de comando para conseguir ajuda", objective: "012" },
      { slug: "usando-diretorios-e-listando-arquivos", title: "Usando diretórios e listando arquivos", objective: "012" },
      { slug: "criando-movendo-e-deletando-arquivos", title: "Criando, Movendo e Deletando Arquivos", objective: "012" },
      { slug: "empacotando-arquivos-na-linha-de-comando", title: "Empacotando arquivos na linha de comando", objective: "013" },
      { slug: "pesquisando-e-extraindo-dados-de-arquivos", title: "Pesquisando e extraindo dados de arquivos", objective: "013" },
      { slug: "transformando-comandos-em-scripts", title: "Transformando comandos em Scripts", objective: "013" },
      { slug: "escolhendo-um-sistema-operacional", title: "Escolhendo um Sistema Operacional", objective: "014" },
      { slug: "entendendo-o-hardware-do-computador", title: "Entendendo o Hardware do Computador", objective: "014" },
      { slug: "onde-os-dados-sao-armazenados", title: "Onde os dados são armazenados", objective: "014" },
      { slug: "seu-computador-na-rede", title: "Seu Computador na Rede", objective: "014" },
      { slug: "seguranca-basica-e-identificacao-de-tipos-de-usuarios", title: "Segurança Básica e Identificação de Tipos de Utilizadores", objective: "015" },
      { slug: "criando-usuarios-e-grupos", title: "Criando Utilizadores e Grupos", objective: "015" },
      { slug: "gerenciando-permissoes-e-donos-de-arquivos", title: "Gerenciando permissões e donos de ficheiros", objective: "015" },
      { slug: "diretorios-e-arquivos-especiais", title: "Diretórios e ficheiros especiais", objective: "015" },
    ],
  },
  {
    code: "020",
    title: "Security Essentials",
    description: "Conceitos de segurança: autenticação, permissões, criptografia e boas práticas.",
    accent: "coral",
    level: "essentials",
    topics: [
      { slug: "021-1-objetivos-funcoes-e-atores", title: "021.1 — Objetivos, Funções e Atores" },
      { slug: "021-2-avaliacao-e-gestao-de-riscos", title: "021.2 — Avaliação e Gestão de Riscos" },
      { slug: "021-3-comportamento-etico", title: "021.3 — Comportamento Ético" },
      { slug: "022-1-criptografia-e-pki", title: "022.1 — Criptografia e Infraestrutura de Chaves Públicas (PKI)" },
      { slug: "022-2-criptografia-na-web", title: "022.2 — Criptografia na Web" },
      { slug: "022-3-criptografia-de-email", title: "022.3 — Criptografia de Email" },
      { slug: "022-4-criptografia-de-armazenamento", title: "022.4 — Criptografia de Armazenamento" },
      { slug: "023-1-seguranca-de-hardware", title: "023.1 — Segurança de Hardware" },
      { slug: "023-2-seguranca-de-aplicativos", title: "023.2 — Segurança de Aplicativos" },
      { slug: "023-3-malware", title: "023.3 — Malware" },
      { slug: "023-4-disponibilidade-de-dados", title: "023.4 — Disponibilidade de Dados" },
      { slug: "024-1-redes-servicos-de-rede-e-internet", title: "024.1 — Redes, Serviços de Rede e Internet" },
      { slug: "024-2-seguranca-de-rede-e-internet", title: "024.2 — Segurança de Rede e Internet" },
      { slug: "024-3-criptografia-e-anonimato-na-rede", title: "024.3 — Criptografia e Anonimato na Rede" },
      { slug: "025-1-identidade-e-autenticacao", title: "025.1 — Identidade e Autenticação" },
      { slug: "025-2-confidencialidade-da-informacao", title: "025.2 — Confidencialidade da Informação e Comunicação Segura" },
      { slug: "025-3-protecao-da-privacidade", title: "025.3 — Proteção da Privacidade" },
    ],
  },
  {
    code: "030",
    title: "Web Development Essentials",
    description: "Desenvolvimento web: HTML, CSS, JavaScript, Node.js e SQL.",
    accent: "amber",
    level: "essentials",
    objectiveTitles: {
      "032": "HTML",
      "033": "CSS",
    },
    topics: [
      { slug: "031-1-nocoes-basicas-de-desenvolvimento-de-software", title: "T01 — 031.1 Noções básicas de desenvolvimento de software" },
      { slug: "031-2-arquitetura-de-aplicativos-web", title: "T02 — 031.2 Arquitetura de aplicativos web" },
      { slug: "031-3-nocoes-basicas-de-http", title: "T03 — 031.3 Noções básicas de HTTP" },
      { slug: "a-anatomia-do-documento-html", title: "T04 — A anatomia do documento HTML", objective: "032" },
      { slug: "a-semantica-do-html-e-a-hierarquia-de-documentos", title: "T05 — A semântica do HTML e a hierarquia de documentos", objective: "032" },
      { slug: "referencias-e-recursos-incorporados-do-html", title: "T06 — Referências e recursos incorporados do HTML", objective: "032" },
      { slug: "formularios-html", title: "T07 — Formulários HTML", objective: "032" },
      { slug: "nocoes-basicas-de-css", title: "T08 — Noções básicas de CSS", objective: "033" },
      { slug: "seletores-de-css-e-aplicacao-de-estilo", title: "T09 — Seletores de CSS e aplicação de estilo", objective: "033" },
      { slug: "estilizacao-com-css", title: "T10 — Estilização com CSS", objective: "033" },
      { slug: "layout-e-modelo-de-caixa-css", title: "T11 — Layout e modelo de caixa CSS", objective: "033" },
      { slug: "034-1-execucao-e-sintaxe-de-javascript", title: "T12 — Execução e sintaxe de JavaScript" },
      { slug: "034-2-estruturas-de-dados-em-javascript", title: "T13 — 034.2 Estruturas de dados em JavaScript" },
      { slug: "034-3-estruturas-de-controle-e-funcoes-do-javascript", title: "T14 — 034.3 Estruturas de controle e funções do JavaScript" },
      { slug: "034-4-manipulacao-de-conteudo-e-estilo-de-websites-com-javascript", title: "T15 — 034.4 Manipulação de conteúdo e estilo de websites com JavaScript" },
      { slug: "035-1-nocoes-basicas-de-node-js", title: "T16 — Noções básicas de Node.js" },
      { slug: "035-2-nocoes-basicas-de-nodejs-express", title: "T17 — Noções básicas de NodeJS Express" },
      { slug: "035-3-nocoes-basicas-de-sql", title: "T18 — Noções básicas de SQL" },
    ],
  },
  {
    code: "050",
    title: "Open Source Essentials",
    description: "Software de código aberto: licenças, modelos de negócio e ferramentas.",
    accent: "terracotta",
    level: "essentials",
    topics: [
      { slug: "051-1-componentes-de-software", title: "T01 — 051.1 Componentes de software" },
      { slug: "051-2-arquitetura-de-software", title: "T02 — 051.2 Arquitetura de software" },
      { slug: "051-3-computacao-local-e-em-nuvem", title: "T03 — 051.3 Computação local e em nuvem" },
      { slug: "052-1-conceitos-de-licencas-de-software-de-codigo-aberto", title: "T04 — 052.1 Conceitos de licenças de software de código aberto" },
      { slug: "052-2-licencas-de-software-copyleft", title: "T05 — 052.2 Licenças de software Copyleft" },
      { slug: "052-3-licencas-de-software-permissivas", title: "T06 — 052.3 Licenças de software permissivas" },
      { slug: "053-1-conceitos-de-licencas-de-conteudo-aberto", title: "T07 — 053.1 Conceitos de licenças de conteúdo aberto" },
      { slug: "053-2-licencas-creative-commons", title: "T08 — 053.2 Licenças Creative Commons" },
      { slug: "053-3-outras-licencas-de-conteudo-aberto", title: "T09 — 053.3 Outras licenças de conteúdo aberto" },
      { slug: "054-1-modelos-de-negocios-para-desenvolvimento-de-software", title: "T10 — 054.1 Modelos de negócios para desenvolvimento de software" },
      { slug: "054-2-modelos-de-negocios-para-prestadores-de-servicos", title: "T11 — 054.2 Modelos de negócios para prestadores de serviços" },
      { slug: "054-3-conformidade-e-reducao-de-riscos", title: "T12 — 054.3 Conformidade e redução de riscos" },
      { slug: "055-1-modelos-de-desenvolvimento-de-software", title: "T13 — 055.1 Modelos de desenvolvimento de software" },
      { slug: "055-2-gestao-de-produtos-gestao-de-lancamentos", title: "T14 — 055.2 Gestão de produtos/Gestão de lançamentos" },
      { slug: "055-3-gestao-da-comunidade", title: "T15 — 055.3 Gestão da comunidade" },
      { slug: "056-1-ferramentas-de-desenvolvimento", title: "T16 — 056.1 Ferramentas de desenvolvimento" },
      { slug: "056-2-gestao-do-codigo-fonte", title: "T17 — 056.2 Gestão do código-fonte" },
      { slug: "056-3-ferramentas-de-comunicacao-e-colaboracao", title: "T18 — 056.3 Ferramentas de comunicação e colaboração" },
    ],
  },
  {
    code: "101",
    title: "LPIC-1 Parte 1",
    description: "Arquitetura do Linux, gestão de pacotes, kernels, arranque e sistemas de ficheiros.",
    accent: "terracotta",
    level: "lpic1",
    topics: [
      { slug: "101-1-determinar-e-definir-configuracoes-de-hardware", title: "101.1 Determinar e definir configurações de hardware" },
      { slug: "101-2-inicializacao-do-sistema", title: "101.2 Inicialização do sistema" },
      { slug: "101-3-alterar-niveis-de-execucao-destinos-de-energia", title: "101.3 Alterar níveis de execução - destinos de energia" },
      { slug: "102-1-definir-o-esquema-de-particoes-do-disco", title: "Definir o esquema de partições do disco" },
      { slug: "102-2-instalar-um-gerenciador-de-inicializacao", title: "Instalar um gestor de inicialização" },
      { slug: "102-3-gerenciar-bibliotecas-compartilhadas", title: "Gerenciar bibliotecas compartilhadas" },
      { slug: "102-4-gerenciamento-de-pacotes-do-debian", title: "Gerenciamento de pacotes do Debian" },
      { slug: "102-5-uso-e-gerenciamento-de-pacotes-com-rpm", title: "Uso e gerenciamento de pacotes com RPM" },
      { slug: "102-6-linux-virtualizado", title: "Linux virtualizado" },
      { slug: "103-1-trabalho-na-linha-de-comando", title: "103.1 Trabalho na linha de comando" },
      { slug: "103-2-processar-fluxos-de-texto-usando-filtros", title: "103.2 Processar fluxos de texto usando filtros" },
      { slug: "103-3-gerenciamento-basico-de-arquivos", title: "103.3 Gestão básica de ficheiros" },
      { slug: "103-4-usando-fluxos-pipes-e-redirecionamentos", title: "103.4 Usando fluxos, pipes e redirecionamentos" },
      { slug: "103-5-criar-monitorar-e-eliminar-processos", title: "103.5 Criar, monitorar e eliminar processos" },
      { slug: "103-6-modificar-prioridades-de-execucao", title: "103.6 Modificar prioridades de execução" },
      { slug: "103-7-pesquisar-usando-expressoes-regulares", title: "103.7 Pesquisar usando expressões regulares" },
      { slug: "103-8-edicao-basica-de-arquivos-com-o-vi", title: "103.8 Edição básica de ficheiros com o vi" },
      { slug: "104-1-criar-particoes-e-sistemas-de-arquivos", title: "104.1 Criar partições e sistemas de ficheiros" },
      { slug: "104-2-manutencao-da-integridade-de-sistemas-de-arquivos", title: "104.2 Manutenção da integridade de sistemas de ficheiros" },
      { slug: "104-3-controle-da-montagem-e-desmontagem", title: "104.3 Controle da montagem e desmontagem" },
      { slug: "104-5-controlar-permissoes-e-propriedades-de-arquivos", title: "104.5 Controlar permissões e propriedades de ficheiros" },
      { slug: "104-6-criar-e-alterar-links-simbolicos-e-hardlinks", title: "104.6 Criar e alterar links simbólicos e hardlinks" },
      { slug: "104-7-localizacao-de-arquivos-de-sistema", title: "104.7 Localização de ficheiros de sistema" },
    ],
  },
  {
    code: "102",
    title: "LPIC-1 Parte 2",
    description: "Shell avançado, administração de sistemas, redes, segurança e ferramentas GNU.",
    accent: "iris",
    level: "lpic1",
    topics: [
      { slug: "105-1-personalizar-e-trabalhar-no-ambiente-shell", title: "105.1 Personalizar e trabalhar no ambiente shell" },
      { slug: "105-2-editar-e-escrever-scripts-simples", title: "105.2 Editar e escrever scripts simples" },
      { slug: "106-1-instalar-e-configurar-o-x11", title: "106.1 Instalar e configurar o X11" },
      { slug: "106-2-desktops-graficos", title: "106.2 Desktops gráficos" },
      { slug: "106-3-acessibilidade", title: "106.3 Acessibilidade" },
      { slug: "107-1-administrar-contas-de-utilizador-grupos-e-ficheiros-de-sistema", title: "107.1 Administrar contas de utilizador, grupos e ficheiros de sistema" },
      { slug: "107-2-automatizar-e-agendar-tarefas-administrativas", title: "107.2 Automatizar e agendar tarefas administrativas" },
      { slug: "107-3-localizacao-e-internacionalizacao", title: "107.3 Localização e internacionalização" },
      { slug: "108-1-manutencao-da-data-e-hora-do-sistema", title: "108.1 Manutenção da data e hora do sistema" },
      { slug: "108-2-log-do-sistema", title: "108.2 Log do sistema" },
      { slug: "108-3-fundamentos-de-mta-mail-transfer-agent", title: "108.3 Fundamentos de MTA (Mail Transfer Agent)" },
      { slug: "108-4-configurar-impressoras-e-impressao", title: "108.4 Configurar impressoras e impressão" },
      { slug: "109-1-fundamentos-de-protocolos-de-internet", title: "109.1 Fundamentos de protocolos de internet" },
      { slug: "109-2-configuracao-persistente-de-rede", title: "109.2 Configuração persistente de rede" },
      { slug: "109-3-solucoes-para-problemas-simples-de-rede", title: "109.3 Soluções para problemas simples de rede" },
      { slug: "109-4-configurar-dns-cliente", title: "109.4 Configurar DNS cliente" },
      { slug: "110-1-tarefas-administrativas-de-seguranca", title: "110.1 Tarefas administrativas de segurança" },
      { slug: "110-2-configurar-a-seguranca-do-host", title: "110.2 Configurar a segurança do host" },
      { slug: "110-3-protecao-de-dados-com-criptografia", title: "110.3 Proteção de dados com criptografia" },
    ],
  },
]

export function getManual(code: string): Manual | undefined {
  return manuals.find((m) => m.code === code)
}

export type { TocItem, TopicFrontmatter } from "./topic-loader"
