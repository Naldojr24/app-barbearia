// admin.js (VERSÃO FINAL CORRIGIDA)

// --- 1. INICIALIZAÇÃO DO FIREBASE ---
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
const auth = firebase.auth();

// --- 2. SELEÇÃO DOS ELEMENTOS GLOBAIS ---
// Colocamos os elementos aqui fora para que todas as funções possam acessá-los
const dateFilter = document.getElementById('date-filter');
const appointmentsList = document.getElementById('appointments-list');
const btnLogout = document.getElementById('btn-logout');
const barberFilter = document.getElementById('barber-filter');
const btnNewAppointment = document.getElementById('btn-new-appointment');
const addAppointmentModal = document.getElementById('add-appointment-modal');
const closeAddModal = document.getElementById('close-add-modal');
const addAppointmentForm = document.getElementById('add-appointment-form');
const btnSaveAppointment = document.getElementById('btn-save-appointment');
let unsubscribeListener = null;

// Elementos do Dashboard de Resumo
const totalAppointmentsEl = document.getElementById('total-appointments');
const predictedRevenueEl = document.getElementById('predicted-revenue');
const completedRevenueEl = document.getElementById('completed-revenue');


// --- 3. O VIGIA DE SEGURANÇA ---
auth.onAuthStateChanged(user => {
  if (user) {
    console.log("Usuário logado:", user.email);
    // Se o usuário está logado, iniciamos o painel.
    initializeAdminPanel();
  } else {
    console.log("Nenhum usuário logado. Redirecionando...");
    window.location.href = 'login.html';
  }
});

// --- 4. FUNÇÕES GLOBAIS (Acessíveis pelo HTML) ---
async function updateStatus(docId, newStatus) {
  if (confirm(`Tem certeza que deseja marcar como '${newStatus}'?`)) {
    try {
      const docRef = db.collection('agendamentos').doc(docId);
      await docRef.update({ status: newStatus });
      
      // Busca novamente os agendamentos para atualizar a tela
      const currentDate = new Date(`${dateFilter.value}T12:00:00Z`);
      fetchAppointments(formatToBrazilianDate(currentDate));
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
      alert("Não foi possível atualizar o status.");
    }
  }
}

// --- 5. LÓGICA DO PAINEL ---
function initializeAdminPanel() {
  // Configura a data inicial e busca os agendamentos
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  dateFilter.value = `${year}-${month}-${day}`;
  fetchAppointments(formatToBrazilianDate(today));

  // Adiciona o listener para o filtro de data
  dateFilter.addEventListener('change', () => {
      const selectedDate = new Date(`${dateFilter.value}T12:00:00Z`);
      fetchAppointments(formatToBrazilianDate(selectedDate));
  });

  barberFilter.addEventListener('change', () => {
    const selectedDate = new Date(`${dateFilter.value}T12:00:00Z`);
    fetchAppointments(formatToBrazilianDate(selectedDate));
  });
  
  // Adiciona o listener para o botão de logout
  btnLogout.addEventListener('click', () => {
    auth.signOut().then(() => {
      window.location.href = 'login.html';
    }).catch((error) => {
      console.error("Erro ao fazer logout:", error);
    });
  });
}
/**
 * Calcula os totais do dia e atualiza o dashboard de resumo.
 * @param {Array} docs - A lista de documentos de agendamento do Firebase.
 */
function updateSummaryDashboard(docs) {
  let totalAppointments = 0;
  let predictedRevenue = 0;
  let completedRevenue = 0;

  // Itera sobre cada agendamento do dia
  docs.forEach(doc => {
    const appointment = doc.data();
    
    // Ignora agendamentos cancelados nos cálculos
    if (appointment.status === 'cancelado') {
      return;
    }

    totalAppointments++;
    const price = appointment.preco || 0; // Garante que o preço seja um número

    // Faturamento previsto inclui os confirmados e os já concluídos
    if (appointment.status === 'confirmado' || appointment.status === 'concluido') {
      predictedRevenue += price;
    }

    // Faturamento realizado inclui apenas os concluídos
    if (appointment.status === 'concluido') {
      completedRevenue += price;
    }
  });

  // Formatação para moeda brasileira (R$)
  const formatAsCurrency = (value) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  // Atualiza os valores na tela
  totalAppointmentsEl.textContent = totalAppointments;
  predictedRevenueEl.textContent = formatAsCurrency(predictedRevenue);
  completedRevenueEl.textContent = formatAsCurrency(completedRevenue);
}

