// Este arquivo roda no Navegador (Cliente)
// Ele não fala com o NEON: Chama as rotas /api do nosso server.js

const lista = document.getElementById('lista-categorias')
const formulario = document.getElementById('form-categoria')
const campoDescricao = document.getElementById('descricao')
const mensagem = document.getElementById('mensagem')

let categorias = []
let idEmEdicao = null

async function carregarCategorias() {
    lista.innerHTML = '<li class="lista-vazia">Carregando....</li>'
    try {
        const resposta = await fetch('/api/categorias')
        categorias = await resposta.json()

        if (!resposta.ok) throw new Error(categorias.error || 'Erro ao carregar')
        renderizarLista()
    }
    catch (error) {
        mensagem.textContent = `Erro: ${error.message}`
    }
}

function renderizarLista() {
    lista.innerHTML = ''
    if (categorias.length === 0) {
        lista.innerHTML = '<li class="lista-vazia">Nenhuma categoria cadastrada!</li>'
        return
    }
    for (const categoria of categorias) {
        lista.appendChild(
            categoria.id_categoria === idEmEdicao ? criarItemEdicao(categoria) : criarItemVisualizacao(categoria)
        )
    }
}

function criarItemVisualizacao(categoria) {
    const item = document.createElement('li')
    item.className = 'categoria-item'

    const info = document.createElement('span')
    info.className = 'categoria-info'
    info.innerHTML = `<span class="categoria-id">#${categoria.id_categoria}</span> ${categoria.descricao}`

    const btnEditar = document.createElement('button')
    btnEditar.textContent = 'Editar'
    btnEditar.className = 'btn btn-editar'
    btnEditar.addEventListener('click', () => {
        idEmEdicao = categoria.id_categoria
        renderizarLista()
    })

    const btnExcluir = document.createElement('button')
    btnExcluir.textContent = 'Excluir'
    btnExcluir.className = 'btn btn-excluir'
    btnExcluir.addEventListener('click', () => {
        excluirCategoria(categoria.id_categoria)
    })

    const acoes = document.createElement('div')
    acoes.className = 'categoria-acoes'

    acoes.append(btnEditar, btnExcluir)
    item.append(info, acoes)
    return item
}

async function excluirCategoria(id_excluirCategoria) {
    try {
        const resposta = await fetch('/api/excluirCategorias', {
            method: 'POST',
            headers: { 'Content-type': 'application/json' },
            body: JSON.stringify({ id_categoria: id_excluirCategoria })
        })
        const dados = await resposta.json()

        if (resposta.ok) {
            mostrarMensagem(`Categoria "${dados.descricao}" Excluida!`)
            campoDescricao.value = ''
            carregarCategorias()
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
        const resposta = await fetch('/api/categorias', {
            method: 'POST',
            headers: { 'Content-type': 'application/json' },
            body: JSON.stringify({ descricao: campoDescricao.value })
        })
        const dados = await resposta.json()

        if (resposta.ok) {
            mostrarMensagem(`Categoria "${dados.descricao}" cadastrada!`)
            campoDescricao.value = ''
            carregarCategorias()
        }
        else {
            mostrarMensagem(`Erro: ${dados.erro}`, 'erro')
        }
    } catch (erro) {
        mostrarMensagem(`Erro de conexão: ${erro.message}`, 'erro')
    }
})

function criarItemEdicao(categoria) {
    const item = document.createElement('li')
    item.className = 'categoria-item categoria-item-edicao'

    const input = document.createElement('input')
    input.type = 'text'
    input.value = categoria.descricao
    input.className = 'input-edicao'

    const btnSalvar = document.createElement('button')
    btnSalvar.textContent = 'Salvar'
    btnSalvar.className = 'btn btn-salvar'
    btnSalvar.addEventListener('click', () => salvarEdicao(categoria, input.value))

    const btnCancelar = document.createElement('button')
    btnCancelar.textContent = 'Cancelar'
    btnCancelar.className = 'btn btn-cancelar'
    btnCancelar.addEventListener('click', () => {
        idEmEdicao = null
        renderizarLista()
    })

    const acoes = document.createElement('div')
    acoes.className = 'categoria-acoes'
    acoes.append(btnSalvar, btnCancelar)
    item.append(input, acoes)
    input.focus()
    return item
}

