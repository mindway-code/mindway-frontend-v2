$ErrorActionPreference = 'Stop'
$api = 'http://localhost:4207/api'
$password = $env:MINDWAY_MANUAL_PASSWORD
if (-not $password) { throw 'Set MINDWAY_MANUAL_PASSWORD before running.' }

function CallApi($method, $path, $headers, $payload) {
  $params = @{ Uri = "$api$path"; Method = $method; Headers = $headers }
  if ($null -ne $payload) {
    $params.ContentType = 'application/json; charset=utf-8'
    $json = $payload | ConvertTo-Json -Depth 8 -Compress
    $params.Body = [System.Text.Encoding]::UTF8.GetBytes($json)
  }
  return (Invoke-RestMethod @params).data
}

$profiles = @(
  @{
    name='Ana Clara Oliveira'; id='6be6e461-948e-49ba-acb8-b98228ab2a57'; owner='manual-family-5fff35b8@example.test'
    observation='Ana Clara é comunicativa, gosta de histórias ilustradas e participa melhor quando recebe instruções curtas. A família acompanha a agenda escolar diariamente.'
    diagnosis='Transtorno do espectro autista, nível 1 de suporte, diagnosticado em agosto de 2024'; medication='Melatonina à noite, conforme acompanhamento pediátrico'; allergies='Rinite alérgica sazonal e sensibilidade a ácaros'
    therapies='Clínica Aurora: psicoterapia com Dra. Camila Souza às terças, 15h; terapia ocupacional com Paula Nogueira às quintas, 14h'
    school='Escola Jardim das Letras, 3º ano A, período da manhã'; routine='Acorda às 06h50, estuda pela manhã e faz terapia às terças e quintas. Gosta de desenho, leitura e jogos de tabuleiro; prefere avisos antes de mudanças de rotina.'
    notes='A família usa um quadro visual para organizar a semana. Ana Clara se adapta melhor às transições quando sabe com antecedência o que acontecerá.'
    birth=@{gestationalWeeks=39;birthType='Parto vaginal';birthWeightGrams=3200;birthHeightCentimeters=49;apgarOneMinute=8;apgarFiveMinutes=9;birthComplication='Icterícia leve acompanhada na maternidade';hospitalizationDays=2}
    motor=@{neckControlAgeMonths=4;sittingAgeMonths=7;crawlingAgeMonths=9;firstStepsAgeMonths=13;fineCoordination='Desenha personagens e monta quebra-cabeças de 60 peças.'}
    language=@{firstWordsAgeMonths=12;fullSentencesAgeMonths=30;comprehension='Compreende instruções de duas etapas com apoio visual.';currentCommunication='Fala em frases completas e usa gestos para reforçar pedidos.'}
    behavior=@{concentrationDifficulty='Mantém atenção por cerca de 20 minutos com apoio visual.';interaction='Interage melhor em duplas e procura colegas conhecidos.';activityPreference='Desenho, leitura e quebra-cabeças.';anxiety='Fica apreensiva em ambientes muito barulhentos.';hyperactivity='Movimenta as mãos quando está entusiasmada.'}
  },
  @{
    name='Lucas Silva'; id='1fbcebb2-1242-4621-a272-52c149672838'; owner='manual-family-jeferson-5fff35b8@example.test'
    observation='Lucas gosta de futebol e robótica. Responde bem a metas curtas e participa das atividades quando sabe a ordem das tarefas.'
    diagnosis='Transtorno do déficit de atenção e hiperatividade, apresentação combinada, diagnosticado em fevereiro de 2025'; medication='Metilfenidato nos dias letivos, acompanhado por pediatra'; allergies='Alergia a amendoim; a escola mantém plano de cuidados para alimentação'
    therapies='Clínica Aurora: psicoterapia com Dra. Camila Souza às quartas, 16h; seguimento com Dr. Rafael Mendes na primeira sexta-feira de cada mês'
    school='Colégio Caminhos do Saber, 5º ano B, período da manhã'; routine='Acorda às 06h40, estuda pela manhã, joga futebol às segundas e quartas e monta robôs aos sábados. Faz a lição em blocos de 25 minutos.'
    notes='Jeferson acompanha a agenda e combina pausas entre as tarefas. Lucas leva lanche de casa por causa da alergia a amendoim.'
    birth=@{gestationalWeeks=38;birthType='Parto cesáreo';birthWeightGrams=3050;birthHeightCentimeters=48;apgarOneMinute=8;apgarFiveMinutes=9;birthComplication='Desconforto respiratório transitório nas primeiras horas';hospitalizationDays=3}
    motor=@{neckControlAgeMonths=4;sittingAgeMonths=7;crawlingAgeMonths=10;firstStepsAgeMonths=14;fineCoordination='Monta peças pequenas e escreve com autonomia.'}
    language=@{firstWordsAgeMonths=13;fullSentencesAgeMonths=32;comprehension='Compreende instruções escolares; beneficia-se de orientações em etapas.';currentCommunication='Comunica-se oralmente e faz perguntas sobre os assuntos de interesse.'}
    behavior=@{concentrationDifficulty='Perde o foco em tarefas longas; retoma com pausas combinadas.';interaction='Coopera com colegas nas atividades em grupo.';activityPreference='Futebol, robótica e jogos de estratégia.';anxiety='Fica inquieto antes de avaliações escolares.';hyperactivity='Levanta-se com frequência durante tarefas sedentárias.'}
  },
  @{
    name='Beatriz Silva'; id='e0966374-4b51-46f9-a877-71db83c205fe'; owner='manual-family-jeferson-5fff35b8@example.test'
    observation='Beatriz gosta de dança, pintura e histórias em quadrinhos. Demonstra criatividade e costuma pedir ajuda quando encontra palavras difíceis.'
    diagnosis='Transtorno específico de aprendizagem com prejuízo na leitura, identificado em setembro de 2025'; medication='Suplementação de vitamina D acompanhada por pediatra'; allergies='Dermatite de contato com níquel'
    therapies='Clínica Aurora: fonoaudiologia com Renata Lima às segundas, 14h; acompanhamento com Dr. Rafael Mendes a cada dois meses'
    school='Escola Jardim das Letras, 3º ano C, período da tarde'; routine='Acorda às 08h, faz leitura compartilhada pela manhã, estuda à tarde e participa de aula de dança às sextas.'
    notes='A escola oferece tempo adicional para leitura. Beatriz prefere textos com fonte maior e aprende melhor quando pode acompanhar a leitura em voz alta.'
    birth=@{gestationalWeeks=40;birthType='Parto vaginal';birthWeightGrams=3350;birthHeightCentimeters=50;apgarOneMinute=9;apgarFiveMinutes=9;birthComplication='Monitoramento por trabalho de parto prolongado';hospitalizationDays=2}
    motor=@{neckControlAgeMonths=3;sittingAgeMonths=6;crawlingAgeMonths=8;firstStepsAgeMonths=12;fineCoordination='Pinta, recorta e desenha com precisão.'}
    language=@{firstWordsAgeMonths=11;fullSentencesAgeMonths=27;comprehension='Compreende explicações orais e responde bem à leitura acompanhada.';currentCommunication='Expressa ideias com clareza; lê lentamente palavras desconhecidas.'}
    behavior=@{concentrationDifficulty='Mantém atenção em atividades artísticas; cansa-se em leituras extensas.';interaction='Prefere pequenos grupos, mas participa de apresentações de dança.';activityPreference='Dança, pintura e histórias em quadrinhos.';anxiety='Fica insegura quando precisa ler em voz alta para toda a turma.';hyperactivity='Permanece sentada durante as atividades, com pausas para desenho.'}
  },
  @{
    name='Miguel Silva'; id='6f735edd-5774-4054-878b-2f98cb082602'; owner='manual-family-jeferson-5fff35b8@example.test'
    observation='Miguel gosta de blocos de montar, carrinhos e livros ilustrados. Procura os irmãos para brincar e responde bem a rotinas com figuras.'
    diagnosis='Atraso no desenvolvimento da linguagem expressiva, avaliado em março de 2026'; medication='Loratadina durante crises de rinite, conforme orientação pediátrica'; allergies='Rinite alérgica desencadeada por poeira'
    therapies='Clínica Aurora: fonoaudiologia com Renata Lima às terças, 10h; psicoterapia lúdica com Dra. Camila Souza às quintas, 10h'
    school='Centro de Educação Infantil Pequeno Horizonte, Jardim II, período da manhã'; routine='Acorda às 07h20, frequenta a escola pela manhã, descansa após o almoço e brinca com blocos antes do jantar. Dorme por volta das 20h30.'
    notes='Miguel costuma apontar e nomear objetos novos durante a leitura com Jeferson. A família usa cartões com figuras para organizar as atividades do dia.'
    birth=@{gestationalWeeks=39;birthType='Parto cesáreo';birthWeightGrams=3100;birthHeightCentimeters=49;apgarOneMinute=8;apgarFiveMinutes=9;birthComplication='Observação por hipoglicemia transitória';hospitalizationDays=2}
    motor=@{neckControlAgeMonths=4;sittingAgeMonths=7;crawlingAgeMonths=9;firstStepsAgeMonths=14;fineCoordination='Encaixa blocos, empilha peças e desenha formas simples.'}
    language=@{firstWordsAgeMonths=18;fullSentencesAgeMonths=48;comprehension='Compreende instruções simples e sequências curtas.';currentCommunication='Usa frases curtas, gestos e figuras para contar o que deseja.'}
    behavior=@{concentrationDifficulty='Permanece em brincadeiras guiadas por cerca de 15 minutos.';interaction='Procura os irmãos para brincar e observa colegas antes de entrar em grupos.';activityPreference='Blocos de montar, carrinhos e livros ilustrados.';anxiety='Fica retraído nos primeiros minutos em ambientes novos.';hyperactivity='Movimenta-se bastante entre atividades e aceita pausas combinadas.'}
  }
)

