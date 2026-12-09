import { pool } from "./db.js";

try{
    const result = await pool.query("SELECT NOW()");
    console.log("DATABASE CONNECTED SUCCESSFULLY!");
    console.log("DataBase Time: ",result.rows[0].now);
}
catch(error){
console.log("DataBase connection Failed:",error.message);
}
finally{
    await pool.end();
}