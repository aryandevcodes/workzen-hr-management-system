import { useEffect, useState } from 'react';
import axios from 'axios';
import { Bot, FileText, Send, Upload, ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api';

interface PolicySummary {
  id: number;
  filename: string;
  allowedRole: string;
  chunkCount: number;
  uploadedBy: string;
  uploadedAt: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  sources?: string[];
  roleScope?: string;
}

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="rounded bg-background/80 px-1 py-0.5 font-mono text-xs">{part.slice(1, -1)}</code>;
    }
    return <span key={i}>{part}</span>;
  });
}

function FormattedAnswer({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: JSX.Element[] = [];
  let listItems: string[] = [];
  let tableRows: string[][] = [];

  const isSeparatorRow = (cells: string[]) =>
    cells.length > 0 && cells.every(c => /^:?-{2,}:?$/.test(c.trim()));

  const flushList = (keyBase: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keyBase}`} className="list-disc pl-5 space-y-1 text-sm leading-relaxed">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  const flushTable = (keyBase: number) => {
    if (tableRows.length === 0) return;
    const filtered = tableRows.filter(r => !isSeparatorRow(r));
    if (filtered.length > 0) {
      const [header, ...body] = filtered;
      blocks.push(
        <div key={`tbl-${keyBase}`} className="overflow-x-auto my-2 rounded-md border border-border">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-background/70">
              <tr>
                {header.map((cell, ci) => (
                  <th key={ci} className="text-left font-semibold px-2.5 py-1.5 border-b border-border">
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((row, ri) => (
                <tr key={ri} className="border-b border-border/60 last:border-b-0">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-2.5 py-1.5 align-top leading-relaxed">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    tableRows = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      flushTable(idx);
      return;
    }
    if (line.startsWith('|') && line.endsWith('|')) {
      flushList(idx);
      const cells = line.slice(1, -1).split('|').map(c => c.trim());
      tableRows.push(cells);
      return;
    }
    flushTable(idx);
    if (/^[-*•]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*•]\s+/, ''));
      return;
    }
    flushList(idx);
    if (line.startsWith('### ')) {
      blocks.push(<h4 key={idx} className="text-sm font-semibold mt-3 mb-1 text-foreground">{renderInline(line.slice(4))}</h4>);
    } else if (line.startsWith('## ')) {
      blocks.push(<h3 key={idx} className="text-base font-bold mt-3 mb-1 text-foreground">{renderInline(line.slice(3))}</h3>);
    } else if (line.startsWith('# ')) {
      blocks.push(<h3 key={idx} className="text-base font-bold mt-3 mb-1 text-foreground">{renderInline(line.slice(2))}</h3>);
    } else {
      blocks.push(<p key={idx} className="text-sm leading-relaxed">{renderInline(line)}</p>);
    }
  });

  flushList(lines.length);
  flushTable(lines.length);
  return <div className="space-y-1.5">{blocks}</div>;
}

export default function PolicyAssistant() {
  const { token, hasRole } = useAuth();
  const canUpload = hasRole(['ADMIN', 'HR_MANAGER']);

  const [policies, setPolicies] = useState<PolicySummary[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Ask me anything about WorkZen HR, leave, PF/TDS, or payroll policies accessible to your role.',
    },
  ]);
  const [query, setQuery] = useState('');
  const [asking, setAsking] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [allowedRole, setAllowedRole] = useState('ALL');
  const [uploading, setUploading] = useState(false);

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  async function loadPolicies() {
    try {
      const res = await axios.get<PolicySummary[]>(`${API_BASE_URL}/ai/policies`, {
        headers: authHeaders,
      });
      setPolicies(res.data);
    } catch {
      setPolicies([]);
    }
  }

  useEffect(() => {
    loadPolicies();
  }, [token]);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || asking) return;

    setMessages(prev => [...prev, { role: 'user', text: trimmed }]);
    setQuery('');
    setAsking(true);

    try {
      const res = await axios.get(`${API_BASE_URL}/ai/ask`, {
        params: { query: trimmed },
        headers: authHeaders,
      });
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.answer,
          sources: res.data.sources || [],
          roleScope: res.data.roleScope,
        },
      ]);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Policy AI is unavailable (ensure AI_ENABLED=true).';
      setMessages(prev => [...prev, { role: 'assistant', text: msg }]);
    } finally {
      setAsking(false);
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || uploading) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('allowedRole', allowedRole);

      const res = await axios.post(`${API_BASE_URL}/ai/policies/ingest`, formData, {
        headers: { ...authHeaders, 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Ingested ${res.data.ingestedChunks} chunks from ${res.data.filename}`);
      setFile(null);
      await loadPolicies();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to ingest policy PDF');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bot className="h-6 w-6 text-primary" /> HR Policy AI Assistant
          </h1>
          <p className="text-sm text-muted-foreground">
            RBAC-scoped RAG powered by Spring AI &amp; Layerbase pgvector.
          </p>
        </div>
        <Badge variant="outline" className="gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" /> Role-Filtered Retrieval
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chat Panel */}
        <Card className="lg:col-span-2 flex flex-col min-h-[480px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Ask HR Policy</CardTitle>
            <CardDescription>Answers are strictly grounded in uploaded policy documents.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-4">
            <div className="flex-1 overflow-y-auto space-y-3 max-h-[340px] pr-1">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg p-3 text-sm ${
                    m.role === 'user'
                      ? 'bg-primary text-primary-foreground ml-10'
                      : 'bg-muted mr-10'
                  }`}
                >
                  {m.role === 'assistant' ? (
                    <FormattedAnswer content={m.text} />
                  ) : (
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  )}
                  {m.sources && m.sources.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {m.sources.map(src => (
                        <Badge key={src} variant="secondary" className="text-[11px]">
                          <FileText className="h-3 w-3 mr-1" /> {src}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {asking && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching role-authorized policy chunks...
                </div>
              )}
            </div>

            <form onSubmit={handleAsk} className="flex gap-2">
              <Input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="e.g., How many casual leaves are allowed per year?"
              />
              <Button type="submit" disabled={asking || !query.trim()}>
                <Send className="h-4 w-4 mr-1" /> Ask
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Sidebar: Upload + Policy Library */}
        <div className="space-y-6">
          {canUpload && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Upload className="h-4 w-4" /> Ingest Policy PDF
                </CardTitle>
                <CardDescription>Only Admin &amp; HR Manager can upload.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-3">
                  <Input
                    type="file"
                    accept="application/pdf"
                    onChange={e => setFile(e.target.files?.[0] || null)}
                  />
                  <Select value={allowedRole} onValueChange={setAllowedRole}>
                    <SelectTrigger>
                      <SelectValue placeholder="Access role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Employees (ALL)</SelectItem>
                      <SelectItem value="EMPLOYEE">Employee</SelectItem>
                      <SelectItem value="HR_MANAGER">HR Manager</SelectItem>
                      <SelectItem value="PAYROLL_OFFICER">Payroll Officer</SelectItem>
                      <SelectItem value="ADMIN">Admin Only</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button type="submit" className="w-full" disabled={!file || uploading}>
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Upload className="h-4 w-4 mr-1" />}
                    Ingest into pgvector
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Accessible Policies ({policies.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {policies.length === 0 ? (
                <p className="text-xs text-muted-foreground">No policies ingested yet for your role.</p>
              ) : (
                policies.map(p => (
                  <div key={p.id} className="flex items-start justify-between gap-2 border rounded-md p-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{p.filename}</p>
                      <p className="text-muted-foreground">{p.chunkCount} chunks</p>
                    </div>
                    <Badge variant="outline" className="shrink-0 text-[10px]">{p.allowedRole}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
