// Arquivo: app.js (VERSÃO FINAL E GARANTIDA)

// --- INICIALIZAÇÃO DO FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyDVt9d40iJNaZ3EH0wk35-Ouk5Z_Ief7IM",
  authDomain: "app-barbearia-estilo.firebaseapp.com",
  projectId: "app-barbearia-estilo",
  storageBucket: "app-barbearia-estilo.firebasestorage.app",
  messagingSenderId: "841149983251",
  appId: "1:841149983251:web:cfe6f78d8b9a4ad9f42de6",
  measurementId: "G-C34N05KJEL"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// --- SELEÇÃO DOS ELEMENTOS DO DOM ---
const modal = document.getElementById('booking-modal');
const modalServiceName = document.getElementById('modal-service-name');
const stepBarber = document.getElementById('step-barber');
const stepDateTime = document.getElementById('step-datetime');
const stepUserDetails = document.getElementById('step-user-details');
const bookingFlow = document.getElementById('modal-booking-flow');
const bookingSuccess = document.getElementById('booking-success');
const datePicker = document.getElementById('date-picker');
const userNameInput = document.getElementById('user-name');
const userPhoneInput = document.getElementById('user-phone');
const btnMainAction = document.getElementById('btn-main-action');
const btnMainActionText = btnMainAction.querySelector('.btn-text');
const summaryText = document.getElementById('summary-text');
const consultForm = document.getElementById('consult-form');

// --- ESTADO DO AGENDAMENTO ---
let agendamento = {};

// --- FUNÇÕES DO FLUXO DE AGENDAMENTO ---

// app.js - SUBSTITUA ESTA FUNÇÃO

function abrirModalAgendamento(servico, preco) {
  resetarModal();
  
  // A MUDANÇA ESTÁ AQUI: Guardamos os dados no próprio elemento do modal
  modal.dataset.servico = servico;
  modal.dataset.preco = preco;
  
  // O resto continua igual
  modalServiceName.textContent = servico;
  document.querySelector('#modal-booking-flow h2').textContent = 'Faça seu Agendamento';
  if (modal) modal.style.display = 'flex';
}

function fecharModalAgendamento() {
  if (modal) modal.style.display = 'none';
}

datePicker.addEventListener('change', () => gerarHorariosDisponiveis());

function selecionarBarbeiro(nomeBarbeiro) {
  agendamento.barbeiro = nomeBarbeiro;
  document.querySelectorAll('.barber-option').forEach(option => option.classList.remove('selected'));
  event.currentTarget.classList.add('selected');
  gerarHorariosDisponiveis();
  stepDateTime.style.display = 'block';
}

async function gerarHorariosDisponiveis() {
  const timeSlotsContainer = document.querySelector('.time-slots');
  timeSlotsContainer.innerHTML = '<p style="color: var(--muted);">Verificando horários...</p>';

  const dataSelecionada = new Date(`${datePicker.value}T12:00:00Z`);
  const diaDaSemana = dataSelecionada.getDay(); // 0 = Domingo, 1 = Segunda, etc.
  const barbeiroSelecionado = agendamento.barbeiro;

  const dia = String(dataSelecionada.getDate()).padStart(2, '0');
  const mes = String(dataSelecionada.getMonth() + 1).padStart(2, '0');
  const ano = dataSelecionada.getFullYear();
  const dataFormatada = `${dia}/${mes}/${ano}`;
  
  try {
    // --- MÁGICA NOVA: BUSCA AS CONFIGURAÇÕES DE HORÁRIO ---
    const configDoc = await db.collection('configuracoes').doc('horarios').get();
    if (!configDoc.exists) {
      throw new Error("Configuração de horários não encontrada.");
    }
    const horariosConfig = configDoc.data();
    
    // Converte o número do dia da semana para o nome do campo (ex: 0 -> 'domingo')
    const nomesDosDias = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
    const configDoDia = horariosConfig[nomesDosDias[diaDaSemana]];

    // Verifica se a barbearia está aberta no dia selecionado
    if (!configDoDia || !configDoDia.aberto) {
      timeSlotsContainer.innerHTML = '<p style="color: var(--muted);">Fechado neste dia. Por favor, escolha outra data.</p>';
      return;
    }

    // Gera o array de horários de trabalho com base nos horários do painel
    const horariosDeTrabalho = gerarIntervalosDeTempo(configDoDia.inicio, configDoDia.fim, 60);

    // O resto da lógica para verificar horários ocupados continua a mesma...
    let horariosOcupados = [];
    if (barbeiroSelecionado === 'Qualquer um') {
      const todosOsBarbeiros = ['Jonas', 'Diego'];
      const consulta = db.collection("agendamentos").where("data", "==", dataFormatada).where("status", "==", "confirmado");
      const snapshot = await consulta.get();
      const contagemDeHorarios = {};
      snapshot.forEach(doc => {
        const horario = doc.data().horario;
        contagemDeHorarios[horario] = (contagemDeHorarios[horario] || 0) + 1;
      });
      for (const horario in contagemDeHorarios) {
        if (contagemDeHorarios[horario] >= todosOsBarbeiros.length) {
          horariosOcupados.push(horario);
        }
      }
    } else {
      const consulta = db.collection("agendamentos").where("data", "==", dataFormatada).where("barbeiro", "==", barbeiroSelecionado).where("status", "==", "confirmado");
      const snapshot = await consulta.get();
      snapshot.forEach(doc => {
        horariosOcupados.push(doc.data().horario);
      });
    }
    
    console.log(`Horários totalmente ocupados em ${dataFormatada}:`, horariosOcupados);

    timeSlotsContainer.innerHTML = '';
    horariosDeTrabalho.forEach(horario => {
      const isOcupado = horariosOcupados.includes(horario);
      const button = document.createElement('button');
      button.className = 'time-slot';
      button.textContent = horario;
      button.disabled = isOcupado;
      button.onclick = () => selecionarHorario(horario);
      timeSlotsContainer.appendChild(button);
    });

  } catch (error) {
    console.error("Erro ao buscar horários disponíveis:", error);
    timeSlotsContainer.innerHTML = '<p style="color: red;">Não foi possível carregar os horários. Tente novamente.</p>';
  }
}
function selecionarHorario(horario) {
  agendamento.horario = horario;
  document.querySelectorAll('.time-slot').forEach(slot => slot.classList.remove('selected'));
  event.currentTarget.classList.add('selected');
  btnMainAction.disabled = false;
  btnMainActionText.textContent = "Confirmar Horário";
  btnMainAction.onclick = () => avancarParaDetalhes();
}

