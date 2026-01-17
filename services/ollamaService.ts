
import { AnalysisResult, ExplainRow, ExplainAnalyzeRow, ExecutionStats } from "../types";

const OLLAMA_API_URL = "http://localhost:11434/api/generate";
const MODEL = "deepseek-r1:7b";

// Fallback analysis generator when Ollama returns empty response
const generateFallbackAnalysis = (query: string, connectionDetails: any): AnalysisResult => {
  console.log("🔄 [Fallback] Generating fallback analysis for query");
  
  const queryUpper = query.toUpperCase();
  const hasJoin = queryUpper.includes('JOIN');
  const hasWhere = queryUpper.includes('WHERE');
  const hasOrderBy = queryUpper.includes('ORDER BY');
  const hasGroupBy = queryUpper.includes('GROUP BY');
  const hasSubquery = queryUpper.includes('SELECT') && (queryUpper.match(/SELECT/gi)?.length || 0) > 1;
  
  const risks = [];
  const optimizations = [];
  
  if (!hasWhere && queryUpper.includes('SELECT')) {
    risks.push({
      type: "Full Table Scan",
      description: "Query may perform a full table scan without WHERE clause filtering",
      severity: "High" as const
    });
    optimizations.push({
      title: "Add WHERE Clause",
      action: "Add appropriate WHERE conditions to filter rows before processing",
      benefit: "Reduces data processing and improves query performance"
    });
  }
  
  if (hasJoin) {
    risks.push({
      type: "Join Performance",
      description: "Multiple joins may require proper indexing for optimal performance",
      severity: "Medium" as const
    });
    optimizations.push({
      title: "Verify Join Indexes",
      action: "Ensure join columns are indexed on both tables",
      benefit: "Significantly improves join performance"
    });
  }
  
  if (hasOrderBy) {
    risks.push({
      type: "Sorting Overhead",
      description: "ORDER BY may require temporary table or filesort operation",
      severity: "Low" as const
    });
  }
  
  if (hasSubquery) {
    risks.push({
      type: "Subquery Complexity",
      description: "Subqueries may be optimized by converting to JOINs",
      severity: "Medium" as const
    });
    optimizations.push({
      title: "Consider JOIN Instead",
      action: "Evaluate if subquery can be converted to a JOIN for better performance",
      benefit: "May reduce query execution time"
    });
  }
  
  return {
    summary: `Analysis of SQL query. Detected ${hasJoin ? 'joins' : 'no joins'}, ${hasWhere ? 'with' : 'without'} WHERE clause, ${hasOrderBy ? 'with' : 'without'} sorting.`,
    risks: risks.length > 0 ? risks : [{
      type: "General Performance",
      description: "Query structure appears reasonable, but actual performance depends on table size and indexes",
      severity: "Low" as const
    }],
    optimizations: optimizations.length > 0 ? optimizations : [{
      title: "Review Execution Plan",
      action: "Use EXPLAIN ANALYZE to review the actual execution plan",
      benefit: "Identifies bottlenecks and optimization opportunities"
    }],
    estimatedImpact: "Medium" as const,
    explanation: `This query analysis was generated as a fallback. The query contains ${hasJoin ? 'JOIN operations' : 'no joins'}, ${hasWhere ? 'filtering conditions' : 'no WHERE clause'}, and ${hasOrderBy ? 'sorting' : 'no sorting'}. For accurate analysis, ensure Ollama is properly configured and the model is responding correctly.`,
    suggestedQuery: query,
    performanceMetrics: {
      estimatedCost: 50,
      ioIntensity: 30,
      cpuIntensity: 40,
      memoryUsage: 20
    }
  };
};

