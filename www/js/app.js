const STORAGE_USERS = 'evofitUsers';
const STORAGE_CURRENT = 'evofitCurrentEmail';
const STORAGE_THEME = 'evofitTheme';
let currentUser = null;
let timerInterval = null;
let timerSeconds = 0;
let workoutSession = null;

const defaultWorkouts = [
  { id: 'forca', name: 'Treino de Força', exercises: ['Flexões', 'Agachamentos', 'Prancha'] },
  { id: 'cardio', name: 'Treino Cardio', exercises: ['Corrida leve', 'Polichinelos', 'Saltos', 'Natação'] },
  { id: 'taf', name: 'Treino TAF', exercises: ['Flexões', 'Abdominais', 'Corrida', 'Natação'] },
];

const editalNews = [
  'Edital de concurso público 2026 disponível para leitura.',
  'Nova vaga para cargo de técnico em banca FCC.',
  'Agenda de treino semanal atualizada para o TAF.',
];

function initApp() {
  bindEvents();
  loadCurrentUser();
  loadTheme();
  fillSimulationOptions();
  renderEditais();
  if (currentUser) {
    showPage('home');
  } else {
    showPage('login');
  }
}

function bindEvents() {
  const bindAction = (id, handler) => {
    const element = document.getElementById(id);
    if (!element) return;
    element.addEventListener('click', (event) => {
      event.preventDefault();
      handler(event);
    });
  };

  bindAction('btnLogin', doLogin);
  bindAction('btnOpenRegister', () => showPage('register'));
  bindAction('btnOpenRecover', () => showPage('recover'));
  bindAction('btnRegister', doRegister);
  bindAction('btnRecover', doRecover);
  bindAction('btnSaveProfile', saveProfile);
  bindAction('btnLogout', logout);
  bindAction('btnOpenStartWorkout', openStartWorkout);
  bindAction('btnTimerStart', startTimer);
  bindAction('btnTimerPause', pauseTimer);
  bindAction('btnTimerReset', resetTimer);
  bindAction('btnSaveWorkout', saveWorkoutSession);
  bindAction('btnRunSimulation', runSimulation);
  bindAction('btnRepeatSimulation', repeatLastSimulation);

  document.querySelectorAll('.btn-menu-logout').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      logout();
    });
  });

  document.querySelectorAll('.btn-open-menu').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      toggleMenu(event.currentTarget);
    });
  });

  document.querySelectorAll('[data-theme]').forEach((element) => {
    element.addEventListener('click', (event) => {
      event.preventDefault();
      const theme = element.getAttribute('data-theme');
      if (theme) {
        setTheme(theme);
        hideMenu();
      }
    });
  });

  document.querySelectorAll('[data-page]').forEach((element) => {
    element.addEventListener('click', (event) => {
      event.preventDefault();
      const page = element.getAttribute('data-page');
      if (page) {
        showPage(page);
        hideMenu();
      }
    });
  });
}

function showPage(page) {
  document.querySelectorAll('.page').forEach((element) => {
    element.classList.add('page-hidden');
  });
  const current = document.querySelector(`.page-${page}`);
  if (current) current.classList.remove('page-hidden');
  document.querySelectorAll('.tab-link').forEach((link) => {
    link.classList.toggle('active', link.getAttribute('data-page') === page);
  });

  const toolbar = document.querySelector('.app-toolbar');
  const menuContainer = document.getElementById('menuContainer');
  const menuPanel = document.getElementById('menuPanel');
  if (toolbar) {
    toolbar.classList.toggle('page-hidden', !currentUser);
  }
  if (menuContainer) {
    menuContainer.classList.toggle('page-hidden', !currentUser);
  }
  if (menuPanel) {
    menuPanel.classList.add('page-hidden');
  }

  if (page === 'home') updateHome();
  if (page === 'workouts') renderWorkoutList();
  if (page === 'simulator') renderSimulator();
  if (page === 'history') renderHistory();
  if (page === 'profile') renderProfile();
}

function toggleMenu(button) {
  if (!button) return;
  const navbar = button.closest('.navbar');
  const panel = navbar ? navbar.querySelector('.menu-panel') : null;
  if (!panel) return;
  panel.classList.toggle('page-hidden');
}

