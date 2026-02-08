import { CreateTableCommand, DynamoDBClient } from "@aws-sdk/client-dynamodb";

// Configuración cruda solo para crear la tabla
const client = new DynamoDBClient({
    region: 'us-east-1',
    endpoint: 'http://localhost:8000',
    credentials: { accessKeyId: 'fake', secretAccessKey: 'fake' }
});

const run = async () => {
    try {
        await client.send(new CreateTableCommand({
            TableName: "Productos",
            KeySchema: [{ AttributeName: "id", KeyType: "HASH" }], // Clave Primaria
            AttributeDefinitions: [{ AttributeName: "id", AttributeType: "S" }], // S = String
            ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
        }));
        console.log("✅ Tabla 'Productos' creada exitosamente en Local.");
    } catch (err) {
        if (err.name === 'ResourceInUseException') {
            console.log("⚠️ La tabla ya existe.");
        } else {
            console.error(err);
        }
    }
};

run();