export const analyzeSQLQuery = async (
  query: string, 
  connectionDetails: any,
  explainPlan?: ExplainRow[],
  explainAnalyze?: ExplainAnalyzeRow[],
  executionStats?: ExecutionStats
): Promise<AnalysisResult> => {
  const { host, user, database } = connectionDetails;
  
  console.log("🔍 [SQL Analysis] Starting analysis...");
  console.log("📊 [MySQL Connection] Details:", {
    host,
    user,
    database,
    timestamp: new Date().toISOString()
  });
  
  // Build enhanced prompt with EXPLAIN data
  let explainContext = '';
  if (explainPlan && explainPlan.length > 0) {
    explainContext = `\n\nEXPLAIN Plan Results:\n${JSON.stringify(explainPlan, null, 2)}`;
  }
  if (executionStats) {
    explainContext += `\n\nExecution Statistics:\n- Rows Examined: ${executionStats.totalRowsExamined}\n- Rows Returned: ${executionStats.totalRowsReturned}\n- Query Cost: ${executionStats.queryCost}\n- Full Table Scan: ${executionStats.hasFullTableScan}\n- Temporary Table: ${executionStats.hasTemporaryTable}\n- Filesort: ${executionStats.hasFilesort}\n- Indexes Used: ${executionStats.indexUsage.join(', ') || 'None'}\n- Join Count: ${executionStats.joinCount}`;
  }

  const prompt = `You are a MySQL Performance Expert. Analyze this SQL query and provide a comprehensive performance analysis.

MySQL Context:
- Host: ${host}
- Database: ${database}
- User: ${user}

SQL Query to analyze:
${query}${explainContext}

Analyze the query for:
1. Indexing strategy and B-Tree efficiency
2. Buffer pool impact
3. Temporary table creation risks
4. Locking behavior (Metadata locks vs Row locks)
5. Join optimizations (Nested Loop vs Hash Join)

You MUST respond with ONLY a valid JSON object in this exact format (no markdown, no code blocks, no extra text):
{
  "summary": "Brief summary of query performance analysis",
  "risks": [
    {
      "type": "Risk category name",
      "description": "Detailed risk description",
      "severity": "Low"
    }
  ],
  "optimizations": [
    {
      "title": "Optimization title",
      "action": "Specific optimization action",
      "benefit": "Expected benefit"
    }
  ],
  "estimatedImpact": "Medium",
  "explanation": "Detailed technical explanation of query performance",
  "suggestedQuery": "Optimized version of the query",
  "performanceMetrics": {
    "estimatedCost": 50,
    "ioIntensity": 30,
    "cpuIntensity": 40,
    "memoryUsage": 20
  }
}

IMPORTANT: Return ONLY the JSON object, nothing else. Start with { and end with }.`;

  // Try with format: "json" first, then without if it fails
  const tryOllamaRequest = async (useJsonFormat: boolean = true): Promise<string> => {
    console.log(`🤖 [Ollama] Attempting request ${useJsonFormat ? 'WITH' : 'WITHOUT'} format: "json"`);
    console.log("🌐 [Ollama] URL:", OLLAMA_API_URL);
    console.log("🤖 [Ollama] Model:", MODEL);
    
    const requestBody: any = {
      model: MODEL,
      prompt: prompt,
      stream: false,
      options: {
        temperature: 0.3, // Lower temperature for more consistent JSON
        top_p: 0.9
      }
    };
    
    if (useJsonFormat) {
      requestBody.format = "json";
    }
    
    console.log("📝 [Ollama] Request payload:", {
      model: MODEL,
      stream: false,
      format: useJsonFormat ? "json" : "none",
      promptLength: prompt.length
    });
    
    const requestStartTime = Date.now();
    const response = await fetch(OLLAMA_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    const requestDuration = Date.now() - requestStartTime;
    console.log("⏱️ [Ollama] Request completed in", requestDuration, "ms");
    console.log("📡 [Ollama] Response status:", response.status, response.statusText);

    if (!response.ok) {
      console.error("❌ [Ollama] API error:", response.status, response.statusText);
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    console.log("📥 [Ollama] Parsing response...");
    const data = await response.json();
    console.log("✅ [Ollama] Response received:", {
      hasResponse: !!data.response,
      responseLength: data.response?.length || 0,
      done: data.done,
      model: data.model
    });
    
    return data.response || '';
  };

  try {
    let responseText = '';
    
    // First attempt with format: "json"
    try {
      responseText = await tryOllamaRequest(true);
      console.log("📄 [Ollama] Raw response text (attempt 1):", responseText);
      console.log("📏 [Ollama] Response length:", responseText.length);
    } catch (error: any) {
      console.error("❌ [Ollama] First attempt failed:", error);
      throw error;
    }
    
    // Check if response is empty or just whitespace/newlines
    const isEmpty = !responseText || 
                    responseText.trim().length === 0 || 
                    responseText.trim() === '{}' || 
                    responseText.match(/^\s*\{\s*\n*\s*\}\s*$/) ||
                    responseText.trim().length < 10; // Very short responses are likely empty
    
    if (isEmpty) {
      console.warn("⚠️ [Ollama] Empty or invalid response on first attempt");
      console.log("🔄 [Ollama] Retrying without format: 'json' constraint...");
      
      // Retry without format: "json" - sometimes models work better without it
      try {
        responseText = await tryOllamaRequest(false);
        console.log("📄 [Ollama] Raw response text (attempt 2):", responseText);
        console.log("📏 [Ollama] Response length:", responseText.length);
        
        // Check again if still empty
        if (!responseText || responseText.trim().length === 0 || responseText.trim() === '{}' || responseText.match(/^\s*\{\s*\n*\s*\}\s*$/)) {
          console.error("❌ [Ollama] Still empty after retry");
          console.error("❌ [Ollama] Possible issues:");
          console.error("   1. Model may not be properly loaded");
          console.error("   2. Model may need different prompt format");
          console.error("   3. Check if model 'deepseek-r1:7b' is installed: ollama list");
          console.log("🔄 [Ollama] Generating fallback analysis...");
          const fallback1 = generateFallbackAnalysis(query, connectionDetails);
          return {
            ...fallback1,
            explainPlan: explainPlan,
            explainAnalyze: explainAnalyze,
            executionStats: executionStats
          };
        }
      } catch (retryError: any) {
        console.error("❌ [Ollama] Retry also failed:", retryError);
        console.log("🔄 [Ollama] Generating fallback analysis...");
        const fallback2 = generateFallbackAnalysis(query, connectionDetails);
        return {
          ...fallback2,
          explainPlan: explainPlan,
          explainAnalyze: explainAnalyze,
          executionStats: executionStats
        };
      }
    }
    
    // Clean up the response - remove markdown code blocks if present
    console.log("🧹 [Ollama] Cleaning response text...");
    responseText = responseText.trim();
    
    // Remove markdown code blocks
    if (responseText.startsWith('```json')) {
      console.log("📝 [Ollama] Removing ```json code blocks");
      responseText = responseText.replace(/^```json\s*/i, '').replace(/\s*```\s*$/, '');
    } else if (responseText.startsWith('```')) {
      console.log("📝 [Ollama] Removing ``` code blocks");
      responseText = responseText.replace(/^```\s*/i, '').replace(/\s*```\s*$/, '');
    }
    
    // Try to extract JSON if there's extra text
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      console.log("🔍 [Ollama] Extracting JSON from response");
      responseText = jsonMatch[0];
    }
    
    console.log("🔧 [Ollama] Parsing JSON...");
    console.log("📝 [Ollama] Cleaned response text:", responseText.substring(0, 200) + (responseText.length > 200 ? "..." : ""));
    
    let result: any;
    try {
      result = JSON.parse(responseText);
      console.log("✅ [Ollama] JSON parsed successfully");
      console.log("📊 [Ollama] Parsed result structure:", {
        hasSummary: !!result.summary,
        risksCount: result.risks?.length || 0,
        optimizationsCount: result.optimizations?.length || 0,
        hasEstimatedImpact: !!result.estimatedImpact,
        hasExplanation: !!result.explanation,
        hasSuggestedQuery: !!result.suggestedQuery,
        hasPerformanceMetrics: !!result.performanceMetrics
      });
    } catch (parseError) {
      console.error("❌ [Ollama] JSON parse error:", parseError);
      console.error("❌ [Ollama] Response text that failed to parse:", responseText);
      console.log("🔄 [Ollama] Attempting to generate fallback analysis...");
      const fallback = generateFallbackAnalysis(query, connectionDetails);
      return {
        ...fallback,
        explainPlan: explainPlan,
        explainAnalyze: explainAnalyze,
        executionStats: executionStats
      };
    }
    
    // Validate and ensure all required fields are present, provide defaults if missing
    console.log("✔️ [Ollama] Validating and filling missing fields...");
    if (!result.summary) {
      console.warn("⚠️ [Ollama] Missing summary, using default");
      result.summary = "Analysis completed, but summary was not provided.";
    }
    if (!result.risks || !Array.isArray(result.risks)) {
      console.warn("⚠️ [Ollama] Missing or invalid risks, using empty array");
      result.risks = [];
    }
    if (!result.optimizations || !Array.isArray(result.optimizations)) {
      console.warn("⚠️ [Ollama] Missing or invalid optimizations, using empty array");
      result.optimizations = [];
    }
    if (!result.estimatedImpact) {
      console.warn("⚠️ [Ollama] Missing estimatedImpact, using 'Medium'");
      result.estimatedImpact = "Medium";
    }
    if (!result.explanation) {
      console.warn("⚠️ [Ollama] Missing explanation, using default");
      result.explanation = "Detailed analysis explanation not provided.";
    }
    if (!result.suggestedQuery) {
      console.warn("⚠️ [Ollama] Missing suggestedQuery, using original query");
      result.suggestedQuery = query; // Fallback to original query
    }
    if (!result.performanceMetrics) {
      console.warn("⚠️ [Ollama] Missing performanceMetrics, using defaults");
      result.performanceMetrics = {
        estimatedCost: 0,
        ioIntensity: 0,
        cpuIntensity: 0,
        memoryUsage: 0
      };
    }
    
    // Enhance performance metrics with real execution stats if available
    if (executionStats && result.performanceMetrics) {
      result.performanceMetrics.estimatedCost = executionStats.queryCost;
      result.performanceMetrics.ioIntensity = Math.min(100, (executionStats.totalRowsExamined / 1000) * 10);
      result.performanceMetrics.cpuIntensity = Math.min(100, executionStats.joinCount * 15 + (executionStats.hasFilesort ? 20 : 0));
      result.performanceMetrics.memoryUsage = Math.min(100, (executionStats.hasTemporaryTable ? 40 : 0) + (executionStats.hasFilesort ? 20 : 0));
    }
    
    // Add EXPLAIN data to result
    const finalResult: AnalysisResult = {
      ...result,
      explainPlan: explainPlan,
      explainAnalyze: explainAnalyze,
      executionStats: executionStats
    };
    
    console.log("✅ [SQL Analysis] Analysis completed successfully!");
    console.log("📈 [SQL Analysis] Final result:", {
      summaryLength: finalResult.summary?.length || 0,
      risksCount: finalResult.risks?.length || 0,
      optimizationsCount: finalResult.optimizations?.length || 0,
      estimatedImpact: finalResult.estimatedImpact,
      hasExplainPlan: !!finalResult.explainPlan,
      hasExecutionStats: !!finalResult.executionStats
    });
    
    return finalResult;
  } catch (error: any) {
    console.error("❌ [SQL Analysis] Analysis failed:", error);
    console.error("❌ [SQL Analysis] Error details:", {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    
    if (error.message?.includes('fetch') || error.message?.includes('Failed to fetch')) {
      console.error("🔌 [Ollama] Connection error - Ollama may not be running");
      throw new Error("Failed to connect to Ollama. Make sure Ollama is running on http://localhost:11434");
    }
    throw new Error(error.message || "Analysis failed. Please check your SQL syntax.");
  }
};