function hideMenu() {
  document.querySelectorAll('.menu-panel').forEach((panel) => panel.classList.add('page-hidden'));
}

function setTheme(theme) {
  const body = document.body;
  body.classList.toggle('dark-mode', theme === 'dark');
  body.classList.toggle('light-mode', theme === 'light');
  localStorage.setItem(STORAGE_THEME, theme);
}

function loadTheme() {
  const saved = localStorage.getItem(STORAGE_THEME) || 'light';
  setTheme(saved);
}

function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_USERS) || '[]');
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
}

function setCurrentUserEmail(email) {
  localStorage.setItem(STORAGE_CURRENT, email);
}

function getCurrentUserEmail() {
  return localStorage.getItem(STORAGE_CURRENT);
}

function getUserByEmail(email) {
  return getUsers().find((user) => user.email.toLowerCase() === email.toLowerCase());
}

function updateCurrentUser(user) {
  const users = getUsers();
  const index = users.findIndex((item) => item.email.toLowerCase() === user.email.toLowerCase());
  if (index >= 0) {
    users[index] = user;
  } else {
    users.push(user);
  }
  saveUsers(users);
  currentUser = user;
  setCurrentUserEmail(user.email);
}

function loadCurrentUser() {
  const email = getCurrentUserEmail();
  if (!email) return;
  const user = getUserByEmail(email);
  if (user) {
    currentUser = user;
  }
}

function showMessage(message, isError = false) {
  if (isError) {
    alert('Erro: ' + message);
  } else {
    alert(message);
  }
}

function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  if (!email || !password) {
    showMessage('Preencha email e senha para entrar.', true);
    return;
  }

  const user = getUserByEmail(email);
  if (!user || user.password !== password) {
    showMessage('Email ou senha inválidos.', true);
    return;
  }

  currentUser = user;
  setCurrentUserEmail(user.email);
  showMessage(`Bem-vindo, ${user.name}!`);
  showPage('home');
}

function doRegister() {
  const name = document.getElementById('registerName').value.trim();
  const email = document.getElementById('registerEmail').value.trim();
  const password = document.getElementById('registerPassword').value.trim();
  const confirm = document.getElementById('registerConfirm').value.trim();
  const banca = document.getElementById('registerBanca').value.trim();
  const cargo = document.getElementById('registerCargo').value.trim();
  const goal = document.getElementById('registerGoal').value.trim();
  const notify = document.getElementById('registerNotify').value === 'true';

  if (!name || !email || !password || !confirm || !banca || !cargo || !goal) {
    showMessage('Todos os campos são obrigatórios.', true);
    return;
  }
  if (password !== confirm) {
    showMessage('As senhas não conferem.', true);
    return;
  }
  if (getUserByEmail(email)) {
    showMessage('Já existe usuário com esse email.', true);
    return;
  }

  const user = {
    name,
    email,
    password,
    banca,
    cargo,
    goal,
    notify,
    workouts: [],
    simulations: [],
    preferences: { banca, cargo, goal, notify },
  };

  updateCurrentUser(user);
  showMessage('Cadastro realizado com sucesso!');
  showPage('home');
}

function doRecover() {
  const email = document.getElementById('recoverEmail').value.trim();
  const password = document.getElementById('recoverPassword').value.trim();
  if (!email || !password) {
    showMessage('Preencha email e a nova senha.', true);
    return;
  }

  const user = getUserByEmail(email);
  if (!user) {
    showMessage('Nenhum usuário encontrado com esse email.', true);
    return;
  }
  user.password = password;
  updateCurrentUser(user);
  showMessage('Senha atualizada. Faça login novamente.');
  showPage('login');
}

function saveProfile() {
  if (!currentUser) return;
  const name = document.getElementById('profileName').value.trim();
  const banca = document.getElementById('profileBanca').value.trim();
  const cargo = document.getElementById('profileCargo').value.trim();
  const goal = document.getElementById('profileGoal').value.trim();
  const notify = document.getElementById('profileNotify').value === 'true';

  if (!name || !banca || !cargo || !goal) {
    showMessage('Preencha todos os campos do perfil.', true);
    return;
  }

  currentUser.name = name;
  currentUser.banca = banca;
  currentUser.cargo = cargo;
  currentUser.goal = goal;
  currentUser.notify = notify;
  currentUser.preferences = { banca, cargo, goal, notify };
  updateCurrentUser(currentUser);
  showMessage('Perfil atualizado com sucesso.');
  updateHome();
}

