import { MongoClient } from 'mongodb';
import 'dotenv/config'
export const client = new MongoClient(`mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-uzya0hi-shard-00-00.ahgiqt1.mongodb.net:27017,ac-uzya0hi-shard-00-01.ahgiqt1.mongodb.net:27017,ac-uzya0hi-shard-00-02.ahgiqt1.mongodb.net:27017/?ssl=true&replicaSet=atlas-t598j8-shard-0&authSource=admin`);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}
export const db=client.db('railwayDB')

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}