function avancarParaDetalhes() {
  stepBarber.style.display = 'none';
  stepDateTime.style.display = 'none';
  stepUserDetails.style.display = 'block';
  btnMainActionText.textContent = "Finalizar Agendamento";
  btnMainAction.onclick = () => confirmarAgendamentoFinal();
}

// app.js - SUBSTITUA ESTA FUNÇÃO

async function confirmarAgendamentoFinal() {
    const nome = userNameInput.value;
    const telefone = userPhoneInput.value;
    if (nome.length < 3 || telefone.length < 10) {
        alert("Por favor, preencha seu nome e telefone corretamente.");
        return;
    }

    // --- CORREÇÃO DEFINITIVA ---
    const dateValue = datePicker.value;
    const [year, month, day] = dateValue.split('-');
    const dataFormatada = `${day}/${month}/${year}`;

    const finalAgendamento = {
        // A MUDANÇA ESTÁ AQUI: Lemos os dados diretamente do modal
        servico: modal.dataset.servico,
        preco: Number(modal.dataset.preco), // Convertemos o preço para número
        barbeiro: agendamento.barbeiro,
        data: dataFormatada,
        horario: agendamento.horario,
        clienteNome: nome,
        clienteTelefone: telefone,
        status: "confirmado",
        criadoEm: new Date()
    };
    
    btnMainAction.classList.add('loading');
    btnMainAction.disabled = true;

    try {
        const docRef = await db.collection("agendamentos").add(finalAgendamento);
        console.log("Agendamento salvo com sucesso no Firebase! ID:", docRef.id);
        exibirTelaDeSucesso(docRef.id, finalAgendamento);
    } catch (error) {
        console.error("Erro ao salvar agendamento: ", error);
        alert("Ops! Ocorreu um erro. Tente novamente.");
        btnMainAction.classList.remove('loading');
        btnMainAction.disabled = false;
    }
}

function exibirTelaDeSucesso(docId, dadosFinais) {
  bookingFlow.style.display = 'none';
  bookingSuccess.style.display = 'flex';
  document.getElementById('booking-code').textContent = docId;
  summaryText.innerHTML = `Olá, <strong>${dadosFinais.clienteNome}</strong>! Seu agendamento de <strong>${dadosFinais.servico}</strong> foi confirmado.`;
}

function resetarModal() {
    agendamento = { servico: null, preco: null, barbeiro: null, data: null, horario: null, clienteNome: null, clienteTelefone: null };
    bookingFlow.style.display = 'block';
    bookingSuccess.style.display = 'none';
    stepBarber.style.display = 'block';
    stepDateTime.style.display = 'none';
    stepUserDetails.style.display = 'none';
    userNameInput.value = '';
    userPhoneInput.value = '';
    datePicker.valueAsDate = new Date();
    document.querySelectorAll('.selected').forEach(el => el.classList.remove('selected'));
    btnMainAction.classList.remove('loading');
    btnMainAction.disabled = true;
    if(btnMainActionText) btnMainActionText.textContent = "Confirmar Horário";
    btnMainAction.onclick = null;
    btnMainAction.style.backgroundColor = '';
}

