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
const btnLogout = document.getElementById('btn-logout');
const horariosForm = document.getElementById('horarios-form');
const btnSaveHorarios = document.getElementById('btn-save-horarios');

// --- 3. O VIGIA DE SEGURANÇA ---
auth.onAuthStateChanged(user => {
  if (user) {
    initializeHorariosPage();
  } else {
    window.location.href = 'login.html';
  }
});

// --- 4. LÓGICA DA PÁGINA ---
function initializeHorariosPage() {
  btnLogout.addEventListener('click', () => {
    auth.signOut().then(() => window.location.href = 'login.html');
  });

  fetchAndBuildForm();

  horariosForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const diasDaSemana = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
    const horariosData = {};
    diasDaSemana.forEach(dia => {
      const isAberto = document.getElementById(`toggle-${dia}`).checked;
      const inicio = document.getElementById(`inicio-${dia}`).value;
      const fim = document.getElementById(`fim-${dia}`).value;
      horariosData[dia] = { aberto: isAberto, inicio, fim };
    });
    btnSaveHorarios.classList.add('loading');
    btnSaveHorarios.disabled = true;
    try {
      await db.collection('configuracoes').doc('horarios').set(horariosData);
      alert('Horários salvos com sucesso!');
    } catch (error) {
      console.error("Erro ao salvar horários:", error);
      alert('Não foi possível salvar os horários.');
    } finally {
      btnSaveHorarios.classList.remove('loading');
      btnSaveHorarios.disabled = false;
    }
  });

  // --- CORREÇÃO DO TOGGLE ---
  // Este "ouvinte" agora também habilita e desabilita os inputs
  horariosForm.addEventListener('change', (event) => {
    if (event.target.matches('input[type="checkbox"]')) {
      const toggle = event.target;
      const container = toggle.closest('.dia-config'); // Encontra a div "pai" da linha
      const timeInputs = container.querySelectorAll('input[type="time"]');

      if (toggle.checked) {
        container.classList.remove('fechado');
        timeInputs.forEach(input => input.disabled = false); // Habilita os inputs
      } else {
        container.classList.add('fechado');
        timeInputs.forEach(input => input.disabled = true); // Desabilita os inputs
      }
    }
  });
}

async function fetchAndBuildForm() {
  try {
    const docRef = db.collection('configuracoes').doc('horarios');
    const doc = await docRef.get();
    if (!doc.exists) {
      horariosForm.innerHTML = '<p class="loading-message">Configuração de horários não encontrada.</p>';
      return;
    }
    const horariosData = doc.data();
    horariosForm.innerHTML = '';
    const diasDaSemana = [
        { id: 'domingo', nome: 'Domingo' }, { id: 'segunda', nome: 'Segunda-feira' },
        { id: 'terca', nome: 'Terça-feira' }, { id: 'quarta', nome: 'Quarta-feira' },
        { id: 'quinta', nome: 'Quinta-feira' }, { id: 'sexta', nome: 'Sexta-feira' },
        { id: 'sabado', nome: 'Sábado' }
    ];
    diasDaSemana.forEach(dia => {
      const diaData = horariosData[dia.id] || { aberto: false, inicio: '09:00', fim: '18:00' };
      const isChecked = diaData.aberto ? 'checked' : '';
      const isFechado = !diaData.aberto ? 'fechado' : '';
      const isDisabled = !diaData.aberto ? 'disabled' : ''; // Adiciona 'disabled' se estiver fechado
      
      const diaHtml = `
        <div class="dia-config ${isFechado}" id="config-${dia.id}">
          <span class="dia-nome">${dia.nome}</span>
          <div class="horarios-inputs">
            <input type="time" id="inicio-${dia.id}" value="${diaData.inicio}" ${isDisabled}>
            <span>até</span>
            <input type="time" id="fim-${dia.id}" value="${diaData.fim}" ${isDisabled}>
            <label class="toggle-switch">
              <input type="checkbox" id="toggle-${dia.id}" ${isChecked}>
              <span class="slider"></span>
            </label>
          </div>
        </div>
      `;
      horariosForm.insertAdjacentHTML('beforeend', diaHtml);
    });
  } catch (error) {
    console.error("Erro ao buscar horários:", error);
    horariosForm.innerHTML = '<p class="loading-message">Erro ao carregar configurações.</p>';
  }
}