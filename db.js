import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import dotenv from 'dotenv';

dotenv.config(); // Leer archivo .env

const isLocal = process.env.IS_OFFLINE === 'true';

const client = new DynamoDBClient({
    region: process.env.AWS_REGION || 'us-east-1',
    // LA LÓGICA MÁGICA:
    // Si estamos en modo "offline" (local), usamos localhost:8000.
    // Si no, dejamos que AWS decida (se conectará a la nube real).
    endpoint: isLocal ? 'http://localhost:8000' : undefined,
    credentials: isLocal ? {
        accessKeyId: 'fake',     // En local no importan
        secretAccessKey: 'fake'
    } : undefined // En AWS usará los Roles de IAM automáticamente
});

// El DocumentClient traduce el JSON normal de JS al formato raro de DynamoDB automáticamente
const db = DynamoDBDocumentClient.from(client);

export default db;