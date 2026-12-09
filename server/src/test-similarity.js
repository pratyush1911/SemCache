import { embedText } from "./embeddings.js";

function cosineSimilarity(a, b) {
  let dotProduct = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
  }
  return dotProduct;
}

const pairs = [
    // Same intent
    {
        q1: "When will I get my refund?",
        q2: "When can I expect my money back?",
        sameIntent: true
    },
    {
        q1: "What are the benefits of drinking water?",
        q2: "Why is staying hydrated important?",
        sameIntent: true
    },
    {
        q1: "How can I change my password?",
        q2: "How do I update my account password?",
        sameIntent: true
    },
    {
        q1: "Where is my order?",
        q2: "Can you track my package?",
        sameIntent: true
    },
    {
        q1: "How do I cancel my subscription?",
        q2: "I want to stop my recurring subscription.",
        sameIntent: true
    },
    {
        q1: "How can I contact customer support?",
        q2: "How do I reach your support team?",
        sameIntent: true
    },
    {
        q1: "What is your return policy?",
        q2: "Can I return a product after purchasing it?",
        sameIntent: true
    },
    {
        q1: "How do I create an account?",
        q2: "How can I register on your website?",
        sameIntent: true
    },
    {
        q1: "How can I download my invoice?",
        q2: "Where can I get my purchase receipt?",
        sameIntent: true
    },
    {
        q1: "How do I update my email address?",
        q2: "Can I change the email linked to my account?",
        sameIntent: true
    },

    // Different intent
    {
        q1: "When will I get my refund?",
        q2: "How do I request a refund?",
        sameIntent: false
    },
    {
        q1: "Where is my order?",
        q2: "How much does delivery cost?",
        sameIntent: false
    },
    {
        q1: "How can I change my password?",
        q2: "How can I recover my forgotten password?",
        sameIntent: false
    },
    {
        q1: "How do I cancel my subscription?",
        q2: "How do I pause my subscription?",
        sameIntent: false
    },
    {
        q1: "What is your return policy?",
        q2: "How do I exchange a damaged product?",
        sameIntent: false
    },
    {
        q1: "How do I create an account?",
        q2: "How do I delete my account?",
        sameIntent: false
    },
    {
        q1: "How can I download my invoice?",
        q2: "How can I pay my outstanding invoice?",
        sameIntent: false
    },
    {
        q1: "How do I update my email address?",
        q2: "How do I change my account password?",
        sameIntent: false
    },
    {
        q1: "What are the benefits of drinking water?",
        q2: "How do I reset my password?",
        sameIntent: false
    },
    {
        q1: "How can I contact customer support?",
        q2: "What are your business operating hours?",
        sameIntent: false
    }
];

const results = [];

for (const pair of pairs) {
    const embedding1 = await embedText(pair.q1);
    const embedding2 = await embedText(pair.q2);

    const similarity = cosineSimilarity(
        embedding1,
        embedding2
    );

    results.push({
        ...pair,
        similarity
    });
}

// Evaluate different thresholds
const thresholds = [0.60, 0.65, 0.70, 0.75, 0.80, 0.85];

console.log("\n========== THRESHOLD EVALUATION ==========");

for (const threshold of thresholds) {
    let TP = 0;
    let FP = 0;
    let FN = 0;
    let TN = 0;

    for (const item of results) {
        const predictedMatch = item.similarity >= threshold;

        if (predictedMatch && item.sameIntent) TP++;
        else if (predictedMatch && !item.sameIntent) FP++;
        else if (!predictedMatch && item.sameIntent) FN++;
        else TN++;
    }

    const precision = TP + FP === 0 ? 0 : TP / (TP + FP);
    const recall = TP + FN === 0 ? 0 : TP / (TP + FN);
    const falseHitRate = TP + FP === 0 ? 0 : FP / (TP + FP);

    console.log(`\nThreshold: ${threshold}`);
    console.log(`TP: ${TP} | FP: ${FP} | FN: ${FN} | TN: ${TN}`);
    console.log(`Precision: ${(precision * 100).toFixed(2)}%`);
    console.log(`Recall: ${(recall * 100).toFixed(2)}%`);
    console.log(`False Hit Rate: ${(falseHitRate * 100).toFixed(2)}%`);
}