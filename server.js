import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import db from './db.js';
import { ScanCommand, PutCommand, DeleteCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const TABLE_NAME = "Productos"; // El nombre que definimos en createTable.js

// Middleware
app.use(cors()); // Permite que React (puerto 5173) entre aquí
app.use(express.json()); // Permite recibir JSON en el body

// ---------------- RUTAS CRUD ---------------- //

// 1. GET: Obtener todos los productos
app.get('/api/products', async (req, res) => {
    try {
        // Scan recorre toda la tabla. No es lo más eficiente en Big Data,
        // pero para proyectos escolares es perfecto.
        const command = new ScanCommand({ TableName: TABLE_NAME });
        const response = await db.send(command);
        res.json(response.Items);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error al leer productos" });
    }
});

// 2. POST: Crear un producto
app.post('/api/products', async (req, res) => {
    const { nombre, precio, stock } = req.body;
    const newProduct = {
        id: uuidv4(), // Generamos ID único
        nombre,
        precio: Number(precio), // Asegurar que sea número
        stock: Number(stock)
    };

    try {
        await db.send(new PutCommand({
            TableName: TABLE_NAME,
            Item: newProduct
        }));
        res.status(201).json(newProduct);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error guardando producto" });
    }
});

// 3. PUT: Editar un producto
app.put('/api/products/:id', async (req, res) => {
    const { id } = req.params;
    const { nombre, precio, stock } = req.body;

    try {
        // En DynamoDB, 'PutCommand' sobrescribe si el ID ya existe.
        // Es la forma más fácil de editar todo el objeto.
        const updatedProduct = { id, nombre, precio: Number(precio), stock: Number(stock) };

        await db.send(new PutCommand({
            TableName: TABLE_NAME,
            Item: updatedProduct
        }));
        res.json(updatedProduct);
    } catch (error) {
        res.status(500).json({ error: "Error actualizando" });
    }
});

// 4. DELETE: Eliminar un producto
app.delete('/api/products/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.send(new DeleteCommand({
            TableName: TABLE_NAME,
            Key: { id } // Solo necesitamos la llave primaria
        }));
        res.json({ message: "Eliminado correctamente" });
    } catch (error) {
        res.status(500).json({ error: "Error eliminando" });
    }
});

// 4. POST /orders (Simular Compra)
app.post('/api/orders', async (req, res) => {
    const { productId, quantity } = req.body;

    console.log(`🛒 Intento de compra: Producto ${productId}, Cantidad: ${quantity}`);

    try {
        // La Magia de DynamoDB:
        // UpdateExpression: "Resta la cantidad al stock"
        // ConditionExpression: "HAZLO SOLO SI el stock es mayor o igual a la cantidad"
        const command = new UpdateCommand({
            TableName: TABLE_NAME,
            Key: { id: productId },
            UpdateExpression: "set stock = stock - :qty",
            ConditionExpression: "stock >= :qty",
            ExpressionAttributeValues: {
                ":qty": Number(quantity)
            },
            ReturnValues: "UPDATED_NEW" // Devuelve el nuevo stock
        });

        const result = await db.send(command);
        console.log("✅ Compra exitosa. Stock restante:", result.Attributes.stock);

        res.json({
            message: "Compra exitosa",
            nuevoStock: result.Attributes.stock
        });

    } catch (error) {
        if (error.name === 'ConditionalCheckFailedException') {
            console.warn("⚠️ Stock insuficiente");
            return res.status(400).json({ error: "Lo sentimos, ya no hay stock suficiente." });
        }

        console.error("❌ Error en compra:", error);
        res.status(500).json({ error: "Error interno procesando la compra" });
    }
});

// Arrancar servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor Backend corriendo en http://localhost:${PORT}`);
    console.log(`Modo Base de Datos: ${process.env.IS_OFFLINE === 'true' ? 'LOCAL (Docker)' : 'NUBE (AWS)'}`);
});