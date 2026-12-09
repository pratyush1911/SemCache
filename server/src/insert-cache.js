import { embedText } from "./embeddings.js";
import { pool } from "./db.js";
const question = "When will i get my refund?";
const answer = "Your refund will be processed within 4-7 business days.";

async function insertCache(){
    try {
        const embedding = await embedText(question);
        console.log("Embedding generated: ",embedding.length);
        const result = await pool.query(`
            INSERT INTO cache_entries
            (namespace,question,answer,embedding,embedding_model)
            VALUES($1,$2,$3,$4::vector,$5)
            RETURNING id,question,created_at`,[
                "refund-support" ,
                question,
                answer,
                JSON.stringify(embedding),
                "Xenova/all-MiniLM-L6-v2"
            ]);
            console.log("Cache entries inserted successfully!");
            console.log(result.rows[0]);
    } catch (error) {
        console.error("Insertion failed:", error.message);
    }
    finally{
        await pool.end();
    }
}
insertCache();