import { askSemCache } from "./semcache.js";
import { pool } from "./db.js";

const question = "what do you mean by bayesian estimation?";
const namespace= "semcache-test";
try{
    console.log("\n first req \n");
    const first = await askSemCache(question,namespace);
    console.log(first);
    console.log("\n second req\n");
    const second = await askSemCache(question,namespace);
    console.log(second);
}
catch(err){
    console.log("test failed :",err);
    console.log(err.stack);
}
finally{
    await pool.end();
}