function logout() {
  currentUser = null;
  localStorage.removeItem(STORAGE_CURRENT);
  timerSeconds = 0;
  clearInterval(timerInterval);
  showPage('login');
}

function renderWorkoutList() {
  const list = document.getElementById('workoutList');
  list.innerHTML = '';
  defaultWorkouts.forEach((workout) => {
    const item = document.createElement('div');
    item.className = 'card workout-card';
    item.innerHTML = `
      <div class="card-header">${workout.name}</div>
      <div class="card-content">
        <p>${workout.exercises.join(' • ')}</p>
        <div class="checkbox-group">
          ${workout.exercises
            .map(
              (exercise) =>
                `<label class="checkbox-item"><input type="checkbox" data-exercise="${exercise}">${exercise}</label>`
            )
            .join('')}
        </div>
      </div>
    `;
    list.appendChild(item);
  });
}

function openStartWorkout() {
  const selected = Array.from(document.querySelectorAll('#workoutList input[type=checkbox]:checked'));
  if (!selected.length) {
    showMessage('Selecione pelo menos um exercício para iniciar o treino.', true);
    return;
  }
  const exercises = selected.map((input) => input.dataset.exercise);
  workoutSession = {
    date: new Date().toISOString(),
    exercises,
    notes: '',
    duration: 0,
  };
  document.getElementById('selectedExercisesList').innerHTML = exercises
    .map((ex) => `<div class="exercise-item">- ${ex}</div>`)
    .join('');
  document.getElementById('workoutNotes').value = '';
  resetTimer();
  showPage('workout-start');
}

function startTimer() {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    timerSeconds += 1;
    updateTimerDisplay();
  }, 1000);
  document.getElementById('btnTimerStart').textContent = 'Em execução';
}

function pauseTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  document.getElementById('btnTimerStart').textContent = 'Continuar';
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerSeconds = 0;
  updateTimerDisplay();
  document.getElementById('btnTimerStart').textContent = 'Iniciar';
}

function updateTimerDisplay() {
  const minutes = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const seconds = String(timerSeconds % 60).padStart(2, '0');
  document.getElementById('timerValue').textContent = `${minutes}:${seconds}`;
}

function saveWorkoutSession() {
  if (!currentUser || !workoutSession) return;
  workoutSession.duration = timerSeconds;
  workoutSession.notes = document.getElementById('workoutNotes').value.trim();
  workoutSession.id = `W-${Date.now()}`;
  currentUser.workouts = currentUser.workouts || [];
  currentUser.workouts.unshift(workoutSession);
  updateCurrentUser(currentUser);
  showMessage('Treino salvo com sucesso!');
  resetTimer();
  showPage('home');
}

function fillSimulationOptions() {
  const simBanca = document.getElementById('simBanca');
  const simCargo = document.getElementById('simCargo');
  const banks = ['Cespe', 'FCC', 'ESAF', 'IBFC'];
  const cargos = ['Agente', 'Técnico', 'Fiscal', 'Soldado'];
  simBanca.innerHTML = banks.map((b) => `<option value="${b}">${b}</option>`).join('');
  simCargo.innerHTML = cargos.map((c) => `<option value="${c}">${c}</option>`).join('');
}

function renderSimulator() {
  if (!currentUser) {
    showPage('login');
    return;
  }
  document.getElementById('simBanca').value = currentUser.banca || 'Cespe';
  document.getElementById('simCargo').value = currentUser.cargo || 'Agente';
  document.getElementById('simPushups').value = '';
  document.getElementById('simAbs').value = '';
  document.getElementById('simRun').value = '';
  document.getElementById('simSwim').value = '';
  document.getElementById('simulationResult').style.display = 'none';
}

