# API de Clima e Cidades Brasileiras

API REST funcional construída em **Node.js** e **JavaScript** (com **Express.js**) que se integra ao [BrasilAPI](https://brasilapi.com.br) para fornecer informações geográficas e meteorológicas de municípios brasileiros.

---

## 🚀 Como Executar o Projeto

### Pré-requisitos
* **Node.js** instalado na máquina (Recomendado: v18 ou superior. Testado na v24).

### 1. Instalar Dependências
No terminal, na raiz do projeto, execute o comando para baixar os pacotes necessários (`express` e `cors`):
```bash
npm install
```

### 2. Executar em Modo de Desenvolvimento
Para iniciar o servidor com reinicialização automática ao editar os arquivos:
```bash
npm run dev
```

### 3. Executar em Modo de Produção
Para iniciar o servidor normalmente:
```bash
npm start
```
O servidor estará ativo em **`http://localhost:3000`**.

---

## 🧪 Como Executar os Testes Automatizados

Implementamos uma suíte completa de testes usando o **executor nativo de testes do Node.js** (`node:test`), eliminando a necessidade de ferramentas pesadas de terceiros.

Para rodar os testes, execute o comando abaixo com o servidor desligado (o próprio runner inicializará um servidor temporário automaticamente):
```bash
npm test
```

---

## 📌 Detalhes dos Endpoints

### 1. Health Check
* **Rota:** `GET /api/v1/health`
* **Exemplo de Resposta (Sucesso):**
  ```json
  {
    "status": "healthy",
    "versao": "1.0.0",
    "timestamp": "2026-06-02T22:18:40.123Z"
  }
  ```

### 2. Clima da Cidade
* **Rota:** `GET /api/v1/clima/{nome_cidade}`
* **Validação:** O nome da cidade deve ter pelo menos 2 caracteres.
* **Exemplo de Resposta (Sucesso):**
  ```json
  {
    "nome": "Fortaleza",
    "estado": "CE",
    "clima": {
      "temperatura_min": 23,
      "temperatura_max": 30,
      "condicao": "Chuvas Isoladas",
      "unidades": {
        "temperatura": "°C"
      }
    },
    "consultado_em": "2026-06-02T22:18:45.312Z"
  }
  ```

### 3. Listagem de Cidades por Estado
* **Rota:** `GET /api/v1/cidades/{sigla_uf}`
* **Parâmetro de Query (Opcional):** `limite` (inteiro de 1 a 100, padrão é 10).
* **Validação:** A UF deve ser uma sigla válida de 2 letras do Brasil.
* **Exemplo de Resposta (Sucesso):**
  ```json
  {
    "uf": "CE",
    "quantidade_retornada": 5,
    "cidades": [
      { "nome": "Abaiara" },
      { "nome": "Acarape" },
      { "nome": "Acaraú" },
      { "nome": "Acopiara" },
      { "nome": "Aiuaba" }
    ],
    "consultado_em": "2026-06-02T22:18:50.005Z"
  }
  ```

---

## 📁 Estrutura de Arquivos
```
/
├── README.md                    # Documentação principal
├── INTEGRANTES.md               # Relação de integrantes da equipe
├── package.json                 # Manifesto do projeto e dependências
├── src/                         # Código-fonte da aplicação
│   ├── app.js                   # Configuração e lógica das rotas do Express
│   └── server.js                # Inicialização do servidor na porta 3000
├── tests/                       # Testes de integração
│   └── api.test.js              # Testes automatizados da API
└── docs/
    └── postman_collection.json  # Coleção do Postman exportada para testes rápidos
```

## 🛠️ Coleção do Postman
A coleção completa de requisições está disponível no caminho `docs/postman_collection.json`. Basta importá-la no Postman para realizar os testes de forma rápida e visual.
