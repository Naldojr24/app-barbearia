// --- 1. INICIALIZAÇÃO DO FIREBASE ---
// IMPORTANTE: Copie o seu objeto firebaseConfig do arquivo app.js e cole aqui!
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
const auth = firebase.auth(); // Obtém o serviço de autenticação

// --- 2. SELEÇÃO DOS ELEMENTOS DO DOM ---
const loginForm = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const btnLogin = document.getElementById('btn-login');
const errorMessage = document.getElementById('error-message');

// --- 3. LÓGICA DE LOGIN ---
loginForm.addEventListener('submit', async (event) => {
  // Previne que o formulário recarregue a página
  event.preventDefault();

  const email = emailInput.value;
  const password = passwordInput.value;

  // Feedback visual para o usuário
  btnLogin.classList.add('loading');
  btnLogin.disabled = true;
  errorMessage.classList.remove('active'); // Esconde erros antigos

  try {
    // A mágica do Firebase: tenta fazer login com e-mail e senha
    const userCredential = await auth.signInWithEmailAndPassword(email, password);
    
    // Se chegou até aqui, o login foi um sucesso!
    console.log("Login bem-sucedido!", userCredential.user);
    
    // Redireciona para o painel de administração
    window.location.href = 'admin.html';

  } catch (error) {
    // Se o Firebase retornou um erro, ele cai aqui
    console.error("Erro no login:", error.code, error.message);
    
    // Traduz o código de erro do Firebase para uma mensagem amigável
    let friendlyMessage = "Ocorreu um erro ao tentar fazer login.";
    if (error.code === 'auth/user-not-found') {
      friendlyMessage = "Nenhum usuário encontrado com este e-mail.";
    } else if (error.code === 'auth/wrong-password') {
      friendlyMessage = "Senha incorreta. Por favor, tente novamente.";
    } else if (error.code === 'auth/invalid-email') {
        friendlyMessage = "O formato do e-mail é inválido.";
    }

    // Exibe a mensagem de erro na tela
    errorMessage.textContent = friendlyMessage;
    errorMessage.classList.add('active');

  } finally {
    // Este bloco é executado sempre, tanto em sucesso quanto em falha
    // Garante que o botão volte ao normal se o login falhar
    btnLogin.classList.remove('loading');
    btnLogin.disabled = false;
  }
});