function runSimulation() {
  const banca = document.getElementById('simBanca').value;
  const cargo = document.getElementById('simCargo').value;
  const pushups = parseInt(document.getElementById('simPushups').value, 10);
  const abs = parseInt(document.getElementById('simAbs').value, 10);
  const run = parseInt(document.getElementById('simRun').value, 10);
  const swim = parseInt(document.getElementById('simSwim').value, 10);

  if (!banca || !cargo || isNaN(pushups) || isNaN(abs) || isNaN(run) || isNaN(swim)) {
    showMessage('Preencha todos os campos do simulado com valores válidos.', true);
    return;
  }

  const scorePushups = Math.min(25, Math.max(0, (pushups / 25) * 25));
  const scoreAbs = Math.min(25, Math.max(0, (abs / 40) * 25));
  let scoreRun = 0;
  if (run >= 2400) scoreRun = 30;
  else if (run >= 2200) scoreRun = 27;
  else if (run >= 2000) scoreRun = 24;
  else scoreRun = Math.max(0, (run / 2400) * 30);
  const scoreSwim = Math.min(20, Math.max(0, (swim / 2000) * 20));

  const totalScore = Math.round(scorePushups + scoreAbs + scoreRun + scoreSwim);
  const resultText = totalScore >= 85 ? 'Aprovado no simulado' : totalScore >= 70 ? 'Bom desempenho' : 'Precisa evoluir';
  const feedback = totalScore >= 85 ? 'Excelente resultado. Mantenha o ritmo!' : totalScore >= 70 ? 'Bom trabalho, mas dá para melhorar.' : 'Foque no treino e repita o simulado.';

  const simulation = {
    id: `S-${Date.now()}`,
    date: new Date().toISOString(),
    banca,
    cargo,
    pushups,
    abs,
    run,
    swim,
    score: totalScore,
    resultText,
    feedback,
  };
  currentUser.simulations = currentUser.simulations || [];
  currentUser.simulations.unshift(simulation);
  updateCurrentUser(currentUser);
  showSimulationResult(simulation);
  showMessage('Simulado calculado com sucesso.');
}

function showSimulationResult(simulation) {
  const result = document.getElementById('simulationResult');
  result.style.display = 'block';
  result.innerHTML = `
    <div class="card">
      <div class="card-header">Resultado do Simulado</div>
      <div class="card-content">
        <p><strong>Banca:</strong> ${simulation.banca}</p>
        <p><strong>Cargo:</strong> ${simulation.cargo}</p>
        <p><strong>Flexões:</strong> ${simulation.pushups}</p>
        <p><strong>Abdominais:</strong> ${simulation.abs}</p>
        <p><strong>Corrida:</strong> ${simulation.run} m</p>
        <p><strong>Natação:</strong> ${simulation.swim} m</p>
        <p><strong>Pontuação:</strong> ${simulation.score} pontos</p>
        <p><strong>Status:</strong> ${simulation.resultText}</p>
        <p>${simulation.feedback}</p>
      </div>
    </div>
  `;
}

function renderHistory() {
  if (!currentUser) {
    showPage('login');
    return;
  }
  const workoutHistory = document.getElementById('workoutHistory');
  const simulationHistory = document.getElementById('simulationHistory');
  const summary = document.getElementById('historySummary');

  const workouts = currentUser.workouts || [];
  const sims = currentUser.simulations || [];
  summary.textContent = `Você tem ${workouts.length} treinos salvos e ${sims.length} simulados registrados.`;

  workoutHistory.innerHTML = workouts.length
    ? workouts
        .map(
          (workout) => `
          <div class="card history-card">
            <div class="card-header">Treino - ${new Date(workout.date).toLocaleString()}</div>
            <div class="card-content">
              <p><strong>Duração:</strong> ${formatTime(workout.duration)}</p>
              <p><strong>Exercícios:</strong> ${workout.exercises.join(', ')}</p>
              <p><strong>Observações:</strong> ${workout.notes || 'Sem observações'}</p>
            </div>
          </div>`
        )
        .join('')
    : '<p>Nenhum treino salvo ainda.</p>';

  const bestSimulation = sims.reduce((best, item) => (!best || item.score > best.score ? item : best), null);
  const lastSimulation = sims[0] || null;
  let compareText = 'Ainda não há simulações para comparar.';
  if (bestSimulation && lastSimulation && bestSimulation.id !== lastSimulation.id) {
    const diff = lastSimulation.score - bestSimulation.score;
    compareText = `Última simulação: ${lastSimulation.score} pontos. Melhor simulação: ${bestSimulation.score} pontos. Diferença: ${diff >= 0 ? '+' : ''}${diff} pontos.`;
  }

  simulationHistory.innerHTML = sims.length
    ? `
      <div class="card history-card">
        <div class="card-header">Simulados</div>
        <div class="card-content">
          <p>${compareText}</p>
          ${sims
            .map(
              (sim) => `
            <div class="simulation-item">
              <strong>${new Date(sim.date).toLocaleDateString()}</strong> - ${sim.banca} / ${sim.cargo} - ${sim.score} pontos
            </div>`
            )
            .join('')}
        </div>
      </div>`
    : '<p>Nenhuma simulação registrada ainda.</p>';
}