// --- LÓGICA PARA CONSULTAR E CANCELAR ---
consultForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const bookingId = document.getElementById('consult-booking-id').value.trim();
    const phone = document.getElementById('consult-phone').value.trim();
    const submitButton = consultForm.querySelector('button');
    if (!bookingId || !phone) { return alert("Por favor, preencha os dois campos."); }
    submitButton.classList.add('loading');
    submitButton.disabled = true;
    try {
        const docRef = db.collection("agendamentos").doc(bookingId);
        const doc = await docRef.get();
        if (doc.exists) {
            const data = doc.data();
            if (data.clienteTelefone === phone) { abrirModalComDetalhes(doc.id, data); }
            else { alert("O número de telefone não corresponde a este agendamento."); }
        } else { alert("Nenhum agendamento encontrado com este código."); }
    } catch (error) {
        console.error("Erro ao buscar agendamento:", error);
        alert("Ocorreu um erro ao buscar seu agendamento.");
    } finally {
        submitButton.classList.remove('loading');
        submitButton.disabled = false;
    }
});

function abrirModalComDetalhes(docId, data) {
    document.getElementById('booking-steps').innerHTML = '';
    bookingSuccess.style.display = 'none';
    bookingFlow.style.display = 'block';
    document.querySelector('#modal-booking-flow h2').textContent = 'Detalhes do Agendamento';
    modalServiceName.textContent = docId;
    const stepsContainer = document.getElementById('booking-steps');
    stepsContainer.innerHTML = `
      <div class="summary-details">
        <p><strong>Serviço:</strong> ${data.servico || 'Não especificado'}</p>
        <p><strong>Barbeiro:</strong> ${data.barbeiro || 'Não especificado'}</p>
        <p><strong>Data:</strong> ${data.data || 'Não especificado'}</p>
        <p><strong>Horário:</strong> ${data.horario || 'Não especificado'}</p>
        <p><strong>Status:</strong> <span class="status-${data.status}">${data.status}</span></p>
      </div>
    `;
    if (data.status === 'confirmado') {
        btnMainAction.style.display = 'block';
        btnMainAction.classList.remove('loading');
        btnMainAction.disabled = false;
        btnMainActionText.textContent = 'Cancelar Agendamento';
        btnMainAction.style.backgroundColor = '#d9534f';
        btnMainAction.onclick = () => confirmarCancelamento(docId);
    } else {
        btnMainAction.style.display = 'none';
    }
    modal.style.display = 'flex';
}

async function confirmarCancelamento(docId) {
    if (confirm("Você tem certeza que deseja cancelar?")) {
        btnMainAction.classList.add('loading');
        btnMainAction.disabled = true;
        try {
            const docRef = db.collection("agendamentos").doc(docId);
            await docRef.update({ status: "cancelado" });
            alert("Agendamento cancelado com sucesso!");
            fecharModalAgendamento();
        } catch (error) {
            console.error("Erro ao cancelar:", error);
            alert("Não foi possível cancelar o agendamento.");
            btnMainAction.classList.remove('loading');
            btnMainAction.disabled = false;
        }
    }
}

// --- OUTRAS LÓGICAS ---
window.addEventListener('click', (e) => (e.target === modal) && fecharModalAgendamento());
window.addEventListener('keydown', (e) => (e.key === 'Escape') && fecharModalAgendamento());
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.1 });
const elementsToAnimate = document.querySelectorAll('.section, .card');
elementsToAnimate.forEach((el) => observer.observe(el));

// js/app.js - Adicione esta função no final do arquivo

/**
 * Gera um array de strings de tempo em intervalos.
 * @param {string} inicio - Hora de início (ex: "09:00").
 * @param {string} fim - Hora de fim (ex: "18:00").
 * @param {number} intervalo - Intervalo em minutos (ex: 60).
 * @returns {Array<string>} - Um array de horários (ex: ["09:00", "10:00", ...]).
 */
function gerarIntervalosDeTempo(inicio, fim, intervalo) {
  const horarios = [];
  const [horaInicio, minutoInicio] = inicio.split(':').map(Number);
  const [horaFim, minutoFim] = fim.split(':').map(Number);
  
  const dataAtual = new Date();
  dataAtual.setHours(horaInicio, minutoInicio, 0, 0);
  
  const dataFim = new Date();
  dataFim.setHours(horaFim, minutoFim, 0, 0);

  while (dataAtual < dataFim) {
    const hora = String(dataAtual.getHours()).padStart(2, '0');
    const minuto = String(dataAtual.getMinutes()).padStart(2, '0');
    horarios.push(`${hora}:${minuto}`);
    dataAtual.setMinutes(dataAtual.getMinutes() + intervalo);
  }
  
  return horarios;
}