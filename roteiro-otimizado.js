// Cache global para otimização
const cache = {
  roteiros: new Map(),
  campanhas: new Map(),
  lastUpdate: 0,
}

// Configurações de performance
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutos
const DEBOUNCE_DELAY = 300
const MAX_HISTORY = 50

// Estado global otimizado
const state = {
  roteiros: {},
  historico: [],
  telaAtual: null,
  campanhaAtual: null,
  searchTerm: "",
}

// Utilitários otimizados
const utils = {
  debounce(func, delay) {
    let timeoutId
    return (...args) => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => func.apply(null, args), delay)
    }
  },

  throttle(func, delay) {
    let lastCall = 0
    return (...args) => {
      const now = Date.now()
      if (now - lastCall >= delay) {
        lastCall = now
        return func.apply(null, args)
      }
    }
  },

  sanitizeHTML(str) {
    const div = document.createElement("div")
    div.textContent = str
    return div.innerHTML
  },

  formatText(text) {
    if (!text) return ""
    return text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>")
  },
}

// Carregamento otimizado de dados
async function carregarDados() {
  const now = Date.now()

  // Usar cache se ainda válido
  if (cache.lastUpdate && now - cache.lastUpdate < CACHE_DURATION) {
    return cache.roteiros
  }

  try {
    // Carregar JSON base
    const response = await fetch("roteiros.json", {
      cache: "no-store",
      headers: {
        "Cache-Control": "no-cache",
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const data = await response.json()

    // Processar e cachear
    const roteiros = {}
    Object.entries(data.marcas || {}).forEach(([campanha, telas]) => {
      Object.values(telas).forEach((tela) => {
        if (tela?.id) {
          roteiros[tela.id] = { ...tela, campanha }
        }
      })
    })

    // Atualizar cache
    cache.roteiros = roteiros
    cache.lastUpdate = now

    return roteiros
  } catch (error) {
    console.error("Erro ao carregar roteiros:", error)

    // Fallback para cache antigo se disponível
    if (cache.roteiros.size > 0) {
      console.warn("Usando cache antigo devido ao erro")
      return cache.roteiros
    }

    throw error
  }
}

// Renderização otimizada
function renderScreen(tela) {
  if (!tela) {
    console.error("Tela não encontrada")
    return
  }

  const flow = document.getElementById("flow")
  if (!flow) return

  // Limpar conteúdo anterior de forma eficiente
  flow.innerHTML = ""

  // Criar container principal
  const container = document.createElement("div")
  container.className = "script-container"
  container.dataset.id = tela.id

  // Título
  const title = document.createElement("h1")
  title.className = "script-title"
  title.textContent = `${tela.title || "Sem título"} (${tela.campanha || "N/A"})`

  // Corpo do texto
  const body = document.createElement("div")
  body.className = "script-body"
  body.innerHTML = utils.formatText(tela.body || "")

  // Wrapper para tabulação
  const tabWrapper = document.createElement("div")
  tabWrapper.className = "tab-wrapper"

  const tabText = document.createElement("div")
  tabText.className = "tab-text"
  tabText.textContent = tela.tab || "Sem tabulação"

  const tabIcon = document.createElement("button")
  tabIcon.className = "tab-icon"
  tabIcon.innerHTML = "✔"
  tabIcon.title = `Tabulação: ${tela.tab || "Sem tabulação"}`
  tabIcon.onclick = () => mostrarTabulacao(tela.tab || "Sem tabulação")

  tabWrapper.appendChild(tabText)
  tabWrapper.appendChild(tabIcon)

  // Montar container
  container.appendChild(title)
  container.appendChild(body)
  container.appendChild(tabWrapper)

  flow.appendChild(container)

  // Renderizar botões de ação
  renderActionButtons(tela)

  // Atualizar histórico de forma eficiente
  if (state.historico[state.historico.length - 1] !== tela.id) {
    state.historico.push(tela.id)

    // Limitar histórico para performance
    if (state.historico.length > MAX_HISTORY) {
      state.historico = state.historico.slice(-MAX_HISTORY)
    }
  }

  state.telaAtual = tela.id

  // Aplicar configurações de fonte
  aplicarConfiguracoesFonte()
}

// Renderização otimizada de botões
function renderActionButtons(tela) {
  const actions = document.getElementById("globalActions")
  if (!actions) return

  actions.innerHTML = ""

  const buttonsContainer = document.createElement("div")
  buttonsContainer.className = "action-buttons"

  // Botão voltar (se não for a primeira tela)
  if (state.historico.length > 1) {
    const voltarBtn = document.createElement("button")
    voltarBtn.className = "action-btn"
    voltarBtn.textContent = "⬅ Voltar"
    voltarBtn.dataset.action = "voltar"
    voltarBtn.onclick = voltar
    buttonsContainer.appendChild(voltarBtn)
  }

  // Botões das opções
  if (tela.buttons && Array.isArray(tela.buttons)) {
    tela.buttons.forEach((button) => {
      const btn = document.createElement("button")
      btn.className = `action-btn ${button.primary ? "primary" : ""}`
      btn.textContent = button.label || "Sem rótulo"
      btn.onclick = () => navegarPara(button.next)
      buttonsContainer.appendChild(btn)
    })
  }

  actions.appendChild(buttonsContainer)
}

// Navegação otimizada
function navegarPara(telaId) {
  if (!telaId || telaId === "fim") {
    finalizarAtendimento()
    return
  }

  const tela = state.roteiros[telaId]
  if (!tela) {
    console.error(`Tela não encontrada: ${telaId}`)
    return
  }

  renderScreen(tela)

  // Atualizar progresso
  if (window.updateProgress) {
    const progress = Math.min(100, (state.historico.length / 10) * 100)
    window.updateProgress(progress)
  }
}

// Função voltar otimizada
function voltar() {
  if (state.historico.length <= 1) return

  // Remove a tela atual
  state.historico.pop()

  // Pega a tela anterior
  const telaAnteriorId = state.historico[state.historico.length - 1]
  const telaAnterior = state.roteiros[telaAnteriorId]

  if (telaAnterior) {
    // Remove do histórico para evitar duplicação
    state.historico.pop()
    renderScreen(telaAnterior)
  }
}

// Finalização otimizada
function finalizarAtendimento() {
  if (window.updateProgress) {
    window.updateProgress(100)
  }

  const flow = document.getElementById("flow")
  if (flow) {
    flow.innerHTML = `
      <div class="script-container">
        <h1 class="script-title">Atendimento Finalizado</h1>
        <div class="script-body">
          <p>✅ Atendimento concluído com sucesso!</p>
          <p>Não esqueça de registrar a tabulação adequada.</p>
        </div>
      </div>
    `
  }

  const actions = document.getElementById("globalActions")
  if (actions) {
    actions.innerHTML = `
      <div class="action-buttons">
        <button class="action-btn primary" onclick="reiniciarAtendimento()">
          🔄 Novo Atendimento
        </button>
      </div>
    `
  }
}

// Reiniciar atendimento
function reiniciarAtendimento() {
  state.historico = []
  state.telaAtual = null

  if (window.updateProgress) {
    window.updateProgress(0)
  }

  iniciarCampanha(state.campanhaAtual)
}

// Tabulação otimizada
function mostrarTabulacao(texto) {
  const modal = document.getElementById("tabModal")
  const modalText = document.getElementById("modalText")

  if (modal && modalText) {
    modalText.textContent = `✔ ${texto}`
    modal.classList.add("active")
  }
}

// Aplicar configurações de fonte
function aplicarConfiguracoesFonte() {
  const bodySize = localStorage.getItem("fontSizeBody") || "18"
  const buttonSize = localStorage.getItem("fontSizeButtons") || "16"

  // Aplicar ao texto do script
  document.querySelectorAll(".script-body").forEach((el) => {
    el.style.fontSize = bodySize + "px"
  })

  // Aplicar aos botões
  document.querySelectorAll(".action-btn").forEach((el) => {
    el.style.fontSize = buttonSize + "px"
  })
}

// Busca otimizada
const buscarRoteiros = utils.debounce((termo) => {
  state.searchTerm = termo.toLowerCase()

  if (!termo.trim()) {
    // Se não há termo, mostrar tela atual ou primeira disponível
    if (state.telaAtual && state.roteiros[state.telaAtual]) {
      renderScreen(state.roteiros[state.telaAtual])
    }
    return
  }

  // Buscar telas que correspondem ao termo
  const resultados = Object.values(state.roteiros).filter(
    (tela) =>
      tela.title?.toLowerCase().includes(state.searchTerm) ||
      tela.body?.toLowerCase().includes(state.searchTerm) ||
      tela.id?.toLowerCase().includes(state.searchTerm),
  )

  if (resultados.length > 0) {
    renderScreen(resultados[0])
  }
}, DEBOUNCE_DELAY)

// Inicialização de campanha
async function iniciarCampanha(campanha = "HABITACIONAL") {
  try {
    state.campanhaAtual = campanha
    state.roteiros = await carregarDados()

    // Encontrar tela inicial (abordagem ou primeira disponível)
    const telaInicial =
      Object.values(state.roteiros).find(
        (tela) => tela.campanha === campanha && (tela.id.includes("abordagem") || tela.id.includes("inicio")),
      ) || Object.values(state.roteiros).find((tela) => tela.campanha === campanha)

    if (telaInicial) {
      state.historico = []
      renderScreen(telaInicial)
    } else {
      console.error(`Nenhuma tela encontrada para a campanha: ${campanha}`)
    }
  } catch (error) {
    console.error("Erro ao inicializar campanha:", error)

    // Mostrar erro para o usuário
    const flow = document.getElementById("flow")
    if (flow) {
      flow.innerHTML = `
        <div class="script-container">
          <h1 class="script-title">Erro ao Carregar</h1>
          <div class="script-body">
            <p>❌ Não foi possível carregar os roteiros.</p>
            <p>Verifique sua conexão e tente novamente.</p>
          </div>
        </div>
      `
    }
  }
}

// Event listeners otimizados
document.addEventListener("DOMContentLoaded", () => {
  // Busca
  const searchInput = document.getElementById("searchInput")
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      buscarRoteiros(e.target.value)
    })
  }

  // Modal
  const modal = document.getElementById("tabModal")
  const closeModal = document.getElementById("closeModal")

  if (closeModal && modal) {
    closeModal.addEventListener("click", () => {
      modal.classList.remove("active")
    })
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        modal.classList.remove("active")
      }
    })
  }

  // Inicializar campanha padrão
  iniciarCampanha()
})

// Expor funções globais necessárias
window.navegarPara = navegarPara
window.voltar = voltar
window.mostrarTabulacao = mostrarTabulacao
window.reiniciarAtendimento = reiniciarAtendimento
window.iniciarCampanha = iniciarCampanha
window.renderScreen = renderScreen
