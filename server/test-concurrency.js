import { askSemCache } from "./src/semcache.js";

const question = "When will I receive my refund?";
const namespace = "concurrency-test";

console.log("Sending two simultaneous requests...\n");

const startTime = Date.now();

try {
    const [result1, result2] = await Promise.all([
        askSemCache(question, namespace),
        askSemCache(question, namespace)
    ]);

    console.log("\nREQUEST 1:", result1);
    console.log("\nREQUEST 2:", result2);

    console.log("\nTotal time:", Date.now() - startTime, "ms");

} catch (error) {
    console.error("Test failed:", error);
}