function repeatLastSimulation() {
  if (!currentUser || !currentUser.simulations || !currentUser.simulations.length) {
    showMessage('Não há simulação anterior para repetir.', true);
    return;
  }
  const last = currentUser.simulations[0];
  showPage('simulator');
  document.getElementById('simBanca').value = last.banca;
  document.getElementById('simCargo').value = last.cargo;
  document.getElementById('simPushups').value = last.pushups;
  document.getElementById('simAbs').value = last.abs;
  document.getElementById('simRun').value = last.run;
  document.getElementById('simSwim').value = last.swim || '';
}

function updateHome() {
  if (!currentUser) return;
  document.getElementById('homeGreeting').textContent = `Olá, ${currentUser.name}`;
  const workouts = currentUser.workouts || [];
  const workoutsCount = workouts.length;
  const bestScore = (currentUser.simulations || []).reduce((best, sim) => (!best || sim.score > best ? sim.score : best), 0);

  const homeProgressElement = document.getElementById('homeProgress');
  if (homeProgressElement) {
    homeProgressElement.textContent = `${workoutsCount} treinos concluídos`;
  }
  document.getElementById('homeNextWorkout').textContent = workoutsCount ? 'Continue seu próximo treino' : 'Comece seu primeiro treino';

  document.getElementById('metricWorkouts').textContent = workoutsCount;
  document.getElementById('metricBestScore').textContent = bestScore || '-';
  document.getElementById('progressSummary').textContent = workoutsCount
    ? 'Veja a evolução recente dos seus treinos.'
    : 'Registre um treino para ver o gráfico de evolução aqui.';
  renderProgressChart(workouts.slice(0, 3));
}

function renderProgressChart(workouts) {
  const chartBars = document.getElementById('progressChartBars');
  if (!chartBars) return;
  if (!workouts.length) {
    chartBars.innerHTML = '<div class="chart-empty">Sem dados de treino ainda.</div>';
    return;
  }

  const maxMinutes = Math.max(...workouts.map((workout) => workout.duration || 0), 1);
  chartBars.innerHTML = workouts
    .map((workout) => {
      const minutes = workout.duration || 0;
      const label = workout.date ? new Date(workout.date).toLocaleDateString(undefined, { day: '2-digit', month: '2-digit' }) : '–';
      const height = Math.max(8, Math.round((minutes / maxMinutes) * 100));
      return `
        <div class="chart-bar">
          <div class="chart-bar-inner">
            <div class="chart-bar-fill" style="height: ${height}%"></div>
          </div>
          <span>${minutes}m</span>
          <small>${label}</small>
        </div>`;
    })
    .join('');
}

function renderProfile() {
  if (!currentUser) {
    showPage('login');
    return;
  }
  document.getElementById('profileName').value = currentUser.name;
  document.getElementById('profileEmail').value = currentUser.email;
  document.getElementById('profileBanca').value = currentUser.banca;
  document.getElementById('profileCargo').value = currentUser.cargo;
  document.getElementById('profileGoal').value = currentUser.goal;
  document.getElementById('profileNotify').value = currentUser.notify ? 'true' : 'false';
}

function formatTime(seconds) {
  const min = String(Math.floor(seconds / 60)).padStart(2, '0');
  const sec = String(seconds % 60).padStart(2, '0');
  return `${min}:${sec}`;
}

function renderEditais() {
  const container = document.getElementById('editaisNews');
  if (!container) return;
  container.innerHTML = editalNews.map((item) => `<li>${item}</li>`).join('');
}

document.addEventListener('DOMContentLoaded', initApp);