$headersByOwner = @{}
foreach ($email in @($profiles.owner | Select-Object -Unique)) {
  $login = CallApi 'POST' '/auth/login' @{} @{email=$email;password=$password}
  $headersByOwner[$email] = @{Authorization="Bearer $($login.accessToken)"}
}

foreach ($profile in $profiles) {
  $headers = $headersByOwner[$profile.owner]
  $path = "/children/$($profile.id)"
  $child = CallApi 'PATCH' $path $headers @{observation=$profile.observation}
  if ($child.id -ne $profile.id) { throw "Unexpected child id for $($profile.name)" }
  $anamnesis = CallApi 'GET' "$path/anamnesis" $headers $null
  if (-not $anamnesis) { CallApi 'POST' "$path/anamnesis" $headers @{} | Out-Null }
  $sections = @(
    @{route='birth';body=$profile.birth},
    @{route='motor-development';body=$profile.motor},
    @{route='language-communication';body=$profile.language},
    @{route='health';body=@{diagnosis=$profile.diagnosis;medication=$profile.medication;allergies=$profile.allergies}},
    @{route='behavior';body=$profile.behavior},
    @{route='routine';body=@{wakesUpAt='07:00';therapies=$profile.therapies;schoolPeriod=$profile.school;extraActivity='Atividades culturais, esportivas e de leitura';sleepsAt='20:30';routineObservation=$profile.routine}}
  )
  foreach ($section in $sections) { CallApi 'PUT' "$path/anamnesis/$($section.route)" $headers $section.body | Out-Null }
  CallApi 'PATCH' "$path/anamnesis/general-notes" $headers @{generalNotes=$profile.notes} | Out-Null
  $saved = CallApi 'GET' "$path/anamnesis" $headers $null
  if (-not $saved.health.diagnosis -or -not $saved.routine.schoolPeriod -or -not $saved.generalNotes) { throw "Incomplete profile for $($profile.name)" }
  Write-Output "Updated $($profile.name): profile, diagnosis, health, therapies, school, routine, observations, and developmental history"
}




