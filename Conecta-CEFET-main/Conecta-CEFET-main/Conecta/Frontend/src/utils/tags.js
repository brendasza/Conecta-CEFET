
const POR_AREA = {
  informatica: "Programação, Desenvolvimento Web, Desenvolvimento Mobile, Desenvolvimento de Jogos, Inteligência Artificial, Aprendizado de Máquina, Ciência de Dados, Análise de Dados, Banco de Dados, Engenharia de Software, Redes de Computadores, Segurança da Informação, Computação em Nuvem, Software Livre, Interface e Experiência (UI/UX), Acessibilidade Digital, Pensamento Computacional, Manutenção de Computadores, Python, Java, JavaScript, C++, C#, PHP, HTML e CSS, React, Scratch",
  engenharia: "Robótica, Automação, Eletrônica, Eletricidade, Telecomunicações, Internet das Coisas (IoT), Arduino, Raspberry Pi, Sistemas Embarcados, Impressão 3D, Modelagem 3D, Corte a Laser, Cultura Maker, Mecânica, Energia Renovável, Energia Solar, Engenharia de Produção, Controle de Processos, Drones",
  saude: "Saúde, Enfermagem, Primeiros Socorros, Saúde Mental, Saúde Coletiva, Prevenção de Doenças, Nutrição, Bem-Estar, Esporte, Atividade Física, Biossegurança, Cuidado com Idosos",
  ciencias: "Matemática, Estatística, Física, Química, Biologia, Bioinformática, Biotecnologia, Genética, Astronomia, Meio Ambiente, Sustentabilidade, Reciclagem, Educação Ambiental, Agroecologia, Mudanças Climáticas",
  humanas: "Educação, Ensino, Monitoria, Reforço Escolar, Inclusão, Inclusão Digital, Acessibilidade, Educação Especial, Libras, Formação de Professores, Jogos Educativos, História, Geografia, Filosofia, Sociologia, Psicologia, Direitos Humanos, Cidadania, Diversidade, Relações Étnico-Raciais, Gênero, Mulheres na Ciência, Comunidade, Voluntariado",
  linguagens: "Língua Portuguesa, Redação, Leitura, Literatura, Inglês, Espanhol, Comunicação, Oratória, Jornalismo, Mídias Digitais, Fotografia, Audiovisual, Arte, Música, Teatro, Dança, Design, Cultura",
  gestao: "Administração, Gestão de Projetos, Empreendedorismo, Inovação, Economia, Educação Financeira, Marketing, Logística, Mercado de Trabalho, Orientação Profissional",
  academico: "Iniciação Científica, Pesquisa, Extensão, Metodologia Científica, Escrita Acadêmica, Divulgação Científica, Feira de Ciências, Olimpíadas Científicas, Competições, Eventos, Oficinas, Minicursos, Palestras, Grupo de Estudos",
};

export const TAGS_DISPONIVEIS = Object.values(POR_AREA)
  .flatMap((lista) => lista.split(", "))
  .sort((a, b) => a.localeCompare(b, "pt-BR"));