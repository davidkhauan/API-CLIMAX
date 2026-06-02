const test = require ('node:test')
const assert = require ('node:assert')
const app = require ('../src/app')

let server
let baseUrl

test.before (() => {
  return new Promise ((resolve) => {
    server = app.listen (0, () => {
      const port = server.address().port

      baseUrl = `http://localhost:${port}`

      resolve()
    });
  });
});


test.after (() => {
  return new Promise ((resolve) => {
    server.close (resolve)
  })
})

test ('GET /api/v1/clima/:nome_cidade - Sucesso para cidade válida', async () => {
  const res = await fetch (`${baseUrl}/api/v1/clima/Fortaleza`)
  assert.strictEqual (res.status, 200)

  const data = await res.json()
  assert.strictEqual (data.nome, 'Fortaleza')
  assert.strictEqual (data.estado, 'CE')
  assert.ok (data.clima)
  assert.strictEqual (typeof data.clima.temperatura_min, 'number')
  assert.strictEqual (typeof data.clima.temperatura_max, 'number')
  assert.strictEqual (typeof data.clima.condicao, 'string')
  assert.deepStrictEqual (data.clima.unidades, { temperatura: '°C' })
  assert.ok (data.consultado_em)
  assert.doesNotThrow (() => new Date (data.consultado_em))
});

test ('GET /api/v1/clima/:nome_cidade - Erro 404 para cidade não encontrada', async () => {
  const nomeInexistente = 'CidadeAbsurdaInexistente123'
  const res = await fetch (`${baseUrl}/api/v1/clima/${nomeInexistente}`)
  assert.strictEqual (res.status, 404)

  const data = await res.json()
  assert.strictEqual (data.erro, true)
  assert.strictEqual (data.codigo, 'CIDADE_NAO_ENCONTRADA')
  assert.strictEqual (data.mensagem, 'Nenhuma cidade encontrada com o nome informado')
  assert.strictEqual(data.nome_informado, nomeInexistente)
})

test ('GET /api/v1/clima/:nome_cidade - Erro 400 para nome inválido (curto)', async () => {
  const res = await fetch (`${baseUrl}/api/v1/clima/X`)
  assert.strictEqual (res.status, 400)

  const data = await res.json()
  assert.strictEqual (data.erro, true)
  assert.strictEqual (data.codigo, 'NOME_INVALIDO')
  assert.strictEqual (data.mensagem, 'O nome da cidade deve conter pelo menos 2 caracteres')
  assert.strictEqual (data.nome_informado, 'X')
})

test ('GET /api/v1/cidades/:sigla_uf - Sucesso com limite padrão (10)', async () => {
  const res = await fetch (`${baseUrl}/api/v1/cidades/CE`)
  assert.strictEqual (res.status, 200)

  const data = await res.json()
  assert.strictEqual (data.uf, 'CE')
  assert.strictEqual (data.quantidade_retornada, 10)
  assert.ok (Array.isArray (data.cidades))
  assert.strictEqual (data.cidades.length, 10)
  assert.ok (data.cidades [0].nome)
  assert.strictEqual (typeof data.cidades[0].nome, 'string');
  assert.ok (data.consultado_em)
})

test ('GET /api/v1/cidades/:sigla_uf - Sucesso respeitando limite customizado', async () => {
  const res = await fetch (`${baseUrl}/api/v1/cidades/SP?limite=5`)
  assert.strictEqual (res.status, 200)

  const data = await res.json()
  assert.strictEqual (data.uf, 'SP')
  assert.strictEqual (data.quantidade_retornada, 5)
  assert.strictEqual (data.cidades.length, 5)
})

test ('GET /api/v1/cidades/:sigla_uf - Erro 404 para UF não encontrada', async () => {
  const res = await fetch (`${baseUrl}/api/v1/cidades/XX`)
  assert.strictEqual (res.status, 404)

  const data = await res.json()
  assert.strictEqual (data.erro, true)
  assert.strictEqual (data.codigo, 'UF_NAO_ENCONTRADA')
  assert.strictEqual (data.mensagem, 'Estado com a sigla informada não foi encontrado')
  assert.strictEqual(data.sigla_uf_informada, 'XX')
})

test ('GET /api/v1/cidades/:sigla_uf - Erro 400 para sigla de UF inválida', async () => {
  const res = await fetch (`${baseUrl}/api/v1/cidades/ceara`)
  assert.strictEqual (res.status, 400)

  const data = await res.json()
  assert.strictEqual (data.erro, true)
  assert.strictEqual (data.codigo, 'SIGLA_UF_INVALIDA')
  assert.strictEqual (data.mensagem, 'A sigla do estado deve conter exatamente 2 letras')
  assert.strictEqual (data.sigla_uf_informada, 'ceara')
})

test ('GET /api/v1/health - Retorna status do serviço', async () => {
  const res = await fetch (`${baseUrl}/api/v1/health`)
  assert.strictEqual (res.status, 200)

  const data = await res.json()
  assert.ok (data.status === 'healthy' || data.status === 'degraded')
  assert.strictEqual (data.versao, '1.0.0')
  assert.ok (data.timestamp)
})