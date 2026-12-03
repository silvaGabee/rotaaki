# rotaaki

**Rotaki** — sistema do tablet do carrinho de supermercado: mapa da loja, rota até cada produto, guia por voz e compra "scan & go" com saída liberada na catraca.

- Busca de produtos (digitando ou falando) e lista de compras
- Rota no mapa com paradas numeradas e instruções passo a passo
- Carrinho: o cliente lê o código de barras de cada produto com a câmera do tablet
- Pagamento no caixa e saída liberada na catraca só depois de pago
- Botão "Caixa" e comandos de voz, pensados para pessoas cegas
- Português, inglês e espanhol
- Acessibilidade: 8 temas (incluindo alto contraste), tamanho do texto e reduzir animações
- "Nova compra" e limpeza automática para o próximo cliente

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Tablet do carrinho (o sistema que o cliente usa) |
| `caixa.html` | Tela do caixa (demonstração): o atendente confirma o pagamento |
| `catraca.html` | Tela da catraca (demonstração): lê o código e libera a saída |
| `rotaki-demo.js` | Peças comuns: código de barras EAN-13, leitor pela câmera e o "servidor" simulado |

## Como testar a demonstração

1. Rode um servidor local na pasta (a câmera e o microfone pedem `https` ou `localhost`):
   ```
   python -m http.server 8765
   ```
2. Abra `http://localhost:8765/index.html`. Em **Configurações → Loja → Demonstração** há atalhos para a tela do caixa, a tela da catraca e as **etiquetas de teste** (códigos de barras de todos os produtos).
3. Leia (ou digite) os códigos dos produtos na aba **Carrinho**, toque em **Finalizar compra**, confirme o pagamento na tela do caixa e mostre o código na tela da catraca.

> Nesta demonstração o "servidor" é simulado no navegador: as três telas só conversam entre si quando abertas **no mesmo navegador**. No sistema real, `Rotaki.API` em `rotaki-demo.js` passa a chamar um servidor (criar pedido, confirmar pagamento, liberar saída).
>
> A leitura pela câmera usa o recurso `BarcodeDetector` (Chrome/Edge no Android, ChromeOS e Mac). Onde não existe, o cliente digita os números do código de barras.
