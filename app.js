// Este arquivo roda no Navegador (Cliente)
// Ele não fala com o NEON: Chama as rotas /api do nosso server.js

const lista = document.getElementById('lista-produtos')
const formulario = document.getElementById('form-produto')
const campoNome = document.getElementById('nome')
const campoDescricao = document.getElementById('descricao')
const campoPreco = document.getElementById('preco')
const mensagem = document.getElementById('mensagem')

let produtos = []
let idEmEdicao = null

async function carregarprodutos() {
    lista.innerHTML = '<li class="lista-vazia">Carregando....</li>'
    try {
        const resposta = await fetch('/api/produtos')
        produtos = await resposta.json()

        if (!resposta.ok) throw new Error(produtos.erro || 'Erro ao carregar')
        renderizarLista()
    }
    catch (error) {
        mensagem.textContent = `Erro: ${error.message}`
    }
}

function renderizarLista() {
    lista.innerHTML = ''
    if (produtos.length === 0) {
        lista.innerHTML = '<li class="lista-vazia">Nenhum produto cadastrado!</li>'
        return
    }
    for (const produto of produtos) {
        lista.appendChild(
            produto.id_produto === idEmEdicao ? criarItemEdicao(produto) : criarItemVisualizacao(produto)
        )
    }
}

function criarItemVisualizacao(produto) {
    const item = document.createElement('li')
    item.className = 'produto-item'

    const info = document.createElement('span')
    info.className = 'produto-info'
    info.innerHTML = `<span class="produto-id">#${produto.id_produto}</span> <strong>${produto.nome}</strong> - R$ ${Number(produto.preco).toFixed(2)} ${produto['descrição'] ? `(${produto['descrição']})` : ''}`

    const btnEditar = document.createElement('button')
    btnEditar.textContent = 'Editar'
    btnEditar.className = 'btn btn-editar'
    btnEditar.addEventListener('click', () => {
        idEmEdicao = produto.id_produto
        renderizarLista()
    })

    const btnExcluir = document.createElement('button')
    btnExcluir.textContent = 'Excluir'
    btnExcluir.className = 'btn btn-excluir'
    btnExcluir.addEventListener('click', () => {
        excluirproduto(produto.id_produto)
    })

    const acoes = document.createElement('div')
    acoes.className = 'produto-acoes'

    acoes.append(btnEditar, btnExcluir)
    item.append(info, acoes)
    return item
}

async function excluirproduto(id_excluirproduto) {
    try {
        const resposta = await fetch('/api/excluirprodutos', {
            method: 'POST',
            headers: { 'Content-type': 'application/json' },
            body: JSON.stringify({ id_produto: id_excluirproduto })
        })
        const dados = await resposta.json()

        if (resposta.ok) {
            mostrarMensagem(`Produto "${dados.nome}" excluído!`)
            carregarprodutos()
        }
        else {
            mostrarMensagem(`Erro: ${dados.erro}`, 'erro')
        }
    }
    catch (erro) {
        mostrarMensagem(`Erro de conexão: ${erro.message}`, 'erro')
    }
}

formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault()

    try {
        const resposta = await fetch('/api/produtos', {
            method: 'POST',
            headers: { 'Content-type': 'application/json' },
            body: JSON.stringify({
                nome: campoNome.value,
                descricao: campoDescricao.value,
                preco: campoPreco.value
            })
        })
        const dados = await resposta.json()

        if (resposta.ok) {
            mostrarMensagem(`Produto "${dados.nome}" cadastrado!`)
            formulario.reset()
            carregarprodutos()
        }
        else {
            mostrarMensagem(`Erro: ${dados.erro}`, 'erro')
        }
    } catch (erro) {
        mostrarMensagem(`Erro de conexão: ${erro.message}`, 'erro')
    }
})

function criarItemEdicao(produto) {
    const item = document.createElement('li')
    item.className = 'produto-item produto-item-edicao'

    const inputNome = document.createElement('input')
    inputNome.type = 'text'
    inputNome.value = produto.nome
    inputNome.className = 'input-edicao'

    const inputDescricao = document.createElement('input')
    inputDescricao.type = 'text'
    inputDescricao.value = produto['descrição'] || ''
    inputDescricao.className = 'input-edicao'

    const inputPreco = document.createElement('input')
    inputPreco.type = 'number'
    inputPreco.step = '0.01'
    inputPreco.value = produto.preco
    inputPreco.className = 'input-edicao'

    const btnSalvar = document.createElement('button')
    btnSalvar.textContent = 'Salvar'
    btnSalvar.className = 'btn btn-salvar'
    btnSalvar.addEventListener('click', () => salvarEdicao(produto, inputNome.value, inputDescricao.value, inputPreco.value))

    const btnCancelar = document.createElement('button')
    btnCancelar.textContent = 'Cancelar'
    btnCancelar.className = 'btn btn-cancelar'
    btnCancelar.addEventListener('click', () => {
        idEmEdicao = null
        renderizarLista()
    })

    const acoes = document.createElement('div')
    acoes.className = 'produto-acoes'
    acoes.append(btnSalvar, btnCancelar)
    item.append(inputNome, inputDescricao, inputPreco, acoes)
    inputNome.focus()
    return item
}

async function salvarEdicao(produto, novoNome, novaDescricao, novoPreco) {
    if (!novoNome.trim() || isNaN(parseFloat(novoPreco))) {
        mostrarMensagem('O nome e o preço são obrigatórios.', 'erro')
        return
    }

    try {
        const resposta = await fetch(`/api/produtos/${produto.id_produto}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nome: novoNome,
                descricao: novaDescricao,
                preco: novoPreco
            })
        })
        const dados = await resposta.json()

        if (resposta.ok) {
            idEmEdicao = null
            mostrarMensagem(`Produto "${dados.nome}" atualizado!`)
            carregarprodutos()
        } else {
            mostrarMensagem(`Erro: ${dados.erro}`, 'erro')
        }
    } catch (erro) {
        mostrarMensagem(`Erro ao salvar edição: ${erro.message}`, 'erro')
    }
}

function mostrarMensagem(texto, tipo = 'sucesso') {
    mensagem.textContent = texto
    mensagem.className = `mensagem mensagem-${tipo}`
}

carregarprodutos()