function fetchAppointments(dateString) {
  appointmentsList.innerHTML = '<p class="loading-message">Carregando agendamentos...</p>';
  const selectedBarber = barberFilter.value;

  // Se já existe um "ouvinte" antigo, nós o desligamos antes de criar um novo.
  if (unsubscribeListener) {
    unsubscribeListener();
  }
  
  // A construção da consulta continua a mesma
  let query = db.collection('agendamentos')
                .where('data', '==', dateString);
                
  if (selectedBarber !== "todos") {
    query = query.where('barbeiro', '==', selectedBarber);
  }
  query = query.orderBy('horario', 'asc');

  // Em vez de .get(), usamos .onSnapshot()
  unsubscribeListener = query.onSnapshot(snapshot => {
    appointmentsList.innerHTML = ''; // Limpa a lista
    if (snapshot.empty) {
      appointmentsList.innerHTML = '<p class="loading-message">Nenhum agendamento para esta seleção.</p>';
      updateSummaryDashboard([]); 
      return;
    }

    updateSummaryDashboard(snapshot.docs);
    // Para cada mudança, redesenhamos todos os cards
    snapshot.forEach(doc => {
      renderAppointmentCard(doc.id, doc.data());
    });
  }, error => { // Função para lidar com erros
    console.error("Erro ao buscar agendamentos em tempo real:", error);
    appointmentsList.innerHTML = '<p class="loading-message">Erro ao carregar agendamentos. Verifique o console.</p>';
  });
}

function renderAppointmentCard(docId, data) {
  const card = document.createElement('div');
  card.className = 'appointment-card';
  let actionsHtml = '';
  if (data.status === 'confirmado') {
    actionsHtml = `
      <div class="actions">
        <button class="btn-status btn-nao-compareceu" onclick="updateStatus('${docId}', 'nao-compareceu')">Não Compareceu</button>
        <button class="btn-status btn-cancelar" onclick="updateStatus('${docId}', 'cancelado')">Cancelar</button>
        <button class="btn-status btn-concluir" onclick="updateStatus('${docId}', 'concluido')">Concluir</button>
      </div>
    `;
  }
  card.innerHTML = `
    <div class="details">
      <div class="client-info">
        <strong>${data.clienteNome || 'Nome não informado'}</strong>
        <p>${data.clienteTelefone || 'Telefone não informado'}</p>
      </div>
      <p><strong>Serviço:</strong> ${data.servico || 'Não especificado'}</p>
      <p><strong>Barbeiro:</strong> ${data.barbeiro || 'Não especificado'}</p>
    </div>
    <div class="time-status">
      <div class="time">${data.horario || '--:--'}</div>
      <div class="status status-${data.status}">${data.status.replace('-', ' ')}</div>
    </div>
    ${actionsHtml}
  `;
  appointmentsList.appendChild(card);
}

function formatToBrazilianDate(date) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

// Abre o modal ao clicar no botão "Novo Agendamento"
btnNewAppointment.addEventListener('click', () => {
  addAppointmentModal.style.display = 'flex';
});

// Fecha o modal ao clicar no '×'
closeAddModal.addEventListener('click', () => {
  closeAndResetModal();
});

// Fecha o modal se o usuário clicar fora dele (no overlay)
window.addEventListener('click', (event) => {
  if (event.target === addAppointmentModal) {
    closeAndResetModal();
  }
});

// Função para fechar e limpar o formulário
function closeAndResetModal() {
    addAppointmentForm.reset(); // Limpa todos os campos do formulário
    addAppointmentModal.style.display = 'none';
}

// Lida com o envio do formulário para salvar o novo agendamento
addAppointmentForm.addEventListener('submit', async (event) => {
  event.preventDefault(); // Previne que a página recarregue

  // Pega os dados do formulário
  const clientName = document.getElementById('client-name').value;
  const clientPhone = document.getElementById('client-phone').value;
  const serviceSelect = document.getElementById('service-select');
  const service = serviceSelect.value;
  const price = serviceSelect.options[serviceSelect.selectedIndex].dataset.price;
  const barber = document.getElementById('barber-select').value;
  const dateValue = document.getElementById('appointment-date').value;
  const time = document.getElementById('appointment-time').value;

  // Formata a data para o padrão DD/MM/YYYY
  const [year, month, day] = dateValue.split('-');
  const formattedDate = `${day}/${month}/${year}`;

  // Cria o objeto para salvar no Firebase
  const newAppointment = {
    clienteNome: clientName,
    clienteTelefone: clientPhone,
    servico: service,
    preco: Number(price),
    barbeiro: barber,
    data: formattedDate,
    horario: time,
    status: 'confirmado',
    criadoEm: new Date()
  };

  // Ativa o spinner de loading no botão
  btnSaveAppointment.classList.add('loading');
  btnSaveAppointment.disabled = true;

  try {
    // Salva no Firebase
    await db.collection("agendamentos").add(newAppointment);
    
    alert('Agendamento salvo com sucesso!');
    closeAndResetModal(); // Fecha e limpa o modal
    
    // Atualiza a lista de agendamentos na tela principal
    fetchAppointments(formatToBrazilianDate(new Date(`${dateValue}T12:00:00Z`)));

  } catch (error) {
    console.error("Erro ao salvar novo agendamento:", error);
    alert("Ocorreu um erro ao salvar. Verifique o console.");
  } finally {
    // Desativa o spinner
    btnSaveAppointment.classList.remove('loading');
    btnSaveAppointment.disabled = false;
  }
});