async function salvarEdicao(categoria, novaDescricao) {
    if (!novaDescricao.trim()) {
        mostrarMensagem('A descrição não pode ficar vazia.', 'erro')
        return
    }

    try {
        const resposta = await fetch(`/api/categorias/${categoria.id_categoria}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ descricao: novaDescricao })
        })
        const dados = await resposta.json()

        if (resposta.ok) {
            idEmEdicao = null
            mostrarMensagem(`Categoria atualizada para "${dados.descricao}"!`)
            carregarCategorias()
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

carregarCategorias()

// ==================== PRODUTOS ====================

const listaProdutos = document.getElementById('lista-produtos')
const formularioProduto = document.getElementById('form-produto')
const campoProdutoNome = document.getElementById('produto-nome')
const campoProdutoDescricao = document.getElementById('produto-descricao')
const campoProdutoPreco = document.getElementById('produto-preco')
const campoProdutoValidade = document.getElementById('produto-validade')
const mensagemProduto = document.getElementById('mensagem-produto')

let produtos = []
let idProdutoEmEdicao = null

function formatarDataInput(valor) {
    if (!valor) return ''
    return String(valor).split('T')[0]
}

function formatarDataExibicao(valor) {
    if (!valor) return 'Sem validade'
    const iso = formatarDataInput(valor)
    const partes = iso.split('-')
    if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`
    return iso
}

async function carregarProdutos() {
    listaProdutos.innerHTML = '<li class="lista-vazia">Carregando....</li>'
    try {
        const resposta = await fetch('/api/produtos')
        produtos = await resposta.json()

        if (!resposta.ok) throw new Error(produtos.erro || 'Erro ao carregar produtos')
        renderizarListaProdutos()
    }
    catch (error) {
        mensagemProduto.textContent = `Erro: ${error.message}`
    }
}

function renderizarListaProdutos() {
    listaProdutos.innerHTML = ''
    if (produtos.length === 0) {
        listaProdutos.innerHTML = '<li class="lista-vazia">Nenhum produto cadastrado!</li>'
        return
    }
    for (const produto of produtos) {
        listaProdutos.appendChild(
            produto.id_produto === idProdutoEmEdicao ? criarItemEdicaoProduto(produto) : criarItemVisualizacaoProduto(produto)
        )
    }
}

function criarItemVisualizacaoProduto(produto) {
    const item = document.createElement('li')
    item.className = 'categoria-item'

    const info = document.createElement('span')
    info.className = 'categoria-info'
    const precoFormatado = Number(produto.preco).toFixed(2)
    const validadeFormatada = formatarDataExibicao(produto.validade)
    info.innerHTML = `<span class="categoria-id">#${produto.id_produto}</span> <strong>${produto.nome}</strong> - ${produto.descricao || ''} | R$ ${precoFormatado} | Val: ${validadeFormatada}`

    const btnEditar = document.createElement('button')
    btnEditar.textContent = 'Editar'
    btnEditar.className = 'btn btn-editar'
    btnEditar.addEventListener('click', () => {
        idProdutoEmEdicao = produto.id_produto
        renderizarListaProdutos()
    })

    const btnExcluir = document.createElement('button')
    btnExcluir.textContent = 'Excluir'
    btnExcluir.className = 'btn btn-excluir'
    btnExcluir.addEventListener('click', () => {
        excluirProduto(produto.id_produto)
    })

    const acoes = document.createElement('div')
    acoes.className = 'categoria-acoes'

    acoes.append(btnEditar, btnExcluir)
    item.append(info, acoes)
    return item
}

async function excluirProduto(id_excluirProduto) {
    try {
        const resposta = await fetch('/api/excluirProdutos', {
            method: 'POST',
            headers: { 'Content-type': 'application/json' },
            body: JSON.stringify({ id_produto: id_excluirProduto })
        })
        const dados = await resposta.json()

        if (resposta.ok) {
            mostrarMensagemProduto(`Produto "${dados.nome}" Excluido!`)
            carregarProdutos()
        }
        else {
            mostrarMensagemProduto(`Erro: ${dados.erro}`, 'erro')
        }
    }
    catch (erro) {
        mostrarMensagemProduto(`Erro de conexão: ${erro.message}`, 'erro')
    }
}

formularioProduto.addEventListener('submit', async (evento) => {
    evento.preventDefault()

    try {
        const resposta = await fetch('/api/produtos', {
            method: 'POST',
            headers: { 'Content-type': 'application/json' },
            body: JSON.stringify({
                nome: campoProdutoNome.value,
                descricao: campoProdutoDescricao.value,
                preco: campoProdutoPreco.value,
                validade: campoProdutoValidade.value
            })
        })
        const dados = await resposta.json()

        if (resposta.ok) {
            mostrarMensagemProduto(`Produto "${dados.nome}" cadastrado!`)
            formularioProduto.reset()
            carregarProdutos()
        }
        else {
            mostrarMensagemProduto(`Erro: ${dados.erro}`, 'erro')
        }
    } catch (erro) {
        mostrarMensagemProduto(`Erro de conexão: ${erro.message}`, 'erro')
    }
})

function criarItemEdicaoProduto(produto) {
    const item = document.createElement('li')
    item.className = 'categoria-item categoria-item-edicao'

    const campos = document.createElement('div')
    campos.className = 'campos-edicao-produto'

    const inputNome = document.createElement('input')
    inputNome.type = 'text'
    inputNome.value = produto.nome || ''
    inputNome.placeholder = 'Nome'
    inputNome.className = 'input-edicao'

    const inputDescricao = document.createElement('input')
    inputDescricao.type = 'text'
    inputDescricao.value = produto.descricao || ''
    inputDescricao.placeholder = 'Descrição'
    inputDescricao.className = 'input-edicao'

    const inputPreco = document.createElement('input')
    inputPreco.type = 'number'
    inputPreco.step = '0.01'
    inputPreco.value = produto.preco ?? ''
    inputPreco.placeholder = 'Preço'
    inputPreco.className = 'input-edicao'

    const inputValidade = document.createElement('input')
    inputValidade.type = 'date'
    inputValidade.value = formatarDataInput(produto.validade)
    inputValidade.className = 'input-edicao'

    campos.append(inputNome, inputDescricao, inputPreco, inputValidade)

    const btnSalvar = document.createElement('button')
    btnSalvar.textContent = 'Salvar'
    btnSalvar.className = 'btn btn-salvar'
    btnSalvar.addEventListener('click', () => salvarEdicaoProduto(produto, {
        nome: inputNome.value,
        descricao: inputDescricao.value,
        preco: inputPreco.value,
        validade: inputValidade.value
    }))

    const btnCancelar = document.createElement('button')
    btnCancelar.textContent = 'Cancelar'
    btnCancelar.className = 'btn btn-cancelar'
    btnCancelar.addEventListener('click', () => {
        idProdutoEmEdicao = null
        renderizarListaProdutos()
    })

    const acoes = document.createElement('div')
    acoes.className = 'categoria-acoes'
    acoes.append(btnSalvar, btnCancelar)
    item.append(campos, acoes)
    inputNome.focus()
    return item
}

async function salvarEdicaoProduto(produto, novosDados) {
    if (!novosDados.nome.trim()) {
        mostrarMensagemProduto('O nome não pode ficar vazio.', 'erro')
        return
    }
    if (novosDados.preco === '' || novosDados.preco === null) {
        mostrarMensagemProduto('O preço não pode ficar vazio.', 'erro')
        return
    }

    try {
        const resposta = await fetch(`/api/produtos/${produto.id_produto}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(novosDados)
        })
        const dados = await resposta.json()

        if (resposta.ok) {
            idProdutoEmEdicao = null
            mostrarMensagemProduto(`Produto atualizado para "${dados.nome}"!`)
            carregarProdutos()
        } else {
            mostrarMensagemProduto(`Erro: ${dados.erro}`, 'erro')
        }
    } catch (erro) {
        mostrarMensagemProduto(`Erro ao salvar edição: ${erro.message}`, 'erro')
    }
}

function mostrarMensagemProduto(texto, tipo = 'sucesso') {
    mensagemProduto.textContent = texto
    mensagemProduto.className = `mensagem mensagem-${tipo}`
}

carregarProdutos()
