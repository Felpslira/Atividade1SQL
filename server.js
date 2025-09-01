const express = require('express');
const redis = require('redis');
const path = require('path');


const PORT = 3000;
const REDIS_CONFIG = {
    socket: {
        host: '<IP_SERVIDOR>', 
        port: 6379
    }
};


async function main() {
    let redisClient;

   
    try {
        redisClient = redis.createClient(REDIS_CONFIG);
        
        redisClient.on('error', (err) => console.error('Erro no Cliente Redis:', err));
        
        await redisClient.connect();
        console.log('Conexão com o Redis estabelecida com sucesso.');

    } catch (error) {
        console.error('Falha ao conectar no Redis. A aplicação não será iniciada.', error);
        
        process.exit(1); 
    }

  
    const server = express();


    server.use(express.json()); 
    server.use(express.static(path.join(__dirname)));



    server.get('/', (req, res) => {
        res.sendFile(path.join(__dirname, 'index.html'));
    });


    const handleNewOrder = async (req, res) => {
       
        const { items } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'Não é possível processar um pedido vazio.' });
        }

        try {
        
            const orderId = `pedido:${Date.now()}`;
            
           
            const commands = items.map(item => {
                const productDetails = `Qtd: ${item.quantidade}, Preco: R$ ${item.preco.toFixed(2)}`;
                return redisClient.hSet(orderId, item.nome, productDetails);
            });

        
            await Promise.all(commands);

            console.log(`Pedido ${orderId} registrado com ${items.length} item(s).`);
            res.status(201).json({ message: 'Pedido recebido com sucesso!', orderId });

        } catch (error) {
            console.error('Erro ao salvar o pedido no Redis:', error);
            res.status(500).json({ message: 'Ocorreu um erro interno no servidor.' });
        }
    };


    server.post('/pedido', handleNewOrder);



    server.listen(PORT, () => {
        console.log(`Servidor da cafeteria rodando em http://localhost:${PORT}`);
    });
}


main();