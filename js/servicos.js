// js/servicos.js (VERSÃO FINAL COM ADICIONAR, EDITAR E EXCLUIR)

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

// --- 2. SELEÇÃO DOS ELEMENTOS DO DOM ---
const servicesListContainer = document.getElementById('services-list');
const btnLogout = document.getElementById('btn-logout');
const btnNewService = document.getElementById('btn-new-service');
const serviceModal = document.getElementById('service-modal');
const closeServiceModal = document.getElementById('close-service-modal');
const serviceForm = document.getElementById('service-form');
const btnSaveService = document.getElementById('btn-save-service');
const serviceModalTitle = document.getElementById('service-modal-title');
const serviceIdInput = document.getElementById('service-id');
const serviceNameInput = document.getElementById('service-name');
const serviceDescInput = document.getElementById('service-desc');
const servicePriceInput = document.getElementById('service-price');

// --- 3. O VIGIA DE SEGURANça ---
auth.onAuthStateChanged(user => {
  if (user) {
    initializeServicesPage();
  } else {
    window.location.href = 'login.html';
  }
});

// --- 4. LÓGICA DA PÁGINA ---
function initializeServicesPage() {
  btnLogout.addEventListener('click', () => {
    auth.signOut().then(() => window.location.href = 'login.html');
  });

  // ATUALIZADO: Botão "Novo Serviço" agora chama a função openServiceModal
  btnNewService.addEventListener('click', () => {
    openServiceModal(); // Abre o modal para um novo serviço (sem dados)
  });

  closeServiceModal.addEventListener('click', () => serviceModal.style.display = 'none');
  window.addEventListener('click', (event) => {
    if (event.target === serviceModal) serviceModal.style.display = 'none';
  });

  // ATUALIZADO: O formulário agora lida com ADICIONAR e EDITAR
  serviceForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    
    const serviceId = serviceIdInput.value; // Pega o ID (se houver)
    const nome = serviceNameInput.value;
    const descricao = serviceDescInput.value;
    const preco = Number(servicePriceInput.value);

    if (!nome || !descricao || preco < 0) {
      alert('Por favor, preencha todos os campos corretamente.');
      return;
    }
    
    const serviceData = { nome, descricao, preco };

    btnSaveService.classList.add('loading');
    btnSaveService.disabled = true;

    try {
      if (serviceId) {
        // Se existe um ID, estamos EDITANDO (usando .update())
        await db.collection('servicos').doc(serviceId).update(serviceData);
      } else {
        // Se não existe um ID, estamos ADICIONANDO (usando .add())
        await db.collection('servicos').add(serviceData);
      }
      serviceModal.style.display = 'none';
      fetchAndRenderServices(); // Atualiza a lista na tela
    } catch (error) {
      console.error("Erro ao salvar serviço:", error);
      alert("Não foi possível salvar o serviço.");
    } finally {
      btnSaveService.classList.remove('loading');
      btnSaveService.disabled = false;
    }
  });

  fetchAndRenderServices();
}

async function fetchAndRenderServices() {
  servicesListContainer.innerHTML = '<p class="loading-message">Carregando serviços...</p>';
  try {
    const snapshot = await db.collection('servicos').orderBy('nome', 'asc').get();
    servicesListContainer.innerHTML = '';
    if (snapshot.empty) {
      servicesListContainer.innerHTML = '<p class="loading-message">Nenhum serviço cadastrado.</p>';
      return;
    }
    snapshot.forEach(doc => {
      renderServiceCard(doc.id, doc.data());
    });
  } catch (error) {
    console.error("Erro ao buscar serviços:", error);
    servicesListContainer.innerHTML = '<p class="loading-message">Erro ao carregar serviços.</p>';
  }
}

function renderServiceCard(docId, data) {
  const card = document.createElement('div');
  card.className = 'service-card';
  
  // Converte o objeto de dados para uma string JSON segura para HTML
  const serviceDataString = JSON.stringify({ id: docId, ...data });

  // ATUALIZADO: O botão de editar agora chama a função openServiceModal com os dados do serviço
  card.innerHTML = `
    <div class="service-info">
      <strong class="service-name">${data.nome}</strong>
      <p class="service-desc">${data.descricao}</p>
    </div>
    <div class="service-details">
      <p class="service-price">R$ ${data.preco.toFixed(2).replace('.', ',')}</p>
      <div class="service-actions">
        <button class="btn-service-action btn-edit" onclick='openServiceModal(${serviceDataString})'>Editar</button>
        <button class="btn-service-action btn-delete" onclick="deleteService('${docId}')">Excluir</button>
      </div>
    </div>
  `;
  servicesListContainer.appendChild(card);
}

// NOVO: Função para abrir o modal, seja para criar ou editar
function openServiceModal(serviceData = null) {
  serviceForm.reset(); // Limpa o formulário de dados antigos

  if (serviceData) {
    // Se estamos editando, preenche o formulário com os dados existentes
    serviceModalTitle.textContent = 'Editar Serviço';
    serviceIdInput.value = serviceData.id;
    serviceNameInput.value = serviceData.nome;
    serviceDescInput.value = serviceData.descricao;
    servicePriceInput.value = serviceData.preco;
  } else {
    // Se estamos criando, garante que o formulário está limpo e com o título correto
    serviceModalTitle.textContent = 'Novo Serviço';
    serviceIdInput.value = '';
  }

  serviceModal.style.display = 'flex';
}

async function deleteService(docId) {
  if (confirm('Tem certeza que deseja excluir este serviço? Esta ação não pode ser desfeita.')) {
    try {
      await db.collection('servicos').doc(docId).delete();
      fetchAndRenderServices(); // Atualiza a lista na tela
    } catch (error) {
      console.error("Erro ao excluir serviço:", error);
      alert('Não foi possível excluir o serviço.');
    }
  }
}