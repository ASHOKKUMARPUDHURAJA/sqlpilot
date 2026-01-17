# SQLPilot - SQL Performance Analyzer

A comprehensive SQL query performance analysis tool that combines real MySQL EXPLAIN plans with AI-powered insights using Ollama (DeepSeek-R1).

## Features

- 🔌 **Real MySQL Connections** - Connect to actual MySQL databases
- 📊 **EXPLAIN & EXPLAIN ANALYZE** - Get real execution plans from MySQL
- 🤖 **AI-Powered Analysis** - Deep insights using Ollama with DeepSeek-R1 model
- 📈 **Performance Charts** - Visual analytics with Recharts
- 🎯 **Execution Statistics** - Detailed metrics and performance indicators
- 💡 **Optimization Suggestions** - AI-generated recommendations

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Backend Server

The backend server handles MySQL connections. Install backend dependencies:

```bash
npm install express mysql2 cors
```

Then start the server:

```bash
node services/backend-server.js
```

Or add to your `package.json`:

```json
{
  "scripts": {
    "server": "node services/backend-server.js",
    "dev": "vite",
    "build": "vite build"
  }
}
```

The backend server will run on `http://localhost:3001`

### 3. Setup Ollama

Make sure Ollama is running and the DeepSeek-R1 model is installed:

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Install DeepSeek-R1 model
ollama pull deepseek-r1:7b
```

### 4. Start Frontend

```bash
npm run dev
```

## Usage

1. **Connect to MySQL**: Enter your MySQL credentials and click "Test Connection"
2. **Enter SQL Query**: Type your SQL query in the text area
3. **Analyze**: Click "Run DeepSeek Analysis" to get:
   - Real EXPLAIN plan from MySQL
   - AI-powered performance analysis
   - Execution statistics
   - Optimization suggestions
   - Performance charts

## Project Structure

```
├── services/
│   ├── backend-server.js    # Express backend for MySQL connections
│   ├── mysqlService.ts      # MySQL connection and EXPLAIN execution
│   └── ollamaService.ts     # Ollama AI analysis service
├── components/
│   ├── AnalysisView.tsx     # Main analysis display
│   ├── ExplainPlanView.tsx  # EXPLAIN plan visualization
│   ├── PerformanceCharts.tsx # Performance charts
│   └── MetricsChart.tsx    # Resource metrics
└── App.tsx                  # Main application component
```

## Environment Variables

Create a `.env` file for custom API URLs:

```
VITE_API_URL=http://localhost:3001/api
```

## Features in Detail

### Real MySQL Analysis
- Executes `EXPLAIN` to get query execution plan
- Executes `EXPLAIN ANALYZE` (MySQL 8.0.18+) for actual execution times
- Parses execution statistics (rows examined, cost, indexes used)

### AI Analysis
- Combines MySQL EXPLAIN data with AI insights
- Provides detailed explanations and recommendations
- Generates optimized query suggestions

### Visualizations
- Bar charts for resource intensity
- Row efficiency comparisons
- Performance breakdown pie charts
- Execution plan tables with color-coded indicators

## Troubleshooting

### Backend Connection Issues
- Ensure the backend server is running on port 3001
- Check MySQL credentials are correct
- Verify MySQL server is accessible

### Ollama Issues
- Ensure Ollama is running: `ollama serve`
- Check model is installed: `ollama list`
- Verify model name matches: `deepseek-r1:7b`

### Empty Responses
- Check browser console for detailed error logs
- Verify backend API is accessible
- Check MySQL query syntax

## License

MIT
