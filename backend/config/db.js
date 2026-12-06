import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Probar la conexión a la Base de Datos
pool.getConnection()
  .then((connection) => {
    console.log('Conexión exitosa a la base de datos MySQL (cafeteria_escolar)');
    connection.release();
  })
  .catch((err) => {
    console.error('Error de conexión a la base de datos:', err.message);
  });

export default pool;

