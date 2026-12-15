/* =========================================================
   CONFIGURAÇÃO — Dra. Jessika Sales · Estética Facial & Corporal
   Dados tirados do Instagram @drajessikasales (dez/2026).
   Ela agenda pelo WhatsApp: não tem sistema de agenda externo.
   Valores não são divulgados → todos "Sob avaliação".
   ========================================================= */
const CONFIG = {
  nome: "Dra. Jessika Sales",
  subtitulo: "Estética Facial & Corporal",
  telefone: "(34) 9143-0507",
  whatsapp: "553491430507",
  instagram: "https://www.instagram.com/drajessikasales",
  instagramUser: "@drajessikasales",
  email: "",
  endereco: "Centro — Uberlândia/MG",
  mapa: "https://www.google.com/maps/search/?api=1&query=Centro%20Uberl%C3%A2ndia%20MG",
  horarioTexto: "Atendimento com hora marcada",

  // sem sistema externo: o pedido vai pronto para o WhatsApp dela
  sistemaAgendamento: "",
  finalizarVia: "whatsapp",
  mostrarProfissionais: false,
  promoPrimeiraVisita: false,
  textoSemPreco: "Sob avaliação",
  palavraServico: "procedimento",
  msgConfirmacao: "Olá, Dra. Jessika! Gostaria de agendar:",
  avisoConfirmacao: "Os valores são passados após a avaliação, porque cada protocolo é individual. A Dra. Jessika confirma o horário pelo WhatsApp.",

  // ⚠ horários estimados: confirmar com a Dra. Jessika
  funcionamento: {
    0: null,
    1: ["09:00", "18:00"],
    2: ["09:00", "18:00"],
    3: ["09:00", "18:00"],
    4: ["09:00", "18:00"],
    5: ["09:00", "18:00"],
    6: ["09:00", "13:00"],
  },
  intervaloMin: 30,
  diasAgenda: 21,
  antecedenciaMin: 120,

  categorias: ["Harmonização", "Lábios", "Toxina botulínica", "Bioestimulador", "Pele", "Corporal"],
  fotosCategoria: {
    "Harmonização": "img/harmonizacao-antes-depois.jpg",
    "Lábios": "img/labial-resultado.jpg",
    "Toxina botulínica": "img/botox-antes-depois.jpg",
    "Bioestimulador": "img/bioestimulador-voucher.jpg",
    "Pele": "img/perfil-depois.jpg",
    "Corporal": "img/gluteo-depois.jpg",
  },

  servicos: [
    // ---------- Harmonização ----------
    { id: "avaliacao", nome: "Avaliação facial e corporal", categoria: "Harmonização", preco: null, duracao: 30, popular: true,
      foto: "img/jessika-atendimento.jpg",
      descricao: "O primeiro passo: uma conversa para entender o que te incomoda e montar um planejamento exclusivo, sem promessas vazias nem tratamentos genéricos." },
    { id: "harmonizacao", nome: "Harmonização facial", categoria: "Harmonização", preco: null, duracao: 90, popular: true,
      descricao: "Planejamento exclusivo, técnica avançada e olhar clínico refinado. Um rosto bem tratado, sem excessos e sem perder a sua identidade." },
    { id: "fullface", nome: "Full face com ácido hialurônico", categoria: "Harmonização", preco: null, duracao: 90, foto: "img/perfil-depois.jpg",
      descricao: "Reposição de volume e sustentação em vários pontos do rosto, para devolver contorno e firmeza de forma natural." },
    { id: "rino", nome: "Rinomodelação", categoria: "Harmonização", preco: null, duracao: 45, popular: true, foto: "img/rino-antes-depois.jpg",
      descricao: "Ácido hialurônico para alinhar o perfil, suavizar ondulações e levantar a ponta do nariz, sem cirurgia." },
    { id: "mento", nome: "Preenchimento de mento (queixo)", categoria: "Harmonização", preco: null, duracao: 45, foto: "img/mento-antes-depois.jpg",
      descricao: "Devolve estrutura ao queixo e equilibra o perfil, com leveza e respeitando o desejo da paciente." },

    // ---------- Lábios ----------
    { id: "labial", nome: "Preenchimento labial", categoria: "Lábios", preco: null, duracao: 60, popular: true,
      descricao: "Presença, hidratação e contorno. Lábios bem desenhados, do jeitinho que você espera, com naturalidade nos detalhes." },
    { id: "labial-madura", nome: "Rejuvenescimento labial", categoria: "Lábios", preco: null, duracao: 60, foto: "img/labial-madura-depois.jpg",
      descricao: "A jovialidade que 1 ml traz para o lábio: devolve volume e contorno perdidos com o tempo. Retoque após 30 dias." },

    // ---------- Toxina botulínica ----------
    { id: "botox", nome: "Toxina botulínica (Botox)", categoria: "Toxina botulínica", preco: null, duracao: 45, popular: true,
      descricao: "Suaviza as marcas de expressão e deixa o rosto mais descansado, mantendo a sua naturalidade." },
    { id: "botox-avancado", nome: "Botox em pontos avançados", categoria: "Toxina botulínica", preco: null, duracao: 45, foto: "img/botox-antes-depois-2.jpg",
      descricao: "Além dos pontos tradicionais de testa e olhos, outros pontos indicados conforme a sua avaliação." },

    // ---------- Bioestimulador ----------
    { id: "bioestimulador", nome: "Bioestimulador de colágeno", categoria: "Bioestimulador", preco: null, duracao: 60, popular: true,
      descricao: "Estimula a produção do seu próprio colágeno para devolver firmeza, viço e prevenir a flacidez." },

    // ---------- Pele ----------
    { id: "lavieen", nome: "Laser Lavieen", categoria: "Pele", preco: null, duracao: 60,
      descricao: "Laser Thulium que renova a pele, melhora textura, manchas e poros e devolve o efeito 'pele de pêssego'." },

    // ---------- Corporal ----------
    { id: "gluteo", nome: "Preenchimento glúteo", categoria: "Corporal", preco: null, duracao: 90, popular: true,
      descricao: "Menos irregularidade, mais firmeza, contorno mais uniforme e uma pele visivelmente mais lisa." },
    { id: "corporal", nome: "Protocolo corporal personalizado", categoria: "Corporal", preco: null, duracao: 60, foto: "img/gluteo-antes.jpg",
      descricao: "Cada corpo tem um ritmo. Um plano feito com constância e cuidado para um resultado natural e duradouro." },
  ],

  profissionais: [
    { id: "jessika", nome: "Dra. Jessika Sales", cargo: "Biomédica esteta", nota: 5, avaliacoes: 0, foto: "img/jessika-retrato.jpg" },
  ],
};

CONFIG.servicos.forEach((s) => {
  s.foto ||= CONFIG.fotosCategoria[s.categoria];
  s.profissionais ||= ["jessika"];
});
