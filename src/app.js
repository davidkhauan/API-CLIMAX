const express = require ('express')
const cors = require ('cors')

const app = express()

app.use (cors())
app.use (express.json())

const VALID_UFS = new Set ([
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
])

async function fetchWithTimeout (url, options = {}, timeout = 5000) {
  const controller = new AbortController()
  const id = setTimeout (() => controller.abort(), timeout)

  try {
    const response = await fetch (url, {
      ...options,
      signal: controller.signal
    })

    clearTimeout (id)

    return response
  } catch (error) {
    clearTimeout (id)
    throw error
  }
}

function normalizeString (str) {
  if (!str) return ''

  return str
    .normalize ('NFD')
    .replace (/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function formatCityName (name) {
  if (!name) return ''

  return name
    .toLowerCase()
    .split(' ')
    .map ((word, index, arr) => {
      const prepositions = ['de', 'do', 'da', 'dos', 'das', 'e']

      if (prepositions.includes (word) && index > 0 && index < arr.length - 1) {
        return word
      }

      return word.charAt (0).toUpperCase() + word.slice (1)
    })

    .join(' ')
}

app.get ('/api/v1/health', async (req, res) => {
  try {
    const testRes = await fetchWithTimeout ('https://brasilapi.com.br/api/cptec/v1/cidade/Fortaleza', {}, 2000)
    
    if (testRes.ok) {
      return res.status (200).json ({
        status: 'healthy',
        versao: '1.0.0',
        timestamp: new Date().toISOString()
      })
    } else {
      throw new Error ('Serviço externo retornou status inválido')
    }
  } catch (err) {
    return res.status (200).json ({
      status: 'degraded',
      versao: '1.0.0',
      timestamp: new Date().toISOString(),
      motivo: 'Serviço externo indisponível'
    })
  }
})

app.get ('/api/v1/clima/:nome_cidade', async (req, res) => {
  const { nome_cidade } = req.params

  if (!nome_cidade || nome_cidade.trim().length < 2) {
    return res.status (400).json ({
      erro: true,
      codigo: 'NOME_INVALIDO',
      mensagem: 'O nome da cidade deve conter pelo menos 2 caracteres',
      nome_informado: nome_cidade || ''
    })
  }

  try {
    const searchUrl = `https://brasilapi.com.br/api/cptec/v1/cidade/${encodeURIComponent(nome_cidade.trim())}`
    const searchRes = await fetchWithTimeout (searchUrl, {}, 5000)

    if (!searchRes.ok) {
      if (searchRes.status === 404) {
        return res.status (404).json ({
          erro: true,
          codigo: 'CIDADE_NAO_ENCONTRADA',
          mensagem: 'Nenhuma cidade encontrada com o nome informado',
          nome_informado: nome_cidade
        })
      }
      throw new Error ('Falha ao buscar cidade no CPTEC')
    }

    const cities = await searchRes.json()

    if (!Array.isArray (cities) || cities.length === 0) {
      return res.status (404).json ({
        erro: true,
        codigo: 'CIDADE_NAO_ENCONTRADA',
        mensagem: 'Nenhuma cidade encontrada com o nome informado',
        nome_informado: nome_cidade
      });
    }

    const normalizedQuery = normalizeString (nome_cidade.trim())
    const exactMatch = cities.find (c => normalizeString (c.nome) === normalizedQuery)
    const selectedCity = exactMatch || cities[0]

    const weatherUrl = `https://brasilapi.com.br/api/cptec/v1/clima/previsao/${selectedCity.id}`
    const weatherRes = await fetchWithTimeout (weatherUrl, {}, 5000)

    if (!weatherRes.ok) {
      throw new Error ('Falha ao buscar clima no CPTEC')
    }

    const weatherData = await weatherRes.json()

    if (!weatherData || !Array.isArray(weatherData.clima) || weatherData.clima.length === 0) {
      return res.status (503).json ({
        erro: true,
        codigo: 'SERVICO_EXTERNO_INDISPONIVEL',
        mensagem: 'Não foi possível obter dados do serviço externo. Tente novamente em alguns instantes',
        servico: 'CPTEC'
      })
    }

    const todayWeather = weatherData.clima[0]

    return res.status (200).json ({
      nome: formatCityName(selectedCity.nome),
      estado: selectedCity.estado,
      clima: {
        temperatura_min: todayWeather.min,
        temperatura_max: todayWeather.max,
        condicao: todayWeather.condicao_desc,
        unidades: {
          temperatura: '°C'
        }
      },
      consultado_em: new Date().toISOString()
    })

  } catch (err) {
    console.error('Erro no endpoint de clima:', err)

    return res.status (503).json ({
      erro: true,
      codigo: 'SERVICO_EXTERNO_INDISPONIVEL',
      mensagem: 'Não foi possível obter dados do serviço externo. Tente novamente em alguns instantes',
      servico: 'CPTEC'
    })
  }
})

app.get ('/api/v1/cidades/:sigla_uf', async (req, res) => {
  const { sigla_uf } = req.params
  const { limite } = req.query

  if (!sigla_uf || !/^[a-zA-Z]{2}$/.test (sigla_uf)) {
    return res.status (400).json ({
      erro: true,
      codigo: 'SIGLA_UF_INVALIDA',
      mensagem: 'A sigla do estado deve conter exatamente 2 letras',
      sigla_uf_informada: sigla_uf || ''
    })
  }

  const ufUpper = sigla_uf.toUpperCase()

  if (!VALID_UFS.has (ufUpper)) {
    return res.status (404).json ({
      erro: true,
      codigo: 'UF_NAO_ENCONTRADA',
      mensagem: 'Estado com a sigla informada não foi encontrado',
      sigla_uf_informada: sigla_uf
    })
  }

  let limit = 10

  if (limite !== undefined) {
    const parsedLimit = parseInt (limite, 10)
    if (!isNaN (parsedLimit)) {
      limit = Math.max (1, Math.min (100, parsedLimit))
    }
  }

  try {
    const ibgeUrl = `https://brasilapi.com.br/api/ibge/municipios/v1/${ufUpper}`
    const ibgeRes = await fetchWithTimeout (ibgeUrl, {}, 5000)

    if (!ibgeRes.ok) {
      if (ibgeRes.status === 404) {
        return res.status (404).json ({
          erro: true,
          codigo: 'UF_NAO_ENCONTRADA',
          mensagem: 'Estado com a sigla informada não foi encontrado',
          sigla_uf_informada: sigla_uf
        })
      }

      throw new Error ('Falha ao buscar cidades no IBGE')
    }

    const citiesList = await ibgeRes.json()

    if (!Array.isArray (citiesList)) {
      throw new Error ('Formato inválido retornado pelo serviço externo')
    }

    const slicedCities = citiesList.slice (0, limit)

    const formattedCities = slicedCities.map (city => ({
      nome: formatCityName (city.nome)
    }))

    return res.status (200).json ({
      uf: ufUpper,
      quantidade_retornada: formattedCities.length,
      cidades: formattedCities,
      consultado_em: new Date().toISOString()
    })

  } catch (err) {
    console.error ('Erro no endpoint de cidades:', err)
    return res.status (503).json ({
      erro: true,
      codigo: 'SERVICO_EXTERNO_INDISPONIVEL',
      mensagem: 'Não foi possível obter dados do serviço externo. Tente novamente em alguns instantes',
      servico: 'IBGE'
    })
  }
})

app.use ((req, res) => {
  res.status (404).json ({
    erro: true,
    mensagem: 'Rota não encontrada'
  })
})

module.exports = app