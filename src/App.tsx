/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Workflow, 
  Settings, 
  ListRestart, 
  Terminal, 
  AlertCircle, 
  CheckCircle2, 
  Sparkles, 
  FileJson, 
  Wrench, 
  Layout, 
  ShieldCheck, 
  Database, 
  Server, 
  HelpCircle, 
  LineChart, 
  BookOpen, 
  RefreshCw, 
  ArrowRight,
  Plus,
  Trash2,
  Lock,
  ChevronRight
} from 'lucide-react';
import { AppSchema, CompileResult, PipelineStage, ValidationError, RepairStep, BenchmarkItem, DbTable, ApiEndpoint, UiPage } from './types';

// Let's create an elegant, responsive front-end compiler simulation UI
export default function App() {
  const [promptInput, setPromptInput] = useState<string>("Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics.");
  const [pipelineMode, setPipelineMode] = useState<'fast' | 'thorough'>('thorough');
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'compiler' | 'simulator' | 'evaluation' | 'about'>('compiler');
  
  // Compiler state outputs
  const [currentResult, setCurrentResult] = useState<CompileResult | null>(null);
  const [benchmarks, setBenchmarks] = useState<BenchmarkItem[]>([]);
  const [compilerHistory, setCompilerHistory] = useState<CompileResult[]>([]);
  
  // Simulator State outputs
  const [simulatedDb, setSimulatedDb] = useState<Record<string, any[]>>({});
  const [simulatedLogs, setSimulatedLogs] = useState<Array<{ timestamp: string; type: string; message: string }>>([]);
  const [selectedSimTable, setSelectedSimTable] = useState<string>("");
  const [activeSimPageId, setActiveSimPageId] = useState<string>("");
  const [simulatedUserRole, setSimulatedUserRole] = useState<string>("Admin");
  
  // Custom simulator interactions state
  const [formInputs, setFormInputs] = useState<Record<string, string>>({});
  const [apiLogsFilters, setApiLogsFilters] = useState<string>("all");
  const [isTestingCustomQuery, setIsTestingCustomQuery] = useState<boolean>(false);

  // Load initial assets, benchmarks, and history
  useEffect(() => {
    fetchBenchmarks();
    fetchHistory();
    fetchSimulatorDb();
  }, []);

  const fetchBenchmarks = async () => {
    try {
      const res = await fetch('/api/benchmarks');
      const data = await res.json();
      setBenchmarks(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      setCompilerHistory(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSimulatorDb = async () => {
    try {
      const res = await fetch('/api/simulator/db');
      const data = await res.json();
      setSimulatedDb(data.database || {});
      setSimulatedLogs(data.logs || []);
      
      // Auto-select first simulated table
      const tables = Object.keys(data.database || {});
      if (tables.length > 0 && !selectedSimTable) {
        setSelectedSimTable(tables[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Compile prompt execution trigger
  const handleCompile = async (overridePrompt?: string) => {
    const promptToSend = overridePrompt !== undefined ? overridePrompt : promptInput;
    if (!promptToSend.trim()) return;

    setIsCompiling(true);
    setCurrentResult(null);

    try {
      const response = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptToSend, mode: pipelineMode })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Compilation failed. Check your GEMINI_API_KEY.");
      }

      const result: CompileResult = await response.json();
      setCurrentResult(result);
      fetchHistory();
      fetchSimulatorDb();

      // Auto-route helper states
      if (result.appSchema) {
        if (result.appSchema.uiSchema?.pages?.length > 0) {
          setActiveSimPageId(result.appSchema.uiSchema.pages[0].id);
        }
        if (result.appSchema.metadata?.roles?.length > 0) {
          setSimulatedUserRole(result.appSchema.metadata.roles[0]);
        }
      }
    } catch (err: any) {
      // Craft fallback for failed schema compiling display
      const failedResult: CompileResult = {
        prompt: promptToSend,
        appSchema: null,
        stages: [
          { id: 'triage', name: "Intent Analysis & Edge Triage", status: 'failed', output: err.message, latencyMs: 120 }
        ],
        validationErrors: [{ type: 'syntax', severity: 'error', path: 'API Key config', message: err.message }],
        repairsRun: [],
        success: false,
        totalLatencyMs: 120,
        costEstimate: 0,
        mode: pipelineMode
      };
      setCurrentResult(failedResult);
    } finally {
      setIsCompiling(false);
    }
  };

  // Quick preset loader
  const loadPreset = (prompt: string) => {
    setPromptInput(prompt);
  };

  // Simulate Page view click
  const runSimulatedPageTransition = (pageRoute: string, pageId: string) => {
    setActiveSimPageId(pageId);
    triggerLog('api_call', `[ROUTING]: User navigated internally to path: ${pageRoute}`);
  };

  // Push local trace logs inside simulation container
  const triggerLog = (type: string, message: string) => {
    const newLog = {
      timestamp: new Date().toISOString(),
      type,
      message
    };
    setSimulatedLogs(prev => [newLog, ...prev]);
  };

  // RESTful API Endpoint execution action handler
  const handleApiEndpointCall = async (endpoint: ApiEndpoint, payload?: any) => {
    try {
      const response = await fetch('/api/simulator/api/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpointId: endpoint.id,
          method: endpoint.method,
          path: endpoint.path,
          role: simulatedUserRole,
          payload: payload || { sample_text: "Form payload input content" },
          tableTarget: endpoint.targetTable
        })
      });

      const data = await response.json();
      if (!response.ok) {
        triggerLog('auth_check', `[ERROR]: Call to API ${endpoint.id} failed: ${data.error}`);
        alert(`API Action Blocked by Auth Gate: ${data.error}`);
        return;
      }

      triggerLog('api_call', `[SUCCESS]: API ${endpoint.method} ${endpoint.path} resolved successfully.`);
      fetchSimulatorDb();
    } catch (e: any) {
      console.error(e);
    }
  };

  // Submit simulated custom UI input form
  const handleFormSubmit = async (page: UiPage, component: any) => {
    // Collect bound DB writing endpoint
    const action = component.actions?.[0];
    if (!action) {
      triggerLog('api_call', `[FORM ERROR]: No matched action API endpoints attached directly to this Form.`);
      return;
    }

    const matchedEp = currentResult?.appSchema?.apiSchema?.endpoints.find(e => e.id === action.api_target);
    if (!matchedEp) {
      triggerLog('api_call', `[FORM ERROR]: Action API mismatch. Target '${action.api_target}' is dead or unmapped.`);
      return;
    }

    // Build values based on state
    const writeData: Record<string, any> = {};
    const keyPrefix = `${page.id}-${component.id}-`;
    
    Object.keys(formInputs).forEach(k => {
      if (k.startsWith(keyPrefix)) {
        const fieldName = k.replace(keyPrefix, '');
        writeData[fieldName] = formInputs[k];
      }
    });

    await handleApiEndpointCall(matchedEp, writeData);
    
    // Reset Form fields
    const resetForm: Record<string, string> = { ...formInputs };
    Object.keys(formInputs).forEach(k => {
      if (k.startsWith(keyPrefix)) {
        resetForm[k] = "";
      }
    });
    setFormInputs(resetForm);
  };

  // Reset simulator state db
  const handleResetSimulatorDb = async () => {
    try {
      await fetch('/api/simulator/reset', { method: 'POST' });
      fetchSimulatorDb();
    } catch (e) {
      console.error(e);
    }
  };

  // Trigger Benchmark compile batch
  const runBenchmarkItem = (benchmark: BenchmarkItem) => {
    setPromptInput(benchmark.prompt);
    setActiveTab('compiler');
    handleCompile(benchmark.prompt);
  };

  // Calculation of Evaluation dataset parameters
  const getEvaluationStats = () => {
    if (compilerHistory.length === 0) {
      return {
        successRate: 0,
        avgLatencyMs: 0,
        totalRuns: 0,
        repairsRequiredCount: 0,
        averageErrors: 0
      };
    }

    const totalRuns = compilerHistory.length;
    const standardRuns = compilerHistory.filter(h => h.success).length;
    const successRate = Math.round((standardRuns / totalRuns) * 100);
    const avgLatencyMs = Math.round(compilerHistory.reduce((acc, curr) => acc + curr.totalLatencyMs, 0) / totalRuns);
    const repairsRequiredCount = compilerHistory.filter(h => h.repairsRun && h.repairsRun.length > 0).length;
    const averageErrors = parseFloat((compilerHistory.reduce((acc, curr) => acc + curr.validationErrors.length, 0) / totalRuns).toFixed(1));

    return {
      successRate,
      avgLatencyMs,
      totalRuns,
      repairsRequiredCount,
      averageErrors
    };
  };

  const evalStats = getEvaluationStats();

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Visual Header Banner */}
      <header className="border-b border-slate-800 bg-slate-950/80 px-6 py-4 sticky top-0 backdrop-blur-md z-40 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 p-2 rounded-xl shadow-lg ring-1 ring-white/10">
            <Settings className="h-6 w-6 text-white animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
              AI Software Generation Compiler
            </h1>
            <p className="text-xs text-slate-400">Strict Multi-Stage Schema Compiler, Validator & Sandbox Live Simulator</p>
          </div>
        </div>
        
        {/* Upper Navigation Rail */}
        <nav className="flex space-x-1 bg-slate-900 border border-slate-800 p-1 rounded-lg">
          <button 
            id="nav-btn-compiler"
            onClick={() => setActiveTab('compiler')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${activeTab === 'compiler' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
          >
            <div className="flex items-center space-x-1.5">
              <Workflow className="h-3.5 w-3.5" />
              <span>Multi-Stage Pipeline</span>
            </div>
          </button>
          
          <button 
            id="nav-btn-simulator"
            onClick={() => setActiveTab('simulator')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${activeTab === 'simulator' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
          >
            <div className="flex items-center space-x-1.5">
              <Server className="h-3.5 w-3.5" />
              <span>Sandbox Simulator</span>
              {currentResult && currentResult.success && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </div>
          </button>
          
          <button 
            id="nav-btn-evaluation"
            onClick={() => setActiveTab('evaluation')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${activeTab === 'evaluation' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
          >
            <div className="flex items-center space-x-1.5">
              <LineChart className="h-3.5 w-3.5" />
              <span>Evaluation & Quality</span>
            </div>
          </button>

          <button 
            id="nav-btn-about"
            onClick={() => setActiveTab('about')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${activeTab === 'about' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
          >
            <div className="flex items-center space-x-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Specs & Goals</span>
            </div>
          </button>
        </nav>
      </header>

      {/* Main Container Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 gap-6">
        
        {/* SECTION A: THE CORE MULTI-STAGE COMPILER WORKSPACE */}
        {activeTab === 'compiler' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT INPUT COLUMN (PANELS) */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* COMPILER PROMPT INPUT CARD */}
              <div id="compiler-input-card" className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-5 shadow-2xl relative overflow-hidden backdrop-blur-md">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2 text-indigo-400 font-semibold text-sm">
                    <Sparkles className="h-4 w-4" />
                    <span>User Requirements Spec Prompt</span>
                  </div>
                  
                  {/* Select Pipe Strategy */}
                  <div className="flex items-center bg-slate-900 border border-slate-800 p-1 rounded-lg">
                    <button 
                      onClick={() => setPipelineMode('thorough')}
                      className={`text-[10px] px-2 py-1 rounded font-medium transition-all ${pipelineMode === 'thorough' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                      title="Generates complete intermediate steps (Intent -> Design -> Validation -> Repair)"
                    >
                      Thorough Mode
                    </button>
                    <button 
                      onClick={() => setPipelineMode('fast')}
                      className={`text-[10px] px-2 py-1 rounded font-medium transition-all ${pipelineMode === 'fast' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                      title="Straight schema build bypassing intermediate layers"
                    >
                      Fast Mode
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <textarea 
                    id="spec-prompt-input"
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    placeholder="Enter an open-ended specification... e.g., 'Build an onboarding portal where students apply to teachers on specific dates, requiring admin approval...'"
                    className="w-full h-44 bg-slate-900 border border-slate-850 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-200 placeholder-slate-500 resize-none font-mono"
                  />
                  
                  {isCompiling && (
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col justify-center items-center space-y-3 rounded-lg">
                      <RefreshCw className="h-8 w-8 text-indigo-400 animate-spin" />
                      <p className="text-xs text-indigo-300 font-medium animate-pulse">Running multi-stage pipelines...</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 mt-4">
                  <button 
                    id="btn-trigger-compile"
                    onClick={() => handleCompile()}
                    disabled={isCompiling || !promptInput.trim()}
                    className="flex-1 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 active:scale-98 transition-all px-4 py-2.5 rounded-lg text-xs font-semibold text-white shadow-lg shadow-indigo-950/40 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Compile Specification</span>
                  </button>
                  <button 
                    id="btn-reset-db"
                    onClick={handleResetSimulatorDb}
                    className="p-2.5 bg-slate-900 hover:bg-slate-850 text-slate-400 hover:text-slate-200 rounded-lg border border-slate-800 transition-colors"
                    title="Clear Sandbox Database State"
                  >
                    <ListRestart className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* PRODUCT PRESET SELECTOR CARD */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-5 shadow-lg backdrop-blur-md">
                <div className="flex items-center text-slate-300 font-semibold text-sm mb-3">
                  <BookOpen className="h-4 w-4 text-emerald-400 mr-2" />
                  <span>Choose Preset Spec (Test Cases)</span>
                </div>
                
                <p className="text-xs text-slate-400 mb-3">
                  Quickly try 4 distinctive types of specifications containing either conflicting requirements, or standard features.
                </p>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {[
                    {
                      label: "Standard CRM Workflow (Normal spec)",
                      prompt: "Build an elegant CRM. Includes tables for contacts, sales targets, and notes. Normal users create/read. Admins read write all items."
                    },
                    {
                      label: "Dog Grooming App (Vague / Incomplete spec)",
                      prompt: "Make a booking system for dog grooming slots but there is no comment field or appointment slots schema detailed."
                    },
                    {
                      label: "Conflicting Access Privileges (Contradictory gates spec)",
                      prompt: "A secure medical ledger. Normal users can open patient records including VIP records for free without permission, but Admin users must apply for access keys."
                    },
                    {
                      label: "Trello Workspaces Board (Hierarchical relational spec)",
                      prompt: "Workspace board. Workspaces contain boards. Boards hold columns. Columns contain cards. Deep complex database relationships."
                    }
                  ].map((preset, idx) => (
                    <button 
                      key={idx}
                      onClick={() => loadPreset(preset.prompt)}
                      className="w-full text-left bg-slate-900/60 hover:bg-slate-900 border border-slate-850 hover:border-slate-800 p-2.5 rounded-lg transition-all flex justify-between items-center group text-xs text-slate-300"
                    >
                      <span className="font-medium truncate mr-1.5">{preset.label}</span>
                      <ChevronRight className="h-3 w-3 text-slate-500 group-hover:text-indigo-400" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT SIDE OUTPUT LOG PIPELINE COLUMN */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* COGNITIVE PIPELINE STAGED STEPS TRACKER */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-5 shadow-2xl relative overflow-hidden backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
                  <div className="flex items-center space-x-2 text-indigo-400 font-semibold text-sm">
                    <Workflow className="h-4 w-4" />
                    <span>Staged Pipeline Compilation Log Feed</span>
                  </div>
                  {currentResult && (
                    <div className="text-slate-400 text-xs flex items-center space-x-3">
                      <span>Latency: <strong className="text-indigo-300">{(currentResult.totalLatencyMs / 1000).toFixed(2)}s</strong></span>
                      <span className="w-1 h-1 bg-slate-800 rounded-full" />
                      <span>Cost: <strong className="text-indigo-300">${currentResult.costEstimate.toFixed(5)}</strong></span>
                    </div>
                  )}
                </div>

                {!currentResult && !isCompiling && (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                    <Terminal className="h-12 w-12 text-slate-700 mb-3 stroke-1" />
                    <p className="text-sm font-medium">No Compilation Context Recorded</p>
                    <p className="text-xs max-w-xs text-center mt-1">Specify an app configuration prompt and click "Compile Specification" to trigger the multi-stage system.</p>
                  </div>
                )}

                {/* Staged output displays */}
                {(currentResult || isCompiling) && (
                  <div className="space-y-4">
                    {/* Render each Stage */}
                    {(currentResult?.stages || [
                      { id: 'triage', name: "Intent Analysis & Edge Triage", status: 'running' },
                      { id: 'intent', name: "Intent Extraction", status: 'idle' },
                      { id: 'design', name: "Architecture & Entity Mapping", status: 'idle' },
                      { id: 'generation', name: "Unified Schema Compiler", status: 'idle' },
                      { id: 'validation', name: "Sanitation & Intelligent Repair", status: 'idle' },
                      { id: 'refinement', name: "Final Refinement Optimizer", status: 'idle' }
                    ] as PipelineStage[]).map((stage, idx) => {
                      const isThoroughActive = pipelineMode === 'thorough' || ['triage', 'generation', 'validation', 'refinement'].includes(stage.id);
                      if (!isThoroughActive) return null;

                      return (
                        <div key={idx} className="bg-slate-900/40 border border-slate-850 rounded-lg p-3.5 transition-all">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2.5">
                              {/* Status bullets */}
                              {stage.status === 'completed' && <CheckCircle2 className="h-4 w-4 text-emerald-400 fill-emerald-400/10" />}
                              {stage.status === 'running' && <RefreshCw className="h-4 w-4 text-indigo-400 animate-spin" />}
                              {stage.status === 'failed' && <AlertCircle className="h-4 w-4 text-rose-400 fill-rose-400/10" />}
                              {stage.status === 'idle' && <span className="w-1.5 h-1.5 rounded-full bg-slate-700 ml-1 mr-1" />}
                              
                              <span className="text-xs font-semibold text-slate-200">{idx+1}. {stage.name}</span>
                            </div>

                            <div className="flex items-center space-x-2">
                              {stage.latencyMs !== undefined && (
                                <span className={`text-[10px] ${stage.latencyMs > 2000 ? 'text-amber-400' : 'text-slate-500'}`}>{stage.latencyMs}ms</span>
                              )}
                              <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                                stage.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                                stage.status === 'running' ? 'bg-indigo-500/10 text-indigo-400' :
                                stage.status === 'failed' ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-800 text-slate-500'
                              }`}>
                                {stage.status}
                              </span>
                            </div>
                          </div>

                          {/* Raw logs output */}
                          {stage.output && (
                            <div className="mt-2 bg-slate-950/80 rounded border border-slate-850 p-2.5 font-mono text-[11px] text-slate-400 leading-relaxed max-h-36 overflow-y-auto whitespace-pre-wrap">
                              {stage.output}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* ATOMIC REPAIRS APPLIED (THE "INTELLIGENT REPAIR ENGINE") */}
                    {currentResult && currentResult.repairsRun && currentResult.repairsRun.length > 0 && (
                      <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3.5">
                        <div className="flex items-center space-x-2 text-amber-400 text-xs font-semibold mb-2">
                          <Wrench className="h-4 w-4" />
                          <span>Intelligent Repairs Implemented Automatically ({currentResult.repairsRun.length})</span>
                        </div>
                        
                        <div className="space-y-3">
                          {currentResult.repairsRun.map((repair, rIdx) => (
                            <div key={rIdx} className="bg-slate-950 rounded border border-amber-950 p-2 text-[11px]">
                              <p className="text-amber-500 font-medium font-mono mb-1">{repair.explanation}</p>
                              
                              <div className="grid grid-cols-2 gap-2 mt-1">
                                <div>
                                  <span className="text-[9px] text-slate-500 block uppercase tracking-wider font-bold">Input Error Context</span>
                                  <pre className="bg-slate-900 border border-slate-800 p-1.5 text-[10px] overflow-x-auto text-rose-400 max-h-24 font-mono">{repair.originalValue}</pre>
                                </div>
                                <div>
                                  <span className="text-[9px] bg-emerald-500/10 text-emerald-300 block uppercase tracking-wider font-bold">Repaired Safe Schema</span>
                                  <pre className="bg-slate-900 border border-slate-850 p-1.5 text-[10px] overflow-x-auto text-emerald-400 max-h-24 font-mono">{repair.repairedValue}</pre>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* COMPILATION SUMMARY BANNER */}
                    {currentResult && (
                      <div className={`p-4 rounded-lg flex items-center justify-between border ${
                        currentResult.success 
                        ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-300' 
                        : 'bg-rose-500/5 border-rose-500/20 text-rose-400'
                      }`}>
                        <div className="flex items-center space-x-3">
                          {currentResult.success ? (
                            <div className="bg-emerald-500/15 p-2 rounded-full text-emerald-400">
                              <CheckCircle2 className="h-5 w-5" />
                            </div>
                          ) : (
                            <div className="bg-rose-500/15 p-2 rounded-full text-rose-400">
                              <AlertCircle className="h-5 w-5" />
                            </div>
                          )}
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-wider">
                              {currentResult.success ? 'Compilation Succeeded' : 'Compilation Failed / Warned'}
                            </h4>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {currentResult.success 
                                ? 'Pristine, syntactically-valid JSON compiled. Application active in Sandbox simulator.'
                                : `Compiler raised validation hurdles requiring attention.`
                              }
                            </p>
                          </div>
                        </div>

                        {currentResult.success && (
                          <button 
                            onClick={() => setActiveTab('simulator')}
                            className="bg-indigo-600 hover:bg-indigo-500 active:scale-97 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-md transition-all flex items-center space-x-1.5"
                          >
                            <span>Open Simulator</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* LIVE SCHEMA JSON EXPLORER OR WARNING REPORT PANEL */}
              {currentResult && (
                <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-5 shadow-lg backdrop-blur-md">
                  <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-4">
                    <span className="text-indigo-400 text-sm font-semibold flex items-center">
                      <FileJson className="h-4 w-4 mr-2" />
                      Compiled Contract Output Schema Model
                    </span>
                    <span className="text-xs text-slate-500">AppSchema JSON (Safe / Strict JSON)</span>
                  </div>

                  {currentResult.validationErrors.length > 0 && (
                    <div className="mb-4 bg-rose-500/5 border border-rose-500/10 rounded-lg p-3">
                      <div className="text-xs flex items-center text-rose-400 font-bold mb-1.5">
                        <AlertCircle className="h-3.5 w-3.5 mr-1" />
                        Compilation validation report ({currentResult.validationErrors.length} notices)
                      </div>
                      <div className="space-y-1.5 text-[11px]">
                        {currentResult.validationErrors.map((err, errIdx) => (
                          <div key={errIdx} className="bg-slate-900/60 p-1.5 rounded text-slate-300 font-mono flex items-start space-x-1 border-l-2 border-rose-500">
                            <span className="text-[9px] uppercase font-semibold text-rose-400 px-1 py-0.2 rounded bg-rose-500/15 font-sans shrink-0 mr-1">{err.severity}</span>
                            <span>Path: <strong className="text-indigo-300">{err.path}</strong> - {err.message}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentResult.appSchema ? (
                    <div className="relative">
                      <pre className="text-slate-300 bg-slate-950 rounded-lg border border-slate-850 p-4 font-mono text-[11px] leading-relaxed max-h-96 overflow-y-auto">
                        {JSON.stringify(currentResult.appSchema, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-lg">
                      Could not construct abstract AST output trees.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION B: SANDBOX INTERACTIVE WEB APP SIMULATOR */}
        {activeTab === 'simulator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* NO SCHEMA ALERT */}
            {!currentResult?.appSchema && (
              <div className="lg:col-span-12 bg-slate-950 border border-slate-800 rounded-xl p-12 text-center shadow-lg">
                <Server className="h-16 w-16 text-slate-700 mx-auto mb-4 stroke-1" />
                <h3 className="text-lg font-bold text-slate-300">Sandbox App Simulator is Offline</h3>
                <p className="text-slate-500 text-sm max-w-sm mx-auto mt-2 mb-6">
                  Before launching the execution simulator sandbox, please run a successful prompt compilation first in the Multi-Stage Workspace.
                </p>
                <button 
                  onClick={() => setActiveTab('compiler')}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2.5 rounded-lg shadow-md transition"
                >
                  Return to Workspace
                </button>
              </div>
            )}

            {currentResult?.appSchema && (
              <>
                {/* SIMULATED CLIENT INTERFACE CANVAS PANEL (LEFT 8 COLUMNS) */}
                <div className="lg:col-span-8 bg-slate-950/80 border border-slate-800 rounded-xl shadow-2xl relative overflow-hidden flex flex-col min-h-[640px]">
                  
                  {/* SIMULATION HEADER CONTROLLER */}
                  <div className="bg-slate-950 border-b border-slate-900 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400">Sandbox App Simulator (Live Container)</span>
                    </div>

                    <div className="flex items-center space-x-3 text-xs">
                      {/* select simulated user role to check access gating policy */}
                      <div className="flex items-center space-x-1.5">
                        <span className="text-slate-400 font-medium">Actor Persona:</span>
                        <select 
                          value={simulatedUserRole}
                          onChange={(e) => {
                            setSimulatedUserRole(e.target.value);
                            triggerLog('auth_check', `[CONTEXT]: Switched role actor to context: '${e.target.value}'`);
                          }}
                          className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-indigo-300 font-semibold focus:outline-none"
                        >
                          {currentResult.appSchema.metadata.roles.map((r, rIdx) => (
                            <option key={rIdx} value={r}>{r}</option>
                          ))}
                        </select>
                      </div>

                      <div className="w-px h-4 bg-slate-800" />

                      <button 
                        onClick={handleResetSimulatorDb}
                        className="text-amber-400 hover:text-amber-300 font-bold flex items-center space-x-1 select-none"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Restart runtime memory</span>
                      </button>
                    </div>
                  </div>

                  {/* ACTIVE CLIENT PREVIEW CANVAS PANEL */}
                  <div className="flex-1 p-6 bg-slate-900/40 relative">
                    {/* Simulated Nav Bar if metadata exists */}
                    <div className="w-full bg-slate-950 border border-slate-800/80 rounded-xl p-4 shadow-md flex items-center justify-between mb-6">
                      <div className="flex items-center space-x-2">
                        <Layout className="h-4 w-4 text-indigo-400" />
                        <span className="text-sm font-bold text-slate-100">{currentResult.appSchema.metadata.name}</span>
                        <span className="text-[10px] bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded text-indigo-300 font-bold capitalize">
                          {currentResult.appSchema.uiSchema.pages.find(p => p.id === activeSimPageId)?.layout || 'default'}
                        </span>
                      </div>

                      {/* Routes/Tab options */}
                      <div className="flex items-center space-x-1 bg-slate-900 border border-slate-850 p-1 rounded-lg">
                        {currentResult.appSchema.uiSchema.pages.map((p, pIdx) => (
                          <button 
                            key={pIdx}
                            onClick={() => runSimulatedPageTransition(p.route, p.id)}
                            className={`px-3 py-1 text-[11px] rounded font-medium transition ${activeSimPageId === p.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                          >
                            {p.title}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* RENDER DYNAMIC UI COMPONENTS OF CURRENT SIMULATED PAGE */}
                    {(() => {
                      const activePage = currentResult.appSchema.uiSchema.pages.find(p => p.id === activeSimPageId);
                      if (!activePage) {
                        return <div className="text-center p-12 text-slate-500">Empty Page configuration detected.</div>;
                      }

                      return (
                        <div className="space-y-6">
                          {activePage.components.map((component, compIdx) => {
                            
                            // 1. STATS_GRID COMPONENT
                            if (component.type === 'stats_grid') {
                              return (
                                <div key={compIdx} id={component.id} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                  {(component.props.stats || [
                                    { label: "Mock Items Tracked", value: "3 records in table", change: "+100% live" }
                                  ]).map((stat, sIdx) => (
                                    <div key={sIdx} className="bg-slate-950 border border-slate-850 rounded-xl p-4 shadow">
                                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">{stat.label}</span>
                                      <div className="flex items-baseline space-x-1.5 mt-1">
                                        <span className="text-xl font-bold text-slate-100">{stat.value}</span>
                                        {stat.change && <span className="text-[9px] text-emerald-400 font-semibold">{stat.change}</span>}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              );
                            }

                            // 2. WELCOME BANNER
                            if (component.type === 'welcome') {
                              return (
                                <div key={compIdx} id={component.id} className="bg-gradient-to-r from-slate-950/80 to-slate-900 border border-slate-850 p-5 rounded-xl shadow relative overflow-hidden">
                                  <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl" />
                                  <h3 className="text-md font-extrabold text-slate-200">{component.props.welcome_message || "Platform Dashboard Hub"}</h3>
                                  <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-xl">{component.props.description || "Synthesially built app is currently executing live."}</p>
                                </div>
                              );
                            }

                            // 3. TABULAR DATA MATRIX
                            if (component.type === 'table') {
                              const targetTbl = component.props.table_target;
                              const tableRows = targetTbl ? (simulatedDb[targetTbl] || []) : [];
                              const tblColumns = currentResult?.appSchema?.dbSchema?.tables.find(t => t.name === targetTbl)?.columns || [];

                              return (
                                <div key={compIdx} id={component.id} className="bg-slate-950 border border-slate-850 rounded-xl shadow overflow-hidden">
                                  <div className="border-b border-slate-900 px-4 py-3 bg-slate-950/40 flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                      <Database className="h-4 w-4 text-indigo-400" />
                                      <span className="text-xs font-bold text-slate-300">{component.title}</span>
                                    </div>
                                    {targetTbl && (
                                      <span className="text-[9px] bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded text-indigo-300 font-mono font-bold">
                                        Bound Schema: {targetTbl}
                                      </span>
                                    )}
                                  </div>

                                  <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-xs">
                                      <thead>
                                        <tr className="bg-slate-950 text-slate-400 border-b border-slate-900 font-semibold uppercase tracking-wider text-[10px]">
                                          {tblColumns.map((col, cIdx) => (
                                            <th key={cIdx} className="px-4 py-2.5">{col.name}</th>
                                          ))}
                                          <th className="px-4 py-2.5">Actions</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-900">
                                        {tableRows.length === 0 ? (
                                          <tr>
                                            <td colSpan={tblColumns.length + 1} className="text-center py-8 text-xs text-slate-500 font-medium">
                                              No simulated data logged yet in table "{targetTbl || 'No Table Target'}". Run api operations or insert logs below.
                                            </td>
                                          </tr>
                                        ) : (
                                          tableRows.map((row, rIdx) => (
                                            <tr key={rIdx} className="hover:bg-slate-900/40 transition-colors">
                                              {tblColumns.map((col, cIdx) => {
                                                const val = row[col.name];
                                                const renderVal = typeof val === 'boolean' 
                                                  ? (val ? '✅ true' : '❌ false')
                                                  : (typeof val === 'object' ? JSON.stringify(val) : String(val ?? ''));
                                                return (
                                                  <td key={cIdx} className="px-4 py-2.5 font-medium text-slate-300">{renderVal}</td>
                                                );
                                              })}
                                              <td className="px-4 py-2.5">
                                                <button 
                                                  onClick={async () => {
                                                    if (!targetTbl) return;
                                                    const rowId = row.id || row.ID || 1;
                                                    await fetch('/api/simulator/db/query', {
                                                      method: 'POST',
                                                      headers: { 'Content-Type': 'application/json' },
                                                      body: JSON.stringify({ table: targetTbl, action: 'delete', data: { id: rowId } })
                                                    });
                                                    fetchSimulatorDb();
                                                  }}
                                                  className="text-[10px] text-rose-400 hover:text-rose-300 hover:underline"
                                                >
                                                  Delete
                                                </button>
                                              </td>
                                            </tr>
                                          ))
                                        )}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              );
                            }

                            // 4. CREATION / STORAGE SUBMISSION FORM COMPONENT
                            if (component.type === 'form') {
                              const fields = component.props.fields || ["name", "email", "notes"];
                              const targetTbl = component.props.table_target;

                              return (
                                <div key={compIdx} id={component.id} className="bg-slate-950 border border-slate-850 rounded-xl p-5 shadow-lg">
                                  <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-900">
                                    <span className="text-xs font-bold text-slate-200">{component.title}</span>
                                    {targetTbl && (
                                      <span className="text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded font-mono font-bold">
                                        REST API Target: {component.actions?.[0]?.api_target || "Mutator"}
                                      </span>
                                    )}
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                    {fields.map((field, fIdx) => {
                                      const key = `${activePage.id}-${component.id}-${field}`;
                                      return (
                                        <div key={fIdx} className="space-y-1">
                                          <label className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">{field}</label>
                                          <input 
                                            type="text"
                                            value={formInputs[key] || ""}
                                            onChange={(e) => setFormInputs({ ...formInputs, [key]: e.target.value })}
                                            placeholder={`Enter ${field}...`}
                                            className="w-full bg-slate-900 border border-slate-850 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-transparent font-medium"
                                          />
                                        </div>
                                      );
                                    })}
                                  </div>

                                  <button 
                                    onClick={() => handleFormSubmit(activePage, component)}
                                    className="mt-4 bg-indigo-600 hover:bg-indigo-500 hover:text-white transition px-4 py-2 rounded text-xs font-semibold text-slate-200 flex items-center space-x-1.5"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>Submit and Mutate DB logs</span>
                                  </button>
                                </div>
                              );
                            }

                            // 5. CHART METRICS PLOT
                            if (component.type === 'chart') {
                              return (
                                <div key={compIdx} id={component.id} className="bg-slate-950 border border-slate-850 rounded-xl p-5 shadow relative overflow-hidden">
                                  <div className="flex justify-between items-center mb-3">
                                    <span className="text-xs font-bold text-slate-200">{component.title}</span>
                                    <span className="text-[9px] text-slate-400 font-mono">Bound Axis: {component.props.x_axis || 'X'} - {component.props.y_axis || 'Y'}</span>
                                  </div>
                                  
                                  {/* Render an aesthetic SVG bar chart simulation */}
                                  <div className="h-32 flex items-end justify-between px-2 pt-4 relative border-b border-l border-slate-800">
                                    {/* Mock bars representing real seed data rows query */}
                                    {[35, 75, 45, 95, 60, 85].map((val, bIdx) => (
                                      <div key={bIdx} className="w-10 bg-gradient-to-t from-indigo-600 to-purple-500 rounded-t-md hover:from-indigo-500 hover:to-purple-400 transition-all duration-200 cursor-pointer relative group flex flex-col items-center" style={{ height: `${val}%` }}>
                                        <div className="absolute -top-7 bg-indigo-600 text-[10px] font-bold px-1 py-0.5 rounded shadow opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none text-white font-mono">
                                          {val}%
                                        </div>
                                        <div className="text-[8px] text-slate-500 font-semibold absolute -bottom-5 font-mono">{`Seq_${bIdx}`}</div>
                                      </div>
                                    ))}
                                  </div>

                                  <div className="h-5" />
                                </div>
                              );
                            }

                            return null;
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* SANDBOX CONTROLLER PANEL / API EXECUTOR & RUNTIME TRACE LOGS (RIGHT 4 COLUMNS) */}
                <div className="lg:col-span-4 space-y-6">
                  
                  {/* DIRECT EXPLICIT REST API INVOKER */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
                    <div className="flex items-center space-x-2 text-indigo-400 font-bold text-xs mb-3.5 pb-2 border-b border-slate-900">
                      <Server className="h-4 w-4" />
                      <span>Simulated API Endpoints ({currentResult.appSchema.apiSchema.endpoints.length})</span>
                    </div>

                    <p className="text-[11px] text-slate-400 mb-3.5 leading-relaxed">
                      Manually fire and invoke REST queries. Role privileges are evaluated in compliance with safety tables.
                    </p>

                    <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                      {currentResult.appSchema.apiSchema.endpoints.map((ep, epIdx) => (
                        <div key={epIdx} className="bg-slate-900 p-2.5 rounded-lg border border-slate-850 flex items-center justify-between text-xs hover:border-slate-800 transition">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                                ep.method === 'GET' ? 'bg-indigo-500/10 text-indigo-300' :
                                ep.method === 'POST' ? 'bg-amber-500/10 text-amber-300 animate-pulse' :
                                ep.method === 'DELETE' ? 'bg-rose-500/10 text-rose-300' : 'bg-slate-800 text-slate-400'
                              }`}>
                                {ep.method}
                              </span>
                              <strong className="text-slate-300">{ep.id}</strong>
                            </div>
                            <p className="text-[10px] text-slate-400 hover:text-slate-300 mt-1 truncate max-w-[180px]" title={ep.path}>{ep.path}</p>
                          </div>

                          <button 
                            onClick={() => handleApiEndpointCall(ep)}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px] px-2.5 py-1.5 rounded"
                          >
                            Invoke
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* LOGS TERMINAL FEED PANELS */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-2xl relative overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-900 pb-2 mb-3.5">
                      <div className="flex items-center space-x-2 text-indigo-400 font-bold text-xs">
                        <Terminal className="h-4 w-4 text-emerald-400 animate-pulse" />
                        <span>Live Runtime Trace Logs Feed</span>
                      </div>

                      <select 
                        value={apiLogsFilters}
                        onChange={(e) => setApiLogsFilters(e.target.value)}
                        className="bg-slate-900 border border-slate-800 text-[10px] rounded px-1.5 py-0.5 text-slate-300 focus:outline-none"
                      >
                        <option value="all">All Logs</option>
                        <option value="api_call">API Rest Calls</option>
                        <option value="db_write">DB Mutations</option>
                        <option value="auth_check">Rbac Access Gate</option>
                      </select>
                    </div>

                    <div className="bg-slate-950 rounded border border-slate-850 p-2.5 h-[230px] overflow-y-auto font-mono text-[10px] text-slate-300 divide-y divide-slate-900 space-y-1">
                      {simulatedLogs.filter(log => apiLogsFilters === 'all' || log.type === apiLogsFilters).length === 0 ? (
                        <p className="text-center text-slate-500 py-12">Waiting for interaction inputs log records...</p>
                      ) : (
                        simulatedLogs
                          .filter(log => apiLogsFilters === 'all' || log.type === apiLogsFilters)
                          .map((log, lIdx) => {
                            let typeColor = 'text-indigo-400';
                            if (log.type === 'db_write') typeColor = 'text-amber-400';
                            if (log.type === 'db_read') typeColor = 'text-emerald-400';
                            if (log.type === 'auth_check') typeColor = 'text-pink-400';

                            return (
                              <div key={lIdx} className="pt-1.5 pb-1 flex flex-col leading-relaxed">
                                <div className="flex items-center justify-between mb-0.5">
                                  <span className={`font-bold uppercase tracking-wider ${typeColor}`}>{log.type}</span>
                                  <span className="text-slate-500 text-[9px]">{new Date(log.timestamp).toLocaleTimeString()}</span>
                                </div>
                                <span className="text-slate-300 whitespace-pre-wrap">{log.message}</span>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* SECTION C: SYSTEM EVALUATION FRAMEWORK & REPORT DATASET */}
        {activeTab === 'evaluation' && (
          <div className="space-y-6">
            
            {/* EVAL STATS KPI COUNTERS */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-5 shadow-md flex items-center space-x-3.5">
                <div className="p-3.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Telemetry Success Rate</span>
                  <span className="text-2xl font-bold font-mono text-slate-100">{evalStats.successRate}%</span>
                </div>
              </div>

              <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-5 shadow-md flex items-center space-x-3.5">
                <div className="p-3.5 bg-indigo-500/10 text-indigo-400 rounded-xl">
                  <RefreshCw className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Repairs Required</span>
                  <span className="text-2xl font-bold font-mono text-slate-100">{evalStats.repairsRequiredCount} times</span>
                </div>
              </div>

              <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-5 shadow-md flex items-center space-x-3.5">
                <div className="p-3.5 bg-purple-500/10 text-purple-400 rounded-xl">
                  <Workflow className="h-6 w-6 animate-pulse" />
                </div>
                <div>
                  <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Average Compilation Duration</span>
                  <span className="text-2xl font-bold font-mono text-slate-100">{evalStats.avgLatencyMs}ms</span>
                </div>
              </div>

              <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-5 shadow-md flex items-center space-x-3.5">
                <div className="p-3.5 bg-pink-500/10 text-pink-400 rounded-xl">
                  <Terminal className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Total Pipeline Invocations</span>
                  <span className="text-2xl font-bold font-mono text-slate-100">{evalStats.totalRuns} compiles</span>
                </div>
              </div>
            </div>

            {/* EVAL COMPILERS SPECS DATASET GRIDS */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* TARGET THE 20 EVALUATION TEST SUITE PROMPTS (LEFT COLUMN) */}
              <div className="lg:col-span-7 bg-slate-950/50 border border-slate-800 rounded-xl p-5 shadow-lg">
                <h4 className="text-sm font-bold text-slate-200 mb-2">Evaluative Test Suite Benchmark (20 Comprehensive Cases)</h4>
                <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                  Required by PDF constraints. Includes 10 standard items, and 10 extreme scenarios (incomplete, conflicting, vague) to verify deterministic self-repair features.
                </p>

                <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                  {benchmarks.map((bm, pIdx) => (
                    <div key={pIdx} className="bg-slate-900/60 border border-slate-850 rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between text-xs hover:border-slate-800 transition gap-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                            bm.category === 'standard' ? 'bg-indigo-500/10 text-indigo-300' :
                            bm.category === 'vague' ? 'bg-amber-500/10 text-amber-300' :
                            bm.category === 'conflicting' ? 'bg-rose-500/10 text-rose-300 animate-pulse' :
                            'bg-slate-800 text-slate-400'
                          }`}>
                            {bm.category}
                          </span>
                          <strong className="text-slate-200">{bm.name}</strong>
                        </div>
                        <p className="text-slate-400 text-[11px] mt-1 leading-relaxed italic">"{bm.prompt}"</p>
                      </div>

                      <button 
                        onClick={() => runBenchmarkItem(bm)}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px] px-3 py-1.5 rounded whitespace-nowrap self-start md:self-auto"
                      >
                        Run Benchmark
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* TELEMETRY HISTORY GRIDS LOG (RIGHT COLUMN) */}
              <div className="lg:col-span-5 bg-slate-950/50 border border-slate-800 rounded-xl p-5 shadow-lg">
                <h4 className="text-sm font-bold text-slate-200 mb-1">Telemetry Execution Ledger logs</h4>
                <p className="text-xs text-slate-400 mb-3.5">History of prompts evaluated by the multi-stage system design core.</p>

                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                  {compilerHistory.length === 0 ? (
                    <div className="text-center py-20 text-slate-500 font-medium text-xs">
                      No compiler telemetry log context recorded.
                    </div>
                  ) : (
                    compilerHistory.map((hist, hIdx) => (
                      <div key={hIdx} className="bg-slate-900 border border-slate-850 rounded-lg p-3.5 text-xs">
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="text-[10px] uppercase font-bold text-slate-400 font-mono">Run #{compilerHistory.length - hIdx}</span>
                          <span className={`font-mono text-[10px] font-bold ${hist.success ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {hist.success ? 'SUCCESS' : 'WARNING / FAIL'}
                          </span>
                        </div>
                        
                        <p className="text-slate-300 truncate mb-2 mt-1 leading-relaxed italic">"{hist.prompt}"</p>
                        
                        <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-955 border border-slate-900 p-2 font-mono">
                          <div>
                            <span className="text-slate-500 block">Total Latency</span>
                            <strong className="text-slate-300">{hist.totalLatencyMs}ms</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Errors / Warnings</span>
                            <strong className="text-slate-300">{hist.validationErrors.length}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Strategy Mode</span>
                            <strong className="text-indigo-400 uppercase">{hist.mode}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Cost Token Estimate</span>
                            <strong className="text-slate-300">${hist.costEstimate.toFixed(5)}</strong>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION D: SPEC & GOALS PANEL SECTION */}
        {activeTab === 'about' && (
          <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6 shadow-xl max-w-4xl mx-auto space-y-6">
            <div className="border-b border-slate-900 pb-3 flex items-center text-indigo-400 font-extrabold text-sm">
              <BookOpen className="h-5 w-5 mr-2" />
              <span>System Design Objectives & Submission Specifications</span>
            </div>

            <p className="text-slate-300 text-xs leading-relaxed">
              This application has been purposely configured to emulate an **AI Software Generation Compiler** acting under deep cognitive pipelines. The application breaks down unstructured natural language prompts into completely valid, relational, type-safe API, Database, UI, and Authentication rules config contracts.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl space-y-2">
                <span className="text-xs font-bold text-slate-200 block uppercase tracking-wider text-indigo-400">Pipeline Stages Executed</span>
                <ul className="space-y-1.5 text-slate-400 text-xs list-disc pl-4 leading-relaxed">
                  <li><strong>Intent Extraction:</strong> Deconstructs specs into actors, entities, flows, and pathways.</li>
                  <li><strong>System Design Layer:</strong> Converts parsed objectives into application components, models, and boundaries.</li>
                  <li><strong>Unified Schema Compiler:</strong> Generates strict DB columns, API parameters, and UI layouts via constrained JSON schema decoding.</li>
                  <li><strong>Sanitation & Intelligent Repair:</strong> Cross-references dependencies using rule loops, runs target repairs without blind overrides.</li>
                </ul>
              </div>

              <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl space-y-2">
                <span className="text-xs font-bold text-slate-200 block uppercase tracking-wider text-rose-400">Strict Sanctions Handled</span>
                <ul className="space-y-1.5 text-slate-400 text-xs list-disc pl-4 leading-relaxed">
                  <li><strong>API vs DB Alignment:</strong> Guarantees API endpoints target authentic table targets.</li>
                  <li><strong>UI Hook validations:</strong> Resolves component binding variables against API fields.</li>
                  <li><strong>Authentication Rules check:</strong> Confirms roles applied inside security gates are registered in the metadata entity list.</li>
                  <li><strong>Robustness Gating:</strong> Detects and fixes missing metadata or table references automatically.</li>
                </ul>
              </div>
            </div>

            <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-lg flex justify-between items-center">
              <div>
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Evaluation Ready</h4>
                <p className="text-xs text-slate-400 mt-1">To review the submission specifications, run the presets or benchmark test items directly inside the Evaluation tab.</p>
              </div>
              <button 
                onClick={() => setActiveTab('evaluation')}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2 rounded-md transition"
              >
                Launch Evaluations
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Decorative Sticky Footer */}
      <footer className="border-t border-slate-850 py-3 text-center text-[10px] text-slate-500 bg-slate-950 font-mono">
        Telemetry Live Container Port: 3000 | Active Engine Sandbox Sandbox v1.0.4 - 2026
      </footer>
    </div>
  );
}
