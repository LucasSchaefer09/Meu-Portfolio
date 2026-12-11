// Conteúdo do portfólio (baseado no currículo). Edite aqui e todo o sistema se atualiza.
export const profile = {
  name: 'Lucas Schaefer',
  initials: 'LS',
  role: 'Assistente de TI',
  headline: 'Suporte Técnico · Redes · Hardware',
  location: 'Guabiruba, SC — região de Brusque',
  email: 'schaeferalucas@gmail.com',
  links: {
    github: 'https://github.com/LucasSchaefer09',
    githubUser: 'LucasSchaefer09',
    linkedin: 'https://www.linkedin.com/in/lucas-schaefer-977353281',
    resume: `${import.meta.env.BASE_URL}curriculo.pdf`, // funciona em subpasta (GitHub Pages)
  },
  objective:
    'Atuar como Assistente de TI ou Suporte Técnico, prestando atendimento aos colaboradores, diagnosticando e resolvendo problemas de hardware e software e apoiando a configuração e manutenção de redes e equipamentos.',
  summary: [
    'Sou Assistente de TI na FIP Feira da Moda, onde dou suporte à administração e aos lojistas.',
    'No dia a dia faço manutenção e reparo de computadores, instalo e configuro o Windows, resolvo problemas de conectividade e impressoras e configuro equipamentos UniFi e switches MikroTik. Também apoio o gerente de TI em demandas técnicas e operacionais.',
    'Sou tecnólogo em Análise e Desenvolvimento de Sistemas pela Estácio e fiz cursos de redes e cibersegurança na Cisco Networking Academy.',
  ],
  experience: [
    {
      role: 'Assistente de TI',
      company: 'FIP Feira da Moda',
      period: 'set/2025 — atual',
      current: true,
      bullets: [
        'Atendimento e suporte técnico à administração e aos lojistas: hardware, software, conectividade e impressoras.',
        'Diagnóstico, manutenção e reparo de computadores, incluindo instalação e configuração do Windows.',
        'Identificação e resolução de problemas de rede para manter a conexão e os recursos de TI disponíveis.',
        'Configuração e suporte a equipamentos UniFi e switches MikroTik conforme as necessidades da infraestrutura.',
        'Apoio a práticas e configurações relacionadas à segurança da rede e ao funcionamento dos equipamentos.',
        'Apoio ao gerente de TI em demandas técnicas e atividades operacionais.',
      ],
    },
  ],
  education: [
    {
      title: 'Tecnólogo em Análise e Desenvolvimento de Sistemas (ADS)',
      school: 'Estácio',
      period: '2024 — concluído',
    },
  ],
  courses: [
    { title: 'Networking Basics', school: 'Cisco Networking Academy' },
    { title: 'Cybersecurity', school: 'Cisco Networking Academy' },
  ],
  skills: [
    { group: 'Suporte', items: ['Atendimento a usuários e colaboradores', 'Diagnóstico e troubleshooting'] },
    { group: 'Hardware', items: ['Manutenção e reparo de computadores', 'Impressoras e periféricos'] },
    { group: 'Sistemas', items: ['Instalação e configuração do Windows'] },
    { group: 'Redes', items: ['Diagnóstico de conectividade', 'UniFi', 'Switches MikroTik', 'Fundamentos de segurança de redes'] },
    { group: 'Desenvolvimento', items: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Git', 'GitHub'] },
  ],
  projects: [
    {
      title: 'LucasOS (este site)',
      description: 'Portfólio em forma de sistema operacional, feito com React e Vite: janelas arrastáveis, dock com animação, terminal e apps.',
      tags: ['React', 'Vite', 'Motion', 'CSS'],
      link: 'https://github.com/LucasSchaefer09',
    },
    {
      title: 'Portfólio 3D',
      description: 'Versão anterior do portfólio com rack de servidores 3D em Three.js e animações de scroll com GSAP.',
      tags: ['Three.js', 'GSAP', 'JavaScript'],
      link: 'https://github.com/LucasSchaefer09',
    },
    {
      title: 'Suporte e infraestrutura na FIP',
      description: 'Atuação prática em suporte a lojistas e à administração, manutenção de máquinas e rede UniFi/MikroTik.',
      tags: ['Suporte', 'Redes', 'UniFi', 'MikroTik'],
    },
  ],
};
