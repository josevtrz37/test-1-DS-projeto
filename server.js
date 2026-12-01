// Servidor da Loja do Zé
// O navegador conversa com ESTE servidor (mesma origem, então não há CORS).
// Só o servidor conversa com o Neon, e a senha do banco nunca chega ao navegador.
const http = require('http')
const fs = require('fs')
const path = require('path')
const { executarQueryNeon } = require('./script_db_quantum.js')

const PORTA = process.env.PORT || 3001

const arquivos = {
    '/': { arquivo: 'index.html', tipo: 'text/html; charset=utf-8' },
    '/index.html': { arquivo: 'index.html', tipo: 'text/html; charset=utf-8' },
    '/app.js': { arquivo: 'app.js', tipo: 'text/javascript; charset=utf-8' },
    '/style.css': { arquivo: 'style.css', tipo: 'text/css; charset=utf-8' }
}

function responderJSON(res, status, dados) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(dados))
}

function lerCorpo(req) {
    return new Promise((resolve, reject) => {
        let corpo = ''
        req.on('data', pedaco => corpo += pedaco)
        req.on('end', () => {
            try { resolve(JSON.parse(corpo || '{}')) }
            catch (erro) { reject(erro) }
        })
    })
}

const servidor = http.createServer(async (req, res) => {
    // GET /api/produtos -> lista os produtos
    if (req.url === '/api/produtos' && req.method === 'GET') {
        const linhas = await executarQueryNeon('SELECT * FROM produto ORDER BY id_produto')
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao consultar o banco' })
        return responderJSON(res, 200, linhas)
    }

    // POST /api/produtos -> cadastra um produto novo
    if (req.url === '/api/produtos' && req.method === 'POST') {
        let corpo
        try { corpo = await lerCorpo(req) }
        catch { return responderJSON(res, 400, { erro: 'JSON inválido' }) }

        const nome = (corpo.nome || '').trim()
        const descricao = (corpo.descricao || '').trim()
        const preco = parseFloat(corpo.preco)

        if (!nome || isNaN(preco)) {
            return responderJSON(res, 400, { erro: 'Informe o nome e o preço' })
        }

        const linhas = await executarQueryNeon(
            'INSERT INTO produto (nome, "descrição", preco) VALUES ($1, $2, $3) RETURNING *',
            [nome, descricao, preco]
        )
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao inserir no banco' })
        return responderJSON(res, 201, linhas[0])
    }

    // PUT /api/produtos/:id -> edita um produto existente
    if (req.url.startsWith('/api/produtos/') && req.method === 'PUT') {
        const id = req.url.split('/')[3]
        if (!id) return responderJSON(res, 400, { erro: 'Informe o ID do produto' })

        let corpo
        try { corpo = await lerCorpo(req) }
        catch { return responderJSON(res, 400, { erro: 'JSON inválido' }) }

        const nome = (corpo.nome || '').trim()
        const descricao = (corpo.descricao || '').trim()
        const preco = parseFloat(corpo.preco)

        if (!nome || isNaN(preco)) {
            return responderJSON(res, 400, { erro: 'Informe o novo nome e preço' })
        }

        const linhas = await executarQueryNeon(
            'UPDATE produto SET nome = $1, "descrição" = $2, preco = $3 WHERE id_produto = $4 RETURNING *',
            [nome, descricao, preco, id]
        )
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao atualizar no banco' })
        if (linhas.length === 0) return responderJSON(res, 404, { erro: 'Produto não encontrado' })
        return responderJSON(res, 200, linhas[0])
    }

    // POST /api/excluirprodutos -> exclui um produto
    if (req.url === '/api/excluirprodutos' && req.method === 'POST') {
        let corpo 
        try { corpo = await lerCorpo(req) }
        catch { return responderJSON(res, 400, { erro: 'ID null' }) }

        const conteudo = (corpo.id_produto || '')
        if (!conteudo) return responderJSON(res, 400, { erro: 'Informe o ID' })
        
        const linhas = await executarQueryNeon(
            'DELETE FROM produto WHERE id_produto = $1 RETURNING *', 
            [conteudo]
        )
       
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao deletar no banco' })
        return responderJSON(res, 200, linhas[0])
    }

    // Arquivos da página
    const rota = arquivos[req.url]
    if (rota) {
        res.writeHead(200, { 'Content-Type': rota.tipo })
        return fs.createReadStream(path.join(__dirname, rota.arquivo)).pipe(res)
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Página não encontrada')
})

module.exports = servidor

if (require.main === module) {
    servidor.listen(PORTA, () => {
        console.log(`Loja do Zé rodando em http://localhost:${PORTA}`)
    })
}
