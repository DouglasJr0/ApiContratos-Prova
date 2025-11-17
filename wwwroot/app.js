const API_URL = "/api/contratos";

let contratosCache = [];
// Variáveis globais para os gráficos
let chartStatus = null;
let chartVencimentos = null;

// --------- UTILITÁRIOS ---------

function formatarData(valor) {
    if (!valor) return "";
    const partes = valor.split("T")[0].split("-");
    if (partes.length !== 3) return valor;
    const [ano, mes, dia] = partes;
    return `${dia.padStart(2, "0")}/${mes.padStart(2, "0")}/${ano}`;
}

function calcularClasseStatus(contrato) {
    if (!contrato.dataVencimento) return "";
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const [ano, mes, dia] = contrato.dataVencimento.split("T")[0].split("-").map(Number);
    let venc = new Date(ano, mes - 1, dia);

    if (contrato.renovacaoAutomatica) {
        while (venc < hoje) {
            venc.setFullYear(venc.getFullYear() + 1);
        }
    }

    const diffDias = Math.round((venc - hoje) / (1000 * 60 * 60 * 24));
    if (diffDias < 0) return "table-danger"; 
    if (diffDias <= 7) return "table-warning"; 
    return "table-success"; 
}

function badgeSimNao(valor) {
    if (valor === true) {
        return '<span class="badge-status badge-sim">Sim</span>';
    }
    return '<span class="badge-status badge-nao">Não</span>';
}

// --------- GRÁFICOS E DASHBOARD ---------

function renderizarGraficos(lista) {
    // Verifica se o Chart.js foi carregado
    if (typeof Chart === 'undefined') return;

    const ativos = lista.filter(c => c.ativo).length;
    const inativos = lista.length - ativos;

    // Destroi gráfico antigo se existir
    if (chartStatus) chartStatus.destroy();
    
    const ctxStatus = document.getElementById('graficoStatus');
    if (ctxStatus) {
        chartStatus = new Chart(ctxStatus, {
            type: 'doughnut',
            data: {
                labels: ['Ativos', 'Vencidos/Inativos'],
                datasets: [{ 
                    data: [ativos, inativos], 
                    backgroundColor: ['#198754', '#dc3545'] 
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }

    // Gráfico de Barras
    const meses = {};
    const hoje = new Date();
    // Cria chaves para os próximos 6 meses
    for(let i=0; i<6; i++) {
        const d = new Date(hoje.getFullYear(), hoje.getMonth() + i, 1);
        meses[d.toLocaleDateString('pt-BR', { month: 'short' })] = 0;
    }

    lista.forEach(c => {
        if (c.dataVencimento && c.ativo) {
            const d = new Date(c.dataVencimento);
            const chave = d.toLocaleDateString('pt-BR', { month: 'short' });
            if (meses.hasOwnProperty(chave)) meses[chave]++;
        }
    });

    if (chartVencimentos) chartVencimentos.destroy();
    
    const ctxVenc = document.getElementById('graficoVencimentos');
    if (ctxVenc) {
        chartVencimentos = new Chart(ctxVenc, {
            type: 'bar',
            data: {
                labels: Object.keys(meses),
                datasets: [{ 
                    label: 'Vencimentos', 
                    data: Object.values(meses), 
                    backgroundColor: '#0d6efd' 
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }
}

function atualizarDashboard(lista) {
    const total = lista.length;
    const ativos = lista.filter(c => c.ativo).length;
    const renova = lista.filter(c => c.renovacaoAutomatica).length;
    
    const hoje = new Date();
    hoje.setHours(0,0,0,0);
    const dataLimite = new Date();
    dataLimite.setDate(hoje.getDate() + 30);

    const vencendo = lista.filter(c => {
        if(!c.dataVencimento) return false;
        const p = c.dataVencimento.split("T")[0].split("-");
        const v = new Date(p[0], p[1]-1, p[2]);
        return v >= hoje && v <= dataLimite;
    }).length;

    // Atualiza os números na tela
    const elTotal = document.getElementById("dashTotal");
    if(elTotal) elTotal.innerText = total;
    
    const elAtivos = document.getElementById("dashAtivos");
    if(elAtivos) elAtivos.innerText = ativos;
    
    const elVencendo = document.getElementById("dashVencendo");
    if(elVencendo) elVencendo.innerText = vencendo;
    
    const elRenova = document.getElementById("dashRenovacao");
    if(elRenova) elRenova.innerText = renova;

    renderizarGraficos(lista);
}

// --------- RENDERIZAÇÃO ---------

function renderTabela(lista) {
    const tbody = document.getElementById("tabelaContratos");
    tbody.innerHTML = "";

    if (!lista || lista.length === 0) {
        const row = document.createElement("tr");
        row.innerHTML = `<td colspan="9" class="tabela-vazia text-center py-3">Nenhum contrato encontrado.</td>`;
        tbody.appendChild(row);
        return;
    }

    lista.forEach((contrato) => {
        const tr = document.createElement("tr");
        const classeStatus = calcularClasseStatus(contrato);
        if (classeStatus) tr.classList.add(classeStatus);

        tr.innerHTML = `
            <td>
                <div class="action-buttons">
                    <button class="btn btn-icon btn-edit" data-id="${contrato.id}" title="Editar">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-icon btn-delete" data-id="${contrato.id}" title="Excluir">
                        <i class="bi bi-trash"></i>
                    </button>
                    <button class="btn btn-icon btn-view" data-id="${contrato.id}" title="Visualizar">
                        <i class="bi bi-eye"></i>
                    </button>
                </div>
            </td>
            <td>${contrato.id}</td>
            <td>${contrato.numero}</td>
            <td>${contrato.cliente}</td>
            <td>${formatarData(contrato.dataInicio)}</td>
            <td>${formatarData(contrato.dataVencimento)}</td>
            <td>${badgeSimNao(contrato.renovacaoAutomatica)}</td>
            <td>${badgeSimNao(contrato.ativo)}</td>
            <td>${contrato.descricao ?? ""}</td>
        `;
        tbody.appendChild(tr);
    });
}

// --------- API ---------

async function carregarContratos() {
    try {
        const resp = await fetch(API_URL);
        if (!resp.ok) throw new Error("Erro ao carregar contratos");
        const dados = await resp.json();
        contratosCache = Array.isArray(dados) ? dados : [];
        
        renderTabela(contratosCache);
        
        atualizarDashboard(contratosCache); 
        
    } catch (err) {
        console.error(err);
    }
}

async function salvarContrato(event) {
    event.preventDefault();

    const id = document.getElementById("cadId").value;
    const numero = document.getElementById("cadNumero").value.trim();
    const cliente = document.getElementById("cadCliente").value.trim();
    const dataInicio = document.getElementById("cadDataInicio").value;
    const dataVencimento = document.getElementById("cadDataVencimento").value;
    const renovacaoAutomatica = document.getElementById("cadRenovacao").checked;
    const descricao = document.getElementById("cadDescricao").value.trim();

    if (!numero || !cliente) {
        alert("Preencha pelo menos Número e Cliente.");
        return;
    }

    const contratoObj = {
        id: id ? parseInt(id) : 0,
        numero,
        cliente,
        dataInicio: dataInicio || null,
        dataVencimento: dataVencimento || null,
        renovacaoAutomatica,
        descricao
    };

    try {
        let resp;
        if(id) {
             resp = await fetch(`${API_URL}/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(contratoObj)
            });
        } else {
            resp = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(contratoObj)
            });
        }

        if (!resp.ok) {
            const erro = await resp.json().catch(() => ({}));
            throw new Error(erro.message || "Erro ao salvar contrato.");
        }

        await carregarContratos(); 
        limparCadastro();
        alert(id ? "Contrato atualizado!" : "Contrato salvo!");
    } catch (err) {
        console.error(err);
        alert(err.message || "Erro ao salvar contrato.");
    }
}

async function deletarContrato(id) {
    if (!confirm(`Tem certeza que deseja excluir o contrato ${id}?`)) return;

    try {
        const resp = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
        if (!resp.ok) {
            const erro = await resp.json().catch(() => ({}));
            throw new Error(erro.message || "Erro ao excluir contrato.");
        }
        await carregarContratos(); // Atualiza tabela e gráficos
        alert(`Contrato ${id} removido com sucesso.`);
    } catch (err) {
        console.error(err);
        alert(err.message || "Erro ao excluir contrato.");
    }
}

// --------- BUSCA & FORM ---------

function buscarPorId(event) {
    event.preventDefault();
    const idStr = document.getElementById("buscaId").value.trim();

    if (!idStr) {
        renderTabela(contratosCache);
        return;
    }

    const lista = contratosCache.filter(
        (c) => String(c.id) === String(idStr)
    );
    renderTabela(lista);
}

function limparBusca() {
    document.getElementById("buscaId").value = "";
    renderTabela(contratosCache);
}

function limparCadastro() {
    document.getElementById("formCadastro").reset();
    document.getElementById("cadId").value = "";
}

function preencherFormulario(contrato) {
    document.getElementById("cadId").value = contrato.id;
    document.getElementById("cadNumero").value = contrato.numero;
    document.getElementById("cadCliente").value = contrato.cliente;
    document.getElementById("cadDataInicio").value = contrato.dataInicio
        ? contrato.dataInicio.split("T")[0]
        : "";
    document.getElementById("cadDataVencimento").value =
        contrato.dataVencimento
            ? contrato.dataVencimento.split("T")[0]
            : "";
    document.getElementById("cadRenovacao").checked = !!contrato.renovacaoAutomatica;
    document.getElementById("cadDescricao").value = contrato.descricao ?? "";
    
    // Rola a página até o formulário para facilitar a edição
    document.querySelector('.app-title').scrollIntoView({ behavior: 'smooth' });
}

// --------- EVENTOS ---------

document.addEventListener("DOMContentLoaded", () => {
    carregarContratos();

    // Form Cadastro
    document.getElementById("formCadastro").addEventListener("submit", salvarContrato);
    document.getElementById("btnLimparCadastro").addEventListener("click", limparCadastro);

    // Form Busca
    document.getElementById("formBusca").addEventListener("submit", buscarPorId);
    document.getElementById("btnLimparBusca").addEventListener("click", limparBusca);

    // Botão Atualizar
    document.getElementById("btnAtualizar").addEventListener("click", carregarContratos);

    // Cliques na Tabela (Editar/Excluir)
    const tbody = document.getElementById("tabelaContratos");
    tbody.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;

        const id = btn.getAttribute("data-id");
        if (!id) return;

        if (btn.classList.contains("btn-delete")) {
            deletarContrato(id);
        }
        else if (btn.classList.contains("btn-edit") || btn.classList.contains("btn-view")) {
            const contrato = contratosCache.find(
                (c) => String(c.id) === String(id)
            );
            if (contrato) preencherFormulario(contrato);
        }
    });
});